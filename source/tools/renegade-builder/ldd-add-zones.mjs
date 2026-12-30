import { KIT_ROOT } from './kit-root.mjs';
// ldd-add-zones.mjs - clone the stock script-zone records (Vehicle_Construction, Beacon, Tiberium_Field) from stock Under into a level's dynamic
// data (.ldd) and place them relative to OUR buildings and Tiberium cave.
// Record layout (decoded from stock Under, chunk 0x40122, 185 bytes):
//   0x40122 > { 0x100100 (u32 persist id), 0x100101 > { 0x3703bcc2 > { ... 0x364ca02f micro 2 = preset id, micro 3 = node id ... },
//                                                        0x3703bcbf > micro 1 (60 bytes) = 3x3 rotation, position (3 floats), box half sizes (3 floats), micro 2 ... } }
//   Other 4-byte micros in the 100 to 260 million range are editor pointer ids, unique per object.
// New ids: node ids from 1600001, pointer ids from 251658240, so nothing clashes with the level's own objects.
// Records are appended at the end of the object list (0x36a82ea5) and the sizes of its parents are grown to match.
import { readFileSync } from 'node:fs';

const T = (KIT_ROOT + '/tools');
const UNDER_LDD = T + '/map-system/stock/C&C_Under/c&c_under.ldd';
const ZONE_PRESETS = { 82060005: 'Vehicle_Construction', 82060007: 'Beacon', 82060004: 'Tiberium_Field' };
const YAWF = [(x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x]];

function kidsOf(b, s, e) {
  const o = []; let p = s;
  while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, sz, c }); p += 8 + sz; }
  return o;
}
function objectList(b) {
  const top = kidsOf(b, 0, b.length);
  const c461 = top.find((k) => k.t === 0x3c51c461), c40000 = kidsOf(b, c461.ds, c461.de).find((k) => k.t === 0x40000);
  const ea6 = kidsOf(b, c40000.ds, c40000.de).find((k) => k.t === 0x36a82ea6), ea5 = kidsOf(b, ea6.ds, ea6.de).find((k) => k.t === 0x36a82ea5);
  return { chain: [c461, c40000, ea6, ea5], list: ea5, records: kidsOf(b, ea5.ds, ea5.de) };
}
// every 4-byte micro of every leaf chunk in a record (to rename pointer ids); returns [{off, value}]
function pointerMicros(b, rec) {
  const out = [];
  (function walk(k) {
    if (k.c) { for (const c of kidsOf(b, k.ds, k.de)) walk(c); return; }
    if (k.t === 0x100100) return;
    let q = k.ds;
    while (q + 2 <= k.de) { const id = b[q], len = b[q + 1]; if (q + 2 + len > k.de) break; if (len === 4) { const v = b.readUInt32LE(q + 2); if (v >= 100000000 && v <= 260000000) out.push({ off: q + 2, v }); } q += 2 + len; }
  })(rec);
  return out;
}

