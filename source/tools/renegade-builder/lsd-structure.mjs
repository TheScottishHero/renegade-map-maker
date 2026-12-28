import { KIT_ROOT } from './kit-root.mjs';
// lsd-structure.mjs - print the chunk structure of a level static file (.lsd) block 0x20000 (culling trees, visibility, pathfinding). Usage: node lsd-structure.mjs [file.lsd]
import { readFileSync } from 'node:fs';
const b = readFileSync(process.argv[2] || (KIT_ROOT + '/tools/map-system/stock/C&C_Under/c&c_under.lsd'));
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
function show(k, d, maxKids) {
  const ks = kids(k.ds, k.de); const counts = {};
  for (const c of ks) counts[c.t.toString(16) + ':' + (c.de - c.ds)] = (counts[c.t.toString(16) + ':' + (c.de - c.ds)] || 0) + 1;
  const types = {}; for (const c of ks) (types[c.t] = types[c.t] || []).push(c);
  for (const [t, list] of Object.entries(types)) {
    const sizes = list.map((c) => c.de - c.ds);
    console.log('  '.repeat(d) + (+t).toString(16) + ' x' + list.length + ' sizes ' + Math.min(...sizes) + '..' + Math.max(...sizes) + (list[0].c ? ' (container)' : ''));
    if (list[0].c && d < 4) show(list[0], d + 1);
    else if (!list[0].c && d < 6) { const c = list[0]; const n = Math.min(c.de - c.ds, 64); if (n > 0) console.log('  '.repeat(d + 1) + 'first bytes: ' + b.subarray(c.ds, c.ds + n).toString('hex').match(/.{1,8}/g).join(' ')); }
  }
}
const top = kids(0, b.length).find((k) => k.t === 0x20000);
show(top, 0);
