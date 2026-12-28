// cool-gates.mjs (28 Dec 2026, the owner: "try new designs on your tunnels, bases, entrances"): a tunnel front cut into the bare rock, in the three
// widths every front has, and a sliding blast gate that stands open. Which map takes them: presets/real-life.json (entrances, gates).
import { X, piece as P, PAIR } from './cool-draw.mjs';

const ROCK = 'l01-cavetx.tga', LIT = [[0.385, 0.17], [0.425, 0.17], [0.425, 0.22], [0.385, 0.22]];   // the lamp picture has dark bars: only its bright patch looks lit
const rough = (a, c = 0) => { const v = Math.sin(Math.round(a * 50) * 12.9898 + Math.round(c * 50) * 78.233) * 43758.5453; return v - Math.floor(v); };   // always the same, so both teams get the same rock
// a closed body with a broken face: columns xs, rows zs, y(x, z) how far each corner stands out, the back at y 0.4
function crag({ face, note }, xs, zs, y, top) {
  const n = xs.length - 1, m = zs.length - 1, z = (i, j) => (j === m && top ? top(xs[i]) : zs[j]), F = (i, j) => [xs[i], y(xs[i], zs[j]), z(i, j)], B = (i, j) => [xs[i], 0.4, z(i, j)], put = (p, u, v) => { for (const t of [[0, 1, 2], [0, 2, 3]]) face(ROCK, t.map((k) => p[k]), t.map((k) => [p[k][u] / 3.2, p[k][v] / 3.2])); };
  for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) { put([F(i, j), F(i + 1, j), F(i + 1, j + 1), F(i, j + 1)], 0, 2); put([B(i + 1, j), B(i, j), B(i, j + 1), B(i + 1, j + 1)], 0, 2); } put([F(i, m), F(i + 1, m), B(i + 1, m), B(i, m)], 0, 1); put([B(i, 0), B(i + 1, 0), F(i + 1, 0), F(i, 0)], 0, 1); }
  for (let j = 0; j < m; j++) { put([B(0, j), F(0, j), F(0, j + 1), B(0, j + 1)], 1, 2); put([F(n, j), B(n, j), B(n, j + 1), F(n, j + 1)], 1, 2); }
  const Y = xs.flatMap((x) => zs.map((q) => y(x, q))); note([xs[0], xs[n], Math.min(...Y), 0.4], zs[0], Math.max(...xs.map((_, i) => z(i, m))));
}
const steps = (a, c, n) => Array.from({ length: n + 1 }, (_, k) => +(a + (c - a) * k / n).toFixed(3));

