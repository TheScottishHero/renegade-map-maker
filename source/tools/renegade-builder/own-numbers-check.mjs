// own-numbers-check.mjs (29 Dec 2026): in the finished map no two parts that move or can be destroyed share the number by which the game tells the players about them,
// and none has the number of a game object (30 Dec: silos and tank gates had those of the base turrets. The game stopped while loading: "Object ID collision found, unable to continue").
// Usage: node own-numbers-check.mjs <built mix>      exit 0 good, 1 shared numbers, 2 cannot read
import { pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { valueAt } from './lsd-gen.mjs'; import { objectIds } from './id-collision-check.mjs';
export function sharedNumbers(statics) {
  const by = new Map(); for (const s of statics) { const at = valueAt(s.raw, 0x660055, 7); if (at < 0) continue; const n = s.raw.readUInt32LE(at); by.set(n, [...(by.get(n) ?? []), s.name.split('.')[0]]); }
  return [...by.values()].filter((l) => l.length > 1);
}
// the numbers of all game objects: soldiers' spawners, turrets, harvester, zones, buildings
export const objectNumbers = (entries) => objectIds(entries).filter((r) => r.type === 0x364ca02f).map((r) => r.id);
// everything the game puts in its one list: game objects and moving parts together. Plain parts (0x20109) are not in it
export function doubles(entries) {
  const by = new Map(), add = (n, what) => by.set(n, [...(by.get(n) ?? []), what]); for (const n of objectNumbers(entries)) add(n, 'a game object');
  for (const s of readStatics(Buffer.from(entries.find((e) => /\.lsd$/i.test(e.name)).data))) { const at = s.cls === 0x20109 ? -1 : valueAt(s.raw, 0x660055, 7); if (at >= 0) add(s.raw.readUInt32LE(at), s.name.split('.')[0]); }
  return [...by].filter(([n, l]) => n && l.length > 1).map(([n, l]) => ({ n, l }));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const entries = readMix(process.argv[2]).entries; if (!entries.some((e) => /\.lsd$/i.test(e.name))) { console.log('no level file in ' + process.argv[2]); process.exit(2); }
  const bad = doubles(entries); for (const { n, l } of bad) console.log('FAIL ' + l.slice(0, 6).join(', ') + ' share number ' + n + ': the game stops while loading ("Object ID collision found")'); console.log(bad.length ? bad.length + ' shared numbers' : 'every part and every object has a number of its own'); process.exit(bad.length ? 1 : 0);
}
