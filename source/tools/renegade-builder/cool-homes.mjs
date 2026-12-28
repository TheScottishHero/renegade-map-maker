// cool-homes.mjs (27 Dec 2026, the owner: "A kitchen wouldn't be in a random tunnel it be in a house or the castle"): houses a player walks
// into, with the room inside. `inside` lists furniture that is drawn already: [piece, x, y, turned by (0, 90, 180, 270), height].
// Doorway to the front (-y), 2 m wide; a room has 1.5 m between its things, or none at all. Floor 0.3 m up, two low steps before the door.
import { X, piece as P, each, PAIR } from './cool-draw.mjs';
const F = 0.3, H = 3.2, DOOR = 1, TOP = 2.5, FOOT = -0.42;
const LOOK = {
  brick: { wall: X.grey, base: X.conc, inner: X.clean, floor: X.clean, frame: X.wood, roof: X.slate, end: X.grey, says: 'brick' },
  wood: { wall: X.plank, base: X.stone, inner: X.plank, floor: X.deck, frame: X.wood, roof: X.shake, end: X.plank, says: 'timber' },
  stone: { wall: X.stone, base: X.rough, inner: X.tan, floor: X.cobble, frame: X.wood, roof: X.roof, end: X.stone, says: 'stone' },
  army: { wall: X.army, base: X.conc, inner: X.light, floor: X.tread, frame: X.steel, roof: X.dark, end: X.army, says: 'army' },
};
// walls with real openings: bands below, beside and above every window and the door. o = [[from, to, sill, head]] along the wall
function wall(b, L, along, at, a0, a1, o, h = H) {
  const T = 0.22, put = (p, q, z0, z1) => { if (q - p < 0.01 || z1 - z0 < 0.01) return; const inn = at > 0 ? -1 : 1, out = [Math.min(at, at - inn * T), Math.max(at, at - inn * T)], skin = [Math.min(at, at + inn * 0.06), Math.max(at, at + inn * 0.06)]; if (along === 'x') { b(p, q, ...out, z0, z1, L.wall); b(p, q, ...skin, Math.max(z0, F), z1, L.inner); } else { b(...out, p, q, z0, z1, L.wall); b(...skin, p, q, Math.max(z0, F), z1, L.inner); } };
  let p = a0; for (const [x0, x1, s, t] of [...o].sort((q, r) => q[0] - r[0])) { put(p, x0, F, h); put(x0, x1, F, s); put(x0, x1, t, h); p = x1; } put(p, a1, F, h);
}
const window_ = ({ b }, L, along, at, m, w, s, t) => { const g = at > 0 ? 1 : -1, y = (u, v) => [Math.min(at + g * u, at + g * v), Math.max(at + g * u, at + g * v)], box = (p, q, d, z0, z1, tex) => (along === 'x' ? b(p, q, ...d, z0, z1, tex) : b(...d, p, q, z0, z1, tex));
  box(m - w, m + w, y(0.06, 0.1), s, t, X.window); box(m - w - 0.12, m + w + 0.12, y(-0.1, 0.34), s - 0.12, s, L.frame); box(m - w - 0.12, m + w + 0.12, y(0.02, 0.3), t, t + 0.12, L.frame); for (const q of [m - w - 0.06, m, m + w + 0.06]) box(q - 0.05, q + 0.05, y(0.02, 0.28), s, t, L.frame); };
