// stock-ground.mjs - ground height from the stock terrain mesh (mp_under.w3d), by triangle lookup.
// Parses meshes the same way renegade-tools/visualize.mjs does (vertex and triangle chunks).
// Usage as a module: import { loadGround } from './stock-ground.mjs'; const g = loadGround(file); g.height(x, y) -> z or null
// Usage as a check: node stock-ground.mjs <terrain.w3d> <x> <y>
import { readFileSync } from 'node:fs';

const MESH = 0x00000000, VERTS = 0x00000002, TRIS = 0x00000020;

export function loadGround(file) {
  const buf = readFileSync(file);
  const tris = []; // each: [ax, ay, az, bx, by, bz, cx, cy, cz]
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
        const m = { verts: [], idx: [] };
        walk(ds, de, m);
        for (let t = 0; t < m.idx.length; t++) {
          const [a, b, c] = m.idx[t];
          const A = m.verts[a], B = m.verts[b], C = m.verts[c];
          if (A && B && C) tris.push([...A, ...B, ...C]);
        }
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
  return {
    triangles: tris.length,
    height(x, y) {
      let best = null;
      for (const t of tris) {
        // quick reject on the triangle's XY bounding box
        const minX = Math.min(t[0], t[3], t[6]), maxX = Math.max(t[0], t[3], t[6]);
        const minY = Math.min(t[1], t[4], t[7]), maxY = Math.max(t[1], t[4], t[7]);
        if (x < minX - 1e-6 || x > maxX + 1e-6 || y < minY - 1e-6 || y > maxY + 1e-6) continue;
        const d = (t[4] - t[7]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[1] - t[7]);
        if (Math.abs(d) < 1e-9) continue;
        const l1 = ((t[4] - t[7]) * (x - t[6]) + (t[6] - t[3]) * (y - t[7])) / d;
        const l2 = ((t[7] - t[1]) * (x - t[6]) + (t[0] - t[6]) * (y - t[7])) / d;
        const l3 = 1 - l1 - l2;
        const eps = -1e-6;
        if (l1 < eps || l2 < eps || l3 < eps) continue;
        const z = l1 * t[2] + l2 * t[5] + l3 * t[8];
        // keep the highest surface under the point (what a player stands on from above)
        if (best === null || z > best) best = z;
      }
      return best;
    },
  };
}

if (process.argv[1] && process.argv[1].endsWith('stock-ground.mjs') && process.argv[2] && process.argv[3]) {
  const g = loadGround(process.argv[2]);
  console.log(`triangles ${g.triangles}`);
  console.log(`height at (${process.argv[3]}, ${process.argv[4]}): ${g.height(+process.argv[3], +process.argv[4])}`);
}
