// whole-check.mjs (27 Dec 2026, the owner: "remember the doors and stuff should be connected; on the picture the War Factory is missing").
// Reads the finished map. Every building of both bases has its shell, all of its inside, its control terminal and its doors; every door
// fits in a wall (both its sides touch the building), and the War Factory has its big shutter, back wall and robot arms.
// Usage: node whole-check.mjs <design> <built mix>
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { assetBuffer } from './object-ground-check.mjs';
import { meshes } from './house-view.mjs';

export const BUILDINGS = { GDI_Power_Plant: ['MGPWR', 2], GDI_Refinery: ['MGREF', 2], GDI_Barracks: ['MGBAR', 2], GDI_War_Factory: ['MGWEP', 2], GDI_Advanced_Guard_Tower: ['MGAGD', 1], Nod_Power_Plant: ['MNPWR', 2], Nod_Refinery: ['MNREF', 2], Hand_of_Nod: ['MNHND', 3], Nod_Airstrip: ['MNATR', 1], Nod_Obelisk: ['MNOBL', 1] };
const FACTORY = ['WEP#SHUNT', 'WEP#CONSTRUCT'], TOUCH = 0.35,
  // three doors of the game's own buildings stand like this in its own map too: slid half open into a thick wall, a leaf narrower than its frame, an inner door upstairs
  limit = (q) => (/^MPDR_0B$/i.test(q.model) ? 1.05 : /^MPDR_OBL$/i.test(q.model) ? 0.85 : q.at[2] > 8 ? 0.55 : TOUCH), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// how far a point is from a triangle
export function toTriangle(p, [a, b, c]) {
  const seg = (u, v) => { const d = sub(v, u), k = Math.max(0, Math.min(1, dot(sub(p, u), d) / (dot(d, d) || 1))); return Math.hypot(...sub(p, u.map((q, i) => q + d[i] * k))); };
  const e = sub(b, a), f = sub(c, a), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...n);
  if (L > 1e-9) { const w = sub(p, a), ee = dot(e, e), ef = dot(e, f), ff = dot(f, f), we = dot(w, e), wf = dot(w, f), D = ee * ff - ef * ef, s = (ff * we - ef * wf) / D, t = (ee * wf - ef * we) / D; if (s >= 0 && t >= 0 && s + t <= 1) return Math.abs(dot(w, n)) / L; }
  return Math.min(seg(a, b), seg(b, c), seg(c, a));
}
const parts = (names) => { const o = {}; for (const n of names) { const k = n.toUpperCase(); o[k] = (o[k] ?? 0) + 1; } return o; };
// present: names of the static records of the map; stock: those of the game's own map; doors: [{ model, sides: [points] }]; walls: triangles
export function wholeProblems({ pads, present, stock, shells, doors, walls }) {
  const out = [], have = parts(present), want = parts(stock);
  for (const [type, [pre, n]] of Object.entries(BUILDINGS)) {
    const at = pads[type]; if (!at) continue; const say = (s) => out.push(type.replace(/_/g, ' ') + ': ' + s);
    if (!shells.some((s) => s.toUpperCase().startsWith(pre + '^'))) say('its walls are missing');
    const lost = Object.keys(want).filter((k) => (k.startsWith(pre + '_INT') || k.startsWith(pre + '_MCT') || (pre === 'MGWEP' && FACTORY.includes(k.split('.')[0]))) && (have[k] ?? 0) < want[k]); if (lost.length) say(lost.length + ' parts missing: ' + lost.slice(0, 4).join(', '));
    const near = doors.filter((q) => Object.entries(pads).filter(([k]) => BUILDINGS[k]).sort(([, a], [, b]) => Math.hypot(a[0] - q.at[0], a[1] - q.at[1]) - Math.hypot(b[0] - q.at[0], b[1] - q.at[1]))[0]?.[0] === type); if (near.length < n && type !== 'Nod_Airstrip') say(near.length + ' of ' + n + ' doors');
  }
  for (const q of doors) { const off = Math.max(...q.sides.map((p) => { let m = 1e9; for (const t of walls) { const lo = Math.min(t[0][0], t[1][0], t[2][0]) - 1, hi = Math.max(t[0][0], t[1][0], t[2][0]) + 1; if (p[0] < lo || p[0] > hi) continue; m = Math.min(m, toTriangle(p, t)); if (m < 0.05) break; } return m; })); q.off = off; if (off > limit(q)) out.push('a door at ' + q.at.map((v) => v.toFixed(1)).join(', ') + ' stands ' + (off > 1e6 ? 'on its own' : off.toFixed(2) + ' m off its wall')); }
  return out;
}
export function readWhole(design, mixFile) {
  const d = loadDesignFile(design), mix = readMix(mixFile), get = (re) => Buffer.from(mix.entries.find((e) => re.test(e.name)).data), lsd = get(/\.lsd$/i), level = meshes(get(/^c&c_.*\.w3d$/i)).filter((m) => /^M[GN][A-Z]{3}\^/i.test(m.name));
  const walls = level.flatMap((m) => m.t.map((t) => t.map((i) => m.v[i]))), doors = [], seen = new Set();
  for (const o of listStaticObjects(lsd)) {
    const door = /^MPG?DR_/i.test(o.model); if (!door && !/^M[GN][A-Z]{3}_INT|^WEP#/i.test(o.model)) continue; const key = o.model + o.at; if (seen.has(key)) continue; seen.add(key);
    const place = (v) => [0, 1, 2].map((r) => o.rot[r * 3] * v[0] + o.rot[r * 3 + 1] * v[1] + o.rot[r * 3 + 2] * v[2] + o.at[r]), ms = drawnMeshes(assetBuffer(o.model, mix));
    if (!door) { for (const m of ms) for (const t of m.tris ?? []) walls.push(t.map((i) => place(m.verts[i]))); continue; }
    const v = ms.filter((m) => /^BOX/i.test(m.name)).flatMap((m) => m.verts), lo = [0, 1, 2].map((i) => Math.min(...v.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...v.map((p) => p[i]))), along = hi[0] - lo[0] > hi[1] - lo[1] ? 0 : 1, mid = lo.map((q, i) => (q + hi[i]) / 2);
    doors.push({ model: o.model, at: o.at, sides: [lo[along], hi[along]].map((q) => place(mid.map((c, i) => (i === along ? q : c)))) });
  }
  const stock = readStatics(fs.readFileSync(fileURLToPath(new URL('../map-system/stock/C&C_Under/c&c_under.lsd', import.meta.url)))).map((s) => s.name);
  return { pads: d.pads, present: readStatics(lsd).map((s) => s.name), stock, shells: level.map((m) => m.name), doors, walls };
}
if (process.argv[1] && /whole-check\.mjs$/.test(process.argv[1])) {
  const w = readWhole(process.argv[2], process.argv[3]), bad = wholeProblems(w);
  console.log('BUILDINGS ' + (bad.length ? bad.length + ' faults' : 'whole') + ': ' + w.doors.length + ' doors, the worst ' + Math.max(...w.doors.map((q) => q.off)).toFixed(2) + ' m from its wall'); for (const b of bad) console.log('FAIL ' + b); process.exit(bad.length ? 1 : 0);
}
