// check-scripts.mjs - read a built level back and list every script with its owner object, and whether the owner lists the script's link.
// Usage: node check-scripts.mjs <map.mix> [name regex]
import { readMix } from './mix-lib.mjs';
const b = readMix(process.argv[2]).entries.find((e) => /\.ldd$/i.test(e.name)).data, re = new RegExp(process.argv[3] || '.', 'i');
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const micros = (k, out = []) => { if (k.c) { for (const c of kids(k.ds, k.de)) micros(c, out); return out; } let q = k.ds; while (q + 2 <= k.de) { const id = b[q], len = b[q + 1]; if (q + 2 + len > k.de) break; out.push({ chunk: k.t, id, len, off: q + 2 }); q += 2 + len; } return out; };
const chain = (ids) => { let k = { ds: 0, de: b.length }; for (const id of ids) k = kids(k.ds, k.de).find((x) => x.t === id); return k; };
const L = chain([0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]), S = chain([0x3c51c461, 0x40000, 0x36a82eab]);
const owners = new Map(); for (const r of kids(L.ds, L.de)) { const p = kids(r.ds, r.de).find((k) => k.t === 0x100100); if (!p) continue; const links = micros(r).filter((m) => m.chunk === 0x255f4723 && m.id === 2 && m.len === 4).map((m) => b.readUInt32LE(m.off)); owners.set(b.readUInt32LE(p.ds), { cls: r.t.toString(16), links }); }
let ok = 0, bad = 0;
for (const s of kids(S.ds, S.de)) {
  const ms = micros(s); const g = (id) => ms.find((m) => m.id === id); const name = b.toString('latin1', g(1).off, g(1).off + g(1).len - 1); if (!re.test(name)) continue;
  const params = g(2) ? b.toString('latin1', g(2).off, g(2).off + g(2).len - 1) : '', link = b.readUInt32LE(g(3).off), owner = b.readUInt32LE(g(4).off), o = owners.get(owner);
  const good = o && o.links.includes(link); good ? ok++ : bad++;
  console.log(`${good ? 'OK ' : 'BAD'} ${name}(${params}) owner ${owner} ${o ? 'class 0x' + o.cls : 'NOT FOUND'} ${o && !o.links.includes(link) ? 'does not list link ' + link : ''}`);
}
console.log(`${ok} linked, ${bad} broken`);
