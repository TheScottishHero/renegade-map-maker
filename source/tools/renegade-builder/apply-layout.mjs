import { KIT_ROOT } from './kit-root.mjs';
// apply-layout.mjs - move structure meshes (bunkers, barriers, props) inside a stock map archive, level with the terrain.
// The stock archive is copied byte for byte; only the moved meshes' bytes and any texture names change (in place, same size).
//
// Usage: node apply-layout.mjs <layout.json> <out-dir>
// layout.json:
// { "installed": "C:/Program Files/EA Games/Renegade/Data",
//   "maps": [ { "map": "C&C_Canyon", "terrain": "mp_canyon.w3d",
//               "ground_file": "<stock terrain W3D, for the ground model>", "ground_groups": ["TERRAIN"],
//               "swaps": { "L07_dedgrs.tga": "cc_grass1.tga" },                       // optional texture swaps
//               "objects": [ { "name": "GDI bunker", "meshes": ["GDIBUNKER01", "GDIBUNKER02"], "anchor": "GDIBUNKER02",
//                              "to": { "x": 30, "y": 60 }, "mode": "rigid" } ] } ] }
// mode "rigid": the whole object moves by one height change (anchor ground new minus old), good for one building-like piece.
// mode "per_mesh": each mesh follows the ground under its own new position (good for lines of barriers on a slope).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { findEntry } from './mix-lib.mjs';
import { loadGround } from './ground-height.mjs';
import { listMeshes, translateMesh } from './w3d-move.mjs';

const ARCHIVE = (KIT_ROOT + '/tools/game-data/Archive/always');
const [layoutFile, outDir] = process.argv.slice(2);
if (!layoutFile || !outDir) { console.error('usage: node apply-layout.mjs <layout.json> <out-dir>'); process.exit(1); }
const layout = JSON.parse(readFileSync(layoutFile, 'utf8'));
mkdirSync(outDir, { recursive: true });
const report = [];

for (const m of layout.maps) {
  const src = join(layout.installed, m.map + '.mix');
  const buf = Buffer.from(readFileSync(src));
  const ent = findEntry(buf, m.terrain);
  if (!ent) throw new Error(`${m.map}: terrain ${m.terrain} not found`);
  const w3d = buf.subarray(ent.offset, ent.offset + ent.size);
  const ground = loadGround(m.ground_file, { groups: m.ground_groups });
  const meshes = listMeshes(w3d);
  const log = [];

  for (const o of m.objects || []) {
    const picked = o.meshes.flatMap((n) => meshes.filter((x) => x.name.toLowerCase() === n.toLowerCase()));
    if (picked.length !== o.meshes.length) throw new Error(`${o.name}: found ${picked.length} meshes for ${o.meshes.length} names`);
    const anchor = picked.find((x) => x.name.toLowerCase() === o.anchor.toLowerCase());
    if (!anchor) throw new Error(`${o.name}: anchor ${o.anchor} not among the meshes`);
    const dx = o.to.x - anchor.centre[0], dy = o.to.y - anchor.centre[1];
    // New position: the ground there must exist. Old position: use the ground if the ground model covers it,
    // otherwise treat the piece's lowest point as resting on the ground (measured clearance for props is about 0).
    const gNew = (x, y) => { const z = ground.height(x, y, 'top'); if (z === null) throw new Error(`${o.name}: no ground at the new position (${x.toFixed(1)}, ${y.toFixed(1)})`); return z; };
    const gOld = (mesh) => { const z = ground.height(mesh.centre[0], mesh.centre[1], 'top'); return z !== null && z <= mesh.min[2] + 0.5 ? z : mesh.min[2]; };
    const rigidDz = gNew(anchor.centre[0] + dx, anchor.centre[1] + dy) - gOld(anchor);
    const rows = [];
    for (const x of picked) {
      const dz = o.mode === 'per_mesh' ? gNew(x.centre[0] + dx, x.centre[1] + dy) - gOld(x) : rigidDz;
      const before = { c: x.centre.map((v) => +v.toFixed(1)), minz: +x.min[2].toFixed(2) };
      translateMesh(w3d, x, dx, dy, dz);
      rows.push(`${x.name}: (${before.c.join(', ')}) -> moved by (${dx.toFixed(1)}, ${dy.toFixed(1)}, ${dz.toFixed(2)})`);
    }
    log.push(`${o.name} -> (${o.to.x}, ${o.to.y}), ${o.mode || 'rigid'}, height change ${rigidDz.toFixed(2)}\n    ` + rows.join('\n    '));
  }

  for (const [oldName, newName] of Object.entries(m.swaps || {})) {
    if (Buffer.byteLength(newName) > Buffer.byteLength(oldName)) throw new Error(`${newName} is longer than ${oldName}`);
    if (!existsSync(join(ARCHIVE, newName.replace(/\.tga$/i, '.dds')))) throw new Error(`${newName} is not a texture in the game archive`);
    const from = Buffer.from(oldName + '\0', 'latin1'); const to = Buffer.alloc(from.length); Buffer.from(newName, 'latin1').copy(to);
    let n = 0, p = 0;
    while ((p = w3d.indexOf(from, p)) !== -1) { to.copy(w3d, p); p += from.length; n++; }
    log.push(`texture ${oldName} -> ${newName}: ${n} references`);
  }

  const out = join(outDir, m.map + '.mix');
  writeFileSync(out, buf);
  const orig = readFileSync(src);
  let changed = 0; for (let i = 0; i < buf.length; i++) if (buf[i] !== orig[i]) changed++;
  // re-measure: where did the moved meshes end up, and how far above the ground model are they?
  const after = listMeshes(w3d);
  const check = [];
  for (const o of m.objects || []) for (const n of o.meshes) {
    const x = after.find((q) => q.name.toLowerCase() === n.toLowerCase());
    const g = ground.height(x.centre[0], x.centre[1], 'top');
    check.push(`${x.name}: centre (${x.centre.map((v) => v.toFixed(1)).join(', ')}) base z ${x.min[2].toFixed(2)} ground ${g === null ? '-' : g.toFixed(2)} clearance ${g === null ? '-' : (x.min[2] - g).toFixed(2)}`);
  }
  report.push({ map: m.map, same_size: buf.length === orig.length, bytes_changed: changed, log, check });
  console.log(`${m.map}: ${buf.length} bytes (stock ${orig.length}), ${changed} bytes differ -> ${out}`);
  for (const l of log) console.log('  ' + l);
  console.log('  after the move:'); for (const c of check) console.log('    ' + c);
}
writeFileSync(join(outDir, 'layout-report.json'), JSON.stringify(report, null, 1));
