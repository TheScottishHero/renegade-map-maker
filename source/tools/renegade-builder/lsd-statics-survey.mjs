import { KIT_ROOT } from './kit-root.mjs';
// lsd-statics-survey.mjs - list the static objects of a stock level file (.lsd): render object name, transform, and which building they sit near.
// Static object record: 0x770101 > 0x20109 > 0x100101 > 0xdc2f94 > 0x660056 > 0x10000 > 0x555040 { micro 0 ptr, micro 1 name (zero ended), micro 2 transform (48 bytes) }
// Transform = 12 floats row-major, 3 rows x 4 columns: rows are [r00 r01 r02 tx][r10 r11 r12 ty][r20 r21 r22 tz]  (lsd-gen.mjs writes it the same way).
// Library: readStatics(lsdBuffer) -> [{ name, t:[12 floats], recordOffset }]
import { readFileSync } from 'node:fs';

function kidsOf(b, s, e) {
  const o = []; let p = s;
  while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, sz, c }); p += 8 + sz; }
  return o;
}
export function readStatics(b) {
  const out = [];
  const l1 = kidsOf(b, 0, b.length).find((k) => k.t === 0x20001); if (!l1) return out;
  const l2 = kidsOf(b, l1.ds, l1.de)[0];
  const objs = kidsOf(b, l2.ds, l2.de).find((k) => k.t === 0x770100); if (!objs) return out;
  const recs = kidsOf(b, objs.ds, objs.de);
  for (let i = 0; i < recs.length; i++) {
    const r = recs[i]; if (r.t !== 0x770101) continue;
    // find the 0x555040 leaf inside this record by walking containers
    let leaf = null;
    (function walk(k) { if (leaf) return; if (k.t === 0x555040) { leaf = k; return; } if (k.c || [0x20109, 0x100101, 0xdc2f94, 0x660056, 0x10000].includes(k.t)) for (const c of kidsOf(b, k.ds, k.de)) walk(c); })(r);
    if (!leaf) continue;
    let q = leaf.ds, name = null, t = null, tOff = -1;
    while (q + 2 <= leaf.de) { const id = b[q], len = b[q + 1]; if (id === 1) name = b.toString('latin1', q + 2, q + 2 + len).replace(/\0.*$/, ''); if (id === 2 && len === 48) { t = Array.from({ length: 12 }, (_, j) => b.readFloatLE(q + 2 + j * 4)); tOff = q + 2; } q += 2 + len; }
    if (name && t) out.push({ name, t, p: r.p, size: 8 + r.sz, raw: Buffer.from(b.subarray(r.p, r.p + 8 + r.sz)), tRel: tOff - r.p, cls: kidsOf(b, r.ds, r.de)[0].t });
  }
  return out;
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('lsd-statics-survey.mjs')) {
  const T = (KIT_ROOT + '/tools');
  const file = process.argv[2] || T + '/map-system/stock/C&C_Under/c&c_under.lsd';
  const st = readStatics(readFileSync(file));
  console.log(file.split('/').pop(), st.length, 'static objects');
  const byModel = {};
  for (const s of st) { const model = s.name.split('.')[0].toUpperCase(); (byModel[model] = byModel[model] || []).push(s); }
  const rows = Object.entries(byModel).sort((a, b) => b[1].length - a[1].length);
  for (const [m, l] of rows.slice(0, 60)) console.log(m.padEnd(22), String(l.length).padStart(4), 'e.g.', l[0].name.padEnd(28), 'pos', [3, 7, 11].map((i) => l[0].t[i].toFixed(1)).join(','), 'rotrow0', l[0].t.slice(0, 3).map((v) => v.toFixed(2)).join(','));
}
