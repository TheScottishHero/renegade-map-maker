// wonder-pieces.mjs (27 Dec 2026, the owner: "build more presets and things that are cool"): three big centrepieces for the middle line. Tanks drive
// through all of them on the ground along x, infantry has a room inside with a door to each team and one to the tank road, and a ramp each side goes
// up. Both sides are the same. z 0 on the ground, anchor [0,0,0].
//   temple   a stepped sandstone temple with guardians at the gate and a shrine on top      deserts, old towns
//   dish     a giant radio dish on a concrete control building                              snow, mountains, science
//   forge    a foundry hall: blast furnace, a channel of molten metal, a gallery above      industry, desert, volcano
import { solid } from './underground.mjs';
const T = (n) => n + '.tga';
export const both = (a, b) => [[-b, -a], [a, b]];
const LAMP = T('pwr_emisv_light01'), RED = T('pwr_red'), MOLTEN = T('19_lava1');
// the way in is the same everywhere, so the tank check and a player know what to expect
export const WONDER = {
  temple: { half: 16, ends: [-17, 17], road: 5, clear: 6.4, deck: 7.4, foot: 39, ramp: [8, 15], door: [-13, -10], inner: [-1.5, 1.5], doorH: 3, room: [-16, -6], roof: 4.4, top: 10.6 },
  dish: { half: 13, ends: [-17, 17], road: 5, clear: 6.4, deck: 7.4, foot: 36, ramp: [8, 15], door: [-13, -10], inner: [-1.5, 1.5], doorH: 3, room: [-16, -6], roof: 4.4, dish: 12, tilt: 0.5 },
  forge: { half: 15, ends: [-17, 17], road: 5, clear: 9, deck: 5, foot: 28, ramp: [-16, -10], door: [-9, -6.4], inner: [-1.5, 1.5], doorH: 3, room: [-16.6, -6], roof: 4.6, wall: 12.6 },
};
export const ring = (x, y, z, r, n = 12) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n), z]);
// a band between two rings, seen from outside; a flat lid
export const band = (face, tex, A, B, k = 4) => { const n = A.length - 1; for (let i = 0; i < n; i++) face(tex, [A[i], A[i + 1], B[i + 1], B[i]], [[i * k / n, A[0][2] / 4], [(i + 1) * k / n, A[0][2] / 4], [(i + 1) * k / n, B[0][2] / 4], [i * k / n, B[0][2] / 4]]); };
export const drum = (face, tex, x, y, z0, z1, r0, r1 = r0, n = 12) => band(face, tex, ring(x, y, z0, r0, n), ring(x, y, z1, r1, n));
export const lid = (face, tex, x, y, z, r, n = 12, up = true) => { const P = ring(x, y, z, r, n); for (let i = 0; i < n; i++) { const c = up ? [[x, y, z], P[i], P[i + 1]] : [[x, y, z], P[i + 1], P[i]]; face(tex, c, c.map((p) => [p[0] / 3, p[1] / 3])); } };
// a rod between any two points
export const rod = (face, tex, a, b, r) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), n = d.map((v) => v / l), h = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], u0 = X(h, n), m = Math.hypot(...u0), u = u0.map((v) => v / m), w = X(n, u), at = (o, i) => o.map((v, k) => v + r * (Math.cos(i * Math.PI / 3) * u[k] + Math.sin(i * Math.PI / 3) * w[k])); for (let i = 0; i < 6; i++) face(tex, [at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)], [[i / 6, 0], [(i + 1) / 6, 0], [(i + 1) / 6, l / 3], [i / 6, l / 3]]); };
// one picture on an upright side, w wide: side 'x+' looks to +x and so on
export const picture = (face, tex, side, at, a, b, z0, z1, [u0, u1] = [0, 1]) => { const c = { 'x+': [[at, a, z0], [at, b, z0], [at, b, z1], [at, a, z1]], 'x-': [[at, b, z0], [at, a, z0], [at, a, z1], [at, b, z1]], 'y-': [[a, at, z0], [b, at, z0], [b, at, z1], [a, at, z1]], 'y+': [[b, at, z0], [a, at, z0], [a, at, z1], [b, at, z1]] }[side]; face(tex, c, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]); };
// molten metal: only the bright middle of the game's lava splash, tile by tile
const molten = (face, corners, nx = 1) => { for (let i = 0; i < nx; i++) { const m = (p, q, k) => p.map((v, j) => v + (q[j] - v) * k), [a, b, c, d] = corners, f = i % 2 ? [0.6, 0.46] : [0.46, 0.6]; face(MOLTEN, [m(a, b, i / nx), m(a, b, (i + 1) / nx), m(d, c, (i + 1) / nx), m(d, c, i / nx)], [[f[0], 0.58], [f[1], 0.58], [f[1], 0.68], [f[0], 0.68]]); } };

