import { KIT_ROOT } from '../renegade-builder/kit-root.mjs';
// heightmap-terrain.mjs - make a Renegade terrain W3D from a grayscale heightmap PNG (no 3ds Max needed).
// Output is the "Renegade Terrain" layout (see w3d-write.mjs): one root pivot, world-space meshes, AABTree per mesh.
// The grid is split into tiles (default 32x32 cells) so each mesh stays small, like the stock terrain.
//
// Usage:
//   node heightmap-terrain.mjs <heightmap.png> <out.w3d> [--cell 4] [--zmin 0] [--zmax 40] [--tile 32]
//                              [--texture terrain.tga] [--name TERRAIN] [--template <stock.w3d>]
//   node heightmap-terrain.mjs --make-test <out.png> [--size 129]     writes a sample heightmap PNG
// Heights: pixel value 0 = zmin, 255 = zmax. Pixel (0,0) is at x = -W*cell/2, y = -H*cell/2.
// Units: Renegade uses metres-like units; the stock maps are about 400 units across.
// Limit: the engine has not been tested with output from this tool in game. Check with visualize.mjs first.

import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';
import { writeTerrainW3D, loadTemplates } from './w3d-write.mjs';

const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

// ---- PNG read (8-bit gray, gray+alpha, RGB, RGBA; non-interlaced) -> gray array 0..255 ----
export function readPngGray(file) {
  const buf = readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG: ' + file);
  let p = 8, W = 0, H = 0, depth = 8, ctype = 0, interlace = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { W = data.readUInt32BE(0); H = data.readUInt32BE(4); depth = data[8]; ctype = data[9]; interlace = data[12]; }
    if (type === 'IDAT') idat.push(data);
    if (type === 'IEND') break;
    p += 12 + len;
  }
  if (depth !== 8 || interlace !== 0) throw new Error(`unsupported PNG: depth ${depth}, interlace ${interlace}`);
  const chans = { 0: 1, 2: 3, 4: 2, 6: 4 }[ctype];
  if (!chans) throw new Error('unsupported PNG colour type ' + ctype);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = W * chans;
  const out = new Uint8Array(W * H);
  let prev = new Uint8Array(stride), cur = new Uint8Array(stride);
  for (let y = 0; y < H; y++) {
    const f = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const r = raw[src + x];
      const a = x >= chans ? cur[x - chans] : 0, b = prev[x], c = x >= chans ? prev[x - chans] : 0;
      let v;
      switch (f) {
        case 0: v = r; break;
        case 1: v = r + a; break;
        case 2: v = r + b; break;
        case 3: v = r + ((a + b) >> 1); break;
        case 4: { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v = r + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); break; }
        default: throw new Error('bad PNG filter ' + f);
      }
      cur[x] = v & 0xff;
    }
    for (let x = 0; x < W; x++) out[y * W + x] = chans >= 3 ? Math.round((cur[x * chans] * 0.3 + cur[x * chans + 1] * 0.59 + cur[x * chans + 2] * 0.11)) : cur[x * chans];
    [prev, cur] = [cur, prev];
  }
  return { W, H, gray: out };
}

// ---- PNG write (8-bit gray) for the test generator ----
export function writePngGray(file, W, H, gray) {
  const raw = Buffer.alloc((W + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W + 1)] = 0; for (let x = 0; x < W; x++) raw[y * (W + 1) + 1 + x] = gray[y * W + x]; }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 0; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  writeFileSync(file, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

// ---- sample heightmap: a few hills and a valley, so the test has visible relief ----
function makeTest(out, size) {
  const g = new Uint8Array(size * size);
  const hills = [[0.25, 0.3, 0.18, 1.0], [0.7, 0.65, 0.22, 0.9], [0.55, 0.2, 0.12, 0.6]];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / (size - 1), v = y / (size - 1);
    let h = 0.15 + 0.1 * Math.sin(u * 6.0) * Math.cos(v * 4.0);
    for (const [cx, cy, r, a] of hills) h += a * Math.exp(-(((u - cx) ** 2 + (v - cy) ** 2) / (2 * r * r)));
    g[y * size + x] = Math.max(0, Math.min(255, Math.round(h / 1.6 * 255)));
  }
  writePngGray(out, size, size, g);
  console.log(`wrote test heightmap ${out} (${size}x${size})`);
}

// ---- terrain build ----
function buildTerrain(png, out, o) {
  const { W, H, gray } = readPngGray(png);
  const tpl = loadTemplates(o.template);
  const cell = o.cell, tile = o.tile;
  const x0 = -(W - 1) * cell / 2, y0 = -(H - 1) * cell / 2;
  const hgt = (x, y) => o.zmin + (gray[y * W + x] / 255) * (o.zmax - o.zmin);
  const meshes = [];
  for (let ty = 0; ty < H - 1; ty += tile) for (let tx = 0; tx < W - 1; tx += tile) {
    const cw = Math.min(tile, W - 1 - tx), ch = Math.min(tile, H - 1 - ty);
    const verts = [], uvs = [], tris = [], index = new Map();
    const vid = (x, y) => {
      const key = y * W + x;
      if (!index.has(key)) {
        index.set(key, verts.length);
        verts.push([x0 + x * cell, y0 + y * cell, hgt(x, y)]);
        uvs.push([x / (W - 1), y / (H - 1)]);
      }
      return index.get(key);
    };
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const x = tx + i, y = ty + j;
      const a = vid(x, y), b = vid(x + 1, y), c = vid(x + 1, y + 1), d = vid(x, y + 1);
      tris.push([a, b, c], [a, c, d]);
    }
    meshes.push({ name: `${o.name}_${meshes.length}`, container: o.name, verts, tris, uvs, texture: o.texture });
  }
  const r = writeTerrainW3D(out, o.name, meshes, tpl);
  const zs = gray.reduce((m, v) => [Math.min(m[0], v), Math.max(m[1], v)], [255, 0]);
  console.log(`wrote ${out}: ${W}x${H} pixels, ${r.meshes} tile meshes, ${r.verts} verts, ${r.tris} tris`);
  console.log(`extent x ${(W - 1) * cell} y ${(H - 1) * cell}, height ${o.zmin}..${o.zmax} (pixel range ${zs[0]}..${zs[1]})`);
}

// ---- CLI ----
const args = process.argv.slice(2);
if (args[0] === '--make-test') {
  const si = args.indexOf('--size');
  makeTest(args[1], si >= 0 ? Number(args[si + 1]) : 129);
} else if (args.length >= 2) {
  const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  buildTerrain(args[0], args[1], {
    cell: Number(opt('--cell', 4)), zmin: Number(opt('--zmin', 0)), zmax: Number(opt('--zmax', 40)),
    tile: Number(opt('--tile', 32)), texture: opt('--texture', 'terrain.tga'), name: opt('--name', 'TERRAIN'),
    template: opt('--template', (KIT_ROOT + '/tools/game-data/Archive/always/mp_under.w3d')),
  });
} else {
  console.error('usage: node heightmap-terrain.mjs <heightmap.png> <out.w3d> [options]  |  --make-test <out.png> [--size 129]');
  process.exit(1);
}
