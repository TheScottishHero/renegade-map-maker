import { KIT_ROOT } from './kit-root.mjs';
// check-drop-points.mjs - is the Airstrip / War Factory drop point the same relative to the building shell in every stock map?
// For each map: shell box of the building's "<PRE>^" terrain meshes (centre, long axis), the record's 0x219044 transform (drop point + x axis).
// Prints the drop point relative to the shell centre, in the shell's own frame (along / across the long axis), and the angle between the
// plane's x axis and the long axis. Same numbers in every map = a rule we can apply. Usage: node check-drop-points.mjs [our map.mix]
import { readFileSync, readdirSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
import { terrainFile } from './structure-kits.mjs';
import { readMix } from './mix-lib.mjs';
const S = (KIT_ROOT + '/tools/map-system/stock/');
const B = { 491580001: ['Nod_Airstrip', 'MNATR'], 491590001: ['GDI_War_Factory', 'MGWEP'] };
function kids(b, s, e) { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; }
function recs(b) {
  let k = { ds: 0, de: b.length }; for (const id of [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]) k = kids(b, k.ds, k.de).find((x) => x.t === id);
  return kids(b, k.ds, k.de).filter((x) => x.t >= 0x40133 && x.t <= 0x40141).map((r) => { let preset = null, t = null; (function w(c) { if (c.t === 0x364ca02f) { let q = c.ds; while (q + 2 <= c.de) { if (b[q] === 2 && b[q + 1] === 4) preset = b.readUInt32LE(q + 2); q += 2 + b[q + 1]; } } if (c.t === 0x219044 && !c.c) { let q = c.ds; while (q + 2 <= c.de) { if (b[q] === 1 && b[q + 1] === 48) t = Array.from({ length: 12 }, (_, i) => b.readFloatLE(q + 2 + i * 4)); q += 2 + b[q + 1]; } } if (c.c) for (const x of kids(b, c.ds, c.de)) w(x); })(r); return { preset, t }; });
}
function report(label, terr, ldd) {
  for (const r of recs(ldd)) {
    const b = B[r.preset]; if (!b || !r.t) continue;
    const ms = listMeshes(terr).filter((m) => m.name.toUpperCase().startsWith(b[1] + '^') && !/PAD|LIFT/i.test(m.name));
    if (!ms.length) { console.log(label.padEnd(18), b[0].padEnd(16), 'no shell meshes found'); continue; }
    const mn = [0, 1, 2].map((a) => Math.min(...ms.map((m) => m.min[a]))), mx = [0, 1, 2].map((a) => Math.max(...ms.map((m) => m.max[a])));
    const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2]]; const along = mx[0] - mn[0] >= mx[1] - mn[1] ? 0 : 1;   // long axis: world x or y
    const d = [r.t[3] - c[0], r.t[7] - c[1], r.t[11] - c[2]];
    const ax = [r.t[0], r.t[4]];                                                         // plane's x axis in the world
    const angle = Math.round(Math.atan2(ax[1], ax[0]) * 180 / Math.PI);
    const alongAxis = Math.abs(along === 0 ? ax[0] : ax[1]) > 0.9;
    console.log(`${label.padEnd(18)} ${b[0].padEnd(16)} shell ${(mx[0] - mn[0]).toFixed(0)}x${(mx[1] - mn[1]).toFixed(0)}  drop from shell centre: along ${(along === 0 ? d[0] : d[1]).toFixed(1).padStart(6)}  across ${(along === 0 ? d[1] : d[0]).toFixed(1).padStart(6)}  height ${d[2].toFixed(1).padStart(5)}  | x axis ${String(angle).padStart(4)} deg ${b[0] === 'Nod_Airstrip' ? (alongAxis ? 'ALONG runway' : 'ACROSS runway') : ''}`);
  }
}
for (const m of readdirSync(S).filter((x) => x.startsWith('C&C_') && !/Flying/.test(x))) { const f = readdirSync(S + m).find((x) => /\.ldd$/i.test(x)); if (!f) continue; try { report(m.replace('C&C_', ''), readFileSync(terrainFile(m)), readFileSync(S + m + '/' + f)); } catch (e) { console.log(m, 'skipped:', e.message); } }
if (process.argv[2]) { const e = readMix(process.argv[2]).entries; report('OURS', e.find((x) => /\.w3d$/i.test(x.name) && /peniswar/i.test(x.name)).data, e.find((x) => /\.ldd$/i.test(x.name)).data); }