// the building the temple and the dish stand on: a tank road through it, a room on the south side, a solid north side, two ramps to the deck
export function plinth(face, P, M) {
  const B = (...p) => solid(face, ...p), { half: w, ends: [s, n], road: t, clear, deck, foot, ramp: [p0, p1], door: [a, b], inner: [c, d], doorH: h, room: [r0, r1], roof } = P;
  B(-w, w, t, n, 0, deck, M.wall, M.floor); B(-w, w, s, r0, 0, deck, M.wall, M.floor); B(-w, w, r0, -t, roof, deck, M.wall, M.floor, M.in);
  for (const [x0, x1] of both(w - 1, w)) { B(x0, x1, r0, a, 0, roof, M.wall, M.wall); B(x0, x1, b, -t, 0, roof, M.wall, M.wall); B(x0, x1, a, b, h, roof, M.wall, M.wall); }
  B(-w + 1, c, r1, -t, 0, roof, M.in); B(d, w - 1, r1, -t, 0, roof, M.in); B(c, d, r1, -t, h, roof, M.in);
  B(-w, w, r0, r1, 0, 0.1, M.tile); B(c, d, r1, -t, 0, 0.1, M.tile); B(-w - 1, w + 1, -t, t, 0, 0.1, M.road); B(-w, w, -t, t, clear, deck, M.wall, M.floor, M.ceil);
  const up = (x) => Math.max(0, deck * (foot - Math.abs(x)) / (foot - w));
  for (const [x0, x1] of both(w, foot)) { B(x0, x1, p0, p1, 0, up, M.wall, M.step); for (const y of [p0 - 0.4, p1]) B(x0, x1, y, y + 0.4, 0, (x) => up(x) + 0.5, M.trim); }
  // a low wall round the deck, open where the ramps arrive
  for (const [x0, x1] of both(w - 0.4, w)) { B(x0, x1, s, p0, deck, deck + 1.1, M.rail); B(x0, x1, p1, n, deck, deck + 1.1, M.rail); }
  for (const y of [s, n - 0.4]) B(-w + 0.4, w - 0.4, y, y + 0.4, deck, deck + 1.1, M.rail);
  for (const [x0, x1] of both(3, 7)) for (const y of [-14, -8.5]) B(x0, x1, y, y + 0.4, roof - 0.14, roof, LAMP);
  for (const [x0, x1] of both(4, 7)) B(x0, x1, -0.3, 0.3, clear - 0.14, clear, LAMP);
  return B;
}

