// teleporters.mjs (29 Dec 2026): when a map gets teleporters, and where they stand. How they work in the game: ../renegade-builder/telepads.mjs.
// Each team's half has one pair: a pad outside its own gate and a pad far off, near the middle. It saves the long walk to the far flank. Nobody comes out inside a base,
// and both halves get the same at the same distances. Anybody may use any pad, so a pad left alone is also a way for the enemy to come close to your gate.
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { openness } from '../renegade-builder/outline.mjs';
import { putReal, realBox } from '../renegade-builder/real-pieces.mjs';
import { solids } from '../renegade-builder/move-check.mjs';
import { onRoads, roadsOf, yards } from '../renegade-builder/yard-lanes.mjs';
import { doorWays, inDoorWays } from '../renegade-builder/base-doors.mjs';
import { SOUNDS } from '../renegade-builder/sounds.mjs';
import { PAD, padOf } from '../renegade-builder/telepads.mjs';
import { PLANT } from './repair.mjs';
import { twin, under } from './realism.mjs';
import { reaches } from './field-dress.mjs';

export { TELEPORT, wantsTeleporters, waysIn } from './teleport-words.mjs';
// these stand beside the ground they name, or under it: what they put on it counts as things. Every other big place keeps its whole plot
const OPEN = /cave|cavern|mine|pass$|overlook|ridge|grove|raised road|ruined post|roadblock|winding tunnel|pipeline|mountain base/;
export const RULE = { apart: 110, road: 6.5, cliff: 5, tilt: 0.45, step: 0.5, gates: [[-132, -83], [-240, 112]], fromBase: 12 };

const seg = (p, a, b) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l)) : 0; return Math.hypot(p[0] - a[0] - (b[0] - a[0]) * t, p[1] - a[1] - (b[1] - a[1]) * t); };
const far = (p, path) => Math.min(...path.slice(1).map((q, i) => seg(p, path[i], q)), 1e9);
export const inBase = (x, y, g = 0) => Math.abs(x) > 138 - g && Math.abs(y) < 120 + g;

