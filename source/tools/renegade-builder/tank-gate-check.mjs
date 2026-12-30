// tank-gate-check.mjs (29 Dec 2026): reads the tank gates back from the finished map, as the game will get them, and drives through them on the built ground.
//   four doors a pair    each side of each gate has one, it opens for vehicles, has no lock, and pushes what is in its way
//   taken whoever is seen    the block reaches as far as the longest box round a vehicle (tank-gate.mjs, "what the trigger sees"), or a medium tank bars the gate for good
//   one jump after the other, each at once, none back    a small hop, up, across, down (tank-gate.mjs, "time")
//   nothing in the way    a Mammoth is swept along the three ways: over the gate, across and down on the other side
//   level and free where it comes out, away from the gate it came out of
// Usage: node tank-gate-check.mjs <design> <built mix>      exit 0 good (or no tank gates asked and none there), 1 faults, 2 cannot read
import { pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { readMap } from './sound-check.mjs';
import { GATE, MAMMOTH, RULE, readDoors, restHits, tankDoors } from './tank-gate.mjs';

const near = (a, b, g = 0.05) => a.every((v, k) => Math.abs(v - b[k]) <= g);
// longest: how far ahead of its body the box round a vehicle reaches at most (medium tank 11.2 m)
export const AHEAD = 11.2;
// column(x, y) -> heights of solid faces that stop a vehicle
export function gateFaults(doors, wanted, column = null) {
  const out = []; if (doors.length !== wanted.length) out.push('the design has ' + wanted.length + ' tank gate doors, the map ' + doors.length);
  if (new Set(doors.map((q) => q.number)).size !== doors.length) out.push('two doors have the same number: the host opens one and the other players see another');
  for (const w of wanted) {
    const q = doors.find((o) => o.model.toUpperCase() === w.model), say = (s) => out.push('tank gate ' + w.name + ' at ' + w.at.map((v) => Math.round(v)).slice(0, 2) + ', driving ' + (w.out[0] ? (w.out[0] > 0 ? 'east' : 'west') : w.out[1] > 0 ? 'north' : 'south') + ': ' + s); if (!q) { say('its door is not in the map'); continue; }
    if (!q.known || !q.hasModel) { say('its door has no ' + (q.known ? 'model' : 'definition')); continue; }
    if (!q.vehicles) say('it does not open for vehicles'); if (q.locked) say('it is locked'); if (!q.push || !q.defPush || !q.runs) say('it does not push'); if (q.plays.toUpperCase() !== w.model + '.' + w.model) say('it plays ' + q.plays); if (!near(q.at, w.at)) say('its door stands somewhere else');
    const b = q.blocks; if (b.length !== 4 || b.some((k) => !k.solid || !k.jumps)) { say('a block of it does not jump'); continue; }
    if (b.some((k, i) => i && k.at - b[i - 1].at < 3)) say('no time between two of its jumps: the game loses a vehicle, which hangs in the air over the gate');
    if (!(b[0].jump[2] > 2 * b[0].e[2] + 0.5 && b[0].jump[2] < 3.5)) say('it does not begin with a small hop: a soldier who goes through falls from the sky and dies');
    if (b.some((k) => !k.jump.some(Boolean))) { say('a block of it does not move: the game does not read its recording'); continue; }
    const f = w.out.map((v) => -v), a = f[0] ? 0 : 1, t = q.trigger, face = Math.max(...[-1, 1].map((s) => (t.c[a] + s * t.e[a]) * f[a])), reach = Math.min(...[0, 1].map((n) => Math.max(...[-1, 1].map((s) => (b[n].c[a] + s * b[n].e[a]) * f[a]))));   // metres in front of the blue, on the side of whoever drives in
    if (Math.min(...[-1, 1].map((s) => (t.c[a] + s * t.e[a]) * f[a])) < 0) say('whoever stands on the other side sets it off'); if (reach < face + AHEAD) say('its block reaches ' + reach.toFixed(1) + ' m and a medium tank is seen at ' + (face + AHEAD).toFixed(1) + ' m: it would bar the gate and stay');
    // a big tank with its nose at the wall, and one that is seen as early as possible
    const start = [q.at[0], q.at[1], q.at[2] + GATE.top], ways = [b[0].jump.map((v, k) => v + b[1].jump[k]), b[2].jump, b[3].jump], half = [f[0] ? MAMMOTH.long / 2 : MAMMOTH.wide / 2, f[0] ? MAMMOTH.wide / 2 : MAMMOTH.long / 2];
    for (const nose of [0.1, reach]) {
      const c = [start[0] + f[0] * (nose + MAMMOTH.long / 2), start[1] + f[1] * (nose + MAMMOTH.long / 2), start[2]], high = c[2] + ways[0][2], end = c.map((v, k) => v + ways[0][k] + ways[1][k] + ways[2][k]), gone = (end[0] - w.to[0]) * w.out[0] + (end[1] - w.to[1]) * w.out[1];
      if (gone + MAMMOTH.long / 2 > 0.3) say('it lands too far out'); if (RULE.land + gone - MAMMOTH.long / 2 < 1.2) say('it lands in the ring');
      if (!column) continue; const spots = [-1, -0.5, 0, 0.5, 1].flatMap((i) => [-1, -0.5, 0, 0.5, 1].map((k) => [i * half[0] * 0.98, k * half[1] * 0.98])), over = (x, y, lo, hi) => spots.some(([i, k]) => column(x + i, y + k).some((z) => z > lo && z < hi));
      if (over(c[0], c[1], c[2] + 0.6, high)) say('something is over the gate: a tank cannot go up'); if (over(end[0], end[1], end[2] - 0.6, high + MAMMOTH.high)) say('something is over the way out: a tank cannot come down');
      const l = Math.hypot(ways[1][0], ways[1][1]), n = Math.ceil(l / 2); for (let i = 0; i <= n; i++) if (over(c[0] + ways[1][0] * i / n, c[1] + ways[1][1] * i / n, high - 1, high + MAMMOTH.high)) { say('something stands in the way high up'); break; }
      const floor = spots.map(([i, k]) => Math.max(...column(end[0] + i, end[1] + k).filter((z) => z < end[2] + 0.6), -1e9)); if (floor.some((z) => end[2] - z > 4)) say('no ground where a tank comes out'); else if (Math.max(...floor) - Math.min(...floor) > 1.8) say('the ground where a tank comes out is not level');
    }
  }
  for (const h of restHits(doors.filter((q) => q.blocks?.length).map((q) => ({ ...q, blocks: q.blocks.map((b) => ({ box: b, jump: b.jump })) })))) out.push('a way through the gates is barred high up: ' + h);
  return [...new Set(out)];
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [name, mix] = process.argv.slice(2); if (!mix) { console.log('usage: node tank-gate-check.mjs <design> <built mix>'); process.exit(2); }
  const wanted = tankDoors(loadDesignFile(name)), doors = readDoors(readMix(mix).entries); if (!wanted.length && !doors.length) { console.log('no tank gates in this map'); process.exit(0); }
  // the upper half of the ring stops shots only, and so do marks of its kind: what stops a tank is what is solid to bodies
  const { tris } = readMap(mix), bad = gateFaults(doors, wanted, (x, y) => tris.column(x, y, (t) => t.solid).map((h) => h.z));
  for (const q of wanted) console.log(q.name + ': ' + q.at.map((v) => v.toFixed(0)).join(', ') + ' -> ' + q.to.map((v) => v.toFixed(0)).join(', ') + ' at height ' + q.high.toFixed(0));
  for (const b of bad) console.log('FAIL ' + b); console.log(wanted.length / 4 + ' pairs of tank gates, ' + bad.length + ' faults'); process.exit(bad.length ? 1 : 0);
}
