// bunker-floors.mjs (7 Dec 2026, the owner: "need to be able to build multiple levels"). Any stack of 1 to 3 underground floors from
// one short code: a stairwell with ramps that switch back, and one room off each floor, alternately north and south, so rooms sit
// above one another. Piece name "lv-" + one letter per floor from the top, e.g. lv-cbl = control room, barracks, lab.
//   node bunker-floors.mjs save <new preset name> control barracks lab     writes preset-library/<name>.json (never overwrites)
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { outpost } from './layouts.mjs';
import { solid } from './underground.mjs';

export const DROP = 5;      // floor to floor
const HIGH = 4, SLAB = 0.4, UP = 1.1, WIDE = 8, DEEP = 14, DOOR = 2, ROOF = -0.55;
const PLATE = 'cht_cplateflr.tga', METAL = 'l01-metal-dark.tga', STEEL = 'cht_steel_1.tga', FLOOR = 'lv8_flr3.tga';

export const ENTRANCE = [-9, -6];   // where the piece's origin stands in the outpost yard

// what stands in each kind of room: [model, across (-8..8), in from the door (0..14), turn, height above the floor]
const desk = (u, v, turn, seat) => [['dsp_officedesk', u, v, turn], ['dsp_commonitor', u, v, turn, 1.17], ['dsp_deskchair', u + seat[0], v + seat[1], seat[2]]];
export const ROOMS = {
  control: { letter: 'c', kit: [...[-5, 0, 5].flatMap((u) => desk(u, 12.8, 90, [0, -1.7, 90])), ['dsp_lockers', -7.55, 5, 270], ['dsp_lockers', 7.55, 5, 90]] },
  barracks: { letter: 'b', kit: [...[4, 9].flatMap((v) => [['dsp_bunkbeds', -7.2, v, 0], ['dsp_bunkbeds', 7.2, v, 0]]), ['dsp_lockers', -4, 13.55, 180], ['dsp_lockers', 4, 13.55, 180], ['dsp_table', 0, 8, 0], ['dsp_chair', 0, 6.6, 90], ['dsp_chair', 0, 9.4, 270]] },
  lab: { letter: 'l', kit: [['dsp_tibvattall', -5, 12, 0], ['dsp_tibvattall', 0, 12, 0], ['dsp_tibvattall', 5, 12, 0], ['dsp_tibmachine', 6, 6, 0], ['dsp_tibvat', -6.5, 7.5, 0], ['dsp_tibgrande', -1, 7, 0], ['dsp_tibgrande', 1.5, 7, 0], ...desk(-6.8, 3, 0, [1.7, 0, 180])] },
  armoury: { letter: 'a', kit: [...[4, 5.5, 7, 10, 11.5].flatMap((v) => [['dsp_srcrate', -6.8, v, 0], ['dsp_srcrate', 6.8, v, 0]]), ['dsp_lockers', -4, 13.55, 180], ['dsp_lockers', 0, 13.55, 180], ['dsp_lockers', 4, 13.55, 180], ['dsp_woodpallet', 0, 8, 0]] },
  store: { letter: 's', kit: [['dsp_container', -5.5, 8, 0], ['dsp_metdrum01', 6.8, 4, 0], ['dsp_metdrum01', 6.8, 5.2, 0], ['dsp_metdrum01', 6.8, 6.4, 0], ['dsp_srcrate', 5, 12.5, 0], ['dsp_srcrate', 6.4, 12.5, 0], ['dsp_woodpallet', 2, 11, 0]] },
};
const byLetter = Object.fromEntries(Object.entries(ROOMS).map(([name, r]) => [r.letter, name]));

export const roomsOf = (piece) => {
  const code = /^lv-([a-z]{1,3})$/.exec(piece ?? '')?.[1];
  const rooms = code && [...code].map((c) => byLetter[c]);
  return rooms && rooms.every(Boolean) ? rooms : null;
};
export const pieceName = (rooms) => {
  if (!rooms.length || rooms.length > 3 || !rooms.every((r) => Object.hasOwn(ROOMS, r))) throw new Error('1 to 3 floors, each one of: ' + Object.keys(ROOMS).join(', '));
  return 'lv-' + rooms.map((r) => ROOMS[r].letter).join('');
};

export const floorOf = (k) => -DROP * k;      // k = 1 is the first floor down
export const isNorth = (k) => k % 2 === 1;    // which end of the stairwell floor k is entered from
// a rectangle given for a north room, turned half round the stairwell for a south one
const end = (north, [x0, x1, y0, y1]) => (north ? [x0, x1, y0, y1] : [-x1, -x0, 10 - y1, 10 - y0]);

