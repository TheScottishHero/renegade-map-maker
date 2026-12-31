// vaults.mjs (8 Dec 2026, the owner: "3 underground bunkers where it's got a red yellow and green card, each required to open the door").
//   node vaults.mjs add <design> <new design name> [seed=N]      -> a copy of the design with the three bunkers and their cards
// The game does the work itself: its own doors locked to card 1/2/3 (dr_1 green, dr_2 yellow, dr_3 red) and its own card pickups.
// Weapons, beacons, crates and cards come from spawners with our own definitions (5 minute respawn) added to the map's preset file.
// A card's spawner has several spots on both halves of the map and picks one at random each time. NOT yet seen in game.
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { heightAt } from './terrain-field.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { addSpawners } from './ldd-add-spawners.mjs';
import { fields } from './tiberium.mjs';
import { FLOOR, DOOR_Y, ROOM } from './vault-pieces.mjs'; import { openness } from './outline.mjs';

export const RESPAWN = 300;   // seconds
// 31 Dec, the owner: "the keycard should spawn every 3-5 mins on the map and people can fight for it": 4 minutes, up to one more or less, each time at another of its spots
export const CARD = { respawn: 240, vary: 120, first: [45, 60, 75] };
// Which of its spots a card takes: the game looks for the player nearest to the spawner and takes the spot furthest from that player (spawn.cpp, Determine_Spawn_TM).
// So the spawner itself stands on the middle line, which treats both teams alike, and the first card waits until players have left their bases: with nobody on the map it would always lie on the same side
const GAME = fileURLToPath(new URL('../game-data', import.meta.url));
const SPAN = { half: 7, from: -1, to: 27 };       // ground a bunker takes, piece coordinates

// game preset ids
export const ITEMS = {
  'card-green': 81950037, 'card-yellow': 81950038, 'card-red': 81950039,
  volt: 81950071, ramjet: 81950073, railgun: 81950090, 'ion-rifle': 81950084,
  'ion-beacon': 81950063, 'nuke-beacon': 81950106,
};
const CRATE_POOL = [81950115, 'CnC_Ammo_Crate', 81950115];

// where each thing lies in every room (piece coordinates)
export const LOOT = [
  ['volt', -3.6, 23.2], ['ramjet', -1.2, 23.2], ['railgun', 1.2, 23.2], ['ion-rifle', 3.6, 23.2],
  ['nuke-beacon', -3, 20], ['ion-beacon', 3, 20],
  ['crate', -1.8, 17.5], ['crate', 1.8, 17.5], ['crate', 0, 21],
];

// the three bunkers, on the middle line so both teams are the same distance away. out = which way the ramp runs.
const desk = (x, y, deg, sx) => [['dsp_officedesk', x, y, deg], ['dsp_commonitor', x, y, deg, 1.17], ['dsp_deskchair', x + sx, y, deg + (sx > 0 ? 180 : 0)]];
export const VAULTS = {
  green: { title: 'Tiberium lab', card: 1, door: 'DR_1', at: [0, 92], yaw: 0,
    inside: [['dsp_tibvattall', -4, 25.5, 0], ['dsp_tibvattall', 0, 25.5, 0], ['dsp_tibvattall', 4, 25.5, 0], ['dsp_tibmachine', 4.6, 16.5, 0], ...desk(-5, 17, 0, 1.4)],
    outside: [['dsp_co2tank', 4, 2], ['dsp_metdrum01', 4, 4]] },
  yellow: { title: 'Supply depot', card: 2, door: 'DR_2', at: [0, -80], yaw: 2,
    inside: [['dsp_metdrum01', 5.3, 15.6, 0], ['dsp_metdrum01', 5.3, 16.9, 0], ['dsp_metdrum01', 5.3, 18.2, 0], ['dsp_srcrate', -5.2, 15.8, 0], ['dsp_srcrate', -5.2, 17.4, 0], ['dsp_woodpallet', -4.6, 25.2, 0], ['dsp_woodpallet', 4.6, 25.2, 0], ['dsp_srcrate', -0.8, 25.6, 0], ['dsp_srcrate', 0.8, 25.6, 0]],
    outside: [['dsp_srcrate', 4, 2], ['dsp_woodpallet', 4, 4.5]] },
  red: { title: 'Command post', card: 3, door: 'DR_3', at: [0, 14], yaw: 0,
    inside: [['dsp_lockers', -3.1, 25.95, 180], ['dsp_lockers', 0, 25.95, 180], ['dsp_lockers', 3.1, 25.95, 180], ...desk(-5, 17.5, 0, 1.4), ...desk(5, 17.5, 180, -1.4), ['dsp_bunkbeds', -5.2, 22.5, 0], ['dsp_bunkbeds', 5.2, 22.5, 0]],
    outside: [['dsp_metdrum01', 4, 2], ['dsp_srcrate', 4, 4]] },
};

