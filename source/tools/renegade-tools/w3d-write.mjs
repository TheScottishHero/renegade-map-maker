// w3d-write.mjs - write Renegade W3D terrain / static mesh files from plain arrays.
// Layout follows the EA source (ww3d2/w3d_file.h, Tools/max2w3d/hiersave.cpp, Tools/max2w3d/aabtreebuilder.cpp):
//   top level: HIERARCHY 0x100 (header 0x101, pivots 0x102), then one MESH 0x0 container per mesh.
//   MESH: MESH_HEADER3 0x1F (116 bytes), VERTICES 0x02, VERTEX_NORMALS 0x03, TRIANGLES 0x20 (32 bytes each),
//         VERTEX_SHADE_INDICES 0x22, PRELIT_VERTEX 0x24 (material info 0x28, vertex materials 0x2A/0x2B,
//         shaders 0x29, textures 0x30/0x31, material pass 0x38), AABTREE 0x90 (header 0x91, poly indices 0x92, nodes 0x93).
// "Renegade Terrain" export (presetexportoptionsdialog.cpp) forces: hierarchy yes, geometry yes, animation no,
// terrain mode yes. In terrain mode add_tree() gives normal meshes no pivot (hiersave.cpp:592), so the meshes sit in
// world space under the root pivot. This writer does the same.
//
// Usage as a library:  import { writeTerrainW3D } from './w3d-write.mjs'
// Test/CLI:            node w3d-write.mjs --selftest <stock.w3d> <out.w3d>   (rewrites a stock file's geometry)

import { readFileSync, writeFileSync } from 'node:fs';

const T = {
  MESH: 0x00000000, VERTS: 0x02, NORMALS: 0x03, MESH_HEADER3: 0x1f, TRIS: 0x20, SHADE_IDX: 0x22,
  PRELIT_VERTEX: 0x24, MAT_INFO: 0x28, SHADERS: 0x29, VMAT_LIST: 0x2a, VMAT: 0x2b, VMAT_NAME: 0x2c, VMAT_INFO: 0x2d,
  TEXTURES: 0x30, TEXTURE: 0x31, TEXTURE_NAME: 0x32, TEXTURE_INFO: 0x33, MAT_PASS: 0x38, VMAT_IDS: 0x39,
  SHADER_IDS: 0x3a, TEX_STAGE: 0x48, TEX_IDS: 0x49, STAGE_TEXCOORDS: 0x4a, AABTREE: 0x90, AABT_HEADER: 0x91,
  AABT_POLYS: 0x92, AABT_NODES: 0x93, HIERARCHY: 0x100, HIER_HEADER: 0x101, PIVOTS: 0x102,
};

// ---- chunk helpers --------------------------------------------------------------------------------
function chunk(type, body) {
  const h = Buffer.alloc(8);
  h.writeUInt32LE(type >>> 0, 0);
  h.writeUInt32LE((body.length | 0x80000000) >>> 0, 4); // container flag set below by caller
  return Buffer.concat([h, body]);
}
function container(type, children) {
  const body = Buffer.concat(children);
  const h = Buffer.alloc(8);
  h.writeUInt32LE(type >>> 0, 0);
  h.writeUInt32LE(((body.length) | 0x80000000) >>> 0, 4);
  return Buffer.concat([h, body]);
}
function leaf(type, body) {
  const h = Buffer.alloc(8);
  h.writeUInt32LE(type >>> 0, 0);
  h.writeUInt32LE(body.length >>> 0, 4);
  return Buffer.concat([h, body]);
}
function fixedName(s, n = 16) {
  const b = Buffer.alloc(n);
  b.write(s.slice(0, n - 1), 0, 'latin1');
  return b;
}
function nameChunk(type, s) {
  return leaf(type, Buffer.concat([Buffer.from(s, 'latin1'), Buffer.from([0])]));
}
const f32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; };
const u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; };

