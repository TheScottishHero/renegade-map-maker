import { KIT_ROOT } from './kit-root.mjs';
// budget-compare.mjs - what a map asks of the engine: static objects, meshes, triangles, distinct textures and an estimate of texture memory,
// for the stock maps and for a map package of ours. Counts the terrain file AND every model its level file places (building interiors etc).
// Usage: node budget-compare.mjs [our.mix ...]
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { readMix } from './mix-lib.mjs';
import { readStatics } from './lsd-statics-survey.mjs';

const T = (KIT_ROOT + '/tools');
const A = T + '/game-data/Archive/';
const DIRS = ['always', 'Always2', 'always3'];
const readModel = (m) => { for (const d of DIRS) { const f = A + d + '/' + m.toLowerCase() + '.w3d'; if (existsSync(f)) return readFileSync(f); } return null; };
const texFile = (t, mapDir) => { const base = t.replace(/\\/g, '_'); for (const d of [...(mapDir ? [mapDir] : []), ...DIRS.map((x) => A + x)]) for (const ext of ['.dds', '.tga']) { const f = d + '/' + base + ext; if (existsSync(f)) return f; } return null; };
function ddsBytes(f) {   // payload size of the file as the GPU holds it (DXT) or an RGBA estimate for tga
  if (/\.tga$/i.test(f)) { const b = readFileSync(f); const w = b.readUInt16LE(12), h = b.readUInt16LE(14); return { w, h, bytes: w * h * 4 * 1.33 }; }
  const fd = readFileSync(f).subarray(0, 128); const h = fd.readUInt32LE(12), w = fd.readUInt32LE(16), mips = fd.readUInt32LE(28) || 1; const fourcc = fd.toString('latin1', 84, 88);
  const bpp = /DXT1/.test(fourcc) ? 0.5 : /DXT/.test(fourcc) ? 1 : 4;
  return { w, h, bytes: w * h * bpp * (mips > 1 ? 1.33 : 1) };
}
function meshInfo(buf, out) {
  (function w(s, e) {
    let p = s;
    while (p + 8 <= e) {
      const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0;
      if (p + 8 + sz > e) break;
      if (t === 0 && c) { out.meshes++; for (let q = p + 8; q + 8 <= p + 8 + sz;) { const tt = buf.readUInt32LE(q), ss = buf.readUInt32LE(q + 4) & 0x7fffffff; if (tt === 0x20) out.tris += ss / 32; q += 8 + ss; } }
      if (t === 0x32 && !c) out.tex.add(buf.toString('latin1', p + 8, p + 8 + sz).replace(/\0.*$/, '').toLowerCase().replace(/\.tga$/, ''));
      if (c || [0x24, 0x25, 0x26, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48].includes(t)) w(p + 8, p + 8 + sz);
      p += 8 + sz;
    }
  })(0, buf.length);
}
function budget(label, terrainBuf, lsdBuf, mapDir) {
  const out = { meshes: 0, tris: 0, tex: new Set() };
  meshInfo(terrainBuf, out);
  const st = readStatics(lsdBuf); const models = {};
  for (const s of st) { const m = s.name.split('.')[0]; models[m.toUpperCase()] = (models[m.toUpperCase()] || 0) + 1; }
  const own = new Set(Object.keys(models).filter((m) => /^(MP_|C&C_)/.test(m)));
  let modelMeshes = 0, modelTris = 0;
  for (const m of Object.keys(models)) { if (own.has(m)) continue; const b = readModel(m); if (!b) continue; const o = { meshes: 0, tris: 0, tex: out.tex }; meshInfo(b, o); modelMeshes += o.meshes; modelTris += o.tris; }
  let bytes = 0, big = { w: 0, h: 0, name: '' }, missing = 0, n = 0;
  for (const t of out.tex) { const f = texFile(t, mapDir); if (!f) { missing++; continue; } const d = ddsBytes(f); bytes += d.bytes; n++; if (d.w * d.h > big.w * big.h) big = { w: d.w, h: d.h, name: t }; }
  return { label, objects: st.length, terrain_meshes: out.meshes, terrain_tris: out.tris, model_types: Object.keys(models).length - own.size, model_meshes: modelMeshes, model_tris: modelTris, textures: out.tex.size, tex_found: n, tex_missing: missing, tex_MB: +(bytes / 1048576).toFixed(0), biggest: `${big.w}x${big.h} ${big.name}` };
}
const rows = [];
for (const m of ['C&C_Under', 'C&C_Canyon', 'C&C_City', 'C&C_Complex', 'C&C_Field', 'C&C_Hourglass', 'C&C_Islands', 'C&C_Mesa', 'C&C_Volcano', 'C&C_Walls']) {
  const dir = T + '/map-system/stock/' + m;
  const lsd = readFileSync(dir + '/' + (m === 'C&C_Under' ? 'c&c_under.lsd' : readdirSync(dir).find((f) => /\.lsd$/i.test(f))));
  let terr;
  if (m === 'C&C_Under') terr = readFileSync(A + 'always/mp_under.w3d');
  else { const f = readdirSync(dir).filter((n) => /\.w3d$/i.test(n) && !/_emis/i.test(n)).map((n) => [n, statSync(join(dir, n)).size]).sort((a, b) => b[1] - a[1])[0][0]; terr = readFileSync(join(dir, f)); }
  rows.push(budget(m.replace('C&C_', ''), terr, lsd, dir));
}
for (const f of process.argv.slice(2)) {
  const e = readMix(f).entries;
  rows.push(budget('OURS ' + f.split('/').slice(-2, -1)[0].replace('peniswar-', ''), e.find((x) => /\.w3d$/i.test(x.name) && /peniswar/i.test(x.name)).data, e.find((x) => /\.lsd$/i.test(x.name)).data, null));
}
const cols = ['label', 'objects', 'terrain_meshes', 'terrain_tris', 'model_types', 'model_meshes', 'model_tris', 'textures', 'tex_MB', 'tex_missing', 'biggest'];
console.log(cols.join('\t'));
for (const r of rows) console.log(cols.map((c) => r[c]).join('\t'));
