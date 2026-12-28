// deep-kinds.mjs (8 Dec 2026): two more landmark kinds, used by landmarks.mjs.
// 'set' objects stand at a height given here, not on the ground above them: [model, x, y, turn, floor height]
import fs from 'node:fs';
import { DECK, END, HALF, HIGH, CANYON } from './bridge-pieces.mjs';
import { LAKE_DAM } from './dam-pieces.mjs';
import { SHIP } from './ship-pieces.mjs';
import { LAKE_KIND } from './lake-kind.mjs';
import { PAD } from './rocket-pieces.mjs';
import { WONDER } from './wonder-pieces.mjs';
import { WONDER2 } from './wonder-pieces-2.mjs';
import { SINK } from './mission-models.mjs';
import { HALL } from './hall-pieces.mjs';
import { dressProps } from './cave-dress.mjs';
import { HALF as STREET_HALF, HALF_ROAD, PAVEMENT, LAMPS, design } from './city-street.mjs';
import { THINGS } from './entrance-things.mjs';

// an open cave sized like Field's tunnel (about 29 m wide, 8 m high there; 10 m here so the entrance arch fits)
const wonder = (model, P, from = 'M03') => { const up = (P.ramp[0] + P.ramp[1]) / 2, door = (P.door[0] + P.door[1]) / 2, w = P.half; return {
  box: [Math.max(70, P.foot + 34), 39],
  tracks: [{ kind: 'dirt', path: [[-68, 0], [-36, 0], [-w - 1, 0]], w: 9, drive: true }, { kind: 'dirt', path: [[-60, 0], [-P.foot - 11, up], [-P.foot - 1, up]], w: 7, drive: true }, { kind: 'dirt', path: [[-P.foot - 4, 0], [-w - 12, door], [-w - 1, door]], w: 4 }],
  pieces: [{ from, model, at: [0, 0], yaw: 0, z: 0, anchor: [0, 0, 0] }] }; };
export const CAVE = { width: 28, length: 40, height: 11, side: 6.5 };   // arched: 11 m in the middle, 6.5 m at the walls
// what the AI laid out has its way in at -y; in the cave the way in faces the team's own base (-x)
const furnish = (name) => {
  if (!name) return { pieces: [], set: [] };
  const p = JSON.parse(fs.readFileSync(new URL('preset-library/' + name + '.json', import.meta.url), 'utf8'));
  const turn = ([x, y]) => [y, +(-x).toFixed(2)];
  return {
    pieces: p.parts.map((h) => ({ from: h.from, model: h.model, at: turn(h.offset), yaw: ((h.yaw ?? 0) + 3) % 4, z: -(SINK[h.model] ?? 0), under: 0 })),
    set: p.props.map((q) => [q.model, ...turn(q.offset), ((q.deg ?? 0) + 270) % 360, q.up ?? 0]),
  };
};

const CRYSTALS = ['dsp_ltibquad', 'dsp_mtibtriple'];   // one colour in one place (crystal-glow.mjs)

// the defended bridge: at each end a tower hard against each side of the ramp, doors to the own side, and a wall run
// 3.5 m into each tower, so the ramp is the one gateway through the line (the owner: towers at the sides, walls into them)
const TOWER_X = -END + 5, TOWER_Y = HALF + 4.2, WALL_Y = TOWER_Y + 5.7;

// a furnished room (room-lab.mjs) stands against the north wall of a cave, its door to the way through, which stays clear
export const roomInCave = (name, dress) => {
  const p = JSON.parse(fs.readFileSync(new URL('preset-library/' + name + '.json', import.meta.url), 'utf8'));
  const [W, D] = p.size, half = CAVE.width / 2, at = half - D / 2 - 1;
  if (D > 7) throw new Error('a room in a cave is at most 7 m deep, or tanks cannot get past: ' + name);
  const move = ([x, y]) => [x, +(y + at).toFixed(2)];
  const keep = [W / 2 + 1.2, half - D - 2];
  const own = dressProps({ min: [-CAVE.length / 2, -half], max: [CAVE.length / 2, half], dress }).filter(([, x, y]) => !(Math.abs(x) < keep[0] + 1.5 && y > keep[1]));
  return {
    keep,
    pieces: p.parts.map((h) => ({ from: h.from, model: h.model, at: move(h.offset), yaw: h.yaw ?? 0, z: 0, under: 0 })),
    set: [...p.props.map((q) => [q.model, ...move(q.offset), q.deg ?? 0, q.up ?? 0]), ...own],
  };
};

