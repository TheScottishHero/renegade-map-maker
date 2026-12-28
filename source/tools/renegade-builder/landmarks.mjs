// landmarks.mjs (8 Dec 2026, the owner: Tiberium craters with ridges and juts, a cave-like way in to harvest, dirt roads up and down,
// tunnels with bends and depth, cliffs with an overlooking bunker, and ideas from the textures and objects).
// A landmark is a saved preset (landmarks/<name>.json): a kind, a site and a few numbers. The code below turns it into ground,
// tunnels, roads and objects, written for the west half and mirrored, so both teams get one.
//   node landmarks.mjs list
//   node landmarks.mjs save <new name> <kind> <site> "<what it is for>" [key=number ...]
//   node landmarks.mjs add <design> <new design> <landmark> [landmark ...]
// "save" and "add" refuse anything that breaks the map rules. None of this has been seen in game.
import { slideOf } from './slide.mjs';
import { realBlocks, realSize } from './real-pieces.mjs';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { drawnMeshes } from './drawn-meshes.mjs';
import { heightAt } from './terrain-field.mjs';
import { DEEP_KINDS } from './deep-kinds.mjs';
import { TUNNEL_KINDS } from './tunnel-kinds.mjs';
import { tunnelsJoin } from './tunnel-join.mjs';
import { SHAPE_KINDS } from './shapes.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
// a flame or a cloud of smoke has no shape to stand on: it starts where it is put
const lift = (model) => /^e_/i.test(model) ? 0 : +(-Math.min(...drawnMeshes(fs.readFileSync(here('../game-data/Archive/always/' + model + '.w3d'))).map((m) => m.min[2]))).toFixed(3);
const at = (angle, r) => [+(r * Math.cos(angle * Math.PI / 180)).toFixed(1), +(r * Math.sin(angle * Math.PI / 180)).toFixed(1)];

// the open places on the base map, west half (x towards -420 is the team's own base)
export const SITES = { north: [-132, 132], 'north middle': [-42, 132], south: [-135, -142], 'south middle': [-40, -140] };   // far enough apart for two big ones

// beside the middle, on the line between the teams (a road here reaches both ways)
export const MIDDLE = { 'north of middle': [0, 62], 'south of middle': [0, -48] };
const CORNERS = Object.keys(SITES);
Object.assign(SITES, MIDDLE, { 'lake valley': [0, 34] });
const LEDGE = { height: [4, 8, 6], width: [10, 14, 12], lip: [0.6, 1.4, 1] };
function ledge(path, z, { width, lip, height }) {
  const xs = path.map((p) => p[0]);
  return {
    box: [Math.max(...xs.map(Math.abs)) + 8, width / 2 + 2.4 + (height + lip) / 1.2 + 2],
    drives: [{ path, w: width, z, lip }],
    tracks: [{ kind: 'dirt', path, w: width - 1, drive: true }],
  };
}

const crystals = (n, inner, outer, trees) => [
  ...Array.from({ length: n }, (_, i) => { const [x, y] = at(i * 360 / n + 17, i % 2 ? outer : inner); return [['dsp_ltibquad', 'dsp_mtibtriple', 'dsp_blu_tib'][i % 3], x, y, (i * 67) % 360]; }),
  ...Array.from({ length: trees }, (_, i) => { const [x, y] = at(i * 360 / Math.max(trees, 1) + 80, inner * 0.55); return ['dsp_tibtree2', x, y, (i * 131) % 360]; }),
];

