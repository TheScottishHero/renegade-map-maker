// Better measurements (3 Dec): for every prop its size, whether something is overhead (indoors / roofed / tunnel),
// headroom, nearest real wall, how enclosed it is, height against the map; for every map heights and base layout.
// Run after learn-maps.mjs:  node measure-more.mjs        Self test: node measure-more.mjs --test
// From the level geometry only; building interiors that are separate models are not counted.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { loadGround } from '../renegade-builder/ground-height.mjs';
import { atomicWrite, readJournal, checkCounts } from './pipeline-io.mjs';
import { norms, doc, undocumented, ownBreakdown } from './metrics.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), R = path.join(ROOT, 'updateforclaude/research'), L = path.join(R, 'map-lessons'), SRC = path.join(R, 'map-breakdowns'), ARCH = path.join(ROOT, 'tools/game-data/Archive');
const CELL = 8;

export function index(tris) { // bucket triangles by ground cell; wall = steeper than about 70 degrees
  const grid = new Map();
  for (const [A, B, C, tex] of tris) {
    const u = B.map((v, i) => v - A[i]), w = C.map((v, i) => v - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...n);
    if (!len) continue;
    const t = { A, B, C, tex, wall: Math.abs(n[2]) / len < 0.34, lo: Math.min(A[2], B[2], C[2]), hi: Math.max(A[2], B[2], C[2]) };
    const xs = [A[0], B[0], C[0]], ys = [A[1], B[1], C[1]];
    for (let x = Math.floor(Math.min(...xs) / CELL); x <= Math.floor(Math.max(...xs) / CELL); x++) for (let y = Math.floor(Math.min(...ys) / CELL); y <= Math.floor(Math.max(...ys) / CELL); y++) { const k = x + ',' + y; (grid.get(k) ?? grid.set(k, []).get(k)).push(t); }
  }
  return grid;
}
const near = (grid, x, y, r) => { const out = new Set(); for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((y - r) / CELL); j <= Math.floor((y + r) / CELL); j++) for (const t of grid.get(i + ',' + j) || []) out.add(t); return out; };
function heightAt(t, x, y) { const { A, B, C } = t, d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(d) < 1e-9) return null; const a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / d, b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d, c = 1 - a - b; return a < -1e-6 || b < -1e-6 || c < -1e-6 ? null : a * A[2] + b * B[2] + c * C[2]; }
// distance along a ground direction to a wall at chest height
function ray(grid, p, dx, dy, max) {
  let best = null; const h = p.z + 1;
  for (const t of near(grid, p.x + (dx * max) / 2, p.y + (dy * max) / 2, max / 2 + 1)) {
    if (!t.wall || t.lo > h || t.hi < h) continue;
    const P = [t.A, t.B, t.C], cut = [];
    for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; if ((a[2] - h) * (b[2] - h) <= 0 && a[2] !== b[2]) { const f = (h - a[2]) / (b[2] - a[2]); cut.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]); } }
    if (cut.length < 2) continue;
    const [[ax, ay], [bx, by]] = cut, ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
    const s = ((ax - p.x) * ey - (ay - p.y) * ex) / den, u = ((ax - p.x) * dy - (ay - p.y) * dx) / den;
    if (s >= 0 && s <= max && u >= -1e-6 && u <= 1 + 1e-6 && (best === null || s < best)) best = s;
  }
  return best;
}
// the surface just below (or slightly above) a point
export function below(grid, p) {
  let best = null;
  for (const t of near(grid, p.x, p.y, 0.1)) { if (t.wall) continue; const h = heightAt(t, p.x, p.y); if (h !== null && h <= p.z + 0.05 && (!best || h > best.h)) best = { h, t }; }
  if (!best) return { floorGapM: null, slopeDeg: null, groundTexture: null };
  const { A, B, C } = best.t, u = B.map((v, i) => v - A[i]), w = C.map((v, i) => v - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  return { floorGapM: +(p.z - best.h).toFixed(2), slopeDeg: Math.round((Math.acos(Math.min(1, Math.abs(n[2]) / Math.hypot(...n))) * 180) / Math.PI), groundTexture: best.t.tex ?? null };
}
export function reach(grid, p) {
  const dir = (i, max, at) => ray(grid, at, Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4), max);
  const widths = [0, 1, 2, 3].map((i) => { const a = dir(i, 25, p), b = dir(i + 4, 25, p); return a === null || b === null ? null : a + b; }).filter((v) => v !== null);
  const eye = { x: p.x, y: p.y, z: p.z + 0.6 }; // ray() looks 1 m up; this makes 1.6 m
  const view = Math.max(...Array.from({ length: 8 }, (_, i) => dir(i, 50, eye) ?? 50));
  return { widthM: widths.length ? +Math.min(...widths).toFixed(1) : null, viewM: Math.round(view) };
}
// one texture name per triangle, in the same order loadGround reports them
export function textures(file) {
  const b = fs.readFileSync(file), out = new Map(), key = (P) => P.map((v) => v.map((x) => x.toFixed(2)).join(',')).join(';');
  function* ch(s, e) { let q = s; while (q + 8 <= e) { const id = b.readUInt32LE(q), raw = b.readUInt32LE(q + 4), n = raw & 0x7fffffff; if (q + 8 + n > e) return; yield { id, s: q + 8, e: q + 8 + n, sub: raw >>> 31 }; q += 8 + n; } }
  for (const m of ch(0, b.length)) {
    if (m.id !== 0) continue;
    const tex = []; let v = null, t = null, ids = null;
    const walk = (s, e) => { for (const c of ch(s, e)) { if (c.id === 0x32) tex.push(b.toString('latin1', c.s, c.e).split('\0')[0]); else if (c.id === 0x02) v = c; else if (c.id === 0x20) t = c; else if (c.id === 0x49) ids ??= c; else if (c.sub) walk(c.s, c.e); } };
    walk(m.s, m.e); if (!v || !t || !tex.length) continue;
    const P = (i) => [0, 1, 2].map((k) => b.readFloatLE(v.s + i * 12 + k * 4));
    for (let q = t.s, n = 0; q + 32 <= t.e; q += 32, n++) {
      const at = ids ? ids.s + (ids.e - ids.s >= (n + 1) * 4 ? n * 4 : 0) : null, i = at === null ? 0 : b.readUInt32LE(at);
      const name = tex[i] ?? tex[0];
      out.set(key([0, 4, 8].map((o) => P(b.readUInt32LE(q + o)))), name.toLowerCase().replace(/^.*[\\/]/, '').replace(/\.(tga|dds)$/, ''));
    }
  }
  return { of: (P) => out.get(key(P)) ?? null };
}
export function around(grid, p) {
  let ceiling = null;
  for (const t of near(grid, p.x, p.y, 0.1)) { const h = heightAt(t, p.x, p.y); if (h !== null && h > p.z + 1.5 && (ceiling === null || h < ceiling)) ceiling = h; }
  const hits = Array.from({ length: 8 }, (_, i) => ray(grid, p, Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4), 10));
  const walls = hits.filter((h) => h !== null), headroom = ceiling === null || ceiling - p.z > 25 ? null : +(ceiling - p.z).toFixed(1);
  return { headroomM: headroom, wallM: walls.length ? +Math.min(...walls).toFixed(1) : null, sidesClosed: walls.length };
}