// piece coordinates -> world. yaw 0 = ramp runs north, 2 = south.
export const worldOf = (v, x, y) => (v.yaw === 2 ? [v.at[0] - x, v.at[1] - y] : [v.at[0] + x, v.at[1] + y]);
export const footprintOf = (v) => {
  const a = worldOf(v, -SPAN.half, SPAN.from), b = worldOf(v, SPAN.half, SPAN.to);
  return { min: [Math.min(a[0], b[0]), Math.min(a[1], b[1])], max: [Math.max(a[0], b[0]), Math.max(a[1], b[1])] };
};
// only the ramp cuts the ground (vault-pieces.mjs). The room lies under it, so rock or a hill may stand over the room: open ground is asked for the way in alone
export const entranceOf = (v) => { const a = worldOf(v, -4, -3), b = worldOf(v, 4, 13); return { min: [Math.min(a[0], b[0]), Math.min(a[1], b[1])], max: [Math.max(a[0], b[0]), Math.max(a[1], b[1])] }; };
const inRect = (r, [x, y], m = 0) => x > r.min[0] - m && x < r.max[0] + m && y > r.min[1] - m && y < r.max[1] + m;

const seeded = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// open level ground between the bases: where a card may appear
export function openSpot(d, [x, y]) {
  if (Math.abs(x) < 16 || Math.abs(x) > 190 || Math.abs(y) > 150) return false;
  const p = [x, y], mirrored = [-Math.abs(x), y];
  const hs = [-3, 0, 3].flatMap((i) => [-3, 0, 3].map((j) => heightAt(d, x + i, y + j)));
  const o = d.terrain?.network?.outline; if (Math.max(...hs) - Math.min(...hs) > 0.8 || Math.min(...hs) < -0.3 || (o ? openness(o, x, y) < 4 : Math.abs(heightAt(d, x, y)) > 0.3)) return false;
  const t = d.terrain?.network?.tunnels ?? {}, boxes = [...(t.halls ?? []), ...(t.ramps ?? []), ...(t.caves?.halls ?? []), ...(t.caves?.mouths ?? [])];
  if (boxes.some((b) => inRect(b, mirrored, 4))) return false;
  if ((d.terrain?.flat ?? []).some((f) => inRect(f, p, 3) || inRect(f, mirrored, 3))) return false;
  if (fields(d).some(([fx, fy]) => Math.hypot(x - fx, y - fy) < 30 || Math.hypot(x + fx, y - fy) < 30)) return false;
  const things = [...(d.models ?? []), ...(d.extra_models ?? [])];
  return !things.some((m) => m.at && Math.hypot(m.at[0] - x, m.at[1] - y) < (m.from ? 14 : 4));
}

