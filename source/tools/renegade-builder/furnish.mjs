// furnish.mjs (7 Dec 2026, the owner: things must make sense; a house has the TV, chairs, tables). Puts the room set that matches a
// building onto its real indoor floor: backs against walls, TV facing the couch, doorway and walkway left clear.
// Usage: node furnish.mjs <mission> <model> <room: house|barn|office> <preset name>      stores preset-library/<preset name>.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { walkIn, solidTris, CELL } from './walk-in.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export const SETS = JSON.parse(readFileSync(here('room-sets.json'), 'utf8'));
export const roomFor = (title) => Object.keys(SETS.rooms).find((r) => new RegExp(SETS.rooms[r].match, 'i').test(title)) ?? null;

const PLAYER = 0.35, DOOR = 1.4;
// the floor cells sit on their own grid, so a point is matched to that grid and not to whole multiples of CELL
const grid = (origin) => (x, y) => Math.round((x - origin[0]) / CELL) + ',' + Math.round((y - origin[1]) / CELL);

// floor: [[x, y]] indoor cells on one level, doors: [[x, y]], size: model -> { x: [lo, hi], y: [lo, hi], z: [lo, hi] }
export function arrange(floor, doors, items, size) {
  const key = grid(floor[0]);
  const cells = new Map(floor.map((p) => [key(p[0], p[1]), p])), taken = new Set(), placed = [];
  // the rectangle a model covers when its front points along `face`
  const cover = (model, x, y, face) => {
    const b = size(model), turn = ((face - (SETS.front[model] ?? 0)) % 360 + 360) % 360, c = Math.round(Math.cos(turn * Math.PI / 180)), s = Math.round(Math.sin(turn * Math.PI / 180));
    const w = (c ? b.x[1] - b.x[0] : b.y[1] - b.y[0]) / 2, d = (c ? b.y[1] - b.y[0] : b.x[1] - b.x[0]) / 2;
    const mid = [(b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2], at = [x - (c * mid[0] - s * mid[1]), y - (s * mid[0] + c * mid[1])];
    return { w, d, x, y, at, turn };
  };
  const spots = (r, grow = 0) => {
    const out = [];
    for (let x = r.x - r.w - grow; x <= r.x + r.w + grow + 1e-6; x += CELL / 2) for (let y = r.y - r.d - grow; y <= r.y + r.d + grow + 1e-6; y += CELL / 2) out.push(key(x, y));
    return out;
  };
  const clear = (r, used) => spots(r).every((k) => cells.has(k) && !used.has(k)) && doors.every((d) => Math.hypot(Math.max(Math.abs(d[0] - r.x) - r.w, 0), Math.max(Math.abs(d[1] - r.y) - r.d, 0)) >= DOOR);
  // a player still reaches nearly all of the floor left over
  const walkable = (used) => {
    const blocked = new Set(used);
    const free = [...cells.keys()].filter((k) => !blocked.has(k));
    const start = doors.map((d) => key(d[0], d[1])).find((k) => !blocked.has(k));
    if (!start) return false;
    const seen = new Set([start]), stack = [start];
    while (stack.length) {
      const [i, j] = stack.pop().split(',').map(Number);
      for (const k of [(i + 1) + ',' + j, (i - 1) + ',' + j, i + ',' + (j + 1), i + ',' + (j - 1)]) if (cells.has(k) && !blocked.has(k) && !seen.has(k)) { seen.add(k); stack.push(k); }
    }
    return seen.size >= free.length * 0.9;
  };
  // how much of the strip just behind a piece is not floor, which means wall
  const behind = (r, face) => {
    const f = [Math.round(Math.cos(face * Math.PI / 180)), Math.round(Math.sin(face * Math.PI / 180))];
    const strip = { x: r.x - f[0] * (r.w + CELL), y: r.y - f[1] * (r.d + CELL), w: f[0] ? 0 : r.w, d: f[1] ? 0 : r.d };
    const list = spots(strip);
    return list.filter((k) => !cells.has(k)).length / list.length;
  };
  for (const item of items) {
    let best = null;
    for (const [x, y] of cells.values()) for (const face of [0, 90, 180, 270]) {
      const r = cover(item.model, x, y, face);
      if (!clear(r, taken)) continue;
      const wall = behind(r, face);
      if (item.wall && wall < 0.8) continue;
      const group = [{ model: item.model, r, up: 0 }], used = new Set([...taken, ...spots(r)]);
      let fits = true;
      for (const w of item.with ?? []) {
        const a = face * Math.PI / 180, q = cover(w.model, x + Math.cos(a) * w.ahead, y + Math.sin(a) * w.ahead, w.faceBack ? (face + 180) % 360 : face);
        const stand = w.on ? group.find((g) => g.model === w.on) : null;
        if (!stand && !clear(q, used)) { fits = false; break; }   // a thing standing on another shares its spot
        group.push({ model: w.model, r: q, up: w.up ?? 0 });
        if (!stand) for (const k of spots(q)) used.add(k);
      }
      if (!fits || !walkable(used)) continue;
      // wall pieces go to the most walled spot, free-standing ones to the most open
      const open = spots(r, 1).filter((k) => cells.has(k) && !taken.has(k)).length;
      const score = item.wall ? wall * 100 - open : open;
      if (!best || score > best.score) best = { score, group, used };
    }
    if (!best) continue;
    for (const k of best.used) taken.add(k);
    for (const g of best.group) placed.push({ model: g.model, at: g.r.at, deg: g.r.turn, up: g.up });
  }
  return placed;
}

const propSize = new Map();
export const sizeOf = (model) => {
  if (!propSize.has(model)) {
    const meshes = drawnMeshes(readFileSync(here('../game-data/Archive/always/' + model + '.w3d')));
    const axis = (a) => [Math.min(...meshes.map((m) => m.min[a])), Math.max(...meshes.map((m) => m.max[a]))];
    propSize.set(model, { x: axis(0), y: axis(1), z: axis(2) });
  }
  return propSize.get(model);
};

export function furnish(from, model, room, name) {
  const set = SETS.rooms[room];
  if (!set) throw new Error('rooms: ' + Object.keys(SETS.rooms).join(', '));
  const r = loadMissionModels([{ from, model, at: [0, 0], solid: true }], here('../game-data')), p = r.placements[0];
  const data = r.files.find((f) => f.name.toLowerCase() === p.stem + '.w3d').data;
  const w = walkIn(solidTris(data), p.anchor[2] + p.sink, p.ladders.map((l) => [l.transform[3], l.transform[7], l.transform[11]]));
  if (!w.inside.length || !w.doorAt.length) throw new Error(model + ': no indoor floor a player can walk to');
  const floorZ = Math.min(...w.doorAt.map((d) => d[2]));
  const level = (list) => list.filter((q) => Math.abs(q[2] - floorZ) < 0.25);
  const placed = arrange(level(w.inside), level(w.doorAt), set.items, sizeOf);
  const radius = Math.ceil(Math.hypot(...[0, 1].map((a) => Math.max(...w.inside.map((q) => Math.abs(q[a] - p.anchor[a])))))) + 4;
  const props = placed.map((q) => ({ model: q.model, offset: [0, 1].map((a) => +(q.at[a] - p.anchor[a]).toFixed(2)), deg: q.deg, up: +(floorZ - p.anchor[2] - p.sink + q.up).toFixed(2) }));
  return { preset: { id: name, kind: 'buildings', title: model + ' furnished as ' + room, tags: ['furnished', room], radius, minRadius: radius, parts: [{ from, model, offset: [0, 0], yaw: 0 }], props }, wanted: set.items.length, floor: level(w.inside).length * CELL * CELL, data, anchor: p.anchor, floorZ };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [from, model, room, name] = process.argv.slice(2);
  if (!name) { console.log('usage: node furnish.mjs <mission> <model> <house|barn|office> <preset name>'); process.exit(2); }
  const file = here('preset-library/' + name + '.json');
  if (existsSync(file)) throw new Error(name + ': preset already exists');
  const made = furnish(from, model, room, name);
  writeFileSync(file, JSON.stringify(made.preset, null, 1) + '\n');
  console.log(name + ': ' + made.preset.props.map((q) => q.model).join(' ') + ' (' + made.floor.toFixed(0) + ' m2 floor)');
}