// a ring of rock round a sunken floor, open towards the angles in `open` (180 = towards the team's own base)
function ring(R, H, open) {
  const arcs = [[]];
  for (let a = 0; a <= 360; a += 15) {
    if (open.some((o) => Math.abs(((a - o + 540) % 360) - 180) < 30)) { if (arcs[arcs.length - 1].length) arcs.push([]); continue; }
    arcs[arcs.length - 1].push(at(a, R));
  }
  return arcs.filter((p) => p.length > 1).map((path) => ({ path, r: 14, h: H }));
}
function crater({ radius: R, rim: H, depth, juts, crystals: n, trees }, open) {
  const floor = Math.min(R * 0.26, R - H / 0.55 - 4);   // level ground left inside the rim's foot
  const clearOfGaps = Array.from({ length: 36 }, (_, i) => i * 10 + 5).filter((a) => open.every((o) => Math.abs(((a - o + 540) % 360) - 180) > 45));
  const spurs = Array.from({ length: juts }, (_, i) => clearOfGaps[Math.floor((i + 0.5) * clearOfGaps.length / juts)]);
  return {
    box: [R + 14, R + 14],
    ridges: [...ring(R, H, open), ...spurs.map((a) => ({ path: [at(a, R - 3), at(a, R * 0.7)], r: 6, h: +(H * 0.45).toFixed(1) }))],
    // a boulder stands out on the floor in front of each spur
    boulders: spurs.map((a, i) => [i % 2 ? 'dsp_rock3' : 'dsp_rock4', ...at(a, R * 0.7 - 8.5), (a + 90) % 360]),
    basins: [{ c: [0, 0], r: R, depth }],
    stains: [{ c: [0, 0], r: R + 14 }],
    models: crystals(n, floor * 0.6, floor, trees),
  };
}