// ---- stock templates (shader, vertex material, texture info blobs) -----------------------------------
// Taken from a stock Renegade W3D so the material enums are the real ones, not guesses.
// Some stock chunks are containers without the top size bit (e.g. 0x2b inside 0x2a), so also descend by ID.
const CONTAINER_IDS = new Set([0x0, 0x24, 0x25, 0x26, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48, 0x90, 0x100]);
function findFirst(buf, type, start = 0, end = buf.length) {
  let p = start;
  while (p + 8 <= end) {
    const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), size = raw & 0x7fffffff, isC = (raw & 0x80000000) !== 0;
    if (t === type && !isC) return buf.subarray(p + 8, p + 8 + size);
    if (isC || CONTAINER_IDS.has(t)) { const r = findFirst(buf, type, p + 8, p + 8 + size); if (r) return r; }
    p += 8 + size;
  }
  return null;
}
export function loadTemplates(stockFile) {
  const buf = readFileSync(stockFile);
  const shader = findFirst(buf, T.SHADERS);
  const vmat = findFirst(buf, T.VMAT_INFO);
  const hdr = findFirst(buf, T.MESH_HEADER3);
  if (!shader || !vmat || !hdr) throw new Error('template chunks missing in ' + stockFile);
  return {
    shader: Buffer.from(shader.subarray(0, 16)),   // one W3dShaderStruct (16 bytes)
    vmat: Buffer.from(vmat),                        // W3dVertexMaterialStruct
    // the two vertex materials of a blended stock mesh (Under V_TIBERIUM: pass 1 opaque, pass 2 alpha from the DCG array)
    blendVmats: (() => { for (let p = 0; p + 8 <= buf.length;) { const t = buf.readUInt32LE(p), sz = buf.readUInt32LE(p + 4) & 0x7fffffff; if (t === T.MESH && buf.toString('latin1', p + 24, p + 40).startsWith('V_TIBERIUM')) { const out = []; let q = p + 8; for (;;) { const v = findFirst(buf, T.VMAT_INFO, q, p + 8 + sz); if (!v) break; out.push(Buffer.from(v)); q = v.byteOffset - buf.byteOffset + v.length; if (out.length === 2) break; } return out.length === 2 ? out : null; } p += 8 + sz; } return null; })(),
    meshVersion: hdr.readUInt32LE(0),
    meshAttributes: hdr.readUInt32LE(4),
  };
}

// ---- AABTree (median split on triangle centroids) ------------------------------------------------
function buildAABTree(verts, tris, leafSize = 8) {
  const n = tris.length;
  const cen = tris.map(([a, b, c]) => [0, 1, 2].map((k) => (verts[a][k] + verts[b][k] + verts[c][k]) / 3));
  const polyIdx = Array.from({ length: n }, (_, i) => i);
  const nodes = []; // {min, max, front, back}
  const polyOut = [];
  function build(ids) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const t of ids) for (const v of tris[t]) for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], verts[v][k]); max[k] = Math.max(max[k], verts[v][k]);
    }
    const idx = nodes.length;
    nodes.push({ min, max, front: 0, back: 0 });
    if (ids.length <= leafSize) {
      nodes[idx].front = (polyOut.length | 0x80000000) >>> 0;
      nodes[idx].back = ids.length;
      polyOut.push(...ids);
      return idx;
    }
    // split on the longest axis of the centroid spread
    const cmin = [Infinity, Infinity, Infinity], cmax = [-Infinity, -Infinity, -Infinity];
    for (const t of ids) for (let k = 0; k < 3; k++) { cmin[k] = Math.min(cmin[k], cen[t][k]); cmax[k] = Math.max(cmax[k], cen[t][k]); }
    const axis = [0, 1, 2].sort((a, b) => (cmax[b] - cmin[b]) - (cmax[a] - cmin[a]))[0];
    const sorted = [...ids].sort((a, b) => cen[a][axis] - cen[b][axis]);
    const mid = sorted.length >> 1;
    nodes[idx].front = build(sorted.slice(0, mid));
    nodes[idx].back = build(sorted.slice(mid));
    return idx;
  }
  if (n) build(polyIdx);
  const header = Buffer.concat([u32(nodes.length, n), Buffer.alloc(24)]); // NodeCount, PolyCount, Padding[6]
  const nodeBuf = Buffer.concat(nodes.map((nd) => Buffer.concat([f32(...nd.min), f32(...nd.max), u32(nd.front), u32(nd.back)])));
  const polyBuf = u32(...polyOut);
  return container(T.AABTREE, [leaf(T.AABT_HEADER, header), leaf(T.AABT_POLYS, polyBuf), leaf(T.AABT_NODES, nodeBuf)]);
}

