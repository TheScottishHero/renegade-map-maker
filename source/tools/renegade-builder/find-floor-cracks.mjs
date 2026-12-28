// find-floor-cracks.mjs (25 Nov 2026): dense downward rays over the floor around each ramp bottom and portal: any hit much deeper than the floor means a crack (the heightfield under the floor shows through, orange line in game).
// From points INSIDE each tunnel, fires rays left, right, down (and up where the tube is roofed) against ALL triangles of the built map (visual + collision).
// A ray that hits nothing near is a leak. Also reports each ray's hit when it is much farther than expected (a wall that is missing for part of its length).
// Usage: node find-tunnel-leaks.mjs <design name> <map.mix>
import { readFileSync } from 'node:fs';
import { loadDesign } from './check-models.mjs';
import { tunnelList } from './tunnel-free.mjs';
const { readMix } = await import('./mix-lib.mjs');
const [name, mixPath] = process.argv.slice(2); const d = loadDesign(name), G = tunnelList(d);
const m = readMix(mixPath); const buf = Buffer.from(m.entries.find((x) => /\.w3d$/i.test(x.name) && !/s_a_human/i.test(x.name)).data);
const tris = []; let i = 0;
while (i + 8 <= buf.length) { const id = buf.readUInt32LE(i); let sz = buf.readUInt32LE(i + 4); const sub = !!(sz & 0x80000000); sz &= 0x7fffffff;
  if (id === 0 && sub) { let j = i + 8, end = i + 8 + sz, V = null, T = null; while (j + 8 <= end) { const cid = buf.readUInt32LE(j), cs = buf.readUInt32LE(j + 4) & 0x7fffffff; if (cid === 2) V = [j + 8, cs / 12]; if (cid === 0x20) T = [j + 8, cs / 32]; j += 8 + cs; }
    if (V && T) for (let t = 0; t < T[1]; t++) { const p = T[0] + t * 32; tris.push([buf.readUInt32LE(p), buf.readUInt32LE(p + 4), buf.readUInt32LE(p + 8)].map((k) => { const q = V[0] + k * 12; return [buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)]; })); } }
  i += 8 + sz; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const rayHit = (o, dir, set) => { let best = Infinity; for (const [a, b, c] of set) { const e1 = sub(b, a), e2 = sub(c, a), h = cross(dir, e2), det = dot(e1, h); if (Math.abs(det) < 1e-9) continue; const f = 1 / det, s = sub(o, a), u = f * dot(s, h); if (u < -1e-6 || u > 1 + 1e-6) continue; const q = cross(s, e1), v = f * dot(dir, q); if (v < -1e-6 || u + v > 1 + 1e-6) continue; const t = f * dot(e2, q); if (t > 1e-4 && t < best) best = t; } return best; };
for (const g of G) {
  const xs = g.seg.flatMap((q) => [q.a[0], q.b[0]]), ys = g.seg.flatMap((q) => [q.a[1], q.b[1]]), mg = g.W / 2 + 14;
  const near = tris.filter((t) => t.some((v) => v[0] > Math.min(...xs) - mg && v[0] < Math.max(...xs) + mg && v[1] > Math.min(...ys) - mg && v[1] < Math.max(...ys) + mg));
  const bad = []; let n = 0;
  const ALL = process.argv[4] === "all"; for (const s0 of ALL ? [g.L / 2] : [g.R, g.L - g.R]) for (let s = ALL ? 0.01 : s0 - 4; s <= (ALL ? g.L - 0.01 : s0 + 4); s += ALL ? 0.01 : 0.02) { const { p, u } = g.at(s); if (g.seg.some((q) => q.s0 > 0 && Math.abs(q.s0 - s) < g.W)) continue; const nrm = [-u[1], u[0]];
    for (let a = -g.W / 2 + 0.05; a <= g.W / 2 - 0.05; a += ALL ? 1.2 : 0.25) { const o = [p[0] + nrm[0] * a, p[1] + nrm[1] * a, g.prof(s) + 1]; const t = rayHit(o, [0, 0, -1], near); n++; if (!(t < 1.15)) bad.push({ s: +s.toFixed(2), a: +a.toFixed(2), hit: t === Infinity ? 'none' : +t.toFixed(2) }); } }
  console.log(`tunnel ${g.name || g.i}: ${n} dense floor rays at both portals; cracks: ${bad.length}`); for (const b of bad.slice(0, 6)) console.log('   ', JSON.stringify(b));
}