function temple({ face }) {
  const P = WONDER.temple, SAND = T('l10_wall1'), GOLD = T('lv8_stat'), TRIM = T('lv8_trim'), FLAG = T('lv8_stone-flr2'), { half: w, ends: [s, n], deck: D, top: Z, clear } = P;
  const B = plinth(face, P, { wall: SAND, floor: FLAG, in: GOLD, tile: FLAG, road: FLAG, ceil: SAND, step: FLAG, trim: SAND, rail: TRIM });
  // a carved frieze all round under the edge, guardians on slabs at both sides of the gate, a winged bull on the long walls
  for (const y of [s - 0.25, n]) { B(-w, w, y, y + 0.25, D - 1, D, TRIM); B(-w, w, y, y + 0.25, 0, 0.8, SAND); }
  for (let i = 0; i < 4; i++) { const x = -w + 1 + i * 7.7; picture(face, i % 3 ? T('lv8_spnx') : T('lv8_wall3'), 'y-', s - 0.04, x, x + 6.9, 0.9, D - 1.1); picture(face, i % 3 ? T('lv8_spnx') : T('lv8_wall3'), 'y+', n + 0.04, x, x + 6.9, 0.9, D - 1.1); }
  for (const g of [-1, 1]) { const X = (k) => g * (w + k), lo = Math.min(X(0), X(0.7)), hi = Math.max(X(0), X(0.7)), side = g > 0 ? 'x+' : 'x-';
    for (const [y0, y1, u] of [[-8.2, -5.2, [0, 0.5]], [5.2, 7.4, [0.5, 1]]]) { B(lo, hi, y0, y1, 0, 6.2, SAND); picture(face, T('lv8_stat2'), side, X(0.74), y0 + 0.1, y1 - 0.1, 0.2, 6.1, u); }
    B(lo, hi, -5.2, 5.2, clear, D, TRIM); }
  // columns against the walls of the road
  for (const x of [-11, -4, 4, 11]) for (const y of [-4.75, 4.75]) { if (y < 0 && Math.abs(x) < 3) continue; drum(face, GOLD, x, y, 0.1, clear, 0.42, 0.36, 8); }
  // the second step, with two stairs that meet in the middle of the south side
  const up = (x) => Math.max(D, Z - Math.max(0, Math.abs(x) - 1.5) * (Z - D) / 7.5);
  B(-9, 9, -9, 7, D, Z, SAND, FLAG); B(-1.5, 1.5, -13, -9, D, Z, SAND, FLAG); for (const [x0, x1] of both(1.5, 9)) { B(x0, x1, -13, -9, D, up, SAND, FLAG); B(x0, x1, -13.4, -13, D, (x) => up(x) + 0.5, TRIM); } B(-1.5, 1.5, -13.4, -13, D, Z + 0.9, TRIM);
  // the shrine: four walls, a door to each side, a stepped cap
  const z1 = Z + 4.4; for (const y of [-5, 3.4]) B(-4.5, 4.5, y, y + 0.6, Z, z1, SAND); for (const [x0, x1] of both(3.9, 4.5)) { B(x0, x1, -4.4, -2.1, Z, z1, SAND); B(x0, x1, 1.1, 3.4, Z, z1, SAND); B(x0, x1, -2.1, 1.1, Z + 3, z1, SAND); }
  picture(face, T('lv8_wall3'), 'y-', -5.04, -4.4, 4.4, Z, z1); picture(face, T('lv8_wall3'), 'y+', 4.04, -4.4, 4.4, Z, z1); picture(face, T('lv8_stat2'), 'y+', -4.36, -2.6, 2.6, Z, Z + 4.2); picture(face, T('lv8_stat2'), 'y-', 3.36, -2.6, 2.6, Z, Z + 4.2);
  let z = z1; for (const [q, h] of [[5.2, 0.6], [4, 1.2], [2.8, 1.2], [1.6, 1.2]]) { B(-q, q, -0.5 - q, -0.5 + q, z, z + h, q > 5 ? TRIM : SAND); z += h; }
  const e = 0.9; for (const [a, b] of [[[-e, -e], [e, -e]], [[e, -e], [e, e]], [[e, e], [-e, e]], [[-e, e], [-e, -e]]]) face(T('gdi_gold'), [[a[0], a[1] - 0.5, z], [b[0], b[1] - 0.5, z], [0, -0.5, z + 2.4]], [[0, 0], [1, 0], [0.5, 1]]);
  // on the altar: a lit relic
  B(-1, 1, -1.3, 0.3, Z, Z + 1, TRIM); drum(face, T('gdi_gold'), 0, -0.5, Z + 1, Z + 1.2, 0.5, 0.35, 8); drum(face, LAMP, 0, -0.5, Z + 1.2, Z + 1.9, 0.3, 0.02, 6);
  // bowls for the fires: at the gate and on the corners of the second step
  for (const x of [-8.2, 8.2]) for (const y of [-8.2, 6.2]) { drum(face, GOLD, x, y, Z, Z + 0.9, 0.3, 0.3, 8); drum(face, T('gdi_gold'), x, y, Z + 0.9, Z + 1.3, 0.35, 0.7, 8); lid(face, T('cc_lavarck'), x, y, Z + 1.3, 0.7, 8); }
  // the crypt: two tombs and a wall of guardians
  for (const [x0, x1] of both(6, 9.4)) { B(x0, x1, -12.6, -11, 0.1, 1, TRIM, GOLD); } picture(face, T('lv8_stat2'), 'y+', -15.96, -5, 5, 0.1, 4.3); for (const x of [-9, 9]) picture(face, T('lv8_ruinwall2'), 'y+', -15.96, x - 3.6, x + 3.6, 0.1, 4.3);
}