// what each kind is made of, the numbers it takes [lowest, highest, usual] and what it is good for
export const KINDS = {
  'tiberium crater': {
    for: 'an impact crater with a rocky rim, spurs of rock jutting inside and Tiberium crystals on a sunken floor; cover and a fight in the open ground',
    numbers: { radius: [28, 36, 30], rim: [4, 8, 6], depth: [1, 4, 3], juts: [2, 6, 4], crystals: [6, 16, 10], trees: [0, 3, 1] },
    make: (p) => ({ ...crater(p, [180, 0]), greens: [{ c: [0, 0], r: +(p.radius * 0.34).toFixed(1) }] }),
  },
  'harvest crater': {
    for: "the team's own Tiberium field moved into a crater with a rim, so the harvester drives in and out; only at the south site, near the road gate",
    numbers: { radius: [34, 38, 36], rim: [4, 7, 5], depth: [1, 2.5, 2], juts: [2, 4, 3], crystals: [6, 12, 8], trees: [0, 2, 1] },
    sites: ['south'],
    make: (p) => {
      const part = crater(p, [133, 0]);
      // the crystals sit between the field's middle and the rim, clear of where the harvester stops
      return { ...part, models: crystals(p.crystals, p.radius * 0.46, p.radius * 0.55, p.trees), field: { depth: p.depth }, via: [[-232, -84], [-192, -84]] };
    },
  },
  'raised road': {
    for: 'a dirt causeway that climbs, runs high and comes down: tanks get a view and infantry get cover under its sides',
    numbers: { length: [60, 90, 80], height: [3, 6, 5] },
    make: ({ length: L, height: h }) => road([[-L / 2, 0], [-L / 4, 0], [L / 4, 0], [L / 2, 0]], [0, h, h, 0]),
  },
  'sunken road': {
    for: 'a dirt road cut down between banks: a hidden way across open ground, easy to mine and to ambush from above',
    numbers: { length: [60, 90, 80], depth: [3, 6, 4], bank: [2, 6, 4] },
    make: ({ length: L, depth, bank }) => {
      const part = road([[-L / 2, 0], [-L / 4, 0], [L / 4, 0], [L / 2, 0]], [0, -depth, -depth, 0]);
      return { ...part, box: [L / 2 + 8, 26], ridges: [-17, 17].map((y) => ({ path: [[-L / 4, y], [L / 4, y]], r: 11, h: bank })) };
    },
  },
  'rolling road': {
    for: 'a dirt road with a rise, a dip and a rise, bending as it goes, so no one sees its whole length',
    numbers: { length: [80, 100, 90], height: [2, 4, 3], bend: [8, 16, 12] },
    make: ({ length: L, height: h, bend }) => ({ ...road([[-L / 2, 0], [-L / 4, bend], [0, 0], [L / 4, -bend], [L / 2, 0]], [0, h, -h, h, 0]), box: [L / 2 + 8, bend + 18] }),
  },
  'ridge road': {
    for: 'a high road across the middle: each team drives up from its own end and shoots down from the top; a raised lip along both edges stops anyone slipping off, a tank must ram over it',
    numbers: { length: [110, 170, 150], ...LEDGE },
    sites: Object.keys(MIDDLE),
    make: (p) => ledge([[-p.length / 2, 0], [-p.length / 2 + Math.max(24, p.height / 0.28), 0], [0, 0]], [0, p.height, p.height], p),
  },
  'firing ledge': {
    for: "each team's own road up to a high firing deck beside the middle, looking at the enemy side, lipped all round the top; the teams cannot drive into each other's",
    numbers: { length: [55, 85, 70], ...LEDGE },
    sites: Object.keys(MIDDLE),
    make: (p) => ledge([[-26 - p.length, 0], [-26 - p.length + Math.max(24, p.height / 0.28), 0], [-26, 0]], [0, p.height, p.height], p),
  },
  'winding tunnel': {
    for: 'a vehicle-wide tunnel through a mountain that drops, turns twice and climbs out again, so neither end can see the other',
    numbers: { dip: [2, 4, 3], bend: [10, 22, 16], mountain: [8, 14, 11] },
    make: ({ dip, bend, mountain }) => {
      const y0 = -bend / 2, y1 = bend / 2, part = (x0, a, x1, b, z) => ({ kind: 'cave', min: [x0, a], max: [x1, b], ...(z && { z, axis: 'x' }) });
      return {
        box: [46, bend / 2 + 24],
        halls: [part(-30, y0 - 5, -14, y0 + 5, [0, -dip]), part(-14, y0 - 5, -4, y0 + 5, [-dip, -dip]), part(-4, y0 - 5, 6, y1 + 5, [-dip, -dip]),
          part(6, y1 - 5, 14, y1 + 5, [-dip, -dip]), part(14, y1 - 5, 30, y1 + 5, [-dip, 0])],
        mouths: [{ kind: 'mouth', min: [-44, y0 - 5], max: [-30, y0 + 5] }, { kind: 'mouth', min: [30, y1 - 5], max: [44, y1 + 5] }],
        ridges: [{ path: [[-12, y1 + 6], [0, 0], [12, y0 - 6]], r: 22, h: mountain }],
      };
    },
  },
  'cliff overlook': {
    for: 'a high flat-topped rock with a bunker and sandbags looking towards the enemy, one path up from the own side (after Volcano)',
    numbers: { height: [7, 12, 10], top: [10, 13, 11] },
    sites: ['north', 'north middle', 'south'],
    make: ({ height: h, top }) => {
      const reach = top + h / 0.55 + 4;
      return {
        box: [reach + 4, reach],
        lookouts: [{ c: [0, 0], r: top, h, ways: [[-reach, 0]] }],
        pieces: [{ from: 'M03', model: 'm03-bunker-1', at: [2, 0], yaw: 0, z: h, onHill: true }],
        models: [['dsp_sandbags', top - 3.5, -3.5, 0], ['dsp_sandbags', top - 3.5, 3.5, 0], ['dsp_srcrate', -4, 5, 20]],
      };
    },
  },
  'tiberium grove': {
    for: 'Tiberium trees and crystals on stained ground: a landmark in an empty stretch',
    numbers: { radius: [16, 26, 20], crystals: [6, 14, 9], trees: [1, 4, 2] },
    make: ({ radius: R, crystals: n, trees }) => ({ box: [R, R], stains: [{ c: [0, 0], r: R }], greens: [{ c: [0, 0], r: +(R * 0.4).toFixed(1) }], models: crystals(n, R * 0.35, R * 0.62, trees) }),
  },
  'spill site': {
    for: 'a wrecked Tiberium shipment: a container, split drums, spilled Tiberium and warning cones',
    numbers: { radius: [12, 20, 15] },
    make: ({ radius: R }) => ({
      box: [R, R], stains: [{ c: [0, 0], r: R }], greens: [{ c: [3, 0], r: +(R * 0.28).toFixed(1) }],
      models: [['dsp_container', -4, 1, 25], ['dsp_tibspill', 1.5, -1, 0], ['dsp_tibspill', 3.5, 2, 140], ['dsp_metdrum01', 2, 3.5, 0], ['dsp_metdrum01', 4.5, -2.5, 90], ['dsp_metdrum03', 0, -3.5, 40],
        ['dsp_cone', -9, -4, 0], ['dsp_cone', -7, -6, 0], ['dsp_cone', 9, 5, 0], ['dsp_ltibquad', 5, 0.5, 0], ['dsp_mtibtriple', 6, -1.5, 80]],
    }),
  },
  pipeline: {
    for: 'a run of big pipes on stained ground beside a dirt track: long low cover that reads as industry',
    numbers: { length: [24, 48, 34] },
    make: ({ length: L }) => ({
      box: [L / 2 + 8, 16], tracks: [{ kind: 'dirt', path: [[-L / 2 - 6, -6], [L / 2 + 6, -6]], w: 8, drive: true }], stains: [{ c: [0, 0], r: 14 }],
      models: [...Array.from({ length: Math.floor(L / 3.5) }, (_, i) => ['dsp_big_pipes', +(-L / 2 + 2 + i * 3.5).toFixed(1), 2, 0]), ['dsp_metdrum01', -L / 2, 4.5, 0], ['dsp_metdrum03', L / 2, 4.5, 30], ['dsp_cone', 0, -1, 0]],
    }),
  },
  'ruined post': {
    for: 'broken concrete walls, rubble and a campfire where a forward post used to be: cover for infantry',
    numbers: { radius: [10, 16, 12] },
    make: ({ radius: R }) => ({
      box: [R, R], stains: [{ c: [0, 0], r: R }],
      models: [['dsp_concretwal', -5, 5, 0], ['dsp_concretwal', -2.6, 5, 0], ['dsp_concretwal', -6.2, 3.8, 90], ['dsp_concretwal', 5, -4, 90], ['dsp_concretwal', 3.6, -6, 0], ['dsp_firelog', 0, 0, 0],
        ['dsp_sandbags', 6, 3, 0], ['dsp_srcrate', -4, -4, 35], ['dsp_woodpallet', 2, 6, 70], ['dsp_metdrum01', -6.5, -1, 0]],
    }),
  },
  roadblock: {
    for: 'staggered concrete blocks and sandbags across a dirt track: cover for infantry, a slow bend for tanks',
    numbers: { length: [30, 60, 44] },
    make: ({ length: L }) => ({
      box: [L / 2 + 6, 16], tracks: [{ kind: 'dirt', path: [[-L / 2, 0], [L / 2, 0]], w: 9, drive: true }],
      models: [['dsp_concretwal', -6, 4, 90], ['dsp_concretwal', -6, 6.6, 90], ['dsp_concretwal', 6, -4, 90], ['dsp_concretwal', 6, -6.6, 90], ['dsp_sandbags', -8, 7, 0], ['dsp_sandbags', 8, -7, 180], ['dsp_cone', -11, 3, 0], ['dsp_cone', 11, -3, 0]],
    }),
  },
};