// W = half the opening, H = its height, as in FRONTS (real-pieces.mjs). Nothing stands inside W, nothing hangs lower than H - 0.3
const rockcut = (W, H) => (t) => {
  const { b, tube, obox, face } = t, big = W > 3, o = W > 5 ? 2.4 : big ? 1.8 : 1.1, over = big ? 2 : 1.2, w = W + 0.02, leg = big ? 0.42 : 0.26, sill = H - 0.25;
  const top = (x) => (Math.abs(x) > w + o - 0.01 ? H + over - 0.6 : H + over + (big ? 1 : 0.6) * rough(x, 7)), y = (x, z) => (z <= sill + 0.01 && Math.abs(x) < w + leg + 0.1 ? -0.8 : -0.8 - (z < sill ? 0.5 : big ? 1.05 : 0.6) * rough(x, z)), high = steps(sill, H + over, big ? 3 : 2);
  const n = W > 5 ? 10 : big ? 7 : 5, xs = steps(-w, w, n);
  crag(t, xs, high, y, top);
  if (big) for (let k = 2; k < n; k += 2) { const x = xs[k], f = y(x, high[2]); b(x - 0.2, x + 0.2, f - 0.1, f + 0.4, high[2] - 0.2, high[2] + 0.2, X.steel); tube([x, f - 0.24, high[2]], [x, f - 0.1, high[2]], 0.06, X.dark, 6); }   // rock bolts
  for (const s of PAIR) {
    const at = (a, c) => (s < 0 ? [-c, -a] : [a, c]), side = steps(w, w + o, big ? 3 : 2).map((x) => s * x); if (s < 0) side.reverse();
    crag(t, side, [...steps(-0.3, sill, 4).slice(0, -1), ...high], y, top);
    // steel leg of the frame, striped at the foot
    b(...at(w, w + leg), -1.4, -0.7, -0.3, H - 0.3, X.beam); b(...at(w - 0.01, w + leg + 0.03), -1.44, -0.7, -0.3, 1.3, X.stripe);
    // the buttress: a deep sloping foot, a slim upper part, both with a cut stone on top
    const b0 = W + (big ? 0.6 : 0.36), b1 = b0 + (W > 5 ? 1.25 : big ? 0.95 : 0.55), far = big ? 3.7 : 2.1, mid = H * 0.55, foot = (_, q) => 0.7 + (mid - 0.7) * (q + far) / (far - 1.7);
    b(...at(b0, b1), -far, -1.7, -0.3, foot, X.grey); b(...at(b0 - 0.07, b1 + 0.07), -far - 0.08, -1.7, foot, (_, q) => foot(0, q) + 0.16, X.clean);
    b(...at(b0, b1), -1.75, -0.7, -0.3, H + 0.35, X.grey); b(...at(b0 - 0.07, b1 + 0.07), -1.9, -0.7, H + 0.35, H + 0.55, X.clean);
    // a low bank wall of rough stone along the way in
    const deep = big ? 5.4 : 2.1; b(...at(W + 0.06, W + 0.5), -1.4 - deep, -1.4, -0.3, (_, q) => 0.7 + (H * 0.5 - 0.7) * (q + 1.4 + deep) / deep, X.grey, X.clean);
    // flood light on an arm from the lintel, looking down at the road
    const x = s * W * 0.55, q = big ? 1 : 0.6, roll = 0.7, c = [x, -1.4 - 1.15 * q, H + 0.55 + 0.3 * q], co = Math.cos(roll), si = Math.sin(roll), glass = (i, k) => [x + i * 0.4 * q, c[1] - 0.2 * q * co - k * 0.24 * q * si, c[2] - 0.2 * q * si + k * 0.24 * q * co];
    tube([x, -1.25, H + 0.15], c, 0.07 * q + 0.01, X.dark, 6); obox(X.dark, c, [0.95 * q, 0.36 * q, 0.62 * q], 0, 0, roll); face(X.glass, [glass(-1, -1), glass(1, -1), glass(1, 1), glass(-1, 1)], LIT);
  }
  b(-w - (big ? 0.5 : 0.3), w + (big ? 0.5 : 0.3), -1.5, -0.7, H - 0.3, H + 0.3, X.beam); b(-W * 0.45, W * 0.45, -1.56, -1.5, H - 0.12, H + 0.16, X.stripe);
  if (big) {   // a fence on top that catches loose stones
    const m = W > 5 ? 6 : 4, end = w + o - 0.3; for (const x of steps(-end, end, m)) tube([x, 0, H + over - 0.7], [x, 0, H + over + 2], 0.07, X.dark, 6);
    for (const h of [1.2, 1.55, 1.9]) tube([-end, 0, H + over + h], [end, 0, H + over + h], 0.035, X.steel, 4);
  }
};
export const GATE_FRONTS = { rockcut: (t, W, H) => P('', '', rockcut(W, H)).draw(t) };

