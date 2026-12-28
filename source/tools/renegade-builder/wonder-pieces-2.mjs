// wonder-pieces-2.mjs (27 Dec 2026, the owner: "keep building and learning"): three more centrepieces on the plan of wonder-pieces.mjs: a tank road
// through the middle along x, a room on the south side with a door to each team and one to the road, a ramp each side to the deck.
//   castle    a stone gatehouse with four round towers and a great hall on top     green valleys, old towns, snow
//   reactor   a Tiberium reactor: a glowing core in hoops above the tank road       night, tiberium waste, industry
//   station   a railway station: tanks drive down the track under a glass vault     cities, industry
import { solid } from './underground.mjs';
import { both, ring, band, drum, lid, rod, picture, plinth } from './wonder-pieces.mjs';
const T = (n) => n + '.tga', LAMP = T('pwr_emisv_light01'), RED = T('pwr_red'), GOO = T('ref_win4'), GLASS = T('l05_stnglss');
export const WONDER2 = {
  castle: { half: 15, ends: [-17, 17], road: 5, clear: 6.4, deck: 7.4, foot: 38, ramp: [8, 15], door: [-13, -10], inner: [-1.5, 1.5], doorH: 3, room: [-16, -6], roof: 4.4, tower: [15, 19.4, 3.1], hall: [7, -9, 6, 12.6] },
  reactor: { half: 13, ends: [-17, 17], road: 5, clear: 6.4, deck: 7.4, foot: 36, ramp: [8, 15], door: [-13, -10], inner: [-1.5, 1.5], doorH: 3, room: [-16, -6], roof: 4.4, core: 2.8 },
  station: { half: 17, ends: [-17, 17], road: 5, clear: 8.5, deck: 5, foot: 30, ramp: [-16, -10], door: [-9, -6.4], inner: [-1.5, 1.5], doorH: 3, room: [-16.6, -6], roof: 4.6, wall: 9 },
};
// a tooth of battlement every two metres, on the low wall that is there already
const teeth = (B, tex, x0, x1, y0, y1, z) => { const alongX = x1 - x0 > y1 - y0, a = alongX ? x0 : y0, b = alongX ? x1 : y1; for (let k = a + 0.3; k + 1.1 <= b; k += 2.2) (alongX ? B(k, k + 1.1, y0, y1, z, z + 0.9, tex) : B(x0, x1, k, k + 1.1, z, z + 0.9, tex)); };
const coneRoof = (face, tex, x, y, z, r, h, n = 12) => { const P = ring(x, y, z, r, n); for (let i = 0; i < n; i++) face(tex, [P[i], P[i + 1], [x, y, z + h]], [[i, 0], [i + 1, 0], [i + 0.5, h / 3]]); lid(face, tex, x, y, z, r, n, false); };

