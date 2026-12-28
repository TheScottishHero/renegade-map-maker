// lake-pieces.mjs (27 Dec 2026, the owner's own drawing: "waterfall river", "waterfall balcony", "underlake tunnels w/ pillars", two bridges and a way over the
// lake): the built parts of the 'waterfall lake' place in deep-kinds.mjs. Every deck is drawn with its top at z 0.1, so it lies on the bank it starts from.
import { solid } from './underground.mjs';
const CONC = 'cht_conc.tga', ROUGH = 'ref_cemnt.tga', WALL = 'lv8_conc.tga', FLOOR = 'cht_cplateflr.tga', STEEL = 'cht_steel_1.tga', DARK = 'l01-metal-dark.tga', RIB = 'pwr_mtl_beam01.tga', WOOD = 'l03_wood01.tga', PLANK = 'l01-woodplanks.tga', STRIPE = 'stp_arrow.tga', LAMP = 'pwr_emisv_light01.tga', PIPE = 'ref_pipe.tga', TREAD = 'shp_bplat.tga', WATER = 'water_texture.tga', RED = 'pwr_red.tga', PANEL = 'com_wall_pipes.tga';
// sizes other files need. hall: the room under the lake; its floor is z 0 in the piece
export const LAKE = { bridge: { half: 16, wide: 5.5 }, walk: { half: 65.2, wide: 2 }, ring: 9, stream: { half: 9, wide: 4 }, hall: { x: 26, y: 20, h: 6.5 }, pillars: [[-15, -9], [0, -11], [15, -9], [-15, 9], [0, 11], [15, 9]] };
const round = (face, tex, x, y, z0, z1, r0, r1 = r0, n = 12, k = 2.5) => { const at = (i, r, z) => { const a = 2 * Math.PI * i / n; return [x + r * Math.cos(a), y + r * Math.sin(a), z]; }, w = 2 * Math.PI * r0 / k; for (let i = 0; i < n; i++) face(tex, [at(i, r0, z0), at(i + 1, r0, z0), at(i + 1, r1, z1), at(i, r1, z1)], [[w * i / n, z0 / k], [w * (i + 1) / n, z0 / k], [w * (i + 1) / n, z1 / k], [w * i / n, z1 / k]]); };
const lid = (face, tex, x, y, z, r, up = true, n = 12) => { const at = (i) => { const a = 2 * Math.PI * i / n; return [x + r * Math.cos(a), y + r * Math.sin(a), z]; }; for (let i = 0; i < n; i++) face(tex, up ? [[x, y, z], at(i), at(i + 1)] : [[x, y, z], at(i + 1), at(i)], (up ? [[x, y], at(i), at(i + 1)] : [[x, y], at(i + 1), at(i)]).map(([a, b]) => [a / 2.5, b / 2.5])); };
// a lit box: the whole picture of the lamp on each of its four sides
let draw = null; const glass = (x, y, r, z0, z1) => { for (const [a, b] of [[[-r, -r], [r, -r]], [[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]]]) draw(LAMP, [[x + a[0], y + a[1], z0], [x + b[0], y + b[1], z0], [x + b[0], y + b[1], z1], [x + a[0], y + a[1], z1]], [[0, 0], [1, 0], [1, 1], [0, 1]]); };
const post = (B, x, y, z = 0, h = 3.6) => { B(x - 0.11, x + 0.11, y - 0.11, y + 0.11, z, z + h, DARK); glass(x, y, 0.26, z + h, z + h + 0.46); B(x - 0.32, x + 0.32, y - 0.32, y + 0.32, z + h + 0.46, z + h + 0.58, DARK); B(x - 0.32, x + 0.32, y - 0.32, y + 0.32, z + h - 0.08, z + h, DARK); };
export const POSTS = { bridge: [[-15, -5.3], [15, -5.3], [-15, 5.3], [15, 5.3]], walk: [-58, -44, -30, -16, 16, 30, 44, 58].map((y, i) => [i % 2 ? 1.85 : -1.85, y]) };

