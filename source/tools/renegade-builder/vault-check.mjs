// vault-check.mjs <design> <built mix>  (31 Dec 2026): reads the keycard rooms back out of a finished map
// Every room needs its own locked door in the doorway, its prizes behind it, and a card of its own colour that lies on the ground far from that door
import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { readMix } from './mix-lib.mjs'; import { readStatics } from './lsd-statics-survey.mjs'; import { CARD, LOOT, VAULTS, spawnerDefs, worldOf } from './vaults.mjs'; import { DOOR_Y, FLOOR, ROOM } from './vault-pieces.mjs';
export const RULE = { far: 60, spots: 4, door: 0.3, floor: 0.8, minutes: [3, 5] };
const kids = (b, s, e) => { const o = []; for (let p = s; p + 8 <= e;) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), de = p + 8 + (raw & 0x7fffffff); if (de > e) break; o.push({ t, p: p + 8, e: de, c: raw >>> 31 }); p = de; } return o; };
// every spawner of the level: its definition, where it stands and the places it can choose from
export function readSpawners(ldd) {
  const out = [], go = (s, e) => { for (const k of kids(ldd, s, e)) { if (k.t !== 0x3c7f88ce) { if (k.c) go(k.p, k.e); continue; } const at = (i) => [ldd.readFloatLE(i + 14), ldd.readFloatLE(i + 30), ldd.readFloatLE(i + 46)], o = { id: 0, at: null, first: 0, points: [] };
    for (let i = k.p; i + 2 <= k.e; i += 2 + ldd[i + 1]) { if (ldd[i] === 3) o.id = ldd.readUInt32LE(i + 2); else if (ldd[i] === 2) o.at = at(i); else if (ldd[i] === 5) o.first = ldd.readFloatLE(i + 2); else if (ldd[i] === 7) o.points.push(at(i)); } out.push(o); } }; go(0, ldd.length); return out;
}
export function judge(vaults, doors, spawners, { height, defs = spawnerDefs() }) {
  const bad = [], idOf = new Map(defs.map((d) => [d.key, d.id])), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const c of Object.keys(VAULTS)) if (vaults.list.filter((q) => q.colour === c).length !== 1) bad.push('there is not exactly one ' + c + ' room');
  for (const q of vaults.list) {
    const v = { at: q.at, yaw: q.yaw }, say = (t) => bad.push(q.colour + ' room: ' + t), spot = worldOf(v, 0, DOOR_Y), floor = q.ground + FLOOR, here = doors.filter((d) => near(d.at, spot) < 2);
    if (here.length !== 1) say(here.length + ' doors in its doorway'); else { const d = here[0]; if (d.name.toUpperCase() !== VAULTS[q.colour].door) say('its doorway has the door ' + d.name + ', which another card opens'); if (near(d.at, spot) > RULE.door || Math.abs(d.at[2] - floor) > RULE.door) say('the door does not fill the doorway'); }
    const inside = ([x, y, z]) => { const dy = (y - q.at[1]) * (q.yaw === 2 ? -1 : 1); return Math.abs(x - q.at[0]) < 7 && dy > DOOR_Y && dy < ROOM.to && Math.abs(z - floor) < 1.5; };
    for (const key of new Set(LOOT.map((l) => l[0]))) { const want = LOOT.filter((l) => l[0] === key).length, got = spawners.filter((s) => s.id === idOf.get(key) && s.points.length && s.points.every(inside)).length; if (got !== want) say(got + ' of ' + want + ' "' + key + '" lie behind the door'); }
    const cards = spawners.filter((s) => s.id === idOf.get('card-' + q.colour)); if (cards.length !== 1) { say(cards.length + ' cards of its colour'); continue; }
    if (Math.abs(cards[0].at?.[0] ?? 0) > 1) say('its card is measured from one side of the map, so that side would get it less often'); if (!(cards[0].first > 10)) say('its first card comes before there are players, always on the same side');
    const places = [...new Map(cards[0].points.map((p) => [p.map((w) => w.toFixed(1)).join(), p])).values()]; if (places.length < RULE.spots) say('its card has only ' + places.length + ' places');
    for (const p of places) { const n = p.map(Math.round).join(); if (near(p, spot) < RULE.far) say('a card lies ' + Math.round(near(p, spot)) + ' m from the door it opens, at ' + n); if (!places.some((o) => Math.abs(o[0] + p[0]) < 2 && Math.abs(o[1] - p[1]) < 2)) say('a card place on one half only, at ' + n); const h = height(...p); if (h === null || Math.abs(p[2] - h - 0.3) > RULE.floor) say(h === null ? 'no ground under the card at ' + n : 'the card at ' + n + ' is ' + (p[2] - h - 0.3).toFixed(1) + ' m off the ground'); }
  }
  const least = (CARD.respawn - CARD.vary / 2) / 60, most = (CARD.respawn + CARD.vary / 2) / 60; if (least < RULE.minutes[0] || most > RULE.minutes[1]) bad.push('a card comes back after ' + least + ' to ' + most + ' minutes');
  return { bad };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { loadDesignFile } = await import('./check-object-placement.mjs'), { floorsAt, objectsOf, solidOf } = await import('./faster-map.mjs'), [name, mix] = process.argv.slice(2); if (!mix) { console.log('usage: node vault-check.mjs <design> <built mix>'); process.exit(2); }
  const vaults = loadDesignFile(name).vaults; if (!vaults) { console.log('no keycard rooms in this map'); process.exit(0); }
  const entries = readMix(mix).entries, file = (r) => Buffer.from(entries.find((e) => r.test(e.name)).data), g = solidOf(objectsOf(entries).list), doors = readStatics(file(/\.lsd$/i)).filter((s) => /^DR_[123]$/i.test(s.name)).map((s) => ({ name: s.name, at: [12, 28, 44].map((k) => s.raw.readFloatLE(s.tRel + k)) }));
  const { bad } = judge(vaults, doors, readSpawners(file(/\.ldd$/i)), { height: (x, y, z) => { const f = floorsAt(g, x, y).map((q) => q[0]); return f.length ? f.sort((a, b) => Math.abs(a - z) - Math.abs(b - z))[0] : null; } });
  if (bad.length) { console.log('FAIL ' + bad.join('\nFAIL ')); process.exit(1); } console.log('PASS ' + vaults.list.length + ' locked rooms: each door has its own card, the prizes lie behind the door and the card at least ' + RULE.far + ' m away');
}
