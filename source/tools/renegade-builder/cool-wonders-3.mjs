// cool-wonders-3.mjs (27 Dec 2026): rooms to put things in. Kitchens, wards and offices stood on a bare cave floor like furniture left behind.
// A shell has a floor, a back wall, two side walls that stop half way so nobody is shut in, and lamps that hang over the work. Front to -y.
import { X, piece as P, each, PAIR } from './cool-draw.mjs';
const D = 3, HIGH = 2.75, WIDE = { 7: 3.5, 9: 4.6, 12: 5.95 };
const LOOK = {
  tile: { floor: X.clean, wall: X.clean, low: X.light, post: X.steel, trim: X.light, name: 'White tiled room', use: 'a kitchen, a wash room or a hospital inside a mountain' },
  army: { floor: X.tread, wall: X.stained, low: X.army, post: X.beam, trim: X.dark, name: 'Army room', use: 'an office, a radio room, a guard room or a store inside a mountain' },
  wood: { floor: X.deck, wall: X.plank, low: X.wood, post: X.wood, trim: X.wood, name: 'Boarded room', use: 'where people eat, sleep and rest inside a mountain' },
};
const shell = (L, W) => ({ b, tube }) => {
  b(-W, W, -D, D, -0.3, 0.04, X.conc, L.floor); b(-W, W, -D - 0.12, -D, -0.3, 0.05, L.trim);
  const wall = (x0, x1, y0, y1) => { b(x0, x1, y0, y1, -0.3, 1, L.low); b(x0, x1, y0, y1, 1, HIGH, L.wall); b(x0 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03, 0.97, 1.05, L.trim); b(x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, HIGH, HIGH + 0.12, L.trim); };
  wall(-W, W, D, D + 0.16); for (const s of PAIR) { const x = s < 0 ? [-W - 0.16, -W] : [W, W + 0.16]; wall(...x, 0.2, D + 0.16); b(x[0] - 0.05, x[1] + 0.05, 0.02, 0.24, -0.3, HIGH + 0.2, L.post); }
  const n = W > 5 ? 3 : 2; each(n, (k) => { const x = -W + 2 * W * (k + 0.5) / n; b(x - 0.09, x + 0.09, D - 0.08, D, 0.04, HIGH, L.post); tube([x, D, HIGH - 0.05], [x, D - 1.9, HIGH + 0.25], 0.04, X.dark, 6); b(x - 0.62, x + 0.62, D - 2.05, D - 1.75, HIGH + 0.1, HIGH + 0.22, X.dark); b(x - 0.56, x + 0.56, D - 2.02, D - 1.78, HIGH + 0.05, HIGH + 0.1, X.glass); });
};
export const WONDER_THINGS_3 = {}; export const WONDER_GLOW_3 = { effects: {}, lamps: {} };
for (const [k, L] of Object.entries(LOOK)) for (const [n, W] of Object.entries(WIDE)) { WONDER_THINGS_3['rl-room' + k + n] = P(`${L.name}, ${(2 * W).toFixed(0)} m wide`, L.use, shell(L, W)); WONDER_GLOW_3.lamps['rl-room' + k + n] = { x: 0, y: 0.5, z: 2.6, reach: W + 3, colour: k === 'wood' ? [1, 0.84, 0.58] : [0.94, 0.97, 1] }; }
// which shell a room takes: the smallest it fits in
export const roomShell = (wide, deep, look = 'army') => { const n = Object.keys(WIDE).map(Number).sort((a, b) => a - b).find((q) => 2 * WIDE[q] >= wide + 0.02); return n && deep <= 2 * D - 0.1 ? 'rl-room' + look + n : null; };
