import { KIT_ROOT } from './kit-root.mjs';
// structures-extract.mjs - list every mesh in the stock map terrains with its size, position, textures and how it sits on the ground.
// Barriers, bunkers, hedgehogs, walls, towers and props are mesh groups inside each map's terrain W3D (world coordinates),
// not placed objects, so this is the layout data for them.
// Output: game-data/catalog/structures-catalog.csv (one row per mesh) and a printed summary by group type.
// Usage: node structures-extract.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadGround } from './ground-height.mjs';

const STOCK = (KIT_ROOT + '/tools/map-system/stock');
const UNDER = (KIT_ROOT + '/tools/game-data/Archive/always/mp_under.w3d');
const OUT = (KIT_ROOT + '/tools/game-data/catalog/structures-catalog.csv');
const MESH = 0, HEADER = 0x1f, TEXNAME = 0x32, VERTS = 0x02;
const LIGHTMAP = /\+\\?\d+\.tga$|_lm|lm\+|\\\d+\.tga$/i;

function readMeshes(file) {
  const b = readFileSync(file);
  const meshes = [];
  function walk(s, e, cur) {
    let p = s;
    while (p + 8 <= e) {
      const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0, ds = p + 8, de = ds + sz;
      if (de > e) break;
      if (t === MESH && c) { const m = { name: '', container: '', tex: new Set(), v: [] }; walk(ds, de, m); if (m.v.length) meshes.push(m); }
      else if (cur && t === HEADER && !c) { cur.name = b.toString('latin1', ds + 8, ds + 24).replace(/\0.*$/, ''); cur.container = b.toString('latin1', ds + 24, ds + 40).replace(/\0.*$/, ''); }
      else if (cur && t === TEXNAME && !c) { const n = b.toString('latin1', ds, de).replace(/\0.*$/, ''); if (!LIGHTMAP.test(n)) cur.tex.add(n); }
      else if (cur && t === VERTS && !c) { for (let q = ds; q + 12 <= de; q += 12) cur.v.push([b.readFloatLE(q), b.readFloatLE(q + 4), b.readFloatLE(q + 8)]); }
      else if (c) walk(ds, de, cur);
      p = de;
    }
  }
  walk(0, b.length, null);
  return meshes;
}

const sources = [['C&C_Under', UNDER]];
for (const dir of readdirSync(STOCK)) {
  const d = join(STOCK, dir);
  let files; try { files = readdirSync(d).filter((f) => f.toLowerCase().endsWith('.w3d') && !/_emis|airfix|_add|vis\.w3d/i.test(f)); } catch { continue; }
  if (dir === 'C&C_Under') continue;
  // main terrain file only: the biggest W3D that starts with mp_ / mp or the folder's terrain
  const best = files.map((f) => [f, readFileSync(join(d, f)).length]).sort((a, b) => b[1] - a[1])[0];
  if (best) sources.push([dir, join(d, best[0])]);
}

const rows = [['map', 'mesh', 'container', 'group', 'cx', 'cy', 'cz', 'size_x', 'size_y', 'size_z', 'min_z', 'ground_below', 'clearance', 'verts', 'textures']];
const summary = {};
for (const [map, file] of sources) {
  const meshes = readMeshes(file);
  const g = loadGround(file);
  for (const m of meshes) {
    let mnx = 1e9, mny = 1e9, mnz = 1e9, mxx = -1e9, mxy = -1e9, mxz = -1e9;
    for (const [x, y, z] of m.v) { mnx = Math.min(mnx, x); mny = Math.min(mny, y); mnz = Math.min(mnz, z); mxx = Math.max(mxx, x); mxy = Math.max(mxy, y); mxz = Math.max(mxz, z); }
    const cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, cz = (mnz + mxz) / 2;
    const group = (m.name.match(/^[A-Za-z]+/) || ['?'])[0].toUpperCase();
    // ground the mesh stands on: the highest surface at its centre that is at or below its lowest point + 0.5
    const surf = g.surfaces(cx, cy).filter((z) => z <= mnz + 0.5);
    const gb = surf.length ? Math.max(...surf) : null;
    rows.push([map, m.name, m.container, group, cx.toFixed(1), cy.toFixed(1), cz.toFixed(1), (mxx - mnx).toFixed(1), (mxy - mny).toFixed(1), (mxz - mnz).toFixed(1), mnz.toFixed(1),
      gb === null ? '' : gb.toFixed(1), gb === null ? '' : (mnz - gb).toFixed(1), m.v.length, [...m.tex].join(' ')]);
    const s = (summary[group] ||= { count: 0, maps: new Set(), sizeSum: [0, 0, 0], clear: [] });
    s.count++; s.maps.add(map); s.sizeSum[0] += mxx - mnx; s.sizeSum[1] += mxy - mny; s.sizeSum[2] += mxz - mnz;
    if (gb !== null) s.clear.push(mnz - gb);
  }
  console.log(`${map}: ${meshes.length} meshes`);
}
writeFileSync(OUT, rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n'));
console.log('\nwrote', OUT, rows.length - 1, 'meshes');
const list = Object.entries(summary).sort((a, b) => b[1].count - a[1].count).slice(0, 40);
console.log('\ngroup        count maps  avg size (x y z)        median clearance');
for (const [name, s] of list) {
  const med = s.clear.length ? s.clear.sort((a, b) => a - b)[Math.floor(s.clear.length / 2)].toFixed(1) : '-';
  console.log(`${name.padEnd(12)} ${String(s.count).padStart(5)} ${String(s.maps.size).padStart(3)}   ${(s.sizeSum[0] / s.count).toFixed(1).padStart(6)} ${(s.sizeSum[1] / s.count).toFixed(1).padStart(6)} ${(s.sizeSum[2] / s.count).toFixed(1).padStart(6)}   ${med}`);
}