function dish({ face }) {
  const P = WONDER.dish, CONC = T('cht_conc'), FLOOR = T('cht_cplateflr'), STEEL = T('cht_steel_1'), PANEL = T('cht_steel_5'), DARK = T('l01-metal-dark'), RIB = T('pwr_mtl_beam01'), WARN = T('lv8_wrng'), { half: w, ends: [s, n], deck: D, clear, dish: R, tilt } = P;
  const B = plinth(face, P, { wall: CONC, floor: FLOOR, in: T('lv8_xlab'), tile: T('lv8_flr3'), road: DARK, ceil: DARK, step: FLOOR, trim: WARN, rail: PANEL });
  for (const g of [-1, 1]) { const lo = g > 0 ? w : -w - 0.4, hi = lo + 0.4; B(lo, hi, -5, 5, clear, D - 0.1, WARN); for (const y of [-5.6, 5]) B(lo, hi, y, y + 0.6, 0, D - 0.1, RIB); }
  for (const [x0, x1] of both(0.8, 5.6)) { B(x0, x1, -16, -15.1, 0.1, 1, PANEL, FLOOR); picture(face, T('com_holo'), 'y+', -15.96, x0, x1, 1.3, 3.6); }
  for (const x of [-12, -6, 0, 6, 12]) { B(x - 0.4, x + 0.4, s - 0.4, s, 0, D, RIB); B(x - 0.4, x + 0.4, n, n + 0.4, 0, D, RIB); }
  // the turning tower
  drum(face, CONC, 0, 0, D, D + 1, 4.6, 4.4, 16); lid(face, FLOOR, 0, 0, D + 1, 4.4, 16); drum(face, PANEL, 0, 0, D + 1, D + 6, 3.2, 2.6, 16); drum(face, WARN, 0, 0, D + 1.2, D + 1.6, 3.4, 3.4, 16); lid(face, WARN, 0, 0, D + 1.6, 3.4, 16); drum(face, DARK, 0, 0, D + 6, D + 7.4, 3.3, 3.3, 16); lid(face, DARK, 0, 0, D + 7.4, 3.3, 16); lid(face, DARK, 0, 0, D + 6, 3.3, 16, false);
  // the dish: tilted to the south, so both teams see the same
  const C = [0, 0.8, D + 12.4], N = [0, -Math.sin(tilt), Math.cos(tilt)], U = [0, Math.cos(tilt), Math.sin(tilt)], m = 24, deep = 3.2;
  const at = (r, i, off = 0) => { const a = 2 * Math.PI * i / m, h = deep * (r / R) ** 2 + off; return [r * Math.cos(a) + C[0], C[1] + r * Math.sin(a) * U[1] + h * N[1], C[2] + r * Math.sin(a) * U[2] + h * N[2]]; };
  const rows = [0.01, 3, 6, 9, R]; for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < m; i++) { const uv = [[i / 3, rows[k] / 3], [i / 3, rows[k + 1] / 3], [(i + 1) / 3, rows[k + 1] / 3], [(i + 1) / 3, rows[k] / 3]]; face(STEEL, [at(rows[k], i), at(rows[k + 1], i), at(rows[k + 1], i + 1), at(rows[k], i + 1)], uv); face(PANEL, [at(rows[k], i + 1, -0.35), at(rows[k + 1], i + 1, -0.35), at(rows[k + 1], i, -0.35), at(rows[k], i, -0.35)], uv); }
  for (let i = 0; i < m; i++) face(i % 4 ? DARK : RED, [at(R, i, -0.35), at(R, i + 1, -0.35), at(R, i + 1), at(R, i)], [[0, 0], [1, 0], [1, 0.3], [0, 0.3]]);
  const back = (r, i, d) => at(r, i, -0.35 - d); for (let i = 0; i < m; i += 3) { rod(face, RIB, back(0, 0, 3), at(8, i, -0.4), 0.16); rod(face, RIB, at(8, i, -0.4), at(R - 0.4, i, -0.45), 0.12); }
  drum(face, DARK, 0, back(0, 0, 3)[1], D + 7.4, back(0, 0, 3)[2] + 0.4, 1.7, 1.2, 12); for (const x of [-1, 1]) { rod(face, RIB, [x * 2.6, 0.6, D + 7.2], at(6, x > 0 ? 0 : m / 2, -0.4), 0.3); rod(face, RIB, [x * 2.4, 2.4, D + 7.2], at(6, x > 0 ? 3 : m / 2 - 3, -0.4), 0.22); }
  const F = at(0, 0, 7.4); for (const i of [2, 10, 18]) rod(face, RIB, at(R - 1, i, 0.02), F, 0.14); drum(face, WARN, F[0], F[1], F[2] - 0.7, F[2] + 0.5, 0.7, 0.7, 10); lid(face, PANEL, F[0], F[1], F[2] - 0.7, 0.7, 10, false); lid(face, PANEL, F[0], F[1], F[2] + 0.5, 0.7, 10); drum(face, RED, F[0], F[1], F[2] + 0.5, F[2] + 1, 0.25, 0.15, 6); lid(face, RED, F[0], F[1], F[2] + 1, 0.15, 6);
  // machines on the deck: coolers behind the tower
  for (const [x0, x1] of both(5.4, 9)) { B(x0, x1, -9.6, -6.6, D, D + 2, PANEL, T('lv8_vent01')); }
}

