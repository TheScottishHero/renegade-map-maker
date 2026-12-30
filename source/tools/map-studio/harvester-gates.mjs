// harvester-gates.mjs (29 Dec 2026): where the gates of the harvesters stand. How a harvester finds its way through them: ../renegade-builder/harvester-gate.mjs.
// The owner: "teleport them to a place on the map with them driving through the portal and back ... make sure it's in line with the defences to attack it".
//   gate in the base   where the Tiberium field was: level, in front of the refinery, and the big gun and a turret look straight at it. Whoever comes through is shot at by two guns or more
//   the field          goes away from there and lies far out, 38 m behind the other gate. So the money of a team is out on the map, and both teams have to look after it
// Both teams get the same, mirrored. The gates stand along x, because the harvester comes out the way it went in.
import { openness } from '../renegade-builder/outline.mjs';
import { slideOf } from '../renegade-builder/slide.mjs';
import { inDefenceRange } from '../renegade-builder/check-object-placement.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { SOUNDS } from '../renegade-builder/sounds.mjs';
import { clearLanes } from '../renegade-builder/yard-lanes.mjs';
import { RULE as ROAD, TEAMS as ROADTEAMS, hasHarvesterGates, isHarvesterGate, startsOf, wayIn } from '../renegade-builder/harvester-gate.mjs';
import { covers, gunsOf, judge as driveIt, planned } from '../renegade-builder/harvester-gate-check.mjs';
import { clearStrips, judge, openSide, tryOut } from './tank-gates.mjs';
import { ground, placeOf, placesOf } from './teleporters.mjs';
import { PLANT } from './repair.mjs';

