// check-spawns.mjs <map.mix> <spawns.json>: for every added team spawner, is there a terrain floor within 3 m of its z? (interior floors are separate models and are reported separately)
import { readFileSync } from 'node:fs';
const { readMix } = await import('./mix-lib.mjs');
const [mixPath, spPath] = process.argv.slice(2);
const m = readMix(mixPath); const buf = Buffer.from(m.entries.find((x) => /\.w3d$/i.test(x.name) && !/s_a_human/i.test(x.name)).data);
const tris = []; let i = 0;
while (i + 8 <= buf.length) { const id = buf.readUInt32LE(i); let sz = buf.readUInt32LE(i + 4); const sub = !!(sz & 0x80000000); sz &= 0x7fffffff;
  if (id === 0 && sub) { let j = i + 8, end = i + 8 + sz, attr = 0, V = null, T = null; while (j + 8 <= end) { const cid = buf.readUInt32LE(j), cs = buf.readUInt32LE(j + 4) & 0x7fffffff; if (cid === 0x1f) attr = buf.readUInt32LE(j + 12); if (cid === 2) V = [j + 8, cs / 12]; if (cid === 0x20) T = [j + 8, cs / 32]; j += 8 + cs; }
    if (V && T && (attr & 0x10)) for (let t = 0; t < T[1]; t++) { const p = T[0] + t * 32; tris.push([buf.readUInt32LE(p), buf.readUInt32LE(p + 4), buf.readUInt32LE(p + 8)].map((k) => { const q = V[0] + k * 12; return [buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)]; })); } }
  i += 8 + sz; }
const floors = (x, y) => { const h = []; for (const [a, b, c] of tris) { if (Math.max(a[0], b[0], c[0]) < x - 0.01 || Math.min(a[0], b[0], c[0]) > x + 0.01) continue; const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, l3 = 1 - l1 - l2; if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) h.push(l1 * a[2] + l2 * b[2] + l3 * c[2]); } return h; };
const sp = JSON.parse(readFileSync(spPath, 'utf8')); let ok = 0; const bad = [];
for (const s of sp) { const hs = floors(s.pos[0], s.pos[1]); if (hs.some((h) => Math.abs(h - s.pos[2]) < 3)) ok++; else bad.push(s); }
const under = bad.filter((s) => { const hs = floors(s.pos[0], s.pos[1]); return !hs.length || s.pos[2] < Math.min(...hs) - 3; });
console.log(`spawns with terrain floor within 3 m: ${ok} of ${sp.length}; not matched: ${bad.length} (below all terrain or no terrain: ${under.length}; others are probably interior floors above ground)`);