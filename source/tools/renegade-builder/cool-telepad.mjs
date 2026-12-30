// cool-telepad.mjs (29 Dec 2026): how a teleporter looks. The owner sent pictures of a ring gate: "able to make this in game?" A dark ring as tall as a house with seven amber
// lamps, a blue surface that ripples (base-pieces.mjs, X.gate: one walks into it), a ramp with strips of light, and the stand with the dial beside it.
// What it does in the game is in telepads.mjs.
import { piece as P, X, each } from './cool-draw.mjs';

export const PAD = { model: 'rl-telepad', top: 0.5, rim: 0.12, foot: 0.45, half: 1.1, land: 4.3, blue: 0.62, climb: 0.5 };   // metres, in the piece's own frame: middle 0,0, front to -y
const N = 36, HIGH = 2.42, AMBER = [[0.46, 0.58], [0.6, 0.58], [0.6, 0.68], [0.46, 0.68]], WHITE = 'w_bluflare.tga';   // the very middle of the burst is plain white light
const draw = (t) => {
  const { tube, face, two, obox, b, pool } = t, top = PAD.top, Y = 0.62, half = 0.34, turn = -Math.PI / 2;
  const at = (r, k, y, n = N) => { const a = 2 * Math.PI * k / n + turn; return [r * Math.cos(a), y, HIGH + r * Math.sin(a)]; };
  const up = (tex, z) => (z > 2.65 ? tex + '^' : tex);   // 30 Dec: the upper half of the ring stops shots only: a soldier goes up through it (walk-gate.mjs)
  // the platform, deep in the ground, and the ramp up to it
  b(-2.0, 2.0, -1.45, 1.6, -PAD.foot, top, X.conc, X.plate);
  { const y0 = -1.45, y1 = -3.35, z1 = -PAD.foot + 0.15, w = 1.25, d = -PAD.foot;
    face(X.tread, [[-w, y1, z1], [w, y1, z1], [w, y0, top], [-w, y0, top]], [[0, 0], [1.6, 0], [1.6, 1.4], [0, 1.4]]);
    for (const s of [-1, 1]) { const p = [[s * w, y1, d], [s * w, y0, d], [s * w, y0, top], [s * w, y1, z1]], uv = [[0, 0], [0.8, 0], [0.8, 0.5], [0, 0.1]]; face(X.dark, s > 0 ? p : [...p].reverse(), s > 0 ? uv : [...uv].reverse());
      obox(X.dark, [s * (w + 0.1), (y0 + y1) / 2, (top + z1) / 2 + 0.02], [Math.hypot(y1 - y0, top - z1) + 0.1, 0.2, 0.26], Math.PI / 2, Math.atan2(top - z1, y0 - y1));
      const g = (y, q) => [s * (w + 0.1) + q * 0.05, y, z1 + (y - y1) / (y0 - y1) * (top - z1) + 0.185]; face(WHITE, [g(y1 + 0.1, -1), g(y1 + 0.1, 1), g(y0 - 0.1, 1), g(y0 - 0.1, -1)], [[0.49, 0.49], [0.51, 0.49], [0.51, 0.51], [0.49, 0.51]]); }
    face(X.dark, [[-w, y1, d], [w, y1, d], [w, y1, z1], [-w, y1, z1]], [[0, 0], [1, 0], [1, 0.1], [0, 0.1]]); }
  // the ring: an outer band, a sunk track with its marks, an inner band; closed inside, outside and at the back
  const R = [2.2, 2.34, 2.62, 2.85], band = (tex, r0, r1, y, s, m = 1) => each(N, (k) => { const p = [at(r0, k, y), at(r1, k, y), at(r1, k + 1, y), at(r0, k + 1, y)], u = [[0, 0], [0, 0.35 * m], [0.42 * m, 0.35 * m], [0.42 * m, 0]]; face(up(tex(k), Math.max(...p.map((q) => q[2]))), s > 0 ? [...p].reverse() : p, s > 0 ? [...u].reverse() : u); });
  const rim = (tex, r, y0, y1, out) => each(N, (k) => { const p = [at(r, k, y0), at(r, k + 1, y0), at(r, k + 1, y1), at(r, k, y1)], u = [[0, 0], [0.42, 0], [0.42, 0.5], [0, 0.5]]; face(up(tex, Math.max(...p.map((q) => q[2]))), out ? [...p].reverse() : p, out ? [...u].reverse() : u); });
  const f = Y - half, back = Y + half, dark = () => X.dark, marks = (k) => (k % 2 ? X.steel : X.dark);
  for (const [y, s] of [[f, -1], [back, 1]]) { band(dark, R[2], R[3], y, s); band(marks, R[1], R[2], y - s * 0.07, s, 1.4); band(dark, R[0], R[1], y, s); const [lo, hi] = s < 0 ? [y, y + 0.07] : [y - 0.07, y]; rim(X.dark, R[2], lo, hi, false); rim(X.dark, R[1], lo, hi, true); }
  rim(X.dark, R[3], f, back, true); rim(X.steel, R[0], f, back, false);
  // small teeth along the track, and the nine clamps with their lamps (two of them are in the platform)
  each(N, (k) => { if (k % 4 === 0) return; const a = 2 * Math.PI * k / N + turn, r = (R[1] + R[2]) / 2; if (HIGH + r * Math.sin(a) < top + 0.1) return; obox(up(X.light, HIGH + r * Math.sin(a) + 0.15), [r * Math.cos(a), f + 0.045, HIGH + r * Math.sin(a)], [0.24, 0.06, 0.045], 0, a); });
  each(9, (j) => { const a = Math.PI / 2 + 2 * Math.PI * j / 9, c = Math.cos(a), s = Math.sin(a); if (HIGH + 2.7 * s < top + 0.35) return; const put = (r, q, y) => [r * c - q * s, y, HIGH + r * s + q * c];
    const z = HIGH + 2.76 * s + 0.3; obox(up(X.steel, z), put(2.76, 0, Y), [0.42, half * 2 + 0.24, 0.62], 0, a);
    for (const [y, w] of [[f - 0.135, -1], [back + 0.135, 1]]) { const v = [put(2.93, -0.25, y), put(2.93, 0.25, y), put(2.58, 0.07, y), put(2.58, -0.07, y)]; face(up(X.hot, z), w < 0 ? v : [...v].reverse(), AMBER); }
    const o = 2.985, l = [put(o, -0.2, f - 0.06), put(o, 0.2, f - 0.06), put(o, 0.2, back + 0.06), put(o, -0.2, back + 0.06)]; face(up(X.hot, z), l.reverse(), AMBER); });
  // two feet that hold the ring on the platform
  for (const s of [-1, 1]) obox(X.dark, [s * 1.72, Y, top + 0.32], [0.75, 0.95, 0.8], 0, 0);
  // the blue surface, seen from both sides
  const uv = (r, k) => { const a = 2 * Math.PI * k / N + turn; return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]; };
  each(N, (k) => { const m = [0, Y, HIGH], p = [at(1.1, k, Y), at(1.1, k + 1, Y)], q = [at(2.24, k, Y), at(2.24, k + 1, Y)], a = [uv(0.245, k), uv(0.245, k + 1)], c = [uv(0.5, k), uv(0.5, k + 1)]; two(X.gate, [m, ...p], [[0.5, 0.5], ...a]); two(X.gate, [p[0], q[0], q[1], p[1]], [a[0], c[0], c[1], a[1]]); });
  // the stand with the dial
  const D = [2.15, -2.0]; tube([...D, -PAD.foot], [...D, 0.16], 0.5, X.conc, 10); tube([...D, 0.16], [...D, 0.85], 0.26, X.dark, 10); tube([...D, 0.85], [...D, 1.0], 0.52, X.steel, 12); tube([...D, 1.0], [...D, 1.05], 0.38, X.plate, 12); tube([...D, 1.05], [...D, 1.12], 0.2, X.dark, 10); pool(X.hot, ...D, 1.125, 0.17, 10);
  each(12, (k) => { const a = Math.PI * k / 6; obox(X.light, [D[0] + 0.44 * Math.cos(a), D[1] + 0.44 * Math.sin(a), 1.015], [0.1, 0.12, 0.05], a); });
};

