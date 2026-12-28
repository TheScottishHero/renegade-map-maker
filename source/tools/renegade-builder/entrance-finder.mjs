// entrance-finder.mjs (8 Dec 2026). the owner: "get the logic. Get the plans. Learn how to do these" - of cave mouths and gateways.
// Measures every way into a covered space in the game's own maps, by shape and not by name, so it works on every map:
// a floor with something over it, next to the same floor with open sky, is a mouth. No AI.
//   node entrance-finder.mjs [map folder ...]      -> entrances/found.json
//   node entrance-finder.mjs pictures [n]          -> entrances/pictures/<kind>-<n>.png (front views of the clearest examples)
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { meshes, renderSheet } from './house-view.mjs';

const MIXES = fileURLToPath(new URL('../game-data/mixes/', import.meta.url));
const OUT = fileURLToPath(new URL('entrances/', import.meta.url));
export const maps = () => fs.readdirSync(MIXES).filter((d) => /^(C&C_.*|M\d\d.*|Skirmish\d\d)__Data$/.test(d)).map((d) => d.replace(/__Data$/, ''));

export const MATERIALS = [
  ['wood', /wood|hauswd|_wd|wd_|plank|timber|log(?!o)|brn_wall/], ['metal', /metal|met_|_met|steel|grill|grate|pipe|hpad|girder|vent|duct/],
  ['concrete', /conc|cemnt|cement|cmnt|_con|gd_|gdi_|ref_|ob_wall|wall|bunk|tarmak|tarmac|runway|brick|stone/], ['snow', /snow|ice/],
  ['rock', /rock|cliff|cave|mtn|mount|boulder|canyon|lvrock|crag/], ['earth', /dirt|drt|grass|grs|sand|mud|gravel|ground|grnd|moss|road/],
];
export const material = (texture) => MATERIALS.find(([, re]) => re.test(texture))?.[0] ?? 'other';
const DRESS = [['lamp', /lamp|lite|light|lantern|torch/], ['barrier', /jam|barrier|blck|block|jersey/], ['sandbags', /sandbag/], ['wire', /wire|razor|fence/],
  ['stores', /crate|barrel|drum|pallet|cargo|container/], ['rocks', /boulder|rock|stilag|stalag/], ['sign', /sign|logo|poster/], ['guns', /turret|mg_|gun|sam/]];

const HIDDEN = 0x1000;
// every drawn triangle of a map that was modelled where it stands (a model made at the origin is placed by the level, so it is
// left out: it would pile up in the middle)
export function triangles(map) {
  const dir = MIXES + map + '__Data/', out = [];
  for (const file of fs.readdirSync(dir)) {
    if (!/\.w3d$/i.test(file)) continue;
    let list;
    try { list = meshes(fs.readFileSync(dir + file)).filter((m) => m.v.length && m.t.length); } catch { continue; }
    const all = list.flatMap((m) => m.v);
    if (!all.length) continue;
    const lo = [0, 1].map((a) => all.reduce((v, p) => Math.min(v, p[a]), Infinity)), hi = [0, 1].map((a) => all.reduce((v, p) => Math.max(v, p[a]), -Infinity));
    if (Math.hypot((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2) < 15 && Math.max(hi[0] - lo[0], hi[1] - lo[1]) < 90) continue;
    for (const m of list) {
      if ((m.attr & HIDDEN) || /COLL|^L\d|VIS|SKY|BACKDROP/i.test(m.name ?? '') || !m.names.length) continue;
      m.t.forEach((t, i) => {
        const v = t.map((k) => m.v[k]);
        const texture = m.names[m.texIds ? (m.texIds.length === 1 ? m.texIds[0] : m.texIds[i]) : 0] ?? m.names[0];
        out.push({ v, texture, name: (m.name ?? '').toLowerCase(), mesh: m });
      });
    }
  }
  return out;
}

const CELL = 1;
const key = (i, j) => i + ',' + j;
// per grid square: the heights of surfaces that face up (floors) and that face down (ceilings)
export function grid(tris) {
  const cells = new Map();
  for (const t of tris) {
    const [a, b, c] = t.v, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], len = Math.hypot(...n);
    if (!len || Math.abs(n[2]) / len < 0.35) continue;
    const det = ux * vy - vx * uy;
    const x0 = Math.floor(Math.min(a[0], b[0], c[0]) / CELL), x1 = Math.floor(Math.max(a[0], b[0], c[0]) / CELL);
    const y0 = Math.floor(Math.min(a[1], b[1], c[1]) / CELL), y1 = Math.floor(Math.max(a[1], b[1], c[1]) / CELL);
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 250000) continue;
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
      const px = (i + 0.5) * CELL - a[0], py = (j + 0.5) * CELL - a[1];
      const u = (px * vy - vx * py) / det, v = (ux * py - px * uy) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      let cell = cells.get(key(i, j));
      if (!cell) cells.set(key(i, j), cell = { up: [], down: [] });
      (n[2] > 0 ? cell.up : cell.down).push(a[2] + u * uz + v * vz);
    }
  }
  return cells;
}