// three mirrored pairs of spots for each colour, well apart, different every seed
// 31 Dec, the owner: "to allow someone to find it and try get back to the other side of the map": a card never lies near its own door. FAR metres if the map has the room, else as far as it goes
export const FAR = 120;
export function cardSpots(d, seed, doors = {}) {
  const rand = seeded(seed), grid = [];
  for (let x = -188; x <= -18; x += 6) for (let y = -150; y <= 150; y += 6) if (openSpot(d, [x, y]) && openSpot(d, [-x, y])) grid.push([x, y]);
  const used = [], out = {};
  for (const colour of Object.keys(VAULTS)) {
    const mine = [], door = doors[colour], away = (p) => (door ? Math.hypot(p[0] - door[0], p[1] - door[1]) : Infinity), far = grid.map(away).sort((a, b) => b - a), least = Math.min(FAR, far[Math.min(far.length - 1, Math.floor(far.length * 0.35))] ?? 0), ground = grid.filter((p) => away(p) >= least);
    for (let tries = 0; mine.length < 3 && tries < 4000 && ground.length; tries++) {
      const p = ground[Math.floor(rand() * ground.length)];
      const apart = tries < 2000 ? 55 : 25;
      if (mine.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= apart) && used.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= 14)) { mine.push(p); used.push(p); }
    }
    if (mine.length < 3) throw new Error('not enough open ground for the ' + colour + ' card');
    out[colour] = mine.flatMap(([x, y]) => [[x, y], [-x, y]]);
  }
  return out;
}

// empty ground for a bunker: its usual place first, then up and down the middle line, the ramp either way round.
// 31 Dec: the ground had to be flat at height 0 already, and only 5 of 203 maps had that: whoever asked for keycard doors got none. The pad (terrain.flat) levels the ground by itself,
// so what counts is room: no rock wall, road, water or building at the way in, no tunnel where the room goes
export const SPOTS = { green: [92, 70, 58, 112], yellow: [-80, -100, -60, -112], red: [14, -20, 26, -34, 38] };
const ROOMY = { wall: 1.5, road: 1, things: 4, high: 9, edge: 32 };   // metres round the way in to the rock, beside a road, to a thing; high: how tall the hill may be that the pad cuts away
const overlap = (q, r, m = 0) => q.min[0] < r.max[0] + m && q.max[0] > r.min[0] - m && q.min[1] < r.max[1] + m && q.max[1] > r.min[1] - m;
const both = (b) => [b, { min: [-b.max[0], b.min[1]], max: [-b.min[0], b.max[1]] }];
const toLine = (p, line) => Math.min(...line.map((a, i) => { const b = line[i + 1] ?? a, v = [b[0] - a[0], b[1] - a[1]], l = v[0] ** 2 + v[1] ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / l)) : 0; return Math.hypot(p[0] - a[0] - t * v[0], p[1] - a[1] - t * v[1]); }));
export function placeFor(d, colour, taken) {
  const N = d.terrain?.network ?? {}, T = [N.tunnels, N.east?.tunnels].filter(Boolean), Y = d.extent?.y ?? 150;
  const shut = [...T.flatMap((t) => [...(t.halls ?? []), ...(t.ramps ?? []), ...(t.caves?.halls ?? []), ...(t.caves?.mouths ?? [])]), ...(d.landmarks ?? []).filter((l) => l.box).map(({ box: b }) => ({ min: [b[0], b[2]], max: [b[1], b[3]] })), ...(d.terrain?.flat ?? []), ...(d.terrain?.clear_sites ?? []).filter((s) => s.c).map((s) => ({ min: s.c.map((v) => v - (s.r ?? 14)), max: s.c.map((v) => v + (s.r ?? 14)) }))].filter((b) => b.min && b.max).flatMap(both);
  const roads = [N, N.east ?? {}].flatMap((n) => [...(n.tracks ?? []).map((t) => [t.path, (t.w ?? 8) / 2]), ...(n.clear ?? []).filter((t) => t.w).map((t) => [t.path, t.w / 2])]).filter(([p]) => p?.length > 1);
  const mounds = (N.lookouts ?? []).map((l) => ({ min: l.c.map((v) => v - l.r - 5), max: l.c.map((v) => v + l.r + 5) })).flatMap(both), all = []; for (let y = 0; y <= Y - 24; y += 4) all.push(y, -y);
  const home = SPOTS[colour][0], rest = all.sort((a, b) => Math.abs(a - home) - Math.abs(b - home));
  const kept = (d.vault_sites ?? []).find((q) => q.colour === colour), tries = [...(kept ? [[kept.y, kept.yaw]] : []), ...[...SPOTS[colour], ...rest].flatMap((y) => [VAULTS[colour].yaw, 2 - VAULTS[colour].yaw].map((yaw) => [y, yaw]))];
  for (const [y, yaw] of tries) {
    const v = { ...VAULTS[colour], at: [0, y], yaw }, r = footprintOf(v), way = entranceOf(v), over = (box) => Array.from({ length: Math.round((box.max[0] - box.min[0]) / 2) + 1 }, (_, i) => box.min[0] + i * 2).flatMap((x) => Array.from({ length: Math.round((box.max[1] - box.min[1]) / 2) + 1 }, (_, j) => [x, box.min[1] + j * 2]));
    if (Math.max(Math.abs(r.min[1]), Math.abs(r.max[1])) > Y - 12 || taken.some((q) => overlap(q, r, 6)) || shut.some((q) => overlap(q, r, 1)) || mounds.some((q) => overlap(q, way))) continue;
    if ((d.extra_models ?? []).some((m) => m.at && [1, -1].some((s) => inRect(way, [s * m.at[0], m.at[1]], ROOMY.things)))) continue;
    const grid = over(way);
    if (grid.some((p) => heightAt(d, ...p) > (N.outline ? ROOMY.high : 0.3)) || over(r).some((p) => heightAt(d, ...p) < -0.3)) continue;
    if (N.outline && grid.some(([x, yy]) => openness(N.outline, x, yy) < ROOMY.wall)) continue;
    if (roads.some(([path, half]) => grid.some(([x, yy]) => Math.min(toLine([x, yy], path), toLine([-x, yy], path)) < half + ROOMY.road))) continue;
    // the ground as it will be, with the pad in it: the foot of a cliff beside it can still stand in the way in
    if (N.outline) { const q = { ...d, terrain: { ...d.terrain, flat: [...(d.terrain.flat ?? []), { key: 'vault-' + colour, ...way }] } }, hs = grid.map((p) => heightAt(q, ...p)); if (Math.max(...hs) - Math.min(...hs) > 0.25) continue; }
    return { v, r, way };
  }
  throw new Error('no empty ground on the middle line for the ' + colour + ' bunker');
}

