// album.mjs (29 Dec 2026, the owner: "I need to have it show the images like you show me"): a dozen good pictures of a finished map, the whole map first,
// then the bases, then the best places. For a map of ours and for any .mix.
//   node map.mjs album <map | file.mix>     -> pictures/1.png ... and pictures/album.json in the folder of the map
// Each picture is told the moment it is there (a line that starts with PICTURE), so the window can show them one by one.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { outside, sceneOf, shot } from '../renegade-builder/look.mjs';
import { views, clearEye } from './pictures.mjs';
import { findMap, readBuilt } from './read-map.mjs';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), DESIGNS = path.join(ROOT, 'source/tools/renegade-builder/designs');
const big = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// which of the fifty working pictures a person wants to see: places with a name first, one of each kind of tunnel, never a bare passage twice
export function best(list, most) {
  const seen = new Set(), out = [], rank = (w) => (/^(link|passage|way up|open cutting|track |tunnel (rubble|rack|pump)|roadside|pump corner|emergency)/.test(w) ? 9 : /^yard/.test(w) ? 6 : /^(tunnel front|room|court)/.test(w) ? 5 : /^gate/.test(w) ? 3 : / from the field$/.test(w) ? 0 : /field at/.test(w) ? 4 : 1);
  const kind = (w) => (rank(w) === 9 ? 'way' : /^(tunnel front|room|yard|court|gate)/.test(w) ? w.split(/ |:/)[0] : w.replace(/ at -?\d.*$/, '').replace(/^(GDI|Nod) side: /, ''));
  for (const v of list.map((q, i) => ({ ...q, i, rank: rank(q.what) + (q.orbit?.r === 3 ? 4.5 : 0) })).sort((a, b) => a.rank - b.rank || a.i - b.i)) { if (seen.has(kind(v.what))) continue; seen.add(kind(v.what)); out.push(v); if (out.length === most) break; }
  return out;
}
export const caption = (w) => big(/^tunnel front/.test(w) ? 'a way into the tunnels' : /^gate/.test(w) ? 'the gate of the GDI base' : /^yard/.test(w) ? 'inside the GDI base' : /^room/.test(w) ? 'a room in the tunnels' : /^(passage|link|way up|open cutting)/.test(w) ? 'in the tunnels' : w.replace(/ at -?\d+,-?\d+$/, '').replace(/ from the field$/, '').replace(/^\w+ side: \w+-/, ''));