export const textureName = name => name.toLowerCase().replace(/\.(tga|dds)$/i, '');

export function materialContext(surface, { catalog, tags, local, map }) {
  const name = surface.groundTexture;
  const packaged = local.get(name);
  const material = packaged ? null : catalog.get(name);
  const tag = tags.get(packaged ? map + ':' + name : name);
  const inferred = tag?.material && tag.material !== 'other' ? { material: tag.material, model: tag.model, verification: 'unverified' } : null;
  const status = surface.floorGapM === null ? 'no surface' : !name ? 'surface without texture' :
    material === 'other' ? 'catalogue other' : material ? 'catalogued' : 'uncatalogued';
  return { groundMaterial: status === 'catalogued' ? material : null, groundMaterialStatus: status,
    groundTextureSource: packaged ? { map, file: packaged } : name ? { texture: name, scope: 'shared' } : null,
    groundMaterialInference: inferred };
}

export function baseHeights(grid, base, footprint) {
  const teams = {};
  for (const team of ['GDI', 'Nod']) {
    const heights = [];
    let attempted = 0, measured = 0, missingFootprints = 0, buildingsMeasured = 0;
    const buildings = base.filter(b => b.team === team);
    for (const b of buildings) {
      const bounds = footprint(b);
      if (!bounds || !(bounds.w > 0 && bounds.l > 0)) { missingFootprints++; continue; }
      const angle = (b.yaw ?? 0) * Math.PI / 180;
      const samples = [];
      const w = bounds.w / 2 + 1, l = bounds.l / 2 + 1;
      for (const [x, y] of [[-w, -l], [-w, 0], [-w, l], [0, -l], [0, l], [w, -l], [w, 0], [w, l]]) {
        attempted++;
        const p = { x: b.x + x * Math.cos(angle) - y * Math.sin(angle),
          y: b.y + x * Math.sin(angle) + y * Math.cos(angle), z: b.z + 1 };
        const floor = below(grid, p);
        if (floor.floorGapM !== null && floor.floorGapM <= 3 && floor.slopeDeg <= 30) samples.push(p.z - floor.floorGapM);
      }
      if (samples.length >= 4) {
        heights.push(samples.reduce((a, b) => a + b, 0) / samples.length);
        buildingsMeasured++;
      }
      measured += samples.length;
    }
    teams[team] = { heightM: buildingsMeasured && buildingsMeasured >= buildings.length / 2 ?
      +(heights.reduce((a, b) => a + b, 0) / heights.length).toFixed(2) : null,
      measured, attempted, buildings: buildings.length, missingFootprints, buildingsMeasured };
  }
  const a = teams.GDI.heightM, b = teams.Nod.heightM;
  return { baseGround: teams, baseHeightDifferenceM: a === null || b === null ? null : +Math.abs(a - b).toFixed(2) };
}