// before anything else stands on a new map: three ways in beside the roads on the middle line, with their ground opened (compose.mjs). strokes: the open ways of the map's shape
export function reserveVaults(design, strokes) {
  const d = structuredClone(design), N = d.terrain.network, Y = d.extent.y, lines = strokes.filter((s) => s.path.length > 1), T = N.tunnels ?? {};
  const shut = [...(T.halls ?? []), ...(T.ramps ?? []), ...(T.caves?.halls ?? []), ...(T.caves?.mouths ?? []), ...(d.terrain.flat ?? []), ...(d.terrain.clear_sites ?? []).filter((s) => s.c).map((s) => ({ min: s.c.map((v) => v - (s.r ?? 14)), max: s.c.map((v) => v + (s.r ?? 14)) }))].filter((b) => b.min && b.max).flatMap(both), spots = [];
  for (let y = -Y + 32; y <= Y - 32; y += 3) for (const yaw of [0, 2]) {
    const v = { at: [0, y], yaw }, r = footprintOf(v), way = entranceOf(v), foot = [0, y]; if (Math.max(Math.abs(r.min[1]), Math.abs(r.max[1])) > Y - 14 || Math.max(Math.abs(way.min[1]), Math.abs(way.max[1])) > Y - ROOMY.edge || shut.some((q) => overlap(q, r, 2))) continue;
    const box = [-4, 0, 4].flatMap((x) => [way.min[1], (way.min[1] + way.max[1]) / 2, way.max[1]].map((q) => [x, q])), gap = Math.min(...lines.flatMap((l) => box.flatMap((p) => [toLine(p, l.path), toLine([-p[0], p[1]], l.path)]))); if (gap < 5.5) continue;
    let near = null; for (const l of lines) for (let i = 1; i < l.path.length; i++) for (let t = 0; t <= 1; t += 0.05) { const q = [0, 1].map((k) => l.path[i - 1][k] + (l.path[i][k] - l.path[i - 1][k]) * t), g = Math.hypot(q[0], q[1] - y); if (!near || g < near.g) near = { g, q }; }
    if (near.g < 45) spots.push({ y, yaw, r, way, near, price: near.g });
  }
  let best = null; for (const a of spots) for (const b of spots) if (b.r.min[1] > a.r.max[1] + 4) for (const c of spots) if (c.r.min[1] > b.r.max[1] + 4) { const price = a.price + b.price + c.price - 0.25 * (c.y - a.y); if (!best || price < best.price) best = { price, list: [a, b, c] }; }
  if (!best) return null;
  d.vault_sites = best.list.map((q, i) => ({ colour: ['yellow', 'red', 'green'][i], y: q.y, yaw: q.yaw }));
  for (const q of best.list) { const m = (q.way.min[1] + q.way.max[1]) / 2; (d.terrain.clear_sites ??= []).push({ c: [0, m], r: 10, vault: true }); (N.bays ??= []).push({ path: [[0, m], [0, q.y], q.near.q.map((v) => +v.toFixed(1))], r: 12 });   /* 9 ended a hand's breadth beyond the corners of the way in, and the foot of the rock stood in it */ }
  return d;
}
export const releaseVaults = (d) => ({ ...d, terrain: { ...d.terrain, clear_sites: (d.terrain.clear_sites ?? []).filter((s) => !s.vault) } });

