// pixel-check.mjs (29 Dec 2026, the owner: "no loss in game textures just increased performance"): the proof that nobody sees a difference.
// It stands at random places of a finished map, looks a random way and draws the view at 1280 x 720 as depth only. Then it counts every point of the picture in which
// something would show that the map tells the game to leave out (faster-map.mjs). It must be none: at most 1 point in 100,000 may differ, the edges of far things.
//   node pixel-check.mjs <map.mix> [views=60] [seed=5]        exit 0 nothing lost, 1 something is missing, 2 cannot read
import { pathToFileURL } from 'node:url'; import path from 'node:path';
import { readMix } from './mix-lib.mjs';
import { valueAt } from './lsd-gen.mjs';
import { floorsAt, getBit, objectsOf, opaque, readTables, solidOf } from './faster-map.mjs';

export const RULE = { wide: 1280, high: 720, angle: 90, lost: 1e-5, far: 300 };   // angle: how wide the player sees, in degrees. far: where the game stops, straight ahead
const W = RULE.wide, H = RULE.high, F = W / 2 / Math.tan(Math.PI * RULE.angle / 360), NEAR = 0.3;
const put = (t, v) => [0, 1, 2].map((k) => t[k * 4] * v[0] + t[k * 4 + 1] * v[1] + t[k * 4 + 2] * v[2] + t[k * 4 + 3]);

