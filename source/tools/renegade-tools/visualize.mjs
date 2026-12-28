// visualize.mjs - top-down PNG of Renegade W3D terrain (filled triangles, coloured by height),
// with optional labelled points overlaid (for example spawn points from a .LVL or .dyn).
// No installs: PNG encoding uses Node's built-in zlib.
//
// Usage:
//   node visualize.mjs <out.png> --w3d <file.w3d> [--w3d <more.w3d>] [--points <points.json>] [--size 1024]
// points.json: [{ "x": -150, "y": -90, "z": 0, "color": "yellow", "label": "GDI spawn" }, ...]
// Colours for points: yellow, magenta, cyan, white, red, green (default white).
//
// Writes a summary to stdout: mesh count, triangle count, vertex count, bounding box.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) { console.error('usage: node visualize.mjs <out.png> --w3d <file.w3d> [--points <json>] [--size 1024]'); process.exit(1); }
if (existsSync(out)) { console.error('output exists, not overwriting: ' + out); process.exit(2); }
const w3ds = []; let pointsFile = null; let size = 1024;
for (let i = 1; i < args.length; i++) {
  if (args[i] === '--w3d') w3ds.push(args[++i]);
  else if (args[i] === '--points') pointsFile = args[++i];
  else if (args[i] === '--size') size = Number(args[++i]);
}
if (!w3ds.length) { console.error('give at least one --w3d file'); process.exit(3); }

const MESH = 0x00000000, VERTS = 0x00000002, TRIS = 0x00000020;
const meshes = []; // { verts: [[x,y,z]...], tris: [[a,b,c]...] }

// Pivots (hierarchy) and HModel node links, from ww3d2/w3d_file.h:
//   W3D_CHUNK_HIERARCHY 0x100 (header 0x101, pivots 0x102); W3D_CHUNK_HMODEL 0x300 (node 0x302);
//   W3D_CHUNK_MESH_HEADER3 0x1F (MeshName at +8, ContainerName at +24, 16 bytes each).
// W3dPivotStruct = name[16], ParentIdx u32, Translation 3f, EulerAngles 3f, Rotation quat 4f (X,Y,Z,W) = 60 bytes.
// W3dHModelNodeStruct = RenderObjName[16], PivotIdx u16 = 18 bytes.
const HIERARCHY = 0x00000100, HIER_PIVOTS = 0x00000102, HMODEL = 0x00000300, HMODEL_NODE = 0x00000302, MESH_HEADER3 = 0x0000001F;
const PIVOT_SIZE = 60, NODE_SIZE = 18, ROOT_PARENT = 0xffffffff;
let pivotsApplied = 0, meshesSeen = 0;

function readName(buf, off) {
  const s = buf.toString('latin1', off, off + 16);
  const z = s.indexOf('\0');
  return (z >= 0 ? s.slice(0, z) : s).trim();
}

// 4x4 row-major matrices as arrays of 16 numbers
function mulM(a, b) {
  const r = new Array(16).fill(0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[i * 4 + k] * b[k * 4 + j];
    r[i * 4 + j] = s;
  }
  return r;
}
// local pivot transform = Translation * Rotation (Build_Matrix3D in wwmath/quat.cpp; q = [X, Y, Z, W])
function pivotLocal(t, q) {
  const [x, y, z, w] = q;
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (z * x + y * w), t[0],
    2 * (x * y + z * w), 1 - 2 * (z * z + x * x), 2 * (y * z - x * w), t[1],
    2 * (z * x - y * w), 2 * (y * z + x * w), 1 - 2 * (y * y + x * x), t[2],
    0, 0, 0, 1,
  ];
}

function applyPivots(pivots, nodes, newMeshes) {
  if (!pivots.length || !nodes.length) return;
  const world = new Array(pivots.length);
  const worldOf = (i) => {
    if (world[i]) return world[i];
    const pv = pivots[i];
    const local = pivotLocal(pv.t, pv.q);
    world[i] = pv.parent < pivots.length ? mulM(worldOf(pv.parent), local) : local;
    return world[i];
  };
  for (const m of newMeshes) {
    meshesSeen++;
    if (!m.name) continue;
    const mn = m.name.toLowerCase();
    const node = nodes.find((n) => {
      const nn = n.name.toLowerCase();
      return nn && (mn === nn || mn.endsWith('.' + nn));
    });
    if (!node || node.pivot >= pivots.length) continue;
    const W = worldOf(node.pivot);
    m.verts = m.verts.map(([x, y, z]) => [
      W[0] * x + W[1] * y + W[2] * z + W[3],
      W[4] * x + W[5] * y + W[6] * z + W[7],
      W[8] * x + W[9] * y + W[10] * z + W[11],
    ]);
    m.pivot = node.pivot;
    pivotsApplied++;
  }
}