// bridge, Tiberium cavern (deep-kinds.mjs) and every saved idea (shapes.mjs)
Object.assign(KINDS, DEEP_KINDS, SHAPE_KINDS, TUNNEL_KINDS);

function road(path, z) {
  const xs = path.map((p) => p[0]), ys = path.map((p) => Math.abs(p[1]));
  return {
    box: [Math.max(...xs) + 8, Math.max(...ys) + 18],
    drives: [{ path, w: 10, z }],
    tracks: [{ kind: 'dirt', path, w: 9, drive: true }],
  };
}

export function check(preset) {
  const kind = KINDS[preset.kind];
  if (!kind) throw new Error('unknown kind ' + preset.kind + ' (' + Object.keys(KINDS).join(', ') + ')');
  const allowed = kind.sites ?? CORNERS;
  if (!allowed.includes(preset.site)) throw new Error(preset.kind + ' goes at: ' + allowed.join(', '));
  const numbers = {};
  for (const [key, [low, high, usual]] of Object.entries(kind.numbers)) {
    const v = preset.numbers?.[key] ?? usual;
    if (!(v >= low && v <= high)) throw new Error(key + ' must be ' + low + ' to ' + high);
    numbers[key] = v;
  }
  for (const key of Object.keys(preset.numbers ?? {})) if (!(key in kind.numbers)) throw new Error(preset.kind + ' has no number called ' + key + ' (' + Object.keys(kind.numbers).join(', ') + ')');
  return numbers;
}

