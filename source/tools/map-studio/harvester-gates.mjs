// harvester-gates.mjs (29 Dec 2026): where the gates of the harvesters stand. How a harvester finds its way through them: ../renegade-builder/harvester-gate.mjs.
// The owner: "teleport them to a place on the map with them driving through the portal and back ... make sure it's in line with the defences to attack it".
//   gate in the base   where the Tiberium field was: level, in front of the refinery, and the big gun and a turret look straight at it. Whoever comes through is shot at by two guns or more
//   the field          goes away from there and lies far out, 38 m behind the other gate. So the money of a team is out on the map, and both teams have to look after it
// Both teams get the same, mirrored. The gates stand along x, because the harvester comes out the way it went in.
import { openness } from '../renegade-builder/outline.mjs';
import { slideOf } from '../renegade-builder/slide.mjs';
import { SOUNDS } from '../renegade-builder/sounds.mjs';
import { clearLanes } from '../renegade-builder/yard-lanes.mjs';
import { RULE as ROAD, hasHarvesterGates, isHarvesterGate } from '../renegade-builder/harvester-gate.mjs';
import { covers, gunsOf, judge as driveIt, planned } from '../renegade-builder/harvester-gate-check.mjs';
import { clearStrips, judge, openSide, tryOut } from './tank-gates.mjs';
import { ground, placeOf, placesOf } from './teleporters.mjs';
import { PLANT } from './repair.mjs';

