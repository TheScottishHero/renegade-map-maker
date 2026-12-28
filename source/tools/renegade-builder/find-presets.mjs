import { KIT_ROOT } from './kit-root.mjs';
// find-presets.mjs - which levels (stock multiplayer folders and every .mix in the install Data folder, missions included) place objects
// of given preset ids, and where. Reads each .ldd object list (0x364ca02f micro 2 = preset id) and the physics list for positions.
// Usage: node find-presets.mjs 959,960        (ladder bottom / top)
import { readFileSync, readdirSync } from 'node:fs';
import { readMix } from './mix-lib.mjs';
const want = new Set(process.argv[2].split(',').map(Number));
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const micros = (b, k, out = []) => { if (k.c) { for (const c of kids(b, k.ds, k.de)) micros(b, c, out); return out; } let q = k.ds; while (q + 2 <= k.de) { const id = b[q], len = b[q + 1]; if (q + 2 + len > k.de) break; out.push({ chunk: k.t, id, len, off: q + 2 }); q += 2 + len; } return out; };
const chain = (b, ids) => { let k = { ds: 0, de: b.length }; for (const id of ids) { k = kids(b, k.ds, k.de).find((x) => x.t === id); if (!k) return null; } return k; };
function scan(label, b) {
  const L = chain(b, [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]); if (!L) return;
  const pl = chain(b, [0x3c51c461, 0x20050, 0x7001, 0x890100]); const phys = new Map();
  if (pl) for (const e of kids(b, pl.ds, pl.de)) { const ms = micros(b, e); const p = ms.find((m) => m.chunk === 0x660055 && m.id === 0 && m.len === 4), t = ms.find((m) => m.chunk === 0x555040 && m.id === 2 && m.len === 48), n = ms.find((m) => m.chunk === 0x555040 && m.id === 1); if (p && t) phys.set(b.readUInt32LE(p.off), { pos: [3, 7, 11].map((i) => +b.readFloatLE(t.off + i * 4).toFixed(1)), model: n ? b.toString('latin1', n.off, n.off + n.len - 1) : '' }); }
  const hits = [];
  for (const r of kids(b, L.ds, L.de)) {
    const ms = micros(b, r); const pm = ms.find((m) => m.chunk === 0x364ca02f && m.id === 2 && m.len === 4); if (!pm || !want.has(b.readUInt32LE(pm.off))) continue;
    const ph = ms.filter((m) => m.len === 4).map((m) => phys.get(b.readUInt32LE(m.off))).find(Boolean);
    hits.push(`${b.readUInt32LE(pm.off)} class 0x${r.t.toString(16)}${ph ? ' at ' + ph.pos.join(',') + ' ' + ph.model : ''}`);
  }
  if (hits.length) console.log(`${label.padEnd(22)} ${hits.length}: ${hits.slice(0, 8).join(' | ')}`);
  return hits.length;
}
let total = 0;
const S = (KIT_ROOT + '/tools/map-system/stock/');
for (const m of readdirSync(S).filter((x) => x.startsWith('C&C_'))) { const f = readdirSync(S + m).find((x) => /\.ldd$/i.test(x)); if (f) total += scan(m, readFileSync(S + m + '/' + f)) || 0; }
const D = (KIT_ROOT + '/InstallDisk/Data/');
for (const f of readdirSync(D).filter((x) => /^(M\d\d|Skirmish).*\.mix$/i.test(x))) { try { const e = readMix(D + f).entries.find((x) => /\.ldd$/i.test(x.name)); if (e) total += scan(f, e.data) || 0; } catch (err) { console.log(f, 'skipped:', err.message); } }
console.log('total objects found:', total);
