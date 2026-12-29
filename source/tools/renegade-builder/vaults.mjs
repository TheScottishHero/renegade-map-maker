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
import { FLOOR, DOOR_Y, ROOM } from './vault-pieces.mjs';

export const RESPAWN = 300;   // seconds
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
    inside: [['dsp_lockers', -3, 25.9, 0], ['dsp_lockers', 0, 25.9, 0], ['dsp_lockers', 3, 25.9, 0], ...desk(-5, 17.5, 0, 1.4), ...desk(5, 17.5, 180, -1.4), ['dsp_bunkbeds', -5.2, 22.5, 0], ['dsp_bunkbeds', 5.2, 22.5, 0]],
    outside: [['dsp_metdrum01', 4, 2], ['dsp_srcrate', 4, 4]] },
};

// piece coordinates -> world. yaw 0 = ramp runs north, 2 = south.
export const worldOf = (v, x, y) => (v.yaw === 2 ? [v.at[0] - x, v.at[1] - y] : [v.at[0] + x, v.at[1] + y]);
export const footprintOf = (v) => {
  const a = worldOf(v, -SPAN.half, SPAN.from), b = worldOf(v, SPAN.half, SPAN.to);
  return { min: [Math.min(a[0], b[0]), Math.min(a[1], b[1])], max: [Math.max(a[0], b[0]), Math.max(a[1], b[1])] };
};
const inRect = (r, [x, y], m = 0) => x > r.min[0] - m && x < r.max[0] + m && y > r.min[1] - m && y < r.max[1] + m;

const seeded = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// open level ground between the bases: where a card may appear
export function openSpot(d, [x, y]) {
  if (Math.abs(x) < 16 || Math.abs(x) > 190 || Math.abs(y) > 150) return false;
  const p = [x, y], mirrored = [-Math.abs(x), y];
  const hs = [-3, 0, 3].flatMap((i) => [-3, 0, 3].map((j) => heightAt(d, x + i, y + j)));
  if (Math.max(...hs) - Math.min(...hs) > 0.3 || Math.abs(heightAt(d, x, y)) > 0.3) return false;
  const t = d.terrain?.network?.tunnels ?? {}, boxes = [...(t.halls ?? []), ...(t.ramps ?? []), ...(t.caves?.halls ?? []), ...(t.caves?.mouths ?? [])];
  if (boxes.some((b) => inRect(b, mirrored, 4))) return false;
  if ((d.terrain?.flat ?? []).some((f) => inRect(f, p, 3) || inRect(f, mirrored, 3))) return false;
  if (fields(d).some(([fx, fy]) => Math.hypot(x - fx, y - fy) < 30 || Math.hypot(x + fx, y - fy) < 30)) return false;
  const things = [...(d.models ?? []), ...(d.extra_models ?? [])];
  return !things.some((m) => m.at && Math.hypot(m.at[0] - x, m.at[1] - y) < (m.from ? 14 : 4));
}

// three mirrored pairs of spots for each colour, well apart, different every seed
export function cardSpots(d, seed) {
  const rand = seeded(seed), grid = [];
  for (let x = -188; x <= -18; x += 6) for (let y = -150; y <= 150; y += 6) if (openSpot(d, [x, y]) && openSpot(d, [-x, y])) grid.push([x, y]);
  const used = [], out = {};
  for (const colour of Object.keys(VAULTS)) {
    const mine = [];
    for (let tries = 0; mine.length < 3 && tries < 4000 && grid.length; tries++) {
      const p = grid[Math.floor(rand() * grid.length)];
      const apart = tries < 2000 ? 55 : 25;
      if (mine.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= apart) && used.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= 14)) { mine.push(p); used.push(p); }
    }
    if (mine.length < 3) throw new Error('not enough open ground for the ' + colour + ' card');
    out[colour] = mine.flatMap(([x, y]) => [[x, y], [-x, y]]);
  }
  return out;
}

// level, empty ground for a bunker: tries its usual place first, then others up and down the middle line
export const SPOTS = { green: [92, 70, 58, 112], yellow: [-80, -100, -60, -112], red: [14, -20, 26, -34, 38] };
export function placeFor(d, colour, taken) {
  for (const y of SPOTS[colour]) {
    const v = { ...VAULTS[colour], at: [0, y] }, r = footprintOf(v);
    const level = Array.from({ length: 8 }, (_, i) => r.min[0] + i * 2).every((x) => Array.from({ length: 15 }, (_, j) => r.min[1] + j * 2).every((yy) => Math.abs(heightAt(d, x, yy)) <= 0.3));
    const overlaps = (q) => q.min[0] < r.max[0] && q.max[0] > r.min[0] && q.min[1] < r.max[1] && q.max[1] > r.min[1];
    const t = d.terrain?.network?.tunnels ?? {}, boxes = [...(t.halls ?? []), ...(t.ramps ?? []), ...(t.caves?.halls ?? []), ...(t.caves?.mouths ?? [])];
    const mirrored = boxes.flatMap((b) => [b, { min: [-b.max[0], b.min[1]], max: [-b.min[0], b.max[1]] }]);
    if (level && !taken.some(overlaps) && !mirrored.some(overlaps) && !(d.terrain?.flat ?? []).some(overlaps) && !(d.extra_models ?? []).some((m) => inRect(r, m.at, 4))) return { v, r };
  }
  throw new Error('no level, empty ground on the middle line for the ' + colour + ' bunker');
}

export function addVaults(design, seed = 1) {
  const d = structuredClone(design);
  if (d.vaults) throw new Error('this design already has the bunkers');
  const spots = {}, spans = [];
  for (const colour of Object.keys(VAULTS)) { spots[colour] = placeFor(d, colour, spans); spans.push(spots[colour].r); }
  // loose things standing where a bunker goes are removed
  d.models = (d.models ?? []).filter((m) => !spans.some((r) => inRect(r, m.at, 1)));
  d.terrain.flat = [...(d.terrain.flat ?? []), ...Object.keys(VAULTS).map((k, i) => ({ key: 'vault-' + k, ...spans[i] }))];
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
  d.vaults = { list, respawn: RESPAWN, seed, cards: cardSpots(d, seed) };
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
  return keys.map((key, i) => ({ key, id: FIRST + i, name: 'PW_Vault_' + key.replace(/-/g, '_'), pool: key === 'crate' ? CRATE_POOL.map(idOf) : [ITEMS[key]] }));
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
  const put = (key, pos, points = [pos]) => items.push({ preset: defs.get(key), node: 1850001 + items.length, pos, points });
  for (const q of vaults.list) {
    const v = { at: q.at, yaw: q.yaw };
    for (const [key, x, y] of LOOT) put(key, [...worldOf(v, x, y), q.ground + FLOOR + 0.3]);
    const spots = vaults.cards[q.colour].map(([x, y]) => [x, y, zAt(x, y) + 0.3]);
    put('card-' + q.colour, spots[0], spots);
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