// one triangle, point by point: draw(point, 1 / depth). Faces turned away are not drawn, as in the game
function paint(t, view, draw) {
  const { e, c, s, sp, cp } = view, q = [t.a, t.b, t.c].map((p) => { const x = p[0] - e[0], y = p[1] - e[1], z = p[2] - e[2], f = x * c + y * s; return [f * cp + z * sp, x * s - y * c, z * cp - f * sp]; }), mx = W / 2 / F * 1.02, my = H / 2 / F * 1.02;
  if (q.every((p) => p[0] < NEAR) || q.every((p) => p[1] > p[0] * mx) || q.every((p) => p[1] < -p[0] * mx) || q.every((p) => p[2] > p[0] * my) || q.every((p) => p[2] < -p[0] * my)) return;
  const [A, B, C] = [t.a, t.b, t.c], n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])];
  if (!t.two && n[0] * (A[0] - e[0]) + n[1] * (A[1] - e[1]) + n[2] * (A[2] - e[2]) >= 0) return;
  const P = []; for (let i = 0; i < 3; i++) { const p = q[i], o = q[(i + 1) % 3]; if (p[0] >= NEAR) P.push(p); if ((p[0] >= NEAR) !== (o[0] >= NEAR)) { const k = (NEAR - p[0]) / (o[0] - p[0]); P.push(p.map((v, j) => v + k * (o[j] - v))); } }
  const S = P.map((p) => [W / 2 + p[1] / p[0] * F, H / 2 - p[2] / p[0] * F, 1 / p[0]]);
  for (let i = 1; i + 1 < S.length; i++) {
    const [a, b, d] = [S[0], S[i], S[i + 1]], K = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]); if (Math.abs(K) < 1e-9) continue;
    const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(a[1], b[1], d[1]) - 0.5)), wx = ((b[2] - a[2]) * (d[1] - a[1]) - (d[2] - a[2]) * (b[1] - a[1])) / K, wy = ((d[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (d[0] - a[0])) / K;
    for (let y = y0; y <= y1; y++) {
      const Y = y + 0.5; let l = 1e9, h = -1e9; for (const [p, o] of [[a, b], [b, d], [d, a]]) if ((p[1] <= Y) !== (o[1] <= Y)) { const x = p[0] + (Y - p[1]) / (o[1] - p[1]) * (o[0] - p[0]); l = Math.min(l, x); h = Math.max(h, x); }
      const x0 = Math.max(0, Math.ceil(l - 0.5)), x1 = Math.min(W - 1, Math.floor(h - 0.5)); for (let x = x0; x <= x1; x++) draw(y * W + x, a[2] + (x + 0.5 - a[0]) * wx + (Y - a[1]) * wy);
    }
  }
}
// leaveOut: a table of our own instead of the map's, for the test of this check
export function countLost(entries, { views = 60, seed = 5, leaveOut } = {}) {
  const { list, lsd } = objectsOf(entries), tables = readTables(lsd), g = solidOf(list), tiles = [], T = []; if (!tables) return { why: 'the map has no visibility tables' };
  for (const o of list) {
    const raw = o.s.raw; o.id = raw.readUInt32LE(valueAt(raw, 0xdc2f95, 0)); o.sec = raw.readInt32LE(valueAt(raw, 0xdc2f95, 1)); if (o.vis && o.box && /\.VT\d/.test(o.name)) tiles.push(o);
    for (const { m, t } of o.meshes) { if (m.attr & 0x1000) continue; const v = m.v.map((p) => put(t, p)); m.f.forEach((f, i) => T.push({ a: v[f[0]], b: v[f[1]], c: v[f[2]], o, solid: opaque(m, i) && o.still, two: !!(m.attr & 0x2000) })); }
  }
  let r = seed, n = 0, lost = 0, tries = 0, worst = { points: 0 }; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, depth = new Float32Array(W * H), names = new Map(), clip = 1 / RULE.far;
  while (n < views && tries++ < views * 60) {
    const x = g.lo[0] + rnd() * (g.hi[0] - g.lo[0]), y = g.lo[1] + rnd() * (g.hi[1] - g.lo[1]), floors = floorsAt(g, x, y).filter(([z, room]) => room > 1.9 && z < 28 && g.free(x, y, z + 1.7)); if (!floors.length) continue;
    const [z, room] = floors[Math.floor(rnd() * floors.length)], e = [x, y, z + (room > 5.5 && rnd() > 0.5 ? 4.5 : 1.7)]; let on = null;
    for (const o of tiles) if (x >= o.box.min[0] && x <= o.box.max[0] && y >= o.box.min[1] && y <= o.box.max[1] && o.box.min[2] <= e[2] && (!on || o.box.min[2] > on.box.min[2])) on = o;
    if (!on) continue; n++; const a = rnd() * 2 * Math.PI, p = (rnd() - 0.5) * 0.5, view = { e, c: Math.cos(a), s: Math.sin(a), sp: Math.sin(p), cp: Math.cos(p) }, table = tables.tables.get(on.sec), gone = [];
    depth.fill(clip); for (const t of T) { if (leaveOut ? leaveOut(t.o) : !getBit(table, t.o.id)) gone.push(t); if (t.solid) paint(t, view, (k, w) => { if (w > depth[k]) depth[k] = w; }); }
    const seen = new Set(); for (const t of gone) paint(t, view, (k, w) => { if (w >= depth[k] * 0.99999 && w > clip * 1.003) { seen.add(k); names.set(t.o.name, (names.get(t.o.name) ?? 0) + 1); } });
    lost += seen.size; if (seen.size > worst.points) worst = { points: seen.size, at: e.map((v) => +v.toFixed(1)) };
  }
  return { views: n, lost, of: n * W * H, worst, what: [...names].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const q = countLost(readMix(process.argv[2]).entries, { views: +(process.argv[3] ?? 60), seed: +(process.argv[4] ?? 5) });
  if (q.why) { console.log('FAIL ' + q.why); process.exitCode = 1; } else if (!q.views) { console.log('FAIL no place to look from was found'); process.exitCode = 2; }
  else { const bad = q.lost / q.of > RULE.lost; console.log((bad ? 'FAIL ' : '') + q.lost + ' points lost in ' + q.views + ' full-size views (' + Math.round(q.of / 1e6) + ' million points)' + (q.lost ? '; most from ' + q.worst.at.join(',') + ': ' + q.what.join(', ') : '')); process.exitCode = bad ? 1 : 0; }
}