function castle({ face }) {
  const P = WONDER2.castle, STONE = T('l05_stone05'), ROUGH = T('l05_stone03'), COB = T('l05_cbble01'), WOOD = T('l05_wood01'), OAK = T('cht_oak'), SHINGLE = T('l05_shng01'), GRATE = T('ref_grate'), { half: w, ends: [s, n], deck: D, clear, ramp: [p0, p1], tower: [tx, ty, R], hall: [hx, h0, h1, top] } = P;
  const B = plinth(face, P, { wall: STONE, floor: COB, in: ROUGH, tile: COB, road: COB, ceil: WOOD, step: COB, trim: ROUGH, rail: STONE });
  // battlements round the deck
  for (const [x0, x1] of both(w - 0.4, w)) { teeth(B, STONE, x0, x1, s, p0, D + 1.1); } for (const y of [s, n - 0.4]) teeth(B, STONE, -w + 0.4, w - 0.4, y, y + 0.4, D + 1.1);
  // four round towers on the corners
  for (const x of [-tx, tx]) for (const y of [-ty, ty]) { drum(face, ROUGH, x, y, 0, 1.6, R + 0.5, R, 12); drum(face, STONE, x, y, 1.6, 13, R, R, 12); drum(face, ROUGH, x, y, 13, 14, R, R + 0.6, 12); drum(face, STONE, x, y, 14, 15.6, R + 0.6, R + 0.6, 12); coneRoof(face, SHINGLE, x, y, 15.6, R + 1.1, 6.4); for (const a of [0.8, 2.4, 3.9, 5.5]) { const c = Math.cos(a), q = Math.sin(a), k = R + 0.03, t = 0.32, at = (u, z) => [x + k * c - u * q, y + k * q + u * c, z]; face(LAMP, [at(-t, 9), at(t, 9), at(t, 10.7), at(-t, 10.7)], [[0, 0], [0.5, 0], [0.5, 1], [0, 1]]); } }
  // the gate: a raised portcullis, buttresses, a timber hoarding over it
  for (const g of [-1, 1]) { const lo = g > 0 ? w : -w - 0.7, hi = lo + 0.7, side = g > 0 ? 'x+' : 'x-', at = g * (w + 0.74); for (const y of [-5.9, 5]) { B(lo, hi, y, y + 0.9, 0, clear, ROUGH); } B(lo, hi, -5.9, 5.9, clear, D + 0.9, OAK, WOOD); for (let y = -4; y <= 4; y += 1.6) B(g > 0 ? w + 0.25 : -w - 0.4, g > 0 ? w + 0.4 : -w - 0.25, y - 0.08, y + 0.08, clear - 0.18, clear, T('l01-metal-dark')); picture(face, GRATE, side, at, -4.6, 4.6, clear + 0.1, D + 0.8); }
  // timber beams under the roof of the road, a lamp between them
  for (const x of [-11, -7.5, -2, 2, 7.5, 11]) B(x - 0.2, x + 0.2, -5, 5, clear - 0.18, clear, WOOD);
  // the great hall on top: a door to each side, stained glass, a steep roof
  for (const y of [h0, h1 - 0.5]) B(-hx, hx, y, y + 0.5, D, top, STONE); for (const [x0, x1] of both(hx - 0.5, hx)) { B(x0, x1, h0 + 0.5, -3.4, D, top, STONE); B(x0, x1, 0.4, h1 - 0.5, D, top, STONE); B(x0, x1, -3.4, 0.4, D + 3.2, top, STONE); }
  for (const x of [-4.4, 0, 4.4]) { picture(face, GLASS, 'y-', h0 - 0.04, x - 1.1, x + 1.1, D + 1, top - 0.6); picture(face, GLASS, 'y+', h1 + 0.04, x - 1.1, x + 1.1, D + 1, top - 0.6); picture(face, GLASS, 'y+', h0 + 0.54, x - 1.1, x + 1.1, D + 1, top - 0.6); picture(face, GLASS, 'y-', h1 - 0.54, x - 1.1, x + 1.1, D + 1, top - 0.6); }
  const m = (h0 + h1) / 2, e = 0.7, z1 = top + 6; B(-hx, hx, h0, h1, top, top + 0.2, WOOD, WOOD, T('l05_cathceil'));
  for (const [y, k] of [[h0 - e, -1], [h1 + e, 1]]) { const lo = top - 0.3, c = [[-hx - e, y, lo], [hx + e, y, lo], [hx + e, m, z1], [-hx - e, m, z1]], uv = [[0, 0], [5, 0], [5, 3], [0, 3]]; face(SHINGLE, k < 0 ? c : [...c].reverse(), k < 0 ? uv : [...uv].reverse()); const d = c.map(([a, b, z]) => [a, b, z - 0.12]); face(WOOD, k < 0 ? [...d].reverse() : d, uv); }
  // boards along every edge of the roof, seen from both sides
  const board = (p, q) => { const c = [[p[0], p[1], p[2] - 0.34], [q[0], q[1], q[2] - 0.34], [q[0], q[1], q[2] + 0.03], [p[0], p[1], p[2] + 0.03]], uv = [[0, 0], [4, 0], [4, 0.3], [0, 0.3]]; face(OAK, c, uv); face(OAK, c.toReversed(), uv); };
  for (const x of [-hx - e, hx + e]) { board([x, h0 - e, top - 0.3], [x, m, z1]); board([x, m, z1], [x, h1 + e, top - 0.3]); } for (const y of [h0 - e, h1 + e]) board([-hx - e, y, top - 0.3], [hx + e, y, top - 0.3]);
  for (const g of [-1, 1]) { const c = [[g * hx, h0, top + 0.2], [g * hx, h1, top + 0.2], [g * hx, m, z1 - 0.1]]; face(STONE, g > 0 ? c : [...c].reverse(), [[0, 0], [5, 0], [2.5, 2]]); }
  // inside: a long table, a dais, a fire bowl holder at each door, banners of cloth on the end walls of the undercroft
  B(-3.6, 3.6, -2.2, -0.9, D + 0.8, D + 0.95, OAK, WOOD); for (const x of [-3.2, 3.2]) B(x - 0.15, x + 0.15, -1.9, -1.2, D, D + 0.8, OAK); B(-2.4, 2.4, h1 - 2, h1 - 0.5, D, D + 0.4, ROUGH, WOOD);
  for (const x of [-w - 2.2, w + 2.2]) for (const y of [-7.6, 6.6]) { drum(face, ROUGH, x, y, 0, 1.3, 0.35, 0.28, 8); drum(face, T('l01-metal-dark'), x, y, 1.3, 1.7, 0.3, 0.6, 8); lid(face, T('cc_lavarck'), x, y, 1.7, 0.6, 8); }
  // the undercroft: barrels of stone columns and a rack along the back
  for (const x of [-9.5, -5.5, 5.5, 9.5]) { drum(face, ROUGH, x, -10.8, 0.1, 4.4, 0.55, 0.45, 8); } for (const [x0, x1] of both(3, 11)) { B(x0, x1, -16, -15.2, 1, 1.12, WOOD); B(x0, x1, -16, -15.2, 2.2, 2.32, WOOD); for (const x of [x0, x1 - 0.15]) B(x, x + 0.15, -16, -15.2, 0.1, 2.8, OAK); }
}