// what is asked of a spot. The answer of why(pad) is '' when a pad can stand there, or what is in its way
export function ground(d) {
  const N = d.terrain.network, H = d.harvester_gate;   // H: where harvesters turn round nothing else is put (30 Dec: a teleporter for soldiers stood there)
  const things = [...solids(d).map((q) => [q.min[0], q.max[0], q.min[1], q.max[1]]), ...(d.models ?? []).filter((m) => m.at && m.under === undefined && !PLANT.test(m.model ?? '')).map((m) => [m.at[0], m.at[0], m.at[1], m.at[1]]), ...(d.extra_models ?? []).filter((m) => m.at && m.under === undefined && !m.real).map((m) => [m.at[0] - 5, m.at[0] + 5, m.at[1] - 5, m.at[1] + 5]),
    ...['spawners', 'pickups', 'turrets'].flatMap((k) => (d[k] ?? []).flatMap((s) => { const a = Array.isArray(s) ? s : s.at, g = k === 'turrets' ? 5 : 1; return Array.isArray(a) ? [1, -1].map((q) => [q * a[0] - g, q * a[0] + g, a[1] - g, a[1] + g]) : []; }))];
  const roads = [...(N.tracks ?? []), ...(N.clear ?? [])].map((t) => t.path).filter((p) => p?.length > 1), east = N.east, more = [...(east?.tracks ?? []), ...(east?.clear ?? [])].map((t) => t.path).filter((p) => p?.length > 1), drive = roadsOf(d).map((r) => r.line).filter((l) => l?.length > 1);
  const both = (b) => [b, [-b[1], -b[0], b[2], b[3]]], caves = [...(N.tunnels?.caves?.halls ?? []), ...(N.tunnels?.caves?.mouths ?? []), ...(east?.tunnels?.caves?.halls ?? []), ...(east?.tunnels?.caves?.mouths ?? [])].filter((q) => !(q.link && q.sunk)), shut = [...caves.map((q) => [q.min[0] - 4, q.max[0] + 4, q.min[1] - 4, q.max[1] + 4]), ...(d.landmarks ?? []).filter((l) => l.box && !OPEN.test(l.kind ?? '')).map(({ box: b }) => b), ...(N.tunnels?.halls ?? []).concat(N.tunnels?.ramps ?? []).filter((q) => q.min).map((q) => [q.min[0] - 6, q.max[0] + 6, q.min[1] - 6, q.max[1] + 6]), ...(d.terrain.clear_sites ?? []).filter((s) => s.c).map((s) => { const r = s.r ?? 14; return [s.c[0] - r, s.c[0] + r, s.c[1] - r, s.c[1] + r]; }), ...(H?.field && H.gate ? [[H.gate[0] - 28, H.field[0] + 40, H.gate[1] - 30, H.gate[1] + 30]] : [])].flatMap(both);
  const T = d.tiberium, field = (x, y) => T && Math.hypot(Math.abs(x) - Math.abs(T[0]), y - T[1]) < (d.tiberium_radius ?? 22) + 8;
  const wet = (x, y) => { const h = heightAt(d, x, y); return (N.water ?? []).some?.((w) => w.level !== undefined && h < w.level + 0.2) || h < -1.2; };
  const why = (m) => {   // may this pad stand here, with its arrival in front of it
    const p = padOf(d, m), b = realBox(m), [x, y] = p.at, outs = [[p.land, 1], [p.back, -1]], spots = [[x, y], p.land, p.back], area = [Math.min(b[0], p.land[0] - 1.5, p.back[0] - 1.5), Math.max(b[1], p.land[0] + 1.5, p.back[0] + 1.5), Math.min(b[2], p.land[1] - 1.5, p.back[1] - 1.5), Math.max(b[3], p.land[1] + 1.5, p.back[1] + 1.5)];   // people come out on both sides (walk-gate.mjs)
    if (reaches(area, shut)) return 'a building, a big place or a way into the tunnels is there'; if (field(x, y)) return 'that is the Tiberium field'; if (under(d, m).tilt > RULE.tilt) return 'the ground is too steep';
    if (things.some((q) => q[0] < area[1] + 1.4 && q[1] > area[0] - 1.4 && q[2] < area[3] + 1.4 && q[3] > area[2] - 1.4)) return 'something stands there';
    if (spots.some((s) => wet(s[0], s[1]))) return 'that is water'; if (spots.some((s) => Math.min(...[...roads, ...(x > 0 ? more : [])].map((r) => Math.min(far(s, r), far([-s[0], s[1]], r))), ...drive.map((r) => far(s, r))) < RULE.road)) return 'a road goes there, and tanks and harvesters need it';
    for (let k = 0; k < 8; k++) for (const s of spots) if (openness(N.outline, s[0] + 3 * Math.cos(k * Math.PI / 4), s[1] + 3 * Math.sin(k * Math.PI / 4)) < RULE.cliff - 3) return 'that is in a cliff or too close to one';
    const level = outs.every(([q, s]) => { const h = (k) => heightAt(d, q[0] + p.front[0] * k * s, q[1] + p.front[1] * k * s); return Math.abs(q[2] - 0.12 - p.at[2]) < RULE.step && [1, 2, 3, 4].every((k) => Math.abs(h(k) - h(k - 1)) < 0.6); }); return level ? '' : 'the ground in front of it or behind it is not level';
  };
  // 29 Dec: "from the base to the castle" was thrown away 4 times of 5, its gate narrowed the harvester's road. The rules a whole base is judged by are asked here, before a gate is put down
  let base; const inYard = (l) => {
    const mine = solids({ models: [], extra_models: l }); base ??= { roads: roadsOf(d), doors: doorWays(d), all: solids(d), had: new Map() }; if (onRoads(mine, base.roads).length) return 'a road goes there, and tanks and harvesters need it'; if (inDoorWays(mine, base.doors).length) return 'the door of a building is there';
    base.yards ??= yards(d); for (const y of base.yards) if (mine.some(y.in)) { const old = base.all.filter(y.in); if (!base.had.has(y.team)) base.had.set(y.team, y.test(old).length); if (y.test([...old, ...mine]).length > base.had.get(y.team)) return 'a tank could no longer drive round the buildings there'; } return '';
  };
  const seat = (m) => { const u = under(d, m); return { ...m, z: +(m.z + u.high - PAD.rim).toFixed(3) }; };
  // a pad at x, y and its twin on the other half, turned so that both have free ground in front of them
  const at = (x, y, both = true) => { let bad = ''; for (const yaw of [Math.abs(x) > 60 ? 1 : 3, 0, 2, Math.abs(x) > 60 ? 3 : 1]) { const a = seat(putReal(PAD.model, x, y, yaw, 0)), b = both ? seat(twin(PAD.model, x, y, yaw, 0)) : null, w = why(a) || (b && why(b)) || inYard(b ? [a, b] : [a]); if (!w) return { x, y, a, b }; bad ||= w; } return { bad }; };
  return { why, at, things, shut, field, wet, roads, more, drive, inYard, far };
}
const HUM = 'comm_roommix.wav', no = (design, why) => ({ design, report: { made: 0, why } });
// puts the pads into the design. Bushes and grass make way: nothing grows on a pad or where somebody arrives
function settle(d, mine) {
  (d.extra_models ??= []).push(...mine); const spots = mine.flatMap((m) => { const p = padOf(d, m); return [p.at, p.land, p.back]; });
  d.models = (d.models ?? []).filter((m) => !(m.at && m.under === undefined && PLANT.test(m.model ?? '') && spots.some((s) => Math.hypot(m.at[0] - s[0], m.at[1] - s[1]) < 4.5)));
  // a low hum: one hears a pad before one sees it
  const [, reach, volume] = SOUNDS[HUM]; for (const m of mine) (d.sounds ??= []).push({ wav: HUM, at: m.at.map((v) => +v.toFixed(1)), reach, volume, why: 'the hum of a teleporter', z: +(m.z + 2).toFixed(1) });
}
const ONE = 'both teams would get their gate on one spot';
const streets = 'this kind of map (streets) has no open ground for the pads yet';