export const RULE = { field: 54, plot: [24, 88, 17], home: [-222, -60], round: 34, asked: 60, tries: 18, far: 60 };
const HUM = 'comm_roommix.wav', WHY = 'the hum of a harvester gate', no = (design, why) => ({ design, report: { made: 0, why } });
const HOW = 'Each harvester drives into the gate in its base, comes out beside its Tiberium field and brings the Tiberium home the same way. Tanks and soldiers can use these gates too';
// a design without the old field and without older harvester gates
function bare(design) {
  const d = structuredClone(design); d.extra_models = (d.extra_models ?? []).filter((m) => !isHarvesterGate(m)); d.sounds = (d.sounds ?? []).filter((s) => s.why !== WHY); d.harvester_gate = {};
  d.terrain.flat = d.terrain.flat.map((f) => (f.key === 'tib' ? { ...f, key: 'tibyard' } : f)); d.tiberium = [-9000, 0, 0]; return d;   // the ground of the old field stays level: it is the yard in front of the gate now
}
// 30 Dec, the owner: "we can always make the Tiberium pathing the first thing for it, then build maps around that". Before anything else is put on the map this keeps the ground for the far
// gate, the field and the turns of the harvester: open, level, with a way in for tanks. compose.mjs gives it back just before the gates are placed
export const KEPT = { gate: -99, from: -122, to: -8, r: 23, band: 6, base: [-196, -128, -71, -51] };   // base: the strip in the main way in, where a harvester gets into the gate straight from the dock and from the factory
export function reserveField(design, strokes, { round } = {}) {
  const d = structuredClone(design), N = d.terrain.network, near = (a, b, p) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l)) : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const caves = [...(N.tunnels?.caves?.halls ?? []), ...(N.tunnels?.caves?.mouths ?? []), ...[...(N.tunnels?.halls ?? []), ...(N.tunnels?.ramps ?? [])].filter((q) => q.min)].filter((q) => !(q.link && q.sunk)), spots = [], S = strokes.filter((s) => s.path.length > 1);
  for (let y = -d.extent.y + 44; y <= d.extent.y - 44; y += 4) { const box = [KEPT.from, KEPT.to, y - KEPT.r, y + KEPT.r]; if (caves.some((h) => h.min[0] < box[1] && h.max[0] > box[0] && h.min[1] < box[3] && h.max[1] > box[2])) continue; if ((d.turrets ?? []).some((t) => -Math.abs(t[0]) > box[0] - 8 && Math.abs(t[1] - y) < KEPT.r + 8)) continue;
    const field = [KEPT.gate + RULE.field, y]; let gap = 1e9, way = null; for (const s of S) for (let i = 1; i < s.path.length; i++) { gap = Math.min(gap, Math.hypot(...near(s.path[i - 1], s.path[i], field).map((v, k) => v - field[k]))); for (const x of [-70, -100]) { const q = near(s.path[i - 1], s.path[i], [x, y]), g = Math.hypot(q[0] - x, q[1] - y); if (!way || g < way.g) way = { g, path: [[x, y], q.map((v) => +v.toFixed(1))] }; } }
    const turn = Math.abs(Math.atan2(y + 46, 140)) * 57.3; if (gap < 16 || turn > ROAD.bearing + 8) continue; spots.push({ y, way, s: Math.abs(y - (round ?? -46)) * 0.6 + Math.max(0, 30 - gap) }); }
  return spots.sort((a, b) => a.s - b.s).map(({ y, way }) => { const e = structuredClone(d); (e.terrain.clear_sites ??= []).push(...[0, 1, 2, 3, 4, 5].map((i) => ({ c: [+(KEPT.from + 12 + i * 17).toFixed(1), y], r: KEPT.r, harvester: true }))); if (way && way.g > 8) (e.terrain.network.bays ??= []).push({ path: way.path, r: 10 }); return { y, design: e }; });
}
// what dressed that ground in the meantime goes (a group as a whole), and a pickup or a gun moves to the nearest free spot beside it
export function giveBack(design) {
  const d = structuredClone(design), mine = (d.terrain.clear_sites ?? []).filter((s) => s.harvester); if (!mine.length) return d; d.terrain.clear_sites = d.terrain.clear_sites.filter((s) => !s.harvester);
  const bands = [...new Set(mine.map((s) => s.c[1]))], on = (p, m = 2) => p && Math.abs(p[0]) > -KEPT.to - 6 - m && Math.abs(p[0]) < -KEPT.from + m && bands.some((y) => Math.abs(p[1] - y) < KEPT.r + m), loose = (m) => m.at && (!m.landmark || /rock|bush|container/i.test(m.model ?? '')) && m.under === undefined && !m.pocket, scenes = new Set();
  for (const k of ['models', 'props', 'extra_models']) for (const m of d[k] ?? []) if (loose(m) && typeof m.scene === 'string' && on(m.at)) scenes.add(m.scene + (m.at[0] > 0));
  for (const k of ['models', 'props', 'extra_models']) if (d[k]) d[k] = d[k].filter((m) => !(loose(m) && (on(m.at) || scenes.has(m.scene + (m.at[0] > 0)))));
  // in the main way in: a short wall goes, a tower or a hut moves beside the gate, where it still guards the way
  const B = KEPT.base, inWay = (p, m = 5) => Math.abs(p[0]) > -B[1] - m && Math.abs(p[0]) < -B[0] + m && p[1] > B[2] - m && p[1] < B[3] + m, away = []; for (const k of ['models', 'props', 'extra_models']) if (d[k]) d[k] = d[k].filter((m) => { if (!(m.at && m.under === undefined && !m.pocket) || !inWay(m.at)) return true; if (k === 'extra_models' && /tower|hut|lookout/.test(m.model)) away.push(m); return false; });
  const g = ground({ ...d, spawners: [], pickups: [], pickups_east: [] }), taken = [], free = ([x, y], r = 3) => [[x, y], [-x, y]].every((p) => !on(p) && !inWay(p, r) && ![...g.things, ...g.shut, ...taken].some((q) => p[0] > q[0] - r && p[0] < q[1] + r && p[1] > q[2] - r && p[1] < q[3] + r) && openness(d.terrain.network.outline, ...p) > 5 && !g.wet(...p));
  const move = (p, w = 3, ok = () => true) => { for (let r = 4; r < 60; r += 4) for (let k = 0; k < 12; k++) { const q = [+(p[0] + r * Math.cos(k * Math.PI / 6)).toFixed(1), +(p[1] + r * Math.sin(k * Math.PI / 6)).toFixed(1)]; if (Math.sign(q[0]) === Math.sign(p[0]) && free(q, w) && ok(q)) return q; } return null; };
  const flat = (x, y) => { const h = [-4, 0, 4].flatMap((a) => [-4, 0, 4].map((b) => heightAt(d, x + a, y + b))); return Math.max(...h) - Math.min(...h) < 0.4; }, roads = [...g.roads, ...g.more], spots = [];
  for (const m of away.filter((m) => m.at[0] < 0)) { let to = null; for (let x = B[0]; x <= B[1]; x += 2) for (let y = B[2] - 34; y <= B[2] - 7; y += 2) { const far = Math.hypot(x - m.at[0], y - m.at[1]); if ((to && far >= to.far) || !free([x, y], 7) || !flat(x, y) || !flat(-x, y) || roads.some((l) => Math.min(g.far([x, y], l), g.far([-x, y], l)) < 9)) continue; to = { far, x, y }; }
    if (to) { const dx = to.x - m.at[0], dy = to.y - m.at[1]; for (const q of away.filter((q) => q.model.replace(/^(gdi|nod)-/, '') === m.model.replace(/^(gdi|nod)-/, '') && Math.abs(Math.abs(q.at[0]) - Math.abs(m.at[0])) < 1)) { const at = [q.at[0] + dx * (q.at[0] < 0 ? 1 : -1), q.at[1] + dy, ...q.at.slice(2)]; d.extra_models.push({ ...q, at, ...(q.z != null && { z: +(q.z + heightAt(d, at[0], at[1]) - heightAt(d, q.at[0], q.at[1])).toFixed(3) }) }); taken.push([at[0] - 5, at[0] + 5, at[1] - 5, at[1] + 5]); } spots.push(m.model + ' ' + [to.x, to.y]); } }
  for (const k of ['spawners', 'pickups', 'pickups_east']) if (d[k]) d[k] = d[k].map((s) => { const own = !Array.isArray(s), p = own ? s.at : s; if (!on(p)) return s; const gun = /Emplacement/.test(s.preset ?? ''), q = move([-Math.abs(p[0]), p[1]], 3, gun ? (c) => !inDefenceRange(d, c).length && !inDefenceRange(d, [-c[0], c[1]]).length : () => true); if (!q) return null; q[0] *= Math.sign(-p[0]) || 1; return own ? { ...s, at: [...q, ...p.slice(2)] } : q; }).filter(Boolean);
  return d;
}
// what is made level: as wide as a harvester needs to turn round
const turnOf = (x, y) => [x + RULE.plot[0], x + RULE.plot[1] + 4, y - 26, y + 26];
const plotOf = (x, y) => [x + RULE.plot[0], x + RULE.plot[1], y - RULE.plot[2], y + RULE.plot[2]];
// may the field lie here? Nothing on it, no road over it (Tiberium hurts soldiers), no hill, no water
function fieldThere(d) {
  const g = ground(d), N = d.terrain.network, pads = d.terrain.flat.filter((f) => !/spawn/.test(f.key)).map((f) => [f.min[0], f.max[0], f.min[1], f.max[1]]), cut = (b, l, m = 0) => l.some((q) => q[0] < b[1] + m && q[1] > b[0] - m && q[2] < b[3] + m && q[3] > b[2] - m);
  const hills = [...(N.cliffs ?? []), ...(N.east?.cliffs ?? [])].map((c) => c.outline ?? []).filter((o) => o.length).map((o) => [Math.min(...o.map((p) => p[0])), Math.max(...o.map((p) => p[0])), Math.min(...o.map((p) => p[1])), Math.max(...o.map((p) => p[1]))]), ways = [...g.roads, ...g.more];
  return (x, y) => { const b = plotOf(x, y), twin = [-b[1], -b[0], b[2], b[3]], c = [x + RULE.field, y]; if (b[1] > -4) return 'that is the middle line, where the two halves meet'; if (Math.abs(b[2]) > d.extent.y - 20 || b[3] > d.extent.y - 20) return 'that is the edge of the map';
    if ([b, twin].some((q) => cut(q, pads, 3) || cut(q, g.shut))) return 'a building, a big place or a way into the tunnels is there'; if ([b, twin].some((q) => cut(q, g.things))) return 'something stands there'; if (cut(b, hills)) return 'a hill with tunnels in it is there';
    if ([c, [-c[0], c[1]]].some((p) => [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]].some(([i, j]) => g.wet(p[0] + i, p[1] + j)))) return 'that is water'; if (Math.min(...ways.map((r) => g.far(c, r)), 1e9) < 13) return 'a road goes there, and Tiberium hurts soldiers'; return ''; };
}
// what is in the way of a far gate at x, y, in words ('' when it is free): for looking into a map that got none
export function why(design) { const d = bare(design), lies = fieldThere(d), j = judge(d, true); return (x, y) => lies(x, y) || j.both(x, y, 1).bad || (openSide(j, j.both(x, y, 1)) ? '' : 'no big tank gets there'); }
const count = (m, w) => m.set(w, (m.get(w) ?? 0) + 1), most = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([w]) => w).join('; or ');
export function placeHarvesterGates(design, { from, to } = {}) {
  if (!design.terrain?.network?.outline) return no(design, 'this kind of map (streets) has no open ground for harvester gates yet'); if (!design.tiberium_mirror) return no(design, 'both teams need a Tiberium field of their own');
  const s = slideOf(design), home = [RULE.home[0] + s, RULE.home[1]]; let d0 = bare(design); const ask = (said, base) => { if (!said) return null; const p = placeOf(design, said); return p ? { ...p, at: [-Math.abs(p.at[0]), p.at[1]] } : { bad: 'there is no place called "' + said + '" on this map. Take two numbers (x,y) or one of: ' + placesOf(design).join(', ') }; };
  const a = ask(from), b = ask(to); for (const q of [a, b]) if (q?.bad) return no(design, q.bad);
  const here = a && !a.base ? a.at : home, j = judge(d0, true), guns = gunsOf(d0, 'GDI'), eastGuns = gunsOf(d0, 'Nod'), whyA = new Map(), whyB = new Map();
  const seen = (x, y) => Math.min(...[0, 8, 14, 22].flatMap((f) => [covers(d0, guns, [x - f, y]), covers(d0, eastGuns, [-x + f, y])]));
  const homes = []; for (let x = here[0] - RULE.round; x <= here[0] + RULE.round; x += 2) for (let y = here[1] - RULE.round; y <= here[1] + RULE.round; y += 2) { const q = j.both(x, y, 1), w = q.bad || (seen(x, y) < ROAD.guns && 'not two guns of the base cover it') || (Math.max(...ROADTEAMS.map((t) => wayIn(t, startsOf(design, t), [t === 'GDI' ? x : -x, y]).worst)) > 0.95 && 'a harvester cannot turn into it straight'); if (w) count(whyA, w); else homes.push({ ...q, off: Math.hypot(x - here[0], y - here[1]) }); }
  if (!homes.length) return no(design, 'no harvester gate fits ' + (a && !a.base ? 'at ' + a.name : 'in the base') + ': ' + most(whyA)); homes.sort((p, q) => p.off + 30 * p.rock - q.off - 30 * q.rock);
  // a harvester takes only so much of a turn between the gates, so the gate in the base may move along the base to look at the field
  const spread = homes.filter((h, i) => !homes.slice(0, i).some((q) => q.kept && Math.hypot(q.x - h.x, q.y - h.y) < 7) && (h.kept = true)), tiltOf = (h, x, y) => Math.max(Math.abs(Math.atan2(y - h.y, x + ROAD.out - h.x)), Math.abs(Math.atan2(y - h.y, x - h.x + ROAD.out))) * 57.3;
  const lies = fieldThere(d0), A = homes[0], fields = []; for (let x = A.x + RULE.far; x <= -RULE.plot[1] - 10; x += 3) for (let y = -d0.extent.y + 34; y <= d0.extent.y - 34; y += 3) {
    const c = [x + RULE.field, y], off = b ? Math.hypot(c[0] - b.at[0], c[1] - b.at[1]) : 0; if (b && off > Math.max(b.reach, RULE.asked)) continue; const good = spread.filter((h) => x - h.x >= RULE.far - 6 && tiltOf(h, x, y) <= ROAD.bearing); if (!good.length) { count(whyB, 'it is too far to the side of the base for a harvester, which drives straight on when it comes out'); continue; }
    const w0 = lies(x, y); if (w0) { count(whyB, w0); continue; } const q = j.both(x, y, 1); if (q.bad) { count(whyB, q.bad); continue; } if (!openSide(j, q)) { count(whyB, 'no big tank gets there'); continue; }
    const rock = [26, 32, 38, 44, 50].flatMap((f) => [-12, -6, 0, 6, 12].map((k) => openness(d0.terrain.network.outline, x + f, y + k) < 4)).filter(Boolean).length / 25; fields.push({ ...q, good, plot: plotOf(x, y), hard: rock, off, s: off + 40 * (q.rock + rock) - (b ? 0 : 0.35 * (x - A.x)) }); }
  if (!fields.length) return no(design, 'no harvester gate with a field fits ' + (b ? 'at ' + b.name : 'out on the map') + ': ' + most(whyB) + (b ? '. Pick another spot' : ''));
  let last = ''; const tried = []; for (const f of fields.sort((p, q) => p.s - q.s)) { if (tried.length >= RULE.tries) break; if (tried.some((t) => Math.hypot(t.x - f.x, t.y - f.y) < 8)) continue; tried.push(f);
    for (const h of f.good.slice(0, 2)) {
      const T = [f.x + RULE.field, f.y], base = { ...d0, tiberium: [T[0], T[1], 0], tiberium_radius: 13, harvest_offset: 6, harvest_band: KEPT.band }; const got = tryOut(base, [h, { ...f, plot: turnOf(f.x, f.y), rock: Math.max(f.rock, f.hard) }], true, j); if (got.bad) { last = got.bad; continue; }
      let d = structuredClone(got.d); d.tiberium[2] = 0; d.terrain.flat.push({ key: 'tib', min: [T[0] - 15, T[1] - 15], max: [T[0] + 15, T[1] + 15] });
      const mine = got.made.flatMap((l, i) => l.map((m, k) => ({ ...m, teleporter: 'harvester ' + (k ? 'east' : 'west'), harvester: k ? 'Nod' : 'GDI', end: i ? 'field' : 'base', ...((a || b) && { chosen: 'both' }) }))); (d.extra_models ??= []).push(...mine); clearStrips(d);
      const on = (m) => [1, -1].some((k) => m.at[0] * k > f.plot[0] - 1 && m.at[0] * k < f.plot[1] + 1 && m.at[1] > f.plot[2] - 1 && m.at[1] < f.plot[3] + 1); for (const k of ['models', 'extra_models']) d[k] = (d[k] ?? []).filter((m) => !(m.at && PLANT.test(m.model ?? '') && on(m)));
      // what the base has put on the new roads goes, as it does on every other road
      const lanes = clearLanes(d); d = lanes.design; if (d.extra_models.filter(isHarvesterGate).length !== 4) { last = 'a tank could no longer drive round the buildings of the base'; continue; }
      const drove = driveIt(d, planned(d)); if (drove.bad.length) { last = drove.bad[0]; continue; }
      const [, reach, volume] = SOUNDS[HUM]; for (const m of mine) (d.sounds ??= []).push({ wav: HUM, at: m.at.map((v) => +v.toFixed(1)), reach: Math.max(reach, 24), volume, why: WHY, z: +(m.z + 3).toFixed(1) });
      const run = drove.teams[0].run, moved = b && f.off > 6 ? ['the field lies ' + Math.round(f.off) + ' m from ' + b.name + ': a gate and a field need a lot of level ground'] : []; d.harvester_gate = { field: T, gate: [f.x, f.y], home: [h.x, h.y] };
      return { design: d, report: { made: 2, apart: run, pads: [[h.x, h.y], [f.x, f.y]], home: [h.x, h.y], gate: [f.x, f.y], field: T.map(Math.round), guns: Math.min(...drove.teams.map((t) => t.guns)), round: Math.max(...drove.teams.map((t) => t.round)), moved, cleared: lanes.gone.length, says: 'a harvester gate for each team: from (' + Math.round(h.x) + ', ' + Math.round(h.y) + ') in the base, under ' + Math.min(...drove.teams.map((t) => t.guns)) + ' guns, to its Tiberium field at (' + T.map(Math.round).join(', ') + '), ' + run + ' m away. ' + HOW } };
    } }
  return no(design, 'no harvester gate came through ' + (b ? 'at ' + b.name : 'out on the map') + ': ' + last + (b ? '. Pick another spot' : ''));
}
export const addHarvesterGates = (d) => placeHarvesterGates(d);
export { hasHarvesterGates };