export function addVaults(design, seed = 1) {
  const d = structuredClone(design);
  if (d.vaults) throw new Error('this design already has the bunkers');
  const spots = {}, spans = [], ways = [];
  for (const colour of Object.keys(VAULTS)) { spots[colour] = placeFor(d, colour, spans); spans.push(spots[colour].r); ways.push(spots[colour].way); }
  // loose things standing where a bunker goes are removed
  d.models = (d.models ?? []).filter((m) => !ways.some((r) => inRect(r, m.at, 1)));
  d.terrain.flat = [...(d.terrain.flat ?? []), ...Object.keys(VAULTS).map((k, i) => ({ key: 'vault-' + k, ...ways[i] }))];
  const list = [];
  for (const colour of Object.keys(VAULTS)) {
    const v = spots[colour].v, ground = +heightAt(d, v.at[0], v.at[1]).toFixed(2);
    const mid = worldOf(v, 0, (ROOM.to + 0.4) / 2);   // the model's middle: x symmetric, y from 0 to the back wall
    d.extra_models = [...(d.extra_models ?? []), { from: 'M01', model: 'vault-' + colour, at: mid, yaw: v.yaw, z: +(ground + FLOOR - 0.4).toFixed(2), solid: true, below: true }];
    for (const [model, x, y, deg = 0, up = 0] of v.inside) d.models.push({ model, at: worldOf(v, x, y), deg: (deg + v.yaw * 90) % 360, z: +(ground + FLOOR + up).toFixed(2), under: +(ground + FLOOR + up).toFixed(2), sink: 0 });   // on the steel floor, not bedded 15 cm into it
    // the same things either side of the ramp, so neither team gets more cover
    for (const [model, x, y] of v.outside) for (const sx of [1, -1]) { const at = worldOf(v, x * sx, y); d.models.push({ model, at, deg: 0, z: +heightAt(d, ...at).toFixed(2) }); }
    list.push({ colour, title: v.title, at: v.at, yaw: v.yaw, ground });
  }
  d.vaults = { list, respawn: RESPAWN, seed, cards: cardSpots(d, seed, Object.fromEntries(list.map((q) => [q.colour, q.at]))) };
  return d;
}

// ---- what the builder does with design.vaults
// the three locked doors: the game's own door records (mission M11) moved into place, each with an object number of its own
export function doorStatics(vaults, used = new Set()) {
  const stock = readStatics(fs.readFileSync(GAME + '/mixes/M11__Data/m11.lsd'));
  let next = 9001;
  return vaults.list.map((q) => {
    const v = { ...VAULTS[q.colour], at: q.at, yaw: q.yaw }, s = stock.find((o) => o.name.toUpperCase() === v.door);
    if (!s) throw new Error('door ' + v.door + ' not found in M11');
    const raw = Buffer.from(s.raw), at = raw.indexOf(Buffer.from([0x95, 0x2f, 0xdc, 0x00]));
    if (at < 0 || raw[at + 8] !== 0 || raw[at + 9] !== 4) throw new Error('door record: object number not found');
    while (used.has(next)) next++;
    raw.writeUInt32LE(next++, at + 10);
    const [x, y] = worldOf(v, 0, DOOR_Y), z = q.ground + FLOOR, c = v.yaw === 2 ? -1 : 1;
    return { name: v.door, raw, tRel: s.tRel, transform: [c, 0, 0, x, 0, c, 0, y, 0, 0, 1, z], box: { min: [x - 1.55, y - 0.2, z], max: [x + 1.55, y + 0.2, z + 2.5] } };
  });
}