// the ground a landmark takes, west half
// 8 Dec (the owner: a tunnel is part of the side of the map, not a block in the middle). The side hills begin about 188 m out:
// the rock of a tunnel place by a side runs back until the side hill takes over.
export const SIDE_HILL = 200;
const isTunnel = (part) => (part.halls ?? []).some((h) => h.kind === 'cave') && !!(part.cliffs || part.ridges);
export function intoTheSide(part, [, sy]) {
  if (!isTunnel(part) || Math.abs(sy) < 100) return part;
  const s = Math.sign(sy), back = +(s * SIDE_HILL - sy).toFixed(1);   // local y of the side hill
  // loose rocks that stood behind it would now be inside the rock
  const roofed = (part.halls ?? []).filter((h) => h.kind === 'cave'), behind = Math.max(...roofed.map((h) => Math.max(h.min[1] * s, h.max[1] * s)));
  return {
    ...part,
    ...(part.boulders && { boulders: part.boulders.filter(([, , y]) => y * s <= behind) }),
    ...(part.cliffs && { cliffs: part.cliffs.map((c) => {
      const deep = Math.max(...c.outline.map((p) => p[1] * s));
      return { ...c, outline: c.outline.map(([x, y]) => (y * s > deep * 0.5 ? [x, back] : [x, y])) };
    }) }),
    ...(part.ridges && { ridges: [...part.ridges, ...part.ridges.map((r) => ({ ...r, path: [[(r.path[0][0] + r.path.at(-1)[0]) / 2, 0], [(r.path[0][0] + r.path.at(-1)[0]) / 2, back]] }))] }),
  };
}

export function footprint(preset) {
  const [x, y] = SITES[preset.site], [hx, hy] = KINDS[preset.kind].make(check(preset), preset).box;
  return [x - hx, x + hx, y - hy, y + hy];
}
const overlap = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
// ways that must stay as they are: the road gate and the front tunnel
const KEEP = [['the road gate', [-230, -186, -125, -45]], ['the front tunnel', [-218, -108, 16, 44]]];

// trees and bushes do not grow under a roof
export const noTreesUnderRoof = (part) => {
  const roofed = (part.halls ?? []).filter((h) => h.kind === 'cave');
  const under = ([model, x, y]) => /tree|bush|pine/i.test(model) && roofed.some((h) => x > h.min[0] && x < h.max[0] && y > h.min[1] && y < h.max[1]);
  return { ...part, ...(part.set && { set: part.set.filter((p) => !under(p)) }), ...(part.boulders && { boulders: part.boulders.filter((p) => !under(p)) }) };
};

