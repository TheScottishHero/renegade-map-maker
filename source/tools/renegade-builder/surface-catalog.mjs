import { KIT_ROOT } from './kit-root.mjs';
// surface-catalog.mjs - which triangle surface type each texture gets in the 10 stock maps (most common type per texture).
// The surface type (TRIANGLES chunk, 4th u32) drives footsteps, impact effects and damage: 16 = Tiberium (hurts players), 27 = water, ...
// Output: game-data/catalog/surface-types.json  { texture: { type, triangles, maps } }.  Library: surfaceFor(texture) -> type or 0.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
import { terrainFile } from './structure-kits.mjs';
const T = (KIT_ROOT + '/tools');
const OUT = T + '/game-data/catalog/surface-types.json';
export function surfaceFor(tex) { if (!existsSync(OUT)) return 0; const c = JSON.parse(readFileSync(OUT, 'utf8')); const e = c[String(tex).toLowerCase()]; return e ? e.type : 0; }
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('surface-catalog.mjs')) {
  const MAPS = ['C&C_Under', 'C&C_Canyon', 'C&C_City', 'C&C_Complex', 'C&C_Field', 'C&C_Hourglass', 'C&C_Islands', 'C&C_Mesa', 'C&C_Volcano', 'C&C_Walls'];
  const acc = {};
  for (const map of MAPS) {
    const b = readFileSync(terrainFile(map));
    const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
    for (const m of listMeshes(b)) {
      const ch = kids(m.ds, m.de); const tri = ch.find((k) => k.t === 0x20); if (!tri) continue;
      const tex = []; (function w(s, e) { for (const k of kids(s, e)) { if (k.t === 0x32 && !k.c) tex.push(b.toString('latin1', k.ds, k.de).replace(/\0.*$/, '').toLowerCase()); else if (k.c || [0x24, 0x25, 0x26, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48].includes(k.t)) w(k.ds, k.de); } })(m.ds, m.de);
      const base = [...new Set(tex.filter((t) => !/\+/.test(t)))]; if (base.length !== 1) continue;      // single-texture meshes only: unambiguous
      for (let q = tri.ds; q + 32 <= tri.de; q += 32) { const a = b.readUInt32LE(q + 12); const e = (acc[base[0]] = acc[base[0]] || { types: {}, maps: new Set() }); e.types[a] = (e.types[a] || 0) + 1; e.maps.add(map.replace('C&C_', '')); }
    }
  }
  const out = {};
  for (const [tex, e] of Object.entries(acc)) { const [type, n] = Object.entries(e.types).sort((a, b) => b[1] - a[1])[0]; out[tex] = { type: +type, triangles: n, maps: [...e.maps] }; }
  writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(Object.keys(out).length, 'textures');
  for (const t of ['l03_tibgrnd.tga', 'cc_grass1.tga', 'l01-rock2.tga', 'water_texture.tga', 'l03_wetdrt.tga', 'con_01.tga']) console.log(t.padEnd(20), JSON.stringify(out[t] || 'not in a single-texture stock mesh'));
}