// ---- one mesh ---------------------------------------------------------------------------------------
// m = { name, container, verts: [[x,y,z]], tris: [[a,b,c]], uvs: [[u,v]] (per vertex, optional), texture: 'name.tga' }
export function meshChunk(m, tpl) {
  const { verts, tris } = m;
  const nv = verts.length, nt = tris.length;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const v of verts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]); }
  const centre = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
  let radius = 0;
  for (const v of verts) radius = Math.max(radius, Math.hypot(v[0] - centre[0], v[1] - centre[1], v[2] - centre[2]));

  // vertex normals (area-weighted average of face normals) and per-face normal + distance
  const vn = verts.map(() => [0, 0, 0]);
  const faceN = tris.map(([a, b, c]) => {
    const A = verts[a], B = verts[b], C = verts[c];
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0];
    const len = Math.hypot(nx, ny, nz) || 1;
    const area2 = len;
    for (const v of [a, b, c]) { vn[v][0] += nx; vn[v][1] += ny; vn[v][2] += nz; }
    return { n: [nx / len, ny / len, nz / len], d: (nx / len) * A[0] + (ny / len) * A[1] + (nz / len) * A[2], area2 };
  });
  const normals = vn.map(([x, y, z]) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; });

  // 4th u32 of each triangle = surface type (22 Nov: 16 = Tiberium, damages players; 27 water, 1 concrete, 10 rock ... see surface-catalog.mjs)
  const triBuf = Buffer.concat(tris.map(([a, b, c], i) => Buffer.concat([u32(a, b, c, (m.surfaces ? m.surfaces[i] : m.surface) || 0), f32(...faceN[i].n, faceN[i].d)])));
  const vertBuf = Buffer.concat(verts.map((v) => f32(...v)));
  const normBuf = Buffer.concat(normals.map((v) => f32(...v)));
  const shadeBuf = u32(...verts.map((_, i) => i));

  const header = Buffer.alloc(116);
  header.writeUInt32LE(tpl.meshVersion, 0);
  header.writeUInt32LE(tpl.meshAttributes, 4);
  fixedName(m.name).copy(header, 8);
  fixedName(m.container || m.name).copy(header, 24);
  header.writeUInt32LE(nt, 40);      // NumTris
  header.writeUInt32LE(nv, 44);      // NumVertices
  header.writeUInt32LE(1, 48);       // NumMaterials
  header.writeUInt32LE(0, 52);       // NumDamageStages
  header.writeInt32LE(m.sort ?? 0, 56);        // SortLevel: a layer that lies on another mesh (ground-layers.mjs)
  header.writeUInt32LE(0, 60);       // PrelitVersion
  header.writeUInt32LE(0, 64);       // FutureCounts[0]
  header.writeUInt32LE(tpl.flatMaterials ? 0x3 : 0x7, 68);     // VertexChannels (stock terrain: location | normal; uvs live in the texture stage)
  header.writeUInt32LE(tpl.flatMaterials ? 0x1 : 0x0, 72);     // FaceChannels (stock: 1)
  f32(...min).copy(header, 76);
  f32(...max).copy(header, 88);
  f32(...centre, radius).copy(header, 100);

  // material pass: one vertex material, one shader, one texture, uv per vertex
  const uvs = m.uvs || verts.map(([x, y]) => [x / 32, y / 32]);
  const texName = m.texture || 'terrain.tga';
  const texInfo = Buffer.concat([Buffer.from([0, 0, 0, 0]), u32(1), f32(0)]).subarray(0, 12);
  const matInfo = u32(1, 1, 1, 1); // PassCount, VertexMaterialCount, ShaderCount, TextureCount
  const vmatChunk = container(T.VMAT_LIST, [container(T.VMAT, [nameChunk(T.VMAT_NAME, 'terrain_vmat'), leaf(T.VMAT_INFO, tpl.vmat)])]);
  const textures = container(T.TEXTURES, [container(T.TEXTURE, [nameChunk(T.TEXTURE_NAME, texName), leaf(T.TEXTURE_INFO, texInfo)])]);
  const pass = container(T.MAT_PASS, [
    leaf(T.VMAT_IDS, u32(0)),
    leaf(T.SHADER_IDS, u32(0)),
    container(T.TEX_STAGE, [leaf(T.TEX_IDS, u32(0)), leaf(T.STAGE_TEXCOORDS, Buffer.concat(uvs.map((t) => f32(t[0], t[1]))))]),
  ]);
  let matParts = [leaf(T.MAT_INFO, matInfo), vmatChunk, leaf(T.SHADERS, tpl.shader), textures, pass];
  // BLENDED layers (22 Nov, as stock Under terrain): m.passes = [{ texture, uvs, alpha: [0..1 per vertex] }, ...]. Pass 1 is opaque, every
  // later pass is drawn over it with alpha blending, its per-vertex alpha in a DCG (diffuse colour) array: shaders copied byte for byte
  // from Under's V_TIBERIUM meshes (opaque 3,1,0,0,2,1,0,1,1,0,0,2 / blend 3,0,0,5,2,1,0,2,1,0,0,2).
  if (m.passes && m.passes.length) {
    const P = m.passes, sh = (bytes) => { const s = Buffer.from(tpl.shader); Buffer.from(bytes).copy(s, 0); return s; };
    // 8 Dec (waterfall): a pass may be add (its picture adds light: foam, spray) and may scroll (VPerSec, as stock screens do)
    const glows = P.some((p) => p.add);
    const shaders = Buffer.concat([sh([3, 1, 0, 0, 2, 1, 0, 1, 1, 0, 0, 2, m.cut ? 1 : 0]),   // cut: the empty part of the picture is a hole (leaves, grass), as on the game's own fern
      sh([3, 0, 0, 5, 2, 1, 0, 2, 1, 0, 0, 2]), ...(glows ? [sh([3, 0, 0, 1, 2, 1, 0, 1, 1, 0, 0, 2])] : [])]);
    const texs = container(T.TEXTURES, P.map((p) => container(T.TEXTURE, [nameChunk(T.TEXTURE_NAME, p.texture), leaf(T.TEXTURE_INFO, texInfo)])));
    const dcg = (p, k) => Buffer.concat(verts.map((_, v) => Buffer.from([...[0, 1, 2].map((ch) => Math.max(0, Math.min(255, Math.round((m.light ? m.light[v][ch] : 1) * (p.add && p.alpha ? p.alpha[v] : 1) * 255)))), k === 0 && !m.over ? 255 : Math.max(0, Math.min(255, Math.round((p.alpha ? p.alpha[v] : 1) * 255)))])));
    const VM = tpl.blendVmats || [tpl.vmat, tpl.vmat];
    const all = VM.map((info) => ({ info }));
    const vmatOf = P.map((p, k) => {
      if (!p.scroll) return k === 0 && !m.over ? 0 : 1;
      const info = Buffer.from(VM[k === 0 ? 0 : 1]);
      info.writeUInt32LE((info.readUInt32LE(0) | 0x00040000) >>> 0, 0);   // stage 0 mapping: linear offset
      return all.push({ info, args: 'VPerSec=' + p.scroll + String.fromCharCode(13, 10, 0) }) - 1;
    });
    const vm2 = container(T.VMAT_LIST, all.map((v, i) => container(T.VMAT, [nameChunk(T.VMAT_NAME, 'terrain_vm' + i), leaf(T.VMAT_INFO, v.info), ...(v.args ? [leaf(0x2e, Buffer.from(v.args, 'latin1'))] : [])])));
    const passes = P.map((p, k) => container(T.MAT_PASS, [leaf(T.VMAT_IDS, u32(vmatOf[k])), leaf(T.SHADER_IDS, u32(p.add ? 2 : k === 0 && !m.over ? 0 : 1)),
      container(T.TEX_STAGE, [leaf(T.TEX_IDS, u32(k)), leaf(T.STAGE_TEXCOORDS, Buffer.concat((p.uvs || uvs).map((t) => f32(t[0], t[1]))))]), leaf(0x3b, dcg(p, k))]));
    matParts = [leaf(T.MAT_INFO, u32(P.length, all.length, shaders.length / tpl.shader.length, P.length)), vm2, leaf(T.SHADERS, shaders), texs, ...passes];
  }
  // tpl.flatMaterials: write the material chunks directly in the mesh (an unlit mesh). A mesh whose attributes carry no PRELIT_* flag
  // has its materials read at mesh level, so wrapping them in a prelit container leaves it with no material (invisible).
  // blended meshes are written as stock Under: PRELIT_VERTEX (attribute 0x02000000), emissive vertex materials, light baked in the DCG rgb (m.light)
  const isPrelit = !tpl.flatMaterials || (m.passes && m.passes.length);
  if (m.passes && m.passes.length) header.writeUInt32LE((tpl.meshAttributes | 0x02000000) >>> 0, 4);
  const prelit = isPrelit ? container(T.PRELIT_VERTEX, matParts) : null;

  return container(T.MESH, [
    leaf(T.MESH_HEADER3, header), leaf(T.VERTS, vertBuf), leaf(T.NORMALS, normBuf),
    leaf(T.TRIS, triBuf), leaf(T.SHADE_IDX, shadeBuf), ...(isPrelit ? [prelit] : matParts),
    buildAABTree(verts, tris),
  ]);
}

