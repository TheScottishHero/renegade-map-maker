// tunnel-kinds.mjs (27 Dec 2026, the owner: "make better tunnels into the ground / into the walls and have them all join up", "some really locked in cool
// tunnels ... i need to make the sides open in some cases"). Tunnel systems: several passages, ramps and rooms that belong together, each with more
// than one way in. How one is written, so that a new one can be added:
//   hall(x0, y0, x1, y1, z0, z1, more)   a passage or a room. z0 = height of its floor at the low-x (or, along: 'y', the front) end, z1 at the other.
//                                 Two that touch are joined: their floors must be level with each other there. h = headroom.
//     more.open   no roof: a cutting, a sunken court, or a shaft of daylight through the mountain
//     more.sunk   under open ground: floor and headroom together stay at least a metre below it, people walk over the top
//     more.cliff  inside rock with a sheer face (cliffs below), not under a rounded hill
//   door(x0, y0, x1, y1)          ground kept level in front of a way in. Doors side by side along a passage, with a few metres of rock between,
//                                 open its whole side: the rock left standing is its row of pillars
// The front (low y) looks at the field; f turns a system round on the south side of a map. tunnel-join.mjs proves that all of it is joined.
import { putReal } from './real-pieces.mjs';

const system = (site) => {
  const f = /south/.test(site ?? '') ? -1 : 1, Y = (a, b) => (f > 0 ? [a, b] : [-b, -a]);
  const hall = (x0, y0, x1, y1, z0 = 0, z1 = z0, { along = 'x', ...more } = {}) => { const [a, b] = Y(y0, y1); return { kind: 'cave', min: [x0, a], max: [x1, b], z: along === 'y' && f < 0 ? [z1, z0] : [z0, z1], axis: along, h: 6, joined: true, ...more }; };
  const door = (x0, y0, x1, y1) => { const [a, b] = Y(y0, y1); return { kind: 'mouth', min: [x0, a], max: [x1, b] }; };
  const real = (name, x, y, turn = 0, z = 0) => { const p = putReal(name, x, f * y, f > 0 ? turn : 2 - turn, z); return { ...p, under: z }; };
  return { f, hall, door, real, at: (list) => list.map(([x, y]) => [x, f * y]) };
};