function reactor({ face }) {
  const P = WONDER2.reactor, HULL = T('lv8_lab4'), PLATE = T('cht_cplateflr'), RIB = T('pwr_mtl_beam01'), ALIEN = T('l10_alienmtl'), WARN = T('lv8_wrng'), LAB = T('lv8_xlab'), PIPE = T('ref_pipe'), DARK = T('l01-metal-dark'), { half: w, ends: [s, n], deck: D, clear, core: R } = P;
  const B = plinth(face, P, { wall: HULL, floor: PLATE, in: LAB, tile: T('lv8_flr3'), road: DARK, ceil: T('ref_grate'), step: PLATE, trim: WARN, rail: T('cht_steel_5') });
  const goo = (corners) => face(GOO, corners, [[0.36, 0.6], [0.64, 0.6], [0.6, 0.8], [0.4, 0.8]]);
  // glowing tube: rings of small bright tiles
  const tube = (x, y, z0, z1, r, n1, rows) => { for (let k = 0; k < rows; k++) { const A = ring(x, y, z0 + (z1 - z0) * k / rows, r, n1), C = ring(x, y, z0 + (z1 - z0) * (k + 1) / rows, r, n1); for (let i = 0; i < n1; i++) goo([A[i], A[i + 1], C[i + 1], C[i]]); } };
  for (const g of [-1, 1]) { const lo = g > 0 ? w : -w - 0.4, hi = lo + 0.4; B(lo, hi, -5, 5, clear, D - 0.1, WARN); for (const y of [-5.6, 5]) B(lo, hi, y, y + 0.6, 0, D - 0.1, RIB); }
  // the core over the road: foot, tube, bands, cap
  drum(face, ALIEN, 0, 0, D, D + 2, 4.4, 3.4, 16); lid(face, WARN, 0, 0, D + 2, 3.4, 16); tube(0, 0, D + 2, D + 12, R, 16, 4); for (const z of [4.3, 6.8, 9.3]) { drum(face, RIB, 0, 0, D + z, D + z + 0.45, R + 0.3, R + 0.3, 16); lid(face, RIB, 0, 0, D + z + 0.45, R + 0.3, 16); lid(face, RIB, 0, 0, D + z, R + 0.3, 16, false); }
  lid(face, RIB, 0, 0, D + 12, 3.4, 16, false); drum(face, ALIEN, 0, 0, D + 12, D + 13.4, 3.4, 3.4, 16); drum(face, ALIEN, 0, 0, D + 13.4, D + 15.4, 3.4, 1, 16); drum(face, RED, 0, 0, D + 15.4, D + 16.4, 1, 0.5, 10); lid(face, RED, 0, 0, D + 16.4, 0.5, 10);
  // two hoops that hold the field, upright, crossing over the core
  const zc = D + 8, q = 7.4, seg = 24; for (const flip of [0, 1]) for (let i = 0; i < seg; i++) { const at = (k) => { const a = 2 * Math.PI * k / seg, u = q * Math.cos(a), z = zc + q * Math.sin(a); return flip ? [u * 0.7071, u * 0.7071, z] : [u * 0.7071, -u * 0.7071, z]; }; if (zc + q * Math.sin(2 * Math.PI * (i + 0.5) / seg) < D + 0.3) continue; rod(face, i % 4 ? RIB : WARN, at(i), at(i + 1), 0.28); }
  // four coolant tanks on the south and north of the deck, piped to the foot of the core
  for (const x of [-8, 8]) { for (const [y, h] of [[-12.4, 5]]) { drum(face, T('cht_steel_1'), x, y, D, D + h, 2, 2, 14); drum(face, WARN, x, y, D + 1, D + 1.4, 2.08, 2.08, 14); drum(face, T('cht_steel_1'), x, y, D + h, D + h + 0.9, 2, 0.6, 14); lid(face, PIPE, x, y, D + h + 0.9, 0.6, 14); tube(x, y, D + 2.2, D + 3.6, 2.04, 14, 1); rod(face, PIPE, [x - Math.sign(x) * 1.4, y + 1.2, D + 0.9], [Math.sign(x) * 2.6, -2.6, D + 0.9], 0.38); } }
  // green light runs through pipes along the road below, behind grids
  for (const y of [-4.98, 4.98]) for (const [x0, x1] of both(3, 11.6)) { for (let x = x0; x < x1 - 1; x += 2.15) { const c = [[x, y, 4.2], [x + 2, y, 4.2], [x + 2, y, 5.2], [x, y, 5.2]]; goo(y > 0 ? c : [c[1], c[0], c[3], c[2]]); } B(x0 - 0.1, x1 + 0.1, y > 0 ? 4.86 : -5, y > 0 ? 5 : -4.86, 4, 4.2, RIB); B(x0 - 0.1, x1 + 0.1, y > 0 ? 4.86 : -5, y > 0 ? 5 : -4.86, 5.2, 5.4, RIB); }
  // the control room: two sample tubes, dials
  for (const x of [-9, 9]) { drum(face, RIB, x, -8.4, 0.1, 0.7, 0.9, 0.8, 10); lid(face, RIB, x, -8.4, 0.7, 0.8, 10); tube(x, -8.4, 0.7, 3.2, 0.6, 10, 2); lid(face, RIB, x, -8.4, 3.2, 0.9, 10, false); drum(face, RIB, x, -8.4, 3.2, 4.4, 0.9, 0.9, 10); }
  for (const [x0, x1] of both(0.8, 6)) { B(x0, x1, -16, -15.1, 0.1, 1, T('cht_steel_5'), PLATE); picture(face, T('pwr_con-panel01'), 'y+', -15.96, x0, x1, 1.3, 3.2); }
}

