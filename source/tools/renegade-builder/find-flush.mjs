// find-flush.mjs (25 Nov 2026): are the tunnel pit lids and decks FLUSH with the ground around them? the owner: add geometry or raise/add textures at the edges so it is flush.
// For every vertex of every tunnel LID mesh, compares the lid height with the terrain height at the same x,y taken from terrain-field.mjs (the ground the player stands on next to the lid).
// A step is |lid z - ground z|. Lid vertices at the lid's OUTER edge are the ones that meet the terrain. Prints the largest steps (x, y, step, lid z, ground z) and exits 6 when any step > limit.
// Usage: node find-flush.mjs <design name> [limit 0.25 m]
import { loadDesign } from './check-models.mjs';
import { terrainMeshes, heightAt } from './terrain-field.mjs';
import { tunnelList } from './tunnel-free.mjs';
const name = process.argv[2], LIM = +(process.argv[3] || 0.25), d = loadDesign(name);
const steps = []; let n = 0; const G = tunnelList(d);
// only the OUTER strip of a lid meets uncarved ground: the heightfield is cut within width/2 + 6 m of the path, so vertices closer than that sit over the open pit on purpose
const outer = (x, y) => G.every((g) => g.proj(x, y).dist > g.W / 2 + 6.2);
for (const m of terrainMeshes(d)) {
  if (!/^PW_TUN\d+_LID/.test(m.name)) continue;
  const top = m.verts.reduce((z, v) => Math.max(z, v[2]), -Infinity);
  for (const p of m.verts) {
    if (!outer(p[0], p[1]) || p[2] < top - 0.5) continue; // Skirts drop 1.2 m below the walkable lid.
    const gz = heightAt(d, p[0], p[1]); n++;
    steps.push({ x: p[0], y: p[1], step: Math.abs(p[2] - gz), lid: p[2], ground: gz, mesh: m.name });
  }
}
steps.sort((a, b) => b.step - a.step); const bad = steps.filter((s) => s.step > LIM);
const places = []; for (const s of bad) if (!places.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 10)) places.push(s);
console.log(`${name}: ${n} lid vertices, ${bad.length} with a step over ${LIM} m in ${places.length} places; largest ${steps[0] ? steps[0].step.toFixed(2) : 0} m`);
for (const s of places.slice(0, 8)) console.log(`   at (${s.x.toFixed(0)}, ${s.y.toFixed(0)}) step ${s.step.toFixed(2)} m (lid z ${s.lid.toFixed(2)}, ground z ${s.ground.toFixed(2)}) ${s.mesh}`);
process.exit(bad.length ? 6 : 0);
