// bridge-pieces.mjs (8 Dec 2026, the owner: build bridges). Geometry only. One bridge across the middle, running along x:
// each team drives up its own ramp, shoots from the deck, and anyone can pass underneath along y.
// Piece origin = the middle of the bridge at ground height: place it with z 0 above the ground and anchor [0,0,0].
import { solid } from './underground.mjs';

export const DECK = 6;            // top of the deck
export const SLAB = 0.6;          // so 5.4 m clear underneath, room for tanks
export const SPAN = 9.5;          // pillars stand from 8 to 9.5 m each side of the middle
export const FLAT = 14;           // the deck is level to here, then the ramps start
export const END = 34;            // the ramps reach the ground here (a 0.3 slope)
export const HALF = 5;            // half the deck width
const PARAPET = 1, EDGE = 0.5;
const ROAD = 'cht_cplateflr.tga', WALL = 'atr_wall.tga', RAIL = 'l01-metal-dark.tga';

function make({ face }) {
  const block = (...a) => solid(face, ...a);
  const rise = (x) => DECK * (END - Math.abs(x)) / (END - FLAT);
  block(-FLAT, FLAT, -HALF, HALF, DECK - SLAB, DECK, WALL, ROAD);
  for (const s of [-1, 1]) {
    // the ramp is solid to the ground, so nobody gets wedged under it
    block(...(s < 0 ? [-END, -FLAT] : [FLAT, END]), -HALF, HALF, 0, rise, WALL, ROAD);
    // a pillar each side of the opening, and the bank filled in behind it
    block(...(s < 0 ? [-SPAN, -8] : [8, SPAN]), -HALF, HALF, 0, DECK - SLAB, WALL);
    // rails along both edges of the ramp, following it
    for (const [a, b] of [[-HALF, -HALF + EDGE], [HALF - EDGE, HALF]]) {
      block(...(s < 0 ? [-END + 2, -FLAT] : [FLAT, END - 2]), a, b, rise, (x) => rise(x) + PARAPET, RAIL);
    }
  }
  for (const [a, b] of [[-HALF, -HALF + EDGE], [HALF - EDGE, HALF]]) block(-FLAT, FLAT, a, b, DECK, DECK + PARAPET, RAIL);
}

// 26 Dec 2026 (the owner: "bridges over terrain like the raised points a cool idea"). A steel bridge between two raised decks (a road up each side,
// deep-kinds.mjs 'high bridge'): fight on top, drive underneath. Girders over and under the deck, open sides to shoot through.
export const HIGH = { deck: 8, end: 24, foot: 12, half: 5 };
export const CANYON = 10;   // the canyon's walls, and so its bridge, are this high
const highAt = (deck) => ({ face }) => {
  const block = (...a) => solid(face, ...a), { end, foot, half } = HIGH, top = deck + 0.1, BEAM = 'pwr_mtl_beam01.tga', roof = top + 5.6;
  block(-end, end, -half, half, deck - 0.5, top, WALL, ROAD);
  for (const s of [-1, 1]) {
    block(...(s < 0 ? [-foot - 3, -foot] : [foot, foot + 3]), -half - 0.6, half + 0.6, 0, deck - 0.5, WALL);   // a stone foot at each side of the road below
    const y = (a, b) => (s < 0 ? [-half - b, -half - a] : [half + a, half + b]);
    block(-end + 2, end - 2, ...y(-0.4, 0), top, top + 1, RAIL);                       // parapet
    block(-foot, foot, ...y(-0.35, 0.05), roof - 0.5, roof, BEAM);                     // top girder
    for (let x = -foot; x <= foot; x += 6) block(x - 0.2, x + 0.2, ...y(-0.35, 0.05), top, roof - 0.5, BEAM);   // posts
    for (let x = -foot; x < foot; x += 6) { const up = (x / 6) % 2 === 0, z = (q) => top + 1 + (roof - 0.9 - top - 1) * (up ? q - x : x + 6 - q) / 6; block(x + 0.2, x + 5.8, ...y(-0.25, -0.05), z, (q) => z(q) + 0.35, BEAM); }   // slanting braces
    block(-foot, foot, ...y(-1.1, -0.7), deck - 1.1, deck - 0.5, BEAM);                // girder under the deck
  }
  for (let x = -foot; x <= foot; x += 12) block(x - 0.2, x + 0.2, -half, half, roof - 0.4, roof, BEAM);   // across the top, high over a tank
};

export const BRIDGE_PIECES = { 'high-bridge': { title: 'High steel bridge between two raised decks', make: highAt(HIGH.deck) }, 'canyon-bridge': { title: 'Steel bridge from one canyon wall to the other', make: highAt(CANYON) }, 'tib-bridge': { title: 'Bridge over the middle: ramps both ends, open underneath', make } };