export const GATES = {
  // 14 m between the posts and 7 m under the girder. Four leaves, two a side, one behind the other: together they would shut it, and they stand slid back
  'rl-blastgate': P('Sliding blast gate, standing open, 26 m', 'across the way into a base: two tanks pass side by side between its leaves', ({ b, tube, face }) => {
    const I = 7, O = 13.1, T = 7;
    for (const s of PAIR) {
      const at = (a, c) => (s < 0 ? [-c, -a] : [a, c]);
      b(...at(I, O), -1.5, 1.5, -0.35, 0.1, X.conc);
      for (const f of PAIR) { const y = (a, c) => (f < 0 ? [-c, -a] : [a, c]); b(...at(I, I + 1.1), ...y(0.8, 1.5), 0.1, T, X.conc); b(...at(I - 0.03, I + 1.13), ...y(0.76, 1.54), 0.1, 1.7, X.stripe); b(...at(I + 0.3, I + 0.8), ...y(1.5, 1.62), 2.2, 5.8, X.steel); }
      b(...at(O - 1, O), -1.5, 1.5, 0.1, T, X.conc); b(...at(O - 0.8, O - 0.2), -1.62, -1.5, 0.5, 6.2, X.stained); b(...at(O - 1.25, O - 1), -0.6, 0.6, 1.2, 1.7, X.tyre);
      for (const [y, from] of [[-0.42, I + 0.25], [0.42, I + 0.7]]) {   // the leaves, with ribs, a striped nose and wheels in the floor slab
        const far = O - 1.25; b(...at(from + 0.18, far), y - 0.16, y + 0.16, 0.24, 6.75, X.plate); b(...at(from, from + 0.18), y - 0.2, y + 0.2, 0.24, 6.75, X.stripe);
        for (const z of [0.5, 2.5, 4.5, 6.3]) b(...at(from + 0.3, far - 0.05), y < 0 ? y - 0.26 : y + 0.16, y < 0 ? y - 0.16 : y + 0.26, z, z + 0.24, X.beam);
        for (const x of [from + 0.6, far - 0.6]) { tube([s * x, y - 0.1, 0.24], [s * x, y + 0.1, 0.24], 0.17, X.dark, 5); b(...at(x - 0.15, x + 0.15), y - 0.08, y + 0.08, 6.75, T, X.dark); }
      }
      b(...at(I + 2.2, I + 3.6), -0.5, 0.5, T + 1, T + 1.7, X.yellow, X.dark); tube([s * (I + 1.7), 0, T + 1.35], [s * (I + 2.2), 0, T + 1.35], 0.32, X.steel, 7);   // the motor and its drum
      b(...at(I + 1.5, I + 1.7), -0.4, 0.4, T + 1, T + 1.75, X.dark);
      tube([s * (I + 0.55), -1.15, T + 1], [s * (I + 0.55), -1.15, T + 1.25], 0.16, X.dark, 8); tube([s * (I + 0.55), -1.15, T + 1.25], [s * (I + 0.55), -1.15, T + 1.6], 0.14, X.red, 8);   // warning lamp
      for (const x of [2.2, 5.2]) { b(...at(x - 0.48, x + 0.48), -1.8, -1.5, T + 0.15, T + 0.6, X.dark); face(X.glass, [[s * x - 0.4, -1.81, T + 0.22], [s * x + 0.4, -1.81, T + 0.22], [s * x + 0.4, -1.81, T + 0.53], [s * x - 0.4, -1.81, T + 0.53]], LIT); }
      for (let z = 0.5; z < T + 0.9; z += 1.1) b(...at(O + 0.11, O + 0.17), -0.3, 0.3, z, z + 0.05, X.steel); for (const y of PAIR) tube([s * (O + 0.14), y * 0.3, -0.3], [s * (O + 0.14), y * 0.3, T + 1.9], 0.04, X.steel, 4);   // ladder up to the girder
    }
    b(-O, O, -1.5, 1.5, T, T + 1, X.beam, X.tread, X.dark); b(-4.4, 4.4, -1.58, -1.5, T + 0.7, T + 0.95, X.stripe); b(-4.4, 4.4, 1.5, 1.58, T + 0.35, T + 0.6, X.stripe);
    for (let x = -12; x <= 12; x += 4) { b(x - 0.1, x + 0.1, 1.5, 1.6, T, T + 1, X.dark); tube([x, 1.35, T + 1], [x, 1.35, T + 2], 0.04, X.steel, 4); } for (const z of [1.5, 2]) tube([-12, 1.35, T + z], [12, 1.35, T + z], 0.04, X.steel, 4);
  }),
};
// the light of the flood lamps, a little before the front
const WARM = [1, 0.86, 0.62];
export const GATE_GLOW = { effects: {}, lamps: { 'rl-blastgate': { x: 0, y: -1.4, z: 6.6, reach: 15, colour: WARM } } };
export const FRONT_LAMPS = { 'rl-rock-12': { x: 0, y: -2.8, z: 5.4, reach: 13, colour: WARM }, 'rl-rock-8': { x: 0, y: -2.8, z: 5.4, reach: 10, colour: WARM }, 'rl-rock-4': { x: 0, y: -1.8, z: 4, reach: 7, colour: WARM } };   // the fronts get their names in real-pieces.mjs