// a loose object on sloping ground: a little into the high side, so no corner hangs over the low one
const seated = (d, p) => { const z = [p.at, ...realBlocks(p).flat()].map(([x, y]) => heightAt(d, x, y)), lo = Math.min(...z); return +(lo + 0.35 * (Math.max(...z) - lo) + realSize(p.model).lo[2]).toFixed(3); };
export function addLandmark(design, preset) {
  const d = structuredClone(design), N = d.terrain.network;
  const kind = KINDS[preset.kind], made = noTreesUnderRoof(kind.make(check(preset), preset)), [sx, sy] = SITES[preset.site], part = intoTheSide(made, [sx, sy]), box = footprint(preset);
  const S = slideOf(d); for (const [name, k] of KEEP) if (overlap(box, name === 'the front tunnel' ? [k[0] + S, k[1] + S / 2, k[2], k[3]] : [k[0] + S, k[1] + S, k[2], k[3]])) throw new Error('it would cover ' + name);
  for (const f of d.terrain.flat) if (!/tib|spawn/.test(f.key) && f.min[0] < 0 && overlap(box, [f.min[0], f.max[0], f.min[1], f.max[1]])) throw new Error('it would cover ' + f.key);
  for (const other of d.landmarks ?? []) if (overlap(box, other.box)) throw new Error('it would overlap ' + other.title);

  const inside = ([x, y], grow = 0) => Math.abs(x) >= -box[1] - grow && Math.abs(x) <= -box[0] + grow && y > box[2] - grow && y < box[3] + grow;
  N.rocks = (N.rocks ?? []).filter((k) => !inside(k.c, 8));
  N.lookouts = (N.lookouts ?? []).filter((k) => !inside(k.c, 8));
  // a tree is wide and the foot of a mountain reaches past its box, so trees are cleared from further out
  d.models = (d.models ?? []).filter((m) => !m.at || !inside(m.at, /pine|tree/i.test(m.model) ? 10 : 4));
  d.props = (d.props ?? []).filter((m) => !m.at || !inside(m.at, 4));
  // a high road takes the whole strip: guns and pickups there would end up on its face
  if (part.set || part.drives?.some((r) => r.lip !== undefined)) d.spawners = (d.spawners ?? []).filter((s) => (s.at[0] === 0 && s.at[1] === 0) || !inside(s.at, 2));

  const move = ([x, y]) => [+(sx + x).toFixed(1), +(sy + y).toFixed(1)];
  const rect = (r) => ({ ...r, min: move(r.min), max: move(r.max) });
  N.ridges = [...(N.ridges ?? []), ...(part.ridges ?? []).map((r) => ({ ...r, path: r.path.map(move) }))];
  N.lookouts.push(...(part.lookouts ?? []).map((l) => ({ ...l, c: move(l.c), ways: l.ways.map(move) })));
  for (const key of ['basins', 'stains', 'greens', 'falls', 'streets']) if (part[key]) N[key] = [...(N[key] ?? []), ...part[key].map((k) => ({ ...k, c: move(k.c) }))];
  for (const key of ['lights', 'clear']) if (part[key]) N[key] = [...(N[key] ?? []), ...part[key].map((k) => (k.path ? { ...k, path: k.path.map(move) } : { ...k, at: [...move(k.at), k.at[2]] }))];
  if (part.valley) N.valley = part.valley;   // in map coordinates: it is as big as the field
  if (part.cliffs) N.cliffs = [...(N.cliffs ?? []), ...part.cliffs.map((c) => ({ ...c, outline: c.outline.map(move), ...(c.ramp && { ramp: { ...c.ramp, path: c.ramp.path.map(move) } }) }))];
  if (part.drives) N.drives = [...(N.drives ?? []), ...part.drives.map((r) => ({ ...r, path: r.path.map(move) }))];
  if (part.tracks) N.tracks = [...(N.tracks ?? []), ...part.tracks.map((r) => ({ ...r, path: r.path.map(move) }))];
  if (part.halls) {
    N.tunnels.caves ??= { h: 6, halls: [], mouths: [] };
    N.tunnels.caves.halls.push(...part.halls.map(rect));
    N.tunnels.caves.mouths.push(...part.mouths.map(rect));
  }
  if (part.field) {
    part.via = part.via.map(([a, b]) => [a + S, b]);
    const [x, y] = [sx, sy];
    d.tiberium = [x, y, -part.field.depth];
    d.tiberium_mirror = true;
    d.terrain.flat = [...d.terrain.flat.filter((f) => f.key !== 'tib'), { key: 'tib', min: [x - 18, y - 18], max: [x + 18, y + 18] }];
    // new harvesters come out of the War Factory and the Airstrip, so those need the way too
    const nod = part.via.map(([a, b]) => [-a, b]);
    d.harvester_via = { GDI_Refinery: part.via, Nod_Refinery: nod, GDI_War_Factory: part.via, Nod_Airstrip: nod };
    // nothing loose left on the harvester's way
    const route = [[-262 + S, -44], ...part.via, [x, y]];
    const onRoute = (m, w) => route.slice(1).some((q, i) => { const p = route[i], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = Math.max(0, Math.min(1, ((-Math.abs(m[0]) - p[0]) * (q[0] - p[0]) + (m[1] - p[1]) * (q[1] - p[1])) / (len * len))); return Math.hypot(-Math.abs(m[0]) - p[0] - (q[0] - p[0]) * t, m[1] - p[1] - (q[1] - p[1]) * t) < w; });
    N.rocks = N.rocks.filter((k) => !onRoute(k.c, 16));
    d.models = d.models.filter((m) => !m.at || !onRoute(m.at, 8));
    N.clear = [...(N.clear ?? []), { path: [...part.via, [x, y]], w: 16 }];
  }
  // objects take their height from the finished ground (a model's z is its height in the world)
  const shaped = structuredClone(d);
  for (const side of [-1, 1]) {
    const place = (x, y) => [+(side * Math.abs(sx + x)).toFixed(1), +(sy + y).toFixed(1)];
    for (const [model, x, y, deg, , only] of [...(part.models ?? []), ...(part.boulders ?? [])]) {
      if (only && (only === 'west') !== side < 0) continue;
      const spot = place(x, y);
      d.models.push({ model, at: spot, deg: side < 0 ? deg : (360 - deg) % 360, z: +(heightAt(shaped, ...spot) + lift(model)).toFixed(3), sink: 0, landmark: true });
    }
    // a piece on the middle line is shared: placed once. A 'turn' piece is turned half round for the other team, not mirrored
    const pieces = (part.pieces ?? []).filter((p) => !(side > 0 && sx + p.at[0] === 0) && !(p.only && (p.only === 'west') !== side < 0));
    d.extra_models = [...(d.extra_models ?? []), ...pieces.map((p) => ({ ...p, at: place(...p.at), yaw: side < 0 ? p.yaw : part.turn ? (p.yaw + 2) % 4 : ((/tower/.test(p.model) ? 6 : 4) - p.yaw) % 4, solid: true })).map(({ seat, ...p }) => (seat ? { ...p, z: seated(shaped, p) } : p))];
    // objects at a set height (on a deck, on a cave floor): the ground above them says nothing about where they stand
    for (const [model, x, y, deg, z, only] of part.set ?? []) {
      if (only && (only === 'west') !== side < 0) continue;
      const turned = part.turn && side > 0, east = side > 0;
      const spot = [+(side * Math.abs(sx) + (east ? -x : x)).toFixed(1), +(sy + (turned ? -y : y)).toFixed(1)];
      d.models.push({ model, at: spot, deg: turned ? (deg + 180) % 360 : east ? (360 - deg) % 360 : deg, z: +(z + lift(model)).toFixed(3), sink: 0, under: z, landmark: true });   // under = its own floor, for the checks
    }
  }
  d.landmarks = [...(d.landmarks ?? []), { title: preset.title, kind: preset.kind, site: preset.site, box }];
  return d;
}