// spawner definitions of our own: a stock weapon spawner copied with a new number, name, contents and respawn time
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const chunk = (t, body, container = false) => { const h = Buffer.alloc(8); h.writeUInt32LE(t, 0); h.writeUInt32LE((body.length | (container ? 0x80000000 : 0)) >>> 0, 4); return Buffer.concat([h, body]); };
const u32 = (v) => { const x = Buffer.alloc(4); x.writeUInt32LE(v >>> 0); return x; };
const f32 = (v) => { const x = Buffer.alloc(4); x.writeFloatLE(v); return x; };
const micros = (b, k) => { const o = []; for (let q = k.ds; q + 2 <= k.de; q += 2 + b[q + 1]) o.push({ id: b[q], data: b.subarray(q + 2, q + 2 + b[q + 1]) }); return o; };
const join = (list) => Buffer.concat(list.map((m) => Buffer.concat([Buffer.from([m.id, m.data.length]), m.data])));

const TEMPLATE = 82050383, FIRST = 82059001;
let objects = null;
export const definitions = () => {
  if (objects) return objects;
  const b = fs.readFileSync(GAME + '/Archive/always-dbs/objects.ddb');
  const mgr = kids(b, 0, b.length).find((k) => k.t === 0x101), list = kids(b, mgr.ds, mgr.de).find((k) => k.t === 0x101);
  const byId = new Map(), byName = new Map();
  for (const r of kids(b, list.ds, list.de)) {
    const stack = [r];
    while (stack.length) {
      const k = stack.shift();
      if (k.c || k === r) { stack.unshift(...kids(b, k.ds, k.de)); continue; }
      if (k.t !== 0x100) continue;
      const m = micros(b, k), id = m.find((x) => x.id === 1 && x.data.length === 4), name = m.find((x) => x.id === 3);
      if (id && name) { byId.set(id.data.readUInt32LE(0), r); byName.set(name.data.toString('latin1').replace(/\0+$/, ''), id.data.readUInt32LE(0)); break; }
    }
  }
  return (objects = { b, byId, byName });
};

// every spawner the bunkers need: [{ key, id, name, pool:[preset ids] }]
export function spawnerDefs() {
  const { byName } = definitions();
  const idOf = (p) => { if (typeof p === 'number') return p; const id = byName.get(p); if (!id) throw new Error('no game preset ' + p); return id; };
  const keys = [...Object.keys(VAULTS).map((c) => 'card-' + c), 'volt', 'ramjet', 'railgun', 'ion-rifle', 'nuke-beacon', 'ion-beacon', 'crate'];
  return keys.map((key, i) => ({ key, id: FIRST + i, name: 'PW_Vault_' + key.replace(/-/g, '_'), pool: key === 'crate' ? CRATE_POOL.map(idOf) : [ITEMS[key]], ...(key.startsWith('card-') && CARD) }));
}