// Breakdowns inspected in the review that have no extracted W3D. New omissions fail.
const missingGeometry = new Set(['autumn_valley', 'city_flying_u1', 'field_u1', 'skirmish00', 'under']);
export function measurementCounts(expected, measured, withoutGeometry, errors = []) {
  const exclusions = {}, failures = [...errors];
  const totals = rows => rows.reduce((counts, row) => {
    const key = JSON.stringify([row.map, row.model, row.x, row.y, row.z, row.yaw]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts;
  }, new Map());
  const got = totals(measured);
  const missing = new Map();
  for (const [key, count] of totals(expected)) {
    const absent = count - (got.get(key) ?? 0);
    if (absent > 0) missing.set(key, { row: JSON.parse(key), count: absent });
  }
  for (const map of withoutGeometry) {
    if (!missingGeometry.has(map)) failures.push(map + ': no extracted W3D');
  }
  const missingMaps = new Set([...missing.values()].map(({ row }) => row[0]));
  for (const map of missingMaps) {
    const rows = [...missing.values()].filter(({ row }) => row[0] === map);
    const count = rows.reduce((sum, item) => sum + item.count, 0);
    if (missingGeometry.has(map)) exclusions[map] = { reason: 'known map geometry does not measure these placements', count };
    else failures.push(map + ': ' + count + ' placements were not measured');
  }
  if ([...missing.values()].some(({ row }) => !missingGeometry.has(row[0]))) failures.push('placement counts differ');
  return { attempted: expected.length, completed: measured.length, failed: failures.length, exclusions, failures };
}

if (process.argv.includes('--test')) {
  // a 10 x 10 room, 4 high, with a roof; and a point in the open
  const q = (a, b, c, d) => [[a, b, c], [a, c, d]];
  const room = [...q([0, 0, 0], [10, 0, 0], [10, 0, 4], [0, 0, 4]), ...q([0, 10, 0], [10, 10, 0], [10, 10, 4], [0, 10, 4]), ...q([0, 0, 0], [0, 10, 0], [0, 10, 4], [0, 0, 4]), ...q([10, 0, 0], [10, 10, 0], [10, 10, 4], [10, 0, 4]), ...q([0, 0, 4], [10, 0, 4], [10, 10, 4], [0, 10, 4])];
  const g = index(room), inside = around(g, { x: 2, y: 5, z: 0 }), out = around(g, { x: 60, y: 60, z: 0 });
  const ok = inside.headroomM === 4 && inside.wallM === 2 && inside.sidesClosed === 8 && out.headroomM === null && out.sidesClosed === 0;
  const floor = index([...q([0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]).map((t) => [...t, 'snow1'])]);
  const under = below(floor, { x: 3, y: 4, z: 0.5 }), wide = reach(g, { x: 2, y: 5, z: 0 }), open = reach(g, { x: 60, y: 60, z: 0 });
  const two = index([...q([0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]), ...q([0, 0, 1.4], [10, 0, 1.4], [10, 10, 1.4], [0, 10, 1.4])]);
  const ok2 = below(two, { x: 3, y: 4, z: 0.1 }).floorGapM === 0.1 && under.floorGapM === 0.5 && under.slopeDeg === 0 && under.groundTexture === 'snow1' && below(two, { x: 3, y: 4, z: 0.1 }).floorGapM === 0.1 && wide.widthM === 9.9 && wide.viewM <= 10 && open.widthM === null && open.viewM === 50;
  console.log(ok && ok2 ? 'PASS' : 'FAIL', JSON.stringify({ inside, out, under, wide, open })); process.exit(ok && ok2 ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
const ownDir = process.argv[2] === '--own' ? ownBreakdown(process.argv[3] ?? '') : null;
const own = ownDir && path.basename(ownDir);
const modelDirs = fs.readdirSync(ARCH, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(ARCH, d.name));
const sizes = new Map();
function size(model, files) {
  const key = files + '|' + model; if (sizes.has(key)) return sizes.get(key);
  const f = [files, ...modelDirs].map((d) => path.join(d, model + '.w3d')).find((p) => fs.existsSync(p));
  let out = null;
  if (f) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; try { loadGround(f, { onTriangle: (_, P) => { for (const v of P) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); } } }); } catch {} if (hi[0] > -1e9) out = { w: +(hi[0] - lo[0]).toFixed(1), l: +(hi[1] - lo[1]).toFixed(1), h: +(hi[2] - lo[2]).toFixed(1) }; }
  sizes.set(key, out); return out;
}
const dirs = new Map();
for (const dir of [path.join(SRC, 'community'), SRC].filter((p) => fs.existsSync(p))) for (const d of fs.readdirSync(dir, { withFileTypes: true }))
  if (d.isDirectory() && d.name !== 'community' && fs.existsSync(path.join(dir, d.name, 'files'))) dirs.set(d.name.replace(/^c&c_/i, '').toLowerCase(), path.join(dir, d.name, 'files'));
