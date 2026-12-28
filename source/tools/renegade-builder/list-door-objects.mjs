import { KIT_ROOT } from './kit-root.mjs';
// list-door-objects.mjs (26 Nov 2026): key-card door research. Lists door and terminal-like objects (by preset name) in a built map's level data with their persist ids, so a lock script can name its door.
// Usage: node list-door-objects.mjs <map.mix> [name regex, default door|terminal|purchase|lock|keypad|switch]
import { readFileSync } from 'node:fs';
import { readMix } from './mix-lib.mjs';
const mix = process.argv[2], re = new RegExp(process.argv[3] || 'door|terminal|purchase|lock|keypad|switch', 'i');
const b = readMix(mix).entries.find((e) => /\.ldd$/i.test(e.name)).data;
const ids = new Map(); for (const l of readFileSync((KIT_ROOT + '/tools/game-data/catalog/presets-index.csv'), 'utf8').split(/\r?\n/).slice(1)) { const m = l.match(/^[^,]*,(?:"([^"]*)"|([^,]*)),(\d+),/); if (m) ids.set(+m[3], m[1] || m[2]); }
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
let L = { ds: 0, de: b.length }; for (const id of [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]) L = kids(L.ds, L.de).find((x) => x.t === id);
const rows = []; const cls = new Map();
for (const r of kids(L.ds, L.de)) { let pre = null; (function w(c) { if (c.t === 0x364ca02f) { let q = c.ds; while (q + 2 <= c.de) { if (b[q] === 2 && b[q + 1] === 4) pre = b.readUInt32LE(q + 2); q += 2 + b[q + 1]; } } if (c.c) for (const x of kids(c.ds, c.de)) w(x); })(r);
  const p0 = kids(r.ds, r.de).find((k) => k.t === 0x100100); const name = ids.get(pre) || ('preset ' + pre); cls.set(r.t.toString(16), (cls.get(r.t.toString(16)) || 0) + 1);
  if (re.test(name)) rows.push(`${p0 ? b.readUInt32LE(p0.ds) : '?'}\t0x${r.t.toString(16)}\t${name}`); }
console.log(`${rows.length} matching objects of ${[...cls.values()].reduce((a, c) => a + c, 0)} (classes: ${[...cls.entries()].map(([k, v]) => k + 'x' + v).join(' ')})`); console.log(rows.slice(0, 40).join('\n'));