function forge({ face }) {
  const P = WONDER.forge, SHEET = T('com_wall_pipes'), CONC = T('cht_conc'), FLOOR = T('cht_cplateflr'), GRID = T('ref_grate'), RIB = T('pwr_mtl_beam01'), WARN = T('lv8_wrng'), BRICK = T('ref_red'), STEEL = T('cht_steel_1'), IN = T('lv8_conc'), { half: w, ends: [s, n], road: t, clear, deck: D, foot, ramp: [p0, p1], door: [a, b], inner: [c, d], doorH: h, room: [r0, r1], roof, wall: H } = P;
  const B = (...p) => solid(face, ...p);
  // the shell: long walls with a lit window band, end walls open for the tank road, the gallery and the door
  for (const y of [s, n - 0.4]) { B(-w, w, y, y + 0.4, 0, 1.4, CONC); B(-w, w, y, y + 0.4, 1.4, 9.4, SHEET); B(-w, w, y, y + 0.4, 9.4, 10.6, LAMP); B(-w, w, y, y + 0.4, 10.6, H, SHEET); }
  for (const [x0, x1] of both(w - 0.4, w)) { B(x0, x1, s + 0.4, n - 0.4, clear, H, SHEET); B(x0, x1, t + 0.6, n - 0.4, 0, clear, SHEET); B(x0, x1, p1, -t - 0.6, D, clear, SHEET); B(x0, x1, s + 0.4, p0, D, clear, SHEET); B(x0, x1, s + 0.4, a, 0, roof, CONC); B(x0, x1, b, -t - 0.6, 0, roof, CONC); B(x0, x1, a, b, h, roof, CONC); for (const y of [-t - 0.6, t]) B(x0 - 0.1, x1 + 0.1, y, y + 0.6, 0, clear, WARN); }
  B(-w, w, s, n, H, H + 0.4, SHEET, SHEET, GRID); B(-w, w, -3, 3, H + 0.4, H + 2.2, LAMP, SHEET); B(-w - 0.3, w + 0.3, -3.4, 3.4, H + 2.2, H + 2.5, SHEET);
  for (const x of [-10, -3.4, 3.4, 10]) { for (const y of [-t - 0.6, t]) B(x - 0.3, x + 0.3, y, y + 0.6, y < 0 ? D : 0, H, RIB); B(x - 0.2, x + 0.2, s + 0.4, n - 0.4, H - 0.9, H, RIB); }
  // floors: the road, then the gallery over the control room
  B(-w - 1, w + 1, -t, t, 0, 0.1, SHEET, FLOOR); B(-w, w, s + 0.4, r1 + 0.4, 0, 0.1, T('lv8_flr3')); B(c, d, r1 + 0.4, -t, 0, 0.1, T('lv8_flr3')); B(-w, w, s + 0.4, -t, roof, D, CONC, FLOOR, IN);
  B(-w + 0.4, c, r1 + 0.4, -t, 0, roof, IN); B(d, w - 0.4, r1 + 0.4, -t, 0, roof, IN); B(c, d, r1 + 0.4, -t, h, roof, IN); B(-w + 0.4, w - 0.4, -t - 0.3, -t, D, D + 1.1, T('cht_steel_5'));
  const up = (x) => Math.max(0, D * (foot - Math.abs(x)) / (foot - w)); for (const [x0, x1] of both(w, foot)) { B(x0, x1, p0, p1, 0, up, CONC, FLOOR); for (const y of [p0 - 0.4, p1]) B(x0, x1, y, y + 0.4, 0, (x) => up(x) + 0.5, WARN); }
  // the control room looks on to nothing but its dials: consoles, lamps
  for (const [x0, x1] of both(2, 9)) { B(x0, x1, s + 0.4, s + 1.3, 0.1, 1, STEEL, FLOOR); picture(face, T('pwr_con-panel01'), 'y+', s + 0.44, x0, x1, 1.3, 3); B(x0 + 2, x1 - 2, -11, -10.6, roof - 0.14, roof, LAMP); }
  // the channel of molten metal along the north side of the road, behind a kerb
  B(-w + 0.4, w - 0.4, t + 0.6, 6.2, 0, 0.9, CONC, WARN); B(-w + 0.4, w - 0.4, 8.6, 9.2, 0, 1.2, CONC, WARN); molten(face, [[-w + 0.4, 6.2, 0.82], [w - 0.4, 6.2, 0.82], [w - 0.4, 8.6, 0.82], [-w + 0.4, 8.6, 0.82]], 14); B(-w + 0.4, w - 0.4, 9.2, n - 0.4, 0, 0.1, CONC, FLOOR);
  // the furnace: a brick belly with iron bands, a mouth that pours into the channel, a chimney through the roof
  const X = 0, Y = 13, R = 3.3; drum(face, BRICK, X, Y, 0.1, 7, R, R, 16); drum(face, BRICK, X, Y, 7, 10.5, R, 1.7, 16); drum(face, CONC, X, Y, 10.5, 24, 1.7, 1.3, 16); drum(face, WARN, X, Y, 23, 24, 1.42, 1.38, 16); lid(face, BRICK, X, Y, 24, 1.38, 16);
  for (const z of [1.4, 4.6, 6.6]) { drum(face, RIB, X, Y, z, z + 0.4, R + 0.15, R + 0.15, 16); lid(face, RIB, X, Y, z + 0.4, R + 0.15, 16); lid(face, RIB, X, Y, z, R + 0.15, 16, false); }
  B(-1.5, -1, 9.2, 10.4, 0, 3.4, BRICK); B(1, 1.5, 9.2, 10.4, 0, 3.4, BRICK); B(-1.5, 1.5, 9.2, 10.4, 3.4, 4, RIB); B(-1, 1, 9.2, 10.4, 0, 2, BRICK); molten(face, [[-1, 9.7, 2], [1, 9.7, 2], [1, 9.7, 3.4], [-1, 9.7, 3.4]], 1); molten(face, [[-1, 9.2, 2.02], [1, 9.2, 2.02], [1, 9.7, 2.02], [-1, 9.7, 2.02]], 1); molten(face, [[-0.8, 8.3, 0.82], [0.8, 8.3, 0.82], [0.8, 9.18, 2.05], [-0.8, 9.18, 2.05]], 1);
  // side stoves joined to the furnace by fat pipes, a ladle on a crane rail over the channel at each side
  for (const x of [-9, 9]) { drum(face, STEEL, x, 13.4, 0.1, 8, 1.9, 1.9, 14); drum(face, STEEL, x, 13.4, 8, 9, 1.9, 0.5, 14); lid(face, STEEL, x, 13.4, 9, 0.5, 14); drum(face, WARN, x, 13.4, 5.6, 6, 1.98, 1.98, 14); rod(face, T('ref_pipe'), [x, 13.4, 7], [Math.sign(x) * 1.6, 13, 8.6], 0.45);
    B(x - 0.15, x + 0.15, 7.25, 7.55, 5.6, 9.8, RIB); drum(face, SHEET, x, 7.4, 3.4, 5.2, 0.7, 1, 12); lid(face, SHEET, x, 7.4, 3.4, 0.7, 12, false); const P0 = ring(x, 7.4, 5.0, 0.98, 12); for (let i = 0; i < 12; i++) molten(face, [[x, 7.4, 5.0], P0[i], P0[i + 1], [x, 7.4, 5.0]], 1); drum(face, WARN, x, 7.4, 5.2, 5.45, 1.06, 1.06, 12); for (const k of [-0.95, 0.95]) B(x + k - 0.08, x + k + 0.08, 7.3, 7.5, 5.2, 7, RIB); B(x - 1.03, x + 1.03, 7.3, 7.5, 7, 7.25, RIB); }
  B(-w + 0.4, w - 0.4, 7.1, 7.7, 9.8, 10.3, WARN);
}
export const WONDER_PIECES = {
  temple: { title: 'Stepped sandstone temple: tanks drive through its gate, a crypt inside, two stairs to a shrine on top', make: temple },
  'radio-dish': { title: 'Giant radio dish on a control building: tanks drive under it, a room of screens inside, ramps to the deck', make: dish },
  forge: { title: 'Foundry: a furnace, a channel of molten metal beside the tank road, a gallery above a control room', make: forge },
};
