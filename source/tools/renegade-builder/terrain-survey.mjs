import { KIT_ROOT } from './kit-root.mjs';
// terrain-survey.mjs - for every stock map terrain W3D: mesh groups and the textures each group uses.
// A "slot" is a texture name used by a terrain mesh group. Slots are what a theme re-points.
// Output: game-data\catalog\terrain-slots.json and a printed summary.
// Usage: node terrain-survey.mjs
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const STOCK = (KIT_ROOT + '/tools/map-system/stock');
const OUT = (KIT_ROOT + '/tools/game-data/catalog/terrain-slots.json');
const MESH = 0, HEADER = 0x1f, TEXNAME = 0x32, VERTS = 0x02;
const LIGHTMAP = /\+\\?\d+\.tga$|_lm|lm\+|\\\d+\.tga$/i;   // per-tile lightmap textures, not materials

function survey(file) {
  const b = readFileSync(file);
  const groups = {};
  function walk(s, e, cur) {
    let p = s;
    while (p + 8 <= e) {
      const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0, ds = p + 8, de = ds + sz;
      if (de > e) break;
      if (t === MESH && c) { const m = { name: '', tex: new Set(), verts: 0 }; walk(ds, de, m); finish(m); }
      else if (cur && t === HEADER && !c) cur.name = b.toString('latin1', ds + 8, ds + 40).replace(/\0.*$/, '');
      else if (cur && t === TEXNAME && !c) cur.tex.add(b.toString('latin1', ds, de).replace(/\0.*$/, ''));
      else if (cur && t === VERTS && !c) cur.verts += sz / 12;
      else if (c) walk(ds, de, cur);
      p = de;
    }
  }
  function finish(m) {
    const group = (m.name.match(/^[A-Za-z]+/) || ['?'])[0].toUpperCase();
    const g = (groups[group] ||= { meshes: 0, verts: 0, textures: {} });
    g.meshes++; g.verts += m.verts;
    for (const t of m.tex) if (!LIGHTMAP.test(t)) g.textures[t] = (g.textures[t] || 0) + 1;
  }
  walk(0, b.length, null);
  return groups;
}

const result = {};
for (const dir of readdirSync(STOCK)) {
  const d = join(STOCK, dir);
  let files = [];
  try { files = readdirSync(d).filter((f) => f.toLowerCase().endsWith('.w3d')); } catch { continue; }
  for (const f of files) {
    const groups = survey(join(d, f));
    result[`${dir}/${f}`] = groups;
  }
}
writeFileSync(OUT, JSON.stringify(result, null, 1));
for (const [k, groups] of Object.entries(result)) {
  console.log(`\n== ${k}`);
  const top = Object.entries(groups).sort((a, b) => b[1].verts - a[1].verts).slice(0, 6);
  for (const [name, g] of top) {
    const tex = Object.entries(g.textures).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t, n]) => `${t}(${n})`).join(', ');
    console.log(`  ${name.padEnd(10)} meshes ${String(g.meshes).padStart(3)}  verts ${String(g.verts).padStart(6)}  ${tex}`);
  }
}
console.log('\nwrote', OUT);