export function addSpawnerDefs(mapDdb, defs = spawnerDefs(), respawn = RESPAWN) {
  const { b, byId } = definitions(), tpl = byId.get(TEMPLATE);
  if (!tpl) throw new Error('template spawner not found');
  const add = defs.map((def, i) => {
    if (byId.has(def.id)) throw new Error('definition number ' + def.id + ' is already used by the game');
    const parts = kids(b, tpl.ds, tpl.de).map((top) => {
      if (top.t !== 0x100101) return chunk(top.t, u32(0x0b000000 + i * 8), false);
      const pool = def.pool.map((p) => { if (typeof p === 'number') return p; const id = definitions().byName.get(p); if (!id) throw new Error('no game preset ' + p); return id; });
      const inner = kids(b, top.ds, top.de).map((k) => {
        if (k.t === 0x3c704876) {
          return chunk(k.t, Buffer.concat(kids(b, k.ds, k.de).map((leaf) => (leaf.t !== 0x100 ? b.subarray(leaf.p, leaf.de)
            : chunk(0x100, join(micros(b, leaf).map((m) => (m.id === 1 ? { id: 1, data: u32(def.id) } : m.id === 3 ? { id: 3, data: Buffer.from(def.name + '\0', 'latin1') } : m))))))), true);
        }
        if (k.t === 0x3c704877) {
          const m = micros(b, k).filter((q) => q.id !== 1);
          const set = { 5: f32(def.respawn ?? respawn), 8: f32(def.vary ?? 0), 24: Buffer.from([0]), ...(def.off && { 20: Buffer.from([1]) }), ...(def.scripts && { 14: u32(0), 13: f32(0), 21: Buffer.from([0]), 23: Buffer.from([0]) }) }, scripts = (def.scripts ?? []).flatMap(([n, p]) => [{ id: 18, data: Buffer.from(n + '\0', 'latin1') }, { id: 19, data: Buffer.from(p + '\0', 'latin1') }]);
          return chunk(k.t, join([...pool.map((p) => ({ id: 1, data: u32(p) })), ...m.map((q) => (set[q.id] ? { id: q.id, data: set[q.id] } : q)), ...scripts]));
        }
        return b.subarray(k.p, k.de);
      });
      return chunk(top.t, Buffer.concat(inner), true);
    });
    return chunk(tpl.t, Buffer.concat(parts), true);
  });
  const mgr = kids(mapDdb, 0, mapDdb.length).find((k) => k.t === 0x101), list = kids(mapDdb, mgr.ds, mgr.de).find((k) => k.t === 0x101);
  const extra = Buffer.concat(add), out = Buffer.concat([mapDdb.subarray(0, list.de), extra, mapDdb.subarray(list.de)]);
  for (const k of [mgr, list]) { const raw = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((raw & 0x7fffffff) + extra.length) | (raw & 0x80000000)) >>> 0, k.p + 4); }
  return out;
}

// the spawners themselves. zAt(x, y) = ground height of the built map
export function vaultSpawners(vaults, zAt) {
  const defs = new Map(spawnerDefs().map((q) => [q.key, q.id])), items = [];
  const put = (key, pos, points = [pos], first) => items.push({ preset: defs.get(key), node: 1850001 + items.length, pos, points, ...(first && { first }) });
  for (const q of vaults.list) {
    const v = { at: q.at, yaw: q.yaw };
    for (const [key, x, y] of LOOT) put(key, [...worldOf(v, x, y), q.ground + FLOOR + 0.3]);
    const spots = vaults.cards[q.colour].map(([x, y]) => [x, y, zAt(x, y) + 0.3]);
    put('card-' + q.colour, [0, 0, zAt(0, 0) + 0.3], spots, CARD.first[Object.keys(VAULTS).indexOf(q.colour)]);
  }
  return items;
}
export const addVaultSpawners = (ldd, vaults, zAt) => addSpawners(ldd, vaultSpawners(vaults, zAt));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, from, name, ...rest] = process.argv.slice(2);
  const file = (n) => fileURLToPath(new URL('designs/' + n + '.design.json', import.meta.url));
  try {
    if (what !== 'add' || !from || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(name ?? '')) throw new Error('usage: node vaults.mjs add <design> <new design name> [seed=N]');
    if (fs.existsSync(file(name))) throw new Error('design ' + name + ' already exists (use a new name)');
    const seed = Number(rest.find((a) => a.startsWith('seed='))?.slice(5) ?? [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7));
    const d = addVaults(JSON.parse(fs.readFileSync(file(from), 'utf8').replace(/^﻿/, '')), seed);
    d.name = name;
    fs.writeFileSync(file(name), JSON.stringify(d, null, 1));
    console.log('wrote designs/' + name + '.design.json: ' + d.vaults.list.map((q) => q.colour + ' ' + q.title + ' at ' + q.at.join(',')).join('; '));
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
