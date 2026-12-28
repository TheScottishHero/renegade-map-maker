// verify-chunks.mjs - structural check of a built map: every chunk in the level files (.ldd, .lsd, .dep) parses with consistent sizes.
// Usage: node verify-chunks.mjs <map.mix>    exits 1 on any error
import { readMix } from './mix-lib.mjs';
let bad = 0;
for (const e of readMix(process.argv[2]).entries.filter((x) => /\.(ldd|lsd|dep)$/i.test(x.name))) {
  const b = e.data; let n = 0, err = 0;
  (function w(s, end) { let p = s; while (p < end) { if (p + 8 > end) { err++; return; } const raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > end) { err++; return; } n++; if (raw >>> 31) w(p + 8, p + 8 + sz); p += 8 + sz; } })(0, b.length);
  console.log(`${e.name.padEnd(20)} ${String(b.length).padStart(8)} bytes  ${n} chunks  ${err ? err + ' ERRORS' : 'ok'}`); bad += err;
}
process.exit(bad ? 1 : 0);