// 30 Dec, the owner: "they shouldn't just be loads on the map: one from base to the middle and possible one from middle in a tunnel to the top of a cliff, on both sides as opposites".
// So each half gets two pairs at most: base <-> middle, and from beside a tunnel mouth in the middle to the far flank on the other side, on the highest free ground there is.
// A map with gates for harvesters or tanks has enough gates: only the first pair
export function addTeleporters(given) {
  const kept = (given.terrain?.clear_sites ?? []).filter((s) => s.ring).map((s) => s.c), design = release(given);
  let one = placeTeleporter(design, { from: 'base', to: 'middle' }); const home = one.report.made; if (!home) { one = placeTeleporter(design, { from: 'front gate', to: 'middle' }); if (one.report.made) { one.design.extra_models.forEach((m) => { if (m.teleporter && m.model === PAD.model) delete m.chosen; }); if (one.report.apart < 60) one = oldPair(design); } else one = oldPair(design); } if (!one.report.made) return one;
  const more = (design.extra_models ?? []).some((m) => m.model === 'rl-tankgate' && m.teleporter) ? null : flankPair(one.design, kept);
  const says = 'a ring gate from ' + (home ? 'each base' : 'outside each base') + (Math.abs(one.report.pads[1][1]) < 80 ? ' to the middle, ' : ' to the far side near the middle line, ') + one.report.apart + ' m' + (more ? ', and one from ' + (more.near < 30 ? 'beside the tunnel' : 'the middle ground') + ' at (' + more.pads[0].map(Math.round).join(', ') + ') to ' + (more.high > 2.5 ? 'high ground' : 'the far flank') + ' at (' + more.pads[1].map(Math.round).join(', ') + '), ' + Math.round(more.run) + ' m, the same for both teams' : ', the same for both teams') + '. A soldier runs into the blue from either side, no key needed';
  return { design: more?.design ?? one.design, report: { ...one.report, made: more ? 4 : 2, ...(more && { flank: more.pads.map((p) => p.map(Math.round)) }), says } };
}
// level ground for the second pair, kept free before anything else is put on the map (as the harvesters' gates do it): one spot in the middle, one on the far flank across the map, beside the open ways and never on them
export function reservePads(design, strokes) {
  const d = structuredClone(design), N = d.terrain.network, S = strokes.filter((s) => s.path.length > 1), R = 11, caves = [...(N.tunnels?.caves?.halls ?? []), ...(N.tunnels?.caves?.mouths ?? []), ...(N.tunnels?.halls ?? []), ...(N.tunnels?.ramps ?? [])].filter((q) => q.min), T = d.tiberium;
  const shut = [...caves.map((q) => [q.min[0], q.max[0], q.min[1], q.max[1]]), ...(d.terrain.flat ?? []).filter((q) => q.min).map((q) => [q.min[0], q.max[0], q.min[1], q.max[1]])].flatMap((b) => [b, [-b[1], -b[0], b[2], b[3]]]), spots = [];
  for (let x = -150; x <= -32; x += 6) for (let y = -d.extent.y + 34; y <= d.extent.y - 34; y += 6) {
    if (inBase(x, y, 14) || shut.some((b) => x + R + 3 > b[0] && x - R - 3 < b[1] && y + R + 3 > b[2] && y - R - 3 < b[3]) || (T && Math.hypot(x + Math.abs(T[0]), y - T[1]) < (d.tiberium_radius ?? 22) + R + 8) || (d.turrets ?? []).some((t) => Math.hypot(-Math.abs(t[0]) - x, t[1] - y) < R + 10)) continue;
    let near = null; for (const s of S) for (let i = 1; i < s.path.length; i++) { const [a, b] = [s.path[i - 1], s.path[i]], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)) : 0, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], g = Math.hypot(q[0] - x, q[1] - y); if (!near || g < near.g) near = { g, q }; }
    if (near && near.g > R + 8 && near.g < 40) spots.push({ x, y, ...near }); }
  let best = null; for (const a of spots) if (a.x > -115) for (const b of spots) { const over = Math.abs(a.y - b.y); if (over < 80 || Math.sign(a.y || 1) === Math.sign(b.y || 1)) continue; const s = Math.hypot(a.x - b.x, over) + Math.abs(b.y) * 0.5 - Math.abs(a.y) * 0.8 - (a.g + b.g); if (!best || s > best.s) best = { s, a, b }; }
  if (!best) return null; for (const p of [best.a, best.b]) { (d.terrain.clear_sites ??= []).push({ c: [p.x, p.y], r: R, ring: true }); (N.bays ??= []).push({ path: [[p.x, p.y], p.q.map((v) => +v.toFixed(1))], r: 8 }); } return d;
}
const release = (d) => ((d.terrain.clear_sites ?? []).some((s) => s.ring) ? { ...d, terrain: { ...d.terrain, clear_sites: d.terrain.clear_sites.filter((s) => !s.ring) } } : d);
function flankPair(design, kept = []) {
  const d = structuredClone(design), N = d.terrain.network, W = d.extent.x, H = d.extent.y, g = ground(d), had = d.extra_models.filter((m) => m.teleporter).map((m) => m.at), clear = (x, y) => had.every((p) => Math.hypot(Math.abs(p[0]) + x, p[1] - y) > 35);
  const mouths = (N.tunnels?.caves?.mouths ?? []).map((m) => [-Math.abs((m.min[0] + m.max[0]) / 2), (m.min[1] + m.max[1]) / 2]).filter((m) => m[0] > -125), from = [], to = [];
  for (let x = -W + 24; x <= -16; x += 3) for (let y = -H + 16; y <= H - 16; y += 3) {
    if (inBase(x, y, RULE.fromBase) || openness(N.outline, x, y) < RULE.cliff || !clear(x, y)) continue; const near = Math.min(...mouths.map((m) => Math.hypot(m[0] - x, m[1] - y)), 1e9), s = g.at(x, y); if (s.bad) continue; if (x > -125 && near < 80) from.push({ ...s, near }); if (x > -170) to.push({ ...s, high: heightAt(d, x, y) });
  }
  let best = null; for (const a of from) for (const b of to) { const run = Math.hypot(a.x - b.x, a.y - b.y); if (run < RULE.apart || Math.abs(a.y - b.y) < 60) continue; const s = run - a.near + Math.max(0, b.high) * 12 + (kept.some((c) => Math.hypot(-Math.abs(c[0]) - a.x, c[1] - a.y) < 14) ? 60 : 0); if (!best || s > best.s) best = { s, a, b, run }; }
  if (!best) return null; settle(d, [['west 2', 'a'], ['east 2', 'b']].flatMap(([name, side]) => [best.a, best.b].map((q) => ({ ...q[side], teleporter: name })))); return { design: d, pads: [[best.a.x, best.a.y], [best.b.x, best.b.y]], run: best.run, near: best.a.near, high: best.b.high };
}
function oldPair(design) {
  const d = structuredClone(design), N = d.terrain?.network; if (!N?.outline) return no(design, streets); const g = ground(d);
  const sites = []; const W = d.extent.x, H = d.extent.y;
  for (let x = -W + 24; x <= -16; x += 3) for (let y = -H + 16; y <= H - 16; y += 3) {
    if (inBase(x, y, RULE.fromBase) || openness(N.outline, x, y) < RULE.cliff) continue;
    const near = Math.min(...RULE.gates.map((g) => Math.hypot(x - g[0], y - g[1]))), s = g.at(x, y); if (!s.bad) sites.push({ ...s, near });
  }
  let best = null;
  for (const h of sites) if (h.near < 75) for (const f of sites) if (Math.abs(f.x) < 130) { const run = Math.hypot(h.x - f.x, h.y - f.y); if (run < RULE.apart) continue; const s = run - h.near * 1.2 - Math.abs(f.x) * 0.5; if (!best || s > best.s) best = { s, h, f, run }; }
  if (!best) return no(design, sites.length ? 'no two free spots far enough apart' : 'no free level ground for the pads');
  settle(d, [['west', 'a'], ['east', 'b']].flatMap(([name, side]) => [best.h, best.f].map((q) => ({ ...q[side], teleporter: name }))));
  return { design: d, report: { made: 2, apart: Math.round(best.run), pads: [best.h, best.f].map((q) => [q.x, q.y]), says: 'two pairs of ring gates, one on each half: from outside a way into the base to ' + Math.round(best.run) + ' m away near the middle. A soldier runs into the blue, no key needed' } };
}

