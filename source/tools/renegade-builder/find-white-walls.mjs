import { terrainMeshes } from './terrain-field.mjs';
import { loadDesign } from './check-models.mjs';
const d = loadDesign('snow-owner'); let steep = 0, white = 0, area = 0;
for (const m of terrainMeshes(d).filter((q) => /^PW_T\d/.test(q.name))) {
  const mix = (v) => { const o = {}; o[m.passes[0].texture] = 1; for (let k = 1; k < m.passes.length; k++) { const p = m.passes[k], a = p.alpha ? p.alpha[v] : 1; for (const t in o) o[t] *= 1 - a; o[p.texture] = (o[p.texture] || 0) + a; } return o; };
  const T = m.tris || m.faces; if (!T) { console.log(Object.keys(m)); process.exit(); }
  for (const tr of T) { const [a, b, c] = tr.map((i) => m.verts[i]); const u = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], w = [c[0]-a[0], c[1]-a[1], c[2]-a[2]]; const n = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]], L = Math.hypot(...n); if (!L) continue;
    if (Math.abs(n[2]) / L > Math.cos(35 * Math.PI / 180)) continue; steep++; const ar = L / 2;
    const snow = tr.reduce((s, i) => s + (mix(i)['l02_snow.tga'] || 0), 0) / 3; if (snow > 0.8) { white++; area += ar; } } }
console.log(`steep tris ${steep}, plain-snow steep ${white} (${area.toFixed(0)} m2)`);