// 29 Dec, the owner: "need a big one for tanks so has it fit the mammoth tank size". The same ring, 14 m wide, with the road running into it. A Mammoth is 6.8 m wide and 10.5 m long;
// the way in is ten metres wide. "Back needs to be same as the front": both sides are alike, blue and with a road into it, and both work. A wall nobody sees stands in the middle, between the two blues. The upper half stops shots but no vehicle (the mark ^): a tank goes up through it (tank-gate.mjs)
export const GATE = { model: 'rl-tankgate', top: 0.3, rim: 0.1, foot: 0.44, half: 5, soft: 4.9, blue: 0.5 };
const big = (t) => {
  const { tube, face, two, b, obox, pool } = t, M = 40, H = 2.9, F = -GATE.foot, top = GATE.top, f = -1.2, back = 1.2, R = [5.6, 5.92, 6.5, 6.9], low = (r, z) => Math.asin((z - H) / r);
  // round the circle from the ground on one side to the ground on the other
  const at = (r, k, y, z = F) => { const a = low(r, z), w = a + (Math.PI - 2 * a) * k / M; return [r * Math.cos(w), y, H + r * Math.sin(w)]; }, soft = (tex, k) => (Math.min(at(5.6, k, 0)[2], at(5.6, k + 1, 0)[2]) > GATE.soft - 0.4 ? tex + '^' : tex);
  const go = (fn) => each(M, fn), band = (tex, r0, r1, y, s, m = 1) => go((k) => { const p = [at(r0, k, y), at(r1, k, y), at(r1, k + 1, y), at(r0, k + 1, y)], u = [[0, 0], [0, 0.5 * m], [0.42 * m, 0.5 * m], [0.42 * m, 0]]; face(soft(tex(k), k), s > 0 ? [...p].reverse() : p, s > 0 ? [...u].reverse() : u); });
  const rim = (tex, r, y0, y1, out) => go((k) => { const p = [at(r, k, y0), at(r, k + 1, y0), at(r, k + 1, y1), at(r, k, y1)], w = (y1 - y0) / 2.5, u = [[0, 0], [0.42, 0], [0.42, w], [0, w]]; face(soft(tex, k), out ? [...p].reverse() : p, out ? [...u].reverse() : u); });
  const dark = () => X.dark, marks = (k) => (k % 2 ? X.steel : X.dark);
  for (const [y, s] of [[f, -1], [back, 1]]) { band(dark, R[2], R[3], y, s); band(marks, R[1], R[2], y - s * 0.14, s, 1.6); band(dark, R[0], R[1], y, s); const [lo, hi] = s < 0 ? [y, y + 0.14] : [y - 0.14, y]; rim(X.dark, R[2], lo, hi, false); rim(X.dark, R[1], lo, hi, true); }
  rim(X.dark, R[3], f, back, true); rim(X.steel, R[0], f, back, false);
  go((k) => { if (k % 4 === 0) return; const p = at((R[1] + R[2]) / 2, k, f + 0.08), a = Math.atan2(p[2] - H, p[0]); if (p[2] > top + 0.3) for (const y of [f + 0.08, back - 0.08]) obox(soft(X.light, k), [p[0], y, p[2]], [0.5, 0.12, 0.09], 0, a); });
  // seven clamps with their lamps
  each(9, (j) => { const a = Math.PI / 2 + 2 * Math.PI * j / 9, c = Math.cos(a), s = Math.sin(a); if (H + 6.7 * s < top + 0.9) return; const up = H + 6.7 * s > GATE.soft, put = (r, q, y) => [r * c - q * s, y, H + r * s + q * c], Y = (f + back) / 2, h = (back - f) / 2;
    obox(up ? X.steel + '^' : X.steel, put(6.68, 0, Y), [0.8, h * 2 + 0.44, 1.3], 0, a); const lamp = up ? X.hot + '^' : X.hot;
    for (const [y, w] of [[f - 0.24, -1], [back + 0.24, 1]]) { const v = [put(7.02, -0.52, y), put(7.02, 0.52, y), put(6.32, 0.16, y), put(6.32, -0.16, y)]; face(lamp, w < 0 ? v : [...v].reverse(), AMBER); }
    const l = [put(7.1, -0.42, f - 0.1), put(7.1, 0.42, f - 0.1), put(7.1, 0.42, back + 0.1), put(7.1, -0.42, back + 0.1)]; face(lamp, l.reverse(), AMBER); });
  // the road through it: a slab in the ring and a ramp of steel on both sides, with a strip of light on both edges. m turns the front half round to the back
  const w = 5.5, y0 = 2.6, y1 = 5.6, z1 = F + 0.06; b(-w, w, -y0, y0, F, top, X.conc, X.plate);
  for (const m of [1, -1]) {
    const q = (x, y, z) => [m * x, -m * y, z];
    for (const x of [-w, 0]) face(X.tread, [q(x, y1, z1), q(x + w, y1, z1), q(x + w, y0, top), q(x, y0, top)], [[0, 0], [2.2, 0], [2.2, 1.2], [0, 1.2]]);
    for (const s of [-1, 1]) { const p = [q(s * w, y1, F), q(s * w, y0, F), q(s * w, y0, top), q(s * w, y1, z1)], u = [[0, 0], [1.2, 0], [1.2, 0.3], [0, 0.02]]; face(X.dark, s > 0 ? p : [...p].reverse(), s > 0 ? u : [...u].reverse());
      const g = (y, k) => q(s * (w - 0.35) + k * 0.09, y, (y > y0 ? z1 + (y1 - y) / (y1 - y0) * (top - z1) : top) + 0.02); for (const [a, c] of [[y1 - 1.4, y0], [y0, back + 0.15]]) face(WHITE, [g(a, -1), g(a, 1), g(c, 1), g(c, -1)], [[0.49, 0.49], [0.51, 0.49], [0.51, 0.51], [0.49, 0.51]]);
      tube(q(s * 6.6, 2.2, F), q(s * 6.6, 2.2, 1.05), 0.2, X.stripe, 8); }   // steel posts, so that nobody scrapes the feet
    face(X.dark, [q(-w, y1, F), q(w, y1, F), q(w, y1, z1), q(-w, y1, z1)], [[0, 0], [4, 0], [4, 0.03], [0, 0.03]]);
    // the stand with the dial, on the right of whoever drives in
    const [dx, dy] = q(8.4, 2.6, 0), D = [dx, dy]; tube([...D, F], [...D, 0.16], 0.6, X.conc, 10); tube([...D, 0.16], [...D, 0.95], 0.3, X.dark, 10); tube([...D, 0.95], [...D, 1.12], 0.62, X.steel, 12); tube([...D, 1.12], [...D, 1.2], 0.24, X.dark, 10); pool(X.hot, ...D, 1.205, 0.2, 10);
  }
  for (const s of [-1, 1]) b(...(s < 0 ? [-7.5, -5.12] : [5.12, 7.5]), -1.55, 1.55, F, 1.15, X.dark, X.plate);   // the feet that hold the ring
  // the wall in the middle and the blue on both sides of it
  const uv = ([x, , z]) => [0.5 + x / 11.4, 0.5 + (z - H) / 11.4], sheet = (Y, put) => {
    const at2 = (k) => at(5.66, k, Y, top - 0.05), hub = [0, Y, H], half = (p) => [p[0] / 2, Y, (p[2] + H) / 2], a = at2(M), c = at2(0), low = (k) => [a[0] + (c[0] - a[0]) * k / 6, Y, top - 0.05];
    go((k) => { const p = at2(k), n = at2(k + 1); put([hub, half(p), half(n)]); put([half(p), p, n, half(n)]); }); for (let k = 0; k < 6; k++) put([hub, low(k), low(k + 1)]); };
  sheet(0, (p) => two(X.dark, p, p.map(uv))); sheet(-GATE.blue, (p) => face(X.gate, p, p.map(uv))); sheet(GATE.blue, (p) => { const o = [...p].reverse(); face(X.gate, o, o.map(uv)); });
};
export const TELEPADS = { [PAD.model]: P('Ring gate, a teleporter that works', 'one of a pair: a soldier walks up into the blue, runs in and steps out of the other one', draw), [GATE.model]: P('Big ring gate for tanks, a teleporter that works', 'one of a pair: drive in from either side, a Mammoth fits, and drive on out of the other one', big) };
export const TELEPAD_GLOW = { effects: {}, lamps: { [PAD.model]: { x: 0, y: -0.6, z: 2.3, reach: 13, colour: [0.35, 0.65, 1] }, [GATE.model]: { x: 0, y: 0, z: 4, reach: 26, colour: [0.35, 0.65, 1] } } };