// what a landmark must still be after it is on a map: roads drivable, tunnels joined end to end
export function landmarkProblems(d) {
  const out = [], N = d.terrain.network;
  for (const road of N.drives ?? []) for (const side of [-1, 1]) {
    for (let i = 0; i + 1 < road.path.length; i++) {
      const [ax, ay] = road.path[i], [bx, by] = road.path[i + 1], len = Math.hypot(bx - ax, by - ay), n = Math.ceil(len / 4);
      for (let s = 0; s < n; s++) {
        const p = (k) => heightAt(d, side * Math.abs(ax + (bx - ax) * k / n), ay + (by - ay) * k / n);
        if (Math.abs(p(s + 1) - p(s)) / (len / n) > 0.5) out.push('road too steep to drive');
      }
    }
  }
  for (const side of N.east ? [-1, 1] : [-1]) out.push(...tunnelsJoin(d, side).problems);
  return [...new Set(out)];
}

// put it at its own site, or if that is taken at another it is allowed at
export function addWhereFree(design, p) {
  let why;
  for (const site of [p.site, ...(KINDS[p.kind]?.sites ?? CORNERS).filter((s) => s !== p.site)]) {
    try {
      const d = addLandmark(design, { ...p, site });
      if (!landmarkProblems(d).length) return d;
    } catch (e) { why ??= e; }
  }
  throw why ?? new Error('no site for ' + p.title);
}

