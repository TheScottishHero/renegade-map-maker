// slope-uv-study.mjs - how stock maps lay textures on slopes and cliffs (22 Nov).
// Per triangle of the solid terrain: slope class, texture size on the ground (metres per texture repeat = sqrt(world area / uv area)),
// stretch (ratio of the two directions of the uv mapping: 1 = square texels, 3 = smeared), and which projection it matches best:
// top-down (uv follows x,y), wall (uv follows the horizontal along the wall and z), or free (hand unwrapped).
// Usage: node slope-uv-study.mjs [C&C_Under ...] [ours:<file.w3d>]
import { readFileSync } from 'node:fs';
import { terrainFile } from './structure-kits.mjs';
const args = process.argv.slice(2); const maps = args.length ? args : ['C&C_Under', 'C&C_Mesa', 'C&C_Canyon', 'C&C_Field', 'C&C_Volcano'];
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const CONT = new Set([0x0, 0x24, 0x28, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48]);
function meshes(b) { const out = []; (function walk(s, e) { for (const k of kids(b, s, e)) { if (k.t === 0) { const m = {}; let v, t, uv;
  (function inner(s2, e2) { for (const c of kids(b, s2, e2)) { if (c.t === 0x1f) m.attrs = b.readUInt32LE(c.ds + 4); if (c.t === 2 && !v) v = c; if (c.t === 0x20 && !t) t = c; if (c.t === 0x4a && !uv) uv = c; if (c.t === 0x32 && !m.tex) m.tex = b.toString('latin1', c.ds, c.de).replace(/\0.*$/, '').toLowerCase(); if ((c.c || CONT.has(c.t)) && c.t !== 0x25 && c.t !== 0x26) inner(c.ds, c.de); } })(k.ds, k.de);
  if (!v || !t || !uv || !(m.attrs & 0xb0)) continue; m.v = []; for (let q = v.ds; q + 12 <= v.de; q += 12) m.v.push([b.readFloatLE(q), b.readFloatLE(q + 4), b.readFloatLE(q + 8)]);
  m.uv = []; for (let q = uv.ds; q + 8 <= uv.de; q += 8) m.uv.push([b.readFloatLE(q), b.readFloatLE(q + 4)]); if (m.uv.length !== m.v.length) continue;
  m.t = []; for (let q = t.ds; q + 32 <= t.de; q += 32) { const a = b.readUInt32LE(q), c2 = b.readUInt32LE(q + 4), d = b.readUInt32LE(q + 8); if (a < m.v.length && c2 < m.v.length && d < m.v.length) m.t.push([a, c2, d]); } out.push(m); } else if (k.c) walk(k.ds, k.de); } })(0, b.length); return out; }
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
for (const map of maps) {
  const b = readFileSync(map.startsWith('ours:') ? map.slice(5) : terrainFile(map)); const R = { flat: [], gentle: [], steep: [], cliff: [] };
  for (const m of meshes(b)) for (const [a, c, d] of m.t) {
    const A = m.v[a], B = m.v[c], C = m.v[d], e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], L = Math.hypot(...n); if (L < 0.05) continue;
    const slope = Math.acos(Math.abs(n[2]) / L) * 180 / Math.PI, cls = slope < 12 ? 'flat' : slope < 30 ? 'gentle' : slope < 55 ? 'steep' : 'cliff';
    const u1 = [m.uv[c][0] - m.uv[a][0], m.uv[c][1] - m.uv[a][1]], u2 = [m.uv[d][0] - m.uv[a][0], m.uv[d][1] - m.uv[a][1]], det = u1[0] * u2[1] - u1[1] * u2[0]; if (Math.abs(det) < 1e-9) continue;
    // world-space direction of +u and +v (tangent frame): stretch = |dP/du| / |dP/dv|
    const Pu = [0, 1, 2].map((k) => (e1[k] * u2[1] - e2[k] * u1[1]) / det), Pv = [0, 1, 2].map((k) => (e2[k] * u1[0] - e1[k] * u2[0]) / det);
    const lu = Math.hypot(...Pu), lv = Math.hypot(...Pv), metres = Math.sqrt((L / 2) / (Math.abs(det) / 2));
    // projection: top-down if both tangents are nearly horizontal; wall if one tangent is nearly vertical
    const vz = Math.max(Math.abs(Pu[2]) / lu, Math.abs(Pv[2]) / lv), proj = vz < 0.35 ? 'top' : vz > 0.8 ? 'wall' : 'free';
    R[cls].push({ metres, stretch: Math.max(lu, lv) / Math.min(lu, lv), proj, tex: m.tex });
  }
  console.log(`\n== ${map}`);
  for (const [cls, r] of Object.entries(R)) { if (!r.length) continue; const pc = (p) => ((100 * r.filter((x) => x.proj === p).length) / r.length).toFixed(0);
    console.log(`  ${cls.padEnd(7)} ${String(r.length).padStart(6)} tris  texture repeat every ${med(r.map((x) => x.metres)).toFixed(1)} m  stretch median ${med(r.map((x) => x.stretch)).toFixed(2)} (90%: ${[...r.map((x) => x.stretch)].sort((a, b) => a - b)[Math.floor(r.length * 0.9)].toFixed(2)})  projection top ${pc('top')}% wall ${pc('wall')}% free ${pc('free')}%`); }
}