function station({ face }) {
  const P = WONDER2.station, BRICK = T('l01-brick'), CONC = T('cht_conc'), TILE = T('cht_tile01'), PAVE = T('lv8_stone-flr2'), RIB = T('pwr_mtl_beam01'), PANE = T('ref_glass'), DARK = T('l01-metal-dark'), OAK = T('cht_oak'), WARN = T('lv8_wrng'), ROOF = T('l01-shingle'), { half: w, ends: [s, n], road: t, clear, deck: D, foot, ramp: [p0, p1], door: [a, b], inner: [c, d], doorH: h, room: [r0, r1], roof, wall: H } = P;
  const B = (...p) => solid(face, ...p);
  // brick side walls with lit windows, open ends for the road, the gallery and the door
  for (const [y, side, back] of [[s, 'y-', 'y+'], [n - 0.4, 'y+', 'y-']]) { B(-w, w, y, y + 0.4, 0, H, BRICK, CONC); for (let x = -14; x <= 14; x += 5.6) { picture(face, LAMP, side, side === 'y-' ? y - 0.03 : y + 0.43, x - 1, x + 1, 5.8, 8.2); picture(face, LAMP, back, back === 'y+' ? y + 0.43 : y - 0.03, x - 1, x + 1, 5.8, 8.2); } }
  for (const [x0, x1] of both(w - 0.4, w)) { B(x0, x1, t + 0.6, n - 0.4, 0, H, BRICK, CONC); B(x0, x1, p1, -t - 0.6, D, H, BRICK, CONC); B(x0, x1, s + 0.4, p0, D, H, BRICK, CONC); B(x0, x1, s + 0.4, a, 0, roof, BRICK); B(x0, x1, b, -t - 0.6, 0, roof, BRICK); B(x0, x1, a, b, h, roof, BRICK); for (const y of [-t - 0.6, t]) B(x0 - 0.15, x1 + 0.15, y, y + 0.6, 0, H, CONC); }
  // the glass vault, seen from both sides, on iron arches; glass fans close its ends over the road
  const m = 14, arc = (i, r = 17) => [r * Math.cos(Math.PI * i / m), H + 8 * (r / 17) * Math.sin(Math.PI * i / m)], uv = [[0, 0], [6, 0], [6, 1], [0, 1]];
  for (let i = 0; i < m; i++) { const [y0, z0] = arc(i), [y1, z1] = arc(i + 1), o = [[-w, y1, z1], [w, y1, z1], [w, y0, z0], [-w, y0, z0]], tex = i < 2 || i > m - 3 ? ROOF : PANE; face(tex, o, uv); face(tex === ROOF ? OAK : PANE, o.toReversed().map(([x, y, z]) => [x, y * 0.99, z - 0.06]), uv);
    for (const x of [-w + 0.2, -8.5, 0, 8.5, w - 0.2]) rod(face, RIB, [x, y0 * 0.98, z0 - 0.15], [x, y1 * 0.98, z1 - 0.15], 0.22);
    for (const x of [-w + 0.02, w - 0.02]) { const f = [[x, 0, H], [x, y0, z0], [x, y1, z1]], q = f.map(([, y, z]) => [y / 3, z / 3]); face(PANE, f, q); face(PANE, [f[0], f[2], f[1]], [q[0], q[2], q[1]]); } }
  for (const x of [-w + 0.2, w - 0.2]) B(x - 0.25, x + 0.25, -w + 0.4, w - 0.4, H - 0.5, H, RIB);
  // the track in the road, sleepers level with it; the south side as in the foundry: ticket hall below, gallery above
  B(-w - 1, w + 1, -t, t, 0, 0.1, PAVE); for (const y of [-0.85, 0.72]) B(-w - 1, w + 1, y, y + 0.13, 0.1, 0.15, RIB);
  B(-w, w, s + 0.4, r1 + 0.4, 0, 0.1, TILE); B(c, d, r1 + 0.4, -t, 0, 0.1, TILE); B(-w, w, s + 0.4, -t, roof, D, CONC, PAVE, OAK); B(-w + 0.4, c, r1 + 0.4, -t, 0, roof, BRICK, BRICK); B(d, w - 0.4, r1 + 0.4, -t, 0, roof, BRICK, BRICK); B(c, d, r1 + 0.4, -t, h, roof, BRICK); B(-w + 0.4, w - 0.4, -t - 0.25, -t, D, D + 1.1, OAK);
  const up = (x) => Math.max(0, D * (foot - Math.abs(x)) / (foot - w)); for (const [x0, x1] of both(w, foot)) { B(x0, x1, p0, p1, 0, up, BRICK, PAVE); for (const y of [p0 - 0.4, p1]) B(x0, x1, y, y + 0.4, 0, (x) => up(x) + 0.5, CONC); }
  // ticket hall: a counter with lit windows, lamps
  for (const [x0, x1] of both(3, 10)) { B(x0, x1, s + 1.6, s + 2.2, 0.1, 1.1, OAK, CONC); B(x0, x1, s + 0.5, s + 0.7, 0.1, roof, OAK); picture(face, LAMP, 'y+', s + 0.74, x0 + 1, x1 - 1, 1.4, 2.8); B(x0 + 2, x1 - 2, -11, -10.6, roof - 0.14, roof, LAMP); }
  // the north platform with a train standing at it: an engine in the middle, a lit carriage at each end
  B(-w + 0.4, w - 0.4, t + 0.6, n - 0.4, 0, 0.1, CONC, PAVE); const y0 = 9.4, y1 = 12.2; for (const y of [10, 11.5]) B(-w + 0.4, w - 0.4, y - 0.07, y + 0.07, 0.1, 0.22, RIB);
  const wheel = (x, y, out) => { const W = Array.from({ length: 13 }, (_, i) => [x + 0.48 * Math.cos(i * Math.PI / 6), y, 0.7 + 0.48 * Math.sin(i * Math.PI / 6)]); for (let i = 0; i < 12; i++) face(DARK, out < 0 ? [[x, y, 0.7], W[i], W[i + 1]] : [[x, y, 0.7], W[i + 1], W[i]], [[0, 0], [1, 0], [1, 1]]); };
  for (const [x0, x1] of both(5, 15.6)) { B(x0, x1, y0 + 0.2, y1 - 0.2, 0.75, 1.1, DARK); B(x0, x1, y0, y1, 1.1, 2, T('ref_red')); B(x0, x1, y0, y1, 2, 3, LAMP); B(x0, x1, y0, y1, 3, 3.5, T('ref_red'), DARK); B(x0 + 0.4, x1 - 0.4, y0 + 0.5, y1 - 0.5, 3.5, 3.8, DARK); for (const x of [x0 + 1.2, x0 + 2.5, x1 - 2.5, x1 - 1.2]) { wheel(x, y0 + 0.16, -1); wheel(x, y1 - 0.16, 1); } }
  B(-4.6, 4.6, y0 + 0.2, y1 - 0.2, 0.75, 1.2, DARK); B(-4.2, 4.2, y0 + 0.4, y1 - 0.4, 1.2, 3, T('cht_steel_1')); B(-1.5, 1.5, y0, y1, 1.2, 4, WARN, DARK); picture(face, T('lv8_bglas'), 'y-', y0 - 0.03, -1.1, 1.1, 2.6, 3.7); for (const x of [-3.5, -2.2, 2.2, 3.5]) { wheel(x, y0 + 0.16, -1); wheel(x, y1 - 0.16, 1); } drum(face, DARK, 0, 10.8, 4, 4.7, 0.3, 0.36, 8); lid(face, DARK, 0, 10.8, 4.7, 0.36, 8);
  // four brick corner towers with pointed roofs
  for (const x of [-w - 1, w + 1]) for (const y of [-18.4, 18.4]) { B(x - 1.4, x + 1.4, y - 1.4, y + 1.4, 0, 13, BRICK); B(x - 1.6, x + 1.6, y - 1.6, y + 1.6, 13, 13.5, CONC); const k = 1.6, C = [[-k, -k], [k, -k], [k, k], [-k, k]]; for (let i = 0; i < 4; i++) { const A = C[i], E = C[(i + 1) % 4]; face(ROOF, [[x + A[0], y + A[1], 13.5], [x + E[0], y + E[1], 13.5], [x, y, 17.5]], [[0, 0], [1, 0], [0.5, 1.4]]); } }
}
export const WONDER2_PIECES = {
  castle: { title: 'Stone castle gatehouse: tanks drive through the gate, an undercroft inside, a great hall with stained glass on top', make: castle },
  reactor: { title: 'Tiberium reactor: tanks drive under a glowing core held by two hoops, a control room inside, ramps to the deck', make: reactor },
  station: { title: 'Railway station: tanks drive down the track under a glass vault, a ticket hall, a gallery, a train at the platform', make: station },
};
