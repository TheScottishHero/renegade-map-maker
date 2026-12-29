// unseen-faces.mjs (28 Dec 2026): a drawn piece is made of boxes, and a third of their faces can never be seen: the bottom of a tin on a shelf, the back of a cupboard against
// the wall, a table leg's end inside the table top. No wall hides anything in our maps, so the game draws them all. unseen() leaves them out; what an eye can see stays as it was.
//   A face goes when, all over it and up to its corners, another surface touches it (NEAR) or every way out from it ends within CLOSE (inside a solid, the back of a book against the cupboard); or when it looks down into the ground.
//   28 Dec: with seven places and 4.5 cm it also took faces that showed at one corner or through a slit, and 40 pieces could be seen through (piece-gaps.mjs found them).
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const NEAR = 0.004, EVERY = 0.1, MOST = 30, CLOSE = 0.6, WITHIN = 4, CELL = 0.5, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// places on a triangle, close to the edges too: a big one gets more
const PLACES = new Map(), places = (n) => { if (!PLACES.has(n)) { const out = [], e = 0.012; for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) out.push([i / n, j / n, (n - i - j) / n].map((w) => e + w * (1 - 3 * e))); PLACES.set(n, out); } return PLACES.get(n); };
const WAYS = [0.12, 0.6, 1.4].flatMap((h) => Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4 + 0.13), Math.sin(k * Math.PI / 4 + 0.13), h])).map((w) => { const l = Math.hypot(...w); return w.map((q) => q / l); });
const clearGlass = (tex) => typeof tex !== 'string' || /[*~=]/.test(tex) || /glas|light|holo/i.test(tex);
function hit(p, d, t) { const h = cross(d, t.v), a = dot(t.u, h); if (Math.abs(a) < 1e-9) return null; const s = sub(p, t.a), q = dot(s, h) / a; if (q < -1e-6 || q > 1 + 1e-6) return null; const r = cross(s, t.u), w = dot(d, r) / a; if (w < -1e-6 || q + w > 1 + 1e-6) return null; const L = dot(t.v, r) / a; return L > 1e-4 ? L : null; }
export function work(faces) {   // faces: [{ tex, c: corners }] -> the set of numbers that can go
  const tris = [], grid = new Map(), key = (i, j) => i * 4096 + j; let low = Infinity; for (const f of faces) for (const p of f.c) low = Math.min(low, p[2]);
  const cells = (lo, hi, go) => { for (let i = Math.floor(lo[0] / CELL); i <= Math.floor(hi[0] / CELL); i++) for (let j = Math.floor(lo[1] / CELL); j <= Math.floor(hi[1] / CELL); j++) go(key(i, j)); };
  faces.forEach((f, n) => { for (let k = 1; k + 1 < f.c.length; k++) { const a = f.c[0], b = f.c[k], c = f.c[k + 1], u = sub(b, a), v = sub(c, a), m = cross(u, v), l = Math.hypot(...m); if (l < 1e-9) continue; const t = { n, a, u, v, m: m.map((q) => q / l), see: clearGlass(f.tex), lo: [0, 1, 2].map((q) => Math.min(a[q], b[q], c[q])), hi: [0, 1, 2].map((q) => Math.max(a[q], b[q], c[q])), at: places(Math.min(MOST, Math.max(3, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...sub(c, b))) / EVERY)))).map((w) => [0, 1, 2].map((q) => a[q] * w[0] + b[q] * w[1] + c[q] * w[2])) }; tris.push(t); if (!t.see) cells(t.lo, t.hi, (c0) => { if (!grid.has(c0)) grid.set(c0, []); grid.get(c0).push(t); }); } });
  // something lies right against it here (at no distance at all it is the back of the same cloth or leaf, and that is no cover)
  const touched = (p, t) => { let yes = false; cells(p, p, (c) => { for (const o of grid.get(c) ?? []) { if (o.n === t.n || dot(o.m, t.m) > -0.99) continue; const L = hit(p, t.m, o); if (L !== null && L <= NEAR) { yes = true; return; } } }); return yes; };
  const shown = new Set();
  for (const t of tris) { if (shown.has(t.n)) continue; if (t.m[2] < -0.95 && t.hi[2] < low + 0.02 && low < -0.02) continue;
    // from each place it looks out along 25 ways, some of them almost along the face. Only when every one of them ends at another surface close by can nobody see the place.
    // Within a big solid nothing is close by: there five ways must all meet the inside of something first.
    const len = Math.hypot(...t.u), side = t.u.map((q) => q / len), up = cross(t.m, side), way = ([a, b, h]) => [0, 1, 2].map((i) => t.m[i] * h + a * side[i] + b * up[i]);
    const reach = (p, d, far) => { const x1 = p[0] + d[0] * far, y1 = p[1] + d[1] * far; let front = Infinity, back = Infinity; for (let i = Math.floor(Math.min(p[0], x1) / CELL); i <= Math.floor(Math.max(p[0], x1) / CELL); i++) for (let j = Math.floor(Math.min(p[1], y1) / CELL); j <= Math.floor(Math.max(p[1], y1) / CELL); j++) for (const o of grid.get(key(i, j)) ?? []) { if (o.n === t.n) continue; const L = hit(p, d, o); if (L === null || L > far) continue; if (far === CLOSE) return true; if (dot(o.m, d) > 0) back = Math.min(back, L); else front = Math.min(front, L); } return far !== CLOSE && back < front - 0.002; };
    let near = null, wide = null; const hidden = (p) => { near ??= [t.m, ...WAYS.map(way)]; wide ??= [t.m, ...[[0.62, 0, 0.78], [-0.62, 0, 0.78], [0, 0.62, 0.78], [0, -0.62, 0.78]].map(way)]; return near.every((d) => reach(p, d, CLOSE)) || wide.every((d) => reach(p, d, WITHIN)); };
    for (const p of t.at) if (!touched(p, t) && !hidden(p.map((q, i) => q + t.m[i] * 0.0005))) { shown.add(t.n); break; } }
  return new Set(faces.map((_, n) => n).filter((n) => !shown.has(n)));
}
// Every picture on a piece is a mesh of its own, and each mesh is a separate order to the graphics card. A patch smaller than SMALL square metres takes the picture
// of its own family that covers most of the piece: a steel bolt on a dark frame becomes dark steel. Nothing changes its place or its shape.
const SMALL = 4, tex = (n) => n + '.tga', FAMILIES = [['ref_cemnt', 'cht_conc', 'cht_grystn', 'l05_stone02', 'l05_stone05'], ['l01-metal-dark', 'cht_steel_5', 'cht_steel_1', 'metlside', 'pwr_vent', 'pwr_mtl_beam01', 'shp_bplat'], ['l03_wood01', 'l01-woodplanks', 'l01-woodbox', 'cht_oak', 'l05_wood01', 'bark_pine'], ['ref_red', 'pwr_red'], ['gdi_gold', 'gdi_trim'], ['cc_grass1', 'l03_mossrock']].map((f) => f.map(tex));
const area = (c) => { let s = 0; for (let k = 1; k + 1 < c.length; k++) s += Math.hypot(...cross(sub(c[k], c[0]), sub(c[k + 1], c[0]))) / 2; return s; };
export function folded(faces) {   // [{ tex, c }] -> which picture takes the place of which
  const size = new Map(), to = new Map(); for (const f of faces) size.set(f.tex, (size.get(f.tex) ?? 0) + area(f.c));
  for (const fam of FAMILIES) { const here = fam.filter((n) => size.has(n)).sort((a, b) => size.get(b) - size.get(a)); for (const n of here.slice(1)) if (size.get(n) < SMALL) to.set(n, here[0]); }
  return to;
}
// 28 Dec: the answer depends only on the shape and on what is glass, and it was worked out again for every colour of every object (0.15 s each, 3067 objects). So it is kept: in memory
// and in data/cache/unseen, under a name made from the shape and from this program itself. Another shape or another program: another name. The folder can always be thrown away.
const HERE = fileURLToPath(import.meta.url), STORE = path.join(path.dirname(HERE), '../../../data/cache/unseen'), known = new Map(); let self = null;
export function unseen(faces, store = STORE) {
  self ??= fs.readFileSync(HERE); const h = crypto.createHash('sha1').update(self); for (const f of faces) h.update((clearGlass(f.tex) ? 'g' : 's') + f.c.map((p) => p.map((q) => (Math.round(q * 1e6) || 0)).join()).join(' ') + ';');
  const name = h.digest('hex'), file = path.join(store, name + '.json'); if (known.has(name)) return new Set(known.get(name));
  let out = null; try { const got = JSON.parse(fs.readFileSync(file, 'utf8')); if (got.faces === faces.length && Array.isArray(got.gone)) out = got.gone; } catch { /* not kept yet */ }
  if (!out) { out = [...work(faces)]; try { fs.mkdirSync(store, { recursive: true }); const t = file + '.' + process.pid; fs.writeFileSync(t, JSON.stringify({ faces: faces.length, gone: out })); fs.renameSync(t, file); } catch { /* it only takes longer next time */ } }
  known.set(name, out); return new Set(out);
}
// the same drawing without them: takes the place of a piece's make(sheet)
export const onlySeen = (make) => (s) => { const all = []; const out = make({ ...s, face: (...a) => { all.push(a); } }), gone = unseen(all.map((a) => ({ tex: a[0], c: a[1] }))), to = folded(all.map((a) => ({ tex: a[0], c: a[1] })).filter((_, n) => !gone.has(n))); all.forEach(([t, ...a], n) => { if (!gone.has(n)) s.face(to.get(t) ?? t, ...a); }); return out; };
