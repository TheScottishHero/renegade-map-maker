// tex-map.mjs (26 Nov 2026): textures review tool. ASCII map of the effective texture mix of a design around a point: each character = 1 m cell, digit 0-9 = share (x10) of the chosen texture (default: the rock texture), '.' = no vertex.
// Also prints the tile borders (+) every <tile> m, so a hard edge that sits on a tile border or a mesh border is visible. Usage: node tex-map.mjs <design> <cx> <cy> [half=25] [textureSubstring=mnt|cliff|rock]
import { loadDesign } from './check-models.mjs';
import { terrainMeshes } from './terrain-field.mjs';
const [name, cx, cy, half = 25, tsub] = process.argv.slice(2); const d = loadDesign(name); const H = +half, X0 = +cx, Y0 = +cy;
const meshes = terrainMeshes(d); const t = d.terrain || {}; const tile = (t.tile || 8) * (t.cell || 1);
const mixOf = (m, v) => { const mix = {}; mix[m.passes[0].texture] = 1; for (let k = 1; k < m.passes.length; k++) { const p = m.passes[k], a = p.alpha ? p.alpha[v] : 1; for (const tx in mix) mix[tx] *= 1 - a; mix[p.texture] = (mix[p.texture] || 0) + a; } return mix; };
const grid = new Map(); const texNames = new Set();
for (const m of meshes) for (let v = 0; v < m.verts.length; v++) { const [x, y] = m.verts[v]; if (Math.abs(x - X0) > H || Math.abs(y - Y0) > H) continue; const mix = mixOf(m, v); for (const k in mix) texNames.add(k); grid.set(Math.round(x) + ',' + Math.round(y), { mix, mesh: m.name }); }
const want = [...texNames].find((n) => new RegExp(tsub || 'mnt|cliff|rock', 'i').test(n)) || [...texNames][0];
console.log(`textures here: ${[...texNames].join(', ')}; showing share of ${want} (digit = share x10, 9 = fully), tile ${tile} m, rows = y from ${Y0 + H} down to ${Y0 - H}, columns = x from ${X0 - H} to ${X0 + H}`);
for (let y = Y0 + H; y >= Y0 - H; y--) { let row = String(y).padStart(5) + ' '; for (let x = X0 - H; x <= X0 + H; x++) { const g = grid.get(x + ',' + y); row += g ? String(Math.min(9, Math.floor((g.mix[want] || 0) * 10))) : '.'; } console.log(row); }
