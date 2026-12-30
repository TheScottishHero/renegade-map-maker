// harvester-gate-check.mjs (29 Dec 2026): drives both harvesters, on paper, with the path data that is in the finished map and by the steering rules of the game's own code:
//   dock -> gate -> field, field -> gate -> dock, and the first trip out of the factory, slow and fast, from nine spots in the field
//   and asks: do two guns of the team cover both sides of the gate in the base? does the straight line stay clear of buildings, objects, cliffs and water?
//   node harvester-gate-check.mjs <design> <map.mix>        exit 0 pass, 1 problems. It cannot say how the game itself feels: nobody has played it yet
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { heightAt } from './terrain-field.mjs';
import { solids, LIMITS } from './move-check.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { tankDoors } from './tank-gate.mjs';
import { harvestArea } from './tiberium.mjs';
import { OFF, RULE, TILT, TRUCKS, allRoads, hasHarvesterGates, pathData, readPathData } from './harvester-gate.mjs';

const inBox = (b, p) => Math.abs(p[0] - b[0]) <= b[3] && Math.abs(p[1] - b[1]) <= b[4], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// pathsolve.cpp, for a map of a few boxes: the road with the shortest way to it and along it, or a straight line inside one box
export function solve(data, from, to) {
  const box = (p) => data.sectors.findIndex((s) => s.road === undefined && s.box[3] > 0.325 && inBox(s.box, p)), a = box(from), b = box(to); if (a < 0 || b < 0) return { bad: 'no box of the path data at ' + (a < 0 ? from : to).map(Math.round).join(', ') }; if (a === b) return { points: [from, to] };
  const ways = []; for (const [i, s] of data.sectors.entries()) { if (s.road === undefined) continue; const road = data.roads.get(s.road), ends = s.portals.map((id) => data.portals.find((p) => p.id === id)); if (!road) continue;
    ends.forEach((x, k) => ends.forEach((y, m) => { if (k === m || (!(road.flags & 1) && k > m)) return; if (x.sectors[0] === i && x.sectors[1] === a && y.sectors[0] === i && y.sectors[1] === b && data.sectors[a].portals.includes(x.id) && data.sectors[b].portals.includes(y.id)) ways.push({ cost: dist(from, x.box) + dist(x.box, y.box), points: road.points.slice(x.n, y.n + 1) }); })); }
  if (!ways.length) return { bad: 'no road leads from the box round ' + from.map(Math.round).join(', ') + ' to ' + to.map(Math.round).join(', ') }; return { points: [from, ...ways.sort((p, q) => p.cost - q.cost)[0].points, to] };
}
// vehicledriver.cpp Drive_Tracked with path.cpp Evaluate_Next_Point. gates: the two gates of this team. Answers where it drove and how often a gate took it
export function drive(points, gates, { see, speed, turn, look, radius = 0, stop = radius ? RULE.lookahead : 1 }) {
  let [x, y] = points[0], a = look ?? Math.atan2(points[1][1] - y, points[1][0] - x), v = 0, i = 0, at = 0; const dt = 1 / 30, tracks = [[[x, y]]], jumps = [];
  const total = points.slice(1).reduce((n, p, k) => n + dist(p, points[k]), 0), ahead = Math.min(2.13, total);
  for (let t = 0; t < 400; t += dt) {
    if (i < points.length - 1 && dist([x, y], points[i]) < RULE.lookahead) { let run = ahead; do { run -= dist(points[i], points[i + 1]); i++; } while (run > 0 && i < points.length - 1); }
    const p = points[i], left = dist([x, y], p) + points.slice(i + 1).reduce((n, q, k) => n + dist(q, points[i + k]), 0); if (left <= stop) return { tracks, jumps, at: [x, y], look: a, time: t };
    let w = Math.atan2(p[1] - y, p[0] - x) - a; w = Math.atan2(Math.sin(w), Math.cos(w)); const brake = left < speed ? Math.max(0.05, left / speed) : 1; let push = brake - v / speed; if (Math.abs(w) > Math.PI / 18) push /= 4;
    a += Math.max(-1, Math.min(1, w / (Math.PI / 4))) * (radius ? Math.min(turn, v / radius) : turn) * dt; v = Math.max(0, v + Math.max(-1, Math.min(1, push)) * 5 * dt); if (Math.abs(w) > 0.6 && !radius) v *= 0.9; const ox = x, oy = y; x += Math.cos(a) * v * dt; y += Math.sin(a) * v * dt; if (at++ % 6 === 0) tracks.at(-1).push([+x.toFixed(2), +y.toFixed(2)]);
    for (const [k, g] of gates.entries()) { const f = (q) => (q[0] - g.at[0]) * g.front[0] + (q[1] - g.at[1]) * g.front[1], s = (x - g.at[0]) * g.side[0] + (y - g.at[1]) * g.side[1], was = f([ox, oy]), now = f([x, y]), reach = see * Math.abs(Math.cos(a) * g.front[0] + Math.sin(a) * g.front[1]);
      if (Math.abs(now) < reach && Math.abs(now) < Math.abs(was) && Math.abs(s) < 5.5) {   // the blue sees it: across to the other gate, the way it was heading
        const o = gates[1 - k], way = Math.sign(g.front[0] * Math.cos(a) + g.front[1] * Math.sin(a)) * Math.sign(g.front[0] * o.front[0] + g.front[1] * o.front[1]), away = way * (RULE.land - Math.abs(now)); jumps.push({ gate: k, off: +s.toFixed(2), tilt: +(Math.asin(Math.min(1, Math.abs(Math.sin(a) * g.front[0] - Math.cos(a) * g.front[1]))) * 57.3).toFixed(1), next: i });
        x = o.at[0] + o.front[0] * away + o.side[0] * s; y = o.at[1] + o.front[1] * away + o.side[1] * s; tracks.at(-1).push([ox, oy]); tracks.push([[x, y]]); break; } }
    if (jumps.length > 3) return { tracks, jumps, lost: 'it goes from gate to gate without end' }; if (tracks.length > 1 && t > 380) break;
  }
  return { tracks, jumps, lost: 'it does not arrive', at: [x, y] };
}
export function trips(d, data, team) {
  const out = [], r = team, half = harvestArea([0, 0], d.harvest_band).max.map((v) => v / 2), spots = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [r.field[0] + i * half[0], r.field[1] + j * half[1]])), W = r.dir > 0 ? 0 : Math.PI;
  for (const [speed, turn, radius] of TRUCKS) for (const spot of spots) for (const [name, from, to, look] of [['from the dock to the field', r.starts.dock, spot, W], ['from the factory to the field', r.starts.pad, spot, W], ['from the field to the dock', spot, r.starts.entrance, W]]) {
    const w = solve(data, from, to); out.push({ name, speed, ...(w.bad ? { lost: w.bad, tracks: [], jumps: [] } : drive(w.points, r.gates, { see: RULE.see[r.team], speed, turn, radius, look: name === 'from the field to the dock' ? (Math.round(speed) % 2 ? W : W + 2.2) : look })) }); }
  return out;
}
// the guns of a team in a design, and how many of them look at a spot over the ground
export function gunsOf(d, team) { const s = team === 'GDI' ? -1 : 1, z = (x, y, up) => heightAt(d, x, y) + up, big = d.pads?.[team === 'GDI' ? 'GDI_Advanced_Guard_Tower' : 'Nod_Obelisk']; return [...(d.turrets ?? []).map((t) => (Array.isArray(t) ? t : t.at)).map(([x, y]) => ({ at: [s * Math.abs(x), y], z: z(s * Math.abs(x), y, 3) })), ...(big ? [{ at: big.slice(0, 2), z: z(...big, 14), big: true }] : [])]; }
export function covers(d, guns, p) { const z = heightAt(d, ...p) + 1.6; return guns.filter((g) => { const n = dist(g.at, p); if (n > RULE.reach) return false; for (let t = 3; t < n - 2; t += 2) { const k = t / n; if (heightAt(d, g.at[0] + (p[0] - g.at[0]) * k, g.at[1] + (p[1] - g.at[1]) * k) > g.z + (z - g.z) * k) return false; } return true; }).length; }
// what comes home comes out on the base's side of the ring: there two guns have to see it. The other side is the open way in, in front of the wall
export const watched = (g) => [0, 8, 14, 22].map((f) => [g.at[0] + Math.sign(g.at[0]) * f, g.at[1]]);

