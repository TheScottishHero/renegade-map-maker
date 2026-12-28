// mesh-anatomy.mjs - list the full chunk structure of chosen meshes in a W3D file: how stock terrain blends textures (passes, vertex
// colours / alpha per pass, texture stages), with sizes and the first values of colour arrays. Usage: node mesh-anatomy.mjs <file.w3d> <mesh name regex> [max meshes]
import { readFileSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
const [file, re, maxN = '2'] = process.argv.slice(2); const b = readFileSync(file);
const NAMES = { 0x1f: 'MESH_HEADER3', 0x2: 'VERTICES', 0x3: 'VERTEX_NORMALS', 0x20: 'TRIANGLES', 0x22: 'VERTEX_SHADE_INDICES', 0x28: 'MATERIAL_INFO', 0x29: 'SHADERS', 0x2a: 'VERTEX_MATERIALS', 0x2b: 'VERTEX_MATERIAL', 0x2c: 'VERTEX_MATERIAL_NAME', 0x2d: 'VERTEX_MATERIAL_INFO', 0x2e: 'VERTEX_MAPPER_ARGS0', 0x30: 'TEXTURES', 0x31: 'TEXTURE', 0x32: 'TEXTURE_NAME', 0x38: 'MATERIAL_PASS', 0x39: 'VERTEX_MATERIAL_IDS', 0x3a: 'SHADER_IDS', 0x3b: 'DCG (vertex colour+alpha per pass)', 0x3c: 'DIG', 0x3e: 'SCG', 0x48: 'TEXTURE_STAGE', 0x49: 'TEXTURE_IDS', 0x4a: 'STAGE_TEXCOORDS', 0x4b: 'PER_FACE_TEXCOORD_IDS', 0x90: 'AABTREE', 0x0c: 'MESH_USER_TEXT', 0x0e: 'VERTEX_INFLUENCES', 0x23: 'PRELIT_UNLIT', 0x24: 'PRELIT_VERTEX', 0x25: 'PRELIT_LIGHTMAP_MULTI_PASS', 0x26: 'PRELIT_LIGHTMAP_MULTI_TEXTURE' };
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const ms = listMeshes(b).filter((m) => new RegExp(re, 'i').test(m.name)).slice(0, +maxN);
for (const m of ms) {
  console.log('== mesh', m.name, 'attrs 0x' + b.readUInt32LE(m.ds + 12).toString(16));
  (function w(s, e, d) { for (const k of kids(s, e)) { let extra = '';
    if (k.t === 0x32) extra = ' "' + b.toString('latin1', k.ds, k.de).replace(/\0.*$/, '') + '"';
    if (k.t === 0x3b) { const n = (k.de - k.ds) / 4; const a = []; for (let i = 0; i < Math.min(n, 400); i++) a.push(b[k.ds + i * 4 + 3]); const hist = {}; for (const v of a) { const bkt = Math.round(v / 64) * 64; hist[bkt] = (hist[bkt] || 0) + 1; } extra = ` ${n} vertex colours; first RGBA ${[0, 1, 2].map((i) => Array.from(b.subarray(k.ds + i * 4, k.ds + i * 4 + 4)).join('/')).join(' ')}; alpha spread ${JSON.stringify(hist)}`; }
    if (k.t === 0x29) extra = ` ${(k.de - k.ds) / 16} shader(s): ` + Array.from({ length: (k.de - k.ds) / 16 }, (_, i) => Array.from(b.subarray(k.ds + i * 16, k.ds + i * 16 + 16)).slice(0, 12).join(',')).join(' | ');
    console.log('  '.repeat(d) + (NAMES[k.t] || '0x' + k.t.toString(16)) + ' ' + (k.de - k.ds) + extra);
    if (k.c || [0x23, 0x24, 0x25, 0x26, 0x28, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48].includes(k.t)) w(k.ds, k.de, d + 1); } })(m.ds, m.de, 1);
}
