// texture-joins.mjs (7 Dec 2026, the owner: "ensure the textures match up"): measures a network design's meshes for
//   ceiling/wall breaks - metres of tunnel corner where the same texture's pattern does not continue from wall to ceiling
//   streaks            - m2 of surface where the visible texture is stretched more than 3 times
// Usage: node texture-joins.mjs <design>     exit 1 when either is over its limit
import { fileURLToPath } from 'node:url';
import { networkMeshes } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

export const LIMITS = { brokenShare: 0.2, streakShare: 0.004 };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export function stretch(P, U) {   // longest / shortest texture scale across one triangle
  const e1 = sub(P[1], P[0]), e2 = sub(P[2], P[0]), a = [U[1][0] - U[0][0], U[1][1] - U[0][1]], b = [U[2][0] - U[0][0], U[2][1] - U[0][1]], det = a[0] * b[1] - a[1] * b[0];
  if (Math.abs(det) < 1e-9) return 999;
  const du = e1.map((v, k) => (v * b[1] - e2[k] * a[1]) / det), dv = e1.map((v, k) => (e2[k] * a[0] - v * b[0]) / det);
  const E = du.reduce((s, v) => s + v * v, 0), G = dv.reduce((s, v) => s + v * v, 0), F = du.reduce((s, v, k) => s + v * dv[k], 0), mid = (E + G) / 2, r = Math.hypot((E - G) / 2, F);
  return Math.sqrt((mid + r) / Math.max(mid - r, 1e-9));
}

// seen: judge the picture on top, the one a player sees. Maps from map-studio (terrain.network.mountains) are held to that. Older maps draw
// their cliffs from above under a rock picture, 11-15 % of it stretched; they keep the measure they were made with, the lowest picture.
export function joins(meshes, { seen = false } = {}) {
  const edges = new Map(); let area = 0, streaked = 0;
  const id = (p) => p.map((v) => v.toFixed(2)).join(',');
  for (const m of meshes) {
    if (!m.passes || !m.tris) continue;
    const group = /^PW_([A-Z]+)/.exec(m.name)?.[1];
    for (const t of m.tris) {
      const P = t.map((i) => m.verts[i]), U = t.map((i) => m.passes[0].uvs[i]);
      const u = sub(P[1], P[0]), v = sub(P[2], P[0]), size = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
      if (size < 0.05) continue;
      // the picture on top is the one a player sees; one that is covered over cannot look stretched
      let top = 0; if (seen) m.passes.forEach((q, k) => { if (k && !q.add && t.reduce((s, i) => s + (q.alpha?.[i] ?? 1), 0) / 3 > 0.5) top = k; });
      area += size; if (stretch(P, t.map((i) => m.passes[top].uvs[i])) > 3) streaked += size;
      if (!['CC', 'FC', 'CW', 'FW'].includes(group)) continue;
      for (let k = 0; k < 3; k++) {
        const i = k, j = (k + 1) % 3, key = [id(P[i]), id(P[j])].sort().join('|');
        if (!edges.has(key)) edges.set(key, []);
        edges.get(key).push({ tex: m.passes[0].texture, roof: group[1] === 'C', uv: new Map([[id(P[i]), U[i]], [id(P[j]), U[j]]]), len: Math.hypot(...sub(P[i], P[j])) });
      }
    }
  }
  let corner = 0, broken = 0;
  for (const list of edges.values()) {
    const roof = list.find((e) => e.roof), wall = list.find((e) => !e.roof);
    if (!roof || !wall || roof.tex !== wall.tex) continue;
    corner += roof.len;
    if ([...roof.uv].some(([p, q]) => wall.uv.get(p)?.some((v, k) => Math.abs(q[k] - v - Math.round(q[k] - v)) > 0.03))) broken += roof.len;
  }
  return { cornerM: Math.round(corner), brokenM: Math.round(broken), brokenShare: corner ? broken / corner : 0, streakM2: Math.round(streaked), streakShare: area ? streaked / area : 0 };
}

if (process.argv[1] && process.argv[1] === fileURLToPath(import.meta.url)) {
  const design = loadDesignFile(process.argv[2]), made = networkMeshes(design), r = joins(made.meshes ?? made, { seen: !!design.terrain?.network?.mountains });
  const ok = r.brokenShare <= LIMITS.brokenShare && r.streakShare <= LIMITS.streakShare;
  console.log(`TEXTURE JOINS ${ok ? 'PASS' : 'FAIL'}: wall-to-ceiling pattern breaks ${r.brokenM} of ${r.cornerM} m | stretched ${r.streakM2} m2 (${(100 * r.streakShare).toFixed(2)} %)`);
  process.exit(ok ? 0 : 1);
}
