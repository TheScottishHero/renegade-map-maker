import { KIT_ROOT } from '../renegade-builder/kit-root.mjs';
// ddb-terrain-def.mjs - write a terrain definition (CHUNKID_TERRAIN_DEF = 0x50000) and a minimal map .ddb around it.
// Layout verified against the stock objects.ddb (C&C_Map_Under 0112 - terrain, instance 5387):
//   0x50000 (container)
//     0x100100 (4 bytes)                      class value, copied from stock
//     0x100101 (container)
//       0x100 variables: micro 0x02 model path (W3D), micro 0x03 light file (.wlt)
//       0x200 base class (container): 0x100 with micro 0x01 instance ID (u32), micro 0x03 definition name
// Source: Tools/LevelEdit/TerrainDefinition.cpp (VARID_LOD_DIST 0x01, VARID_MODEL_NAME 0x02, VARID_LIGHT_FILENAME 0x03),
//         CHUNKID_VARIABLES 0x100, CHUNKID_BASE_CLASS 0x200.
// Root of a .ddb (stock): 0x101 { 0x100, 0x101 { definition chunks } }, 0x50008 { 0x101 { presets } }, 0x102.
//
// Usage:
//   node ddb-terrain-def.mjs --selftest                     rebuild stock terrain 5387 and compare bytes
//   node ddb-terrain-def.mjs <out.ddb> <instanceId> "<definition name>" "<model.w3d path>" "<light.wlt path>"

import { readFileSync, writeFileSync } from 'node:fs';

const STOCK = (KIT_ROOT + '/tools/game-data/Archive/always-dbs/objects.ddb');

function chunk(type, children, isContainer = true) {
  const body = Buffer.concat(children);
  const h = Buffer.alloc(8);
  h.writeUInt32LE(type >>> 0, 0);
  h.writeUInt32LE(isContainer ? ((body.length | 0x80000000) >>> 0) : body.length, 4);
  return Buffer.concat([h, body]);
}
function micro(id, data) {
  return Buffer.concat([Buffer.from([id, data.length]), data]);
}
const cstr = (s) => Buffer.concat([Buffer.from(s, 'latin1'), Buffer.from([0])]);
const u32buf = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0, 0); return b; };

export function terrainDef({ id, name, model, light, classValue }) {
  const variables = chunk(0x100, [micro(0x02, cstr(model)), micro(0x03, cstr(light))], false);
  const base = chunk(0x200, [chunk(0x100, [micro(0x01, u32buf(id)), micro(0x03, cstr(name))], false)]);
  const cls = chunk(0x100100, [classValue], false);
  return chunk(0x50000, [cls, chunk(0x100101, [variables, base])]);
}

export function mapDdb(defs) {
  return Buffer.concat([
    chunk(0x101, [chunk(0x100, [], false), chunk(0x101, defs)]),
    chunk(0x50008, [chunk(0x101, [])]),
    chunk(0x102, [], false),
  ]);
}

// read the stock 0x50000 blob for instance 5387 so the self-test can compare bytes
function stockTerrain() {
  const b = readFileSync(STOCK);
  const p = 308154; // offset of the enclosing 0x50000 chunk (found by search, verified in MAP_PIPELINE.md)
  const size = b.readUInt32LE(p + 4) & 0x7fffffff;
  return { blob: b.subarray(p, p + 8 + size), classValue: b.subarray(p + 16, p + 20) };
}

const args = process.argv.slice(2);
if (args[0] === '--selftest') {
  const st = stockTerrain();
  const mine = terrainDef({
    id: 5387,
    name: 'C&C_Map_Under 0112 - terrain',
    model: 'terrain\\levels_multiplay\\c&cmap_under 0112\\mp_under.w3d',
    light: 'terrain\\levels_multiplay\\c&cmap_under 0112\\mp_under.wlt',
    classValue: st.classValue,
  });
  const same = Buffer.compare(mine, st.blob) === 0;
  console.log(`stock blob ${st.blob.length} bytes, rebuilt ${mine.length} bytes: ${same ? 'IDENTICAL' : 'DIFFERENT'}`);
  if (!same) {
    let i = 0; while (i < mine.length && mine[i] === st.blob[i]) i++;
    console.log(`first difference at byte ${i}`);
    process.exit(2);
  }
} else if (args.length >= 5) {
  const [out, id, name, model, light] = args;
  const st = stockTerrain();
  const blob = terrainDef({ id: Number(id), name, model, light, classValue: st.classValue });
  writeFileSync(out, mapDdb([blob]));
  console.log(`wrote ${out}: terrain def ${id} "${name}" -> ${model}`);
} else {
  console.error('usage: node ddb-terrain-def.mjs --selftest | <out.ddb> <instanceId> "<name>" "<model.w3d>" "<light.wlt>"');
  process.exit(1);
}
