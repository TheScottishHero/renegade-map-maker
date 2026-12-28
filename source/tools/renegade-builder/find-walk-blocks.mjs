// find-walk-blocks.mjs (25 Nov 2026): can a PLAYER walk along each tunnel from one mouth to the other? Sweeps short forward rays at body heights (0.3..1.8 m above the floor) and at 3 offsets
// (-0.4, 0, +0.4 m) along the whole path, starting 20 m BEFORE the first mouth (outside, on the ground). Reports the first blockage per tunnel: where (path length s), what mesh, how high.
// Usage: node find-walk-blocks.mjs <design name> <map.mix>
import { loadDesign } from './check-models.mjs';
import { tunnelList } from './tunnel-free.mjs';
import { heightAt } from './terrain-field.mjs';
import { listMeshes } from './w3d-move.mjs';
const { readMix } = await import('./mix-lib.mjs');
const [name, mixPath] = process.argv.slice(2); const d = loadDesign(name), G = tunnelList(d);
const m = readMix(mixPath); const buf = Buffer.from(m.entries.find((x) => /\.w3d$/i.test(x.name) && !/s_a_human/i.test(x.name)).data);
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const tris = []; for (const me of listMeshes(buf)) { let V = null, T = null, attr = 0; (function w(s, e) { for (const k of kids(s, e)) { if (k.t === 2) V = k; if (k.t === 0x20) T = k; if (k.t === 0x1f) attr = buf.readUInt32LE(k.ds + 12); if (k.c && k.t !== 0x1f) w(k.ds, k.de); } })(me.ds, me.de); if (!V || !T || !(attr & 0x10)) continue;   // collision meshes only
  const vs = (i) => [buf.readFloatLE(V.ds + i * 12), buf.readFloatLE(V.ds + i * 12 + 4), buf.readFloatLE(V.ds + i * 12 + 8)];
  for (let t = 0; t < (T.de - T.ds) / 32; t++) { const p = T.ds + t * 32; tris.push({ v: [buf.readUInt32LE(p), buf.readUInt32LE(p + 4), buf.readUInt32LE(p + 8)].map(vs), mesh: me.name }); } }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const buckets = new Map(), cell = 4, index = (x, y) => `${x},${y}`;
for (const tri of tris) {
  const xs = tri.v.map(p => p[0]), ys = tri.v.map(p => p[1]);
  for (let x = Math.floor(Math.min(...xs) / cell); x <= Math.floor(Math.max(...xs) / cell); x++) {
    for (let y = Math.floor(Math.min(...ys) / cell); y <= Math.floor(Math.max(...ys) / cell); y++) {
      const key = index(x, y);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(tri);
    }
  }
}
const hit = (o, dir, maxT) => {
  let best = { t: Infinity };
  const near = new Set();
  for (let x = Math.floor((o[0] - maxT) / cell); x <= Math.floor((o[0] + maxT) / cell); x++) {
    for (let y = Math.floor((o[1] - maxT) / cell); y <= Math.floor((o[1] + maxT) / cell); y++) {
      for (const tri of buckets.get(index(x, y)) ?? []) near.add(tri);
    }
  }
  for (const { v: [a, b, c], mesh } of near) {
    const e1 = sub(b, a), e2 = sub(c, a), h = cross(dir, e2), det = dot(e1, h);
    if (Math.abs(det) < 1e-9) continue;
    const f = 1 / det, s = sub(o, a), u = f * dot(s, h);
    if (u < -1e-6 || u > 1 + 1e-6) continue;
    const q = cross(s, e1), v = f * dot(dir, q);
    if (v < -1e-6 || u + v > 1 + 1e-6) continue;
    const t = f * dot(e2, q);
    if (t > 1e-3 && t <= maxT && t < best.t) best = { t, mesh };
  }
  return best;
};
console.log(`${tris.length} collision triangles`);
for (const g of G) { let first = null;
  // ground height under the path: use the profile where the tunnel is below ground, else d.terrain floor_z
  for (let s = -20; s < g.L + 20 && !first; s += 0.5) { const sc = Math.max(0, Math.min(g.L, s)), { p, u } = g.at(sc), ext = s < 0 ? s : s > g.L ? s - g.L : 0, px = p[0] + u[0] * ext, py = p[1] + u[1] * ext, nrm = [-u[1], u[0]], zf = s < 0 || s > g.L ? heightAt(d, px, py) : g.prof(sc);   // outside the tube the real ground height (bumpy), not flat
    for (const off of [0, -0.5, 0.5, -0.3, 0.3]) for (const h of [0.2, 0.45, 0.9, 1.5, 1.85]) { const o = [px + nrm[0] * off, py + nrm[1] * off, zf + h]; const r = hit(o, [u[0], u[1], 0], 0.8); if (r.t < 0.6 && !(h < 0.5 && /_FLR$/.test(r.mesh))) { first = { s, off, h, mesh: r.mesh, dist: r.t }; break; } } if (first) break; }
  console.log(`tunnel ${g.name || g.i}: ${first ? `BLOCKED at s=${first.s} (mouth is at s=0 and s=${g.L.toFixed(0)}; ramp ${g.R.toFixed(0)} m) by ${first.mesh} at body height ${first.h} m, ${first.dist.toFixed(2)} m ahead, sideways offset ${first.off}` : 'walkable along the whole path (20 m outside to 20 m outside)'}`); }