// the floors of a square, each with the clear height over it (Infinity: open sky)
function floors(cell) {
  return cell.up.map((z) => ({ z, clear: cell.down.reduce((best, c) => (c - z > 1.8 && c - z < best ? c - z : best), Infinity) }))
    // a floor with something just over it (a double skin, a slab) is not a place to stand
    .filter((f) => !cell.up.some((o) => o > f.z + 0.05 && o - f.z < 1.8));
}
const covered = (f) => f.clear < 16;

export function mouths(cells) {
  const at = new Map([...cells].map(([k, c]) => [k, floors(c)]));
  const same = (i, j, z) => (at.get(key(i, j)) ?? []).find((f) => Math.abs(f.z - z) <= 0.9);
  const edges = [];
  for (const [k, list] of at) {
    const [i, j] = k.split(',').map(Number);
    for (const f of list) {
      if (!covered(f)) continue;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = same(i + di, j + dj, f.z);
        if (next && !covered(next)) edges.push({ i, j, z: f.z, di, dj, clear: f.clear });
      }
    }
  }
  // edge squares that touch and face the same way are one mouth
  const index = new Map();
  for (const e of edges) { const k = key(e.i, e.j) + ':' + key(e.di, e.dj); (index.get(k) ?? index.set(k, []).get(k)).push(e); }
  const seen = new Set(), found = [];
  for (const first of edges) {
    if (seen.has(first)) continue;
    seen.add(first);
    const group = [first];
    for (let n = 0; n < group.length; n++) {
      const e = group[n];
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const o of index.get(key(e.i + a, e.j + b) + ':' + key(e.di, e.dj)) ?? []) {
        if (!seen.has(o) && Math.abs(o.z - e.z) < 1) { seen.add(o); group.push(o); }
      }
    }
    const { di, dj } = first, across = group.map((e) => (di ? e.j : e.i));
    const width = (Math.max(...across) - Math.min(...across) + 1) * CELL;
    if (width < 3 || width > 45) continue;
    const mean = (f) => group.reduce((s, e) => s + f(e), 0) / group.length;
    const mid = Math.round(mean((e) => (di ? e.j : e.i))), line = Math.round(mean((e) => (di ? e.i : e.j))), z = mean((e) => e.z);
    // how far the cover goes back from the mouth
    let depth = 0, level = z;
    for (; depth < 80; depth++) {
      const f = same(...(di ? [line - di * depth, mid] : [mid, line - dj * depth]), level);
      if (!f || !covered(f)) break;
      level = f.z;
    }
    if (!depth) continue;
    const clear = group.map((e) => e.clear).sort((a, b) => a - b);
    const c = di ? [(line + 0.5 + di / 2) * CELL, (mid + 0.5) * CELL] : [(mid + 0.5) * CELL, (line + 0.5 + dj / 2) * CELL];
    // what lies 8 m out: how the ground runs up to the mouth
    const far = same(...(di ? [line + di * 8, mid] : [mid, line + dj * 8]), z);
    found.push({ at: [+c[0].toFixed(1), +c[1].toFixed(1), +z.toFixed(1)], out: [di, dj], width, height: +clear[Math.floor(clear.length / 2)].toFixed(1), depth: depth * CELL, level: !!far });
  }
  return found;
}

export const kindOf = (m) => {
  const natural = (m.share.rock ?? 0) + (m.share.earth ?? 0) + (m.share.snow ?? 0);
  if (m.depth < 5) return 'gateway';
  if (m.width < 5.5 || m.height < 4) return 'doorway';
  return natural >= 0.45 ? 'cave mouth' : (m.share.metal ?? 0) > (m.share.concrete ?? 0) ? 'steel tunnel' : 'built tunnel';
};

