// check-lid-blend.mjs (2 Dec s40, the owner photo: flat ground half dirt / half white snow with a dead straight edge = a tunnel lid outline).
// find-texture-seams only compares vertices at the SAME position; a lid's outer edge is clipped to the ground triangles, so most of its edge vertices sit
// in the middle of a ground triangle edge and were never compared. This walks every lid outer-edge vertex, mixes the lid's passes there, mixes the ground
// triangle under it (barycentric), and reports the brightness jump (texture brightness table as in blend-score.mjs).
// Usage: node check-lid-blend.mjs <design> [limit, default 25]   Exit 1 when any jump is over the limit.
import { readFileSync } from 'node:fs';
import { loadDesign } from './check-models.mjs';
import { databasePath, textureName } from './blend-pairs.mjs';
import { terrainMeshes } from './terrain-field.mjs';
import { packageGroundMaterials } from './package-ground-materials.mjs';
const name = process.argv[2], LIM = Number(process.argv[3] ?? 25);
const d = loadDesign(name);
const BR = { l02_snow: 212, cht_cornsnow2: 211, l02_ice: 144, l02_mnt02: 123, 'l01-harddirt': 119, l05_gravel: 122, l03_wetdrt: 76, l03_tibgrnd: 55, l02_drtconc: 168 };
const measured = JSON.parse(readFileSync(databasePath, 'utf8')).textures;
const br = (tex) => measured[textureName(tex)]?.brightness ?? BR[tex.replace(/\.tga$/i, '').toLowerCase()] ?? 150;
const mixAt = (m, v) => { const mix = {}; mix[m.passes[0].texture] = 1; for (let k = 1; k < m.passes.length; k++) { const p = m.passes[k], a = p.alpha ? p.alpha[v] : 1; for (const t in mix) mix[t] *= 1 - a; mix[p.texture] = (mix[p.texture] || 0) + a; } return mix; };
const lum = (mix) => Object.entries(mix).reduce((s, [t, w]) => s + w * br(t), 0);
const ms = process.argv[4] ? packageGroundMaterials(process.argv[4]) : terrainMeshes(d);
const T = ms.filter((m) => /^PW_T\d/.test(m.name)), lids = ms.filter((m) => /LID/.test(m.name));
const cr = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const cell = new Map(); for (const m of T) m.tris.forEach((t) => { const P = t.map((i) => m.verts[i]), k = Math.floor(Math.min(...P.map((p) => p[0])) / 4) + ',' + Math.floor(Math.min(...P.map((p) => p[1])) / 4); if (!cell.has(k)) cell.set(k, []); cell.get(k).push({ m, t }); });
const groundLum = (x, y, z) => { let best = null; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const { m, t } of cell.get((Math.floor(x / 4) + i) + ',' + (Math.floor(y / 4) + j)) || []) { const [a, b, c] = t.map((q) => m.verts[q]), A = cr(a, b, c); if (Math.abs(A) < 1e-9) continue; const u = cr(b, c, [x, y]) / A, v = cr(c, a, [x, y]) / A, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue; const gz = u * a[2] + v * b[2] + w * c[2]; if (Math.abs(gz - z) > 0.5) continue; const L = u * lum(mixAt(m, t[0])) + v * lum(mixAt(m, t[1])) + w * lum(mixAt(m, t[2])); if (!best || Math.abs(gz - z) < best.dz) best = { L, dz: Math.abs(gz - z), mesh: m.name }; } return best; };
const bad = []; let n = 0, worstJump = 0;
for (const m of lids) { const K = (p) => p[0].toFixed(2) + ',' + p[1].toFixed(2), ec = new Map(); for (const t of m.tris) { if (Math.abs(cr(m.verts[t[0]], m.verts[t[1]], m.verts[t[2]])) < 1e-6) continue; for (let k = 0; k < 3; k++) { const ka = K(m.verts[t[k]]), kb = K(m.verts[t[(k + 1) % 3]]); if (ka === kb) continue; const e = ka < kb ? ka + '|' + kb : kb + '|' + ka; ec.set(e, (ec.get(e) || 0) + 1); } }
  const edge = new Set(); for (const [e, c] of ec) if (c === 1) for (const s of e.split('|')) edge.add(s);
  const seen = new Set(); m.verts.forEach((p, vi) => { const k = K(p); if (!edge.has(k) || seen.has(k)) return; seen.add(k); const g = groundLum(p[0], p[1], p[2]); if (!g) return; n++; const jump = Math.abs(lum(mixAt(m, vi)) - g.L); worstJump = Math.max(worstJump, jump); if (jump > LIM) bad.push({ lid: m.name, at: [p[0], p[1]], jump, lid_passes: m.passes.map((q) => q.texture.replace('.tga', '') + (q.layer ? ':' + q.layer : '')).join('+'), lidMix: mixAt(m, vi) }); }); }
const places=[];for(const b of bad)if(!places.some((q)=>Math.hypot(q.at[0]-b.at[0],q.at[1]-b.at[1])<4))places.push(b);
console.log(`${name}: ${n} lid edge points checked, ${places.length} edge locations with a brightness jump over ${LIM} (${bad.length} sampled vertices), worst jump ${worstJump.toFixed(3)}`);
const by = {}; for (const b of bad) { by[b.lid] ??= []; by[b.lid].push(b); }
for (const [k, v] of Object.entries(by)) { v.sort((a, b) => b.jump - a.jump); console.log(`  ${k}: ${v.length}, worst ${v[0].jump.toFixed(0)} at (${v[0].at.map((q) => q.toFixed(1))}) lid passes ${v[0].lid_passes} mix ${JSON.stringify(Object.fromEntries(Object.entries(v[0].lidMix).map(([a, w]) => [a.replace('.tga', ''), +w.toFixed(2)])))}`); }
process.exit(bad.length ? 1 : 0);
