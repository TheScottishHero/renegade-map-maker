// underground.mjs (7 Dec 2026, the owner: a bunker entrance with towers and walls, stairs that go down, turn and go down again, the
// passage widening, a big open door and a research lab with things in it). The whole underground part is ONE piece whose origin is
// the top of the first flight, at ground height. Flights are smooth ramps because a player cannot jump.
//   node underground.mjs save <new preset name>     writes preset-library/<name>.json (never overwrites)
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { outpost } from './layouts.mjs';

const METAL = 'l01-metal-dark.tga', PLATE = 'cht_cplateflr.tga', STEEL = 'cht_steel_1.tga', FLOOR = 'lv8_flr3.tga', HALL = 'atr_wall.tga';
const UP = 1.1;          // parapet round the open stair: too high to walk over
export const LAB = -8;   // lab floor below the ground

// a closed block whose bottom and top may slope: lo and hi are numbers or (x, y) => height
export function solid(face, x0, x1, y0, y1, lo, hi, side, top = side, bottom = side) {
  const z = (f, x, y) => (typeof f === 'function' ? f(x, y) : f);
  const put = (texture, corners, uv) => face(texture, corners, corners.map(uv));
  const L = (x, y) => [x, y, z(lo, x, y)], H = (x, y) => [x, y, z(hi, x, y)];
  const flat = ([x, y]) => [x / 3, y / 3], alongX = ([x, , h]) => [x / 3, h / 3], alongY = ([, y, h]) => [y / 3, h / 3];
  put(side, [L(x0, y0), L(x1, y0), H(x1, y0), H(x0, y0)], alongX);
  put(side, [L(x1, y1), L(x0, y1), H(x0, y1), H(x1, y1)], alongX);
  put(side, [L(x1, y0), L(x1, y1), H(x1, y1), H(x1, y0)], alongY);
  put(side, [L(x0, y1), L(x0, y0), H(x0, y0), H(x0, y1)], alongY);
  put(top, [H(x0, y0), H(x1, y0), H(x1, y1), H(x0, y1)], flat);
  put(bottom, [L(x0, y1), L(x1, y1), L(x1, y0), L(x0, y0)], flat);
}

function lab({ face, box }) {
  const block = (...a) => solid(face, ...a);
  const floor = (x0, x1, y0, y1, f, texture) => block(x0, x1, y0, y1, typeof f === 'function' ? (x, y) => f(x, y) - 0.4 : f - 0.4, f, texture);
  const wall = (x0, x1, y0, y1, z0, z1, texture) => block(x0, x1, y0, y1, z0, z1, texture);
  const down1 = (x, y) => -0.4 * y, down2 = (x) => -4 - 0.5 * (x - 2);

  // first flight, open to the sky, parapet at ground level on both sides and across the far end
  block(-2, 2, 0, 10, -4.4, down1, PLATE);   // the flights are solid down to the next floor: no hollow underneath
  for (const [a, b] of [[-2.4, -2], [2, 2.4]]) { wall(a, b, 0, 10, -4.4, 0, METAL); box(a, b, 0, 10.4, 0, UP); }
  box(-2, 2, 10, 10.4, -0.9, UP, undefined, true);
  // landing, then the turn
  floor(-2, 2, 10, 14, -4, PLATE);
  wall(-2.4, -2, 10, 14.4, -4.4, -0.55, METAL); wall(-2, 2, 14, 14.4, -4.4, -0.55, METAL);
  wall(-2, 2, 10, 14, -0.9, -0.55, PLATE);
  // second flight
  block(2, 10, 10, 14, -8.4, down2, PLATE);
  wall(2, 10, 9.6, 10, -8.4, -0.55, METAL); wall(2, 10, 14, 14.4, -8.4, -0.55, METAL);
  block(2, 10, 10, 14, (x) => down2(x) + 3.2, (x) => down2(x) + 3.55, PLATE);
  // the passage widens twice
  floor(10, 14, 8, 16, LAB, FLOOR); floor(14, 18, 6, 18, LAB, FLOOR);
  wall(9.6, 10, 10, 14, -4.8, -3, HALL);
  wall(9.6, 10, 7.6, 10, -8.4, -3, HALL); wall(9.6, 10, 14, 16.4, -8.4, -3, HALL);
  wall(10, 14, 7.6, 8, -8.4, -3, HALL); wall(10, 14, 16, 16.4, -8.4, -3, HALL);
  wall(13.6, 14, 5.6, 8, -8.4, -3, HALL); wall(13.6, 14, 16, 18.4, -8.4, -3, HALL);
  wall(14, 18, 5.6, 6, -8.4, -3, HALL); wall(14, 18, 18, 18.4, -8.4, -3, HALL);
  wall(10, 14, 8, 16, -3, -2.7, PLATE); wall(14, 18, 6, 18, -3, -2.7, PLATE);
  // blast door: 6 m opening, both leaves slid half open
  wall(17.6, 18, 3, 9, -8.4, -2, STEEL); wall(17.6, 18, 15, 21, -8.4, -2, STEEL); wall(17.6, 18, 9, 15, -3.8, -2, STEEL);
  box(17.65, 17.95, 9, 10.4, LAB, -3.8); box(17.65, 17.95, 13.6, 15, LAB, -3.8);
  // the lab
  floor(17.6, 18, 9, 15, LAB, FLOOR); floor(18, 34, 3, 21, LAB, FLOOR);
  wall(17.6, 34.4, 2.6, 3, -8.4, -2, STEEL); wall(17.6, 34.4, 21, 21.4, -8.4, -2, STEEL); wall(34, 34.4, 3, 21, -8.4, -2, STEEL);
  wall(18, 34, 3, 21, -2, -1.7, PLATE);
}

