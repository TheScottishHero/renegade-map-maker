// lake-kind.mjs (27 Dec 2026): the owner's own map drawing as one place. Bases up high behind cliffs; the ground falls to a lake; a river with a bridge at each
// end; a timber way over the lake; on each side a waterfall with a balcony behind it, reached from the front tunnel; a tunnel that goes from there down under
// the lake to a hall with pillars; green and blue Tiberium; a house, a barn and a bunker. Numbers are map coordinates of the west side (east = mirror image).
import { putReal } from './real-pieces.mjs';
import { LAKE, POSTS } from './lake-pieces.mjs';
const C = 34, LOW = -17, FLOOR = -6, WARM = [1, 0.84, 0.55], BLUE = [0.35, 0.6, 1], GREEN = [0.4, 1, 0.45], COLD = [0.75, 0.9, 1];
export const VALLEY = { depth: 6, from: 24, to: 82, ends: [-72, 126], fade: 16, river: { half: 6, bank: 6, depth: 3, y: [-74, 125] }, lake: { c: C, rx: 36, ry: 24, bank: 7, depth: 3 },
  streams: [{ path: [[-97, 62], [-92, 62]], half: 7, bank: 5, depth: 2.4 }, { path: [[-94, 62], [-78, 55], [-66, 50], [-30, 38]], half: 4, bank: 5, depth: 2.4 }], curtains: [{ x: -108.6, y: 62, w: 13, out: 5.5, back: 8 }] };
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, floor = (x) => -6 * (1 - ss(24, 82, Math.abs(x)));
// 28 Dec: the drawing had it turned half round: blue at the top for GDI and at the bottom for Nod, the house up here and the barn down there. `arrange` says for
// each side what lies north and south of the lake: { west: { north: 'blue', south: 'green', house: 'north', home: 'lake-house', bunker: 'north' }, east: {...} }.
// Without it everything is as it always was, the same on both sides
const AT = { north: [-46, 78], south: [-32, -8] }, FIELD = { north: [-68, 108], south: [-72, -36] }, BUNKER = { north: [-34, 118], south: [-32, -56] };
export const sidesOf = (arrange) => ['west', 'east'].map((only) => ({ only, ...arrange?.[only] }));
// the ground of the east half is its own: green soil lies under green Tiberium only
export function turnEast(N, arrange) {
  if (!arrange) return N; const same = (g) => Object.values(FIELD).some(([x, y]) => g.c[0] === x && g.c[1] === y);
  N.greens = [...(N.greens ?? []).filter((g) => !same(g)), ...['north', 'south'].filter((k) => arrange.east?.[k] === 'green').map((k) => ({ c: FIELD[k], r: 9 }))]; return N;
}
export const LAKE_KIND = {
  for: 'a whole valley: bases high behind cliffs, a lake with two road bridges and a lit way across, waterfalls with a balcony behind the water, and a tunnel with a pillared hall under the lake',
  numbers: {}, sites: ['lake valley'],
  make: (_, preset) => { const arrange = preset?.arrange, sides = sidesOf(arrange);
    const L = ([x, y]) => [x, y - C], hall = (x0, y0, x1, y1, z0, z1, more = {}) => ({ kind: 'cave', min: L([x0, y0]), max: L([x1, y1]), z: [z0, z1], axis: 'x', h: 4.6, joined: true, dress: 'service', ...more }), door = (x0, y0, x1, y1) => ({ kind: 'mouth', min: L([x0, y0]), max: L([x1, y1]) });
    const piece = (model, x, y, z, yaw = 0, more = {}) => ({ from: 'M03', model, at: L([x, y]), yaw, z, anchor: [0, 0, 0], ...more }), real = (name, x, y, turn = 0, z = floor(x), more = {}) => ({ ...putReal(name, ...L([x, y]), turn, z), ...(more.under === undefined && { seat: true }), ...more }), rock = { cliff: true, dress: 'timber' }, deep = { sunk: true };
    const light = (x, y, z, colour, reach, power = 1, always = false) => ({ at: [...L([x, y]), z], colour, reach, power, ...(always && { always }) }), N = C + 71, S = C - 71, up = 4.5, BZ = floor(-66), HZ = floor(-46), field = (x, y, model, n, r, seed) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + seed, q = r * Math.sqrt((i + 0.6) / n); return [model(i), x + q * Math.cos(a), y - C + q * 0.8 * Math.sin(a), (i * 67) % 360]; });
    const pad = (x, y, w, z) => ({ path: [L([x - 1, y]), L([x + 1, y])], w, z: [z, z] });
    // everything that belongs to one side of a turned map
    const mine = { pieces: [], models: [], lights: [], set: [], greens: [], drives: [] };
    if (arrange) for (const { only, ...a } of sides) {
      for (const k of ['north', 'south']) { const [x, y] = FIELD[k]; if (!a[k]) continue; const blue = a[k] === 'blue';
        mine.models.push(...(blue ? field(x, y, () => 'dsp_blu_tib', 17, 14, 0.4) : [...field(x, y, (i) => (i % 4 === 3 ? 'dsp_ltibquad' : 'dsp_mtibtriple'), 26, 13, 1.1), ['dsp_tibtree2', x, y - C, 40]]).map((m) => [...m, null, only]));
        mine.lights.push({ ...light(x, y, floor(x) + 1, blue ? BLUE : GREEN, 27, 1.1, true), only }); if (!blue && only === 'west') mine.greens.push({ c: L([x, y]), r: 9 }); }
      for (const home of a.homes ?? []) { const [hx, hy] = AT[home.at], f = home.at === 'south' ? -1 : 1, hz = home.at === 'south' ? floor(hx) : HZ, by = (name, dx, dy, turn, seat = hz) => real(name, hx + f * dx, hy + dy, turn, seat, { only });
        mine.pieces.push(piece(home.is, hx, hy, hz, 0, { only }), by('rl-campfire', -8, -6, 0), ...(home.is === 'lake-house' ? [by('rl-well', 7.5, 4, 0), by('rl-woodpile', -7, 2, 1, floor(hx - f * 7)), ...(home.at === 'north' ? [by('rl-fence', -2, 8.5, 0)] : [])] : [by('rl-trailer', 1, 9, 0), by('rl-trough', -9, 4, 1, floor(hx - f * 9))]));
        mine.lights.push(...[-5, 5].map((q) => ({ ...light(hx, hy + q, hz + 1.5, WARM, 13, 1.2), only }))); if (home.is === 'lake-house') mine.set.push(['e_19_smoke1', hx + 4.25, hy - C, 0, hz + 6.3, only]); if (home.at === 'south' && !mine.drives.length) mine.drives.push({ path: [L([hx - 5, hy]), L([hx + 6, hy])], w: 20, z: [hz, hz] }); }
      if (a.bunker) { const [x, y] = BUNKER[a.bunker]; mine.pieces.push(real('rl-pillbox', x, y, a.bunker === 'south' ? 3 : 1, floor(x), { only }), real('rl-flag', x - 7, y + 3, 0, floor(x - 7), { only })); if (a.bunker === 'south') mine.drives.push(pad(x, y, 11, floor(x))); }
    }
    return {
      box: [77, 78],
      valley: VALLEY,
      falls: [{ c: L([0, 125]), w: 48, h: 36, fall: 10, z: FLOOR - 0.9 }],
      halls: [
        // the balcony behind the waterfall: up from the front tunnel, along the openings, down to the back road
        hall(-119, 36, -113, 47, 0, up, { ...rock, axis: 'y' }), hall(-121, 47, -110, 77, up, up, { ...rock, axis: 'y', h: 5.5 }), hall(-119, 77, -113, 88, up, 0, { ...rock, axis: 'y' }),
        // down under the lake, the hall, and a way up by the north bridge
        hall(-108, 16, -102, 24, 0, 0, rock), hall(-102, 16, -62, 22, 0, LOW, { ...rock, h: 4.2 }), hall(-62, 16, -26, 22, LOW, LOW, deep), hall(-26, 14, 26, 54, LOW, LOW, { ...deep, h: LAKE.hall.h, dress: 'steel', glow: [0.85, 1.15, 1.45] }),
        hall(-20, 54, -15, 64, LOW, -12.7, { ...deep, axis: 'y', h: 4 }), hall(-20, 64, -15, 80, -12.7, FLOOR, { axis: 'y', h: 4, open: true })],
      mouths: [door(-121, 88, -111, 99), ...[50, 59, 68].map((y) => ({ ...door(-110, y, -99, y + 6), window: true }))],
      cliffs: [{ h: 15, outline: [[-126, 39], [-112, 38], [-107.5, 44], [-108.4, 56], [-108.6, 62], [-108.2, 69], [-107.5, 80], [-110, 90], [-122, 92], [-128, 84], [-129, 60]].map(L) }, { h: 8, outline: [[-112, 9], [-98, 8], [-86, 12], [-83, 17], [-85, 23], [-98, 23.5], [-112, 23.5]].map(L) }],
      // level ground: under the small bridge, the house or barn, the bunker
      drives: [{ path: [L([-66, 38]), L([-66, 62])], w: 9, z: [BZ, BZ] }, { path: [L([-52, 78]), L([-40, 78])], w: 20, z: [HZ, HZ] }, pad(-34, 118, 11, floor(-34)), ...mine.drives,
        // a Tiberium tree stands on level ground, not on a slope
        ...Object.values(FIELD).map(([x, y]) => pad(x, y, 7, floor(x))),
        // the way up from the tunnel comes out on level ground (28 Dec, the owner: "this doesn't look correct": a bump of 4 m lay across it)
        { path: [L([-17.5, 67]), L([-17.5, 92])], w: 13, z: [FLOOR, FLOOR] }, { path: [L([-24, N]), L([-10, N])], w: 13, z: [FLOOR, FLOOR] }, { path: [L([-24, S]), L([-10, S])], w: 13, z: [FLOOR, FLOOR] }],
      clear: [{ path: [L([-116, 90]), L([-114, 102]), L([-92, 106])], w: 9 }, { path: [L([-17.5, 78]), L([-20, 90])], w: 9 }, { path: [L([-98, 62]), L([-66, 52]), L([-30, 38])], w: 18 }],
      tracks: [{ kind: 'dirt', path: [[-66, 62], [-60, 86], [-40, 103], [-17, N]].map(L), w: 7, drive: true }, { kind: 'dirt', path: [[-82, 30], [-70, 33], [-66, 41]].map(L), w: 7, drive: true }, { kind: 'dirt', path: [[-72, 32], [-54, -4], [-36, -28], [-17, S]].map(L), w: 7, drive: true }],
      stains: [{ c: L([-68, 108]), r: 20 }, { c: L([-72, -36]), r: 20 }], greens: arrange ? mine.greens : [{ c: L([-72, -36]), r: 9 }],
      pieces: [
        piece('lake-bridge', 0, N, FLOOR), piece('lake-bridge', 0, S, FLOOR), piece('lake-walk', 0, C, FLOOR), piece('stream-bridge', -66, 50, BZ), piece('lake-hall', 0, C, LOW, 0, { under: LOW }),
        ...(arrange ? mine.pieces : [piece('lake-house', -46, 78, HZ, 0, { only: 'west' }), piece('lake-barn', -46, 78, HZ, 0, { only: 'east' })]),
        ...[53, 62, 71].map((y) => real('rl-lightrail', -110.7, y, 3, up, { under: up })),
        ...(arrange ? [] : [real('rl-pillbox', -34, 118, 1), real('rl-flag', -41, 121, 0)]),
        // lights along the roads, floodlights on the bridges' banks
        real('rl-lamp', -61, 66, 1), real('rl-lamp', -72, 36, 3, floor(-72)), real('rl-lamp', -44, 96, 2), real('rl-lamp', -46, -10, 1), real('rl-flood', -28, N + 9, 2, FLOOR), real('rl-flood', -22, S - 9, 0, FLOOR),
        real('rl-boat', -40, 20, 0.3), ...(arrange ? [] : [real('rl-fence', -48, 86.5, 0, HZ, { only: 'west' }), real('rl-campfire', -54, 72, 0, HZ), real('rl-well', -38.5, 82, 0, HZ, { only: 'west' }), real('rl-woodpile', -53, 80, 1, floor(-53), { only: 'west' }), real('rl-trailer', -45, 87, 0, HZ, { only: 'east' }), real('rl-trough', -55, 82, 1, floor(-55), { only: 'east' })]),
      ],
      models: arrange ? mine.models : [...field(-68, 108, () => 'dsp_blu_tib', 17, 14, 0.4), ...field(-72, -36, (i) => (i % 4 === 3 ? 'dsp_ltibquad' : 'dsp_mtibtriple'), 26, 13, 1.1), ['dsp_tibtree2', -72, -36 - C, 40]],
      boulders: [['dsp_rock3', -92, 48 - C, 40], ['dsp_rock5', -90, 75 - C, 200], ['dsp_rock2', -84, 66 - C, 300], ['dsp_rock4', -50, 26 - C, 80], ['dsp_rock3', -42, 58 - C, 150], ['dsp_rock5', -16, -16 - C, 20], ['dsp_rock2', -17, 88 - C, 90]],
      set: [
        // smoke from the chimney of the house, mist where the falls land, on the north one too
        ...(arrange ? mine.set : [['e_19_smoke1', -41.75, 78 - C, 0, HZ + 6.3, 'west']]), ['e_whitesmoke1', -102, 58 - C, 0, -0.6], ['e_whitesmoke1', -102, 66 - C, 0, -0.6], ['e_whitesmoke1', -4, 120 - C, 0, FLOOR - 0.8],
        // the hall under the lake: a pump crew's post between the pillars
        ['dsp_miniconsel', -20, 16.6 - C, 0, LOW], ['dsp_filecablg', -23.5, 16 - C, 0, LOW], ['dsp_compressor', -22, 50 - C, 90, LOW], ['dsp_metdrum01', -24, 46 - C, 10, LOW], ['dsp_metdrum01', -23, 45 - C, 60, LOW], ['dsp_lgtoolbox', -20, 45.5 - C, 20, LOW], ['dsp_srcrate', -5, 50.5 - C, 15, LOW], ['dsp_llongcrate', -5, 17.4 - C, 0, LOW], ['dsp_sandbags', -8, 34 - C, 90, LOW],
        // on the platform in the lake: cover for both teams; on the balcony: a sentry's things
        ['dsp_sandbags', -4, 38 - C, 40, FLOOR + 0.12], ['dsp_sandbags', -4, 30 - C, 320, FLOOR + 0.12], ['dsp_srcrate', -119.5, 49 - C, 10, up], ['dsp_metdrum01', -119.6, 74.5 - C, 0, up],
      ],
      lights: [
        light(-7.5, C, LOW + 1, [0.45, 0.85, 1.3], 15, 1, true), light(-15, C - 9, LOW + 2, WARM, 9, 0.7, true), light(-15, C + 9, LOW + 2, WARM, 9, 0.7, true), light(0, C - 11, LOW + 2, WARM, 9, 0.7, true), light(0, C + 11, LOW + 2, WARM, 9, 0.7, true),
        ...POSTS.bridge.filter(([x]) => x < 0).flatMap(([x, y]) => [N, S].map((q) => light(x - 2, q + y, FLOOR + 1.5, WARM, 16, 1.3))), ...POSTS.walk.filter(([x]) => x < 0).map(([x, y]) => light(x, C + y, FLOOR, WARM, 13, 1.2)), light(0, C, FLOOR + 1, COLD, 32, 1.1),
        ...(arrange ? mine.lights : [light(-68, 108, floor(-68) + 1, BLUE, 27, 1.1, true), light(-72, -36, floor(-72) + 1, GREEN, 27, 1.1, true)]), light(-101, 62, 1, [0.6, 0.85, 1], 24, 0.9), ...(arrange ? [] : [light(-46, 73, HZ + 1.5, WARM, 13, 1.2), light(-46, 83, HZ + 1.5, WARM, 13, 1.2)]), light(0, 118, FLOOR + 2, [0.6, 0.85, 1], 28, 0.9),
      ],
    };
  },
};
