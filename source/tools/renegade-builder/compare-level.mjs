import { KIT_ROOT } from './kit-root.mjs';
// compare-level.mjs - inventory of a level's data next to stock Under's: every chunk type down to depth 4 in .ldd and .lsd (count, bytes),
// game object classes in the .ldd object list, script names attached, and every sound file (.wav/.mp3) the level files mention.
// Usage: node compare-level.mjs <our map.mix>    -> lines marked MISSING / FEWER show what stock has and we do not.
import { readFileSync } from 'node:fs';
import { readMix } from './mix-lib.mjs';
const S = (KIT_ROOT + '/tools/map-system/stock/C&C_Under/');
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
function inventory(b, maxDepth = 4) {
  const inv = {};
  (function w(s, e, path, d) { for (const k of kids(b, s, e)) { const key = path + '/' + k.t.toString(16); const x = (inv[key] = inv[key] || { n: 0, bytes: 0 }); x.n++; x.bytes += k.de - k.ds; if (k.c && d < maxDepth && !/36a82ea5$|890100$|1060637$|1060638$|4500$|4501$|4601$|4700$|770100$/.test(key)) w(k.ds, k.de, key, d + 1); } })(0, b.length, '', 1);
  return inv;
}
const sounds = (b) => new Set((b.toString('latin1').match(/[A-Za-z0-9_\-]+\.(wav|mp3)/gi) || []).map((s) => s.toLowerCase()));
const scripts = (b) => new Set((b.toString('latin1').match(/M[0-9]{2}_[A-Za-z0-9_]+/g) || []));
const mix = readMix(process.argv[2]).entries; const get = (re) => mix.find((e) => re.test(e.name)).data;
for (const [ext, U, O] of [['ldd', readFileSync(S + 'c&c_under.ldd'), get(/\.ldd$/i)], ['lsd', readFileSync(S + 'c&c_under.lsd'), get(/\.lsd$/i)]]) {
  const iu = inventory(U), io = inventory(O);
  console.log(`\n=== .${ext}: chunk paths (Under count/bytes | ours count/bytes)`);
  for (const k of Object.keys(iu).sort()) { const u = iu[k], o = io[k]; const flag = !o ? 'MISSING' : o.n < u.n * 0.5 && u.n > 2 ? 'FEWER' : ''; if (flag || u.bytes > 2000) console.log(`${flag.padEnd(8)} ${k.padEnd(48)} ${String(u.n).padStart(5)}/${String(u.bytes).padStart(8)} | ${o ? String(o.n).padStart(5) + '/' + String(o.bytes).padStart(8) : '-'}`); }
  const su = sounds(U), so = sounds(O); console.log(`sounds named in Under .${ext}: ${[...su].join(' ') || 'none'}${[...su].filter((x) => !so.has(x)).length ? '  | missing in ours: ' + [...su].filter((x) => !so.has(x)).join(' ') : ''}`);
  const cu = scripts(U), co = scripts(O); console.log(`scripts in Under .${ext}: ${[...cu].join(' ')}\n  missing in ours: ${[...cu].filter((x) => !co.has(x)).join(' ') || 'none'}`);
}
