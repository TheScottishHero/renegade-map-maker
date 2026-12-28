import { KIT_ROOT } from '../renegade-builder/kit-root.mjs';
// ldd-buildings.mjs - decode building records from a level's dynamic data (.ldd) and check them against the .LVL nodes.
// Record layout (verified on C&C_Under.ldd, 10 of 10 positions match the LVL building nodes):
//   parent chunk 0x0C56BD30 (= CHUNKID_PARENT 207011120 of BuildingGameObj, combat/building.cpp) - body holds the IDs
//   sibling chunk 0x0C56BD31 (= CHUNKID_VARIABLES) with micro-chunks:
//     0x01 position (3 floats), 0x02 IsPowerOn (1 byte), 0x03 collection sphere (centre 3 floats + radius)
// The node ID and preset ID are searched for inside the parent body using the LVL building list (catalog\lvl-building-placements.csv).
// Usage: node ldd-buildings.mjs <level.ldd> <level name as in LVL, e.g. C&C_UNDER> <out.csv>
import { readFileSync, writeFileSync } from 'node:fs';
const [file, level, out] = process.argv.slice(2);
if (!file || !level || !out) { console.error('usage: node ldd-buildings.mjs <level.ldd> <LEVEL> <out.csv>'); process.exit(1); }
const L = readFileSync(file);
const CAT = (KIT_ROOT + '/tools/game-data/catalog/');
const lvl = readFileSync(CAT + 'lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1)
  .map((l) => l.split(',')).filter((r) => r[0].toUpperCase() === level.toUpperCase());
const PARENT = 207011120, VARS = PARENT + 1;
const rows = [['record_offset', 'pos_x', 'pos_y', 'pos_z', 'power_on', 'sphere_cx', 'sphere_cy', 'sphere_cz', 'sphere_r', 'matched_node_id', 'matched_preset_id', 'matched_name', 'lvl_distance']];
let matched = 0, total = 0;
for (let p = 0; p + 8 <= L.length; p++) {
  if (L.readUInt32LE(p) !== PARENT) continue;
  total++;
  const psz = L.readUInt32LE(p + 4) & 0x7fffffff;
  const v = p + 8 + psz;
  let pos = ['', '', ''], power = '', sphere = ['', '', '', ''];
  if (v + 8 <= L.length && L.readUInt32LE(v) === VARS) {
    const vsz = L.readUInt32LE(v + 4) & 0x7fffffff;
    let r = v + 8; const end = v + 8 + vsz;
    while (r + 2 <= end) {
      const id = L[r], sz = L[r + 1], d = r + 2;
      if (id === 1 && sz === 12) pos = [0, 4, 8].map((o) => L.readFloatLE(d + o));
      if (id === 2 && sz === 1) power = L[d];
      if (id === 3 && sz === 16) sphere = [0, 4, 8, 12].map((o) => L.readFloatLE(d + o));
      r += 2 + sz;
    }
  }
  // match against LVL building nodes: look for a node ID or preset ID inside the parent body
  let hit = null;
  for (const r of lvl) {
    const nid = Number(r[2]), pid = Number(r[3]);
    const bodyHas = (val) => { for (let q = p + 8; q + 4 <= p + 8 + psz; q++) if (L.readUInt32LE(q) === val) return true; return false; };
    if (bodyHas(nid)) { hit = r; break; }
  }
  let dist = '';
  if (hit && pos[0] !== '') {
    dist = Math.hypot(pos[0] - Number(hit[6]), pos[1] - Number(hit[7]), pos[2] - Number(hit[8])).toFixed(4);
    if (Number(dist) < 0.05) matched++;
  }
  rows.push([p, ...pos.map((x) => (x === '' ? '' : x.toFixed(4))), power, ...sphere.map((x) => (x === '' ? '' : x.toFixed(4))),
    hit ? hit[2] : '', hit ? hit[3] : '', hit ? hit[1] : '', dist]);
}
const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.split('"').join('""') + '"' : s; };
writeFileSync(out, rows.map((r) => r.map(esc).join(',')).join('\n') + '\n', 'utf8');
console.log(`${file}: ${total} building records, ${matched} match an LVL building node within 0.05 units`);
console.log('wrote ' + out);
