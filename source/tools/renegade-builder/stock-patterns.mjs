import { KIT_ROOT } from './kit-root.mjs';
// stock-patterns.mjs - measure what the stock multiplayer maps are made of, so new maps can be designed from facts.
// Per map: ground extent, height bands, slope bands (area weighted), water, top textures by area, base layout from the building records.
// Output: game-data/catalog/stock-map-patterns.json and a printed table.   Usage: node stock-patterns.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const T = (KIT_ROOT + '/tools');
const STOCK = T + '/map-system/stock';
const MAPS = ['C&C_Under', 'C&C_Canyon', 'C&C_City', 'C&C_Complex', 'C&C_Field', 'C&C_Hourglass', 'C&C_Islands', 'C&C_Mesa', 'C&C_Volcano', 'C&C_Walls'];
const BUILD = readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(','));

function terrainFile(map) {
  if (map === 'C&C_Under') return T + '/game-data/Archive/always/mp_under.w3d';
  const dir = join(STOCK, map);
  const f = readdirSync(dir).filter((n) => /\.w3d$/i.test(n) && !/_emis|airfix|_add|vis\.w3d|^(gd_|mgrep|mnrep|o_)/i.test(n));
  return join(dir, f.map((n) => [n, readFileSync(join(dir, n)).length]).sort((a, b) => b[1] - a[1])[0][0]);
}

function readMeshes(file) {
  const b = readFileSync(file), meshes = [];
  (function walk(s, e, cur) {
    let p = s;
    while (p + 8 <= e) {
      const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0, ds = p + 8, de = ds + sz;
      if (de > e) break;
      if (t === 0 && c) { const m = { name: '', verts: [], tris: [], tex: [] }; walk(ds, de, m); meshes.push(m); }
      else if (cur && t === 0x1f && !c) cur.name = b.toString('latin1', ds + 8, ds + 24).replace(/\0.*$/, '');
      else if (cur && t === 0x02 && !c) for (let q = ds; q + 12 <= de; q += 12) cur.verts.push([b.readFloatLE(q), b.readFloatLE(q + 4), b.readFloatLE(q + 8)]);
      else if (cur && t === 0x20 && !c) for (let q = ds; q + 32 <= de; q += 32) cur.tris.push([b.readUInt32LE(q), b.readUInt32LE(q + 4), b.readUInt32LE(q + 8)]);
      else if (cur && t === 0x32 && !c) cur.tex.push(b.toString('latin1', ds, de).replace(/\0.*$/, '').toLowerCase());
      else if (c || [0x24, 0x25, 0x26, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48].includes(t)) walk(ds, de, cur);
      p = de;
    }
  })(0, b.length, null);
  return meshes;
}

const pct = (arr, q) => { if (!arr.length) return null; const a = [...arr].sort((x, y) => x - y); return +a[Math.min(a.length - 1, Math.floor(q * a.length))].toFixed(1); };
const wpct = (items, q) => { const s = [...items].sort((a, b) => a[0] - b[0]); const tot = s.reduce((x, y) => x + y[1], 0); let acc = 0; for (const [v, w] of s) { acc += w; if (acc >= q * tot) return +v.toFixed(1); } return null; };