// ---- hierarchy: one root pivot (terrain mode), or the pivots you pass --------------------------------
export function hierarchyChunk(name, pivots) {
  const ps = pivots && pivots.length ? pivots : [{ name: 'ROOTTRANSFORM', parent: 0xffffffff, t: [0, 0, 0], q: [0, 0, 0, 1] }];
  const hdr = Buffer.concat([u32(0x00010000), fixedName(name), u32(ps.length), f32(0, 0, 0)]);
  const piv = Buffer.concat(ps.map((p) => Buffer.concat([
    fixedName(p.name), u32(p.parent), f32(...p.t), f32(0, 0, 0), f32(...p.q),
  ])));
  return container(T.HIERARCHY, [leaf(T.HIER_HEADER, hdr), leaf(T.PIVOTS, piv)]);
}

// meshes: array of mesh objects as described above. tpl from loadTemplates().
export function writeTerrainW3D(outFile, hierName, meshes, tpl, pivots) {
  const parts = [hierarchyChunk(hierName, pivots), ...meshes.map((m) => meshChunk(m, tpl))];
  writeFileSync(outFile, Buffer.concat(parts));
  return { meshes: meshes.length, verts: meshes.reduce((s, m) => s + m.verts.length, 0), tris: meshes.reduce((s, m) => s + m.tris.length, 0) };
}