// what a mouth is made of and what stands round it
export function describe(m, tris) {
  const [x, y, z] = m.at, [ox, oy] = m.out, half = m.width / 2;
  const share = {}, frame = {}, textures = {}, dress = new Set();
  let total = 0, edge = 0;
  const jamb = [false, false];
  for (const t of tris) {
    const cx = (t.v[0][0] + t.v[1][0] + t.v[2][0]) / 3 - x, cy = (t.v[0][1] + t.v[1][1] + t.v[2][1]) / 3 - y, cz = (t.v[0][2] + t.v[1][2] + t.v[2][2]) / 3 - z;
    const along = cx * ox + cy * oy, signed = cx * -oy + cy * ox, side = Math.abs(signed);
    if (Math.abs(along) < 14 && side < half + 10 && cz > -1 && cz < 8) for (const [what, re] of DRESS) if (re.test(t.name)) dress.add(what);
    if (along < -2.5 || along > 3 || side > half + 4 || cz < 0.3 || cz > m.height + 5) continue;
    const [a, b, c] = t.v, u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]);
    const area = Math.min(60, Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2);
    const kind = material(t.texture);
    share[kind] = (share[kind] ?? 0) + area; total += area;
    textures[t.texture] = (textures[t.texture] ?? 0) + area;
    // the frame: what stands right on the edge of the opening
    if (Math.abs(along) < 1.8 && Math.abs(side - half) < 1.6 && cz < m.height) jamb[signed < 0 ? 0 : 1] = true;
    if (Math.abs(along) < 1.8 && (Math.abs(side - half) < 1.2 || (side < half && Math.abs(cz - m.height) < 1))) { frame[kind] = (frame[kind] ?? 0) + area; edge += area; }
  }
  for (const k of Object.keys(share)) share[k] = +(share[k] / total).toFixed(2);
  const top = Object.entries(frame).sort((a, b) => b[1] - a[1])[0];
  const top3 = Object.entries(textures).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n]) => n);
  const d = { ...m, sides: jamb.filter(Boolean).length, share, frame: top && top[1] / edge > 0.5 ? top[0] : 'mixed', textures: top3, dressing: [...dress].sort() };
  return { ...d, kind: kindOf(d) };
}

// an overhang or the edge of a bridge is not a way in: it needs something at both sides, and a short one must be wide and high
// enough to matter. Where several touch (a corner), the widest stands for them all.
export function tidy(found) {
  const real = found.filter((m) => m.sides === 2 && (m.depth >= 5 || (m.width >= 5 && m.height >= 3.5))), kept = [];
  for (const m of [...real].sort((a, b) => b.width * b.depth - a.width * a.depth)) {
    if (!kept.some((k) => Math.hypot(k.at[0] - m.at[0], k.at[1] - m.at[1]) < Math.max(5, k.width / 2) && Math.abs(k.at[2] - m.at[2]) < 2.5)) kept.push(m);
  }
  return kept;
}

export function study(map) {
  const tris = triangles(map);
  return tidy(mouths(grid(tris)).map((m) => ({ map, ...describe(m, tris) })));
}

// a front view of one found mouth, from outside
export function view(m, tris, file) {
  const [x, y, z] = m.at, [ox, oy] = m.out, back = Math.max(14, m.width * 1.3);
  const near = tris.filter((t) => t.v.some((p) => Math.hypot(p[0] - x, p[1] - y) < 45));
  const bySource = new Map();
  for (const t of near) (bySource.get(t.mesh) ?? bySource.set(t.mesh, t.mesh).get(t.mesh));
  const dir = MIXES + m.map + '__Data/', files = new Map(fs.readdirSync(dir).map((f) => [f.toLowerCase(), f]));
  const texture = (n) => (files.has(n.toLowerCase()) ? fs.readFileSync(dir + files.get(n.toLowerCase())) : null);
  renderSheet([{ meshes: [...bySource.keys()], eye: [x + ox * back + oy * 3, y + oy * back - ox * 3, z + 4.5], look: [x, y, z + Math.min(5, m.height * 0.6)] }], texture, file, 800, 520, [0], 1, 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.mkdirSync(OUT + 'pictures', { recursive: true });
  const args = process.argv.slice(2);
  if (args[0] === 'pictures') {
    const all = JSON.parse(fs.readFileSync(OUT + 'found.json', 'utf8')), per = +args[1] || 3, cache = new Map();
    for (const kind of [...new Set(all.map((m) => m.kind))]) {
      // the clearest examples: tank sized, level approach, dressed, one a map
      const score = (m) => (m.level ? 3 : 0) + Math.min(m.width, 14) / 3 + Math.min(m.depth, 20) / 5 + m.dressing.length;
      const picks = [];
      for (const m of all.filter((q) => q.kind === kind).sort((a, b) => score(b) - score(a))) if (picks.length < per && !picks.some((p) => p.map === m.map)) picks.push(m);
      picks.forEach((m, i) => {
        if (!cache.has(m.map)) cache.set(m.map, triangles(m.map));
        const file = OUT + 'pictures/' + kind.replace(/ /g, '-') + '-' + (i + 1) + '.png';
        view(m, cache.get(m.map), file);
        console.log(file.slice(OUT.length), m.map, 'at', m.at.join(','), m.width + ' x ' + m.height, 'frame', m.frame);
      });
    }
  } else {
    const wanted = args.length ? args : maps(), all = [];
    for (const map of wanted) {
      try { const found = study(map); all.push(...found); console.log(map, found.length, [...new Set(found.map((m) => m.kind))].map((k) => k + ' ' + found.filter((m) => m.kind === k).length).join(', ')); }
      catch (e) { console.log(map, 'FAILED', e.message); }
    }
    fs.writeFileSync(OUT + 'found.json', JSON.stringify(all, null, 1) + '\n');
    console.log(all.length, 'found');
  }
}
