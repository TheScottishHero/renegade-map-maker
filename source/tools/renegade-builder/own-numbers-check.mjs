// own-numbers-check.mjs (29 Dec 2026): in the finished map no two parts that move or can be destroyed share the number by which the game tells the players about them.
// Usage: node own-numbers-check.mjs <built mix>      exit 0 good, 1 shared numbers, 2 cannot read
import { pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { valueAt } from './lsd-gen.mjs';
export function sharedNumbers(statics) {
  const by = new Map(); for (const s of statics) { const at = valueAt(s.raw, 0x660055, 7); if (at < 0) continue; const n = s.raw.readUInt32LE(at); by.set(n, [...(by.get(n) ?? []), s.name.split('.')[0]]); }
  return [...by.values()].filter((l) => l.length > 1);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const lsd = readMix(process.argv[2]).entries.find((e) => /\.lsd$/i.test(e.name)); if (!lsd) { console.log('no level file in ' + process.argv[2]); process.exit(2); }
  const bad = sharedNumbers(readStatics(Buffer.from(lsd.data))); for (const l of bad) console.log('FAIL ' + l.slice(0, 6).join(', ') + ' share one number: the players would see the wrong one move'); console.log(bad.length ? bad.length + ' shared numbers' : 'every part has a number of its own'); process.exit(bad.length ? 1 : 0);
}
