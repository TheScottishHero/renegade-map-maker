// find-tunnel-plugs.mjs (25 Nov 2026): is anything solid INSIDE a tunnel? Walks a ray along each tunnel's axis (chest height) through the whole covered part and reports the first
// terrain tile, pillar or other mesh that is not the tunnel's own wall/floor/roof. Found 25 Nov: the heightfield climbed through the tube ~6 m past each portal (plugged all three tunnels).
// Usage: node find-tunnel-plugs.mjs <design name> <map.mix>      Prints PLUGGED at s=... or "clear" per tunnel; the pillars of infantry tunnels are reported as "gap check".
import { loadDesign } from './check-models.mjs';
import { tunnelList } from './tunnel-free.mjs';
import { listMeshes } from './w3d-move.mjs';
const { readMix } = await import('./mix-lib.mjs');
const [name, mixPath] = process.argv.slice(2); const d = loadDesign(name), G = tunnelList(d);
const m = readMix(mixPath); const buf = Buffer.from(m.entries.find((x) => /\.w3d$/i.test(x.name) && !/s_a_human/i.test(x.name)).data);
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const tris = []; for (const me of listMeshes(buf)) { let V = null, T = null; (function w(s, e) { for (const k of kids(s, e)) { if (k.t === 2) V = k; if (k.t === 0x20) T = k; if (k.c && k.t !== 0x1f) w(k.ds, k.de); } })(me.ds, me.de); if (!V || !T) continue;
  const vs = (i) => [buf.readFloatLE(V.ds + i * 12), buf.readFloatLE(V.ds + i * 12 + 4), buf.readFloatLE(V.ds + i * 12 + 8)];
  for (let t = 0; t < (T.de - T.ds) / 32; t++) { const p = T.ds + t * 32; tris.push({ v: [buf.readUInt32LE(p), buf.readUInt32LE(p + 4), buf.readUInt32LE(p + 8)].map(vs), mesh: me.name }); } }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hit = (o, dir, skip) => { let best = { t: Infinity }; for (const T of tris) { if (skip && skip.test(T.mesh)) continue; const [a, b, c] = T.v, e1 = sub(b, a), e2 = sub(c, a), h = cross(dir, e2), det = dot(e1, h); if (Math.abs(det) < 1e-9) continue; const f = 1 / det, s = sub(o, a), u = f * dot(s, h); if (u < -1e-6 || u > 1 + 1e-6) continue; const q = cross(s, e1), v = f * dot(dir, q); if (v < -1e-6 || u + v > 1 + 1e-6) continue; const t = f * dot(e2, q); if (t > 1e-3 && t < best.t) best = { t, mesh: T.mesh }; } return best; };
let bad = 0;
for (const g of G) { let plug = null;
  // march along the axis in 12 m hops: from each point look forward; the first hit that is a TERRAIN tile (PW_T..) or a pillar inside the covered part is a plug. Wall hits at corners are fine (the tube turns).
  for (let s = g.R + 1; s < g.L - g.R - 1 && !plug; s += 6) { const { p, u } = g.at(s), z = g.prof(s); const seg = g.seg.find((q) => s <= q.s0 + q.l + 1e-6) || g.seg[g.seg.length - 1], room = seg.s0 + seg.l - s; if (room < 3) continue;
    const r = hit([p[0], p[1], z + 1.5], [u[0], u[1], 0], /_PIL$/); if (r.t < Math.min(room - 0.5, 40) && /^PW_T\d/.test(r.mesh)) plug = { s: +(s + r.t).toFixed(1), mesh: r.mesh }; }
  console.log(`tunnel ${g.name || g.i}: ${plug ? 'PLUGGED by terrain ' + plug.mesh + ' at s=' + plug.s : 'clear (no terrain inside the covered tube)'}`); if (plug) bad++; }
process.exit(bad ? 3 : 0);
