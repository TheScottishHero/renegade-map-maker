// check-visual-placement.mjs (26 Nov 2026, the owner: objects must not look misplaced, in the ground or on a texture border): visual-level placement test.
// For every prop / model / spawner / pickup: ROCK = stands on the rock texture (rock share > 0.3), BORDER = the texture mix changes a lot under the footprint (rock share spread > 0.5),
// SLOPE = ground spread over 1.0 m inside r 2 m (1.6), PIT = ground drops more than 5 m within 6 m (edge of a tunnel pit or cliff top). Prints counts and the worst few. Exit 7 when any.
// Usage: node check-visual-placement.mjs <design name> [-q]
import { loadDesign } from './check-models.mjs';
import { terrainMeshes, heightAt } from './terrain-field.mjs';
const name = process.argv[2], d = loadDesign(name), t = d.terrain || {}, meshes = terrainMeshes(d).filter((m) => /^PW_T\d/.test(m.name));
const rockTex = (t.layers && t.layers.rock) || 'l10_cliff1.tga', grid = new Map();
const mixOf = (m, v) => { const mix = {}; mix[m.passes[0].texture] = 1; for (let k = 1; k < m.passes.length; k++) { const p = m.passes[k], a = p.alpha ? p.alpha[v] : 1; for (const tx in mix) mix[tx] *= 1 - a; mix[p.texture] = (mix[p.texture] || 0) + a; } return mix; };
for (const m of meshes) for (let v = 0; v < m.verts.length; v++) { const [x, y] = m.verts[v]; grid.set(Math.round(x / 2) + ',' + Math.round(y / 2), (mixOf(m, v)[rockTex] || 0)); }
const rockAt = (x, y) => grid.get(Math.round(x / 2) + ',' + Math.round(y / 2)) ?? 0;
const objs = []; for (const p of d.props || []) objs.push({ k: 'prop ' + (p.group || p.model || ''), at: p.at }); for (const m of d.models || []) if (!/smoke|fire|e_19/i.test(m.model)) objs.push({ k: m.model, at: m.at, r: m.r }); for (const s of d.spawners || []) objs.push({ k: s.preset, at: s.at }); for (const p of d.pickups || []) objs.push({ k: 'pickup', at: Array.isArray(p) ? p : p.at });
const bad = []; for (const o of objs) { if (!o.at) continue; const [x, y] = o.at, r = o.r ?? 2; const pts = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]], rk = pts.map(([a, b]) => rockAt(x + a, y + b)), hs = pts.map(([a, b]) => heightAt(d, x + a, y + b)), z0 = hs[0];
  const flags = []; if (rk[0] > 0.3) flags.push('ROCK'); if (Math.max(...rk) - Math.min(...rk) > 0.5) flags.push('BORDER'); if (Math.max(...hs) - Math.min(...hs) > 1.6) flags.push("SLOPE");
  let drop = 0; for (const [a, b] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) drop = Math.max(drop, z0 - heightAt(d, x + a, y + b)); if (drop > 5) flags.push('PIT'); if (flags.length) bad.push({ ...o, flags }); }
const cnt = {}; for (const b of bad) for (const f of b.flags) cnt[f] = (cnt[f] || 0) + 1;
console.log(`${name}: ${objs.length} objects, ${bad.length} flagged ${JSON.stringify(cnt)}`);
if (process.argv[3] !== '-q') for (const b of bad.slice(0, 8)) console.log(`   ${b.k} at (${b.at.map((v) => v.toFixed(0))}): ${b.flags.join(' ')}`);
process.exit(bad.length ? 7 : 0);