// a road bridge for tanks: concrete deck, kerbs, a steel arch each side, piers standing in the river
const bridge = ({ face }) => { draw = face;
  const B = (...p) => solid(face, ...p), { half: X, wide: W } = LAKE.bridge;
  B(-X, X, -W, W, -0.75, 0.1, ROUGH, 'l02_road01.tga', DARK);
  for (const s of [-1, 1]) {   // a lip at each end goes into the bank, so no step and no slit
    const e = (a, b) => (s < 0 ? [-b, -a] : [a, b]); B(...e(X, X + 2.4), -W, W, -1.4, (x) => 0.1 - 0.35 * (Math.abs(x) - X) / 2.4, ROUGH, 'l02_road01.tga');
    const y = (a, b) => (s < 0 ? [-b, -a] : [a, b]); B(-X, X, ...y(W - 0.35, W), 0.1, 0.5, STRIPE); B(-X, X, ...y(W - 0.12, W), 1.1, 1.25, STEEL); for (let x = -X + 1; x <= X - 0.9; x += 3) B(x - 0.07, x + 0.07, ...y(W - 0.14, W), 0.5, 1.1, STEEL);
    B(-X, X, ...y(W - 1.6, W - 1.1), -1.4, -0.75, RIB); B(-X, X, ...y(0.6, 1.1), -1.4, -0.75, RIB);
    // the arch
    const n = 12, z = (i) => 0.5 + 4.6 * Math.sin(Math.PI * i / n), x = (i) => -X + 1 + (2 * X - 2) * i / n; for (let i = 0; i < n; i++) { const lo = (u) => z(i) + (z(i + 1) - z(i)) * (u - x(i)) / (x(i + 1) - x(i)); B(x(i), x(i + 1), ...y(W, W + 0.45), (u) => lo(u) - 0.55, lo, RIB); if (i > 0 && i % 2 === 0) B(x(i) - 0.08, x(i) + 0.08, ...y(W + 0.12, W + 0.32), 0, z(i) - 0.5, DARK); }
    B(-X, X, ...y(W, W + 0.45), -0.75, 0.05, RIB);
  }
  for (const x of [-7, 7]) { for (const y of [-3.6, 3.6]) round(face, ROUGH, x, y, -4.6, -1.4, 0.95); B(x - 1.2, x + 1.2, -W + 0.3, W - 0.3, -1.75, -1.4, ROUGH); }
  for (const [x, y] of POSTS.bridge) post(B, x, y, 0.1);
};
// a timber way over the lake from one bridge to the other, with a round steel platform in the middle
const walk = ({ face }) => { draw = face;
  const B = (...p) => solid(face, ...p), { half: Y, wide: W } = LAKE.walk, R = LAKE.ring;
  for (const s of [-1, 1]) { const y = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
    B(-W, W, ...y(R - 0.8, Y), -0.18, 0.1, WOOD, PLANK, WOOD);
    for (const x of [-W + 0.35, W - 0.6]) B(x, x + 0.25, ...y(R - 0.6, Y), -0.5, -0.18, WOOD);
    for (let q = R + 3; q < Y - 1; q += 7) for (const x of [-W, W - 0.3]) B(x, x + 0.3, s * q - 0.15, s * q + 0.15, -4.6, 1.15, WOOD);
    for (const x of [-W + 0.09, W - 0.21]) for (const z of [0.6, 1.02]) B(x, x + 0.12, ...y(R + 0.4, Y), z, z + 0.1, WOOD);
  }
  // the platform: steel deck, a ring of light in its floor, low walls to shoot over, open where the ways arrive
  lid(face, FLOOR, 0, 0, 0.12, R, true, 16); lid(face, DARK, 0, 0, -0.5, R, false, 16); round(face, RIB, 0, 0, -0.5, 0.12, R, R, 16);
  for (let i = 0; i < 16; i++) { const at = (r, k, z) => { const a = Math.PI * k / 8; return [r * Math.cos(a), r * Math.sin(a), z]; }, u = (k) => [[k, 0], [k + 1, 0], [k + 1, 0.4], [k, 0.4]];
    face(LAMP, [at(5.2, i, 0.15), at(5.6, i, 0.15), at(5.6, i + 1, 0.15), at(5.2, i + 1, 0.15)], u(i)); if (![3, 4, 11, 12].includes(i)) { const [a, b, c, d] = [at(R, i, 0), at(R, i + 1, 0), at(R - 0.3, i + 1, 0), at(R - 0.3, i, 0)], up = (p, z) => [p[0], p[1], z];
      face(STEEL, [a, b, up(b, 1.15), up(a, 1.15)], u(i)); face(STEEL, [c, d, up(d, 1.15), up(c, 1.15)], u(i)); face(STRIPE, [up(d, 1.15), up(a, 1.15), up(b, 1.15), up(c, 1.15)], u(i)); face(STEEL, [d, a, up(a, 1.15), up(d, 1.15)], u(i)); face(STEEL, [b, c, up(c, 1.15), up(b, 1.15)], u(i)); } }
  for (const [x, y] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) round(face, ROUGH, x, y, -4.8, -0.5, 0.8);
  // the beacon: a lit column everybody steers by
  round(face, ROUGH, 0, 0, 0.12, 1.1, 1.5, 1.2, 8); lid(face, FLOOR, 0, 0, 1.1, 1.2, true, 8); round(face, RIB, 0, 0, 1.1, 8.6, 0.42, 0.3, 8); for (const z of [2.4, 4.4, 6.4]) { round(face, LAMP, 0, 0, z, z + 0.7, 0.56, 0.56, 8, 0.7); lid(face, DARK, 0, 0, z + 0.7, 0.56, true, 8); lid(face, DARK, 0, 0, z, 0.56, false, 8); } round(face, RED, 0, 0, 8.6, 9.3, 0.5, 0.2, 8); lid(face, DARK, 0, 0, 8.6, 0.5, false, 8); lid(face, RED, 0, 0, 9.3, 0.2, true, 8);
  for (const [x, y] of POSTS.walk) post(B, x, y, 0.1, 3);
};
// a short bridge over the waterfall river, wide enough for one tank; it runs along y
const stream = ({ face }) => {
  const B = (...p) => solid(face, ...p), { half: Y, wide: W } = LAKE.stream; B(-W, W, -Y, Y, -0.45, 0.1, WOOD, PLANK, WOOD);
  for (const s of [-1, 1]) { const y = (a, b) => (s < 0 ? [-b, -a] : [a, b]), x = y; B(-W, W, ...y(Y, Y + 1.8), -1.2, (_, v) => 0.1 - 0.35 * (Math.abs(v) - Y) / 1.8, WOOD, PLANK); B(...x(W - 0.3, W), -Y, Y, 0.1, 0.4, WOOD); B(...x(W - 0.2, W - 0.05), -Y, Y, 0.95, 1.1, WOOD); for (let q = -Y + 0.5; q <= Y; q += 2.65) B(...x(W - 0.24, W), q - 0.12, q + 0.12, 0.4, 1.2, WOOD); B(...x(W - 1.4, W - 1), -Y, Y, -0.95, -0.45, WOOD); for (const q of [-5, 5]) B(...x(W - 1.5, W - 0.9), q - 0.3, q + 0.3, -3.4, -0.95, WOOD); }
};
// what stands in the room under the lake: pillars with rings of light, frames, pipes along the walls, and round windows in the roof with the lake behind them
const hall = ({ face }) => {
  const B = (...p) => solid(face, ...p), { x: X, y: Y, h: H } = LAKE.hall;
  for (const [x, y] of LAKE.pillars) { round(face, CONC, x, y, 0.9, H - 0.7, 1.25); round(face, ROUGH, x, y, -0.05, 0.9, 1.8, 1.6); lid(face, CONC, x, y, 0.9, 1.6); round(face, ROUGH, x, y, H - 0.7, H, 1.25, 2.1); lid(face, ROUGH, x, y, H, 2.1); for (const z of [2.3, 4.6]) { round(face, LAMP, x, y, z, z + 0.34, 1.33, 1.33, 12, 0.34); lid(face, DARK, x, y, z + 0.34, 1.33); lid(face, DARK, x, y, z, 1.33, false); } round(face, STRIPE, x, y, 0.92, 1.35, 1.29); lid(face, STRIPE, x, y, 1.35, 1.29); }
  for (const x of [-15, 0, 15]) B(x - 0.35, x + 0.35, -Y, Y, H - 0.5, H, RIB); for (const y of [-Y + 0.35, Y - 0.35]) B(-X, X, y - 0.35, y + 0.35, H - 0.5, H, RIB);
  for (const [x, y] of [[-7.5, 0], [7.5, 0]]) {   // the round windows
    lid(face, DARK, x, y, H, 4.8, true, 16);
    const R = 4.2, n = 16, at = (i, r, z) => { const a = 2 * Math.PI * i / n; return [x + r * Math.cos(a), y + r * Math.sin(a), z]; }; for (let i = 0; i < n; i++) { face(WATER, [[x, y, H - 0.12], at(i + 1, R, H - 0.12), at(i, R, H - 0.12)], [[0, 0], at(i + 1, R, 0), at(i, R, 0)].map(([p, q]) => [p / 5, q / 5])); face(RIB, [at(i, R, H - 0.42), at(i, R + 0.6, H - 0.42), at(i + 1, R + 0.6, H - 0.42), at(i + 1, R, H - 0.42)].reverse(), [[0, 0], [0.4, 0], [0.4, 1], [0, 1]]); face(RIB, [at(i, R + 0.6, H - 0.42), at(i + 1, R + 0.6, H - 0.42), at(i + 1, R + 0.6, H), at(i, R + 0.6, H)], [[0, 0], [1, 0], [1, 0.3], [0, 0.3]]); face(LAMP, [at(i + 1, R, H - 0.42), at(i, R, H - 0.42), at(i, R, H), at(i + 1, R, H)], [[0, 0], [1, 0], [1, 0.3], [0, 0.3]]); }
    for (const [dx, dy] of [[1, 0], [0, 1]]) B(x - (dx ? R : 0.13), x + (dx ? R : 0.13), y - (dy ? R : 0.13), y + (dy ? R : 0.13), H - 0.36, H - 0.13, RIB);
  }
  // pipes and pumps along the far walls: they keep the lake out
  const tube = (y, z, r, x0, x1) => { const n = 8, at = (i, x) => { const a = 2 * Math.PI * i / n; return [x, y + r * Math.cos(a), z + r * Math.sin(a)]; }; for (let i = 0; i < n; i++) face(PIPE, [at(i + 1, x0), at(i, x0), at(i, x1), at(i + 1, x1)].reverse(), [[x0 / 2.5, (i + 1) / 4], [x0 / 2.5, i / 4], [x1 / 2.5, i / 4], [x1 / 2.5, (i + 1) / 4]].reverse()); for (const [x, s] of [[x0, -1], [x1, 1]]) for (let i = 1; i + 1 < n; i++) { const c = [at(0, x), at(i, x), at(i + 1, x)]; face(DARK, s > 0 ? c : c.reverse(), [[0, 0], [1, 0], [1, 1]]); } };
  tube(-Y + 0.6, 3.4, 0.32, -X + 1, X - 1); tube(-Y + 0.5, 4.2, 0.2, -X + 1, X - 1); for (let x = -X + 3; x <= X - 2; x += 6) B(x - 0.12, x + 0.12, -Y, -Y + 1, 3, 4.6, DARK);
  for (const x of [-8, 8]) { B(x - 1.7, x + 1.7, -Y + 0.2, -Y + 1.7, 0, 0.35, ROUGH); B(x - 1.3, x + 1.3, -Y + 0.4, -Y + 1.5, 0.35, 1.7, PANEL, DARK); round(face, PIPE, x, -Y + 0.6, 1.7, 3.2, 0.22, 0.22, 8); }
};
// two buildings to fight through: a lived-in house and a barn a tank can hide in. Walls 0.3 m thick, a roof with two slopes, doors front and back
const roofed = (face, B, X, Y, wall, top, tex, gable) => { for (const s of [-1, 1]) { const e = 0.7, k = (top - wall) / Y, z = (y) => top - Math.abs(y) * k; const y = s < 0 ? [-Y - e, 0] : [0, Y + e]; B(-X - e, X + e, ...y, (_, v) => z(v), (_, v) => z(v) + 0.22, 'l03_wood01.tga', tex, 'l01-woodplanks.tga'); const g = s < 0 ? [-X, -X + 0.3] : [X - 0.3, X]; for (const q of [[-Y, 0], [0, Y]]) B(...g, ...q, wall, (_, v) => z(v), gable); } };
const house = ({ face }) => {
  const B = (...p) => solid(face, ...p), X = 5, Y = 4, H = 3.1, BR = 'l05_stone02.tga', IN = 'cht_conc.tga', both = (f) => { for (const s of [-1, 1]) f((a, b) => (s < 0 ? [-b, -a] : [a, b]), s); };
  B(-X - 0.2, X + 0.2, -Y - 0.2, Y + 0.2, -0.6, 0.12, BR, PLANK);
  both((y) => { const door = [-1.1, 0.5]; B(-X, -3.6, ...y(Y - 0.3, Y), 0.12, H, BR); B(-3.6, -2.2, ...y(Y - 0.3, Y), 0.12, 1.1, BR); B(-3.6, -2.2, ...y(Y - 0.3, Y), 2.2, H, BR); B(-2.2, door[0], ...y(Y - 0.3, Y), 0.12, H, BR); B(...door, ...y(Y - 0.3, Y), 2.4, H, BR); B(door[1], 2, ...y(Y - 0.3, Y), 0.12, H, BR); B(2, 3.6, ...y(Y - 0.3, Y), 0.12, 1.1, BR); B(2, 3.6, ...y(Y - 0.3, Y), 2.2, H, BR); B(3.6, X, ...y(Y - 0.3, Y), 0.12, H, BR);
    for (const [a, b] of [[-3.6, -2.2], [2, 3.6]]) { B(a - 0.1, b + 0.1, ...y(Y - 0.02, Y + 0.1), 1, 1.12, WOOD); B((a + b) / 2 - 0.04, (a + b) / 2 + 0.04, ...y(Y - 0.2, Y - 0.1), 1.1, 2.2, WOOD); B(a, b, ...y(Y - 0.2, Y - 0.1), 1.62, 1.7, WOOD); } B(door[0] - 0.14, door[0], ...y(Y - 0.35, Y + 0.08), 0.12, 2.5, WOOD); B(door[1], door[1] + 0.14, ...y(Y - 0.35, Y + 0.08), 0.12, 2.5, WOOD); B(door[0] - 0.14, door[1] + 0.14, ...y(Y - 0.35, Y + 0.08), 2.4, 2.55, WOOD); });
  both((x) => B(...x(X - 0.3, X), -Y + 0.3, Y - 0.3, 0.12, H, BR)); roofed(face, B, X, Y, H, 5.4, 'l01-shingle.tga', WOOD); for (const x of [-3, 0, 3]) B(x - 0.1, x + 0.1, -Y, Y, H - 0.2, H, WOOD);
  // the hearth with its chimney, a table and benches, a bed, shelves
  B(3.5, 4.7, -0.9, 0.9, 0.12, 1.5, 'cht_grystn.tga'); B(3.45, 3.5, -0.5, 0.5, 0.2, 1.1, LAMP); B(3.8, 4.7, -0.55, 0.55, 1.5, 6.4, 'cht_grystn.tga'); B(-1.4, 1, -0.5, 0.5, 0.78, 0.88, PLANK); for (const x of [-1.2, 0.7]) B(x, x + 0.12, -0.4, 0.4, 0.12, 0.78, WOOD); B(-4.6, -2.6, -3.6, -2.4, 0.12, 0.6, WOOD, 'l01-bail5.tga'); B(-4.65, -4.35, 0.4, 3, 0.12, 2, WOOD); B(-0.2, 0.2, -0.2, 0.2, 2.5, 2.7, LAMP);
};
const barn = ({ face }) => {
  const B = (...p) => solid(face, ...p), X = 6.5, Y = 5.5, H = 4.6, W = 'l01-woodplanks.tga', both = (f) => { for (const s of [-1, 1]) f((a, b) => (s < 0 ? [-b, -a] : [a, b]), s); };
  both((x) => { B(...x(X - 0.25, X), -Y, -2.7, 0, H, W); B(...x(X - 0.25, X), 2.7, Y, 0, H, W); B(...x(X - 0.25, X), -2.7, 2.7, 4.2, H, W); for (const [a, b] of [[-5.3, -2.75], [2.75, 5.3]]) { B(...x(X, X + 0.12), a, b, 0.15, 4.1, RED); B(...x(X + 0.12, X + 0.18), a, b, 0.3, 0.5, WOOD); B(...x(X + 0.12, X + 0.18), a, b, 3.7, 3.9, WOOD); } });
  both((y) => { B(-X + 0.25, X - 0.25, ...y(Y - 0.25, Y), 0, H, W); for (const x of [-4.4, 0, 4.4]) { B(x - 0.15, x + 0.15, ...y(2.9, 3.2), 0, H, WOOD); B(x - 0.12, x + 0.12, ...y(3.2, Y - 0.25), 2.7, 2.9, WOOD); } B(-X + 0.25, X - 0.25, ...y(3, Y - 0.25), 2.9, 3.05, WOOD, W); for (const x of [-3.4, 1.2]) B(x, x + 1.9, ...y(4, 5.1), 3.05, 3.9, 'l01-bail5.tga'); });
  B(-X, X, -Y, Y, -0.35, 0.05, W, 'l01-woodplanks.tga');
  roofed(face, B, X, Y, H, 8, 'l01-shingle.tga', W); for (const x of [-4.4, 0, 4.4]) B(x - 0.13, x + 0.13, -Y, Y, H - 0.25, H, WOOD); B(-0.25, 0.25, -0.25, 0.25, H - 0.6, H - 0.25, LAMP); B(-4.6, -2.6, 3.9, 5.1, 0, 1, 'l01-bail5.tga'); B(1.5, 3.5, -5.1, -3.9, 0, 1, 'l01-bail5.tga'); B(1.8, 3.2, -5, -4, 1, 1.9, 'l01-bail5.tga');
};
export const LAKE_PIECES = { 'lake-house': { title: 'Stone house by a lake, two doors, a hearth inside', make: house }, 'lake-barn': { title: 'Red barn, open at both ends, with hay lofts', make: barn }, 'lake-bridge': { title: 'Road bridge with steel arches, 32 m', make: bridge }, 'lake-walk': { title: 'Timber way over a lake with a lit platform in the middle', make: walk }, 'stream-bridge': { title: 'Timber bridge for one tank, 18 m', make: stream }, 'lake-hall': { title: 'Pillars, lights and round windows for a room under a lake', make: hall } };

// these hang over water: the ground below them must never be cut away as it is under the floor of a house (27 Dec: that left strips of nothing in the river bed)
export const SPANS = ['lake-bridge', 'lake-walk', 'stream-bridge'];
