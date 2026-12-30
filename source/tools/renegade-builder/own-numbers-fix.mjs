// own-numbers-fix.mjs (30 Dec 2026): repairs a finished map in which a moving part (silo, tank gate, harvester gate) has the number of another object. The game stops while loading such a
// map: "Object ID collision found, unable to continue". Only those numbers change, nothing else in the file. Usage: node own-numbers-fix.mjs <map.mix> <new.mix>
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
import { readMix, writeMix } from './mix-lib.mjs'; import { readStatics } from './lsd-statics-survey.mjs'; import { COPY_IDS, valueAt } from './lsd-gen.mjs';
import { doubles, objectNumbers } from './own-numbers-check.mjs';
export function fixNumbers(entries) {
  const out = entries.map((e) => ({ ...e, data: Buffer.from(e.data) })), lsd = out.find((e) => /\.lsd$/i.test(e.name)), statics = readStatics(lsd.data), taken = new Set(objectNumbers(out)); let next = COPY_IDS, changed = 0;
  const numbers = new Set(statics.map((s) => { const a = valueAt(s.raw, 0x660055, 7); return a < 0 ? -1 : s.raw.readUInt32LE(a); }));
  for (const s of statics) {
    const a = valueAt(s.raw, 0x660055, 7); if (a < 0 || s.cls === 0x20109) continue; const n = s.raw.readUInt32LE(a); if (!taken.has(n)) { taken.add(n); continue; }
    while (taken.has(next) || numbers.has(next)) next++; lsd.data.writeUInt32LE(next, s.p + a); taken.add(next); changed++;
  }
  const left = doubles(out); if (left.length) throw new Error(left.length + ' numbers are still shared'); return { entries: out, changed };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [from, to] = process.argv.slice(2); if (!from || !to || fs.existsSync(to)) { console.log('usage: node own-numbers-fix.mjs <map.mix> <new.mix> (a name that is not taken)'); process.exit(2); }
  const { entries, changed } = fixNumbers(readMix(from).entries); writeMix(to, entries); console.log(changed + ' numbers changed: ' + to);
}