// ---- self test: read a stock file's meshes (geometry only), write them back out ----------------------
if (process.argv[2] === '--selftest') {
  const stock = process.argv[3], out = process.argv[4];
  const buf = readFileSync(stock);
  const meshes = [];
  (function walk(p, end) {
    while (p + 8 <= end) {
      const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), size = raw & 0x7fffffff, isC = (raw & 0x80000000) !== 0;
      if (t === T.MESH && isC) {
        const m = { name: '', verts: [], tris: [] };
        (function sub(q, e) {
          while (q + 8 <= e) {
            const tt = buf.readUInt32LE(q), rr = buf.readUInt32LE(q + 4), ss = rr & 0x7fffffff, cc = (rr & 0x80000000) !== 0;
            if (tt === T.MESH_HEADER3 && !cc) m.name = buf.toString('latin1', q + 16, q + 32).split('\0')[0];
            if (tt === T.VERTS && !cc) for (let k = q + 8; k + 12 <= q + 8 + ss; k += 12) m.verts.push([buf.readFloatLE(k), buf.readFloatLE(k + 4), buf.readFloatLE(k + 8)]);
            if (tt === T.TRIS && !cc) for (let k = q + 8; k + 32 <= q + 8 + ss; k += 32) m.tris.push([buf.readUInt32LE(k), buf.readUInt32LE(k + 4), buf.readUInt32LE(k + 8)]);
            if (cc) sub(q + 8, q + 8 + ss);
            q += 8 + ss;
          }
        })(p + 8, p + 8 + size);
        if (m.verts.length) meshes.push(m);
      } else if (isC) walk(p + 8, p + 8 + size);
      p += 8 + size;
    }
  })(0, buf.length);
  const tpl = loadTemplates(stock);
  const r = writeTerrainW3D(out, 'SELFTEST', meshes, tpl);
  console.log(`wrote ${out}: ${r.meshes} meshes, ${r.verts} verts, ${r.tris} tris`);
}