function make(floors, { face, box }) {
  const block = (rect, lo, hi, texture) => solid(face, ...rect, lo, hi, texture);
  const bottom = floorOf(floors);
  for (let k = 1; k <= floors; k++) {
    const north = isNorth(k), top = floorOf(k - 1), z = floorOf(k);
    const ramp = north ? (x, y) => top - 0.5 * y : (x, y) => top - 0.5 * (10 - y);
    block(north ? [-4, -0.2, 0, 10] : [0.2, 4, 0, 10], (x, y) => ramp(x, y) - SLAB, ramp, PLATE);
    if (k < floors) block(end(north, [-4, 4, 10, 13]), z - SLAB, z, PLATE);                // landing
    block(end(north, [-WIDE, WIDE, 13, 13.4 + DEEP]), z - SLAB, z, FLOOR);                 // room floor, through the doorway
    for (const wall of [[-WIDE - 0.4, -WIDE, 13, 13.8 + DEEP], [WIDE, WIDE + 0.4, 13, 13.8 + DEEP], [-WIDE, WIDE, 13.4 + DEEP, 13.8 + DEEP], [-WIDE, -4.4, 13, 13.4], [4.4, WIDE, 13, 13.4]]) block(end(north, wall), z - SLAB, z + HIGH, STEEL);
    block(end(north, [-WIDE, WIDE, 13.4, 13.4 + DEEP]), z + HIGH, z + HIGH + 0.3, PLATE);  // room ceiling
  }
  block([-4, 4, -3, 13], bottom - SLAB, bottom, PLATE);                                    // bottom of the stairwell
  // the two end walls of the stairwell, with a doorway wherever a room opens off that end
  for (const north of [true, false]) {
    let from = bottom - SLAB;
    for (let k = floors; k >= 1; k--) {
      if (isNorth(k) !== north) continue;
      const z = floorOf(k);
      block(end(north, [-4.4, 4.4, 13, 13.4]), from, z, METAL);
      for (const side of [[-4.4, -DOOR, 13, 13.4], [DOOR, 4.4, 13, 13.4]]) block(end(north, side), z, z + 3.6, METAL);
      from = z + 3.6;
    }
    block(end(north, [-4.4, 4.4, 13, 13.4]), from, ROOF, METAL);
  }
  block([-4.4, -4, -3.4, 13.4], bottom - SLAB, ROOF, METAL); block([4, 4.4, -3.4, 13.4], bottom - SLAB, ROOF, METAL);
  block([-0.2, 0.2, 0, 10], bottom - SLAB, 0, METAL);                                      // between the two lanes
  block([-4.4, -4, 0, 10], ROOF, 0, METAL);
  // the ground is seen from above only, so everything but the open lane needs its own roof
  block([0.2, 4, 0, 10], -0.9, ROOF, PLATE); block([-4, 4, 10, 13], -0.9, ROOF, PLATE); block([-4, 4, -3, 0], -0.9, ROOF, PLATE);
  // parapet round the open lane: sides and far end, too high to walk over
  box(-4.4, -4, 0, 10.4, 0, UP); box(-0.2, 0.2, 0, 10.4, 0, UP); box(-4, -0.2, 10, 10.4, 0, UP);
}

export function levelsPiece(name) {
  const rooms = roomsOf(name);
  return rooms ? { title: 'Underground, ' + rooms.length + ' floors: ' + rooms.join(', '), make: (shapes) => make(rooms.length, shapes) } : null;
}
export const levelsHoles = (name) => (roomsOf(name) ? [[[-4, 0], [-0.2, 0], [-0.2, 10]], [[-4, 0], [-0.2, 10], [-4, 10]]] : []);

// the room kits in piece coordinates
export const levelsProps = (rooms) => rooms.flatMap((room, i) => {
  const k = i + 1, north = isNorth(k);
  return ROOMS[room].kit.map(([model, u, v, deg, up = 0]) => ({ model, at: north ? [u, 13.4 + v] : [-u, -3.4 - v], deg: (deg + (north ? 0 : 180)) % 360, up: floorOf(k) + up }));
});

export function levelsPreset(id, rooms) {
  const yard = outpost().filter((p) => p.ref.model !== 'prison-cells');
  return {
    id, kind: 'buildings', title: 'Walled bunker, ' + rooms.length + ' floors down: ' + rooms.join(', '), tags: ['underground', 'multi-level'], radius: 30, minRadius: 30,
    parts: [...yard.map((p) => ({ from: p.ref.from, model: p.ref.model, offset: p.at, yaw: p.yaw ?? 0 })), { from: 'M01', model: pieceName(rooms), offset: ENTRANCE, yaw: 0, below: true }],
    props: levelsProps(rooms).map(({ model, at, deg, up }) => ({ model, offset: [+(at[0] + ENTRANCE[0]).toFixed(2), +(at[1] + ENTRANCE[1]).toFixed(2)], deg, up })),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, id, ...rooms] = process.argv.slice(2);
  try {
    if (what !== 'save' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(id ?? '')) throw new Error('usage: node bunker-floors.mjs save <new preset name> <room> [room] [room]');
    const file = new URL('preset-library/' + id + '.json', import.meta.url);
    if (fs.existsSync(file)) throw new Error('preset ' + id + ' already exists (use a new name)');
    fs.writeFileSync(file, JSON.stringify(levelsPreset(id, rooms), null, 1));
    console.log('saved preset ' + id);
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
