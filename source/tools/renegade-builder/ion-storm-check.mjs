// ion-storm-check.mjs (29 Dec 2026): reads the ion storm back from the finished map, as the game will get it, and plays the first quarter of an hour of it on paper.
//   asked for: every place has a spawner, its film, and everything the film names is there. The beam gathers first and strikes 10.7 s later. The blast comes last, or it would take the
//   film's own object away and leave the beacon standing. Each place lies on the ground under the open sky, outside the bases, the same on both sides, and strikes are spread over time
// Usage: node ion-storm-check.mjs <design> <built mix>      exit 0 good (or no storm asked and none there), 1 faults, 2 cannot read
import { pathToFileURL } from 'node:url'; import path from 'node:path';
import { loadDesignFile } from './check-object-placement.mjs';
import { readMix } from './mix-lib.mjs';
import { definitions } from './vaults.mjs';
import { floorsAt, objectsOf, solidOf } from './faster-map.mjs';
import { NAMES, RULE, isStorm, pointsOf } from './ion-storm.mjs';

const kids = (b, s, e) => { const o = []; for (let p = s; p + 8 <= e;) { const raw = b.readUInt32LE(p + 4), de = p + 8 + (raw & 0x7fffffff); if (de > e) break; o.push({ t: b.readUInt32LE(p), ds: p + 8, de, c: raw >>> 31 }); p = de; } return o; };
const micros = (b, k) => { const o = []; for (let q = k.ds; q + 2 <= k.de; q += 2 + b[q + 1]) o.push([b[q], b.subarray(q + 2, q + 2 + b[q + 1])]); return o; }, word = (b) => b.toString('latin1').replace(/\0.*$/s, '');
const all = (b, k, t) => (k.c ? kids(b, k.ds, k.de).flatMap((q) => (q.t === t ? [q] : all(b, q, t))) : []);
export function readStorm(entries, mine = isStorm) {
  const file = (re) => { const e = entries.find((q) => re.test(q.name)); return e && Buffer.from(e.data); }, ldd = file(/\.ldd$/i), ddb = file(/\.ddb$/i); if (!ldd || !ddb) throw new Error('no level in this file');
  const defs = new Map(), names = new Map(), whole = (b) => ({ c: 1, ds: 0, de: b.length });
  const root = kids(ddb, 0, ddb.length).find((k) => k.t === 0x101), list = kids(ddb, root.ds, root.de).find((k) => k.t === 0x101);
  for (const r of kids(ddb, list.ds, list.de)) { const n = all(ddb, r, 0x100)[0]; if (!n) continue; const m = new Map(micros(ddb, n)); if (!m.get(1) || !m.get(3)) continue; const id = m.get(1).readUInt32LE(0); names.set(word(m.get(3)), { id, kind: r.t }); const s = all(ddb, r, 0x3c704877)[0]; if (s) { const v = micros(ddb, s), one = (i) => v.find((q) => q[0] === i)?.[1]; defs.set(id, { pool: v.filter((q) => q[0] === 1).map((q) => q[1].readUInt32LE(0)), delay: one(5).readFloatLE(0), vary: one(8).readFloatLE(0), off: !!one(20)?.[0], scripts: v.filter((q) => q[0] === 18).map((q, i) => [word(q[1]), word(v.filter((w) => w[0] === 19)[i]?.[1] ?? Buffer.alloc(1))]) }); } }
  const points = all(ldd, whole(ldd), 0x3c7f88ce).map((k) => new Map(micros(ldd, k))).filter((m) => mine(m.get(3)?.readUInt32LE(0))).map((m) => { const id = m.get(3).readUInt32LE(0), d = defs.get(id), tm = m.get(7) ?? m.get(2), name = d?.scripts[0]?.[1], f = name && entries.find((e) => e.name.toLowerCase() === name.toLowerCase()); return { id, at: [12, 28, 44].map((o) => tm.readFloatLE(o)), ...d, film: f && Buffer.from(f.data).toString('latin1').split(/\r?\n/).filter((l) => l && l[0] !== ';').map((l) => { const [, time, what, rest] = /^(\S+)\s+(\w+),?\s*(.*)$/.exec(l); return { time: +time, what, say: rest.split(',').map((v) => v.trim().replace(/^"|"$/g, '')), long: l.length }; }) }; });
  return { points, names };
}
export function judge(points, { known, height, inBase, asked, waves }) {
  const bad = [], hits = []; if (points.length !== asked) bad.push(points.length + ' places in the map, ' + asked + ' asked for');
  points.forEach((p, i) => {
    const me = 'place ' + (i + 1) + ' (' + p.at.map((v) => v.toFixed(0)).join(', ') + ')', say = (t) => bad.push(me + ': ' + t);
    if (!p.film) return say('has no film'); if (p.off) say('is switched off'); if (p.scripts?.[0]?.[0] !== 'Test_Cinematic') say('has not the script of the game');
    if (p.film.some((l, k) => k && l.time < p.film[k - 1].time) || p.film.some((l) => l.long > 190 || !(l.time >= 0))) say('its film is out of order');
    const of = (name) => p.film.findIndex((l) => l.say.includes(name)), g = of(NAMES.gather), s = of(NAMES.strike), b = of(NAMES.blast), gone = p.film.findIndex((l) => l.what === 'Destroy_Object' && l.say[0] === '1');
    if ([g, s, b, gone].some((v) => v < 0)) return say('its film has no beam, no blast or never takes the beacon away');
    if (Math.abs(p.film[b].time - p.film[g].time - RULE.gather) > 0.05 || p.film[s].time !== p.film[b].time) say('the blast does not come with the beam'); if (gone > b || s > b) say('the blast comes before the rest of the film'); if (p.film[b].say[1] !== p.film[g].say[0]) say('the blast has no place');
    for (const l of p.film) if (/Create_Real_Object|Create_Explosion/.test(l.what)) { const n = l.what === 'Create_Explosion' ? l.say[0] : l.say[1]; if (!known(n)) say('the game has no ' + n); }
    const h = height(p.at[0], p.at[1]); if (h === null || Math.abs(h - p.at[2]) > 0.6) say(h === null ? 'there is no ground' : 'stands ' + (p.at[2] - h).toFixed(1) + ' m over the ground, or something covers it'); if (inBase(p.at[0], p.at[1])) say('reaches into a base');
    if (!points.some((q) => Math.hypot(q.at[0] + p.at[0], q.at[1] - p.at[1]) < 0.5)) say('has no twin on the other side');
    for (let t = 0; t < 900; t += p.film.at(-1).time + p.delay) hits.push(t + p.film[b].time);
  });
  hits.sort((a, b) => a - b); const gap = Math.max(hits[0] ?? 0, ...hits.slice(1).map((h, i) => h - hits[i])), first = hits.slice(0, points.length); if (first.some((h, i) => i && h - first[i - 1] < (waves ? 0.3 : 5))) bad.push('two places strike at the same moment'); if (gap > 90) bad.push('nothing happens for ' + Math.round(gap) + ' seconds');
  return { bad, strikes: hits.filter((h) => h < 900).length, gap: Math.round(gap) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [name, mix] = process.argv.slice(2); if (!mix) { console.log('usage: node ion-storm-check.mjs <design> <built mix>'); process.exit(2); }
  const d = loadDesignFile(name), entries = readMix(mix).entries, { points, names } = readStorm(entries), { byName } = definitions(), asked = pointsOf(d).length; if (!asked && !points.length) { console.log('no ion storm in this map'); process.exit(0); }
  const g = solidOf(objectsOf(entries).list), r = judge(points, { asked, waves: pointsOf(d).some((p) => p.round), known: (n) => names.has(n) || byName.has(n), height: (x, y) => floorsAt(g, x, y).map(([z]) => z).sort((a, b) => b - a)[0] ?? null, inBase: (x, y) => Math.abs(x) > 138 - RULE.reach && Math.abs(y) < 120 + RULE.reach });
  for (const b of r.bad) console.log('FAIL ' + b); console.log(points.length + ' places, ' + r.strikes + ' strikes in the first 15 minutes, never more than ' + r.gap + ' s without one' + (r.bad.length ? '; ' + r.bad.length + ' faults' : ''));
  process.exitCode = r.bad.length ? 1 : 0;
}