export const UNDER_PIECES = {
  'underground-lab': { title: 'Stairs down, turn, stairs, widening passage, blast door and research lab', make: lab },
};

// the open stair: the ground is removed here (piece coordinates, two triangles)
export const UNDER_HOLES = { 'underground-lab': [[[-2, 0], [2, 0], [2, 10]], [[-2, 0], [2, 10], [-2, 10]]] };

export const ENTRANCE = [-11, -4];   // where the piece's origin stands in the outpost yard
// [model, x, y (piece coordinates), turn, height above the lab floor]
const KIT = [
  ['dsp_tibvattall', 22, 19, 0], ['dsp_tibvattall', 26, 19, 0], ['dsp_tibvattall', 30, 19, 0],
  ['dsp_tibmachine', 32, 12, 0], ['dsp_tibvat', 32.5, 6.5, 0], ['dsp_tibvat', 32.5, 17, 0],
  ['dsp_tibgrande', 25, 12, 0], ['dsp_tibgrande', 27.5, 12, 0],
  ['dsp_officedesk', 22, 4.2, 90], ['dsp_commonitor', 22, 4.2, 90, 1.17], ['dsp_deskchair', 22, 5.9, 270],
  ['dsp_officedesk', 27, 4.2, 90], ['dsp_commonitor', 27, 4.2, 90, 1.17], ['dsp_deskchair', 27, 5.9, 270],
  ['dsp_lockers', 18.45, 6, 90], ['dsp_lockers', 18.45, 18, 90],
];

export function bunkerPreset(id) {
  // the outpost yard (towers in the front wall) with the bunker entrance where the prison cells were
  const yard = outpost().filter((p) => p.ref.model !== 'prison-cells');
  return {
    id, kind: 'buildings', title: 'Walled bunker entrance with an underground research lab', tags: ['underground', 'bunker', 'lab'], radius: 30, minRadius: 30,
    parts: [
      ...yard.map((p) => ({ from: p.ref.from, model: p.ref.model, offset: p.at, yaw: p.yaw ?? 0 })),
      { from: 'M01', model: 'underground-lab', offset: ENTRANCE, yaw: 0, below: true },
    ],
    props: KIT.map(([model, x, y, deg, up = 0]) => ({ model, offset: [x + ENTRANCE[0], y + ENTRANCE[1]], deg, up: LAB + up })),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, id] = process.argv.slice(2);
  if (what !== 'save' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(id ?? '')) { console.log('usage: node underground.mjs save <new preset name>'); process.exit(2); }
  const file = new URL('preset-library/' + id + '.json', import.meta.url);
  if (fs.existsSync(file)) { console.log('FAILED: preset ' + id + ' already exists (use a new name)'); process.exit(1); }
  fs.writeFileSync(file, JSON.stringify(bunkerPreset(id), null, 1));
  console.log('saved preset ' + id);
}