const house = (L, W, D, { chimney = null, sign = null } = {}) => (t) => {
  const { b, gable, tube } = t, o = 0.22;
  b(-W - o - 0.1, W + o + 0.1, -D - o - 0.1, D + o + 0.1, FOOT, F, L.base, L.floor);
  each(2, (k) => b(-DOOR - 0.35, DOOR + 0.35, -D - o - 0.1 - 0.42 * (2 - k), -D - o - 0.1 - 0.42 * (1 - k), FOOT, 0.1 + 0.1 * k, L.base));
  const win = W > 4 ? [-W * 0.62, W * 0.62] : [-W * 0.66, W * 0.66];
  wall(b, L, 'x', -D, -W, W, [[-DOOR, DOOR, F, TOP + F], ...win.map((x) => [x - 0.7, x + 0.7, 1.4, 2.4])]); wall(b, L, 'x', D, -W, W, []);
  for (const s of PAIR) { wall(b, L, 'y', s * W, -D, D, [[-1.6, -0.3, 1.4, 2.4]]); window_(t, L, 'y', s * W, -0.95, 0.65, 1.4, 2.4); for (const q of PAIR) b(...(s < 0 ? [-W - o - 0.03, -W + 0.03] : [W - 0.03, W + o + 0.03]), ...(q < 0 ? [-D - o - 0.03, -D + 0.03] : [D - 0.03, D + o + 0.03]), FOOT, H, L.frame); }
  for (const x of win) window_(t, L, 'x', -D, x, 0.7, 1.4, 2.4);
  for (const s of PAIR) b(...(s < 0 ? [-DOOR - 0.14, -DOOR] : [DOOR, DOOR + 0.14]), -D - o - 0.05, -D + 0.1, F, TOP + F, L.frame); b(-DOOR - 0.14, DOOR + 0.14, -D - o - 0.05, -D + 0.1, TOP + F, TOP + F + 0.16, L.frame);
  for (const x of [-W / 2, 0, W / 2]) b(x - 0.09, x + 0.09, -D, D, H - 0.2, H, L.frame);
  gable(L.roof, -W - 0.55, W + 0.55, -D - 0.75, D + 0.75, H, D * 0.62, L.end);
  for (const x of [-W / 2, W / 2]) { tube([x, 0, H - 0.2], [x, 0, H - 0.5], 0.02, X.dark, 5); b(x - 0.22, x + 0.22, -0.22, 0.22, H - 0.58, H - 0.5, X.dark); b(x - 0.16, x + 0.16, -0.16, 0.16, H - 0.64, H - 0.58, X.glass); }
  if (chimney) { const [x, y] = chimney; b(x - 0.4, x + 0.4, y - 0.4, y + 0.4, H, H + D * 0.62 + 1, L.base === X.conc ? X.grey : X.stone); b(x - 0.5, x + 0.5, y - 0.5, y + 0.5, H + D * 0.62 + 1, H + D * 0.62 + 1.15, X.conc); }
  if (sign) { b(-0.55, 0.55, -D - o - 0.09, -D - o - 0.04, TOP + F + 0.22, TOP + F + 0.62, sign); }
};
// what stands in each room, placed for a room of 10 x 6.6 m (inside) or 9.6 x 6
const ROOM = {
  cook: { W: 4.9, D: 3.3, chimney: [-0.2, 2.6], put: [['rl-fridge', -3.9, 2.8, 0], ['rl-stove', -0.2, 2.72, 0], ['rl-sinkunit', 3.3, 2.8, 0], ['rl-messtable', -3.05, -0.9, 0], ['rl-messtable', 3.05, -0.9, 0]] },
  bunk: { W: 4.8, D: 3, chimney: [-4, -2.2], put: [['rl-bunkbed', -3.6, 2.4, 0], ['rl-bunkbed', 0, 2.4, 0], ['rl-bunkbed', 3.6, 2.4, 0], ['rl-potstove', -4, -2.1, 180], ['rl-footlockers', 3.2, -2.5, 180]] },
  wash: { W: 5, D: 3.2, put: [['rl-cubicles', -3.3, 2.1, 0], ['rl-showers', 0.3, 2.5, 0], ['rl-washbasins', 4.4, 0.6, 270], ['rl-laundry', -3.2, -2.7, 180]] },
};
const SAY = { cook: ['cookhouse, stove and tables inside', 'where the food is cooked and eaten: a farm, a village or beside the huts of a camp'], bunk: ['bunkhouse, beds and a stove inside', 'where people sleep: beside a farm, a works or a camp'], wash: ['wash house, showers and laundry inside', 'beside the houses where people sleep'] };
export const HOMES = {};
for (const [room, looks] of Object.entries({ cook: ['brick', 'wood', 'army'], bunk: ['wood', 'army'], wash: ['brick', 'army'] })) for (const l of looks) { const R = ROOM[room], L = LOOK[l]; HOMES['rl-' + room + l] = { ...P(L.says[0].toUpperCase() + L.says.slice(1) + ' ' + SAY[room][0], SAY[room][1], house(L, R.W, R.D, { chimney: R.chimney })), inside: R.put.map((q) => [...q, F]) }; }
// the castle's keep: a stone tower with the great hall and its kitchen on the ground floor
HOMES['rl-keep'] = { ...P('Castle keep, great hall and kitchen inside', 'the heart of a castle: people cook and eat here', (t) => {
  const L = LOOK.stone, W = 5, D = 4.4, o = 0.7, HK = 8.4, { b, tube, face } = t;
  b(-W - o - 0.2, W + o + 0.2, -D - o - 0.2, D + o + 0.2, FOOT, F, L.base, L.floor); each(2, (k) => b(-DOOR - 0.6, DOOR + 0.6, -D - o - 0.2 - 0.42 * (2 - k), -D - o - 0.2 - 0.42 * (1 - k), FOOT, 0.1 + 0.1 * k, L.base));
  const stone = (x0, x1, y0, y1, z0, z1) => b(x0, x1, y0, y1, z0, z1, L.wall, X.clean);
  stone(-W - o, W + o, D, D + o, F, HK); for (const s of PAIR) stone(...(s < 0 ? [-W - o, -W] : [W, W + o]), -D - o, D, F, HK); for (const s of PAIR) stone(...(s < 0 ? [-W, -DOOR] : [DOOR, W]), -D - o, -D, F, HK); stone(-DOOR, DOOR, -D - o, -D, TOP + F + 0.2, HK);
  b(-W, W, -D, D, 4.1, 4.3, X.plank); for (const x of [-3.4, -1.1, 1.1, 3.4]) b(x - 0.13, x + 0.13, -D, D, 3.8, 4.1, X.wood);   // the hall's ceiling and its beams
  b(-W - o, W + o, -D - o, D + o, HK, HK + 0.2, L.wall, X.cobble);
  for (let x = -W - o; x < W + o - 0.5; x += 1.6) for (const s of PAIR) stone(x, Math.min(x + 0.95, W + o), ...(s < 0 ? [-D - o, -D - o + 0.4] : [D + o - 0.4, D + o]), HK + 0.2, HK + 1.2);
  for (let y = -D - o + 1.6; y < D + o - 1.2; y += 1.6) for (const s of PAIR) stone(...(s < 0 ? [-W - o, -W - o + 0.4] : [W + o - 0.4, W + o]), y, y + 0.95, HK + 0.2, HK + 1.2);
  for (const x of [-3.3, 3.3]) for (const z of [2, 5.6]) { b(x - 0.18, x + 0.18, -D - o - 0.03, -D - o, z, z + 1.3, X.window); b(x - 0.3, x + 0.3, -D - o - 0.08, -D - o, z - 0.12, z, X.clean); b(x - 0.3, x + 0.3, -D - o - 0.08, -D - o, z + 1.3, z + 1.42, X.clean); }
  for (const s of PAIR) b(...(s < 0 ? [-DOOR - 0.25, -DOOR] : [DOOR, DOOR + 0.25]), -D - o - 0.12, -D - o, F, TOP + F + 0.2, X.clean); b(-DOOR - 0.35, DOOR + 0.35, -D - o - 0.14, -D - o, TOP + F + 0.2, TOP + F + 0.55, X.clean);
  // the same narrow windows on the other three sides, dressed stone at the corners and a band half way up, so no side is a bare sheet of wall
  for (const x of [-3.3, 0, 3.3]) { b(x - 0.18, x + 0.18, D + o, D + o + 0.03, 5.6, 6.9, X.window); b(x - 0.3, x + 0.3, D + o, D + o + 0.08, 5.48, 5.6, X.clean); b(x - 0.3, x + 0.3, D + o, D + o + 0.08, 6.9, 7.02, X.clean); }
  for (const s of PAIR) for (const y of [-2.4, 2.4]) for (const z of [2, 5.6]) { const q = (w) => (s < 0 ? [-W - o - w, -W - o] : [W + o, W + o + w]); b(...q(0.03), y - 0.18, y + 0.18, z, z + 1.3, X.window); b(...q(0.08), y - 0.3, y + 0.3, z - 0.12, z, X.clean); b(...q(0.08), y - 0.3, y + 0.3, z + 1.3, z + 1.42, X.clean); }
  for (const sx of PAIR) for (const sy of PAIR) each(7, (k) => { const w = k % 2 ? 0.55 : 0.85, x = sx * (W + o), y = sy * (D + o), z = F + k * 1.15; b(Math.min(x + sx * 0.06, x - sx * w), Math.max(x + sx * 0.06, x - sx * w), Math.min(y + sy * 0.06, y - sy * (1.4 - w)), Math.max(y + sy * 0.06, y - sy * (1.4 - w)), z, z + 0.62, X.clean); });
  for (const s of PAIR) { b(-W - o - 0.1, W + o + 0.1, ...(s < 0 ? [-D - o - 0.1, -D - o] : [D + o, D + o + 0.1]), 4.25, 4.45, X.clean); b(...(s < 0 ? [-W - o - 0.1, -W - o] : [W + o, W + o + 0.1]), -D - o, D + o, 4.25, 4.45, X.clean); }
  // the hearth in the back wall, with a pot over the fire
  for (const s of PAIR) b(...(s < 0 ? [-1.5, -1.1] : [1.1, 1.5]), D - 1, D, F, 1.9, X.clean); b(-1.6, 1.6, D - 1.1, D, 1.9, 2.2, X.clean); t.taper(L.wall, 0, D - 0.5, 2.2, 3.8, 1.5, 0.6, 0.5, 0.4); b(-1.1, 1.1, D - 1, D, F, F + 0.12, X.rough); b(-1.1, 1.1, D - 0.05, D, F + 0.12, 1.9, X.coal);
  each(3, (k) => tube([-0.5, D - 0.65 + 0.15 * k, F + 0.2], [0.5, D - 0.55 + 0.1 * k, F + 0.24], 0.08, X.wood, 6)); tube([-1.1, D - 0.5, 1.5], [1.1, D - 0.5, 1.5], 0.03, X.dark, 6); tube([0, D - 0.5, 1.5], [0, D - 0.5, 1.15], 0.02, X.dark, 5); tube([0, D - 0.5, 0.8], [0, D - 0.5, 1.15], 0.24, X.dark, 10, 0.28);
  for (const s of PAIR) { tube([s * 3.3, -D - o - 0.5, 4.9], [s * 3.3, -D - o, 4.9], 0.04, X.dark, 5); b(s * 3.3 - 0.45, s * 3.3 + 0.45, -D - o - 0.5, -D - o - 0.46, 3.55, 4.9, X.paint); }
}), inside: [['rl-foodshelf', -3.4, 3.95, 0, F], ['rl-foodshelf', 3.4, 3.95, 0, F], ['rl-messtable', -3.1, 0.3, 90, F], ['rl-messtable', 3.1, 0.3, 90, F]] };
// lamps inside, and the smoke of a stove
export const HOME_GLOW = { lamps: Object.fromEntries(Object.keys(HOMES).map((n) => [n, { x: 0, y: n === 'rl-keep' ? 2.6 : 0, z: n === 'rl-keep' ? 1.4 : 2.5, reach: 7, colour: [1, 0.8, 0.52] }])), effects: {} };
