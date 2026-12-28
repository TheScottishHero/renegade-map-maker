// learn-tunnels.mjs (27 Dec 2026): how the tunnels of a level are built and filled, measured the same way in the game's own missions and in our maps.
//   node learn-tunnels.mjs M03              a mission or stock map (data/tools/game-data/mixes/<name>*)
//   node learn-tunnels.mjs ours:<map>       a finished map of ours
// Only numbers and object names come out: nothing of a level's shape is kept, so no layout can be copied from it.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Tris, HELPER } from '../renegade-builder/sound-check.mjs';
import { drawnMeshes } from '../renegade-builder/drawn-meshes.mjs';
import { listStaticObjects } from '../renegade-builder/list-static-objects.mjs';
import { readMix } from '../renegade-builder/mix-lib.mjs';
import { assetBuffer } from '../renegade-builder/object-ground-check.mjs';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), G = 1.5;
// things that stand in a place, as against the walls and floors it is made of
export const LOOSE = /^(dsp_|dec_|dsg_|dsa|vdx|v_|rl-|p_|pine|tree|l\d+_?(lite|light|lamp)|.*(crate|barrel|drum|pipe|light|lamp|chair|desk|table|locker|bunk|shelf|box|rack|monitor|cable|girder|support|beam))/i;

function level(name) {
  if (name.startsWith('ours:')) {
    const id = name.slice(5), dir = path.join(ROOT, 'output/maps', id, 'with-base-spawns'), m = readMix(path.join(dir, fs.readdirSync(dir).find((f) => /\.mix$/i.test(f))));
    return { m, lsd: Buffer.from(m.entries.find((e) => /\.lsd$/i.test(e.name)).data), ground: Buffer.from(m.entries.find((e) => /^c&c_.*\.w3d$/i.test(e.name)).data) };
  }
  const all = path.join(ROOT, 'data/tools/game-data/mixes'), dir = path.join(all, fs.readdirSync(all).find((f) => f.startsWith(name))), files = fs.readdirSync(dir);
  const m = { entries: files.map((f) => ({ name: f, get data() { return fs.readFileSync(path.join(dir, f)); } })) };
  return { m, lsd: fs.readFileSync(path.join(dir, files.find((f) => /\.lsd$/i.test(f)))) };
}
const up = ([a, b, c]) => { const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; return n[2] / (Math.hypot(...n) || 1); };
const pick = (list, q) => (list.length ? +[...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))].toFixed(1) : null);
const spread = (list) => ({ low: pick(list, 0.1), usual: pick(list, 0.5), high: pick(list, 0.9) });