// ours: lddBuf (a level .ldd), buildings: [{ type, record:[x,y,z], yawDeg }], tiberium: [x, y, z]
export function addZones(lddBuf, buildings, tiberium, log = () => {}, tiberium2 = null, band = null) {
  const under = readFileSync(UNDER_LDD);
  const ul = objectList(under);
  const csv = readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')).filter((r) => r[0] === 'C&C_UNDER' && !/SFX/.test(r[1]));
  const uB = csv.map((r) => ({ type: r[4].replace('mp_', ''), pos: [+r[6], +r[7], +r[8]] }));
  const place = JSON.parse(readFileSync(T + '/game-data/catalog/building-placement.json', 'utf8'));
  const underYaw = (type) => { const s = (place[type]?.samples || []).find((x) => x.map === 'C&C_Under'); return s ? s.yaw : 0; };
  let nextNode = 1600001, nextPtr = 251658240, nextPersist = 260000000;
  const clones = [];
  for (const rec of ul.records.filter((r) => r.t === 0x40122)) {
    const l1 = kidsOf(under, rec.ds, rec.de), l2k = l1.find((k) => k.t === 0x100101);
    const zone = kidsOf(under, l2k.ds, l2k.de).find((k) => k.t === 0x3703bcbf);
    let preset = null, nodeOff = null;
    (function w(k) { if (k.t === 0x364ca02f) { let q = k.ds; while (q + 2 <= k.de) { const id = under[q], len = under[q + 1]; if (id === 2) preset = under.readUInt32LE(q + 2); if (id === 3) nodeOff = q + 2; q += 2 + len; } } if (k.c) for (const c of kidsOf(under, k.ds, k.de)) w(c); })(rec);
    if (!ZONE_PRESETS[preset]) continue;
    const zoff = zone.ds + 2;                                     // micro 1 data (60 bytes)
    const rot = Array.from({ length: 9 }, (_, i) => under.readFloatLE(zoff + i * 4));
    const pos = [0, 1, 2].map((i) => under.readFloatLE(zoff + 36 + i * 4));
    const copy = Buffer.from(under.subarray(rec.p, rec.de));
    const rel = (o) => o - rec.p;
    // new target position
    let target, kind = ZONE_PRESETS[preset], rotNew = rot;
    if (preset === 82060004) { if (!tiberium) { log('zone Tiberium_Field: no Tiberium field in this design, skipped'); continue; } target = tiberium; }
    else {
      let ref = null; for (const b of uB) { const d = Math.hypot(b.pos[0] - pos[0], b.pos[1] - pos[1]); if (!ref || d < ref.d) ref = { d, b }; }
      const ours = buildings.find((x) => x.type === ref.b.type);
      if (!ours) { log(`zone ${kind}: no building of type ${ref.b.type} in this map, skipped`); continue; }
      const k = ((((ours.yawDeg - underYaw(ref.b.type)) / 90) % 4) + 4) % 4;
      const off = [pos[0] - ref.b.pos[0], pos[1] - ref.b.pos[1]], ro = YAWF[k](off[0], off[1]);
      target = [ours.record[0] + ro[0], ours.record[1] + ro[1], ours.record[2] + (pos[2] - ref.b.pos[2])];
      const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k];
      rotNew = [c, -s, 0, s, c, 0, 0, 0, 1];                      // box turned with the building (identity in stock Under)
      kind += ` near ${ref.b.type} (yaw change ${k * 90})`;
    }
    rotNew.forEach((v, i) => copy.writeFloatLE(v, rel(zoff) + i * 4));
    target.forEach((v, i) => copy.writeFloatLE(v, rel(zoff) + 36 + i * 4));
    if (preset === 82060004 && band) copy.writeFloatLE(band + 5, rel(zoff) + 52);   // half its size in y: the game goes to 0 .. this minus 5
    // fresh ids
    const node = nextNode++; copy.writeUInt32LE(node, rel(nodeOff));
    const persistLeaf = l1.find((k) => k.t === 0x100100); copy.writeUInt32LE(nextPersist, rel(persistLeaf.ds)); nextPersist += 8;
    const map = new Map();
    for (const m of pointerMicros(under, rec)) { if (!map.has(m.v)) { map.set(m.v, nextPtr); nextPtr += 8; } copy.writeUInt32LE(map.get(m.v), rel(m.off)); }
    clones.push(copy);
    // tunnel-first maps give each base its own field: a second harvest zone, with its own ids
    if (preset === 82060004 && tiberium2) {
      const two = Buffer.from(copy);
      tiberium2.forEach((v, i) => two.writeFloatLE(v, rel(zoff) + 36 + i * 4));
      two.writeUInt32LE(nextNode++, rel(nodeOff)); two.writeUInt32LE(nextPersist, rel(persistLeaf.ds)); nextPersist += 8;
      const again = new Map();
      for (const m of pointerMicros(under, rec)) { if (!again.has(m.v)) { again.set(m.v, nextPtr); nextPtr += 8; } two.writeUInt32LE(again.get(m.v), rel(m.off)); }
      clones.push(two);
      log(`zone Tiberium_Field (second field) at (${tiberium2.map((v) => v.toFixed(1)).join(', ')})`);
    }
    log(`zone ${kind}: node ${node} at (${target.map((v) => v.toFixed(1)).join(', ')}), half sizes (${[0, 1, 2].map((i) => under.readFloatLE(zoff + 48 + i * 4).toFixed(1)).join(', ')})`);
  }
  // append to our object list and grow the parents
  const ours = objectList(lddBuf);
  const add = Buffer.concat(clones);
  const out = Buffer.concat([lddBuf.subarray(0, ours.list.de), add, lddBuf.subarray(ours.list.de)]);
  for (const k of ours.chain) { const raw = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((raw & 0x7fffffff) + add.length) | (raw & 0x80000000)) >>> 0, k.p + 4); }
  return { data: out, added: clones.length, bytes: add.length };
}
