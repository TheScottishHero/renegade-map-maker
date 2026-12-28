// find-texture-seams.mjs (25 Nov 2026): are ALL the textures blended? the owner: "ensure we blend all meshed textures", no block edge from one texture to another.
// Builds the terrain meshes of a design (terrain-field.mjs, tunnel lids included) and, per vertex, turns the render passes into the EFFECTIVE texture mix (base 1, each pass blended over
// it by its alpha). A SEAM is a jump in that mix larger than the limit between two vertices that are neighbours (same mesh, up to 6 m apart) or that sit at the same place in two different
// meshes (tile borders, lids against terrain). Reports the count, the worst 10 places (x, y, jump, which textures) and exits 5 when there are seams over the limit.
// Usage: node find-texture-seams.mjs <design name> [limit 0.45] [--boundaries-only]
import { loadDesign } from './check-models.mjs';
import { terrainMeshes, floorD } from './terrain-field.mjs';
const name = process.argv[2], LIM = +(process.argv[3] || 0.45); const d = loadDesign(name);
const boundariesOnly = process.argv.includes('--boundaries-only');
const meshes = terrainMeshes(d); const key = (x, y) => Math.round(x * 2) + ',' + Math.round(y * 2);
const mixOf = (m, v) => { const mix = {}; const base = m.passes[0].texture; mix[base] = 1; for (let k = 1; k < m.passes.length; k++) { const p = m.passes[k], a = p.alpha ? p.alpha[v] : 1; for (const t in mix) mix[t] *= 1 - a; mix[p.texture] = (mix[p.texture] || 0) + a; } return mix; };
const diff = (a, b) => { let s = 0; for (const t of new Set([...Object.keys(a), ...Object.keys(b)])) s += Math.abs((a[t] || 0) - (b[t] || 0)); return s / 2; };   // 0 = identical mix, 1 = completely different
let seams = [], n = 0;
// 1 same place in two meshes (tile borders; lids vs terrain)
const at = new Map();
const TERRAIN = /^(PW_T\d|PW_TUN\d+_LID)/;   // terrain tiles and tunnel pit lids only (tunnel walls and floors are meant to differ)
for (const m of meshes) {
  if (!m.passes?.length || !TERRAIN.test(m.name)) continue;
  const seen = new Set(), textures = new Set(m.passes.map(pass => pass.texture));
  m.verts.forEach((p, v) => {
    const k = key(p[0], p[1]), z = p[2];
    const sample = `${k},${Math.round(z * 100)}`;
    if (seen.has(sample)) return;
    seen.add(sample);
    const mx = mixOf(m, v), prior = at.get(k) ?? [];
    for (const prev of prior) {
      if (prev.mesh === m.name || Math.abs(prev.z - z) >= 3) continue;
      n++;
      const df = diff(prev.mix, mx);
      if (df <= LIM) continue;
      const dropped = [...Object.entries(prev.mix).filter(([tex]) => !textures.has(tex)), ...Object.entries(mx).filter(([tex]) => !prev.textures.has(tex))].reduce((sum, [, weight]) => sum + weight, 0);
      seams.push({ x: p[0], y: p[1], jump: df, a: prev.mesh, b: m.name, why: dropped > LIM ? 'material pass drops at mesh boundary' : 'meshes meet' });
    }
    prior.push({ mix: mx, mesh: m.name, z, textures });
    at.set(k, prior);
  });
}
// 2 neighbours inside a mesh: each triangle edge
if (!boundariesOnly) {
  for (const m of meshes) { if (!m.passes || !TERRAIN.test(m.name) || !m.tris) continue; const mixes = m.verts.map((_, v) => mixOf(m, v)); for (const t of m.tris) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], pa = m.verts[a], pb = m.verts[b]; if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) > 6 || Math.abs(pa[2] - pb[2]) > 1.2) continue; /* a drop over 1.2 m is a cliff face: the texture changing there is the cliff, not a seam */ n++; const df = diff(mixes[a], mixes[b]); if (df > LIM) seams.push({ x: (pa[0] + pb[0]) / 2, y: (pa[1] + pb[1]) / 2, jump: df, a: m.name, b: m.name, why: 'inside a mesh', ma: mixes[a], mb: mixes[b], dz: Math.abs(pa[2] - pb[2]) }); } }
}
// only walkable ground counts (floor distance under 6 m): the rim walls at the map edge are never seen up close
seams = seams.filter((q) => floorD(d, q.x, q.y) < 6);
seams.sort((p, q) => q.jump - p.jump);
const cluster = []; for (const s of seams) if (!cluster.some((c) => Math.hypot(c.x - s.x, c.y - s.y) < 12)) cluster.push(s);
console.log(`${name}: ${n} vertex pairs compared, limit ${LIM}: ${seams.length} seam pairs in ${cluster.length} places`);
console.log(`material pass drops over ${LIM}: ${seams.filter(s => s.why.startsWith('material pass')).length}`);
for (const c of cluster.slice(0, 10)) { const f = (m) => m ? Object.entries(m).filter(([, v]) => v > 0.05).map(([t, v]) => t.replace('.tga', '') + ':' + v.toFixed(2)).join(' ') : ''; console.log(`   at (${c.x.toFixed(0)}, ${c.y.toFixed(0)}) jump ${c.jump.toFixed(2)} ${c.why} ${c.a === c.b ? c.a : c.a + ' / ' + c.b}${c.ma ? '  [' + f(c.ma) + ']  ->  [' + f(c.mb) + ']  dz ' + c.dz.toFixed(2) : ''}`); }
process.exit(cluster.length ? 5 : 0);
