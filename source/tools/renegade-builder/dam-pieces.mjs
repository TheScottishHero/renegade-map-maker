// dam-pieces.mjs (26 Dec 2026, the owner: "see what you can come up with"): a concrete dam across the middle. A road along its top, one tunnel
// through it for tanks, and a machine room inside with a door to the tunnel and one to each side, so nobody is trapped in it.
// It runs along y; the teams come from -x and +x. Both sides are the same. Place it with z 0 on the ground and anchor [0,0,0].
import { solid } from './underground.mjs';

// tunnel, room, road: from-to along y. doors: along y in both long walls, and along x into the tunnel
export const DAM = { top: 10.1, half: 7, ends: [-32, 32], tunnel: [-17, -7], clear: 6.5, room: [-6, 6], road: [17.5, 27.5], doorY: [-4, -1], doorX: [-1.5, 1.5], door: 3, roof: 6 };
const WALL = 'atr_wall.tga', ROAD = 'cht_cplateflr.tga', BEAM = 'pwr_mtl_beam01.tga', RAIL = 'l01-metal-dark.tga', PIPE = 'ref_pipe.tga';

function make({ face }) {
  const { top, half: w, ends: [s, n], tunnel: [t0, t1], clear, room: [r0, r1], road: [q0, q1], doorY: [a, b], doorX: [c, d], door, roof } = DAM;
  const block = (...p) => solid(face, ...p), both = (x0, x1) => [[-x1, -x0], [x0, x1]];
  block(-w, w, s, t0, 0, top, WALL, ROAD);
  block(-w, w, t0, t1, clear, top, WALL, ROAD);                                     // over the tunnel
  block(-w, w, t1, r1 + 1, roof, top, WALL, ROAD);                                  // over the machine room
  block(-w, w, r1 + 1, n, 0, top, WALL, ROAD);
  block(-w, c, t1, r0, 0, roof, WALL); block(d, w, t1, r0, 0, roof, WALL); block(c, d, t1, r0, door, roof, WALL);   // room to tunnel
  block(-w, w, r1, r1 + 1, 0, roof, WALL);
  for (const [x0, x1] of both(w - 1, w)) { block(x0, x1, r0, a, 0, roof, WALL); block(x0, x1, b, r1, 0, roof, WALL); block(x0, x1, a, b, door, roof, WALL); }
  // concrete under foot in the room and the tunnel: a 10 cm step, high enough that the ground below is not cut away
  block(-w, w, t1, r1, 0, 0.1, WALL, 'atr_floor.tga'); block(-w - 1, w + 1, t0, t1, 0, 0.1, WALL, ROAD);
  for (const z of [3.4, 3.9, 4.4]) block(-w + 1, w - 1, r1 - 0.4, r1, z, z + 0.3, PIPE);
  for (const x of [-4.4, 4.1]) block(x, x + 0.3, r1 - 0.45, r1, 0.1, 3.4, PIPE);
  // on top: a low wall both sides, open where the roads come up
  for (const [x0, x1] of both(w - 0.5, w)) { block(x0, x1, s, q0, top, top + 1.1, RAIL); block(x0, x1, q1, n, top, top + 1.1, RAIL); }
  for (const [x0, x1] of both(w, w + 0.4)) {
    block(x0, x1, t0, t1, clear, clear + 0.8, BEAM);                                // steel over both tunnel mouths
    block(x0, x1, a - 0.4, b + 0.4, door, door + 0.4, BEAM);
    for (const z of [4.4, 5]) block(x0, x1, t1 + 0.4, 6.5, z, z + 0.35, PIPE);
  }
  // buttresses: solid to the ground, sloping away from the wall
  for (const [y0, y1] of [[-26.5, -25], [-22.5, -21], [-19, -17.5], [0.5, 2], [5, 6.5]]) for (const [x0, x1] of both(w, w + 4)) block(x0, x1, y0, y1, 0, (x) => 9.2 - (Math.abs(x) - w) * 2.05, WALL);
  // the control house at the far end of the top, its door towards the road
  const h = top + 3.4, y0 = -26, y1 = -20;
  block(-4, 4, y0, y0 + 0.4, top, h, WALL); block(-4, -1.3, y1 - 0.4, y1, top, h, WALL); block(1.3, 4, y1 - 0.4, y1, top, h, WALL); block(-1.3, 1.3, y1 - 0.4, y1, top + 2.6, h, WALL);
  for (const [x0, x1] of both(3.6, 4)) { block(x0, x1, y0 + 0.4, y1 - 0.4, top, top + 1.1, WALL); block(x0, x1, y0 + 0.4, y1 - 0.4, top + 2.3, h, WALL); for (const y of [y0 + 0.4, y1 - 0.9]) block(x0, x1, y, y + 0.5, top + 1.1, top + 2.3, WALL); }   // a long window to shoot from
  block(-4.4, 4.4, y0 - 0.4, y1 + 0.4, h, h + 0.4, WALL, ROAD);
}
// 28 Dec 2026 (the owner: "a dam only be at the end of water, to stop things there"): the wall above held back nothing. This one stands across the end of a
// lake. It runs along x, from the hill of one team to the hill of the other: the lake is behind it (+y) between rock shoulders, the dry side is in front (-y)
// with the tank road at its foot, a road runs along its top, water comes down the spillway in the middle, and infantry walk through the machine gallery inside.
export const LAKE_DAM = { top: 10.1, x: 30, y: [10, 20], room: { x: 12.5, y: [12, 18.5], roof: 5.5 }, doorX: [8.5, 11], door: 3, water: 7.6, lake: { x: 40, y: [20, 41] }, spill: 3.6, basin: [2.5, 10] };
const POOL = 'water_texture.tga', LIT = 'pwr_emisv_light01.tga', STRIPES = 'stp_arrow.tga', STONE = 'ref_cemnt.tga';
function lakeDam({ face }) {
  const { top, x: X, y: [s, n], room: { x: R, y: [r0, r1], roof }, doorX: [c, d], door, water, lake, spill, basin: [p0, p1] } = LAKE_DAM, block = (...p) => solid(face, ...p), both = (x0, x1) => [[-x1, -x0], [x0, x1]];
  // the wall, with the machine gallery left open inside it and a door for each team in its dry face
  for (const [x0, x1] of both(R, X)) block(x0, x1, s, n, -0.3, top, STONE, ROAD);
  block(-R, R, r1, n, -0.3, top, STONE, ROAD); block(-R, R, s, r1, roof, top, STONE, ROAD);
  block(-c, c, s, r0, -0.3, roof, STONE); for (const [x0, x1] of both(d, R)) block(x0, x1, s, r0, -0.3, roof, STONE); for (const [x0, x1] of both(c, d)) block(x0, x1, s, r0, door, roof, STONE);
  block(-R, R, r0, r1, -0.3, 0.1, WALL, 'atr_floor.tga'); for (const [x0, x1] of both(c, d)) block(x0, x1, s - 0.8, r0, -0.3, 0.1, STONE, ROAD);
  // in the gallery: three turbines on their pipes from the lake, lamps, a cable tray
  for (const x of [-6, 0, 6]) { block(x - 1.2, x + 1.2, r1 - 2.6, r1 - 0.2, 0.1, 1.3, BEAM); block(x - 0.8, x + 0.8, r1 - 2.2, r1 - 0.6, 1.3, 2.4, PIPE); block(x - 0.35, x + 0.35, r1 - 1.75, r1 - 1.05, 2.4, roof, PIPE); block(x - 0.5, x + 0.5, r1 - 2.7, r1 - 2.6, 0.6, 1.1, LIT, LIT, LIT); }
  for (const x of [-9.75, -3, 3, 9.75]) { block(x - 0.8, x + 0.8, 14.2, 14.5, roof - 0.15, roof, LIT); block(x - 0.95, x + 0.95, 14.05, 14.65, roof - 0.05, roof, RAIL); } block(-R, R, r0, r0 + 0.35, 4.4, 4.7, BEAM);
  // the dry face: buttresses that lean on the ground, a ledge, a pipe, steel and a lamp over each door
  for (const [x0, x1] of [...both(5.2, 6.4), ...both(14.6, 15.8), ...both(20, 21.2), ...both(25.4, 26.6)]) block(x0, x1, s - 4.6, s, -0.3, (_, y) => 1.2 + (y - (s - 4.6)) * 1.7, STONE);
  for (const [x0, x1] of both(spill + 0.6, X)) { block(x0, x1, s - 0.35, s, 9.1, 9.5, WALL); block(x0, x1, s - 0.3, s, 6.3, 6.6, PIPE); }
  for (const [x0, x1] of both(c - 0.35, d + 0.35)) { block(x0, x1, s - 0.3, s, door, door + 0.35, STRIPES); const m = (x0 + x1) / 2; block(m - 0.45, m + 0.45, s - 0.35, s, door + 0.6, door + 0.85, LIT); }
  // the spillway: two gate towers, a chute of water down the face, a basin at its foot with a kerb to step over and a grate the water leaves by
  for (const [x0, x1] of both(spill, spill + 0.6)) { block(x0, x1, s - 5.2, s, -0.3, (_, y) => 1.4 + (y - (s - 5.2)) * 1.56, STONE); block(x0, x1, p0, s - 5.2, -0.3, 0.35, STONE); }
  const at = (y) => 0.25 + (y - (s - 4.7)) / 4.7 * 8.6;
  block(-spill, spill, s - 4.7, s, -0.3, (_, y) => at(y) - 0.02, STONE);
  for (let k = 0; k < 6; k++) { const y0 = s - 4.7 + 4.7 * k / 6, y1 = y0 + 4.7 / 6; face(POOL, [[-spill, y0, at(y0) + 0.05], [spill, y0, at(y0) + 0.05], [spill, y1, at(y1) + 0.05], [-spill, y1, at(y1) + 0.05]], [[0, k * 0.5], [1.6, k * 0.5], [1.6, k * 0.5 + 0.5], [0, k * 0.5 + 0.5]]); }
  block(-spill, spill, p0, s - 4.7, -0.3, 0.12, STONE, POOL); block(-spill - 0.6, spill + 0.6, p0 - 0.5, p0, -0.3, 0.35, STONE); block(-1.2, 1.2, p0, p0 + 0.7, 0.12, 0.3, RAIL);
  // the lake. It reaches into the rock on three sides, so its shore is wherever the rock comes up through it
  block(-lake.x, lake.x, n, lake.y[1], -0.3, water, STONE, POOL);
  // on top: a rail to look and shoot over towards the dry side, bars as high as a man towards the water, so nobody can end up in the lake
  block(-X, X, s, s + 0.4, top, top + 1.1, WALL); block(-X - 3, X + 3, n - 0.3, n, top, top + 0.5, WALL); for (const z of [1, 1.5, 2.05]) block(-X - 3, X + 3, n - 0.2, n - 0.1, top + z, top + z + 0.08, RAIL); for (let x = -X - 3; x <= X + 3.01; x += 3) block(x - 0.07, x + 0.07, n - 0.22, n - 0.08, top, top + 2.2, RAIL);
  // two intake towers in the water, against the wall: windows, a roof, a lamp
  for (const x of [-17, 17]) { block(x - 2.2, x + 2.2, n, n + 4.2, -0.3, top + 3, STONE); for (const q of [-1.1, 1.1]) block(x + q - 0.6, x + q + 0.6, n - 0.06, n, top + 2.25, top + 2.8, LIT); block(x - 2.6, x + 2.6, n - 0.4, n + 4.6, top + 3, top + 3.35, WALL, ROAD); block(x - 0.05, x + 0.05, n + 2, n + 2.1, top + 3.35, top + 6, RAIL); }
}
export const DAM_PIECES = { 'dam-wall': { title: 'Concrete dam: road on top, tank tunnel and machine room inside', make }, 'dam-lake': { title: 'Concrete dam across the end of its lake: road on top, spillway, machine gallery inside', make: lakeDam } };