// 25 Dec 2026: the design studio's own catalogue (AI/presets/places.json) is offered beside the saved landmarks. byTask keeps its
// entries out of the random picks and the old planner's menu, which only use places the owner has looked at.
const STUDIO = fileURLToPath(new URL('../../../presets/places.json', import.meta.url));
const studio = () => (fs.existsSync(STUDIO) ? Object.entries(read(STUDIO).places).map(([name, p]) => ({ name, ...p, byTask: 'studio' })) : []);
const saved = () => (fs.existsSync(here('landmarks')) ? fs.readdirSync(here('landmarks')).filter((f) => f.endsWith('.json')).map((f) => ({ name: f.slice(0, -5), ...read(here('landmarks/' + f)) })) : []);
export const presets = () => [...saved(), ...studio()];
export const preset = (name) => { const p = presets().find((q) => q.name === name); if (!p) throw new Error('no landmark called ' + name + ' (' + presets().map((q) => q.name).join(', ') + ')'); return p; };

export const describeAll = () => ['Kinds (numbers: lowest-highest, usual):', ...Object.entries(KINDS).map(([k, v]) => '- ' + k + ': ' + v.for + '. ' + Object.entries(v.numbers).map(([n, [a, b, c]]) => n + ' ' + a + '-' + b + ' (' + c + ')').join(', ') + (v.sites ? '. site: ' + v.sites.join(', ') : '')),
  'Sites: ' + Object.keys(SITES).join(', '), 'Saved landmarks:', ...presets().map((p) => '- ' + p.name + ' (' + p.kind + ', ' + p.site + '): ' + p.use)].join('\n');

// (not a top-level await: vary-map imports this file, and waiting for it here would never finish)
async function main() {
  const [what, ...rest] = process.argv.slice(2);
  const design = (n) => here('designs/' + n + '.design.json'), good = (n) => /^[a-z0-9][a-z0-9-]{0,39}$/.test(n ?? '');
  const { problems, BASE } = await import('./vary-map.mjs');
  const { shape } = await import('./base-shape.mjs');
  const trial = (p) => {
    const d = addLandmark(shape(read(design(BASE))).design, p);
    return [...problems(d), ...landmarkProblems(d)];
  };
  try {
    if (what === 'list') console.log(describeAll());
    else if (what === 'save') {
      const [name, kind, site, use, ...numbers] = rest;
      if (!good(name) || !use) throw new Error('usage: node landmarks.mjs save <new name> <kind> <site> "<what it is for>" [key=number ...]');
      if (fs.existsSync(here('landmarks/' + name + '.json'))) throw new Error('landmark ' + name + ' already exists (use a new name)');
      const p = { title: name.replace(/-/g, ' '), kind, site, use: use.slice(0, 200), numbers: Object.fromEntries(numbers.map((n) => { const [k, v] = n.split('='); return [k, Number(v)]; })) };
      check(p);
      const bad = trial(p);
      if (bad.length) throw new Error('refused: ' + bad.join('; '));
      fs.mkdirSync(here('landmarks'), { recursive: true });
      fs.writeFileSync(here('landmarks/' + name + '.json'), JSON.stringify(p, null, 1));
      console.log('saved landmark ' + name);
    } else if (what === 'add') {
      const [from, name, ...wanted] = rest;
      if (!good(from) || !good(name) || !wanted.length) throw new Error('usage: node landmarks.mjs add <design> <new design> <landmark> ...');
      if (fs.existsSync(design(name))) throw new Error('design ' + name + ' already exists (use a new name)');
      let d = read(design(from));
      for (const w of wanted) d = addLandmark(d, preset(w));
      const bad = [...problems(d), ...landmarkProblems(d)];
      if (bad.length) throw new Error('refused: ' + bad.join('; '));
      d.name = name;
      fs.writeFileSync(design(name), JSON.stringify(d, null, 1));
      console.log('wrote designs/' + name + '.design.json with ' + wanted.join(', '));
    } else throw new Error('list, save or add');
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