export const RULE = { field: 38, plot: [24, 53, 15], home: [-243.6, -44], round: 26, asked: 60, tries: 18, far: 60 };
const HUM = 'comm_roommix.wav', WHY = 'the hum of a harvester gate', no = (design, why) => ({ design, report: { made: 0, why } });
const HOW = 'Each harvester drives into the gate in its base, comes out beside its Tiberium field and brings the Tiberium home the same way. Tanks and soldiers can use these gates too';
// a design without the old field and without older harvester gates
function bare(design) {
  const d = structuredClone(design); d.extra_models = (d.extra_models ?? []).filter((m) => !isHarvesterGate(m)); d.sounds = (d.sounds ?? []).filter((s) => s.why !== WHY); d.harvester_gate = {};
  d.terrain.flat = d.terrain.flat.filter((f) => f.key !== 'tib'); d.tiberium = [-9000, 0, 0]; return d;
}
const plotOf = (x, y) => [x + RULE.plot[0], x + RULE.plot[1], y - RULE.plot[2], y + RULE.plot[2]];
// may the field lie here? Nothing on it, no road over it (Tiberium hurts soldiers), no hill, no water
function fieldThere(d) {
  const g = ground(d), N = d.terrain.network, pads = d.terrain.flat.filter((f) => !/spawn/.test(f.key)).map((f) => [f.min[0], f.max[0], f.min[1], f.max[1]]), cut = (b, l, m = 0) => l.some((q) => q[0] < b[1] + m && q[1] > b[0] - m && q[2] < b[3] + m && q[3] > b[2] - m);
  const hills = [...(N.cliffs ?? []), ...(N.east?.cliffs ?? [])].map((c) => c.outline ?? []).filter((o) => o.length).map((o) => [Math.min(...o.map((p) => p[0])), Math.max(...o.map((p) => p[0])), Math.min(...o.map((p) => p[1])), Math.max(...o.map((p) => p[1]))]), ways = [...g.roads, ...g.more];
  return (x, y) => { const b = plotOf(x, y), twin = [-b[1], -b[0], b[2], b[3]], c = [x + RULE.field, y]; if (b[1] > -4) return 'that is the middle line, where the two halves meet'; if (Math.abs(b[2]) > d.extent.y - 20 || b[3] > d.extent.y - 20) return 'that is the edge of the map';
    if ([b, twin].some((q) => cut(q, pads, 3) || cut(q, g.shut))) return 'a building, a big place or a way into the tunnels is there'; if ([b, twin].some((q) => cut(q, g.things))) return 'something stands there'; if (cut(b, hills)) return 'a hill with tunnels in it is there';
    if ([c, [-c[0], c[1]]].some((p) => [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]].some(([i, j]) => g.wet(p[0] + i, p[1] + j)))) return 'that is water'; if (Math.min(...ways.map((r) => g.far(c, r)), 1e9) < 13) return 'a road goes there, and Tiberium hurts soldiers'; return ''; };
}
const count = (m, w) => m.set(w, (m.get(w) ?? 0) + 1), most = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([w]) => w).join('; or ');
export function placeHarvesterGates(design, { from, to } = {}) {
  if (!design.terrain?.network?.outline) return no(design, 'this kind of map (streets) has no open ground for harvester gates yet'); if (!design.tiberium_mirror) return no(design, 'both teams need a Tiberium field of their own');
  const s = slideOf(design), home = [RULE.home[0] + s, RULE.home[1]]; let d0 = bare(design); const ask = (said, base) => { if (!said) return null; const p = placeOf(design, said); return p ? { ...p, at: [-Math.abs(p.at[0]), p.at[1]] } : { bad: 'there is no place called "' + said + '" on this map. Take two numbers (x,y) or one of: ' + placesOf(design).join(', ') }; };
  const a = ask(from), b = ask(to); for (const q of [a, b]) if (q?.bad) return no(design, q.bad);
  const here = a && !a.base ? a.at : home, j = judge(d0, true), guns = gunsOf(d0, 'GDI'), eastGuns = gunsOf(d0, 'Nod'), whyA = new Map(), whyB = new Map();
  const seen = (x, y) => Math.min(...[0, 14, -14, 22, -22].flatMap((f) => [covers(d0, guns, [x + f, y]), covers(d0, eastGuns, [-x - f, y])]));
  const homes = []; for (let x = here[0] - RULE.round; x <= here[0] + RULE.round; x += 2) for (let y = here[1] - RULE.round; y <= here[1] + RULE.round; y += 2) { const q = j.both(x, y, 1), w = q.bad || (seen(x, y) < ROAD.guns && 'not two guns of the base cover it'); if (w) count(whyA, w); else homes.push({ ...q, off: Math.hypot(x - here[0], y - here[1]) }); }
  if (!homes.length) return no(design, 'no harvester gate fits ' + (a && !a.base ? 'at ' + a.name : 'in the base') + ': ' + most(whyA)); homes.sort((p, q) => p.off + 30 * p.rock - q.off - 30 * q.rock);
  // a harvester takes only so much of a turn between the gates, so the gate in the base may move along the base to look at the field
  const spread = homes.filter((h, i) => !homes.slice(0, i).some((q) => q.kept && Math.hypot(q.x - h.x, q.y - h.y) < 7) && (h.kept = true)), tiltOf = (h, x, y) => Math.max(Math.abs(Math.atan2(y - h.y, x + ROAD.out - h.x)), Math.abs(Math.atan2(y - h.y, x - h.x + ROAD.out))) * 57.3;
  const lies = fieldThere(d0), A = homes[0], fields = []; for (let x = A.x + RULE.far; x <= -RULE.plot[1] - 4; x += 3) for (let y = -d0.extent.y + 34; y <= d0.extent.y - 34; y += 3) {
    const c = [x + RULE.field, y], off = b ? Math.hypot(c[0] - b.at[0], c[1] - b.at[1]) : 0; if (b && off > Math.max(b.reach, RULE.asked)) continue; const good = spread.filter((h) => x - h.x >= RULE.far - 6 && tiltOf(h, x, y) <= ROAD.bearing); if (!good.length) { count(whyB, 'it is too far to the side of the base for a harvester, which drives straight on when it comes out'); continue; }
    const w0 = lies(x, y); if (w0) { count(whyB, w0); continue; } const q = j.both(x, y, 1); if (q.bad) { count(whyB, q.bad); continue; } if (!openSide(j, q)) { count(whyB, 'no big tank gets there'); continue; }
    const rock = [26, 32, 38, 44, 50].flatMap((f) => [-12, -6, 0, 6, 12].map((k) => openness(d0.terrain.network.outline, x + f, y + k) < 4)).filter(Boolean).length / 25; fields.push({ ...q, good, plot: plotOf(x, y), hard: rock, off, s: off + 40 * (q.rock + rock) - (b ? 0 : 0.35 * (x - A.x)) }); }
  if (!fields.length) return no(design, 'no harvester gate with a field fits ' + (b ? 'at ' + b.name : 'out on the map') + ': ' + most(whyB) + (b ? '. Pick another spot' : ''));
  let last = ''; const tried = []; for (const f of fields.sort((p, q) => p.s - q.s)) { if (tried.length >= RULE.tries) break; if (tried.some((t) => Math.hypot(t.x - f.x, t.y - f.y) < 8)) continue; tried.push(f);
    for (const h of f.good.slice(0, 2)) {
      const T = [f.x + RULE.field, f.y], base = { ...d0, tiberium: [T[0], T[1], 0], tiberium_radius: 13, harvest_offset: 6 }; const got = tryOut(base, [h, { ...f, rock: Math.max(f.rock, f.hard) }], true, j); if (got.bad) { last = got.bad; continue; }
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
