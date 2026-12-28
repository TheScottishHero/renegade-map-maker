// find-overlaps.mjs (2 Dec, the owner: "we put the textures on top of each other ... that's the issue of the dots"): on the BUILT map mesh, finds pairs of
// triangles from DIFFERENT meshes that lie in the same plane (within 3 cm) and overlap: they fight for the same pixels (flicker, dots). Tunnel meshes vs
// everything near the tunnels. Usage: node find-overlaps.mjs <map.mix> [plane tolerance m, default 0.03]
import { listMeshes } from './w3d-move.mjs';
const { readMix } = await import('./mix-lib.mjs');
const [mixPath, tolArg] = process.argv.slice(2), TOL = Number(tolArg ?? 0.03);
const m = readMix(mixPath), buf = Buffer.from(m.entries.find((x) => /\.w3d$/i.test(x.name) && !/s_a_human/i.test(x.name)).data);
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const T = [];
for (const me of listMeshes(buf)) { let V = null, F = null; (function w(s, e) { for (const k of kids(s, e)) { if (k.t === 2) V = k; if (k.t === 0x20) F = k; if (k.c && k.t !== 0x1f) w(k.ds, k.de); } })(me.ds, me.de); if (!V || !F) continue;
  const v = (i) => [buf.readFloatLE(V.ds + i * 12), buf.readFloatLE(V.ds + i * 12 + 4), buf.readFloatLE(V.ds + i * 12 + 8)];
  for (let t = 0; t < (F.de - F.ds) / 32; t++) { const p = F.ds + t * 32, P = [v(buf.readUInt32LE(p)), v(buf.readUInt32LE(p + 4)), v(buf.readUInt32LE(p + 8))];
    const e1 = P[1].map((x, i) => x - P[0][i]), e2 = P[2].map((x, i) => x - P[0][i]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], L = Math.hypot(...n); if (L < 1e-6) continue;
    const N = n.map((x) => x / L); T.push({ mesh: me.name, P, N, d: N[0] * P[0][0] + N[1] * P[0][1] + N[2] * P[0][2], c: [0, 1, 2].map((i) => (P[0][i] + P[1][i] + P[2][i]) / 3), area: L / 2 }); } }
const tun = T.filter((t) => /TUN/i.test(t.mesh)), near = new Map(), B = 6, key = (x, y) => Math.floor(x / B) * 100000 + Math.floor(y / B);
for (const t of T) { const xs = t.P.map((p) => p[0]), ys = t.P.map((p) => p[1]); for (let i = Math.floor(Math.min(...xs) / B); i <= Math.floor(Math.max(...xs) / B); i++) for (let j = Math.floor(Math.min(...ys) / B); j <= Math.floor(Math.max(...ys) / B); j++) { const k = i * 100000 + j; if (!near.has(k)) near.set(k, []); near.get(k).push(t); } }
// overlap test: project both onto the plane's two main axes and test a few interior sample points of A inside B
const axes = (N) => { const a = N.map(Math.abs); return a[2] >= a[0] && a[2] >= a[1] ? [0, 1] : a[0] >= a[1] ? [1, 2] : [0, 2]; };
const inside = (q, P, [u, v]) => { const d = (a, b, c) => (b[u] - a[u]) * (c[v] - a[v]) - (b[v] - a[v]) * (c[u] - a[u]); const s1 = d(P[0], P[1], q), s2 = d(P[1], P[2], q), s3 = d(P[2], P[0], q); return (s1 > 1e-4 && s2 > 1e-4 && s3 > 1e-4) || (s1 < -1e-4 && s2 < -1e-4 && s3 < -1e-4); };
const found = new Map();
for (const a of tun) { if (a.area < 0.01) continue; const ax = axes(a.N), samples = [a.c, ...a.P.map((p) => p.map((x, i) => x * 0.6 + a.c[i] * 0.4))];
  for (const b of near.get(key(a.c[0], a.c[1])) || []) { if (b.mesh === a.mesh || b === a) continue; if (Math.abs(a.N[0] * b.N[0] + a.N[1] * b.N[1] + a.N[2] * b.N[2]) < 0.995) continue;
    if (samples.every((q) => Math.abs(b.N[0] * q[0] + b.N[1] * q[1] + b.N[2] * q[2] - b.d) > TOL)) continue;
    if (!samples.some((q) => inside(q, b.P, ax))) continue;
    const pk = [a.mesh, b.mesh].sort().join(' / '), f = found.get(pk) || { n: 0, at: a.c.map((x) => +x.toFixed(1)), gap: 0 }; f.n++; f.gap = Math.max(f.gap, Math.min(...samples.map((q) => Math.abs(b.N[0] * q[0] + b.N[1] * q[1] + b.N[2] * q[2] - b.d)))); found.set(pk, f); } }
const list = [...found.entries()].sort((p, q) => q[1].n - p[1].n);
console.log(`${list.length} mesh pairs share a plane and overlap (tolerance ${TOL} m)`); for (const [k, f] of list.slice(0, 20)) console.log(`  ${k}: ${f.n} triangles, e.g. at (${f.at}), plane gap ${f.gap.toFixed(3)} m`);
process.exitCode = list.length ? 1 : 0;