if (ownDir) {
  dirs.clear();
  dirs.set(own, path.join(ownDir, 'files'));
}
const catalog = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/game-data/catalog/texture-catalog.json'), 'utf8')).map((e) => [e.texture.toLowerCase().replace(/\.(tga|dds)$/, ''), e.material]));
const jl = readJournal;
const med = (a) => (a.length ? +[...a].sort((x, y) => x - y)[a.length >> 1].toFixed(1) : null);
const maps = [], all = [], withoutGeometry = [], errors = [];
const rowsFile = (name, kind) => path.join(ownDir ?? path.join(L, 'rows'), name + '.' + kind + '.jsonl');
if (ownDir && !['props', 'buildings'].every(kind => fs.existsSync(rowsFile(own, kind)))) throw Error('missing placement rows for ' + own);
const expected = ownDir ? jl(rowsFile(own, 'props')) : jl(path.join(L, 'dataset-props.jsonl'));
const tags = new Map(jl(path.join(L, 'texture-tags.jsonl')).map(r => [(r.map ? r.map + ':' : '') + textureName(r.texture), r]));
const localTextures = {};
for (const [name, files] of dirs) {
  if (!ownDir && name.startsWith('ours_') && !fs.existsSync(rowsFile(name, 'props'))) continue;
  const props = jl(rowsFile(name, 'props')), base = jl(rowsFile(name, 'buildings'));
  const names = fs.readdirSync(files);
  const level = names.find(f => /\.lsd$/i.test(f));
  const w3d = (ownDir ? names.find(f => f.toLowerCase() === level?.toLowerCase().replace(/\.lsd$/, '.w3d') || f.toLowerCase() === level?.toLowerCase().replace(/\.lsd$/, '').slice(0, 15) + '.w3d') : names.filter((f) => /\.w3d$/i.test(f)).sort((a, b) => fs.statSync(path.join(files, b)).size - fs.statSync(path.join(files, a)).size)[0]);
  if (!w3d) { withoutGeometry.push(name); continue; }
  const local = new Map(fs.readdirSync(files).filter(f => /\.(dds|tga)$/i.test(f)).map(f => [textureName(f), f]));
  localTextures[name] = [...local].map(([texture, file]) => ({ texture, file, source: path.relative(SRC, path.join(files, file)) }));
  const tris = []; try { const tx = textures(path.join(files, w3d)); loadGround(path.join(files, w3d), { onTriangle: (_, P) => tris.push([...P.map((v) => [...v]), tx.of(P)]) }); } catch (e) { errors.push(name + ': ' + e.message.slice(0, 120)); continue; }
  if (!tris.length) { errors.push(name + ': no terrain triangles'); continue; }
  const grid = index(tris), zs = tris.filter((_, i) => i % 20 === 0).map((P) => P[0][2]).sort((a, b) => a - b), floor = zs[zs.length >> 1];
  const centre = (team) => { const a = base.filter((b) => b.team === team); return a.length ? { x: a.reduce((s, b) => s + b.x, 0) / a.length, y: a.reduce((s, b) => s + b.y, 0) / a.length } : null; };
  const gdi = centre('GDI'), nod = centre('Nod');
  const relate = (p, i) => {
    const d = props.filter((_, j) => j !== i).map((o) => Math.hypot(o.x - p.x, o.y - p.y));
    const out = { nearestPropM: d.length ? +Math.min(...d).toFixed(1) : null, propsWithin8m: d.filter((v) => v <= 8).length, toBaseM: null, baseTeam: null, offRouteM: null, alongRoutePct: null };
    const to = [['GDI', gdi], ['Nod', nod]].filter((t) => t[1]).map(([team, c]) => [team, Math.hypot(c.x - p.x, c.y - p.y)]).sort((a, b) => a[1] - b[1]);
    if (to.length) { out.baseTeam = to[0][0]; out.toBaseM = Math.round(to[0][1]); }
    if (gdi && nod) { const ex = nod.x - gdi.x, ey = nod.y - gdi.y, len = ex * ex + ey * ey; if (len > 1) { const f = Math.max(0, Math.min(1, ((p.x - gdi.x) * ex + (p.y - gdi.y) * ey) / len)); out.offRouteM = Math.round(Math.hypot(p.x - gdi.x - f * ex, p.y - gdi.y - f * ey)); out.alongRoutePct = Math.round(f * 100); } }
    return out;
  };
  const rows = props.map((p, i) => { const a = around(grid, p), s = size(p.model, files); const where = a.headroomM === null ? 'outdoors' : p.z < floor - 3 ? 'tunnel or underground' : a.sidesClosed >= 5 ? 'indoors' : 'under cover'; const u = below(grid, p); return { ...p, map: name, where, ...a, ...reach(grid, p), ...u, ...materialContext(u, { catalog, tags, local, map: name }), ...relate(p, i), aboveMapMiddleM: +(p.z - floor).toFixed(1), size: s }; });
  all.push(...rows);
  const mean = (team, k) => { const a = base.filter((b) => b.team === team); return a.length ? a.reduce((s, b) => s + b[k], 0) / a.length : null; };
  const has = mean('GDI', 'x') !== null && mean('Nod', 'x') !== null;
  const xy = (k) => { let lo = 1e9, hi = -1e9; for (const t of tris) for (let i = 0; i < 3; i++) { lo = Math.min(lo, t[i][k]); hi = Math.max(hi, t[i][k]); } return Math.round(hi - lo); };
  const side = ['GDI', 'Nod'].map((t) => rows.filter((r) => r.baseTeam === t).length);
  maps.push({ map: name, ...baseHeights(grid, base, b => size(b.building + '_ag_1', files) ?? size(b.building + '_ag_1_r', files) ?? size(b.building, files)), extentM: { x: xy(0), y: xy(1) }, sidePropRatio: has && rows.length ? +(Math.min(...side) / Math.max(...side, 1)).toFixed(2) : null, heightRangeM: +(zs[Math.floor(zs.length * 0.98)] - zs[Math.floor(zs.length * 0.02)]).toFixed(1), baseApartM: has ? Math.round(Math.hypot(mean('GDI', 'x') - mean('Nod', 'x'), mean('GDI', 'y') - mean('Nod', 'y'))) : null, props: rows.length, indoorPct: rows.length ? Math.round((100 * rows.filter((r) => r.where !== 'outdoors').length) / rows.length) : null });
}
const work = measurementCounts(expected, all, withoutGeometry, errors);
console.log('WORK ' + JSON.stringify(work));
checkCounts(work);
const unknown = [...new Set(all.flatMap((r) => undocumented(r)))];
console.log('undocumented fields:', unknown.join(',') || 'none');
if (unknown.length) throw Error('undocumented measurement fields');
const coverage = {};
for (const row of all) {
  const category = row.groundMaterialStatus;
  coverage[category] = (coverage[category] ?? 0) + 1;
}
if (ownDir) {
  atomicWrite(path.join(ownDir, 'dataset-props-measured.jsonl'), all.map(JSON.stringify).join('\n') + '\n');
  atomicWrite(path.join(ownDir, 'map-measures.json'), JSON.stringify(maps, null, 1));
  process.exit(0);
}
atomicWrite(path.join(L, 'ground-material-coverage.json'), JSON.stringify({ coverage,
  inferred: all.filter(row => row.groundMaterialInference).length, localTextures }, null, 1));