function parse(buf) {
  const pivots = [];
  const nodes = [];
  const before = meshes.length;
  function walk(start, end, meshCtx, parentType) {
    let p = start;
    while (p + 8 <= end) {
      const type = buf.readUInt32LE(p);
      const raw = buf.readUInt32LE(p + 4);
      const size = raw & 0x7fffffff;
      const isC = (raw & 0x80000000) !== 0;
      const ds = p + 8, de = ds + size;
      if (de > end) throw new Error(`chunk ${type.toString(16)} at ${p} overruns its parent`);
      if (type === MESH && isC) {
        const m = { verts: [], tris: [], name: '' };
        walk(ds, de, m, type);
        if (m.verts.length) meshes.push(m);
      } else if (meshCtx && type === MESH_HEADER3 && !isC) {
        meshCtx.name = readName(buf, ds + 8);
      } else if (meshCtx && type === VERTS && !isC) {
        for (let q = ds; q + 12 <= de; q += 12) meshCtx.verts.push([buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)]);
      } else if (meshCtx && type === TRIS && !isC) {
        // triangle record: uint32 v0, v1, v2, attributes, normal (3 floats), dist (float) = 32 bytes
        for (let q = ds; q + 32 <= de; q += 32) meshCtx.tris.push([buf.readUInt32LE(q), buf.readUInt32LE(q + 4), buf.readUInt32LE(q + 8)]);
      } else if (parentType === HIERARCHY && type === HIER_PIVOTS && !isC) {
        for (let q = ds; q + PIVOT_SIZE <= de; q += PIVOT_SIZE) {
          pivots.push({
            name: readName(buf, q),
            parent: buf.readUInt32LE(q + 16),
            t: [buf.readFloatLE(q + 20), buf.readFloatLE(q + 24), buf.readFloatLE(q + 28)],
            q: [buf.readFloatLE(q + 44), buf.readFloatLE(q + 48), buf.readFloatLE(q + 52), buf.readFloatLE(q + 56)],
          });
        }
      } else if (parentType === HMODEL && type === HMODEL_NODE && !isC) {
        for (let q = ds; q + NODE_SIZE <= de; q += NODE_SIZE) nodes.push({ name: readName(buf, q), pivot: buf.readUInt16LE(q + 16) });
      } else if (isC) {
        walk(ds, de, meshCtx, type);
      }
      p = de;
    }
  }
  walk(0, buf.length, null, 0);
  applyPivots(pivots, nodes, meshes.slice(before));
}

for (const f of w3ds) parse(readFileSync(f));
console.log(`pivots applied to ${pivotsApplied} of ${meshesSeen} meshes (unmatched meshes stay in mesh space)`);
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
let nv = 0, nt = 0;
for (const m of meshes) for (const v of m.verts) {
  nv++; minX = Math.min(minX, v[0]); maxX = Math.max(maxX, v[0]); minY = Math.min(minY, v[1]); maxY = Math.max(maxY, v[1]);
  minZ = Math.min(minZ, v[2]); maxZ = Math.max(maxZ, v[2]);
}
for (const m of meshes) nt += m.tris.length;
const points = pointsFile ? JSON.parse(readFileSync(pointsFile, 'utf8').replace(/^﻿/, '')) : [];
for (const p of points) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
if (!isFinite(minX)) { console.error('no vertices found'); process.exit(4); }

// Map world (x, y) to pixels, keeping aspect ratio, with a margin. Image y goes down, so flip world y.
const pad = 20;
const spanX = maxX - minX || 1, spanY = maxY - minY || 1;
const scale = (size - 2 * pad) / Math.max(spanX, spanY);
const W = Math.ceil(spanX * scale) + 2 * pad, H = Math.ceil(spanY * scale) + 2 * pad;
const px = x => pad + (x - minX) * scale;
const py = y => pad + (maxY - y) * scale;
const img = new Uint8Array(W * H * 3); // dark background
for (let i = 0; i < img.length; i += 3) { img[i] = 18; img[i + 1] = 20; img[i + 2] = 26; }
const zSpan = maxZ - minZ || 1;
function heightColour(z) {
  const t = (z - minZ) / zSpan; // 0 = low (blue), 1 = high (red)
  return [Math.round(40 + 200 * t), Math.round(90 + 90 * (1 - Math.abs(t - 0.5) * 2)), Math.round(230 - 200 * t)];
}
function setPx(x, y, c) { if (x >= 0 && y >= 0 && x < W && y < H) { const i = (y * W + x) * 3; img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; } }

// Fill triangles with a flat colour per triangle (average height), scanline method.
for (const m of meshes) {
  for (const t of m.tris) {
    const a = m.verts[t[0]], b = m.verts[t[1]], c = m.verts[t[2]];
    if (!a || !b || !c) continue;
    const A = [px(a[0]), py(a[1])], B = [px(b[0]), py(b[1])], C = [px(c[0]), py(c[1])];
    const col = heightColour((a[2] + b[2] + c[2]) / 3);
    const minPy = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), maxPy = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    for (let y = minPy; y <= maxPy; y++) {
      const xs = [];
      for (const [P, Q] of [[A, B], [B, C], [C, A]]) {
        if ((P[1] <= y && Q[1] > y) || (Q[1] <= y && P[1] > y)) xs.push(P[0] + (y - P[1]) * (Q[0] - P[0]) / (Q[1] - P[1]));
      }
      if (xs.length < 2) continue;
      xs.sort((u, v) => u - v);
      for (let x = Math.max(0, Math.floor(xs[0])); x <= Math.min(W - 1, Math.ceil(xs[xs.length - 1])); x++) setPx(x, y, col);
    }
  }
}

// Points: a 5x5 square marker in the colour given.
const NAMED = { yellow: [255, 230, 0], magenta: [255, 0, 200], cyan: [0, 230, 255], white: [255, 255, 255], red: [255, 40, 40], green: [40, 255, 90] };
for (const p of points) {
  const c = NAMED[p.color] || NAMED.white, cx = Math.round(px(p.x)), cy = Math.round(py(p.y));
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setPx(cx + dx, cy + dy, c);
}

// PNG encoder (8-bit RGB, filter 0 per row).
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0;
  Buffer.from(img.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
writeFileSync(out, png);
console.log(`wrote ${out} (${W}x${H})`);
console.log(`meshes=${meshes.length} vertices=${nv} triangles=${nt} points=${points.length}`);
console.log(`bbox x=[${minX.toFixed(1)},${maxX.toFixed(1)}] y=[${minY.toFixed(1)},${maxY.toFixed(1)}] z=[${minZ.toFixed(1)},${maxZ.toFixed(1)}]`);