export const TUNNEL_KINDS = {
  'cliff gallery': {
    for: 'a road cut into a cliff three metres up, its side open to the field between rock pillars; behind it two passages go down into the rock to a chamber with daylight falling through a shaft',
    numbers: { height: [2, 4, 3], depth: [1, 4, 2] },
    sites: ['north', 'south'],
    make: ({ height: up, depth }, { site, dress = 'mine' } = {}) => {
      const { hall, door, real, at } = system(site), c = { cliff: true, dress }, low = -depth, back = 6 + Math.ceil((up + depth) / 0.32);
      const bays = [-20.5, -9.5, 1.5, 12.5];   // each opening is 8 m wide, with 3 m of rock between
      return {
        box: [50, back + 22],
        halls: [hall(-36, -6, -22, 6, 0, up, c), hall(-22, -6, 22, 6, up, up, { ...c, h: 5.5 }), hall(22, -6, 36, 6, up, 0, c),
          hall(-18, 6, -13, back, up, low, { ...c, along: 'y', h: 4 }), hall(13, 6, 18, back, up, low, { ...c, along: 'y', h: 4 }),
          hall(-5, back + 4, 5, back + 12, low, low, { ...c, open: true }), hall(-18, back, 18, back + 16, low, low, { ...c, h: 6.5, room: true, foot: true })],
        mouths: [door(-48, -6, -36, 6), door(36, -6, 48, 6), ...bays.map((x) => door(x, -21, x + 8, -6))],
        pieces: bays.map((x) => real('rl-lightrail', x + 4, -5.4, 2, up)),
        cliffs: [{ h: 15, outline: at([[-38, -8.5], [-24, -9.5], [-10, -8.5], [4, -9.5], [20, -8.5], [38, -9], [40, 4], [39, back + 8], [30, back + 20], [0, back + 22], [-30, back + 20], [-39, back + 8], [-40, 4]]) }],
      };
    },
  },
  'sunken crossing': {
    for: 'a tank road that dives into the ground, runs under the field through a sunken court open to the sky, and comes up on the far side; a foot passage leads from the court to a buried room and its own way out',
    numbers: { depth: [6, 7, 6] },
    sites: ['north', 'south', 'north middle', 'south middle'],
    make: ({ depth }, { site, dress = 'military' } = {}) => {
      const { hall, door, real } = system(site), low = -depth, c = { dress, sunk: true, h: depth - 1.2 }, run = Math.ceil(depth / 0.36);
      const a = 21, end = a + run, back = 26, out = back + Math.ceil(depth / 0.42);
      return {
        box: [end + 6, out + 4],
        halls: [hall(-end, -6, -a, 6, 0, low, { dress, open: true }), hall(-a, -6, -9, 6, low, low, c), hall(-9, -9, 9, 9, low, low, { dress, open: true }), hall(9, -6, a, 6, low, low, c), hall(a, -6, end, 6, low, 0, { dress, open: true }),
          hall(-2.5, 9, 2.5, 17, low, low, { ...c, h: 4, along: 'y' }), hall(-9, 17, 9, back, low, low, { ...c, h: depth - 1.4, room: true, foot: true }), hall(-2.5, back, 2.5, out, low, 0, { dress, open: true, along: 'y' })],
        mouths: [door(-end - 5, -14, end + 5, out + 4)],
        pieces: [],   // its edge has a wall of its own (way-down.mjs)
      };
    },
  },
  'joined caves': {
    for: 'three ways into one mountain that meet in a deep hall: two for tanks and one for infantry, with a ring of side passages cut into the walls round the hall',
    numbers: { depth: [3, 5, 4], mountain: [11, 15, 13] },
    make: ({ depth, mountain }, { site, dress = 'mine' } = {}) => {
      const { hall, door, at } = system(site), low = -depth, run = Math.ceil(depth / 0.3), a = 16 + run, front = -9 - Math.ceil(depth / 0.34), c = { dress }, foot = { dress, h: 4 };
      return {
        box: [a + 14, 34],
        halls: [hall(-a, -6, -16, 6, 0, low, c), hall(-16, -9, 16, 9, low, low, { ...c, h: 7, room: true }), hall(16, -6, a, 6, low, 0, c),
          hall(-2.5, front, 2.5, -9, 0, low, { ...foot, along: 'y' }),
          hall(-14, 9, -9, 16, low, low, { ...foot, along: 'y' }), hall(-14, 16, 14, 21, low, low, foot), hall(9, 9, 14, 16, low, low, { ...foot, along: 'y' })],
        mouths: [door(-a - 12, -6, -a, 6), door(a, -6, a + 12, 6), door(-2.5, front - 10, 2.5, front)],
        ridges: [{ path: at([[-14, 4], [14, 4]]), r: 34, h: mountain }],
      };
    },
  },
  // 28 Dec (the owner: "Improve the map layouts tunnels etc for tanks learn new things"). tank-study.mjs drove a tank over nine of the game's own maps: their
  // roads are 16 m wide where ours were 10, and two tanks can pass on nine tenths of the way. So here each direction has a road of its own
  'twin tunnel': {
    for: 'two wide tank tunnels side by side through one mountain, a road for each direction; in the middle both open into a court under the sky where a tank can change over or turn back, and two foot passages join them',
    numbers: { depth: [1, 2, 2], mountain: [12, 16, 14] },
    make: ({ depth, mountain }, { site, dress = 'military' } = {}) => {
      const { hall, door, at } = system(site), low = -depth, a = 20 + Math.max(16, Math.ceil(depth / 0.12)), c = { dress }, foot = { dress, h: 4 };
      const road = (y0, y1) => [hall(-a, y0, -20, y1, 0, low, c), hall(-20, y0, 20, y1, low, low, c), hall(20, y0, a, y1, low, 0, c)];
      return {
        box: [a + 14, 36],
        halls: [...road(-6, 6), ...road(18, 30), hall(-7, 6, 7, 18, low, low, { ...c, open: true }), hall(-19, 6, -14, 18, low, low, { ...foot, along: 'y' }), hall(14, 6, 19, 18, low, low, { ...foot, along: 'y' })],
        mouths: [door(-a - 12, -6, -a, 6), door(a, -6, a + 12, 6), door(-a - 12, 18, -a, 30), door(a, 18, a + 12, 30)],
        ridges: [{ path: at([[-25, 12], [25, 12]]), r: 36, h: mountain }],
      };
    },
  },
  // 28 Dec: a crossroads under the mountain. The arms come in at three corners of a ring, like a roundabout, so no gun looks straight through the
  // whole of it; the rock in the middle is a guard post for infantry with a door on each side
  'roundabout tunnel': {
    for: 'an underground crossroads: three tank tunnels (from the base, from the field and from the middle of the map) meet in a wide ring road round a core of rock; daylight falls on one corner and a small guard post with two doors is cut into the core',
    numbers: { depth: [2, 4, 3], mountain: [13, 17, 15] },
    make: ({ depth, mountain }, { site, dress = 'military' } = {}) => {
      const { hall, door, at } = system(site), low = -depth, c = { dress }, foot = { dress, h: 4 };
      return {
        box: [50, 38],
        halls: [hall(-35, -6, -23, 6, 0, low, c), hall(23, 20, 35, 32, low, 0, c), hall(11, -24, 23, -6, 0, low, { ...c, along: 'y' }),   // the three arms (one that runs to the front is 18 m long at least, or it is dressed across the way)
          hall(11, -6, 23, 6, low, low, { ...c, open: true }), hall(-23, -6, 11, 6, low, low, c), hall(-23, 20, 23, 32, low, low, c),   // the ring
          hall(-23, 6, -11, 20, low, low, { ...c, along: 'y' }), hall(11, 6, 23, 20, low, low, { ...c, along: 'y' }),
          hall(-11, 11, -8, 15, low, low, foot), hall(-8, 9, 8, 17, low, low, { ...foot, room: true, foot: true }), hall(8, 11, 11, 15, low, low, foot)],   // the guard post: 16 m long, a shorter room stays empty (fit-out.mjs); its doors at least 3 m deep, or the walking check finds no floor in them
        mouths: [door(-47, -6, -35, 6), door(35, 20, 47, 32), door(11, -36, 23, -24)],
        ridges: [{ path: at([[-22, 13], [22, 13]]), r: 36, h: mountain }],
      };
    },
  },
  // 28 Dec: two levels. The road dives in at the west, turns left twice as it climbs again, and leaves through a cut that crosses over its own roof
  'overpass tunnel': {
    for: 'a road on two levels that passes over itself: a tank tunnel dives deep into the mountain, turns twice, climbs a long ramp and comes out in a narrow cut right over its own roof; a second way in on each level and a guard post between them',
    numbers: { depth: [7, 8, 7.5], mountain: [13, 17, 15] },
    make: ({ depth, mountain }, { site, dress = 'military' } = {}) => {
      const { hall, door, at } = system(site), low = -depth, c = { dress, h: 5.5 }, foot = { dress, h: 4 };
      return {
        box: [50, 40],
        halls: [hall(-36, -2, -12, 10, 0, low, c), hall(-12, -2, 0, 10, low, low, { ...c, sunk: true }), hall(0, -2, 24, 10, low, low, c), hall(24, -2, 36, 34, low, low, { ...c, along: 'y' }), hall(24, -26, 36, -2, 0, low, { ...c, along: 'y' }),   // below; only the piece under the cut is sunk, so that rock stands on both sides of it
          hall(0, 22, 24, 34, 0, low, c),   // the ramp between the two
          hall(-12, 16, 0, 34, 0, 0, { ...c, along: 'y' }), hall(-36, 22, -12, 34, 0, 0, c),   // above; the first is 18 m long, or a post stands in its opening
          hall(8, 10, 12, 13, low, low, { ...foot, along: 'y' }), hall(4, 13, 20, 20, low, low, { ...foot, room: true, foot: true }), hall(20, 14, 24, 19, low, low, foot)],
        mouths: [door(-48, -2, -36, 10), door(-48, 22, -36, 34), door(24, -38, 36, -26), door(-12, -38, 0, 16)],   // the last is the cut over the lower road
        ridges: [{ path: at([[-22, 16], [22, 16]]), r: 36, h: mountain }],
      };
    },
  },
};
