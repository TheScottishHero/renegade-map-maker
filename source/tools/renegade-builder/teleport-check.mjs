// teleport-check.mjs (29 Dec 2026): reads the teleporters back from the finished map, as the game will, and tries them on the built ground.
//   both ways       every pad sends to its own other pad, and somebody who arrives is let go there (or he hangs on a ladder of air for ever)
//   no ping-pong    where he is let go lies outside every pad: E counts as long as it is held
//   free            a floor under the arrival, room for a body and its head, and the glowing floor lies inside the box that listens to E
//   by running in   the doors that take a soldier along without E (walk-gate.mjs) are there, really move, and have a free way
//   on foot         both pads can be walked to from the base, so a pad is a short cut and never the only way
//   not a base      nobody comes out inside a base; both halves have the same number of pads at like distances
// Usage: node teleport-check.mjs <design> <built mix>      exit 0 good (or no teleporters asked and none there), 1 faults, 2 cannot read
import { pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { readMap, walk } from './sound-check.mjs';
import { KIND, linksOf, readTelepads } from './telepads.mjs'; import { readDoors } from './tank-gate.mjs'; import { SOLDIERS, walkDoors, walkFaults } from './walk-gate.mjs';

const inside = (p, z, g = 0) => p.every((v, k) => Math.abs(v - z.c[k]) <= z.e[k] + g), flat = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const inBase = (x, y) => Math.abs(x) > 138 && Math.abs(y) < 120;
// links: what the map says. ground: { column(x, y) -> heights of solid faces, reach(x, y, z) -> walked there } or nothing, to judge the numbers alone
export function teleportFaults(links, wanted, ground = null) {
  const out = [], pads = [], chosen = new Map(wanted.filter((w) => w.chosen).map((w) => ['Teleporter ' + w.name, w.chosen]));   // chosen: a person said where it goes, so it may lead into a base or a short way
  if (links.length !== wanted.length) out.push('the design has ' + wanted.length + ' pairs of teleporters, the map ' + links.length);
  for (const l of links) {
    const on = l.moves.filter((m) => m.kind === KIND.ON), off = l.moves.filter((m) => m.kind !== KIND.ON), say = (s) => out.push('teleporter ' + l.name + ': ' + s);
    if (l.ladder !== -1) say('it has ladder number ' + l.ladder + ': only one player at a time could use it');
    if (on.length !== 2) { say(on.length + ' pads instead of 2'); continue; }
    on.forEach((m, i) => {
      const other = on[1 - i], out1 = off.filter((q) => inside(m.to, q.zone, -0.2)), at = m.zone.c.map((v) => +v.toFixed(1)).join(', '); pads.push({ l: l.name, p: m.zone.c });
      if (!inside(m.to, other.zone, 0.3)) say('the pad at ' + at + ' does not send to the other pad');
      for (const k of [KIND.OFF_UP, KIND.OFF_DOWN]) if (!out1.some((q) => q.kind === k)) say('nobody lets go of the ladder where the pad at ' + at + ' sends him');
      for (const q of out1) {
        if (on.some((z) => inside(q.to, z.zone, 0.5))) say('who steps off stands on a pad again and goes back and forth while E is held');
        if (flat(q.to, other.zone.c) > 6) say('he is let go ' + flat(q.to, other.zone.c).toFixed(0) + ' m from the other pad');
        if (!chosen.has(l.name) && inBase(q.to[0], q.to[1])) say('it comes out inside a base');
        if (ground) {
          for (const [dx, dy] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const h = ground.column(q.to[0] + dx, q.to[1] + dy), floor = Math.max(...h.filter((z) => z < q.to[2] + 0.45), -1e9); if (q.to[2] - floor > 0.8) say('no floor where he is let go (' + q.to.map((v) => v.toFixed(1)).join(', ') + ')'); else if (h.some((z) => z > floor + 0.5 && z < floor + 2)) say('something stands where he is let go (' + q.to.map((v) => v.toFixed(1)).join(', ') + ')'); }
          if (!ground.reach(q.to[0], q.to[1], q.to[2])) say('nobody can walk to ' + q.to.map((v) => v.toFixed(0)).join(', '));
        }
      }
      if (ground) { const floor = ground.column(m.zone.c[0] + 0.3, m.zone.c[1] + 0.2).filter((z) => Math.abs(z - m.zone.c[2]) < m.zone.e[2]); if (!floor.length) say('there is no pad to stand on at ' + at); }
    });
    if (flat(on[0].zone.c, on[1].zone.c) < (chosen.has(l.name) ? 12 : 60)) say('its pads are only ' + flat(on[0].zone.c, on[1].zone.c).toFixed(0) + ' m apart');
  }
  const run = (s) => links.filter((l) => !chosen.has(l.name) && l.moves[0] && Math.sign(l.moves[0].zone.c[0]) === s).map((l) => { const [a, b] = l.moves.filter((m) => m.kind === KIND.ON); return a && b ? flat(a.zone.c, b.zone.c) : 0; }).sort((a, b) => a - b), W = run(-1), E = run(1);
  if (W.length !== E.length || W.some((v, i) => Math.abs(v - E[i]) > 8)) out.push('the two halves do not have the same teleporters');
  return [...new Set(out)];
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [name, mix] = process.argv.slice(2); if (!mix) { console.log('usage: node teleport-check.mjs <design> <built mix>'); process.exit(2); }
  const d = loadDesignFile(name), wanted = linksOf(d), { entries } = readMix(mix), get = (x) => entries.find((e) => e.name.toLowerCase().endsWith(x))?.data; if (!get('.ldd') || !get('.ddb')) { console.log('no level data in ' + mix); process.exit(2); }
  const links = readTelepads(Buffer.from(get('.ldd')), Buffer.from(get('.ddb'))); if (!links.length && !wanted.length) { console.log('no teleporters in this map'); process.exit(0); }
  const { tris } = readMap(mix), ext = { x: d.extent.x ?? d.extent[0], y: d.extent.y ?? d.extent[1] }, pad = (d.terrain?.flat ?? []).find((f) => f.key === 'spawn'), reach = walk(tris, pad ? [(pad.min[0] + pad.max[0]) / 2, (pad.min[1] + pad.max[1]) / 2] : [-360, 0], { ext });
  const column = (x, y) => tris.column(x, y, (t) => t.solid).map((h) => h.z), doors = walkDoors(d), bad = [...teleportFaults(links, wanted, { column, reach }), ...walkFaults(readDoors(entries, SOLDIERS), doors, column)];
  for (const l of links) { const on = l.moves.filter((m) => m.kind === KIND.ON); console.log(l.name + ': ' + on.map((m) => m.zone.c.map((v) => v.toFixed(1)).join(', ')).join('  <->  ') + (on.length === 2 ? ', ' + flat(on[0].zone.c, on[1].zone.c).toFixed(0) + ' m' : '')); }
  for (const b of bad) console.log('FAIL ' + b); console.log(links.length + ' pairs of teleporters, ' + bad.length + ' faults'); process.exit(bad.length ? 1 : 0);
}
