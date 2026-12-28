// cool-ruins.mjs (28 Dec 2026): ruins and old stone things that are also good cover, for temples, castles, old towns and the jungle.
// Middle at 0,0, front towards -y, foot 0.3 m in the ground. Every opening is at least 1.6 m wide or closed. RUIN_GLOW: which of them give light.
import { X, piece as P, each, PAIR } from './cool-draw.mjs';
const S = 2.5, E = 1e-5;
const dice = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
// a wall cut out of one sheet: lo(u) and hi(u) are its lower and upper line, us the places where they bend or jump. along 'x' or 'y', thick from a to c. Closed on all sides
function slab(t, tex, us, lo, hi, a, c, { along = 'x', top = tex } = {}) {
  const at = (u, v, z) => (along === 'x' ? [u, v, z] : [v, u, z]), put = (tx, p, uv) => { const q = [], w = []; p.forEach((v, i) => { const o = p[(i + p.length - 1) % p.length]; if (Math.hypot(v[0] - o[0], v[1] - o[1], v[2] - o[2]) > 1e-4) { q.push(at(...v)); w.push(uv[i]); } }); if (q.length < 3) return; if (along !== 'x') { q.reverse(); w.reverse(); } t.face(tx, q, w); };
  const F = (p) => p.map((v) => [v[0] / S, v[2] / S]), B = (p) => p.map((v) => [v[0] / S, v[1] / S]), N = (p) => p.map((v) => [v[1] / S, v[2] / S]);
  const g = [...new Set(us.map((u) => +u.toFixed(4)))].sort((p, q) => p - q), st = [];
  for (let i = 0; i + 1 < g.length; i++) { const [p, q] = [g[i], g[i + 1]], v = [lo(p + E), lo(q - E), hi(p + E), hi(q - E)]; st.push(v[2] - v[0] < 0.005 && v[3] - v[1] < 0.005 ? null : [p, q, v[0], v[1], Math.max(v[0], v[2]), Math.max(v[1], v[3])]); }
  const side = (u, z0, z1, right) => { if (z1 - z0 < 0.004) return; const p = right ? [[u, a, z0], [u, c, z0], [u, c, z1], [u, a, z1]] : [[u, c, z0], [u, a, z0], [u, a, z1], [u, c, z1]]; put(tex, p, N(p)); };
  st.forEach((s, i) => {
    if (s) { const [p, q, l0, l1, h0, h1] = s; let f = [[p, a, l0], [q, a, l1], [q, a, h1], [p, a, h0]]; put(tex, f, F(f)); f = [[q, c, l1], [p, c, l0], [p, c, h0], [q, c, h1]]; put(tex, f, F(f)); f = [[p, a, h0], [q, a, h1], [q, c, h1], [p, c, h0]]; put(top, f, B(f)); f = [[p, c, l0], [q, c, l1], [q, a, l1], [p, a, l0]]; put(tex, f, B(f)); t.note(along === 'x' ? [p, q, a, c] : [a, c, p, q], Math.min(l0, l1), Math.max(h0, h1)); }
  });
  for (let i = 0; i <= st.length; i++) { const L = st[i - 1], R = st[i], u = g[i]; const l = L ? [L[3], L[5]] : null, r = R ? [R[2], R[4]] : null; const less = (m, o, right) => { if (!m) return; if (!o || o[1] <= m[0] || o[0] >= m[1]) return side(u, ...m, right); side(u, m[0], Math.min(m[1], o[0]), right); side(u, Math.max(m[0], o[1]), m[1], right); }; less(l, r, true); less(r, l, false); }
}
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// lower line of a wall with arches in it: arches = [middle, half width, height where the bow begins, height of the bow, pointed?]
const under = (arches, foot = -0.3) => (u) => { for (const [m, w, s, r, sharp] of arches) { const d = Math.abs(u - m); if (d < w) return sharp ? s + r / Math.sqrt(3) * Math.sqrt(Math.max(0, 4 - (d / w + 1) ** 2)) : s + r * Math.sqrt(Math.max(0, 1 - (d / w) ** 2)); } return foot; };
const bends = (arches, n = 8) => arches.flatMap(([m, w]) => Array.from({ length: n + 1 }, (_, i) => m - w * Math.cos(Math.PI * i / n)));
// a broken upper line: pairs [from, height] in steps, as stones break out
const steps = (list) => (u) => { let h = list[0][1]; for (const [p, z] of list) if (u >= p) h = z; return h; };
const cuts = (list) => list.map((q) => q[0]);
// the ring of cut stones round a round bow, on the front and the back
function bow(t, tex, [m, w, s, r], a, c, n = 9, wide = 0.42, out = 0.06, skip = []) { each(n, (k) => { if (skip.includes(k)) return; const f = Math.PI * (k + 0.5) / n, x = m - (w + wide / 2 - 0.02) * Math.cos(f), z = s + (r + wide / 2 - 0.02) * Math.sin(f); t.obox(tex, [x, (a + c) / 2, z], [wide, c - a + out * 2, Math.PI * (w + r) / 2 / n * 1.12], 0, Math.PI - f, 0); }); }
// stones that fell: [x, y, size, turn]
const fallen = (t, tex, list) => list.forEach(([x, y, s, a], k) => t.obox(tex, [x, y, s * 0.17], [s * 1.25, s * 0.85, s * 0.62], a, k % 2 ? 0.14 : -0.1, k % 3 ? 0.1 : -0.08));
const debris = (t, tex, x, y, rx, ry, n, seed, big = 0.7) => { const d = dice(seed); fallen(t, tex, Array.from({ length: n }, () => { const a = d() * 6.28, r = Math.sqrt(d()); return [x + rx * r * Math.cos(a), y + ry * r * Math.sin(a), big * (0.45 + 0.55 * d()), d() * 3]; })); };
// a skin through rings of points, closed at both ends; nothing of it goes deeper than the foot
function skin(t, tex, rings, uvs = 1.6) {
  const n = rings[0].length, m0 = rings.map((r) => [0, 1, 2].map((k) => r.reduce((s, p) => s + p[k], 0) / n)), ax = m0.at(-1).map((v, k) => v - m0[0][k]), nn = [0, 1, 2].map((k) => { const [i, j] = [(k + 1) % 3, (k + 2) % 3]; return rings[1].reduce((s, p, q) => { const o = rings[1][(q + 1) % n]; return s + p[i] * o[j] - p[j] * o[i]; }, 0); }), out = ax[0] * nn[0] + ax[1] * nn[1] + ax[2] * nn[2] > 0;   // rings that run the other way round are turned
  const R = (out ? rings : [...rings].reverse()).map((r) => r.map((p) => [p[0], p[1], Math.max(-0.3, p[2])])), mid = (r) => [0, 1, 2].map((k) => r.reduce((s, p) => s + p[k], 0) / n), tri = (a, b, c, u) => { const v = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k]); if (Math.hypot(v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]) > 1e-5) t.face(tex, [a, b, c], u); };
  for (let i = 0; i + 1 < R.length; i++) each(n, (k) => { const q = (k + 1) % n, u = [[k * uvs / n, i / 3], [(k + 1) * uvs / n, i / 3], [(k + 1) * uvs / n, (i + 1) / 3], [k * uvs / n, (i + 1) / 3]]; tri(R[i][k], R[i][q], R[i + 1][q], [u[0], u[1], u[2]]); tri(R[i][k], R[i + 1][q], R[i + 1][k], [u[0], u[2], u[3]]); });
  const flat = (p) => [p[0] / S + p[2] / S, p[1] / S + p[2] / S], a = mid(R[0]), b = mid(R.at(-1)); each(n, (k) => { const q = (k + 1) % n; tri(a, R[0][q], R[0][k], [a, R[0][q], R[0][k]].map(flat)); tri(b, R.at(-1)[k], R.at(-1)[q], [b, R.at(-1)[k], R.at(-1)[q]].map(flat)); });
  for (let i = 0; i + 1 < R.length; i++) { const p = [...R[i], ...R[i + 1]], f = (k) => [Math.min(...p.map((v) => v[k])), Math.max(...p.map((v) => v[k]))]; t.note([...f(0), ...f(1)], ...f(2)); }
}
// rings for skin(): round an axis along x, y or z. parts = [place along, side 1, side 2, half size 1, half size 2]
const TURN = { x: (a, p, q) => [a, p, q], y: (a, p, q) => [q, a, p], z: (a, p, q) => [p, q, a] };
const rings = (axis, parts, n = 12, sq = 1) => parts.map(([a, p, q, r, s, tip = 0]) => Array.from({ length: n }, (_, k) => { const f = 2 * Math.PI * k / n, c = Math.cos(f), d = Math.sin(f), e = (v) => Math.sign(v) * Math.abs(v) ** sq; return TURN[axis](a + tip * Math.cos(f * 3 + 1), p + r * e(c), q + s * e(d)); }));
// a bent bar (a root, a rope of stone): each length starts a little inside the one before
const root = (t, tex, pts, r0, r1, n = 6) => pts.slice(1).forEach((q, i) => { const p = pts[i], m = pts.length - 1, a = r0 + (r1 - r0) * i / m, b = r0 + (r1 - r0) * (i + 1) / m, l = Math.hypot(...q.map((v, k) => v - p[k])), f = i ? a * 0.45 / l : 0; t.tube(p.map((v, k) => v - (q[k] - v) * f), q, a, tex, n, b); });
// a column with grooves, in drums; from p to q
function shaft(t, tex, p, q, r, r2 = r, n = 20) { const d = q.map((v, k) => v - p[k]), l = Math.hypot(...d), f = d.map((v) => v / l), u = Math.abs(f[2]) > 0.95 ? [1, 0, 0] : [-f[1] / Math.hypot(f[0], f[1]), f[0] / Math.hypot(f[0], f[1]), 0], v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]]; skin(t, tex, [[p, r], [q, r2]].map(([c, w]) => Array.from({ length: n }, (_, k) => { const a = 2 * Math.PI * k / n, g = w * (k % 2 ? 0.89 : 1); return c.map((z, i) => z + g * (u[i] * Math.cos(a) + v[i] * Math.sin(a))); })), 3); }
// part of a round wall between angles a0 and a1 (degrees), n pieces; hi(k) = height of piece k, 0 = open
function curve(t, tex, [cx, cy], r, R, a0, a1, n, z0, hi, top = tex) {
  const at = (w, k, z) => { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; return [cx + w * Math.cos(a), cy + w * Math.sin(a), z]; }, ring = Math.abs(a1 - a0) > 359, H = (k) => (ring ? hi((k + n) % n) : k < 0 || k >= n ? 0 : hi(k)), L = (w, k) => w * (a1 - a0) * k / n * Math.PI / 180 / S;
  each(n, (k) => { const h = H(k); if (!(h > z0)) return; const f = (tx, p, uv) => t.face(tx, p, uv), v = [z0 / S, h / S]; f(tex, [at(R, k, z0), at(R, k + 1, z0), at(R, k + 1, h), at(R, k, h)], [[L(R, k), v[0]], [L(R, k + 1), v[0]], [L(R, k + 1), v[1]], [L(R, k), v[1]]]); f(tex, [at(r, k + 1, z0), at(r, k, z0), at(r, k, h), at(r, k + 1, h)], [[L(r, k + 1), v[0]], [L(r, k), v[0]], [L(r, k), v[1]], [L(r, k + 1), v[1]]]);
    let p = [at(r, k, h), at(R, k, h), at(R, k + 1, h), at(r, k + 1, h)]; f(top, p, p.map((q) => [q[0] / S, q[1] / S])); p = [at(r, k + 1, z0), at(R, k + 1, z0), at(R, k, z0), at(r, k, z0)]; f(tex, p, p.map((q) => [q[0] / S, q[1] / S]));
    for (const [j, o] of [[k, H(k - 1)], [k + 1, H(k + 1)]]) { const m = Math.max(z0, o); if (m >= h) continue; const q = [at(r, j, m), at(R, j, m), at(R, j, h), at(r, j, h)]; if (j !== k) q.reverse(); f(tex, q, q.map((c) => [(Math.abs(Math.hypot(c[0] - cx, c[1] - cy) - r) < 0.01 ? 0 : R - r) / S, c[2] / S])); }
    const c = [at(r, k, 0), at(r, k + 1, 0), at(R, k, 0), at(R, k + 1, 0)], b = (i) => [Math.min(...c.map((q) => q[i])), Math.max(...c.map((q) => q[i]))]; t.note([...b(0), ...b(1)], z0, h); });
}
export const RUINS = {
  'rl-aqueduct': P('Broken aqueduct, two arches', 'carried water to an old town: across a road or a dry valley; drive through under it', (t) => {
    const { b } = t, A = [[-2.6, 1.9, 3.6, 1.9], [2.6, 1.9, 3.6, 1.9]], top = [[-5.9, 6.5], [3, 6.5], [3.5, 6.1], [4.1, 5.5], [4.6, 5], [5.1, 4.3], [5.5, 3.7]];
    slab(t, X.stone, [-5.9, 5.9, ...bends(A), ...cuts(top)], under(A), steps(top), -0.85, 0.85, { top: X.rough });
    for (const q of A) bow(t, X.sand, q, -0.85, 0.85, 9, 0.45, 0.06);
    for (const [x, w] of [[-5.2, 0.7], [0, 0.7], [5.2, 0.7]]) { b(x - w - 0.14, x + w + 0.14, -1.05, 1.05, -0.3, 0.55, X.rough, X.clean); b(x - w - 0.1, x + w + 0.1, -0.97, 0.97, 3.35, 3.6, X.sand); }
    b(-5.98, 3, -0.97, 0.97, 6.35, 6.55, X.sand);
    const p1 = [[-5.9, 7.25], [1.2, 7], [1.9, 6.8]], p2 = [[-5.9, 7.25], [-1.4, 6.75], [-0.6, 7.25], [2.2, 6.9]]; slab(t, X.stone, [2.5, ...cuts(p1)], () => 6.5, steps(p1), -0.85, -0.45, { top: X.rough }); slab(t, X.stone, [2.9, ...cuts(p2)], () => 6.5, steps(p2), 0.45, 0.85, { top: X.rough }); b(-5.85, 2.4, -0.45, 0.45, 6.5, 6.62, X.moss);
    fallen(t, X.stone, [[4.9, -1.9, 1.1, 0.4], [3.9, -2.3, 0.7, 1.2], [5.6, -2.6, 0.6, 2], [5.2, 1.8, 0.95, 0.9], [4.3, 2.1, 0.6, 0.2]]);
  }),
  'rl-towerstump': P('Stump of a round tower, open at the front', 'a watch tower that was shot down: on a rise, a corner of an old wall; stand inside behind 1 m of stone', (t) => {
    const h = [3.6, 4, 4.8, 5.2, 5.6, 5.6, 5, 4.4, 4.4, 3.4, 2.8, 2.2, 1.6, 1.2, 0, 0, 1.4, 1.9, 2.6, 3.1];
    curve(t, X.stone, [0, 0], 2.9, 3.9, 0, 360, 20, -0.3, (k) => h[k], X.rough); curve(t, X.rough, [0, 0], 3.85, 4.12, 0, 360, 20, -0.3, (k) => (h[k] ? 0.7 : -1), X.clean);
    curve(t, X.sand, [0, 0], 3.85, 4.02, 0, 360, 20, 3.1, (k) => (h[k] > 3.4 ? 3.35 : 0));
    curve(t, X.sand, [0, 0], 2.62, 2.95, 18, 180, 9, 2.75, (k) => 3); t.pool(X.cobble, 0, 0, 0.06, 2.95, 20);
    for (const a of [27, 81, 135]) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); t.obox(X.sand, [3.84 * c, 3.84 * s, 1.9], [0.16, 0.75, 1.5], a * Math.PI / 180); t.obox(X.dark, [3.9 * c, 3.9 * s, 1.9], [0.08, 0.18, 1.15], a * Math.PI / 180); }
    fallen(t, X.stone, [[-1.9, -4.7, 1.2, 0.5], [-3.1, -4.4, 0.8, 1.4], [2.1, -4.8, 1, 2.1], [3.2, -4.3, 0.7, 0.2], [-2.7, -5.5, 0.6, 1], [4.6, -2.6, 0.9, 0.8], [-4.8, -1.8, 0.8, 0.3]]);
  }),
  'rl-churchruin': P('Ruined church, end wall with its tall window', 'at the edge of a lost village or by an old graveyard: walk in from the front', (t) => {
    const { b, tube, taper } = t, Y = 3.6, W = [[0, 1.25, 4.2, 2.1, true]], g = [[-4.4, 0]], hi = (u) => (u < -3.9 ? 5.4 : u > 3.5 ? 4.9 : u > 2.9 ? 5.8 : u > 2.3 ? 6.6 : 5.4 + (4.4 - Math.abs(u)) * 0.82);
    b(-4.5, 4.5, -3.9, 4.5, -0.3, 0.12, X.rough, X.cobble);
    slab(t, X.stone, [-4.4, 4.4], () => -0.3, () => 2, Y, Y + 0.75); slab(t, X.stone, [-4.4, 4.4, -3.9, 0, 2.3, 2.9, 3.5, ...bends(W, 12)], under(W, 2), hi, Y, Y + 0.75, { top: X.rough });
    b(-1.45, 1.45, Y - 0.12, Y + 0.87, 1.88, 2.06, X.sand); b(-0.09, 0.09, Y + 0.28, Y + 0.46, 2, 4.9, X.sand);
    for (const s of PAIR) { root(t, X.sand, [[0, Y + 0.37, 4.85], [s * 0.25, Y + 0.37, 5.3], [s * 0.62, Y + 0.37, 5.55]], 0.08, 0.08, 6); root(t, X.sand, [[0, Y + 0.37, 3.9], [s * 0.14, Y + 0.37, 4.35], [s * 0.6, Y + 0.37, 4.8], [s * 1.0, Y + 0.37, 4.45], [s * 1.24, Y + 0.37, 4]], 0.07, 0.07, 6);
      root(t, X.sand, span(0, 1, 7).map((k) => { const x = 1.36 * (1 - k); return [s * x, Y - 0.02, 4.2 + 2.25 / Math.sqrt(3) * Math.sqrt(Math.max(0, 4 - (x / 1.36 + 1) ** 2))]; }), 0.11, 0.11, 6); tube([s * 1.36, Y - 0.02, 2], [s * 1.36, Y - 0.02, 4.25], 0.11, X.sand, 6);
      const o = (p, q) => (s < 0 ? [-q, -p] : [p, q]), top = s < 0 ? [[-3.9, 1], [-3.1, 1.5], [-2.4, 2.1], [-1.7, 1.7], [-0.9, 2.9], [0.2, 3.4], [1.3, 3.1], [2.1, 4.2], [2.9, 4.9]] : [[-3.9, 0.7], [-3.3, 1.1], [-2.5, 0.8], [-1.6, 1.4], [-0.8, 1.2], [0.4, 2], [1.4, 2.6], [2.3, 3.3], [3, 4.1]];
      slab(t, X.stone, [Y + 0.02, ...cuts(top)], () => -0.3, steps(top), ...o(3.75, 4.4), { along: 'y', top: X.rough });
      for (const y of [-1.6, 1.6]) { const h = s < 0 ? [1.5, 2.9][y > 0 ? 1 : 0] : [1, 2.2][y > 0 ? 1 : 0]; b(...o(4.4, 4.95), y - 0.35, y + 0.35, -0.3, h, X.rough, X.sand); } taper(X.rough, s * 4.5, Y + 0.55, -0.3, 4.4, 0.55, 0.38, 0.75, 0.5); }
    fallen(t, X.stone, [[3, 1.8, 1.05, 0.5], [2.4, 2.7, 0.7, 1.3], [-2.9, -3, 0.7, 0.3], [2.8, -3.2, 0.8, 1.9], [5.3, -2.9, 0.7, 0.7]]);
  }),
  'rl-wallbreach': P('City wall with a breach shot through it', 'the old wall of a town or a castle: soldiers go through the hole, 3.4 m wide', (t) => {
    const { b, obox } = t, L = [[-6, 5], [-2.4, 4.6], [-2, 3.8], [-1.75, 2.9], [-1.3, 2.1], [-1.05, 1.1], [-0.8, -1], [2.6, 0.9], [2.85, 1.9], [3.3, 3.1], [3.6, 4], [4, 5]];
    slab(t, X.stone, [6, ...cuts(L)], () => -0.3, (u) => { const h = steps(L)(u); return h < 0 ? -0.3 : h; }, -1, 1, { top: X.cobble });
    b(-6, -1.4, -1.25, 1.25, -0.3, 0.9, X.rough, X.clean); b(3, 6, -1.25, 1.25, -0.3, 0.9, X.rough, X.clean); b(-6, -2.45, -1.12, 1.12, 4.7, 4.95, X.sand); b(4.05, 6, -1.12, 1.12, 4.7, 4.95, X.sand);
    b(-6, -2.45, -1.08, -0.6, 5, 5.55, X.stone, X.clean); b(4.05, 6, -1.08, -0.6, 5, 5.55, X.stone, X.clean); for (const x of [-5.95, -4.5, -3.05, 4.4]) { const w = x === -3.05 ? 0.6 : 0.85; b(x, x + w, -1.08, -0.6, 5.55, 6.3, X.stone); b(x - 0.05, x + w + 0.05, -1.13, -0.55, 6.3, 6.4, X.sand); }
    for (const x of [-4.2, 5]) for (const s of PAIR) { obox(X.sand, [x, s * 1, 2.7], [0.6, 0.12, 1.55]); obox(X.dark, [x, s * 1.05, 2.7], [0.14, 0.06, 1.25]); }
    fallen(t, X.stone, [[-1.5, -1.9, 1.2, 0.5], [3, -1.8, 1.05, 1.2], [-2.4, -2.5, 0.75, 2], [3.9, -2.4, 0.8, 0.4], [-0.9, -2.8, 0.55, 0.9], [2.5, -2.9, 0.5, 0.1], [-1.6, 1.8, 0.95, 1.6], [3.2, 1.9, 1.1, 0.3], [4.2, 2.3, 0.6, 1.2]]); each(9, (k) => obox(X.rough, [-0.6 + (k % 5) * 0.72, -0.7 + (k * 0.61) % 1.5, 0.02], [0.6, 0.45, 0.22], k * 1.3, 0.05));
  }),
  'rl-drybridge': P('Old stone bridge over a dry bed', 'where a stream used to run: walk over it, or hide under the arch; 2.9 m wide on top', (t) => {
    const { obox } = t, A = [[0, 2.4, 0, 2.35]], road = (u) => { const d = Math.abs(u); return d < 1 ? 3.05 - 0.24 * d * d : 2.81 - 0.52 * (d - 1); }, us = [...span(-6, 6, 14), ...bends(A, 12), -1, 0, 1];
    slab(t, X.stone, us, under(A), (u) => Math.max(0.05, road(u)), -1.8, 1.8, { top: X.cobble }); bow(t, X.sand, A[0], -1.8, 1.8, 11, 0.45, 0.07);
    const rail = (a, b, y0, y1, broken) => { const c = broken ?? []; slab(t, X.stone, [a, b, ...us.filter((u) => u > a && u < b), ...cuts(c)], (u) => Math.max(-0.3, road(u) - 0.3), (u) => road(u) + (c.length ? steps(c)(u) : 0.85), y0, y1, { top: X.sand }); };
    rail(-5.9, 5.9, 1.45, 1.92); rail(-5.9, 5.9, -1.92, -1.45, [[-5.9, 0.85], [-0.9, 0.5], [-0.4, 0.2], [0.3, 0.05], [1.5, 0.35], [2.1, 0.85]]);
    for (const s of PAIR) for (const y of [-1.7, 1.7]) { t.b(s * 5.78 - 0.32, s * 5.78 + 0.32, y - 0.32, y + 0.32, -0.3, 1.35, X.rough, X.sand); t.taper(X.sand, s * 5.78, y, 1.35, 1.6, 0.38, 0.1); }
    fallen(t, X.stone, [[0.4, -2.6, 0.95, 0.4], [1.2, -3.1, 0.6, 1.5], [-0.5, -3.2, 0.5, 2.2]]); [[-1.5, 0.6, 0.5], [1.6, -0.7, 0.6], [1.5, 1.1, 0.4], [-1.7, -1.1, 0.42]].forEach(([x, y, r], k) => t.ball(X.rough, x, y, 0.02, r, { n: 8, m: 5, s: [1.2, 0.9, 0.55] }));
  }),
  'rl-fallencols': P('Fallen columns, their drums in a row', 'a temple an earthquake threw down: low cover all along a road or a square', (t) => {
    const { b, tube, obox } = t; b(-6, 6, 1.2, 3.4, -0.3, 0.2, X.rough, X.clean); b(-5.8, 5.8, 1.45, 3.15, 0.2, 0.5, X.sand, X.clean);
    [[-4.6, 1.1, -0.16, 5], [-1.5, 2.1, 0.2, 4], [1.6, 0.35, -0.1, 5], [4.7, 3.3, 0, 0]].forEach(([x, h, lean, n], k) => {
      b(x - 0.72, x + 0.72, 1.6, 3.04, 0.5, 0.68, X.sand); tube([x, 2.32, 0.68], [x, 2.32, 0.88], 0.68, X.sand, 16, 0.58); if (h > 0.4) { shaft(t, X.canvas, [x, 2.32, 0.88], [x, 2.32, 0.88 + h], 0.54, 0.52); if (k !== 1) obox(X.canvas, [x + 0.08, 2.3, 0.88 + h], [0.5, 0.42, 0.24], k, 0.3, 0.15); }
      let y = 0.75; each(n, (i) => { const l = [1.05, 1.2, 0.95, 1.1, 1][i], r = 0.53 - i * 0.018, w = lean + [0, 0.1, -0.12, 0.2, 0.05][i] * (k - 0.5), cx = x + lean * (0.75 - y) * -1 + [0, 0.08, -0.05, 0.16, 0.1][i], dx = Math.sin(w) * l / 2, dy = Math.cos(w) * l / 2, z = r - 0.12 - (i % 2) * 0.06; shaft(t, (i + k) % 2 ? X.canvas : X.sand, [cx - dx, y - dy, z], [cx + dx, y + dy, z], r, r - 0.015, 12); y -= l + [0.1, 0.22, 0.12, 0.3, 0][i]; });
      if (n) { const cx = x + lean * (0.75 - y) * -1 + 0.1; y += 0.1; tube([cx, y + 0.35, 0.4], [cx + 0.05, y + 0.05, 0.42], 0.44, X.sand, 14, 0.6); obox(X.sand, [cx + 0.06, y - 0.1, 0.36], [1.16, 0.34, 1.16], 0.1, 0, 0.12); }
    });
    obox(X.stained, [4.6, -0.7, 0.28], [3, 0.95, 0.9], 1.25, 0.05, 0.08); obox(X.sand, [4.9, -2.9, 0.12], [1.2, 0.9, 0.7], 0.4, 0.2, 0.1); fallen(t, X.canvas, [[3.3, -2.3, 0.7, 1], [-3, -3.4, 0.6, 0.3], [0.1, -4.2, 0.5, 2]]);
  }),
  'rl-templestair': P('Temple stair with broken pillars', 'all that still stands of a big temple: end of an old road; high ground for soldiers, cover behind the pillars', (t) => {
    const { b, tube, obox, pool } = t; each(6, (k) => b(-3.6, 3.6, -3.9 + k * 0.5, -3.4 + k * 0.5, -0.3, 0.25 * (k + 1), X.sand, X.clean)); b(-5.4, 5.4, -0.9, 3.9, -0.3, 1.5, X.stone, X.clean); b(-5.55, 5.55, -1.02, 4.05, 1.3, 1.52, X.sand, X.clean); b(-5.6, 5.6, -0.95, 4.1, -0.3, 0.35, X.rough, X.clean);
    for (const s of PAIR) { const o = (p, q) => (s < 0 ? [-q, -p] : [p, q]); b(...o(3.6, 4.9), -3.9, -0.9, -0.3, 1.3, X.stone, X.clean); b(...o(3.55, 4.95), -4, -1.02, 1.3, 1.52, X.sand, X.clean); tube([s * 4.25, -3.2, 1.52], [s * 4.25, -3.2, 1.85], 0.45, X.sand, 14, 0.26); tube([s * 4.25, -3.2, 1.85], [s * 4.25, -3.2, 2.3], 0.28, X.gold, 14, 0.66); pool(X.coal, s * 4.25, -3.2, 2.32, 0.6, 14); }
    [[-4.4, 5], [-1.5, 5], [1.5, 2.7], [4.4, 1.2]].forEach(([x, h], k) => { b(x - 0.65, x + 0.65, -0.55, 0.75, 1.52, 1.72, X.sand); tube([x, 0.1, 1.72], [x, 0.1, 1.92], 0.62, X.sand, 16, 0.52); shaft(t, X.canvas, [x, 0.1, 1.92], [x, 0.1, 1.92 + h * 0.8], 0.5, 0.44); const z = 1.92 + h * 0.8; if (k < 2) { tube([x, 0.1, z], [x, 0.1, z + 0.35], 0.42, X.sand, 16, 0.68); b(x - 0.7, x + 0.7, -0.6, 0.8, z + 0.35, z + 0.55, X.sand); } else obox(X.canvas, [x + 0.06, 0.12, z], [0.5, 0.4, 0.26], k, 0.3, 0.2); });
    b(-5.1, -0.8, -0.5, 0.7, 6.47, 7.15, X.trim, X.sand); b(-5.25, -0.7, -0.65, 0.85, 7.15, 7.4, X.sand); slab(t, X.stone, [-5.1, -4.1, -3, -1.6, 0.2, 2.6, 3.4, 5.1], () => 1.5, steps([[-5.1, 4.4], [-4.1, 3.9], [-3, 3.1], [-1.6, 2.5], [0.2, 2.3], [2.6, 2.7], [3.4, 3.4]]), 3, 3.75, { top: X.rough });
    shaft(t, X.canvas, [1.9, 1.7, 1.97], [3.7, 1.35, 1.97], 0.47, 0.45); obox(X.sand, [1.4, -4.75, 0.2], [1.7, 0.8, 0.75], 0.25, 0.06, 0.12);
  }),
  'rl-colossus': P('Fallen stone giant beside his own feet', 'a king who wanted to be remembered: alone in the desert or in an old square; the body is cover for a tank', (t) => {
    const { b, obox, tube } = t, C = X.canvas; b(-5.9, -2.5, -2.1, 2.1, -0.3, 0.5, X.rough, X.clean); b(-5.65, -2.75, -1.85, 1.85, 0.5, 1.7, X.sand, X.sand); b(-5.8, -2.6, -2, 2, 1.7, 1.95, X.trim, X.sand); b(-5.1, -3.3, -1.9, -1.85, 0.75, 1.45, X.relief);
    for (const [s, h] of [[-1, 2.5], [1, 1.5]]) { const x = -4.2 + s * 0.62; skin(t, C, rings('y', [[-1.6, x, 2.02, 0.3, 0.12], [-1.5, x, 2.1, 0.42, 0.22], [-0.9, x, 2.18, 0.42, 0.34], [-0.2, x, 2.3, 0.38, 0.48], [0.5, x, 2.26, 0.38, 0.42], [0.72, x, 2.15, 0.28, 0.25]], 10, 0.75)); each(4, (k) => obox(C, [x - 0.3 + k * 0.2, -1.62, 2.03], [0.15, 0.24, 0.17])); skin(t, C, rings('z', [[2.2, x, 0.1, 0.36, 0.44], [2.7, x, 0.12, 0.34, 0.38], [3.3, x, 0.16, 0.43, 0.48], [2.2 + h, x, 0.14, 0.42, 0.46, 0.14]], 10)); }
    // the body on its back, head to the right
    skin(t, C, rings('x', [[-1.2, 0.2, 0.3, 0.95, 0.62, 0.12], [-0.6, 0.2, 0.36, 0.92, 0.66], [0.3, 0.15, 0.5, 1.12, 0.78], [1.1, 0.1, 0.58, 1.4, 0.88], [1.75, 0.1, 0.55, 1.62, 0.8], [2.15, 0.1, 0.5, 1.45, 0.62], [2.4, 0.1, 0.48, 0.7, 0.48]], 14, 0.8));
    skin(t, X.gold, rings('x', [[-0.75, 0.2, 0.36, 0.99, 0.7], [-0.45, 0.19, 0.39, 1.01, 0.72]], 14, 0.8)); skin(t, X.gold, rings('x', [[1.98, 0.1, 0.52, 1.6, 0.8], [2.16, 0.1, 0.5, 1.5, 0.67]], 14, 0.8)); for (const s of PAIR) skin(t, C, rings('x', [[0.55, 0.1 + s * 0.55, 1.18, 0.2, 0.05], [0.95, 0.1 + s * 0.58, 1.22, 0.5, 0.22], [1.5, 0.1 + s * 0.58, 1.2, 0.52, 0.2], [1.8, 0.1 + s * 0.55, 1.1, 0.25, 0.06]], 10));
    skin(t, X.sand, rings('x', [[1.9, -1.55, 0.45, 0.42, 0.45], [1.2, -1.75, 0.4, 0.42, 0.42], [0.3, -1.85, 0.25, 0.34, 0.34, 0.1]], 8)); skin(t, X.sand, rings('x', [[1.95, 1.75, 0.42, 0.42, 0.45], [1.1, 1.95, 0.32, 0.42, 0.42], [0, 2.05, 0.2, 0.36, 0.34], [-1, 1.95, 0.12, 0.28, 0.27], [-1.5, 1.85, 0.08, 0.34, 0.16], [-2, 1.8, 0.05, 0.26, 0.1]], 8));
    // the head broke off and rolled a little: face to the sky, a tall crown
    skin(t, C, rings('x', [[2.75, -0.1, 0.4, 0.42, 0.42, 0.1], [3.1, -0.1, 0.42, 0.42, 0.44], [3.2, -0.1, 0.55, 0.5, 0.62], [3.55, -0.1, 0.55, 0.68, 0.76], [4, -0.1, 0.55, 0.76, 0.78], [4.4, -0.1, 0.52, 0.76, 0.7]], 12)); skin(t, X.gold, rings('x', [[4.3, -0.1, 0.52, 0.86, 0.82], [4.55, -0.1, 0.52, 0.86, 0.82]], 12)); skin(t, X.sand, rings('x', [[4.5, -0.1, 0.52, 0.8, 0.75], [5.1, -0.1, 0.55, 0.92, 0.86], [5.6, -0.1, 0.55, 0.8, 0.74, 0.1]], 12));
    skin(t, C, rings('x', [[3.62, -0.1, 1.28, 0.2, 0.12], [3.72, -0.1, 1.4, 0.17, 0.2], [4.15, -0.1, 1.24, 0.09, 0.12]], 8)); obox(X.sand, [3.45, -0.1, 1.24], [0.09, 0.46, 0.12]); obox(X.sand, [3.35, -0.1, 1.17], [0.08, 0.4, 0.12]); skin(t, X.sand, rings('x', [[2.95, -0.1, 1.1, 0.16, 0.12], [3.25, -0.1, 1.05, 0.22, 0.16]], 8)); for (const s of PAIR) { obox(C, [4.18, -0.1 + s * 0.32, 1.27], [0.1, 0.4, 0.14], 0, 0, -s * 0.25); obox(X.dark, [4.06, -0.1 + s * 0.32, 1.23], [0.07, 0.3, 0.08], 0, 0, -s * 0.25); obox(C, [3.95, -0.1 + s * 0.78, 0.55], [0.42, 0.14, 0.28]); }
    fallen(t, C, [[-1.8, -0.7, 0.9, 0.5], [-1.9, -2.2, 0.6, 1.5], [3.1, -1.9, 0.6, 0.8], [-0.7, -2.6, 0.5, 2]]);
  }),
  'rl-wellhouse': P('Well house, a roof over an old stone well', 'the middle of an old town, a castle yard or a crossroads: water and cover', (t) => {
    const { b, tube, gable, obox, rope } = t; b(-2.5, 2.5, -2.5, 2.5, -0.3, 0.15, X.rough, X.cobble); b(-1.9, 1.9, -1.9, 1.9, 0.15, 0.3, X.sand, X.clean);
    for (const s of PAIR) { b(-1.55, 1.55, ...(s < 0 ? [-1.55, -1.1] : [1.1, 1.55]), 0.3, 1.15, X.stone); b(...(s < 0 ? [-1.55, -1.1] : [1.1, 1.55]), -1.1, 1.1, 0.3, 1.15, X.stone); b(-1.65, 1.65, ...(s < 0 ? [-1.65, -1.02] : [1.02, 1.65]), 1.15, 1.3, X.sand); b(...(s < 0 ? [-1.65, -1.02] : [1.02, 1.65]), -1.02, 1.02, 1.15, 1.3, X.sand); }
    b(-1.1, 1.1, -1.1, 1.1, 0.3, 1, X.water);
    for (const x of PAIR) for (const y of PAIR) { b(x * 1.33 - 0.24, x * 1.33 + 0.24, y * 1.33 - 0.24, y * 1.33 + 0.24, 1.3, 1.5, X.sand); tube([x * 1.33, y * 1.33, 1.5], [x * 1.33, y * 1.33, 3], 0.17, X.canvas, 10, 0.15); b(x * 1.33 - 0.24, x * 1.33 + 0.24, y * 1.33 - 0.24, y * 1.33 + 0.24, 3, 3.18, X.sand); }
    for (const s of PAIR) { b(-1.75, 1.75, s * 1.33 - 0.14, s * 1.33 + 0.14, 3.18, 3.45, X.wood); b(s * 1.33 - 0.14, s * 1.33 + 0.14, -1.19, 1.19, 3.18, 3.45, X.wood); }
    gable(X.shake, -2.15, 2.15, -2.2, 2.2, 3.45, 1.55, X.plank); obox(X.wood, [0, 0, 5.02], [4.4, 0.2, 0.14]); for (const s of PAIR) obox(X.wood, [0, s * 2.2, 3.44], [4.36, 0.12, 0.16]);
    tube([-1.4, 0, 2.3], [1.4, 0, 2.3], 0.15, X.wood, 10); for (const s of PAIR) { b(s * 1.33 - 0.09, s * 1.33 + 0.09, -0.14, 0.14, 1.3, 2.52, X.wood); } tube([1.4, 0, 2.3], [1.72, 0, 2.3], 0.03, X.dark, 6); tube([1.72, 0, 2.33], [1.72, 0, 1.95], 0.03, X.dark, 6); tube([1.7, 0, 1.96], [1.98, 0, 1.96], 0.04, X.wood, 6);
    each(4, (k) => tube([-0.22 + k * 0.11, 0, 2.3], [-0.13 + k * 0.11, 0, 2.3], 0.19, X.hay, 10)); rope([0.05, -0.17, 2.3], [0.05, -0.17, 1.72], 0.025); tube([0.05, -0.17, 1.3], [0.05, -0.17, 1.72], 0.17, X.wood, 10, 0.22); tube([0.05, -0.17, 1.42], [0.05, -0.17, 1.47], 0.2, X.dark, 10, 0.21);
    b(-2.35, -1.95, -0.7, 0.7, 0.15, 0.62, X.stone, X.sand);
    tube([-1, -1.33, 3.2], [-1, -1.33, 2.96], 0.02, X.dark, 5); tube([-1, -1.33, 2.9], [-1, -1.33, 2.98], 0.15, X.dark, 8, 0.04); tube([-1, -1.33, 2.64], [-1, -1.33, 2.9], 0.1, X.glass, 8); tube([-1, -1.33, 2.58], [-1, -1.33, 2.64], 0.14, X.dark, 8);
  }),
  'rl-amphitheatre': P('Part of an old open theatre, stone seats', 'at the edge of an old town, open to the road: soldiers climb the rows and look over the top', (t) => {
    const { b, obox } = t, c = [0, -5.6], r = [4.1, 5, 5.9, 6.8, 7.7, 8.6], N = 14, A = 50, ang = (k) => A + (180 - 2 * A) * (k + 0.5) / N; const gone = [[], [], [], [12, 13], [11, 12, 13], [10, 11, 12, 13]];
    each(5, (i) => { const h = 0.5 * (i + 1); curve(t, i % 2 ? X.stone : X.rough, c, r[i], r[i + 1], A, 180 - A, N, -0.3, (k) => (gone[i].includes(k) ? 0.5 * (i + 1) - 0.5 * (1 + (k % 2)) : h) - 0.1, X.stone); curve(t, X.sand, c, r[i] - 0.06, r[i + 1] - 0.02, A, 180 - A, N, h - 0.1, (k) => (gone[i].includes(k) || k === 6 || k === 7 ? -1 : h), X.clean); });
    each(5, (i) => curve(t, X.sand, c, r[i] - 0.42, r[i] + 0.02, ang(6) - 2.1, ang(7) + 2.1, 2, -0.3, () => 0.5 * i + 0.25));
    curve(t, X.stone, c, 8.58, 9.2, A, 180 - A, N, -0.3, (k) => [4.4, 4.4, 4, 4.4, 3.9, 3.3, 2.5, 2.5, 3.2, 3.6, 2.9, 2.2, 1.6, 1][k], X.rough);
    for (const s of PAIR) { const a = (90 + s * 40.6) * Math.PI / 180; if (s < 0) obox(X.sand, [c[0] + 6.6 * Math.cos(a) + 0.35, c[1] + 6.6 * Math.sin(a) - 0.35, 0.6], [5.1, 0.45, 1.8], a); else obox(X.sand, [c[0] + 5.6 * Math.cos(a) - 0.2, c[1] + 5.6 * Math.sin(a) - 0.2, 0.35], [3, 0.45, 1.3], a); }
    fallen(t, X.stone, [[-4.6, 1.2, 0.9, 0.4], [-5.4, 0.3, 0.7, 1.4], [-2.6, -2.4, 0.7, 2]]);
  }),
  'rl-crypt': P('Stone tomb house, its door stands open', 'an old graveyard, beside a ruined church or under castle walls: one room, 3 m wide, a coffin at the back', (t) => {
    const { b, tube, obox, taper } = t, W = 2.5, D = 3; b(-W - 0.2, W + 0.2, -D - 0.2, D + 0.2, -0.3, 0.2, X.rough, X.cobble); b(-1.3, 1.3, -D - 0.75, -D - 0.2, -0.3, 0.1, X.sand, X.clean);
    slab(t, X.stone, [-W, W, ...bends([[0, 0.9, 1.9, 0.75]])], under([[0, 0.9, 1.9, 0.75]], 0.2), () => 3.3, -D, -D + 0.6); bow(t, X.sand, [0, 0.9, 1.9, 0.75], -D, -D + 0.6, 7, 0.3, 0.06); for (const s of PAIR) { b(s * 1.03 - 0.15, s * 1.03 + 0.15, -D - 0.06, -D + 0.66, 0.2, 1.95, X.sand); b(...(s < 0 ? [-W, -W + 0.7] : [W - 0.7, W]), -D + 0.6, D, 0.2, 3.3, X.stone); taper(X.sand, s * (W - 0.1), -D - 0.02, 0.2, 3.3, 0.3, 0.26, 0.2, 0.16); b(...(s < 0 ? [-W - 0.12, -W] : [W, W + 0.12]), -0.3, 0.3, 0.2, 2.6, X.rough, X.sand); }
    b(-W + 0.7, W - 0.7, D - 0.6, D, 0.2, 3.3, X.stone); b(-W - 0.2, W + 0.2, -D - 0.24, D + 0.2, 3.3, 3.55, X.sand);
    // the roof: ridge from front to back, heavy stone slabs
    const y0 = -D - 0.24, y1 = D + 0.2, w = W + 0.2, h = 1.35; t.face(X.stone, [[-w, y0, 3.55], [w, y0, 3.55], [0, y0, 3.55 + h]], [[0, 0], [2, 0], [1, 0.6]]); t.face(X.stone, [[w, y1, 3.55], [-w, y1, 3.55], [0, y1, 3.55 + h]], [[0, 0], [2, 0], [1, 0.6]]); for (const s of PAIR) { const q = [[s * w, y0, 3.55], [s * w, y1, 3.55], [0, y1, 3.55 + h], [0, y0, 3.55 + h]], u = [[0, 0], [2.6, 0], [2.6, 1.2], [0, 1.2]]; if (s < 0) { q.reverse(); u.reverse(); } t.face(X.shake, q, u); obox(X.sand, [s * w / 2, y0, 3.55 + h / 2 + 0.05], [Math.hypot(w, h) + 0.1, 0.3, 0.2], 0, -s * Math.atan2(h, w)); } t.note([-w, w, y0, y1], 3.55, 3.55 + h);
    b(-0.09, 0.09, y0 - 0.1, y0 + 0.1, 4.85, 5.95, X.sand); b(-0.36, 0.36, y0 - 0.09, y0 + 0.09, 5.4, 5.58, X.sand); tube([0, y0 - 0.06, 4.1], [0, y0 + 0.1, 4.1], 0.36, X.sand, 14); tube([0, y0 - 0.08, 4.1], [0, y0 + 0.1, 4.1], 0.24, X.dark, 14);
    // the coffin against the back wall, a door leaf folded flat against the front, a lamp on a bracket
    b(-1.1, 1.1, D - 1.75, D - 0.6, 0.2, 0.95, X.sand); b(-1.2, 1.2, D - 1.85, D - 0.6, 0.95, 1.15, X.stained); b(-0.12, 0.12, D - 1.88, D - 1.85, 0.4, 0.85, X.dark); obox(X.plank, [-1.75, -D - 0.12, 1.25], [1.15, 0.12, 2.1]); for (const z of [0.6, 1.9]) obox(X.dark, [-1.75, -D - 0.19, z], [1.1, 0.04, 0.12]); tube([-1.35, -D - 0.24, 1.25], [-1.35, -D - 0.16, 1.25], 0.09, X.dark, 8);
    b(-1.8, 1.8, D - 1.6, D - 0.6, 0.2, 0.7, X.rough, X.sand); b(-0.14, 0.14, D - 0.85, D - 0.6, 1.95, 2.02, X.dark); tube([0, D - 0.73, 2.02], [0, D - 0.73, 2.26], 0.08, X.glass, 8); tube([0, D - 0.73, 2.26], [0, D - 0.73, 2.34], 0.11, X.dark, 8, 0.03);
  }),
  'rl-trebuchet': P('Big stone thrower, arm drawn down', 'where an old army stood before a castle: aimed at a gate or a wall, its next stone in the sling', (t) => {
    const { b, tube, obox, rope } = t, Z = 4.9; for (const s of PAIR) { b(-4, 4, s * 1.45 - 0.2, s * 1.45 + 0.2, -0.3, 0.4, X.wood); for (const d of PAIR) { tube([d * 2.4, s * 1.45, 0.35], [d * 0.16, s * 1.3, Z + 0.05], 0.17, X.wood, 8, 0.14); tube([d * 1.55, s * 1.42, 1.95], [d * 3.6, s * 1.45, 0.35], 0.1, X.wood, 6); } tube([-1.55, s * 1.4, 1.95], [1.55, s * 1.4, 1.95], 0.11, X.wood, 6); tube([-0.85, s * 1.35, 3.4], [0.85, s * 1.35, 3.4], 0.1, X.wood, 6); b(-0.34, 0.34, s * 1.3 - 0.2, s * 1.3 + 0.2, Z - 0.25, Z + 0.25, X.wood); tube([0, s * 1.3 - 0.24, Z], [0, s * 1.3 + 0.24, Z], 0.15, X.dark, 10); tube([0, s * 2.7, -0.1], [0, s * 1.42, 3.3], 0.11, X.wood, 6); }
    for (const x of [-3.6, 3.6]) b(x - 0.18, x + 0.18, -1.3, 1.3, -0.3, 0.34, X.wood); b(-3.45, 3.45, -0.32, 0.32, -0.3, 0.2, X.deck); tube([0, -1.4, Z], [0, 1.4, Z], 0.12, X.wood, 10);
    const a = Math.atan2(Z - 0.75, 5.1), at = (l) => [-l * Math.cos(a), 0, Z - l * Math.sin(a)]; tube(at(-1.9), at(2.2), 0.26, X.wood, 8, 0.22); tube(at(2), at(6.6), 0.2, X.wood, 8, 0.12); for (const l of [-1.2, -0.5, 0.6, 1.6, 2.2, 3.2, 4.4]) tube(at(l - 0.07), at(l + 0.07), l < 2 ? 0.28 : 0.23, X.dark, 8);
    const e = at(-1.65); tube([e[0], -0.75, e[2]], [e[0], 0.75, e[2]], 0.09, X.dark, 8); for (const s of PAIR) b(e[0] - 0.08, e[0] + 0.08, s * 0.66 - 0.05, s * 0.66 + 0.05, e[2] - 1.35, e[2] + 0.12, X.dark); b(e[0] - 0.75, e[0] + 0.75, -0.95, 0.95, e[2] - 2.7, e[2] - 1.2, X.plank, X.rough); for (const z of [2.62, 1.38]) b(e[0] - 0.79, e[0] + 0.79, -0.99, 0.99, e[2] - z, e[2] - z + 0.14, X.dark, X.dark);
    const q = at(6.5); for (const s of PAIR) rope(q, [-2.7, s * 0.24, 0.42], 0.03); t.ball(X.rough, -2.5, 0, 0.55, 0.38, { n: 10, m: 7 }); obox(X.canvas, [-2.5, 0, 0.22], [0.9, 0.62, 0.08]); tube([q[0], 0, q[2]], [-3.6, 0, 0.3], 0.03, X.dark, 5);
    tube([-3.6, -1.75, 0.75], [-3.6, 1.75, 0.75], 0.17, X.wood, 10); for (const s of PAIR) { b(-3.75, -3.45, s * 1.45 - 0.12, s * 1.45 + 0.12, 0.4, 0.98, X.wood); for (const f of [0, Math.PI / 2]) obox(X.wood, [-3.6, s * 1.78, 0.75], [1.1, 0.07, 0.08], 0, f + 0.4); }
    for (const [x, y, z] of [[3.1, -2.6, 0.2], [3.85, -2.5, 0.22], [3.5, -3.15, 0.2], [3.5, -2.75, 0.75]]) t.ball(X.rough, x, y, z, 0.36, { n: 8, m: 5 });
  }),
  'rl-rootstele': P('Carved stone in the grip of roots', 'the jungle took it back: by an old path, a temple or a clearing', (t) => {
    const { b, obox, taper, tube } = t; b(-2.2, 2.2, -1.5, 1.5, -0.3, 0.18, X.moss); b(-1.6, 1.6, -0.95, 0.95, 0.18, 0.5, X.rough, X.moss);
    taper(X.ruin, 0, 0, 0.5, 4.5, 1.05, 0.92, 0.42, 0.36); b(-1.08, 1.08, -0.52, 0.52, 4.5, 4.78, X.stained, X.moss); b(-0.82, 0.82, -0.42, 0.42, 4.78, 5.05, X.ruin, X.moss);
    // the face of a king, cut in the stone, and rows of signs under it
    b(-0.62, 0.62, -0.56, -0.38, 2.75, 4.2, X.stained); obox(X.ruin, [0, -0.6, 4.05], [1.45, 0.22, 0.36]); for (const s of PAIR) { obox(X.stained, [s * 0.78, -0.48, 3.4], [0.26, 0.26, 0.6]); obox(X.dark, [s * 0.27, -0.575, 3.62], [0.32, 0.05, 0.13], 0, 0, 0); obox(X.ruin, [s * 0.27, -0.6, 3.76], [0.42, 0.12, 0.09]); } obox(X.ruin, [0, -0.63, 3.42], [0.2, 0.2, 0.46], 0, 0, -0.12); obox(X.ruin, [0, -0.58, 3.02], [0.6, 0.1, 0.24]); obox(X.dark, [0, -0.635, 3.02], [0.46, 0.03, 0.07]);
    for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) if (z * 3 + x !== 2) { const u = -0.56 + x * 0.56, v = 0.92 + z * 0.58; obox(X.stained, [u, -0.42, v], [0.44, 0.16, 0.46]); (x + z) % 2 ? tube([u, -0.54, v], [u, -0.46, v], 0.14, X.ruin, 8) : obox(X.ruin, [u, -0.51, v], [0.28, 0.06, 0.1], 0, (z - 1) * 0.6); }
    // a strangler fig sat down on top: its stem, and roots down every side into the ground
    root(t, X.bark, [[0.3, 0.1, 4.85], [0.42, 0.15, 5.6], [0.2, 0.2, 6.3], [0.5, 0.1, 7], [0.45, 0.2, 7.6]], 0.42, 0.06, 9); root(t, X.bark, [[0.3, 0.18, 5.9], [-0.3, 0.3, 6.5], [-0.6, 0.3, 7.1], [-0.55, 0.2, 7.6]], 0.2, 0.04, 7);
    root(t, X.bark, [[0.35, 0.1, 6.2], [1, -0.1, 6.7], [1.3, -0.2, 7.3]], 0.17, 0.05, 6); root(t, X.bark, [[-0.35, 0.28, 6.5], [-1, 0.1, 6.7], [-1.4, 0, 7]], 0.1, 0.03, 5); root(t, X.bark, [[0.4, 0.12, 6.7], [0.1, 0.6, 7.2], [0.2, 0.9, 7.7]], 0.12, 0.04, 5);
    for (const [p, r] of [[[[0.5, 0, 5.05], [1.05, -0.25, 4.7], [1.18, -0.42, 3.2], [1.1, -0.5, 1.6], [1.45, -0.85, 0.5], [2.1, -1.5, -0.12]], 0.2], [[[0.1, -0.1, 5.1], [-0.55, -0.5, 4.75], [-0.85, -0.62, 3.9], [-1.05, -0.5, 2.2], [-1.1, -0.72, 0.9], [-1.5, -1.35, -0.1]], 0.17], [[[-0.1, 0.1, 5.05], [-1, 0.1, 4.6], [-1.16, 0.15, 2.8], [-1.28, 0.2, 1], [-1.9, 0.5, 0.25], [-2.6, 0.7, -0.12]], 0.2], [[[0.3, 0.3, 5.1], [0.4, 0.55, 4.6], [0.2, 0.52, 2.6], [0.4, 0.7, 0.9], [0.7, 1.6, -0.1]], 0.2], [[[0, 0.3, 5.1], [-0.5, 0.55, 4.5], [-0.5, 0.55, 2], [-0.8, 0.9, 0.7], [-1.2, 1.8, -0.12]], 0.16], [[[0.7, 0.2, 5], [1.12, 0.2, 4.4], [1.2, 0.2, 2], [1.6, 0.4, 0.6], [2.5, 0.7, -0.12]], 0.18]]) root(t, X.bark, p, r, r * 0.7, 6);
  }),
  'rl-mantlets': P('Three siege shields on wheels', 'pushed towards a wall by an old army: low cover in a row, 2 m apart', (t) => {
    const { obox, tube, wheel } = t; [[-4.2, 0.35, 0.16], [0, -0.45, -0.06], [4.2, 0.3, -0.2]].forEach(([cx, cy, a], m) => {
      const c = Math.cos(a), s = Math.sin(a), at = (x, y, z) => [cx + c * x - s * y, cy + s * x + c * y, z], o = (tex, [x, y, z], d, roll = 0) => obox(tex, at(x, y, z), d, a, 0, roll), bar = (p, q, r, tex = X.wood) => tube(at(...p), at(...q), r, tex, 6);
      each(7, (k) => { const x = -0.99 + k * 0.33, h = 2.1 + [0.05, 0.16, 0, 0.12, 0.2, 0.04, 0.12][(k + m * 2) % 7]; if (k === 3) { o(X.plank, [x, -0.34, 0.76], [0.32, 0.14, 1.22]); o(X.plank, [x, -0.34, (1.62 + h) / 2 + 0.05], [0.32, 0.14, h - 1.52]); } else o(k % 2 ? X.plank : X.wood, [x, -0.34, 0.15 + h / 2], [0.325, 0.14, h]); });
      for (const z of [0.6, 1.95]) { o(X.dark, [0, -0.43, z], [2.36, 0.05, 0.12]); o(X.wood, [0, -0.2, z], [2.3, 0.14, 0.18]); } for (const x of [-0.95, 0.95]) for (const z of [0.6, 1.95]) o(X.dark, [x, -0.47, z], [0.1, 0.06, 0.1]);
      for (const x of [-0.8, 0.8]) { bar([x, -0.2, 1.95], [x, 1.15, 0.38], 0.08); o(X.wood, [x, 0.42, 0.42], [0.16, 1.7, 0.16]); bar([x, 1.25, 0.42], [x, 1.45, -0.2], 0.08); } bar([-0.95, 1.15, 0.45], [0.95, 1.15, 0.45], 0.07); bar([-1.4, 0.1, 0.42], [1.4, 0.1, 0.42], 0.07, X.dark);
      for (const x of [-1.27, 1.27]) { tube(at(x - 0.07, 0.1, 0.42), at(x + 0.07, 0.1, 0.42), 0.5, X.wood, 11); tube(at(x - 0.1, 0.1, 0.42), at(x + 0.1, 0.1, 0.42), 0.14, X.dark, 6); }
      if (m !== 1) for (const [x, z, r] of [[-0.55, 1.35, 0.25], [0.62, 1.05, -0.2]]) bar([x, -0.95, z + 0.12 + r * 0.2], [x + r * 0.2, -0.38, z], 0.018, X.hay);
    });
  }),
  'rl-cloister': P('Corner of a ruined cloister, pointed arches', 'where monks walked: beside a ruined church, in an old town or a garden; openings 2 m wide', (t) => {
    const { b, taper } = t, H = 1.05, A = [[-3.9, H, 2.1, 1.5, true], [-0.9, H, 2.1, 1.5, true], [2.1, H, 2.1, 1.5, true]], B = [[-0.6, H, 2.1, 1.5, true], [2.4, H, 2.1, 1.5, true]], T = [[-5.6, 2.9], [-5, 3.4], [-4.4, 4], [-3.5, 4.6], [3.9, 4.6]], V = [[-2.35, 4.6], [1.5, 4.3], [2.3, 4], [3, 3.9], [3.5, 3.1]];
    b(-5.8, 4.4, -2.9, 4.3, -0.3, 0.1, X.rough, X.cobble);
    slab(t, X.stone, [4, ...cuts(T), ...bends(A, 8)], under(A), steps(T), -2.4, -1.75, { top: X.rough }); slab(t, X.stone, [-1.75, 4.1, ...cuts(V), ...bends(B, 8)], under(B), steps(V), 3.35, 4, { along: 'y', top: X.rough });
    const jamb = (x, y) => { b(x - 0.52, x + 0.52, y - 0.42, y + 0.42, -0.3, 0.45, X.rough, X.sand); };
    for (const x of [-2.4, 0.6]) { jamb(x, -2.07); b(x - 0.5, x + 0.5, -2.5, -1.65, 1.98, 2.18, X.sand); taper(X.sand, x, -2.55, -0.3, 3.7, 0.24, 0.2, 0.42, 0.18); } b(-5.7, -4.9, -2.5, -1.65, 1.98, 2.18, X.sand); b(3.1, 4.1, -2.5, -1.65, 1.98, 2.18, X.sand); b(3.25, 4.1, 0.4, 1.4, 1.98, 2.18, X.sand); b(3.25, 4.1, 3.4, 4.15, 1.98, 2.18, X.sand);
    taper(X.rough, 3.95, -2.35, -0.3, 5.2, 0.62, 0.42, 0.62, 0.42); taper(X.sand, 3.95, -2.35, 5.2, 5.9, 0.5, 0.05); taper(X.sand, 4.05, 0.9, -0.3, 3.7, 0.4, 0.2, 0.24, 0.2);
    const edge = ([m, w, s, r], f) => { const p = span(-1, 1, 8).map((k) => { const W = w + 0.06, d = Math.abs(k); return f(m + W * k, s + (r + 0.09) / Math.sqrt(3) * Math.sqrt(Math.max(0, 4 - (d + 1) ** 2))); }); root(t, X.sand, p, 0.1, 0.1, 4); };
    A.forEach((q) => edge(q, (u, z) => [u, -2.42, z])); B.forEach((q) => edge(q, (u, z) => [3.33, u, z]));
    b(-3.3, 3.45, -2.5, -1.65, 4.6, 4.78, X.sand); b(3.25, 4.1, -1.75, 1.4, 4.6, 4.78, X.sand);
    fallen(t, X.stone, [[-4.9, -3.4, 0.9, 0.5], [-3.7, -3.6, 0.6, 1.7], [2.4, 4.2, 0.8, 0.4], [4.9, 3.6, 0.8, 1.2]]);
  }),
  'rl-junglegate': P('Jungle temple gate, stepped arch', 'the way into a lost city: across a path in the jungle, 2.4 m wide, 3 m high', (t) => {
    const { b, obox, tube } = t, D = 1.7, V = [[1.2, 2.1], [1, 2.45], [0.75, 2.8], [0.45, 3.15], [0.2, 3.5]], lo = (u) => { let z = -0.3; for (const [w, h] of V) if (Math.abs(u) < w) z = h; return z; }, us = V.flatMap(([w]) => [-w, w]);
    slab(t, X.ruin, [-4.6, 4.6, ...us], lo, () => 3.9, -D, D, { top: X.moss }); b(-4.85, -1.2, -D - 0.25, D + 0.25, -0.3, 0.5, X.rough, X.moss); b(1.2, 4.85, -D - 0.25, D + 0.25, -0.3, 0.5, X.rough, X.moss);
    b(-4.8, 4.8, -D - 0.22, D + 0.22, 3.9, 4.2, X.stained, X.moss); slab(t, X.ruin, [-4.5, -2.9, 2.1, 3, 3.7, 4.5], () => 4.2, steps([[-4.5, 5.2], [2.1, 4.9], [3, 4.6], [3.7, 4.35]]), -D + 0.1, D - 0.1, { top: X.moss }); b(-4.65, 2.1, -D - 0.08, D + 0.08, 5.2, 5.42, X.stained, X.moss);
    slab(t, X.ruin, [-3.4, -2.9, -2.3, -1.7, -1.1, -0.5, 0.1, 0.8, 1.4], () => 5.42, steps([[-3.4, 6.3], [-2.9, 7], [-2.3, 7.5], [-1.1, 7.2], [0.1, 6.6], [0.8, 6]]), -0.4, 0.4, { top: X.moss }); for (const x of [-2.6, -1.4, -0.2]) for (const y of PAIR) obox(X.dark, [x, y * 0.4, 6.05], [0.42, 0.05, 0.62]);
    // a rain god's face at each side of the way
    for (const s of PAIR) { const x = s * 2.95; b(x - 1.1, x + 1.1, -D - 0.14, -D + 0.05, 1.05, 3.3, X.stained); for (const e of PAIR) { obox(X.ruin, [x + e * 0.52, -D - 0.2, 2.6], [0.62, 0.16, 0.56]); obox(X.dark, [x + e * 0.52, -D - 0.29, 2.56], [0.28, 0.05, 0.26]); obox(X.stained, [x + e * 0.95, -D - 0.22, 1.7], [0.3, 0.2, 0.75]); obox(X.sand, [x + e * 0.42, -D - 0.24, 1.32], [0.13, 0.1, 0.34]); } root(t, X.stained, [[x, -D - 0.1, 2.75], [x, -D - 0.42, 2.4], [x, -D - 0.6, 2], [x, -D - 0.5, 1.72]], 0.2, 0.12, 8); obox(X.dark, [x, -D - 0.17, 1.45], [1.2, 0.06, 0.34]); obox(X.ruin, [x, -D - 0.2, 3.08], [2, 0.18, 0.2]); }
    for (const [p, r] of [[[[1.6, -0.8, 5], [2.4, -1.75, 4.5], [2.1, -2, 3.9], [1.55, -1.95, 2.8], [1.6, -1.98, 1.2], [1.9, -2.5, -0.1]], 0.17], [[[2.8, 0, 4.7], [4.3, 0.2, 4.35], [4.95, 0.3, 3.8], [4.72, 0.4, 2], [4.95, 0.6, 0.8], [5.7, 1, -0.12]], 0.22], [[[3.2, 0.6, 4.7], [3.5, 1.9, 4.3], [3.3, 1.85, 2.4], [3.6, 2.1, 0.7], [3.9, 2.9, -0.12]], 0.18], [[[3, -0.6, 4.7], [4.6, -1.2, 4.3], [4.8, -1.5, 3], [4.75, -1.7, 1], [5.4, -2.3, -0.12]], 0.16]]) root(t, X.bark, p, r, r * 0.7, 6);
    root(t, X.bark, [[2.6, 0, 4.7], [2.7, 0.1, 5.6], [2.4, 0.1, 6.4], [2.5, 0.2, 7.3]], 0.34, 0.07, 8); root(t, X.bark, [[2.68, 0.1, 5.5], [3.3, -0.1, 6], [3.5, -0.2, 6.8]], 0.18, 0.05, 6); root(t, X.bark, [[2.45, 0.1, 6.2], [1.9, 0.3, 6.6], [1.7, 0.4, 7.1]], 0.14, 0.04, 6);
    fallen(t, X.stained, [[4.1, -3, 0.9, 0.6], [2.9, -3.3, 0.6, 1.4], [-4.5, -2.8, 0.6, 0.3]]);
  }),
};
// fire bowls on the stair, the little lamp over the coffin, the lantern under the roof of the well
const TORCH = 'e_dsp_fire', AMBER = [1, 0.6, 0.25];
export const RUIN_GLOW = {
  effects: { 'rl-templestair': [[TORCH, -4.25, -3.2, 2.35], [TORCH, 4.25, -3.2, 2.35]] },
  lamps: { 'rl-templestair': { x: 0, y: -3.4, z: 3, reach: 9, colour: AMBER }, 'rl-crypt': { x: 0, y: 1.9, z: 2.2, reach: 5, colour: AMBER }, 'rl-wellhouse': { x: -1, y: -1.9, z: 2.6, reach: 7, colour: AMBER } },
};