export function judge(d, data) {
  const bad = [], all = allRoads(d); if (all.length !== 2) return { bad: ['both teams need a harvester gate'], teams: [] };
  const S = solids(d).filter((q) => !/^rl-tankgate/.test(q.m?.model ?? '')), pads = (d.terrain.flat ?? []).filter((f) => !/tib|spawn|Airstrip|Refinery|War_Factory/.test(f.key)), N = d.terrain.network ?? {};
  tankDoors(d);   // throws when the two gates of a pair cannot work together
  if (data.grid || data.sectors.filter((s) => s.road === undefined).length !== 4) bad.push('the path data is not the four boxes that cover the map');
  for (const x of [-1, -0.75, -0.5, -0.25, 0.01, 0.3, 0.6, 0.99]) for (const y of [-0.99, 0, 0.99]) { const p = [x * d.extent.x, y * d.extent.y]; if (data.sectors.filter((s) => s.road === undefined && inBox(s.box, p)).length < 1) bad.push('no box of the path data at ' + p.map(Math.round).join(', ') + ': a harvester would stand still there'); }
  const teams = all.map((r) => {
    const runs = trips(d, data, r); for (const t of runs) { const say = 'the harvester of ' + r.team + ' ' + t.name + ' at ' + t.speed + ' m/s: '; if (t.lost) { bad.push(say + t.lost); continue; } if (t.jumps.length !== 1) bad.push(say + 'a gate took it ' + t.jumps.length + ' times, not once'); else if (Math.abs(t.jumps[0].off) > OFF || t.jumps[0].tilt > TILT) bad.push(say + 'it drives into the ring of the gate (' + t.jumps[0].off + ' m off the middle, ' + t.jumps[0].tilt + ' degrees askew)');
      const start = [r.starts.pad, r.starts.dock]; for (const line of t.tracks) for (let i = 1; i < line.length; i++) { const p = line[i]; if (start.some((q) => dist(p, q) < 17)) continue; const hit = S.find((q) => p[0] > q.min[0] - RULE.room + 0.9 && p[0] < q.max[0] + RULE.room - 0.9 && p[1] > q.min[1] - RULE.room + 0.9 && p[1] < q.max[1] + RULE.room - 0.9), pad = pads.find((q) => p[0] > q.min[0] - 2 && p[0] < q.max[0] + 2 && p[1] > q.min[1] - 2 && p[1] < q.max[1] + 2);
        if (hit || pad) { bad.push(say + 'it drives into ' + (hit ? hit.m?.model ?? hit.m?.group : pad.key) + ' at ' + p.map(Math.round).join(', ')); break; } const n = Math.max(0.5, dist(p, line[i - 1])), up = heightAt(d, ...p) - heightAt(d, ...line[i - 1]); if (up / n > LIMITS.driveUp) { bad.push(say + 'the ground is too steep at ' + p.map(Math.round).join(', ')); break; } if ((N.water ?? []).some?.((w) => w.level !== undefined && heightAt(d, ...p) < w.level - 0.3)) { bad.push(say + 'it drives into water at ' + p.map(Math.round).join(', ')); break; } } }
    const guns = gunsOf(d, r.team), seen = watched(r.gates[0]).map((p) => covers(d, guns, p)); if (Math.min(...seen) < RULE.guns) bad.push('only ' + Math.min(...seen) + ' gun(s) of ' + r.team + ' cover the harvester gate in its base: whoever comes through it has to be shot at by ' + RULE.guns);
    return { team: r.team, trips: runs.length, guns: Math.min(...seen), run: Math.round(dist(r.gates[0].at, r.gates[1].at)), round: Math.round(Math.max(...runs.map((t) => t.time ?? 0))) };
  });
  return { bad: [...new Set(bad)], teams };
}
// before a map is built the same data comes straight from the design
export function planned(d) { const p = pathData(d, (x, y) => heightAt(d, x, y)); return { grid: 0, sectors: [...p.boxes.map((box, i) => ({ box, portals: p.grid[i] })), ...p.roads.map((_, i) => ({ box: [0, 0, 0, 0, 0, 0], road: i, portals: p.portals.filter((q) => q.road === i).map((q) => q.id) }))], portals: p.portals.map((q) => ({ box: [...q.at, 0.5, 0.5, 1], sectors: [q.sector, q.box], id: q.id, road: q.road, n: q.n, part: 0 })), roads: new Map(p.roads.map((q, i) => [i, { flags: 0x28, points: q.points }])) }; }

if (import.meta.url === pathToFileURL(path.resolve(process.argv[1] ?? '')).href) {
  const d = loadDesignFile(process.argv[2]); if (!hasHarvesterGates(d)) { console.log('this map has no harvester gates'); process.exit(0); }
  const lsd = readMix(process.argv[3]).entries.find((e) => /\.lsd$/i.test(e.name)), r = judge(d, readPathData(Buffer.from(lsd.data)));
  for (const t of r.teams) console.log(t.team + ': ' + t.trips + ' trips driven on paper, the gate goes ' + t.run + ' m, ' + t.guns + ' guns cover it, the longest trip takes ' + t.round + ' s'); for (const b of r.bad.slice(0, 12)) console.log('PROBLEM ' + b); console.log('HARVESTER GATE FAULTS ' + r.bad.length); process.exit(r.bad.length ? 1 : 0);
}
