// vault-pieces.mjs (8 Dec 2026, the owner: three underground bunkers behind red, yellow and green key card doors). Geometry only.
// One piece: a walk-down ramp, a short landing, a wall with a doorway the size of the game's own locked door, and the room.
// Piece origin = top of the ramp at ground height; the ramp runs along +y. Flights are ramps because a player cannot jump.
import { solid } from './underground.mjs';

export const FLOOR = -4.5;                      // room floor below the ground
export const DOOR_Y = 14.2;                     // the door's centre line
export const ROOM = { half: 6, from: 14.4, to: 26.4 };
const RAMP = 11.25, LANE = 1.6, WIDE = 1.5, HIGH = 2.45, ROOF = -1.1, TOP = -0.8, UP = 1.1, SLAB = 0.4;
const PLATE = 'cht_cplateflr.tga', METAL = 'l01-metal-dark.tga';
export const LOOKS = {
  'vault-green': { wall: 'atr_wall.tga', floor: 'lv8_flr3.tga' },
  'vault-yellow': { wall: 'l01-brick.tga', floor: 'l05_gravel.tga' },
  'vault-red': { wall: 'cht_steel_1.tga', floor: 'cht_cplateflr.tga' },
};

function make({ wall, floor }, { face, box }) {
  const block = (...a) => solid(face, ...a);
  const R = ROOM.half;
  // the ramp down, open to the sky, with a post at the top so no vehicle fits
  block(-LANE, LANE, 0, RAMP, FLOOR - SLAB, (x, y) => -0.4 * y, PLATE);
  for (const [a, b] of [[-2, -LANE], [LANE, 2]]) { block(a, b, 0, RAMP, FLOOR - SLAB, 0, METAL); box(a, b, 0, RAMP + SLAB, 0, UP); }
  box(-0.15, 0.15, 0.2, 0.5, -0.3, 1);
  box(-LANE, LANE, RAMP, RAMP + SLAB, ROOF, UP, undefined, true);
  // landing in front of the door
  block(-LANE, LANE, RAMP, ROOM.from, FLOOR - SLAB, FLOOR, PLATE);
  for (const [a, b] of [[-2, -LANE], [LANE, 2]]) block(a, b, RAMP, 14, FLOOR - SLAB, ROOF, METAL);
  block(-2, 2, RAMP + SLAB, 14, ROOF, TOP, PLATE);
  // the door wall: nothing but the door itself leads in
  block(-R - SLAB, -WIDE, 14, ROOM.from, FLOOR - SLAB, TOP, wall);
  block(WIDE, R + SLAB, 14, ROOM.from, FLOOR - SLAB, TOP, wall);
  block(-WIDE, WIDE, 14, ROOM.from, FLOOR + HIGH, TOP, wall);
  // the room
  block(-R, R, ROOM.from, ROOM.to, FLOOR - SLAB, FLOOR, floor);
  block(-R - SLAB, -R, ROOM.from, ROOM.to + SLAB, FLOOR - SLAB, TOP, wall);
  block(R, R + SLAB, ROOM.from, ROOM.to + SLAB, FLOOR - SLAB, TOP, wall);
  block(-R, R, ROOM.to, ROOM.to + SLAB, FLOOR - SLAB, TOP, wall);
  block(-R, R, ROOM.from, ROOM.to, ROOF, TOP, PLATE);
}

export const VAULT_PIECES = Object.fromEntries(Object.entries(LOOKS).map(([name, look]) => [name, { title: 'Key card bunker (' + name.slice(6) + ')', make: (shapes) => make(look, shapes) }]));
// the ground is removed over the ramp only
export const VAULT_HOLES = Object.fromEntries(Object.keys(LOOKS).map((name) => [name, [[[-LANE, 0], [LANE, 0], [LANE, RAMP]], [[-LANE, 0], [LANE, RAMP], [-LANE, RAMP]]]]));
