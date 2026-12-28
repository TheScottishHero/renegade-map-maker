// find-cracks.mjs (2 Dec, the owner: portal barrier edges show white seams): on the BUILT map, every vertex of the tunnel barrier/kerb (RAIL) and portal frame (FRM) meshes
// that sits on an EDGE where another surface should meet it is checked: distance to the nearest triangle of ANY other mesh. 0.02-0.6 m = a visible crack (sky/snow shows through).
// Prints crack count, worst gap, and the worst places. Usage: node find-cracks.mjs <map.mix> [mesh regex, default RAIL|FRM]. Used by edge-loop.mjs as the score.
import { listMeshes } from './w3d-move.mjs';
import { readMix } from './mix-lib.mjs';
const [mixPath, reArg, minArg] = process.argv.slice(2), RE = new RegExp(reArg || "RAIL|FRM", "i"), MIN = Number(minArg ?? 0.02);   // MIN: 0.16 ignores an intended overhang lip (barrier_inset up to -0.15)
const m = readMix(mixPath), buf = Buffer.from(m.entries.find((x) => /\.w3d$/i.test(x.name) && !/s_a_human/i.test(x.name)).data);
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const T = [];
for (const me of listMeshes(buf)) { let V = null, F = null; (function w(s, e) { for (const k of kids(s, e)) { if (k.t === 2) V = k; if (k.t === 0x20) F = k; if (k.c && k.t !== 0x1f) w(k.ds, k.de); } })(me.ds, me.de); if (!V || !F) continue;
  const v = (i) => [buf.readFloatLE(V.ds + i * 12), buf.readFloatLE(V.ds + i * 12 + 4), buf.readFloatLE(V.ds + i * 12 + 8)];
  for (let t = 0; t < (F.de - F.ds) / 32; t++) { const p = F.ds + t * 32, P = [v(buf.readUInt32LE(p)), v(buf.readUInt32LE(p + 4)), v(buf.readUInt32LE(p + 8))];
    const e1 = P[1].map((x, i) => x - P[0][i]), e2 = P[2].map((x, i) => x - P[0][i]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], L = Math.hypot(...n); if (L < 1e-6) continue;
    const N = n.map((x) => x / L); T.push({ mesh: me.name, P, N, d: N[0] * P[0][0] + N[1] * P[0][1] + N[2] * P[0][2], c: [0, 1, 2].map((i) => (P[0][i] + P[1][i] + P[2][i]) / 3), area: L / 2 }); } }
const B = 4, key = (x, y) => Math.floor(x / B) * 100000 + Math.floor(y / B), grid = new Map();
for (const t of T) { const xs = t.P.map((p) => p[0]), ys = t.P.map((p) => p[1]); for (let i = Math.floor(Math.min(...xs) / B); i <= Math.floor(Math.max(...xs) / B); i++) for (let j = Math.floor(Math.min(...ys) / B); j <= Math.floor(Math.max(...ys) / B); j++) { const k = i * 100000 + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); } }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const ptTri = (p, [a, b, c]) => { const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return Math.hypot(...ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return Math.hypot(...bp); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return Math.hypot(...sub(p, [a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v])); }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return Math.hypot(...cp); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return Math.hypot(...sub(p, [a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w])); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return Math.hypot(...sub(p, [b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w])); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return Math.hypot(...sub(p, [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w])); };
const pointKey = p => p.map(x => x.toFixed(3)).join(',');
const edges = new Map();
for (const t of T.filter(t => RE.test(t.mesh))) {
  for (let i = 0; i < 3; i++) {
    const a = pointKey(t.P[i]), b = pointKey(t.P[(i + 1) % 3]);
    const k = t.mesh + '|' + [a, b].sort().join('|');
    edges.set(k, (edges.get(k) ?? 0) + 1);
  }
}
const boundary = new Set();
for (const [key, count] of edges) if (count === 1) {
  const [mesh, a, b] = key.split('|');
  boundary.add(mesh + '|' + a); boundary.add(mesh + '|' + b);
}
const seen = new Set(), cracks = [];
for (const t of T.filter((q) => RE.test(q.mesh))) for (const p of t.P) { const pk = p.map((x) => x.toFixed(2)).join(","); if (seen.has(t.mesh + pk)) continue; seen.add(t.mesh + pk);
  // buried (a surface of another mesh lies straight above within 1 m): underground foot, not a visible crack
  const above = (grid.get(key(p[0], p[1])) || []).some((o) => { if (o.mesh === t.mesh || Math.abs(o.N[2]) < 0.2) return false; const [A, B2, C] = o.P, d = (a1, b1, c1) => (b1[0] - a1[0]) * (c1[1] - a1[1]) - (b1[1] - a1[1]) * (c1[0] - a1[0]); const s1 = d(A, B2, p), s2 = d(B2, C, p), s3 = d(C, A, p); if (!((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0))) return false; const z = (o.d - o.N[0] * p[0] - o.N[1] * p[1]) / o.N[2]; return z > p[2] + 0.01 && z < p[2] + 1; }); if (above) continue;
  let best = 1e9, neighbor;
  for (const o of grid.get(key(p[0], p[1])) || []) {
    if (o.mesh === t.mesh) continue;
    const distance = ptTri(p, o.P);
    if (distance < best) { best = distance; neighbor = o.mesh; }
    if (best < MIN) break;
  }
  if (best >= MIN && best <= 0.6) cracks.push({ mesh: t.mesh, at: p.map(x => +x.toFixed(3)), gap: best, neighbor, boundary: boundary.has(t.mesh + '|' + pointKey(p)) }); }
cracks.sort((a, b) => b.gap - a.gap);
const score = cracks.reduce((s, c) => s + c.gap, 0);
if (process.argv.includes('--json')) { console.log(JSON.stringify(cracks)); process.exit(0); }
console.log(`CRACKS ${cracks.length} proximity hits at ${MIN.toFixed(2)} to 0.60 m from another mesh, sum ${score.toFixed(2)} m, worst ${cracks.length ? cracks[0].gap.toFixed(3) : 0} m`);
for (const mesh of new Set(cracks.map(c => c.mesh))) {
  const hits = cracks.filter(c => c.mesh === mesh), n = hits.filter(c => c.boundary).length;
  console.log(`  ${mesh}: ${hits.length} hits, ${n} on mesh boundary, ${hits.length - n} within mesh`);
}
for (const c of cracks.slice(0, 12)) console.log(`  ${c.mesh} at (${c.at}) gap ${c.gap.toFixed(3)} m`);
