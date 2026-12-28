// trim-lines.mjs (7 Dec 2026, the owner: "the bunkers blend too much, I need some lines around them"). Dark strips along every corner and
// opening of a building, made from its own faces. Drawn only: no collision, so nothing to bump into.
import { fileURLToPath } from 'node:url';
import { meshChunk, loadTemplates } from '../renegade-tools/w3d-write.mjs';

export const LINE_TEXTURE = 'pws_line.tga';
const TEMPLATE = fileURLToPath(new URL('../game-data/Archive/always/mp_under.w3d', import.meta.url));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const scale = (a, k) => a.map((x) => x * k), add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], unit = (a) => scale(a, 1 / (Math.hypot(...a) || 1));
const each = (b, s, e, fn) => { for (let p = s; p + 8 <= e;) { const t = b.readUInt32LE(p), n = b.readUInt32LE(p + 4) & 0x7fffffff; fn(t, p + 8, p + 8 + n); p += 8 + n; } };

function faces(data, skip) {
  const out = [];
  each(data, 0, data.length, (type, s, e) => {
    let name = '', attr = 0; const V = [], T = [];
    each(data, s, e, (t, p, q) => {
      if (t === 0x1f) { attr = data.readUInt32LE(p + 4); name = data.toString('latin1', p + 8, p + 24).split('\0')[0]; }
      if (t === 2) for (let o = p; o + 12 <= q; o += 12) V.push([0, 4, 8].map((k) => data.readFloatLE(o + k)));
      if (t === 0x20) for (let o = p; o + 32 <= q; o += 32) T.push([0, 4, 8].map((k) => data.readUInt32LE(o + k)));
    });
    if (attr & 0x1000 || skip.test(name)) return;
    for (const ids of T) {
      const v = ids.map((i) => V[i]), n = cross(sub(v[1], v[0]), sub(v[2], v[0]));
      if (Math.hypot(...n) > 1e-4) out.push({ v, n: unit(n) });
    }
  });
  return out;
}

// is the point on this triangle (same plane, inside or on its border)?
function holds(t, p) {
  if (Math.abs(dot(sub(p, t.v[0]), t.n)) > 0.02) return false;
  return [0, 1, 2].every((i) => dot(cross(sub(t.v[(i + 1) % 3], t.v[i]), sub(p, t.v[i])), t.n) >= -0.02);
}

// the corners and open rims worth drawing, as [from, to]
export function outline(data, { skip = /LADD?E?R|LOGO|^TRIM/i, shortest = 0.5, foot = 0.3 } = {}) {
  const tris = faces(data, skip), edges = new Map(), key = (p) => p.map((x) => Math.round(x * 50)).join(',');
  const bottom = Math.min(...tris.flatMap((t) => t.v.map((v) => v[2])));
  for (const t of tris) for (let i = 0; i < 3; i++) {
    const a = t.v[i], b = t.v[(i + 1) % 3], k = [key(a), key(b)].sort().join('|');
    if (!edges.has(k)) edges.set(k, { a, b, on: [] });
    edges.get(k).on.push(t);
  }
  return [...edges.values()].filter(({ a, b, on }) => {
    if (Math.hypot(...sub(a, b)) < shortest || Math.max(a[2], b[2]) < bottom + foot) return false;
    if (on.some((t) => Math.abs(dot(t.n, on[0].n)) < 0.82)) return true;   // a corner
    if (on.length > 1) return false;                                        // a seam in a flat wall
    const mid = scale(add(a, b), 0.5);
    return !tris.some((t) => t !== on[0] && Math.abs(dot(t.n, on[0].n)) > 0.99 && holds(t, mid));
  }).map(({ a, b }) => [a, b]);
}

// one drawn-only mesh holding a square strip along every outline edge
export function trimChunk(data, stem, half = 0.07) {
  const verts = [], tris = [], uvs = [];
  for (const [a, b] of outline(data)) {
    const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(d, u);
    const ends = [sub(a, scale(d, half)), add(b, scale(d, half))];
    const ring = [add(u, v), sub(v, u), scale(add(u, v), -1), sub(u, v)].map((c) => scale(c, half));
    for (let i = 0; i < 4; i++) {
      const n = verts.length, c = ring[i], e = ring[(i + 1) % 4];
      const quad = [add(ends[0], c), add(ends[0], e), add(ends[1], e), add(ends[1], c)];
      const outward = dot(cross(sub(quad[1], quad[0]), sub(quad[2], quad[0])), add(c, e)) > 0;
      verts.push(...(outward ? quad : quad.reverse())); uvs.push([0, 0], [1, 0], [1, 1], [0, 1]);
      tris.push([n, n + 1, n + 2], [n, n + 2, n + 3]);
    }
  }
  const tpl = { ...loadTemplates(TEMPLATE), flatMaterials: true, meshAttributes: 0 };
  return meshChunk({ name: 'TRIMLINES', container: stem.toUpperCase(), verts, tris, uvs, texture: LINE_TEXTURE }, tpl);
}

// a solid very dark grey picture (DXT1, 8x8 with its smaller copies)
export function lineTexture() {
  const head = Buffer.alloc(128);
  head.write('DDS ', 0, 'latin1');
  [[4, 124], [8, 0xa1007], [12, 8], [16, 8], [20, 32], [28, 4], [76, 32], [80, 4], [108, 0x401008]].forEach(([o, v]) => head.writeUInt32LE(v, o));
  head.write('DXT1', 84, 'latin1');
  const block = Buffer.alloc(8);
  block.writeUInt16LE(0x18e3, 0); block.writeUInt16LE(0x18e3, 2);
  return Buffer.concat([head, ...Array.from({ length: 4 + 1 + 1 + 1 }, () => block)]);
}