atomicWrite(path.join(L, 'dataset-props-measured.jsonl'), all.map((r) => JSON.stringify(r)).join('\n') + '\n');
atomicWrite(path.join(L, 'map-measures.json'), JSON.stringify(maps, null, 1));
const models = {}; for (const r of all) if (!r.map.startsWith('ours')) (models[r.model] ??= []).push(r);
const table = Object.entries(models).filter(([, a]) => a.length >= 5).sort((a, b) => b[1].length - a[1].length).map(([m, a]) => { const n = (w) => Math.round((100 * a.filter((r) => r.where === w).length) / a.length), s = a.find((r) => r.size)?.size; return `| ${m} | ${a.length} | ${s ? `${s.w} x ${s.l} x ${s.h}` : '?'} | ${n('outdoors')} | ${n('indoors')} | ${n('under cover')} | ${n('tunnel or underground')} | ${med(a.map((r) => r.headroomM).filter((v) => v !== null)) ?? ''} | ${med(a.map((r) => r.wallM).filter((v) => v !== null)) ?? 'none'} |`; });
atomicWrite(path.join(L, 'MEASUREMENTS.md'), `# Measurements\n\nFrom level geometry only (building interiors that are separate models are not counted). Sizes in metres, width x length x height. "Wall" = steep surface at chest height within 10 m. Base ground height samples eight points around each known building footprint, one metre beyond its bounds. Samples use nearby supporting geometry with at most a 30? slope. A footprint needs four valid samples, and a team needs at least half its buildings sampled. Each qualifying building has equal weight. Per-team coverage and missing footprints are in map-measures.json. Material coverage and map-local texture provenance are in ground-material-coverage.json. Vision labels are unverified. The tunnel rule (roofed and 3 m below the middle ground level) is rough. Not play-tested.\n\n## Objects (5 or more placements)\n| model | placed | size m | outdoors % | indoors % | under cover % | tunnel % | headroom m | nearest wall m |\n|---|---:|---|---:|---:|---:|---:|---:|---:|\n${table.join('\n')}\n\n## Maps\n| map | height range m | bases apart m | base ground difference m | props | roofed or indoor % |\n|---|---:|---:|---:|---:|---:|\n${maps.map((m) => `| ${m.map} | ${m.heightRangeM} | ${m.baseApartM ?? ''} | ${m.baseHeightDifferenceM ?? ''} | ${m.props} | ${m.indoorPct ?? ''} |`).join('\n')}\n`);
atomicWrite(path.join(L, 'model-norms.json'), JSON.stringify(norms(all), null, 1));
atomicWrite(path.join(L, 'METRICS.md'), doc());

const count = (w) => all.filter((r) => r.where === w).length;
console.log('props', all.length, 'outdoors', count('outdoors'), 'indoors', count('indoors'), 'under cover', count('under cover'), 'tunnel', count('tunnel or underground'), 'with size', all.filter((r) => r.size).length);
console.log(table.slice(0, 14).join('\n'));
console.log(maps.filter((m) => /ours|glacier_flying_hd|complex_hd|field|walls_flying_hd/.test(m.map)).map((m) => JSON.stringify(m)).join('\n'));
}
