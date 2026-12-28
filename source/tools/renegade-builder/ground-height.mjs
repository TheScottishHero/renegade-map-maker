// ground-height.mjs - ground heights from any Renegade terrain W3D (stock or ours).
// Lists every surface stacked at a point. Use "top" (highest) for open ground a player stands on,
// "bottom" (lowest) for floors under overhangs.
//
// CLI:
//   node ground-height.mjs <terrain.w3d> <x> <y> [more x y pairs ...]
//   node ground-height.mjs <terrain.w3d> --json <points.json>   (points.json: [{"x":..,"y":..}, ...])
//
// Module:
//   import { loadGround } from './ground-height.mjs';
//   const g = loadGround(file);  g.surfaces(x, y) -> sorted array of heights;  g.height(x, y, 'top'|'bottom') -> z or null
import { readFileSync } from 'node:fs';

const MESH = 0x00000000, VERTS = 0x00000002, TRIS = 0x00000020;

// opts.groups: optional list of mesh group names (the letters at the start of the mesh name, upper case, e.g. ['TERRAIN']).
// When given, only meshes in those groups count as ground, so buildings and props are left out.
export function loadGround(file, opts = {}) {
  const buf = Buffer.isBuffer(file) ? file : readFileSync(file);
  const want = opts.groups ? new Set(opts.groups.map((g) => g.toUpperCase())) : null;
  const tris = []; // [ax, ay, az, bx, by, bz, cx, cy, cz]
  function walk(start, end, mesh) {
    let p = start;
    while (p + 8 <= end) {
      const type = buf.readUInt32LE(p);
      const raw = buf.readUInt32LE(p + 4);
      const size = raw & 0x7fffffff;
      const isC = (raw & 0x80000000) !== 0;
      const ds = p + 8, de = ds + size;
      if (de > end) break;
      if (type === MESH && isC) {
        const m = { verts: [], idx: [], name: '' };
        walk(ds, de, m);
        const group = (m.name.match(/^[A-Za-z]+/) || ['?'])[0].toUpperCase();
        if ((want && !want.has(group)) || (opts.meshFilter && !opts.meshFilter(m.name))) { p = de; continue; }
        for (const [a, b, c] of m.idx) {
          const A = m.verts[a], B = m.verts[b], C = m.verts[c];
          if (A && B && C) {
            tris.push([...A, ...B, ...C]);
            opts.onTriangle?.(m.name, [A, B, C]);
          }
        }
      } else if (mesh && type === 0x1f && !isC) {
        mesh.name = buf.toString('latin1', ds + 8, ds + 24).replace(/\0.*$/, '');
      } else if (mesh && type === VERTS && !isC) {
        for (let q = ds; q + 12 <= de; q += 12) mesh.verts.push([buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)]);
      } else if (mesh && type === TRIS && !isC) {
        for (let q = ds; q + 32 <= de; q += 32) mesh.idx.push([buf.readUInt32LE(q), buf.readUInt32LE(q + 4), buf.readUInt32LE(q + 8)]);
      } else if (isC) {
        walk(ds, de, mesh);
      }
      p = de;
    }
  }
  walk(0, buf.length, null);

  // Batch route planning samples a dense grid repeatedly. Preserve triangle order and
  // the exact point test while indexing candidates by their XY bounding boxes.
  function indexTriangles() {
    const buckets = new Map();
    for (const t of tris) {
      const left = Math.floor(Math.min(t[0], t[3], t[6]) / 32);
      const right = Math.floor(Math.max(t[0], t[3], t[6]) / 32);
      const bottom = Math.floor(Math.min(t[1], t[4], t[7]) / 32);
      const top = Math.floor(Math.max(t[1], t[4], t[7]) / 32);
      const area = (right - left + 1) * (top - bottom + 1);
      if (![left, right, bottom, top].every(Number.isSafeInteger) || area > 4096) return null;
      for (let x = left; x <= right; x++) {
        for (let y = bottom; y <= top; y++) {
          const key = `${x},${y}`;
          if (!buckets.has(key)) buckets.set(key, []);
          buckets.get(key).push(t);
        }
      }
    }
    return buckets;
  }
  const buckets = process.env.MAPBUILDER_BATCH === '1' ? indexTriangles() : null;

  function surfaces(x, y) {
    const out = [];
    const candidates = buckets && Number.isFinite(x) && Number.isFinite(y)
      ? buckets.get(`${Math.floor(x / 32)},${Math.floor(y / 32)}`) ?? []
      : tris;
    for (const t of candidates) {
      if (x < Math.min(t[0], t[3], t[6]) || x > Math.max(t[0], t[3], t[6])) continue;
      if (y < Math.min(t[1], t[4], t[7]) || y > Math.max(t[1], t[4], t[7])) continue;
      const d = (t[4] - t[7]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[1] - t[7]);
      if (Math.abs(d) < 1e-9) continue;
      const l1 = ((t[4] - t[7]) * (x - t[6]) + (t[6] - t[3]) * (y - t[7])) / d;
      const l2 = ((t[7] - t[1]) * (x - t[6]) + (t[0] - t[6]) * (y - t[7])) / d;
      const l3 = 1 - l1 - l2;
      const eps = -1e-6;
      if (l1 < eps || l2 < eps || l3 < eps) continue;
      out.push(l1 * t[2] + l2 * t[5] + l3 * t[8]);
    }
    // merge surfaces that are the same height (a point on a shared edge hits two triangles)
    const sorted = out.sort((a, b) => a - b);
    return sorted.filter((z, i) => i === 0 || Math.abs(z - sorted[i - 1]) > 0.01);
  }

  return {
    triangles: tris.length,
    surfaces,
    // pick: 'top' | 'bottom' | 'nearest' (surface closest to refZ, keeps a spawner on the floor it started on)
    height(x, y, pick = 'top', refZ = null) {
      const s = surfaces(x, y);
      if (!s.length) return null;
      if (pick === 'bottom') return s[0];
      if (pick === 'nearest' && refZ !== null) return s.reduce((a, z) => (Math.abs(z - refZ) < Math.abs(a - refZ) ? z : a));
      return s[s.length - 1];
    },
  };
}

// CLI
import { fileURLToPath } from 'node:url';
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [file, ...rest] = process.argv.slice(2);
  if (!file) { console.error('usage: node ground-height.mjs <terrain.w3d> <x> <y> [x y ...] | --json <points.json>'); process.exit(1); }
  const g = loadGround(file);
  let points;
  if (rest[0] === '--json') points = JSON.parse(readFileSync(rest[1], 'utf8'));
  else { points = []; for (let i = 0; i + 1 < rest.length; i += 2) points.push({ x: +rest[i], y: +rest[i + 1] }); }
  const result = points.map((p) => ({ x: p.x, y: p.y, surfaces: g.surfaces(p.x, p.y).map((z) => +z.toFixed(2)) }));
  console.log(JSON.stringify({ terrain: file, triangles: g.triangles, points: result }, null, 1));
}