export async function album(target, { most = 12, to, say = () => {} } = {}) {
  const file = findMap(target), up = path.dirname(file), home = path.basename(up) === 'with-base-spawns' ? path.dirname(up) : up, id = path.basename(home), ours = path.basename(up) === 'with-base-spawns' && fs.existsSync(path.join(DESIGNS, id + '.design.json'));
  const dir = to ?? path.join(home, 'pictures'); fs.mkdirSync(dir, { recursive: true }); let scene, list;
  const facts = ours ? null : await readBuilt(file);
  if (ours) { scene = sceneOf(id, file); } else { scene = sceneOf(null, file, facts.groundMeshes); }
  const tris = scene.all.flatMap((m) => m.t.map((t) => t.map((i) => m.v[i]))), lo = [1e9, 1e9], hi = [-1e9, -1e9], reach = (p, r = 0) => { for (const k of [0, 1]) { lo[k] = Math.min(lo[k], p[k] - r); hi[k] = Math.max(hi[k], p[k] + r); } };
  // the ground of a stock map goes on for a kilometre as painted hills and sea: what is played on is where things stand
  if (ours) for (const m of scene.all) { if (m.ground) for (const p of m.v) reach(p); } else { for (const q of [...facts.buildings, ...Object.values(facts.spawners).flat(), ...facts.tiberium]) if (q.at) reach(q.at, 45); if (hi[0] < lo[0]) for (const m of scene.all) for (const p of m.v) reach(p); }
  const mid = [0, 1].map((k) => (lo[k] + hi[k]) / 2), wide = hi[0] - lo[0], deep = hi[1] - lo[1], span = Math.max(wide, deep * 1.55);
  // the camera looks first: of all places round a thing it takes the one that sees most of it, near the ground if it can
  const blocked = (o, to) => { const v = to.map((q, k) => q - o[k]); return tris.some(([a, b, c]) => { if (Math.min(a[0], b[0], c[0]) > Math.max(o[0], to[0]) || Math.max(a[0], b[0], c[0]) < Math.min(o[0], to[0]) || Math.min(a[1], b[1], c[1]) > Math.max(o[1], to[1]) || Math.max(a[1], b[1], c[1]) < Math.min(o[1], to[1])) return false;
    const e = b.map((q, k) => q - a[k]), f = c.map((q, k) => q - a[k]), p = [v[1] * f[2] - v[2] * f[1], v[2] * f[0] - v[0] * f[2], v[0] * f[1] - v[1] * f[0]], det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2]; if (Math.abs(det) < 1e-9) return false; const w = o.map((q, k) => q - a[k]), i = (w[0] * p[0] + w[1] * p[1] + w[2] * p[2]) / det; if (i < 0 || i > 1) return false; const q = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]], j = (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / det; if (j < 0 || i + j > 1) return false; const t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; return t > 0 && t < 0.97; }); };
  const high = (x, y) => { let z = -1e9; for (const t of tris) if (t.some((p) => Math.abs(p[0] - x) < 12 && Math.abs(p[1] - y) < 12)) for (const p of t) if (Math.hypot(p[0] - x, p[1] - y) < 25 && p[2] > z) z = p[2]; return z; };
  // what lies straight above and below a spot, highest first: its height, and whether it faces up. A camera with the underside of the ground beneath it, or nothing, stands inside a hill (29 Dec: the middle of Hourglass)
  const levels = (x, y) => tris.flatMap(([a, b, c]) => { const d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(d) < 1e-9) return []; const i = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, j = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d; return i < 0 || j < 0 || i + j > 1 ? [] : [{ z: a[2] + i * (b[2] - a[2]) + j * (c[2] - a[2]), up: d > 0 }]; }).sort((p, q) => q.z - p.z);
  const inside = (e) => !levels(e[0], e[1]).find((l) => l.z < e[2])?.up;
  const see = (what, c, far, points, up) => { let top = [-1]; for (const k of [1, 0.75]) for (const dz of up) for (const a of [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.5]) { const t = Math.atan2(mid[1] - c[1], mid[0] - c[0] || 0.01) + a, e = [c[0] + Math.cos(t) * far * k, c[1] + Math.sin(t) * far * k, c[2] + dz], n = points.filter((p) => !blocked(e, p)).length / points.length - Math.abs(a) * 0.04 - dz * 0.0015; if (n > top[0] && !(!ours && inside(e))) top = [n, e]; } if (!top[1]) return; list.push({ what, eye: top[1], look: c }); };
  list = [{ what: 'The whole map from above', eye: [mid[0], mid[1] - 1, span * (ours ? 0.95 : 1.05)], look: [mid[0], mid[1], 0], size: [1200, 760], over: { x: mid[0], y: mid[1], metres: span * (ours ? 0.95 : 1.05) / 0.95 } }, { what: 'The whole map from the air', eye: [mid[0] - wide * 0.18, lo[1] - deep * 0.42, span * 0.5], look: [mid[0], mid[1] - deep * 0.06, 0], size: [1200, 720] }];
  const middle = (l) => [0, 1].map((k) => l.reduce((s, q) => s + q[k], 0) / l.length), base = (name, l) => { const c = [...middle(l), 5], at = l.map((q) => [q[0], q[1], (q[2] ?? high(q[0], q[1])) + 3]).flatMap((q) => [q, [q[0], q[1], q[2] * 0.6]]); see(name, c, Math.max(80, 45 + 1.1 * Math.max(...l.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1])))), at, [32, 45, 60, 80]); };
  if (ours) { const pads = [[-252, 40, 9], [-260, -4, 14], [-212, 50, 9], [-250, -60, 9], [-176, 0, 14]]; base('The GDI base', pads); base('The Nod base', pads.map(([x, y, z]) => [-x, y, z])); for (const v of best(views(scene.d), most - list.length)) list.push({ ...v, what: caption(v.what), eye: clearEye(tris, v) }); }
  else {
    for (const [team, re] of [['GDI', /GDI/], ['Nod', /Nod/]]) { const b = facts.buildings.filter((q) => re.test(q.is)); if (b.length) base('The ' + team + ' base', b.map((q) => q.at)); }
    const near = (at, what, far, ground) => { const z = Math.min(high(...at), 30), c = [at[0], at[1], ground ?? (z > -1e8 ? Math.max(z * 0.5, 2) : 4)]; see(what, c, far, [[c[0], c[1], c[2] + 9], [c[0] + 8, c[1], c[2] + 6], [c[0] - 8, c[1], c[2] + 6]], [10, 18, 30, 45]); };
    for (const b of facts.buildings.filter((q) => /Refinery|Obelisk|Guard Tower|Hand of Nod|Weapons Factory|Airstrip/.test(q.is))) near(b.at, b.is, 48);
    const roof = Math.max(...facts.buildings.map((b) => b.at?.[2] ?? 0), 0) + 80; near(mid, 'The middle of the map', 70, levels(...mid).find((l) => l.up && l.z < roof)?.z);
  }
  list = list.slice(0, most); for (const f of fs.readdirSync(dir)) if (/^\d+\.png$/.test(f)) fs.rmSync(path.join(dir, f));
  const pictures = []; for (const [i, v] of list.entries()) { const f = i + 1 + '.png'; shot(scene, path.join(dir, f), v.eye, v.look, { roof: true, size: v.size ?? [1000, 620], reach: 900 }); const p = { file: f, shows: v.what, ...(v.over && { over: v.over }), cam: { eye: outside(scene.all, v.eye), look: v.look } };   // over: the middle of the picture on the map, and how many metres its width is
    pictures.push(p); fs.writeFileSync(path.join(dir, 'album.json'), JSON.stringify(pictures, null, 1)); say('PICTURE ' + JSON.stringify({ ...p, of: list.length })); }
  return { ok: true, map: path.basename(file), folder: path.relative(ROOT, dir), pictures };
}