export function learn(name) {
  const { m, lsd, ground } = level(name), T = new Tris(), objects = listStaticObjects(lsd), cache = new Map(), things = []; let missing = 0;
  const load = (b) => { try { return drawnMeshes(b).filter((q) => q.tris.length); } catch { return []; } };
  if (ground) for (const q of load(ground)) for (const f of q.tris) T.add(f.map((i) => q.verts[i]), 0).mesh = q.name;
  for (const o of objects) {
    if (HELPER.test(o.model)) continue; const key = o.model.toLowerCase();
    if (!cache.has(key)) { let b = null; try { b = assetBuffer(o.model, m); } catch { /* not in the archive */ } cache.set(key, b ? load(b) : null); }
    const model = cache.get(key); if (!model) { missing++; continue; }
    const put = (v) => [0, 1, 2].map((r) => o.rot[r * 3] * v[0] + o.rot[r * 3 + 1] * v[1] + o.rot[r * 3 + 2] * v[2] + o.at[r]);
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const loose = LOOSE.test(o.model);
    for (const q of model) { const w = q.verts.map(put); for (const p of w) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } if (!loose) for (const f of q.tris) T.add(f.map((i) => w[i]), 1).mesh = o.model; }
    if (loose && hi[0] > -1e8) things.push({ model: key, lo, hi });
  }
  // every place to stand that has a roof 2.2 to 14 m over it
  const cells = new Map(), key = (i, j, l) => i + ',' + j + ',' + l;
  // only squares where something is drawn over something else: most of a level is open ground or nothing at all
  for (const [id, list] of T.cells) { if (list.length < 2 || Math.max(...list.map((q) => q.hi[2])) - Math.min(...list.map((q) => q.lo[2])) < 2.2) continue; const cx = Math.round(id / 100003), cy = id - cx * 100003;
    for (let i = Math.ceil(cx * 4 / G); i * G < cx * 4 + 4; i++) for (let j = Math.ceil(cy * 4 / G); j * G < cy * 4 + 4; j++) {
    const hits = T.column(i * G + 0.013, j * G + 0.017, () => true);
    for (let k = 0; k + 1 < hits.length; k++) { const h = hits[k + 1].z - hits[k].z; if (h > 2.2 && h < 14 && Math.abs(up(hits[k].t.v)) > 0.7 && up(hits[k].t.v) > 0 && up(hits[k + 1].t.v) < -0.15) cells.set(key(i, j, Math.round(hits[k].z)), { i, j, z: hits[k].z, h, mesh: hits[k + 1].t.mesh }); }
  } }
  const at = (i, j, z) => { for (const d of [0, 1, -1]) { const c = cells.get(key(i, j, Math.round(z) + d)); if (c) return c; } return null; };
  const run = (c, a, b, most = 80) => { let n = 0, q = c; while (n < most && (q = at(q.i + a, q.j + b, q.z))) n++; return n; };
  const wide = [], tall = [], sight = [], rock = []; let area = 0;
  const passage = [];
  for (const c of cells.values()) {
    const across = [[1, 0], [0, 1], [1, 1], [1, -1]].map(([a, b]) => (run(c, a, b) + run(c, -a, -b) + 1) * G * Math.hypot(a, b)), w = Math.min(...across), l = Math.max(...across); c.w = w; c.l = l;
    if (w < 2.5 || l < 9) continue; area += G * G; passage.push(c); wide.push(w); tall.push(c.h); sight.push(l); if (c.mesh) rock.push(c.mesh);
  }
  // what stands in them: how far from the wall, how thick on the ground, what with what
  const inside = things.map((t) => { const x = (t.lo[0] + t.hi[0]) / 2, y = (t.lo[1] + t.hi[1]) / 2; for (const dz of [0, 1, 2, 3, 4]) { const c = at(Math.round(x / G), Math.round(y / G), t.lo[2] - dz); if (c && c.w >= 2.5 && c.l >= 9) return { ...t, x, y, cell: c, over: t.lo[2] - c.z }; } return null; }).filter(Boolean);
  const wall = (t) => { let d = 0; const c = t.cell; for (; d < 20; d++) if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !at(c.i + a * (d + 1), c.j + b * (d + 1), c.z))) break; return d * G; };
  const count = {}, on = inside.filter((t) => t.over < 0.6), high = inside.filter((t) => t.over >= 0.6); for (const t of inside) count[t.model] = (count[t.model] ?? 0) + 1;
  const gap = on.map((t) => Math.min(...on.filter((q) => q !== t).map((q) => Math.hypot(q.x - t.x, q.y - t.y)), 60)), groups = []; const left = new Set(on);
  while (left.size) { const g = [left.values().next().value]; left.delete(g[0]); for (let k = 0; k < g.length; k++) for (const q of [...left]) if (Math.hypot(q.x - g[k].x, q.y - g[k].y) < 4) { left.delete(q); g.push(q); } groups.push(g); }
  const pairs = {}; for (const g of groups) { const s = [...new Set(g.map((t) => t.model))].sort(); for (let a = 0; a < s.length; a++) for (let b = a + 1; b < s.length; b++) { const k = s[a] + ' + ' + s[b]; pairs[k] = (pairs[k] ?? 0) + 1; } }
  const top = (o, n) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n));
  return { name, objects: objects.length, missing, roofed_m2: Math.round(area), width: spread(wide), height: spread(tall), sight: spread(sight), standing: on.length, hanging: high.length, per_100_m2: +(on.length / Math.max(1, area) * 100).toFixed(2), hanging_per_100_m2: +(high.length / Math.max(1, area) * 100).toFixed(2), to_wall: spread(on.map(wall)), to_next: spread(gap), group_size: spread(groups.map((g) => g.length)), alone: +(groups.filter((g) => g.length === 1).length / Math.max(1, groups.length)).toFixed(2), kinds: Object.keys(count).length, most: top(count, 14), pairs: top(pairs, 12) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(learn(process.argv[2])));
