// rocket-rain-check.mjs (29 Dec 2026): reads the bombardment back from the finished map, as the game will get it, and lets every rocket fall on paper.
//   every place has a spawner, its film and its model, and all that the film names is there. At the second a burst goes off its rocket is at that spot, the spot lies on the ground of the
//   finished map, outside the bases, the same on both sides, and far enough from the object that plays the film. No quiet of more than a minute and a half in the first quarter of an hour
// Usage: node rocket-rain-check.mjs <design> <built mix>      exit 0 good (or none asked and none there), 1 faults, 2 cannot read
import { pathToFileURL } from 'node:url'; import path from 'node:path';
import { loadDesignFile } from './check-object-placement.mjs';
import { readMix } from './mix-lib.mjs';
import { definitions } from './vaults.mjs';
import { floorsAt, objectsOf, solidOf } from './faster-map.mjs';
import { readStorm } from './ion-storm-check.mjs';
import { NAMES, RULE, isRain, pointsOf } from './rocket-rain.mjs';

const kids = (b, s, e) => { const o = []; for (let p = s; p + 8 <= e;) { const raw = b.readUInt32LE(p + 4), de = p + 8 + (raw & 0x7fffffff); if (de > e) break; o.push({ t: b.readUInt32LE(p), ds: p + 8, de }); p = de; } return o; }, word = (b) => b.toString('latin1').replace(/\0.*$/s, '');
// where a bone of the model is at a second of its film
export function readSalvo(b) {
  const top = kids(b, 0, b.length), tree = top.find((k) => k.t === 0x100), anim = top.find((k) => k.t === 0x280), lod = top.find((k) => k.t === 0x700); if (!tree || !anim || !lod) throw new Error('no bones, no movement or no list of parts');
  const piv = kids(b, tree.ds, tree.de).find((k) => k.t === 0x102), bones = new Map(); for (let p = piv.ds, i = 0; p + 60 <= piv.de; p += 60, i++) { const f = (o) => b.readFloatLE(p + o); bones.set(word(b.subarray(p, p + 16)), { i, at: [f(20), f(24), f(28)], q: [f(44), f(48), f(52), f(56)], keys: [] }); }
  const parts = kids(b, anim.ds, anim.de), head = parts.find((k) => k.t === 0x281), frames = b.readUInt32LE(head.ds + 36), rate = b.readUInt16LE(head.ds + 40), list = [...bones.values()];
  for (const k of parts.filter((q) => q.t === 0x282)) { const n = b.readUInt32LE(k.ds), bone = list[b.readUInt16LE(k.ds + 4)]; if (b[k.ds + 7] !== 7) throw new Error('a rocket moves along another line than its nose'); for (let j = 0; j < n; j++) bone.keys.push([b.readUInt32LE(k.ds + 8 + j * 8) & 0x7fffffff, b.readFloatLE(k.ds + 12 + j * 8)]); }
  const hung = kids(b, lod.ds, lod.de).filter((k) => k.t === 0x705).flatMap((k) => kids(b, k.ds, k.de)).filter((k) => k.t === 0x704).map((k) => ({ bone: b.readUInt32LE(k.ds), what: word(b.subarray(k.ds + 4, k.de)) }));
  const at = (name, t) => { const o = bones.get(name); if (!o) return null; const f = t * rate, [a, z] = o.keys, x = a ? a[1] + (z[1] - a[1]) * Math.min(1, (f - a[0]) / (z[0] - a[0])) : 0, [i, j, k, w] = o.q, nose = [1 - 2 * (j * j + k * k), 2 * (i * j + k * w), 2 * (i * k - j * w)]; return o.at.map((v, m) => v + nose[m] * x); };
  return { bones, at, hung, seconds: (frames - 1) / rate };
}
export function judge(points, { known, height, inBase, asked, model }) {
  const bad = [], salvos = []; if (points.length !== asked) bad.push(points.length + ' places in the map, ' + asked + ' asked for');
  points.forEach((p, i) => {
    const me = 'place ' + (i + 1) + ' (' + p.at.map((v) => v.toFixed(0)).join(', ') + ')', say = (t) => bad.push(me + ': ' + t); if (!p.film) return say('has no film'); if (p.off) say('is switched off'); if (p.scripts?.[0]?.[0] !== 'Test_Cinematic') say('has not the script of the game');
    if (p.film.some((l, k) => k && l.time < p.film[k - 1].time) || p.film.some((l) => l.long > 190 || !(l.time >= 0))) say('its film is out of order');
    const start = p.film.find((l) => l.what === 'Create_Object'), play = p.film.find((l) => l.what === 'Play_Animation'); if (!start || !play) return say('its film shows no rockets'); let s; try { s = model(start.say[1]); } catch (e) { return say('its rockets cannot be read: ' + e.message); } if (!s) return say('the model ' + start.say[1] + ' is not in the map');
    if (play.say[1] !== start.say[1] + '.' + start.say[1] || play.time !== start.time) say('the rockets do not move'); const many = [...s.bones.keys()].filter((n) => /^HIT/.test(n)).length; if (many < 8 || many > 36) say(many + ' rockets: a salvo has 8 to 36'); if (s.hung.length !== many || s.hung.some((h) => h.what !== NAMES.rocket)) say(s.hung.length + ' rockets hang in it, not ' + many);
    const blasts = p.film.filter((l) => l.what === 'Create_Explosion'), bursts = p.film.filter((l) => l.what === 'Create_Real_Object' && l.say[3]); if (blasts.length !== many || bursts.length !== many) say(blasts.length + ' blasts and ' + bursts.length + ' bursts, not ' + many);
    for (const l of p.film) if (/Create_Real_Object|Create_Explosion/.test(l.what)) { const n = l.what === 'Create_Explosion' ? l.say[0] : l.say[1]; if (!known(n)) say('the game has no ' + n); }
    for (const l of blasts) {
      const n = l.say[2], hit = s.at(n, 0), k = n.replace(/\D/g, ''), r = s.at('ROCKET' + k, l.time - start.time), it = 'rocket ' + k; if (!hit || !r) { say(it + ' has no place'); continue; } if (Math.hypot(...hit.map((v, j) => v - r[j])) > 1.5) say(it + ' is ' + Math.hypot(...hit.map((v, j) => v - r[j])).toFixed(1) + ' m away when it bursts');
      const before = s.at('ROCKET' + k, l.time - start.time - 1); if (before[2] - r[2] < 20) say(it + ' does not come from above'); if (!bursts.some((q) => q.say[3] === n && q.time === l.time)) say(it + ' bursts unseen');
      const x = p.at[0] + hit[0], y = p.at[1] + hit[1], h = height(x, y); if (h === null || Math.abs(h - p.at[2] - hit[2]) > 1) say(it + (h === null ? ' falls where no ground is' : ' bursts ' + (p.at[2] + hit[2] - h).toFixed(1) + ' m over the ground')); if (inBase(x, y)) say(it + ' reaches into a base'); if (Math.hypot(hit[0], hit[1]) < RULE.blast + 1) say(it + ' would blow up its own film');
    }
    if (!points.some((q) => Math.hypot(q.at[0] + p.at[0], q.at[1] - p.at[1]) < 0.5)) say('has no twin on the other side'); for (let t = 0; t < 900; t += p.film.at(-1).time + p.delay) salvos.push(t + blasts[0]?.time);
  });
  salvos.sort((a, b) => a - b); const gap = Math.max(salvos[0] ?? 0, ...salvos.slice(1).map((h, i) => h - salvos[i])); if (gap > 90) bad.push('nothing happens for ' + Math.round(gap) + ' seconds'); return { bad, salvos: salvos.filter((h) => h < 900).length, gap: Math.round(gap) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [name, mix] = process.argv.slice(2); if (!mix) { console.log('usage: node rocket-rain-check.mjs <design> <built mix>'); process.exit(2); }
  const d = loadDesignFile(name), entries = readMix(mix).entries, { points, names } = readStorm(entries, isRain), { byName } = definitions(), asked = pointsOf(d).length; if (!asked && !points.length) { console.log('no rocket bombardment in this map'); process.exit(0); }
  const g = solidOf(objectsOf(entries).list), model = (m) => { const e = entries.find((q) => q.name.toLowerCase() === m.toLowerCase() + '.w3d'); return e && readSalvo(Buffer.from(e.data)); };
  const r = judge(points, { asked, model, known: (n) => names.has(n) || byName.has(n), height: (x, y) => floorsAt(g, x, y).map(([z]) => z).sort((a, b) => b - a)[0] ?? null, inBase: (x, y) => Math.abs(x) > 138 - RULE.blast && Math.abs(y) < 120 + RULE.blast });
  for (const b of r.bad) console.log('FAIL ' + b); console.log(points.length + ' places, ' + r.salvos + ' salvos in the first 15 minutes, never more than ' + r.gap + ' s without one' + (r.bad.length ? '; ' + r.bad.length + ' faults' : '')); process.exitCode = r.bad.length ? 1 : 0;
}
