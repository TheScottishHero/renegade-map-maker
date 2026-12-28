import { KIT_ROOT } from './kit-root.mjs';
// lsd-sounds.mjs - the ambient sound objects of a level static file: .lsd 0x30005 > 0x10291220 > 0x101 > 0x30004 (one per sound).
// Usage: node lsd-sounds.mjs [file.lsd] [--dump n]   lists each sound's wave file and every float / number micro, to find its position.
import { readFileSync } from 'node:fs';
export function soundObjects(b) {
  const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
  let k = { ds: 0, de: b.length }; for (const id of [0x30005, 0x10291220, 0x101]) { k = kids(k.ds, k.de).find((x) => x.t === id); if (!k) return []; }
  return kids(k.ds, k.de).filter((x) => x.t === 0x30004).map((r) => {
    const name = (b.toString('latin1', r.ds, r.de).match(/[A-Za-z0-9_\-]+\.(wav|mp3)/i) || [''])[0];
    const lines = []; (function w(s, e, d) { for (const c of kids(s, e)) { let line = '  '.repeat(d) + c.t.toString(16) + ':' + (c.de - c.ds); if (!c.c) { let q = c.ds; const m = []; while (q + 2 <= c.de) { const id = b[q], len = b[q + 1]; if (q + 2 + len > c.de) break; m.push(id + '(' + len + ')' + (len === 4 ? b.readUInt32LE(q + 2) + '/' + b.readFloatLE(q + 2).toPrecision(4) : len === 12 || len === 48 ? '[' + Array.from({ length: len / 4 }, (_, i) => b.readFloatLE(q + 2 + i * 4).toFixed(1)).join(',') + ']' : len > 4 ? '"' + b.toString('latin1', q + 2, q + 2 + len).replace(/[^ -~]/g, '.') + '"' : '')); q += 2 + len; } line += ' ' + m.join(' '); } lines.push(line); if (c.c) w(c.ds, c.de, d + 1); } })(r.ds, r.de, 1);
    let pos = null, radius = null; (function w(s, e) { for (const c of kids(s, e)) { if (c.c) { w(c.ds, c.de); continue; } if (c.t === 0x100) { let q = c.ds; while (q + 2 <= c.de) { const id = b[q], len = b[q + 1]; if (id === 10 && len === 48) pos = [12, 28, 44].map((o) => b.readFloatLE(q + 2 + o)); if (id === 14 && len === 4) radius = b.readFloatLE(q + 2); q += 2 + len; } } } })(r.ds, r.de);
    return { name, pos, radius, raw: Buffer.from(b.subarray(r.p, r.de)), lines };
  });
}
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('lsd-sounds.mjs')) {
  const f = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : (KIT_ROOT + '/tools/map-system/stock/C&C_Under/c&c_under.lsd');
  const s = soundObjects(readFileSync(f)); const di = process.argv.indexOf('--dump');
  console.log(s.length, 'sound objects:', s.map((x) => x.name || '(none)').join(' '));
  if (di > 0) for (const i of process.argv[di + 1].split(',')) { console.log('== sound', i, s[+i].name); console.log(s[+i].lines.join('\n')); }
}

// addSounds(lsd, items): items [{ raw (a stock 0x30004 chunk), pos:[x,y,z], radius? }] -> appended to .lsd 0x30005 > 0x10291220 > 0x101 with
// the transform (0x100 micro 10) moved and the record's own ids renewed (0x100100 persist, 0x100 micro 16).  Decoded 22 Nov from Under:
// micro 10 = transform (position), 14 = hearing radius (m), 15 = wave file.
export function addSounds(lsd, items, idBase = 300000000) {
  const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
  let id = idBase; const add = [];
  for (const it of items) {
    const c = Buffer.from(it.raw);
    (function w(s, e) { for (const k of kids(c, s, e)) { if (k.c) { w(k.ds, k.de); continue; } if (k.t === 0x100100 && k.de - k.ds === 4) { c.writeUInt32LE(id, k.ds); id += 8; continue; }
      if (k.t === 0x100) { let q = k.ds; while (q + 2 <= k.de) { const mid = c[q], len = c[q + 1]; if (mid === 10 && len === 48) it.pos.forEach((v, j) => c.writeFloatLE(v, q + 2 + [12, 28, 44][j])); if (mid === 14 && len === 4 && it.radius !== undefined) c.writeFloatLE(it.radius, q + 2); if (mid === 4 && len === 4 && it.volume !== undefined) c.writeFloatLE(it.volume, q + 2); if (mid === 11 && len === 48) it.pos.forEach((v, j) => c.writeFloatLE(v, q + 2 + [12, 28, 44][j])); if (mid === 16 && len === 4) { c.writeUInt32LE(id, q + 2); id += 8; } q += 2 + len; } } } })(8, c.length);
    add.push(c);
  }
  const body = Buffer.concat(add); const anc = []; let s = 0, e = lsd.length;
  for (const t of [0x30005, 0x10291220, 0x101]) { const k = kids(lsd, s, e).find((x) => x.t === t); if (!k) throw new Error('sound list 0x' + t.toString(16) + ' not found'); anc.push(k); s = k.ds; e = k.de; }
  const out = Buffer.concat([lsd.subarray(0, e), body, lsd.subarray(e)]);
  for (const k of anc) { const raw = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((raw & 0x7fffffff) + body.length) | (raw & 0x80000000)) >>> 0, k.p + 4); }
  return { data: out, sounds: items.length };
}
