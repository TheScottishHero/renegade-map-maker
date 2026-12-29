// cool-telepad.mjs (29 Dec 2026): how a teleporter looks. The owner sent pictures of a ring gate: "able to make this in game?" A dark ring as tall as a house with seven amber
// lamps, a blue surface that ripples (base-pieces.mjs, X.gate: one walks into it), a ramp with strips of light, and the stand with the dial beside it.
// What it does in the game is in telepads.mjs.
import { piece as P, X, each } from './cool-draw.mjs';

export const PAD = { model: 'rl-telepad', top: 0.5, rim: 0.12, foot: 0.45, half: 1.1, land: 4.3, climb: 0.5 };   // metres, in the piece's own frame: middle 0,0, front to -y
const N = 36, HIGH = 2.42, AMBER = [[0.46, 0.58], [0.6, 0.58], [0.6, 0.68], [0.46, 0.68]], WHITE = 'w_bluflare.tga';   // the very middle of the burst is plain white light
const draw = (t) => {
  const { tube, face, two, obox, b, pool } = t, top = PAD.top, Y = 0.62, half = 0.34, turn = -Math.PI / 2;
  const at = (r, k, y, n = N) => { const a = 2 * Math.PI * k / n + turn; return [r * Math.cos(a), y, HIGH + r * Math.sin(a)]; };
  // the platform, deep in the ground, and the ramp up to it
  b(-2.0, 2.0, -1.45, 1.6, -PAD.foot, top, X.conc, X.plate);
  { const y0 = -1.45, y1 = -3.35, z1 = -PAD.foot + 0.15, w = 1.25, d = -PAD.foot;
    face(X.tread, [[-w, y1, z1], [w, y1, z1], [w, y0, top], [-w, y0, top]], [[0, 0], [1.6, 0], [1.6, 1.4], [0, 1.4]]);
    for (const s of [-1, 1]) { const p = [[s * w, y1, d], [s * w, y0, d], [s * w, y0, top], [s * w, y1, z1]], uv = [[0, 0], [0.8, 0], [0.8, 0.5], [0, 0.1]]; face(X.dark, s > 0 ? p : [...p].reverse(), s > 0 ? uv : [...uv].reverse());
      obox(X.dark, [s * (w + 0.1), (y0 + y1) / 2, (top + z1) / 2 + 0.02], [Math.hypot(y1 - y0, top - z1) + 0.1, 0.2, 0.26], Math.PI / 2, Math.atan2(top - z1, y0 - y1));
      const g = (y, q) => [s * (w + 0.1) + q * 0.05, y, z1 + (y - y1) / (y0 - y1) * (top - z1) + 0.185]; face(WHITE, [g(y1 + 0.1, -1), g(y1 + 0.1, 1), g(y0 - 0.1, 1), g(y0 - 0.1, -1)], [[0.49, 0.49], [0.51, 0.49], [0.51, 0.51], [0.49, 0.51]]); }
    face(X.dark, [[-w, y1, d], [w, y1, d], [w, y1, z1], [-w, y1, z1]], [[0, 0], [1, 0], [1, 0.1], [0, 0.1]]); }
  // the ring: an outer band, a sunk track with its marks, an inner band; closed inside, outside and at the back
  const R = [2.2, 2.34, 2.62, 2.85], band = (tex, r0, r1, y, s, m = 1) => each(N, (k) => { const p = [at(r0, k, y), at(r1, k, y), at(r1, k + 1, y), at(r0, k + 1, y)], u = [[0, 0], [0, 0.35 * m], [0.42 * m, 0.35 * m], [0.42 * m, 0]]; face(tex(k), s > 0 ? [...p].reverse() : p, s > 0 ? [...u].reverse() : u); });
  const rim = (tex, r, y0, y1, out) => each(N, (k) => { const p = [at(r, k, y0), at(r, k + 1, y0), at(r, k + 1, y1), at(r, k, y1)], u = [[0, 0], [0.42, 0], [0.42, 0.5], [0, 0.5]]; face(tex, out ? [...p].reverse() : p, out ? [...u].reverse() : u); });
  const f = Y - half, back = Y + half, dark = () => X.dark, marks = (k) => (k % 2 ? X.steel : X.dark);
  for (const [y, s] of [[f, -1], [back, 1]]) { band(dark, R[2], R[3], y, s); band(marks, R[1], R[2], y - s * 0.07, s, 1.4); band(dark, R[0], R[1], y, s); const [lo, hi] = s < 0 ? [y, y + 0.07] : [y - 0.07, y]; rim(X.dark, R[2], lo, hi, false); rim(X.dark, R[1], lo, hi, true); }
  rim(X.dark, R[3], f, back, true); rim(X.steel, R[0], f, back, false);
  // small teeth along the track, and the nine clamps with their lamps (two of them are in the platform)
  each(N, (k) => { if (k % 4 === 0) return; const a = 2 * Math.PI * k / N + turn, r = (R[1] + R[2]) / 2; if (HIGH + r * Math.sin(a) < top + 0.1) return; obox(X.light, [r * Math.cos(a), f + 0.045, HIGH + r * Math.sin(a)], [0.24, 0.06, 0.045], 0, a); });
  each(9, (j) => { const a = Math.PI / 2 + 2 * Math.PI * j / 9, c = Math.cos(a), s = Math.sin(a); if (HIGH + 2.7 * s < top + 0.35) return; const put = (r, q, y) => [r * c - q * s, y, HIGH + r * s + q * c];
    obox(X.steel, put(2.76, 0, Y), [0.42, half * 2 + 0.24, 0.62], 0, a);
    for (const [y, w] of [[f - 0.135, -1], [back + 0.135, 1]]) { const v = [put(2.93, -0.25, y), put(2.93, 0.25, y), put(2.58, 0.07, y), put(2.58, -0.07, y)]; face(X.hot, w < 0 ? v : [...v].reverse(), AMBER); }
    const o = 2.985, l = [put(o, -0.2, f - 0.06), put(o, 0.2, f - 0.06), put(o, 0.2, back + 0.06), put(o, -0.2, back + 0.06)]; face(X.hot, l.reverse(), AMBER); });
  // two feet that hold the ring on the platform
  for (const s of [-1, 1]) obox(X.dark, [s * 1.72, Y, top + 0.32], [0.75, 0.95, 0.8], 0, 0);
  // the blue surface, seen from both sides
  const uv = (r, k) => { const a = 2 * Math.PI * k / N + turn; return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]; };
  each(N, (k) => { const m = [0, Y, HIGH], p = [at(1.1, k, Y), at(1.1, k + 1, Y)], q = [at(2.24, k, Y), at(2.24, k + 1, Y)], a = [uv(0.245, k), uv(0.245, k + 1)], c = [uv(0.5, k), uv(0.5, k + 1)]; two(X.gate, [m, ...p], [[0.5, 0.5], ...a]); two(X.gate, [p[0], q[0], q[1], p[1]], [a[0], c[0], c[1], a[1]]); });
  // the stand with the dial
  const D = [2.15, -2.0]; tube([...D, -PAD.foot], [...D, 0.16], 0.5, X.conc, 10); tube([...D, 0.16], [...D, 0.85], 0.26, X.dark, 10); tube([...D, 0.85], [...D, 1.0], 0.52, X.steel, 12); tube([...D, 1.0], [...D, 1.05], 0.38, X.plate, 12); tube([...D, 1.05], [...D, 1.12], 0.2, X.dark, 10); pool(X.hot, ...D, 1.125, 0.17, 10);
  each(12, (k) => { const a = Math.PI * k / 6; obox(X.light, [D[0] + 0.44 * Math.cos(a), D[1] + 0.44 * Math.sin(a), 1.015], [0.1, 0.12, 0.05], a); });
};
export const TELEPADS = { [PAD.model]: P('Ring gate, a teleporter that works', 'one of a pair: a soldier walks up into the blue, presses E and steps out of the other one', draw) };
export const TELEPAD_GLOW = { effects: {}, lamps: { [PAD.model]: { x: 0, y: -0.6, z: 2.3, reach: 13, colour: [0.35, 0.65, 1] } } };