export const DEEP_KINDS = {
  'city street': {
    for: 'a city street like Metropolis: a road with pavements and street lamps between tall lit office blocks, with gaps infantry use and the road open for tanks',
    numbers: {},
    sites: ['north', 'south'],
    make: (numbers, preset = {}) => {
      // a street the local AI laid out (street-lab.mjs), or the plain one
      const laid = preset.street ? design(JSON.parse(fs.readFileSync(new URL('streets/made/' + preset.street + '.json', import.meta.url), 'utf8'))) : {};
      return {
        box: [STREET_HALF + 3, HALF_ROAD + PAVEMENT + 14],
        // level ground under the whole street and its buildings
        drives: [{ path: [[-STREET_HALF - 2, 0], [STREET_HALF + 2, 0]], w: 2 * (HALF_ROAD + PAVEMENT + 12), z: [0, 0] }],
        streets: [{ c: [0, 0], length: 2 * STREET_HALF, ...laid }],
        pieces: (laid.lamps ?? LAMPS).flatMap((x) => [-1, 1].map((s) => ({ from: 'C&C_City', model: 'streetlamp', at: [x, s * (HALF_ROAD + 0.8)], yaw: s > 0 ? 1 : 3, z: 0, under: 0 }))),
        set: [],
      };
    },
  },
  waterfall: {
    for: 'the Fjords look: a tall wet cliff with a waterfall into a shallow pool, and a thick pine wood each side that hides infantry',
    numbers: { height: [28, 36, 32] },
    sites: ['north'],
    make: ({ height }) => ({
      box: [32, 26],
      falls: [{ c: [0, 8], w: 48, h: height, fall: 8 }],
      // fallen rock round the pool
      boulders: [['dsp_rock3', -13, 1, 40], ['dsp_rock5', 13.5, -1, 200], ['dsp_rock3', -11, -7, 110], ['dsp_rock2', 10, -8, 300], ['dsp_rock5', -17, 4, 80], ['dsp_rock3', 18, 3, 150]],
      // the pine is 24 m tall and 17 m wide: a few at the sides, so the fall is seen and tanks can get through
      pieces: [{ from: 'M01', model: 'pine_grn', at: [-27, -4], yaw: 0, z: 0, under: 0 }, { from: 'M01', model: 'pine_grn', at: [-31, -19], yaw: 1, z: 0, under: 0 }, { from: 'M01', model: 'pine_grn', at: [-18, -24], yaw: 2, z: 0, under: 0 }, { from: 'M01', model: 'pine_grn', at: [27, -6], yaw: 3, z: 0, under: 0 }, { from: 'M01', model: 'pine_grn', at: [30, -21], yaw: 0, z: 0, under: 0 }, { from: 'M01', model: 'pine_grn', at: [17, -23], yaw: 1, z: 0, under: 0 }, { from: 'M01', model: 'pine_grn', at: [-30, 12], yaw: 2, z: 0, under: 0 }, { from: 'M01', model: 'pine_grn', at: [30, 11], yaw: 3, z: 0, under: 0 }],
    }),
  },
  'open tunnel': {
    for: 'a very wide cavern tanks can fight in: thick rock pillars to hide behind, roof beams, hanging lamps, green Tiberium ground and a green glow, open wide at both ends',
    numbers: {},
    sites: ['north', 'south'],
    make: (_, preset = {}) => {
      const a = 22, b = 18, h = 10, dress = preset.dress ?? 'tiberium';
      const rect = (kind, x0, x1) => ({ kind, min: [x0, -b], max: [x1, b], h, ...(kind === 'cave' && { arch: 6, cliff: true }) });
      return {
        box: [a + 14, b + 13],
        halls: [{ ...rect('cave', -a, a), portal: true, floor: 'l03_tibgrnd.tga', glow: [0.4, 0.95, 0.42], dress,
          pillars: [[-11, -9, 1.7], [11, -9, 1.7], [-11, 9, 1.7], [11, 9, 1.7], [0, 0, 2.1]],
          beams: [-11, 11], lamps: [[-6, -7], [6, -7], [-6, 7], [6, 7], [-15, 0], [15, 0]],
          // "column": the Fjords cavern - the middle rock becomes a Tiberium column in a pool, with mounds for infantry
          ...(preset.column && { pillars: [[-11, -9, 1.7], [11, -9, 1.7], [-11, 9, 1.7], [11, 9, 1.7]], column: { r: 2.1, pool: 7 }, mounds: [[-16, -13, 1.8, 3.4], [16, -13, 1.8, 3.4], [-16, 13, 1.8, 3.4], [16, 13, 1.8, 3.4], [-4, 11, 1.3, 2.4], [4, 11, 1.3, 2.4]] }) }],
        mouths: [rect('mouth', -a - 10, -a), rect('mouth', a, a + 10)],
        cliffs: [{ h: 13, outline: [[-22, -19], [-17, -27], [-6, -24], [4, -29], [16, -25], [22, -20], [23, -8], [23, 8], [22, 20], [15, 28], [3, 24], [-8, 29], [-18, 25], [-22, 19], [-23, 8], [-23, -8]] }],
        boulders: [['dsp_rock3', -29, -25, 40], ['dsp_rock4', 29, 25, 200]],
        set: [...dressProps({ min: [-a, -b], max: [a, b], dress }, [[-5, -15, 2], [5, 15, 2], [-11, -9, 3], [11, -9, 3], [-11, 9, 3], [11, 9, 3]])],
      };
    },
  },
  'mountain base': {
    for: 'a steel base hall inside a rock mountain: tanks drive in through an arch, girder pillars and Tiberium liquid line the lane, and infantry fight from a raised deck each side',
    numbers: {},
    sites: ['north', 'south'],
    make: () => {
      const a = HALL.length / 2, b = HALL.width / 2, tunnel = 8, h = 14;
      const rect = (kind, x0, x1, half, roof, arch) => ({ kind, min: [x0, -half], max: [x1, half], h: roof, ...(kind === 'cave' && { arch, cliff: true, ...(half < 10 && { dress: 'military' }) }) });
      const piece = (model, x, y) => ({ from: 'M01', model, at: [x, y], yaw: 0, z: 0, under: 0 });
      const out = a + tunnel;
      return {
        box: [out + 14, b + 15],
        halls: [rect('cave', -out, -a, 6, 7.5, 4.5), { ...rect('cave', -a, a, b, 11, 6.5), ends: 'com_wall_pipes.tga' }, rect('cave', a, out, 6, 7.5, 4.5)],
        mouths: [rect('mouth', -out - 10, -out, 6, 7.5), rect('mouth', out, out + 10, 6, 7.5)],
        // stepped rock sides with a rounded crown generated above them
        cliffs: [{ h, outline: [[-28, -9], [-27, -17], [-21, -23], [-11, -21], [-2, -26], [10, -22], [21, -24], [28, -16], [28, -7], [28, 7], [27, 18], [19, 23], [8, 21], [-3, 26], [-14, 22], [-22, 24], [-29, 15], [-28, 8]] }],
        pieces: [{ ...piece('hall-floor', 0, 0), z: 0.08 }, ...[-12, -4, 4, 12].map((x) => piece('girder-frame', x, 0)), piece('side-deck', 0, 13.2), piece('side-deck', 0, -13.2)],
        set: [-1, 1].flatMap((s) => [
          ['dsp_sandbags', -4, s * 11.9, 0, HALL.deck], ['dsp_sandbags', 5, s * 11.9, 0, HALL.deck],
          ['dsp_metdrum01', -7.5, s * 14.4, 30, HALL.deck], ['dsp_metdrum03', 0.5, s * 14.5, 110, HALL.deck], ['dsp_container', 7, s * 14.2, 0, HALL.deck],
        ]),
        boulders: [['dsp_rock3', -35, -12, 40], ['dsp_rock4', 34, 13, 200]],
      };
    },
  },
  'cliff pass': {
    for: 'a rounded rock ridge with ragged faces, an arch through it for tanks, a bunker on top and one ramp up from the own side',
    numbers: { height: [9, 11, 10] },
    sites: ['north', 'south', 'north middle'],
    make: ({ height: h }, preset = {}) => {
      const rect = (kind, x0, x1) => ({ kind, min: [x0, -6], max: [x1, 6], h: h - 2.5, ...(kind === 'cave' && { arch: h - 5.5, cliff: true, dress: preset.dress ?? 'military' }) });
      return {
        box: [38, 30],
        halls: [rect('cave', -8, 8)],
        mouths: [rect('mouth', -18, -8), rect('mouth', 8, 18)],
        // one outline, no right angles: it steps in and out the whole way round
        cliffs: [{ h, outline: [[-8, -25], [2, -27], [11, -21], [8, -13], [9, -6], [9, 6], [12, 13], [7, 20], [10, 25], [0, 28], [-9, 23], [-7, 15], [-10, 6], [-10, -6], [-13, -13], [-8, -19]], ramp: { path: [[-35, 17], [-9.5, 17]], w: 7 } }],
        tracks: [{ kind: 'dirt', path: [[-36, 17], [-7, 17]], w: 6, drive: true }],
        pieces: [{ from: 'M03', model: 'm03-bunker-1', at: [0, -17], yaw: 0, z: h, onHill: true }],
        boulders: [['dsp_rock3', 15, -15, 40], ['dsp_rock4', 14, 18, 200], ['dsp_rock3', -17, -16, 130]],
      };
    },
  },
  'open cave': {
    for: 'a wide, high cave like the one on Field, open at both ends, with a place the local AI built inside it ("inside": a saved cave preset)',
    numbers: { mountain: [13, 16, 14] },
    make: ({ mountain }, preset = {}) => {
      const a = CAVE.length / 2, b = CAVE.width / 2, rect = (kind, x0, x1) => ({ kind, min: [x0, -b], max: [x1, b], h: CAVE.height, ...(kind === 'cave' && { arch: CAVE.side }) });
      const dress = preset.dress ?? 'mine', room = preset.room ? roomInCave(preset.room, dress) : null;
      // a way in the local AI designed (entrance-lab.mjs): its frame in both mouths, its things beside them
      const way = preset.front ? JSON.parse(fs.readFileSync(new URL('entrances/made/' + preset.front + '.json', import.meta.url), 'utf8')) : null;
      const beside = (way?.dress ?? []).flatMap((d, i) => [-1, 1].map((end) => [THINGS[d.thing], end * (a + d.out), d.side === 'left' ? d.off : -d.off, (i * 67) % 360, 0]));
      const inside = !room && preset.inside ? furnish(preset.inside) : null;
      // a wall with a gate across the cave: rock fills the space between its top and the roof (the owner: no gaps over it)
      const gate = inside?.pieces.find((p) => p.model === 'wall-gate');
      return {
        box: [a + 30, b + 14],
        halls: [{ ...rect('cave', -a, a), dress, portal: true, ...(way && { front: way }), ...(room && { keep: room.keep }), ...(gate && { bulkhead: { x: gate.at[0], door: 4, over: 8, wall: 5.5 } }) }],
        // long enough to pass where the mountain over the cave ends, or it comes back up as a bank across the way in
        mouths: [rect('mouth', -a - 24, -a), rect('mouth', a, a + 24)],
        ridges: [{ path: [[-a + 4, 0], [a - 4, 0]], r: b + 12, h: mountain }],
        // an empty cave gets the style's own stores; one the local AI built keeps its floor
        ...(room ? { pieces: room.pieces, set: room.set } : inside ?? { pieces: [], set: dressProps({ min: [-a, -b], max: [a, b], dress }) }),
        ...(beside.length && { boulders: beside.map(([model, x, y, turn]) => [model, x, y, turn]) }),
      };
    },
  },
  'tower bridge': {
    for: 'a defended bridge across the middle: two towers and their walls guard each ramp, the deck looks out from above, and tanks can still pass underneath',
    numbers: {},
    sites: ['north of middle', 'south of middle'],
    make: () => {
      const bridge = DEEP_KINDS.bridge.make(), out = WALL_Y + 5;
      return {
        ...bridge,
        box: [END + 6, out + 3],
        // level ground out to the ends of the walls, so towers and walls stand flat
        drives: [{ ...bridge.drives[0], w: out * 2 + 2 }],
        pieces: [...bridge.pieces, ...[-1, 1].flatMap((s) => [
          { from: 'M06', model: 'gdi-tower', at: [TOWER_X, s * TOWER_Y], yaw: 0 },
          { from: 'M01', model: 'wall-short', at: [TOWER_X, s * WALL_Y], yaw: 1, z: 0 },
        ])],
        // cover outside the wall for the attacker, and behind it for the defender
        set: [...bridge.set, ...[-1, 1].flatMap((s) => [['dsp_sandbags', TOWER_X + 7, s * WALL_Y, 90, 0]])],
      };
    },
  },
  bridge: {
    for: 'a bridge across the middle: each team drives up its own ramp and shoots from the deck, and the way underneath stays open for tanks',
    numbers: {},
    sites: ['north of middle', 'south of middle'],
    make: () => ({
      box: [END + 6, HALF + 5],
      // level ground the whole length, so both ramps start flush
      drives: [{ path: [[-END - 4, 0], [0, 0]], w: HALF * 2 + 2, z: [0, 0] }],
      tracks: [{ kind: 'dirt', path: [[-END - 6, 0], [-END, 0]], w: HALF * 2 - 1, drive: true }],
      pieces: [{ from: 'M03', model: 'tib-bridge', at: [0, 0], yaw: 0, z: 0, anchor: [0, 0, 0] }],
      set: [['dsp_sandbags', -7, HALF - 1.4, 0, DECK], ['dsp_sandbags', -7, -HALF + 1.4, 0, DECK]],
    }),
  },
  'high bridge': {
    for: 'a steel bridge high over the middle between two raised points: each team drives up its own road to it, fights across the deck, and tanks pass far below',
    numbers: {},
    sites: ['north of middle', 'south of middle'],
    make: () => {
      const foot = -22 - 40, path = [[foot, 0], [foot + 32, 0], [-22, 0]], H = HIGH.deck;
      return {
        box: [-foot + 8, 19],
        // lip 0: the top runs on level into the deck. The road below crosses under it
        drives: [{ path, w: 12, z: [0, H, H], lip: 0 }],
        tracks: [{ kind: 'dirt', path, w: 9, drive: true }],
        pieces: [{ from: 'M03', model: 'high-bridge', at: [0, 0], yaw: 0, z: 0, anchor: [0, 0, 0] }],
        set: [['dsp_sandbags', -8, HIGH.half - 1.5, 0, H + 0.1], ['dsp_sandbags', -14, -HIGH.half + 1.5, 0, H + 0.1]],
      };
    },
  },
  'canyon crossing': {
    for: 'an open canyon after Volcano: rock walls both sides, a fitted-out tunnel through each wall that opens into it, stores along its floor, and a steel bridge from one top to the other',
    numbers: {},
    sites: ['north of middle', 'south of middle'],
    make: (_, preset = {}) => {
      const h = CANYON, y = -11, bridge = 13, rect = (kind, x0, x1) => ({ kind, min: [x0, y - 6], max: [x1, y + 6], h: h - 2.5, ...(kind === 'cave' && { arch: h - 5.5, cliff: true, dress: preset.dress ?? 'military' }) });
      return {
        box: [70, 31],
        halls: [rect('cave', -31, -13.5)],
        mouths: [rect('mouth', -41, -31), rect('mouth', -13.5, -3)],
        cliffs: [{ h, outline: [[-29, -24], [-21, -28], [-13, -25], [-11, -18], [-11.5, -5], [-10.5, 3], [-11, 13], [-10.5, 21], [-15, 28], [-24, 26], [-33, 28], [-36, 20], [-34, 13], [-35, 5], [-33, -5], [-33, -17]], ramp: { path: [[-66, bridge], [-34, bridge], [-13, bridge]], w: 10, rise: 32 } }],
        tracks: [{ kind: 'dirt', path: [[-67, bridge], [-24, bridge]], w: 8, drive: true }],
        pieces: [{ from: 'M03', model: 'canyon-bridge', at: [0, bridge], yaw: 0, z: 0, anchor: [0, 0, 0] }],
        // stores against the canyon walls; the lane down the middle and the tunnel mouths stay clear
        models: [['dsp_big_pipes', -6, 1, 90], ['dsp_metdrum01', -6.3, 5, 20], ['dsp_metdrum03', -5.3, 6.4, 80], ['dsp_llongcrate', -6, 22.4, 90], ['dsp_srcrate', -6.2, 18.8, 15]],
        boulders: [['dsp_rock3', -9, -27, 40], ['dsp_rock5', -40, 2, 160]],
        set: [['dsp_sandbags', -7, bridge + HIGH.half - 1.5, 0, h + 0.1], ['dsp_sandbags', -16, bridge - HIGH.half + 1.5, 0, h + 0.1]],
      };
    },
  },
  // 28 Dec: the dam stands at the end of its lake and holds it back. Rock on three sides of the water; each team drives up to the road along the top
  dam: {
    for: 'a concrete dam at the end of its lake: the water stands behind it between the hills, each team drives up to the road along its top, tanks also pass at its dry foot below the spillway, and infantry fight through the machine gallery inside',
    numbers: {},
    sites: ['north of middle', 'south of middle'],
    make: () => {
      const D = LAKE_DAM, y = (D.y[0] + D.y[1]) / 2, h = D.top - 0.1;
      return {
        box: [70, 39],
        cliffs: [{ h: 14, outline: [[-52, 22], [-32, 22], [-31, 30], [-32, 38], [-50, 38]] }, { h: 15, outline: [[-34, 34], [34, 34], [34, 39], [-34, 39]] }, { h: 14, outline: [[52, 22], [32, 22], [31, 30], [32, 38], [50, 38]] }],
        drives: [{ path: [[-68, y - 4], [-36, y], [-D.x + 1, y]], w: 10, z: [0, h, h], lip: 0 }],
        tracks: [{ kind: 'dirt', path: [[-68, y - 4], [-36, y], [-D.x, y]], w: 8, drive: true }, { kind: 'dirt', path: [[-66, -12], [-30, -12], [0, -10]], w: 9, drive: true }],
        clear: [{ path: [[-66, -12], [0, -10]], w: 20 }],
        pieces: [{ from: 'M03', model: 'dam-lake', at: [0, 0], yaw: 0, z: 0, anchor: [0, 0, 0] }],
        // spray where the water lands, tools and stores of the crew in the gallery, sandbags to shoot from on the top
        set: [['e_whitesmoke1', 0, 5, 0, 0.6], ['dsp_filecablg', -11.9, 17.9, 0, 0.1], ['dsp_lgtoolbox', -9, 17.8, 10, 0.1], ['dsp_metdrum01', -11.9, 12.8, 0, 0.1], ['dsp_sandbags', -9, 11.3, 0, D.top], ['dsp_sandbags', -22, 11.3, 0, D.top]],
      };
    },
  },
  'crashed ship': {
    for: 'a crashed starship across the middle, broken in two: tanks drive through the break, infantry fight through the laboratory in its nose, and a wing on each side is a walk up to shoot from',
    numbers: {},
    sites: ['north of middle', 'south of middle'],
    make: () => {
      const y = (SHIP.gap[0] + SHIP.gap[1]) / 2, door = (SHIP.doorY[0] + SHIP.doorY[1]) / 2, f = 0.1;
      return {
        box: [70, 39],
        // the sand it pushed up in front of its nose
        ridges: [{ path: [[-13, -31], [-7, -36], [0, -37]], r: 7, h: 3 }],
        tracks: [{ kind: 'dirt', path: [[-68, y], [-36, y], [-8, y]], w: 9, drive: true }, { kind: 'dirt', path: [[-40, y], [-26, door], [-8, door]], w: 4 }],
        pieces: [{ from: 'M03', model: 'crashed-ship', at: [0, 0], yaw: 0, z: 0, anchor: [0, 0, 0] },
          // torn off on the way down: cover on both sides of the road to the break, never on it
          ...[['hull-shard', -25, -2, 1], ['hull-shard', -33, 24, 0], ['hull-rib', -27, 20, 0], ['hull-rib', -19, -24, 2], ['hull-shard', -44, -4, 0]].map(([model, x, v, yaw]) => ({ from: 'M03', model, at: [x, v], yaw, z: 0, anchor: [0, 0, 0] }))],
        set: [
          // the main room: what they were studying in the middle, benches at the front, cold tubes and lockers along the walls
          ['dsp_blu_tib', -0.7, -11.6, 0, f], ['dsp_miniconsel', -3.4, -6, 0, f], ['dsp_cryobig', -6, -7.2, 90, f], ['dsp_beakerblue', -3, -17.6, 0, 1], ['dsp_beakergrn', -3.5, -17.5, 30, 1], ['dsp_commonitor', -5.4, -17.6, 0, 1], ['dsp_medbox', -6.2, -17.5, 0, 1],
          // the wet room: vats and gas along the outer walls, the way to the break stays free
          ['dsp_tibvat', -5.4, -0.8, 0, f], ['dsp_tibtank', -5.8, 2, 0, f], ['dsp_co2tank', -6.4, -3.8, 0, f], ['dsp_oxygentank', -5.7, -3.9, 40, f],
          // the engine bay
          ['dsp_compressor', -5, 21.8, 90, f], ['dsp_metdrum01', -5.6, 17.6, 0, f], ['dsp_metdrum01', -5.5, 18.6, 50, f], ['dsp_lgtoolbox', -3.6, 22.8, 15, f],
          // all three engines still burn, with smoke over them, and a cut cable sparks in the break
          ['e_19_fire5', -4.6, 28.6, 0, 3], ['e_19_fire5', -0.7, 28.6, 0, 5.5], ['e_19_smoke1', -4.6, 29.6, 0, 4.4], ['e_19_smoke1', -1, 30, 0, 7], ['e_sparks2', -3, 4.6, 0, 5.2],
        ],
      };
    },
  },
  'waterfall lake': LAKE_KIND,
  'launch pad': {
    for: 'a rocket on its launch pad across the middle: tanks drive through the flame trench under it, infantry fight through the control room inside the pad, and ramps go up to the deck',
    numbers: {},
    sites: ['north of middle', 'south of middle'],
    make: () => {
      const up = (PAD.ramp[0] + PAD.ramp[1]) / 2, door = (PAD.doorY[0] + PAD.doorY[1]) / 2, f = 0.1, D = PAD.deck;
      return {
        box: [70, 39],
        tracks: [{ kind: 'dirt', path: [[-68, 0], [-36, 0], [-14, 0]], w: 9, drive: true }, { kind: 'dirt', path: [[-60, 0], [-48, up], [-37, up]], w: 7, drive: true }, { kind: 'dirt', path: [[-40, 0], [-26, door], [-14, door]], w: 4 }],
        pieces: [{ from: 'M03', model: 'launch-pad', at: [0, 0], yaw: 0, z: 0, anchor: [0, 0, 0] }],
        set: [
          ['dsp_miniconsel', -3.4, -12, 0, f], ['dsp_commonitor', -2.2, -15.6, 0, 1], ['dsp_commonitor', -4.4, -15.6, 0, 1], ['dsp_filecablg', -11.3, -15.2, 0, f], ['dsp_lockers', -11.4, -7.4, 90, f],
          ['dsp_metdrum01', -11, -12, 0, D], ['dsp_metdrum01', -10.1, -12.6, 40, D], ['dsp_co2tank', -11.8, -14.5, 0, D], ['dsp_lgtoolbox', -3.4, 10.2, 20, D], ['dsp_sandbags', -10.6, 3.5, 90, D],
          // fuelled and warming up: fire in the engines, steam from the hoses and the tower, smoke over the edge of the hole
          ['e_19_fire5', -1.25, 0, 0, D + 1.5], ['e_19_smoke1', -2.9, 0.6, 0, D + 0.3], ['e_whitesmoke1', -1.4, 7.6, 0, D + 5], ['e_whitesmoke1', -3.4, -2.6, 0, D + 0.2],
        ],
      };
    },
  },
  // 27 Dec: three centrepieces built the same way (wonder-pieces.mjs): the tank road through the middle, a side door to the room, a ramp up
  temple: {
    for: 'a stepped sandstone temple on the middle line: tanks drive through its gate past the guardians, infantry fight in the crypt beside it, two stairs lead to a shrine that looks over both roads',
    numbers: {}, sites: ['north of middle', 'south of middle'],
    make: () => { const P = WONDER.temple, Z = P.top; return { ...wonder('temple', P), lights: [{ at: [8.2, -8.2, Z + 2], colour: [1.5, 0.95, 0.5], reach: 13, power: 0.8 }, { at: [8.2, 6.2, Z + 2], colour: [1.5, 0.95, 0.5], reach: 13, power: 0.8 }, { at: [20, 0, 4], colour: [1.4, 1, 0.6], reach: 17, power: 0.75 }],
      set: [...[-8.2, 8.2].flatMap((x) => [-8.2, 6.2].map((y) => ['e_19_fire2', x, y, 0, Z + 1.35])), ['dsp_sandbags', 12.6, 3, 90, P.deck], ['dsp_sandbags', -12.6, 3, 90, P.deck], ['dsp_srcrate', -11.5, -14.6, 20, 0.1], ['dsp_srcrate', 11.5, -14.6, 70, 0.1], ['dsp_metdrum01', 12.8, -14.4, 0, 0.1], ['dsp_metdrum01', -12.8, -14.4, 0, 0.1]] }; },
  },
  'radio dish': {
    for: 'a giant radio dish on its control building across the middle: tanks drive under it, infantry fight through a room of world maps and consoles, ramps go up to the deck',
    numbers: {}, sites: ['north of middle', 'south of middle'],
    make: () => { const P = WONDER.dish, f = 0.1, D = P.deck; return { ...wonder('radio-dish', P), lights: [{ at: [18, 0, 4], colour: [1.1, 1.2, 1.4], reach: 17, power: 0.75 }, { at: [0, -6, D + 3], colour: [1.1, 1.2, 1.4], reach: 13, power: 0.7 }],
      set: [['dsp_miniconsel', -3.4, -12, 0, f], ['dsp_miniconsel', 3.4, -12, 0, f], ...[-4.4, -2.2, 2.2, 4.4].map((x) => ['dsp_commonitor', x, -15.6, 0, 1]), ['dsp_filecablg', -11.3, -15.2, 0, f], ['dsp_filecablg', 11.3, -15.2, 0, f], ['dsp_lockers', -11.4, -7.4, 90, f], ['dsp_lockers', 11.4, -7.4, 90, f],
        ['dsp_metdrum01', -11, -12, 0, D], ['dsp_metdrum01', 11, -12, 0, D], ['dsp_lgtoolbox', -3.4, -12.2, 20, D], ['dsp_sandbags', -10.6, 3.5, 90, D], ['dsp_sandbags', 10.6, 3.5, 90, D], ['e_whitesmoke1', -7.2, -8, 0, D + 2], ['e_whitesmoke1', 7.2, -8, 0, D + 2]] }; },
  },
  forge: {
    for: 'a working foundry on the middle line: tanks drive through the hall beside a channel of molten metal, infantry hold the gallery above them and the control room under it',
    numbers: {}, sites: ['north of middle', 'south of middle'],
    make: () => { const P = WONDER.forge, f = 0.1; return { ...wonder('forge', P), lights: [{ at: [12, 6, 2], colour: [1.7, 0.8, 0.35], reach: 16, power: 0.85, always: true }, { at: [19, 0, 5], colour: [1.6, 0.9, 0.5], reach: 16, power: 0.7 }],
      set: [['e_19_smoke1', 0, 13, 0, 24], ['e_19_fire5', 0, 9.9, 0, 2.1], ['e_whitesmoke1', -9, 13.4, 0, 9], ['e_whitesmoke1', 9, 13.4, 0, 9],
        ['dsp_miniconsel', -4.4, -12, 0, f], ['dsp_miniconsel', 4.4, -12, 0, f], ['dsp_lockers', -13.6, -15.4, 0, f], ['dsp_lockers', 13.6, -15.4, 0, f], ['dsp_metdrum01', -4.6, 15.4, 0, f], ['dsp_metdrum01', 4.6, 15.4, 0, f], ['dsp_co2tank', -13.6, 15.6, 0, f], ['dsp_co2tank', 13.6, 15.6, 0, f], ['dsp_lgtoolbox', -7, -14.8, 20, P.deck], ['dsp_lgtoolbox', 7, -14.8, 70, P.deck], ['dsp_sandbags', -4, -7, 0, P.deck], ['dsp_sandbags', 4, -7, 0, P.deck]] }; },
  },
  castle: {
    for: 'a stone castle on the middle line: tanks drive through its gate, infantry fight in the undercroft beside it, ramps lead to the battlements and a great hall with stained glass',
    numbers: {}, sites: ['north of middle', 'south of middle'],
    make: () => { const P = WONDER2.castle, D = P.deck, x = P.half + 2.2; return { ...wonder('castle', P), lights: [{ at: [x, -7.6, 2.4], colour: [1.6, 0.95, 0.5], reach: 14, power: 0.85 }, { at: [x, 6.6, 2.4], colour: [1.6, 0.95, 0.5], reach: 14, power: 0.85 }],
      set: [...[-x, x].flatMap((a) => [-7.6, 6.6].map((y) => ['e_19_fire2', a, y, 0, 1.75])), ...[-12.6, 12.6].flatMap((a) => [['dsp_metdrum01', a, -14.8, 0, 0.1], ['dsp_srcrate', a, -8, 20, 0.1], ['dsp_sandbags', a, 2.5, 90, D]]), ['dsp_srcrate', -4, -14.8, 10, D], ['dsp_srcrate', 4, -14.8, 60, D]] }; },
  },
  reactor: {
    for: 'a Tiberium reactor on the middle line: tanks drive under its glowing core, infantry fight for the control room beside the road, ramps lead to the deck round the core',
    numbers: {}, sites: ['north of middle', 'south of middle'],
    make: () => { const P = WONDER2.reactor, D = P.deck, f = 0.1; return { ...wonder('reactor', P), stains: [{ c: [0, 0], r: 24 }], lights: [{ at: [17, 0, 4], colour: [0.55, 1.6, 0.4], reach: 19, power: 0.85, always: true }, { at: [0, -18, 9], colour: [0.55, 1.6, 0.4], reach: 18, power: 0.7, always: true }, { at: [0, 19, 9], colour: [0.55, 1.6, 0.4], reach: 18, power: 0.7, always: true }],
      set: [['e_whitesmoke1', -8, -12.4, 0, D + 6], ['e_whitesmoke1', 8, -12.4, 0, D + 6], ['dsp_miniconsel', -3.4, -12, 0, f], ['dsp_miniconsel', 3.4, -12, 0, f], ...[-4.6, -2.4, 2.4, 4.6].map((x) => ['dsp_commonitor', x, -15.6, 0, 1]), ['dsp_lockers', -11.4, -15, 90, f], ['dsp_lockers', 11.4, -15, 90, f], ['dsp_co2tank', -11.8, -4, 0, D], ['dsp_co2tank', 11.8, -4, 0, D], ['dsp_sandbags', -10.6, 4.5, 90, D], ['dsp_sandbags', 10.6, 4.5, 90, D]] }; },
  },
  station: {
    for: 'a railway station on the middle line: tanks drive down the track under a glass vault past a waiting train, infantry fight through the ticket hall and hold the gallery above it',
    numbers: {}, sites: ['north of middle', 'south of middle'],
    make: () => { const P = WONDER2.station, D = P.deck, f = 0.1; return { ...wonder('station', P, 'M01'), lights: [{ at: [21, 0, 5], colour: [1.5, 1.1, 0.7], reach: 18, power: 0.8 }, { at: [0, -20, 6], colour: [1.5, 1.1, 0.7], reach: 15, power: 0.6 }],
      set: [['e_19_smoke1', 0, 10.8, 0, 4.7], ...[-1, 1].flatMap((s) => [['dsp_srcrate', s * 14.6, 7.6, 10, f], ['dsp_lrcrate', s * 14.4, 14.8, 0, f], ['dsp_metdrum01', s * 4.4, 15.2, 0, f], ['dsp_lockers', s * 13.6, -15.6, 0, f], ['dsp_srcrate', s * 12, -14.8, 30, D], ['dsp_sandbags', s * 4.4, -7, 0, D]])] }; },
  },
  'tiberium cavern': {
    for: 'a roofed cavern under a mountain that tanks drive through, full of glowing Tiberium: a hidden way forward and a place to be ambushed',
    numbers: { length: [24, 32, 28], width: [18, 24, 20], mountain: [9, 14, 11], crystals: [6, 14, 10] },
    make: ({ length: L, width: W, mountain, crystals: n }) => {
      const a = L / 2, b = W / 2, cave = (x0, y0, x1, y1) => ({ kind: 'cave', min: [x0, y0], max: [x1, y1] });
      // crystals along the two side walls, leaving an 8 m lane down the middle for vehicles
      const set = Array.from({ length: n }, (_, i) => {
        const side = i % 2 ? 1 : -1, k = Math.floor(i / 2), per = Math.ceil(n / 2);
        return [CRYSTALS[k % 2], +(-a + 3 + k * (L - 6) / Math.max(per - 1, 1)).toFixed(1), side * +(b - 2.5 - (k % 2) * 1.5).toFixed(1), (i * 67) % 360, 0];
      });
      return {
        box: [a + 34, b + 14],
        halls: [cave(-a - 8, -5, -a, 5), { ...cave(-a, -b, a, b), dress: 'tiberium' }, cave(a, -5, a + 8, 5)],
        mouths: [{ kind: 'mouth', min: [-a - 30, -5], max: [-a - 8, 5] }, { kind: 'mouth', min: [a + 8, -5], max: [a + 30, 5] }],
        ridges: [{ path: [[-a + 2, 0], [a - 2, 0]], r: b + 12, h: mountain }],
        stains: [{ c: [0, 0], r: a }],
        set,
      };
    },
  },
};
