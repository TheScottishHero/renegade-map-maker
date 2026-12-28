// Draw a textured picture of a model or a level from its .w3d file, without the game. For the local vision model.
// Static bind pose, without animation or game lighting.
// Run: node render-w3d.mjs <file.w3d> <out.png> [--top] [--cutaway-z=HEIGHT]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { decodeDDS, png } from '../renegade-builder/dds-to-png.mjs';

export function meshes(file, b = fs.readFileSync(file)) {
  const out = [];
  function* ch(s, e) { let p = s; while (p + 8 <= e) { const id = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), n = raw & 0x7fffffff; if (p + 8 + n > e) return; yield { id, s: p + 8, e: p + 8 + n, sub: raw >>> 31 }; p += 8 + n; } }
  const top = [...ch(0, b.length)], children = (c) => c ? [...ch(c.s, c.e)] : [];
  const nameAt = (s, n) => b.toString('latin1', s, s + n).split('\0')[0].toLowerCase();
  const hlod = children(top.find((c) => c.id === 0x700));
  const hierarchyName = hlod.find((c) => c.id === 0x701);
  const hierarchy = top.filter((c) => c.id === 0x100).map(children).find((parts) =>
    parts.some((c) => c.id === 0x101 && (!hierarchyName || nameAt(c.s + 4, 16) === nameAt(hierarchyName.s + 24, 16))));
  const pivots = hierarchy?.find((c) => c.id === 0x102);
  function place(point, index) {
    for (let visited = 0; index >= 0 && pivots && visited < (pivots.e - pivots.s) / 60; visited++) {
      const p = pivots.s + index * 60;
      if (p + 60 > pivots.e) break;
      const [x, y, z, w] = [44, 48, 52, 56].map((offset) => b.readFloatLE(p + offset));
      const [a, d, c] = point;
      const u = [y * c - z * d, z * a - x * c, x * d - y * a];
      const v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
      point = point.map((value, axis) => value + 2 * (w * u[axis] + v[axis]) + b.readFloatLE(p + 20 + axis * 4));
      index = b.readInt32LE(p + 16);
    }
    return point;
  }
  const bindings = new Map();
  // W3D stores the highest detail LOD last. Ignore proxy and aggregate chunks.
  for (const c of children(hlod.findLast((c) => c.id === 0x702))) {
    if (c.id !== 0x704 || c.e - c.s < 36) continue;
    const name = nameAt(c.s + 4, 32);
    if (!bindings.has(name)) bindings.set(name, []);
    bindings.get(name).push(b.readInt32LE(c.s));
  }
  for (const m of top) {
    if (m.id !== 0) continue;
    const parts = children(m), get = (id) => parts.find((c) => c.id === id);
    const v = get(0x02), t = get(0x20);
    // Keep the texture table and passes in the same material set. Prefer the
    // vertex-lit variant, which does not require baking the game lightmaps.
    const material = [0x24, 0x23, 0x25, 0x26].map((id) => children(get(id))).find((set) => set.some((c) => c.id === 0x30)) ?? parts;
    const tex = children(material.find((c) => c.id === 0x30)).flatMap(children).filter((c) => c.id === 0x32).map((c) => nameAt(c.s, c.e - c.s));
    if (!v || !t || !tex.length) continue;
    const stages = material.filter((c) => c.id === 0x38).flatMap(children).filter((c) => c.id === 0x48).map(children);
    const streams = stages.map((chunks) => ({
      ids: chunks.find((c) => c.id === 0x49), uv: chunks.find((c) => c.id === 0x4a), faceUV: chunks.find((c) => c.id === 0x4b),
    })).filter(({ ids }) => ids && ids.e - ids.s >= 4);
    const textureID = (ids, face) => {
      if (!ids) return tex.length === 1 ? 0 : -1;
      const p = ids.e - ids.s === 4 ? ids.s : ids.s + face * 4;
      return p + 4 <= ids.e ? b.readUInt32LE(p) : -1;
    };
    const textureName = (id) => tex[id]?.replace(/^.*[\\/](?!\d+\.(?:tga|dds)$)/, '').replace(/[\\/]/g, '_').replace(/\.(tga|dds)$/, '') || '(invalid texture ID ' + id + ')';
    const header = get(0x1f);
    const part = header ? nameAt(header.s + 8, 16) : '';
    const container = header ? nameAt(header.s + 24, 16) : '';
    const mesh = container ? container + '.' + part : part;
    if (bindings.size && !bindings.has(mesh)) continue;
    const P = (i) => [0, 1, 2].map((k) => b.readFloatLE(v.s + i * 12 + k * 4));
    const T = (uv, i) => (uv && uv.s + i * 8 + 8 <= uv.e ? [b.readFloatLE(uv.s + i * 8), b.readFloatLE(uv.s + i * 8 + 4)] : [0, 0]);
    for (let q = t.s, n = 0; q + 32 <= t.e; q += 32, n++) {
      const i = [0, 4, 8].map((o) => b.readUInt32LE(q + o));
      if (i.some((index) => v.s + index * 12 + 12 > v.e)) continue;
      const layers = streams.map(({ ids, uv, faceUV }) => ({ id: textureID(ids, n), uv, faceUV })).filter(({ id }) => id !== 0xffffffff);
      if (streams.length && !layers.length) continue;
      const { id, uv, faceUV } = layers[0] ?? { id: textureID(undefined, n), uv: stages.flat().find((c) => c.id === 0x4a) };
      const t = faceUV && faceUV.s + n * 12 + 12 <= faceUV.e ? [0, 4, 8].map((o) => b.readUInt32LE(faceUV.s + n * 12 + o)) : i;
      for (const pivot of bindings.get(mesh) ?? [-1]) out.push({
        p: i.map((index) => place(P(index), pivot)), uv: t.map((index) => T(uv, index)), mesh,
        tex: textureName(id), extraTextures: layers.slice(1).map((layer) => textureName(layer.id)),
      });
    }
  }
  return out;
}
// alpha of DXT3 / DXT5 textures, so leaves and fences are not solid squares
function alphaOf(b, w, h) {
  const fcc = b.toString('latin1', 84, 88); if (fcc !== 'DXT3' && fcc !== 'DXT5') return null;
  const a = Buffer.alloc(w * h, 255);
  for (let by = 0, p = 128; by < Math.ceil(h / 4); by++) for (let bx = 0; bx < Math.ceil(w / 4); bx++, p += 16) {
    let pal, bits;
    if (fcc === 'DXT5') { const a0 = b[p], a1 = b[p + 1]; pal = [a0, a1]; for (let i = 1; i < (a0 > a1 ? 7 : 5); i++) pal.push(((a0 > a1 ? 7 - i : 5 - i) * a0 + i * a1) / (a0 > a1 ? 7 : 5)); if (a0 <= a1) pal.push(0, 255); bits = b.readBigUInt64LE(p) >> 16n; }
    for (let i = 0; i < 16; i++) { const x = bx * 4 + (i & 3), y = by * 4 + (i >> 2); if (x < w && y < h) a[y * w + x] = pal ? pal[Number((bits >> BigInt(3 * i)) & 7n)] : ((b[p + (i >> 1)] >> ((i & 1) * 4)) & 15) * 17; }
  }
  return a;
}
function decodeTGA(b) {
  const type = b[2], w = b.readUInt16LE(12), h = b.readUInt16LE(14), bytes = b[16] / 8, flags = b[17];
  const grey = type === 3 || type === 11, rle = type === 10 || type === 11;
  if (b[1] || !(grey ? bytes === 1 : [2, 10].includes(type) && [3, 4].includes(bytes)) || !w || !h || w * h > 16777216) throw Error('unsupported TGA');
  const rgb = Buffer.alloc(w * h * 3), a = bytes === 4 && (flags & 15) ? Buffer.alloc(w * h) : null;
  let p = 18 + b[0], i = 0;
  while (i < w * h) {
    if (p >= b.length) throw Error('truncated TGA');
    const packet = rle ? b[p++] : 0, count = (packet & 127) + 1, repeat = packet & 128;
    if (i + count > w * h || p + bytes * (repeat ? 1 : count) > b.length) throw Error('truncated TGA packet');
    for (let j = 0; j < count; j++, i++) {
      const x = i % w, y = Math.floor(i / w), dest = (flags & 32 ? y : h - 1 - y) * w + (flags & 16 ? w - 1 - x : x);
      rgb.set(grey ? [b[p], b[p], b[p]] : [b[p + 2], b[p + 1], b[p]], dest * 3);
      if (a) a[dest] = b[p + 3];
      if (!repeat) p += bytes;
    }
    if (repeat) p += bytes;
  }
  return { w, h, rgb, a };
}
export function textureLoader(dirs, extraDirs = () => []) {
  const cache = new Map(), errors = new Map(), hashes = new Map();
  const load = (name) => {
    if (cache.has(name)) return cache.get(name);
    let out = null;
    const candidates = [...dirs, ...extraDirs(name)].flatMap((d) => ['.dds', '.tga'].map((ext) => path.join(d, name + ext)));
    let failure = 'missing';
    for (const f of candidates) {
      if (!fs.existsSync(f)) continue;
      try {
        const b = fs.readFileSync(f);
        if (f.endsWith('.tga')) out = decodeTGA(b);
        else {
          if (b.length < 128 || b.toString('ascii', 0, 4) !== 'DDS ') throw Error('invalid DDS header');
          const w = b.readUInt32LE(16), h = b.readUInt32LE(12), fourCC = b.toString('ascii', 84, 88), bits = b.readUInt32LE(88);
          const size = ['DXT1', 'DXT3', 'DXT5'].includes(fourCC)
            ? Math.ceil(w / 4) * Math.ceil(h / 4) * (fourCC === 'DXT1' ? 8 : 16)
            : w * h * (bits / 8);
          if (!w || !h || w * h > 16777216 || b.length < 128 + size) throw Error('invalid DDS dimensions or truncated image');
          const im = decodeDDS(b);
          out = { ...im, a: alphaOf(b, im.w, im.h) };
        }
        hashes.set(name, createHash('sha256').update(b).digest('hex'));
        break;
      } catch (e) { failure = 'decode failed (' + path.basename(f) + '): ' + e.message; }
    }
    if (!out) errors.set(name, failure);
    cache.set(name, out); return out;
  };
  return Object.assign(load, { errors, hashes });
}
export const textureNames = (tri) => [tri.tex, ...(tri.extraTextures ?? [])];
// orthographic view; top = straight down, otherwise from a corner and above
export function render(tris, load, { size = 384, top = false, cutawayZ, angle = Math.PI / 4 } = {}) {
  const yaw = top ? 0 : angle, tilt = top ? Math.PI / 2 : Math.PI / 6;
  const view = ([x, y, z]) => { const X = x * Math.cos(yaw) - y * Math.sin(yaw), Y = x * Math.sin(yaw) + y * Math.cos(yaw); return [X, z * Math.cos(tilt) + Y * Math.sin(tilt), z * Math.sin(tilt) - Y * Math.cos(tilt)]; }; // right, up, towards viewer
  const V = tris.map((t) => t.p.map(view)), rgb = Buffer.alloc(size * size * 3, 128), depth = new Float64Array(size * size).fill(-Infinity);
  let lx = Infinity, hx = -Infinity, ly = Infinity, hy = -Infinity;
  for (const t of V) for (const [x, y] of t) { lx = Math.min(lx, x); hx = Math.max(hx, x); ly = Math.min(ly, y); hy = Math.max(hy, y); }
  const k = (size * 0.94) / Math.max(hx - lx, hy - ly, 1e-6), sx = (x) => size / 2 + (x - (lx + hx) / 2) * k, sy = (y) => size / 2 - (y - (ly + hy) / 2) * k;
  let drawn = 0;
  const materials = new Map();
  for (const tri of tris) for (const tex of textureNames(tri)) {
    if (!load(tex)) {
      if (!materials.has(tex)) materials.set(tex, new Set());
      materials.get(tex).add(tri.mesh || '(unnamed mesh)');
    }
  }
  V.forEach((t, n) => {
    const [A, B, C] = t.map(([x, y, z]) => [sx(x), sy(y), z]), d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    if (Math.abs(d) < 1e-9) return;
    const P = tris[n].p, u = P[1].map((v, i) => v - P[0][i]), w = P[2].map((v, i) => v - P[0][i]), nz = u[0] * w[1] - u[1] * w[0], len = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], nz) || 1;
    const shade = 0.65 + 0.35 * Math.abs(nz / len), im = load(tris[n].tex), uv = tris[n].uv;
    for (let y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))); y <= Math.min(size - 1, Math.ceil(Math.max(A[1], B[1], C[1]))); y++) for (let x = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))); x <= Math.min(size - 1, Math.ceil(Math.max(A[0], B[0], C[0]))); x++) {
      const a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / d, b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d, c = 1 - a - b;
      if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue;
      if (cutawayZ !== undefined && a * P[0][2] + b * P[1][2] + c * P[2][2] > cutawayZ) continue;
      const z = a * A[2] + b * B[2] + c * C[2], at = y * size + x; if (z <= depth[at]) continue;
      let col = [170, 120, 170]; // texture file not found
      if (im) {
        const U = a * uv[0][0] + b * uv[1][0] + c * uv[2][0], W = a * uv[0][1] + b * uv[1][1] + c * uv[2][1];
        const tx = Math.min(im.w - 1, Math.floor((U - Math.floor(U)) * im.w)), ty = Math.min(im.h - 1, Math.floor((1 - (W - Math.floor(W))) * im.h)) % im.h, q = ty * im.w + tx;
        if (im.a && im.a[q] < 100) continue;
        col = [im.rgb[q * 3], im.rgb[q * 3 + 1], im.rgb[q * 3 + 2]];
      }
      depth[at] = z; drawn++; for (let i = 0; i < 3; i++) rgb[at * 3 + i] = Math.min(255, col[i] * shade);
    }
  });
  const materialIssues = [...materials].map(([texture, meshes]) => ({ texture, meshes: [...meshes], reason: load.errors?.get(texture) ?? 'missing' }));
  return { rgb, size, drawn, materialIssues, png: () => png(size, size, rgb) };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [file, out] = process.argv.slice(2), arch = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../game-data/Archive');
  const load = textureLoader([path.dirname(path.resolve(file)), ...fs.readdirSync(arch, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(arch, d.name))]);
  const top = process.argv.includes('--top'), cut = process.argv.find((arg) => arg.startsWith('--cutaway-z='));
  const cutawayZ = cut === undefined ? undefined : Number(cut.split('=')[1]);
  if (cut !== undefined && !Number.isFinite(cutawayZ)) throw Error('cutaway height must be finite');
  const r = render(meshes(file), load, { top: top || cut !== undefined, size: top || cut !== undefined ? 768 : 384, cutawayZ });
  fs.writeFileSync(out, r.png());
  console.log(JSON.stringify({ view: cut === undefined ? 'exterior overview' : 'height cutaway', cutawayZ, pixels: r.drawn, materialIssues: r.materialIssues }));
}
