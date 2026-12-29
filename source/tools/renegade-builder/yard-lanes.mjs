// yard-lanes.mjs (27 Dec 2026, the owner: "don't block pathways around the bases tanks can't get around and ensure that the pathway for
// harvesters isn't blocked"). Both teams' bases, with every solid object in them:
//   round     a tank that could drive right round a building when the base was bare still can
//   pockets   no part of the yard a tank could reach is shut off by objects
//   roads     every harvester road and way off a factory pad has room for the vehicle (rules/base-roads.json, or a built map's routes.json)
//   node yard-lanes.mjs <design> [build folder]        exit 0 pass, 1 problems
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { slideOf } from './slide.mjs';
import { heightAt } from './terrain-field.mjs';
import { solids, LIMITS } from './move-check.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { doorWays, inDoorWays } from './base-doors.mjs';
import { drivenLines, hasHarvesterGates, isHarvesterGate } from './harvester-gate.mjs';

const G = 2, HALF = LIMITS.tank / 2 + 0.3, RING = 20, POCKET = 10;   // POCKET in cells of 2 x 2 m
export const ROOM = 4.5;   // from the middle of a harvester's road to anything solid: half a harvester and two metres
const ROADS = JSON.parse(fs.readFileSync(new URL('../../../rules/base-roads.json', import.meta.url)));
const toSeg = ([px, py], [ax, ay], [bx, by]) => { const l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l)) : 0; return Math.hypot(px - ax - (bx - ax) * t, py - ay - (by - ay) * t); };
const ring = ([a, b, c, e]) => [a, b, e, c];
const within = (p, r) => { let on = false; r.forEach(([ax, ay], i) => { const [bx, by] = r[(i + 1) % 4]; if (ay > p[1] !== by > p[1] && p[0] < ax + (bx - ax) * (p[1] - ay) / (by - ay)) on = !on; }); return on; };
const cross = (a, b, c, e) => { const s = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return s(a, b, c) !== s(a, b, e) && s(c, e, a) !== s(c, e, b); };
export function roomOnRoad(points, line) {
  const r = ring(points); let m = 1e9;
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; if (within(a, r) || within(b, r)) return 0; for (let k = 0; k < 4; k++) { const c = r[k], e = r[(k + 1) % 4]; if (cross(a, b, c, e)) return 0; m = Math.min(m, toSeg(a, c, e), toSeg(b, c, e), toSeg(c, a, b)); } }
  return m;
}
// the driven lines of a design, or of a built map. The dock and the pad themselves are inside the building: leave out the first 12 m
export function roadsOf(d, built) {
  const s = slideOf(d), list = built ? built.map((r) => [r.label.split(' (')[0], r.points]) : Object.entries(ROADS).filter(([k]) => k[0] !== '_').flatMap(([k, lines]) => lines.map((l) => [k, l.map(([x, y]) => [x < 0 ? x + s : x - s, y])]));
  // 29 Dec: with a harvester gate nobody drives to the old field; the roads go to the gate, and from the other gate to the new field
  const by = built ? list : hasHarvesterGates(d) || d.harvester_gate ? [...list.filter(([k]) => !/Tiberium/.test(k)), ...drivenLines(d).map((r) => [r.label, r.line])] : list;
  return by.map(([label, l]) => { let far = 0, i = 1; if (/exit/.test(label)) return { label, line: l.slice(-2) }; for (; i < l.length - 1 && far < 12; i++) far += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return { label, line: l.slice(i - 1) }; });
}
const TEAMS = [['GDI', -1, /^GDI_/], ['Nod', 1, /^(Nod_|Hand_)/]];
// what belongs to the place itself and never goes: the fronts of the tunnels, and the barriers that came with the base
export const stays = (m) => /^rl-(conc|brick|timb|blast|rock)-\d+$/i.test(m.model ?? '') || !!(m.group && m.map);
// the bare yard of one team, once. test(shapes) then says what these solid shapes shut off
export function yard(d, [team, side, own]) {
  const pads = (d.terrain.flat ?? []).filter((f) => own.test(f.key)), xs = pads.flatMap((p) => [p.min[0], p.max[0]]), ys = pads.flatMap((p) => [p.min[1], p.max[1]]);
  const x0 = Math.max(-d.extent.x + 14, Math.min(...xs) - 26), x1 = Math.min(d.extent.x - 14, Math.max(...xs) + 26), y0 = Math.min(...ys) - 26, y1 = Math.max(...ys) + 26, nx = Math.floor((x1 - x0) / G) + 1, ny = Math.floor((y1 - y0) / G) + 1;
  const at = (n) => [x0 + (n % nx) * G, y0 + Math.floor(n / nx) * G], z = new Float32Array(nx * ny).map((_, n) => heightAt(d, ...at(n))), bare = new Uint8Array(nx * ny);
  const cover = (to, min, max, test) => { for (let i = Math.max(0, Math.ceil((min[0] - HALF - x0) / G)); i <= Math.min(nx - 1, Math.floor((max[0] + HALF - x0) / G)); i++) for (let j = Math.max(0, Math.ceil((min[1] - HALF - y0) / G)); j <= Math.min(ny - 1, Math.floor((max[1] + HALF - y0) / G)); j++) if (test(at(j * nx + i))) to[j * nx + i] = 1; };
  for (const p of pads) if (!/Airstrip/.test(p.key)) cover(bare, p.min, p.max, () => true);   // a tank drives over the runway
  const grow = (to, shapes) => { for (const q of shapes) { const r = ring(q.points); cover(to, q.min, q.max, (p) => within(p, r) || r.some((c, k) => toSeg(p, c, r[(k + 1) % 4]) < HALF)); } };
  grow(bare, solids(d).filter((q) => stays(q.m)));
  const start = (() => { const c = [side * -(-206 + slideOf(d)) , -83]; let best = -1, m = 1e9; for (let n = 0; n < nx * ny; n++) { if (bare[n]) continue; const p = at(n), q = Math.hypot(p[0] - c[0], p[1] - c[1]); if (q < m) { m = q; best = n; } } return best; })();
  const next = (n, visit) => { const i = n % nx, j = (n - i) / nx; if (i) visit(n - 1); if (i < nx - 1) visit(n + 1); if (j) visit(n - nx); if (j < ny - 1) visit(n + nx); }, ride = (a, b) => Math.abs(z[a] - z[b]) <= G * LIMITS.driveUp;
  const flood = (block) => { const seen = new Uint8Array(nx * ny); let s = start; if (block[s]) { let m = 1e9; for (let n = 0; n < nx * ny; n++) if (!block[n]) { const a = at(n), b = at(start), q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (q < m) { m = q; s = n; } } } const todo = [s]; seen[s] = 1; for (let q = 0; q < todo.length; q++) next(todo[q], (m) => { if (!seen[m] && !block[m] && ride(todo[q], m)) { seen[m] = 1; todo.push(m); } }); return seen; };
  // can a tank go right round this building, never more than RING metres from it? A lap crosses a line from the building outwards once
  const lap = (seen, p) => {
    const c = [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2], close = (n) => { const [x, y] = at(n); return seen[n] && x > p.min[0] - RING && x < p.max[0] + RING && y > p.min[1] - RING && y < p.max[1] + RING; }, turn = (a, b) => { const [ax, ay] = at(a), [bx, by] = at(b); return ax < c[0] || bx < c[0] || (ay < c[1]) === (by < c[1]) ? 0 : ay < c[1] ? 1 : -1; };
    const layer = new Map(); for (let s = 0; s < nx * ny; s++) { if (!close(s) || layer.has(s)) continue; layer.set(s, 0); const todo = [s]; let round = false; for (let q = 0; q < todo.length; q++) next(todo[q], (m) => { if (!close(m) || !ride(todo[q], m)) return; const l = layer.get(todo[q]) + turn(todo[q], m); if (!layer.has(m)) { layer.set(m, l); todo.push(m); } else if (layer.get(m) !== l) round = true; }); if (round) return true; } return false;
  };
  const open = flood(bare), laps = pads.filter((p) => !/Airstrip/.test(p.key) && lap(open, p));
  const test = (shapes) => {
    const block = Uint8Array.from(bare), out = []; grow(block, shapes.filter((q) => !stays(q.m)));
    const now = flood(block); for (const p of laps) if (!lap(now, p)) out.push('a tank can no longer drive round the ' + p.key.replaceAll('_', ' '));
    const seen = new Uint8Array(nx * ny); for (let n = 0; n < nx * ny; n++) { if (seen[n] || !open[n] || block[n] || now[n]) continue; const todo = [n]; seen[n] = 1; for (let q = 0; q < todo.length; q++) next(todo[q], (m) => { if (!seen[m] && open[m] && !block[m] && !now[m]) { seen[m] = 1; todo.push(m); } }); if (todo.length >= POCKET) { const p = at(todo[todo.length >> 1]); out.push(todo.length * G * G + ' square metres of the ' + team + ' yard are shut off from tanks, near ' + p.map(Math.round).join(', ')); } }
    return out;
  };
  return { team, side, laps: laps.map((p) => p.key), test, in: (q) => q.max[0] > x0 && q.min[0] < x1 && q.max[1] > y0 && q.min[1] < y1 };
}
export const yards = (d) => TEAMS.map((t) => yard(d, t));
export function onRoads(shapes, roads) {
  const out = []; for (const { label, line } of roads) for (const q of shapes) { if (/gate/.test(label) && isHarvesterGate(q.m)) continue;   // that road goes through this very gate
    const room = roomOnRoad(q.points, line), need = /exit/.test(label) ? HALF : ROOM; if (room < need) out.push((q.m.model ?? q.m.group) + ' at ' + q.m.at.map(Math.round).join(', ') + ' leaves ' + room.toFixed(1) + ' m beside the road ' + label); } return [...new Set(out)];
}
// puts things into the yards one by one: add(models, pieces) says false, and keeps nothing, if a tank would be shut out or a road narrowed
export function keeper(d) {
  const both = yards(d), roads = roadsOf(d), doors = doorWays(d), had = [];
  return { had, add(models, pieces = []) { const s = solids({ models, extra_models: pieces }); if (!s.length) return true; if (onRoads(s, roads).length || inDoorWays(s, doors).length) return false; const all = [...had, ...s]; if (both.some((y) => s.some(y.in) && y.test(all.filter(y.in)).length)) return false; had.push(...s); return true; } };
}
// the last word on a whole map: what shuts a tank out goes, on both sides alike. A heap goes as one, or its top would hang in the air
export function clearLanes(design) {
  const d = structuredClone(design), k = keeper(d), Y = yards(d), gone = [], drop = new Set();
  const loose = ['models', 'props'].flatMap((l) => (d[l] ?? []).filter((m) => m.at && m.under === undefined && !stays(m)));
  const real = (d.extra_models ?? []).filter((m) => m.real && m.at && m.under === undefined && !stays(m)), rank = (m) => (m.real ? 0 : m.fit ? 1 : m.pocket ? 2 : 3), yardish = (m) => Y.some((y) => y.in({ min: m.at, max: m.at }));
  const list = [...real, ...loose].filter(yardish), seen = new Set(), near = (a, b) => { const l = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]); return !a.real && !b.real && l < 2.4 || l < 12 && !!(a.group_of && a.group_of === b.group_of || a.pocket && b.pocket && a.fit && a.fit === b.fit); },   // a group goes as one, or one piece of it is left standing alone
     twin = (a, b) => (a.model === b.model) && Math.hypot(a.at[0] + b.at[0], a.at[1] - b.at[1]) < 3;
  for (const m of [...list].sort((a, b) => rank(a) - rank(b))) {
    if (seen.has(m)) continue; const unit = [m]; seen.add(m); for (let q = 0; q < unit.length; q++) for (const o of list) if (!seen.has(o) && (near(unit[q], o) || twin(unit[q], o))) { seen.add(o); unit.push(o); }
    if (!k.add(unit.filter((q) => !q.real), unit.filter((q) => q.real))) for (const q of unit) { drop.add(q); gone.push(q.model + ' at ' + q.at.map(Math.round).join(', ')); }
  }
  for (const l of ['models', 'props', 'extra_models']) if (d[l]) d[l] = d[l].filter((m) => !drop.has(m)); return { design: d, gone };
}
export function yardLanes(d, built) {
  const shapes = solids(d), both = yards(d); return { laps: Object.fromEntries(both.map((y) => [y.team, y.laps.length])), problems: [...both.flatMap((y) => y.test(shapes.filter(y.in))), ...onRoads(shapes, roadsOf(d, built))] };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[3], file = dir && path.join(dir, 'routes.json'), r = yardLanes(loadDesignFile(process.argv[2]), file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : undefined);
  console.log('BASE LANES ' + (r.problems.length ? r.problems.length + ' problems' : 'clear') + ': tanks drive right round ' + r.laps.GDI + ' GDI and ' + r.laps.Nod + ' Nod buildings, harvester roads ' + ROOM + ' m clear on each side'); for (const p of r.problems) console.log('FAIL ' + p); process.exit(r.problems.length ? 1 : 0);
}
