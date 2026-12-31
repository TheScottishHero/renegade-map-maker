// calm-map.mjs (29 Dec 2026, the owner: "this snow kills it. The weather snow effect. So we need effects an option on the tool to disable them"): switches the weather and our map effects off in a finished map.
// Falling snow, rain and ash are thousands of little pictures the game draws anew in every frame. Every number is overwritten where it stands, so nothing in the file moves and nothing else changes.
//   weather: the values the level keeps (WeatherMgrClass, numbers 28 to 45: rain, snow, ash), the script dp88_randomWeather (never changes anything, no snow, rain, ash or lightning), the fog of JFW_Fog_Create
//   effects: ion storm, rockets, meteors, gas, air strikes, nuclear strikes: their spawners are switched off where they stand, and nothing in the map switches them on
import { isStorm } from './ion-storm.mjs'; import { isRain } from './rocket-rain.mjs'; import { isStrike } from './sky-strikes.mjs'; import { isEvent } from './map-events.mjs';
const SAVED = 0x11020245, zero = (t) => t.replace(/\d/g, '0');
const chunks = (b, s, e) => { const o = []; for (let p = s; p + 8 <= e;) { const raw = b.readUInt32LE(p + 4), de = p + 8 + (raw & 0x7fffffff); if (de > e) break; o.push({ t: b.readUInt32LE(p), s: p + 8, e: de, more: raw >>> 31 }); p = de; } return o; };
const micros = (b, k) => { const o = []; for (let q = k.s; q + 2 <= k.e; q += 2 + b[q + 1]) o.push([b[q], q + 2, b[q + 1]]); return o; }, find = (b, k, t) => (k.more ? chunks(b, k.s, k.e).flatMap((q) => (q.t === t ? [q] : find(b, q, t))) : []);
// the fields of dp88_randomWeather: 2 how likely a change is, 7 to 9 how likely snow, rain, ash, 10 and 11 how thick, 12 and 13 lightning
const OFF = [2, 7, 8, 9, 10, 11, 12, 13];
export function weatherIn(entries) {
  const out = []; for (const e of entries.filter((q) => /\.l[sd]d$/i.test(q.name))) {
    const b = Buffer.from(e.data), t = b.toString('latin1');
    for (let p = b.indexOf(Buffer.from([0x45, 0x02, 0x02, 0x11])); p >= 0; p = b.indexOf(Buffer.from([0x45, 0x02, 0x02, 0x11]), p + 4)) { const n = b.readUInt32LE(p + 4) & 0x7fffffff; if (b.readUInt32LE(p) !== SAVED || n < 100 || n > 1000 || p + 8 + n > b.length) continue; const thick = micros(b, { s: p + 8, e: p + 8 + n }).filter(([id, , l]) => id >= 28 && id <= 45 && l === 4); out.push({ file: e.name, what: 'saved', at: thick.map(([, a]) => a), on: thick.some(([, a]) => b.readFloatLE(a) !== 0) }); }
    for (const m of t.matchAll(/dp88_randomWeather\0?[\s\S]{1,8}?(\d[\d.]*(?:,-?[\d.]+){13,})/g)) { const f = m[1].split(','); out.push({ file: e.name, what: 'script', at: m.index + m[0].length - m[1].length, says: m[1], to: f.map((v, i) => (OFF.includes(i) ? zero(v) : v)).join(','), on: OFF.some((i) => +f[i]) }); }
    for (const m of t.matchAll(/JFW_Fog_Create\0?[\s\S]{1,8}?(1(?:,-?[\d.]+){5})/g)) out.push({ file: e.name, what: 'fog', at: m.index + m[0].length - m[1].length, says: m[1], to: '0' + m[1].slice(1), on: true });
  } return out;
}
// our effect spawners that stand in the level: [{ id, kind, at, on }]. A placed spawner keeps its own switch (number 6), and that one counts, not the one of its definition (spawn.cpp)
const KIND = [['ion storm', isStorm], ['rocket bombardment', isRain], ['strikes from the sky', isStrike], ['map events', isEvent]];
export function effectsIn(entries) {
  const e = entries.find((q) => /\.ldd$/i.test(q.name)); if (!e) return []; const b = Buffer.from(e.data);
  return find(b, { more: 1, s: 0, e: b.length }, 0x3c7f88ce).flatMap((k) => { const m = micros(b, k), id = m.find(([i]) => i === 3), sw = m.find(([i]) => i === 6); if (!id) return []; const n = b.readUInt32LE(id[1]), kind = KIND.find(([, is]) => is(n))?.[0]; return kind ? [{ id: n, kind, at: sw?.[1], on: sw ? !!b[sw[1]] : true }] : []; });
}
export function calm(entries) {
  const made = entries.map((e) => ({ ...e, data: Buffer.from(e.data) })), of = (n) => made.find((e) => e.name === n).data, W = weatherIn(entries), S = effectsIn(entries), ldd = made.find((e) => /\.ldd$/i.test(e.name));
  for (const w of W) { if (w.what === 'saved') for (const a of w.at) of(w.file).writeFloatLE(0, a); else of(w.file).write(w.to, w.at, 'latin1'); }
  for (const s of S) if (s.at) ldd.data[s.at] = 0;
  const bad = []; if (weatherIn(made).some((w) => w.on)) bad.push('some weather is still on'); if (effectsIn(made).length !== S.length || effectsIn(made).some((s) => s.on)) bad.push('some map effect is still on'); if (made.some((e, i) => e.data.length !== entries[i].data.length)) bad.push('a file changed its length');
  return { entries: made, report: { weather: W.some((w) => w.on), effects: [...new Set(S.filter((s) => s.on).map((s) => s.kind))], bad } };
}
