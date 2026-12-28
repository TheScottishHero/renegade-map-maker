// rocket-pieces.mjs (27 Dec 2026, the owner: "keep building ideas"): a rocket on its launch pad across the middle. Tanks drive through the flame trench
// under it and can see the engines through the hole in its roof; the control room is inside the pad with a door to each team and one to the trench;
// two ramps each side go up to the deck. It runs along y; both sides are the same. z 0 on the ground, anchor [0,0,0].
import { solid } from './underground.mjs';
export const PAD = { deck: 7.4, half: 13, ends: [-17, 17], trench: [-5, 5], clear: 6.4, room: [-16, -6], roof: 4.4, doorY: [-13, -10], doorX: [-1.5, 1.5], door: 3, ramp: [8, 15], foot: 36, hole: 2.6, rocket: 3.1, tip: 38 };
const CONC = 'cht_conc.tga', WALL = 'lv8_conc.tga', FLOOR = 'cht_cplateflr.tga', STEEL = 'cht_steel_1.tga', PANEL = 'cht_steel_5.tga', DARK = 'l01-metal-dark.tga', RIB = 'pwr_mtl_beam01.tga', LAB = 'lv8_xlab.tga', TILE = 'lv8_flr3.tga', STRIPE = 'stp_arrow.tga', RED = 'pwr_red.tga', DESK = 'pwr_con-panel01.tga', LAMP = 'pwr_emisv_light01.tga';
function make({ face }) {
  const { deck, half: w, ends: [s, n], trench: [t0, t1], clear, room: [r0, r1], roof, doorY: [a, b], doorX: [c, d], door, ramp: [p0, p1], foot, hole: o, rocket: R, tip } = PAD;
  const B = (...p) => solid(face, ...p), both = (x0, x1) => [[-x1, -x0], [x0, x1]];
  // the pad: solid at the far end, a control room at the near end, the trench between them
  B(-w, w, t1, n, 0, deck, CONC, FLOOR); B(-w, w, s, r0, 0, deck, CONC, FLOOR); B(-w, w, r0, t0, roof, deck, CONC, FLOOR, WALL);
  for (const [x0, x1] of both(w - 1, w)) { B(x0, x1, r0, a, 0, roof, CONC); B(x0, x1, b, t0, 0, roof, CONC); B(x0, x1, a, b, door, roof, CONC); }
  B(-w + 1, c, r1, t0, 0, roof, LAB); B(d, w - 1, r1, t0, 0, roof, LAB); B(c, d, r1, t0, door, roof, LAB);
  B(-w, w, r0, r1, 0, 0.1, TILE); B(-w, w, r1, t0, 0, 0.1, TILE); B(-w - 1, w + 1, t0, t1, 0, 0.1, DARK, FLOOR);
  // the roof of the trench, with the hole the flames go down through
  for (const [x0, x1] of both(o, w)) B(x0, x1, t0, t1, clear, deck, CONC, FLOOR, DARK); B(-o, o, t0, -o, clear, deck, CONC, FLOOR, DARK); B(-o, o, o, t1, clear, deck, CONC, FLOOR, DARK);
  for (const [x0, x1] of both(w, w + 0.4)) { B(x0, x1, t0, t1, clear - 0.1, deck - 0.1, STRIPE); for (const y of [t0 - 0.6, t1]) B(x0, x1, y, y + 0.6, 0, deck - 0.1, RIB); for (const y of [a - 0.4, b]) B(x0, x1, y, y + 0.4, 0, door + 0.4, RIB); B(x0, x1, a, b, door, door + 0.4, RIB); }
  // the ramps, solid to the ground, with a kerb each side
  const up = (x) => Math.max(0, deck * (foot - Math.abs(x)) / (foot - w));
  for (const [x0, x1] of both(w, foot)) { B(x0, x1, p0, p1, 0, up, CONC, FLOOR); for (const y of [p0 - 0.4, p1]) B(x0, x1, y, y + 0.4, 0, (x) => up(x) + 0.5, STRIPE); }
  // a low wall round the deck, open where the ramps arrive
  for (const [x0, x1] of both(w - 0.4, w)) { B(x0, x1, s, p0, deck, deck + 1.1, PANEL); B(x0, x1, p1, n, deck, deck + 1.1, PANEL); } for (const y of [s, n - 0.4]) B(-w + 0.4, w - 0.4, y, y + 0.4, deck, deck + 1.1, PANEL);
  // the control room: consoles and screens along the back wall, lamps
  for (const [x0, x1] of both(0.8, 5.6)) { B(x0, x1, r0, r0 + 0.9, 0.1, 1, PANEL, FLOOR); B(x0, x1, r0, r0 + 0.16, 1.3, 3, DESK); } for (const [x0, x1] of both(3, 7)) for (const y of [-14, -8.5]) B(x0, x1, y, y + 0.5, roof - 0.16, roof, LAMP);
  // the rocket: standing on four arms over the hole
  const ring = (z, r) => Array.from({ length: 13 }, (_, i) => [r * Math.cos(i * Math.PI / 6 + Math.PI / 12), r * Math.sin(i * Math.PI / 6 + Math.PI / 12), z]);
  const tube = (A, C, tex, k = 3) => { for (let i = 0; i < 12; i++) face(tex, [A[i], A[i + 1], C[i + 1], C[i]], [[i * k / 12, A[0][2] / 4], [(i + 1) * k / 12, A[0][2] / 4], [(i + 1) * k / 12, C[0][2] / 4], [i * k / 12, C[0][2] / 4]]); };
  const z0 = deck + 3.2, stages = [[z0, R, STEEL], [z0 + 9, R, DARK], [z0 + 9.8, R, PANEL], [z0 + 16, R, RED], [z0 + 16.5, R, STEEL], [z0 + 18.5, R * 0.78, STEEL], [z0 + 23, R * 0.78, DARK], [z0 + 23.6, R * 0.74, STEEL], [tip - 1.6, R * 0.22, RED]];
  for (let i = 0; i + 1 < stages.length; i++) tube(ring(...stages[i]), ring(...stages[i + 1]), stages[i][2]); tube(ring(tip - 1.6, R * 0.22), ring(tip, 0.02), RED);
  const base = ring(z0, R); for (let i = 0; i < 12; i++) face(DARK, [[0, 0, z0], base[i + 1], base[i]], [[0, 0], [1, 0], [1, 1]]);
  for (const [x, y] of [[-1.25, -1.25], [1.25, -1.25], [-1.25, 1.25], [1.25, 1.25]]) { const m = (z, r) => ring(z, r).map(([p, q, h]) => [p + x, q + y, h]), T = m(z0, 0.45), L = m(z0 - 1.6, 1.05), I = m(z0 - 1.6, 0.9), J = m(z0 - 0.4, 0.4); tube(L, T, DARK, 1); for (let i = 0; i < 12; i++) { face(DARK, [L[i + 1], L[i], I[i], I[i + 1]], [[0, 0], [1, 0], [1, 1], [0, 1]]); face(RIB, [I[i + 1], I[i], J[i], J[i + 1]], [[0, 0], [1, 0], [1, 1], [0, 1]]); face(RED, [[x, y, z0 - 0.4], J[i + 1], J[i]], [[0, 0], [1, 0], [1, 1]]); } }
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (r0, r1, lo, hi) => (x ? B(...(x > 0 ? [r0, r1] : [-r1, -r0]), -0.18, 0.18, lo, hi, RED) : B(-0.18, 0.18, ...(y > 0 ? [r0, r1] : [-r1, -r0]), lo, hi, RED)); q(R - 0.3, R + 2.2, z0 - 0.6, (u, v) => z0 + 5.5 - (Math.abs(x ? u : v) - R) * 2); q(R + 1.6, R + 2.2, deck, z0 - 0.6); }   // fins that are also its feet
  // the tower beside it: four posts, floors, cross arms, a lamp on top
  const y0 = 8, y1 = 11.4, H = tip - 6; for (const [x0, x1] of both(1.4, 1.8)) for (const y of [y0, y1 - 0.4]) B(x0, x1, y, y + 0.4, deck, H, RIB); for (let z = deck + 5; z <= H; z += 5) { B(-1.8, 1.8, y0, y1, z - 0.25, z, RIB, FLOOR); if (z < H - 8) B(-0.7, 0.7, R - 0.2, y0, z - 0.25, z, RIB, FLOOR); } B(-0.3, 0.3, 9.4, 10, H - 1.95, H + 4, RIB); B(-0.4, 0.4, 9.3, 10.1, H + 4, H + 4.6, RED);
}
export const ROCKET_PIECES = { 'launch-pad': { title: 'Rocket on its launch pad: flame trench for tanks, control room inside, ramps to the deck', make } };