const out = {};
for (const map of MAPS) {
  const meshes = readMeshes(terrainFile(map));
  const isShell = (m) => /\^/.test(m.name) || /^(MG|MN)[A-Z]{2,4}/i.test(m.name);
  const ground = meshes.filter((m) => !isShell(m));
  let bb = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
  const upH = [], bands = { flat: 0, walk: 0, steep: 0, cliff: 0 }, texArea = {}, waterZ = [];
  let area = 0, tris = 0, upArea = 0;
  for (const m of ground) {
    for (const v of m.verts) for (let a = 0; a < 3; a++) { bb[0][a] = Math.min(bb[0][a], v[a]); bb[1][a] = Math.max(bb[1][a], v[a]); }
    const tex = (m.tex.find((t) => !/\+|_lm|\\\d+\.tga/.test(t)) || m.tex[0] || 'none').replace(/\.tga$/, '');
    const isWater = /water/.test(tex) || /water/i.test(m.name);
    for (const [a, b2, c] of m.tris) {
      const A = m.verts[a], B = m.verts[b2], C = m.verts[c]; if (!A || !B || !C) continue;
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const len = Math.hypot(...n); if (len < 1e-9) continue;
      const ar = len / 2, nz = Math.abs(n[2]) / len, slope = Math.acos(Math.min(1, nz)) * 180 / Math.PI;
      tris++; area += ar; texArea[tex] = (texArea[tex] || 0) + ar;
      if (isWater) { waterZ.push((A[2] + B[2] + C[2]) / 3); continue; }
      bands[slope < 10 ? 'flat' : slope < 40 ? 'walk' : slope < 70 ? 'steep' : 'cliff'] += ar;
      if (n[2] > 0 && slope < 40) { upH.push([(A[2] + B[2] + C[2]) / 3, ar]); upArea += ar; }
    }
  }
  const bl = BUILD.filter((r) => r[0].toUpperCase() === map.toUpperCase() && !/SFX|Arrow/i.test(r[1]));
  const side = (r) => (/GDI/i.test(r[4]) ? 'GDI' : /Nod|Hand/i.test(r[4]) ? 'Nod' : '?');
  const pos = (s) => bl.filter((r) => side(r) === s).map((r) => ({ type: r[4], x: +r[6], y: +r[7], z: +r[8] }));
  const gdi = pos('GDI'), nod = pos('Nod');
  const cen = (a) => a.length ? [a.reduce((s, p) => s + p.x, 0) / a.length, a.reduce((s, p) => s + p.y, 0) / a.length, a.reduce((s, p) => s + p.z, 0) / a.length] : null;
  const spread = (a) => { let d = 0; for (const p of a) for (const q of a) d = Math.max(d, Math.hypot(p.x - q.x, p.y - q.y)); return +d.toFixed(0); };
  const cg = cen(gdi), cn = cen(nod);
  const tot = Object.values(bands).reduce((x, y) => x + y, 0) || 1;
  out[map] = {
    meshes: meshes.length, ground_meshes: ground.length, triangles: tris,
    extent: { x: [+bb[0][0].toFixed(0), +bb[1][0].toFixed(0)], y: [+bb[0][1].toFixed(0), +bb[1][1].toFixed(0)], z: [+bb[0][2].toFixed(0), +bb[1][2].toFixed(0)] },
    walkable_height_p5_p50_p95: [wpct(upH, 0.05), wpct(upH, 0.5), wpct(upH, 0.95)],
    slope_area_pct: Object.fromEntries(Object.entries(bands).map(([k, v]) => [k, +(100 * v / tot).toFixed(0)])),
    water: waterZ.length ? { triangles: waterZ.length, z_median: pct(waterZ, 0.5) } : null,
    top_textures_by_area_pct: Object.entries(texArea).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${(100 * v / area).toFixed(0)}`),
    bases: cg && cn ? { gdi_centre: cg.map((v) => +v.toFixed(0)), nod_centre: cn.map((v) => +v.toFixed(0)), distance: +Math.hypot(cg[0] - cn[0], cg[1] - cn[1]).toFixed(0), gdi_spread: spread(gdi), nod_spread: spread(nod), height_difference: +(cg[2] - cn[2]).toFixed(1), gdi, nod } : null,
  };
}
writeFileSync(T + '/game-data/catalog/stock-map-patterns.json', JSON.stringify(out, null, 1));
console.log('map            meshes tris   extent x          y            z         walk-height p5/p50/p95  slope% flat/walk/steep/cliff  water       base distance / spread / dz');
for (const [m, v] of Object.entries(out)) console.log(m.padEnd(14), String(v.meshes).padStart(5), String(v.triangles).padStart(6), JSON.stringify(v.extent.x).padEnd(14), JSON.stringify(v.extent.y).padEnd(14), JSON.stringify(v.extent.z).padEnd(10), v.walkable_height_p5_p50_p95.join('/').padEnd(18), Object.values(v.slope_area_pct).join('/').padEnd(14), (v.water ? 'z' + v.water.z_median + ' (' + v.water.triangles + ')' : '-').padEnd(12), v.bases ? `${v.bases.distance} / ${v.bases.gdi_spread},${v.bases.nod_spread} / ${v.bases.height_difference}` : '-');
