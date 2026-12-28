import { KIT_ROOT } from './kit-root.mjs';
// ladder-survey.mjs - how the single-player missions build ladders: the Transition objects (presets 959 Ladder Bottom / 960 Ladder Top,
// class 0x40124) with their stored transforms / boxes, and which visible meshes (terrain or level models) sit at each ladder.
// Usage: node ladder-survey.mjs [M01.mix] [--dump]
import { readMix } from './mix-lib.mjs';
const D = (KIT_ROOT + '/InstallDisk/Data/');
const file = D + (process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'M01.mix');
const E = readMix(file).entries; const ldd = E.find((x) => /\.ldd$/i.test(x.name)).data;
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
let L = { ds: 0, de: ldd.length }; for (const id of [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]) L = kids(ldd, L.ds, L.de).find((x) => x.t === id);
const recs = kids(ldd, L.ds, L.de).filter((r) => r.t === 0x40124);
const out = [];
for (const r of recs) {
  const lines = []; const floats48 = []; let preset = null;
  (function w(s, e, d) { for (const c of kids(ldd, s, e)) { let line = '  '.repeat(d) + c.t.toString(16) + ':' + (c.de - c.ds); if (!c.c) { let q = c.ds; const m = []; while (q + 2 <= c.de) { const id = ldd[q], len = ldd[q + 1]; if (q + 2 + len > c.de) break; if (c.t === 0x364ca02f && id === 2) preset = ldd.readUInt32LE(q + 2); if (len === 48 || len === 60 || len === 12) floats48.push({ chunk: c.t.toString(16), id, v: Array.from({ length: len / 4 }, (_, i) => +ldd.readFloatLE(q + 2 + i * 4).toFixed(2)) }); m.push(id + '(' + len + ')' + (len === 4 ? ldd.readUInt32LE(q + 2) : len % 4 === 0 && len >= 12 ? '[' + Array.from({ length: len / 4 }, (_, i) => ldd.readFloatLE(q + 2 + i * 4).toFixed(2)).join(',') + ']' : '')); q += 2 + len; } line += ' ' + m.join(' '); } lines.push(line); if (c.c) w(c.ds, c.de, d + 1); } })(r.ds, r.de, 1);
  out.push({ preset, size: r.de - r.ds, floats48, lines });
}
console.log(file.split('/').pop(), recs.length, 'ladder objects');
for (const o of out.slice(0, 4)) console.log(' preset', o.preset, 'size', o.size, JSON.stringify(o.floats48));
if (process.argv.includes('--dump')) { console.log('== first record'); console.log(out[0].lines.join('\n')); }
// visible meshes near each ladder: every w3d in the level package with a mesh whose texture mentions ladder, plus terrain meshes nearby
const ladTex = [];
for (const e of E.filter((x) => /\.w3d$/i.test(x.name))) { const s = e.data.toString('latin1'); if (/ladder/i.test(s)) ladTex.push(e.name + ' (' + (s.match(/[A-Za-z0-9_\-]*ladder[A-Za-z0-9_\-]*\.(tga|dds)/gi) || []).slice(0, 3).join(' ') + ')'); }
console.log('models in the package using a ladder texture:', ladTex.join(', ') || 'none');
// pairs: each Ladder Bottom with the nearest Ladder Top (horizontal distance), to learn height, offset and facing rules
{
  const pos = (o) => { const v = o.floats48[0].v; return { p: [v[3], v[7], v[11]], x: [v[0], v[4]], y: [v[1], v[5]] }; };
  const bot = out.filter((o) => o.preset === 959).map(pos), top = out.filter((o) => o.preset === 960).map(pos);
  console.log('pairs (bottom -> nearest top): height, horizontal offset along bottom x / y axis, facing dot');
  for (const b of bot) { const t = top.map((t) => ({ t, d: Math.hypot(t.p[0] - b.p[0], t.p[1] - b.p[1]) })).sort((a, c) => a.d - c.d)[0]; if (!t) continue; const dx = t.t.p[0] - b.p[0], dy = t.t.p[1] - b.p[1];
    console.log(`  bottom (${b.p.map((v) => v.toFixed(1))}) x-axis (${b.x.map((v) => v.toFixed(2))})  top h ${(t.t.p[2] - b.p[2]).toFixed(2)}  offset along x ${(dx * b.x[0] + dy * b.x[1]).toFixed(2)} along y ${(dx * b.y[0] + dy * b.y[1]).toFixed(2)}  facing dot ${(t.t.x[0] * b.x[0] + t.t.x[1] * b.x[1]).toFixed(2)}`); }
}
