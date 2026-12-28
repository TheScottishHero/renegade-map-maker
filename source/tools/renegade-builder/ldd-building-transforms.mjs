import { nodeOf } from './extra-defences.mjs';
// ldd-building-transforms.mjs - set the transforms a building record carries in chunk 0x219044 (48-byte micros = 3x4 matrices).
// Decoded 22 Nov from the stock maps and the released game source:
//   micro 1 (Airstrip, War Factory): vehicle DROP / exit point; the C-130 flies along its x axis.
//   micro 6 (Refinery): DockTM - the harvester dock. Source (refinerygameobj.cpp Set_Harvester_Vehicle): dock = DockTM translation,
//            entrance = dock + 10 m along DockTM's x axis. Default identity = map centre (our harvester docked far off).
// Our editor-export records hold zeros / identity there. setBuildingTransforms copies every such matrix from the stock Under record of the
// same preset, relative to the shell origin: rotation turned by the yaw change, position = our origin + turned(Under position - Under origin).
const OBJ = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5];
const NAMES = { 1: 'drop/exit point', 6: 'harvester dock' };
function kids(b, s, e) { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; }
export function records(b) { let k = { ds: 0, de: b.length }; for (const id of OBJ) k = kids(b, k.ds, k.de).find((x) => x.t === id); return kids(b, k.ds, k.de).filter((x) => x.t >= 0x40133 && x.t <= 0x40141); }
export function info(b, r) {
  let preset = null; const mats = {};
  (function w(c) { if (c.t === 0x364ca02f) { let q = c.ds; while (q + 2 <= c.de) { if (b[q] === 2 && b[q + 1] === 4) preset = b.readUInt32LE(q + 2); q += 2 + b[q + 1]; } }
    if (c.t === 0x219044 && !c.c) { let q = c.ds; while (q + 2 <= c.de) { if (b[q + 1] === 48) mats[b[q]] = { off: q + 2, t: Array.from({ length: 12 }, (_, i) => b.readFloatLE(q + 2 + i * 4)) }; q += 2 + b[q + 1]; } }
    if (c.c) for (const x of kids(b, c.ds, c.de)) w(x); })(r);
  return { preset, mats };
}
// placed: [{ preset, origin:[x,y,z], k (quarter turns from Under to ours), underOrigin:[x,y,z] }]
export function setBuildingTransforms(ours, under, placed, log = () => {}) {
  const out = Buffer.from(ours);
  const uT = new Map(records(under).map((r) => info(under, r)).map((i) => [i.preset, i.mats]));
  let n = 0;
  for (const r of records(out)) {
    const o = info(out, r); const p = placed.find((x) => x.preset === o.preset && (x.node === undefined || x.node === nodeOf(out, r))); const um = uT.get(o.preset);
    if (!p || !um) continue;
    for (const [id, m] of Object.entries(um)) {
      const t = m.t; if (![3, 7, 11].some((j) => t[j] !== 0) || !o.mats[id]) continue;     // only real (non-zero) stock matrices
      const c = [1, 0, -1, 0][p.k], s = [0, 1, 0, -1][p.k];
      const R = [[t[0], t[1], t[2]], [t[4], t[5], t[6]], [t[8], t[9], t[10]]];
      const Rn = [[c * R[0][0] - s * R[1][0], c * R[0][1] - s * R[1][1], c * R[0][2] - s * R[1][2]], [s * R[0][0] + c * R[1][0], s * R[0][1] + c * R[1][1], s * R[0][2] + c * R[1][2]], R[2]];
      const d = [t[3] - p.underOrigin[0], t[7] - p.underOrigin[1], t[11] - p.underOrigin[2]];
      const pos = [p.origin[0] + c * d[0] - s * d[1], p.origin[1] + s * d[0] + c * d[1], p.origin[2] + d[2]];
      [...Rn[0], pos[0], ...Rn[1], pos[1], ...Rn[2], pos[2]].forEach((v, i) => out.writeFloatLE(v, o.mats[id].off + i * 4)); n++;
      log(`transform: preset ${o.preset} ${NAMES[id] || 'matrix ' + id} at (${pos.map((v) => v.toFixed(1)).join(', ')}), x axis (${Rn[0][0].toFixed(0)}, ${Rn[1][0].toFixed(0)})`);
    }
  }
  return { data: out, set: n };
}
