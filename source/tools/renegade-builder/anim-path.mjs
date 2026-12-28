// anim-path.mjs - print the path of a W3D animation's root pivot (x, y, z over time), e.g. the C-130 drop flight m_cargo-drop_sm.w3d.
// W3D ANIMATION 0x200: 0x201 header (version, name[16], hierarchy[16], frames u32, rate u32); 0x202 channels:
//   first u16, last u16, vector length u16, flags u16 (0 X, 1 Y, 2 Z, 6 quaternion), pivot u16, pad u16, then floats.
// Compressed animations (0x280) are reported but not decoded.
// Usage: node anim-path.mjs <file.w3d> [pivot]
import { readFileSync } from 'node:fs';
const b = readFileSync(process.argv[2]);
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz }); p += 8 + sz; } return o; };
for (const top of kids(0, b.length)) {
  console.log('top chunk 0x' + top.t.toString(16), top.de - top.ds, 'bytes');
  if (top.t !== 0x200) continue;
  const ch = kids(top.ds, top.de); const h = ch.find((c) => c.t === 0x201);
  const name = b.toString('latin1', h.ds + 4, h.ds + 20).replace(/\0.*$/, ''), hier = b.toString('latin1', h.ds + 20, h.ds + 36).replace(/\0.*$/, '');
  const frames = b.readUInt32LE(h.ds + 36), rate = b.readUInt32LE(h.ds + 40);
  console.log(`animation ${name} on ${hier}: ${frames} frames at ${rate} fps (${(frames / rate).toFixed(1)} s)`);
  const chans = {};
  for (const c of ch.filter((c) => c.t === 0x202)) {
    const first = b.readUInt16LE(c.ds), last = b.readUInt16LE(c.ds + 2), vlen = b.readUInt16LE(c.ds + 4), flags = b.readUInt16LE(c.ds + 6), pivot = b.readUInt16LE(c.ds + 8);
    const vals = []; for (let i = 0; i < (last - first + 1) * vlen; i++) vals.push(b.readFloatLE(c.ds + 12 + i * 4));
    (chans[pivot] = chans[pivot] || {})[flags] = { first, vals, vlen };
  }
  for (const [pv, cs] of Object.entries(chans)) {
    if (!(0 in cs) && !(1 in cs) && !(2 in cs)) continue;
    const at = (f, axis) => { const c = cs[axis]; if (!c) return 0; const i = Math.min(Math.max(f - c.first, 0), c.vals.length - 1); return c.vals[i]; };
    const rows = []; let zmin = 1e9;
    for (let f = 0; f < frames; f++) { const p = [at(f, 0), at(f, 1), at(f, 2)]; zmin = Math.min(zmin, p[2]); if (f % 30 === 0 || f === frames - 1) rows.push(`  frame ${String(f).padStart(4)}  x ${p[0].toFixed(1).padStart(8)}  y ${p[1].toFixed(1).padStart(8)}  z ${p[2].toFixed(1).padStart(7)}`); }
    console.log(`pivot ${pv}: lowest z ${zmin.toFixed(1)}`); console.log(rows.join('\n'));
  }
}