// ---- pads where a person wants them (29 Dec, the owner: "enter it and appear on the map where we specify?")
// A place is two numbers "x,y" in metres (x from GDI, below 0, to Nod, above 0; y from south to north; 0,0 is the middle) or a word. Words are read from the GDI side
export const PLACES = { base: [-225, 10], 'front gate': [-132, -83], 'back gate': [-250, 145], middle: [-14, 0], north: [-60, 150], south: [-60, -150], 'enemy gate': [132, -83], 'enemy base': [225, 10] };
const WORDS = [[/^(?:other|enemy|enemy's|nod|opposing)(?: team'?s?)?(?: main)? gate$/, 'enemy gate'], [/^(?:other|enemy|enemy's|nod|opposing)(?: team'?s?)? base$/, 'enemy base'], [/^(?:back|rear|second|other) (?:gate|door|way|road|entrance)$/, 'back gate'], [/^(?:(?:front|main|own|home|gdi|base) )*(?:gate|entrance)$/, 'front gate'], [/^(?:(?:own|home|our|my|each|gdi|main|team'?s?) )*bases?$/, 'base'], [/^(?:middle|cent(?:er|re)|mid|field)(?: of (?:the )?(?:map|field))?$/, 'middle'], [/^(?:(?:far|the) )*(?:north|top)(?:ern)?(?: (?:side|edge|flank|of (?:the )?map))?$/, 'north'], [/^(?:(?:far|the) )*(?:south|bottom)(?:ern)?(?: (?:side|edge|flank|of (?:the )?map))?$/, 'south']];
export function placeOf(d, said) {
  if (Array.isArray(said)) said = said.join(','); const t = String(said ?? '').toLowerCase().trim().replace(/^(?:the|an?|outside|near|inside|in|at|by) (?:the |an? )?/, ''), n = t.match(/^\(?\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*\)?$/);
  if (n) return { at: [+n[1], +n[2]], reach: 25, name: +n[1] + ',' + +n[2] };
  const w = WORDS.find(([re]) => re.test(t))?.[1]; if (w) return { at: PLACES[w], reach: 75, name: w, base: /base/.test(w) };
  const l = t.length > 2 && (d.landmarks ?? []).filter((q) => q.box && q.kind && (q.kind.toLowerCase().includes(t) || t.includes(q.kind.toLowerCase()))).sort((a, b) => a.box[0] - b.box[0])[0];
  return l ? { at: [(l.box[0] + l.box[1]) / 2, (l.box[2] + l.box[3]) / 2], reach: Math.hypot(l.box[1] - l.box[0], l.box[3] - l.box[2]) / 2 + 35, name: l.kind } : null;
}
export const placesOf = (d) => [...Object.keys(PLACES), ...new Set((d.landmarks ?? []).filter((q) => q.box && q.kind).map((q) => q.kind))];
// both: the other team gets the same, mirrored. keep: the pads the map has already stay
export function placeTeleporter(design, { from, to, both = true, keep = false } = {}) {
  const d = structuredClone(design), N = d.terrain?.network; if (!N?.outline) return no(design, streets);
  if (!keep) { d.extra_models = (d.extra_models ?? []).filter((m) => !(m.teleporter && m.model === PAD.model)); d.sounds = (d.sounds ?? []).filter((s) => s.why !== 'the hum of a teleporter'); }
  const g = ground(d), W = d.extent.x, H = d.extent.y, stand = [], got = [];
  for (const [what, said] of [['from', from], ['to', to]]) {
    const p = placeOf(d, said); if (!p) return no(design, 'there is no place called "' + said + '" on this map. Take two numbers (x,y) or one of: ' + placesOf(d).join(', '));
    const [x0, y0] = p.at; if (Math.abs(x0) > W || Math.abs(y0) > H) return no(design, p.name + ' is outside the map: x goes from ' + -W + ' to ' + W + ', y from ' + -H + ' to ' + H);
    let best = null, first = ''; const why = new Map(), step = p.reach > 40 ? 3 : 2, n = Math.ceil(p.reach / step), grid = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const off = Math.hypot(i, j) * step; if (off <= p.reach) grid.push([off, x0 + i * step, y0 + j * step]); }
    for (const [off, x, y] of grid.sort((a, b) => a[0] - b[0])) {
      const spots = both ? [[x, y], [-x, y]] : [[x, y]]; let bad = '';
      if (both && Math.abs(x) < 6) bad = ONE;
      else if (p.base !== undefined && p.base !== inBase(x, y)) bad = p.base ? 'that is outside the base' : 'that is inside the base';
      else if (Math.abs(x) > W - 14 || Math.abs(y) > H - 10) bad = 'that is the edge of the map';
      else if (spots.some((s) => stand.some((q) => Math.hypot(q[0] - s[0], q[1] - s[1]) < 15))) bad = 'the other pad is too close';
      else { const s = g.at(x, y, both); if (!s.bad) { best = { ...s, off }; break; } bad = s.bad; } first ||= bad; why.set(bad, (why.get(bad) ?? 0) + 1);
    }
    if (!best) return no(design, 'no gate fits at ' + p.name + ' or within ' + Math.round(p.reach) + ' m of it: ' + [...why].filter(([w]) => w !== ONE).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([w]) => w).join('; or ') + '. Pick another spot');
    stand.push([best.x, best.y], ...(both ? [[-best.x, best.y]] : [])); got.push({ ...best, what, asked: p.name, first });
  }
  let k = 1; const used = new Set((d.extra_models ?? []).map((m) => m.teleporter).filter(Boolean)), name = () => { while (used.has('way ' + k)) k++; used.add('way ' + k); return 'way ' + k; };
  settle(d, (both ? ['a', 'b'] : ['a']).flatMap((side) => { const n = name(); return got.map((q) => ({ ...q[side], teleporter: n, chosen: both ? 'both' : 'one' })); }));
  const round = (v) => Math.round(v), run = round(Math.hypot(got[0].x - got[1].x, got[0].y - got[1].y));
  return { design: d, report: { made: both ? 2 : 1, apart: run, pads: got.map((q) => [round(q.x), round(q.y)]), moved: got.filter((q) => /,/.test(q.asked) && q.off > 1).map((q) => 'the ' + (q.what === 'from' ? 'first' : 'second') + ' gate stands ' + round(q.off) + ' m from ' + q.asked + ': ' + q.first), says: 'a gate from ' + got.map((q) => (/,/.test(q.asked) ? '' : q.asked + ' ') + '(' + round(q.x) + ', ' + round(q.y) + ')').join(' to ') + ', ' + run + ' m' + (both ? ', and the same for the other team' : ', one pair for everybody') + '. A soldier runs into the blue, no key needed. It works both ways' } };
}
