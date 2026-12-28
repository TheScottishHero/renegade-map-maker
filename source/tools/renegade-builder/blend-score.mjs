import { KIT_ROOT } from './kit-root.mjs';
// blend-score.mjs (2 Dec 2026, the owner: "better texture blending, have the chat bridge check how it rates it ... I need this locked down").
// Measures how the ground textures blend on the WALKABLE ground of a design, so the local AI and the chat bridge can rate it from numbers (the bridge is text only).
// Per vertex the render passes are turned into the effective texture mix (as find-texture-seams.mjs). Then:
//   coverage    share of walkable ground per texture
//   sharpness   change of the mix per metre along triangle edges (0 = no change, 1 = full swap in 1 m): p50, p95, share of edges over 0.10/m ("hard")
//   monotony    share of walkable vertices where one texture is over 0.92 of the mix (one flat texture, no variation)
//   seams       places with a jump over 0.45 between neighbours (stricter than the build gate of 0.6)
//   score       0-100: 100 - 120*hard share - 40*max(0, monotony - 0.5) - min(30, seam places) - 10*max(0, p95 - 0.12)/0.1, floored at 0. Higher is better.
// Also lists the textures the metadata allows for the theme as ground (candidates for the bridge to pick from).
// Usage: node blend-score.mjs <design> [--json out.json]    Exit 0 when measured; exit 2 and NOT MEASURED when no walkable ground was measured (2026-12-07).
import { writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { decodeDDS } from './dds-to-png.mjs';
import { loadDesign } from './check-models.mjs';
import { terrainMeshes, floorD } from './terrain-field.mjs';
const name = process.argv[2], jo = process.argv.indexOf('--json'), outJ = jo > 0 ? process.argv[jo + 1] : null;
const d = loadDesign(name), L = d.terrain.layers || {};
// 2026-12-07: the freeform generator names its meshes PW_FG, PW_CR, PW_CC, PW_CF, PW_FF, PW_FC, PW_CM, PW_CW, PW_CS, PW_FW (and PW_TIBFIELD). The old filter
// kept only PW_T / PW_TUN lids, so it measured nothing and every preset scored 100. All terrain meshes with passes are measured now.
const meshes = terrainMeshes(d).filter((m) => m.passes && m.passes[0] && /^(PW_T\d|PW_TUN\d+_LID|PW_(FG|FF|FC|FW|CR|CC|CF|CM|CW|CS|TIBFIELD))/.test(m.name));
const mixOf = (m, v) => { const mix = {}; mix[m.passes[0].texture] = 1; for (let k = 1; k < m.passes.length; k++) { const p = m.passes[k], a = p.alpha ? p.alpha[v] : 1; for (const t in mix) mix[t] *= 1 - a; mix[p.texture] = (mix[p.texture] || 0) + a; } return mix; };
const diff = (a, b) => { let s = 0; for (const t of new Set([...Object.keys(a), ...Object.keys(b)])) s += Math.abs((a[t] || 0) - (b[t] || 0)); return s / 2; };
// 2 Dec s36 (the owner photos: white snow next to grey rock/ice shows triangle shapes although the mix numbers were soft): what the eye sees is the BRIGHTNESS jump.
// Each texture's mean brightness (0-255) is read from its .dds (Archive/always, then the stock mixes); per vertex brightness = sum(mix * texture brightness);
// every edge near walkable ground (floor distance under 12 m, slopes and cliff faces INCLUDED) is measured. A visible line = a jump over 30 per edge.
const MIXD = (KIT_ROOT + '/tools/game-data/mixes/'), ALW = (KIT_ROOT + '/tools/game-data/Archive/always/'), lumC = {};
const lumOf = (t) => { if (t in lumC) return lumC[t]; const n = t.toLowerCase().replace(/.(tga|dds)$/, '') + '.dds'; let f = ALW + n; if (!existsSync(f)) { f = null; for (const dd of readdirSync(MIXD)) if (existsSync(MIXD + dd + '/' + n)) { f = MIXD + dd + '/' + n; break; } }
  let v = 128; try { if (f) { const im = decodeDDS(readFileSync(f)); let sum = 0, k = 0; for (let i = 0; i < im.rgb.length; i += 3 * 7) { sum += 0.3 * im.rgb[i] + 0.59 * im.rgb[i + 1] + 0.11 * im.rgb[i + 2]; k++; } v = sum / k; } } catch {} return (lumC[t] = v); };
const lumJ = [], lines = [];
const cov = {}; let nV = 0, mono = 0; const grads = []; const seams = [];
for (const m of meshes) { const mixes = m.verts.map((_, v) => mixOf(m, v)), walk = m.verts.map((p) => floorD(d, p[0], p[1]) < 6);
  m.verts.forEach((p, v) => { if (!walk[v]) return; nV++; let top = 0; for (const [t, w] of Object.entries(mixes[v])) { cov[t] = (cov[t] || 0) + w; top = Math.max(top, w); } if (top > 0.92) mono++; });
  const lum = mixes.map((mx) => Object.entries(mx).reduce((q, [t, w]) => q + w * lumOf(t), 0)), near = m.verts.map((p) => floorD(d, p[0], p[1]) < 12);
  for (const t of m.tris || []) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (a > b || !near[a] || !near[b]) continue; const jl = Math.abs(lum[a] - lum[b]); lumJ.push(jl); if (jl > 30) lines.push([(m.verts[a][0] + m.verts[b][0]) / 2, (m.verts[a][1] + m.verts[b][1]) / 2]); }
  for (const t of m.tris || []) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (a > b || !walk[a] || !walk[b]) continue; const pa = m.verts[a], pb = m.verts[b], len = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]); if (len < 0.3 || len > 6 || Math.abs(pa[2] - pb[2]) > 1.2) continue; const df = diff(mixes[a], mixes[b]); grads.push(df / len); if (df > 0.45) seams.push([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2]); } }
grads.sort((p, q) => p - q); const pc = (f) => grads.length ? grads[Math.min(grads.length - 1, Math.floor(f * grads.length))] : 0;
const hard = grads.filter((g) => g > 0.1).length / Math.max(1, grads.length), monoS = mono / Math.max(1, nV);
const places = []; for (const s of seams) if (!places.some((c) => Math.hypot(c[0] - s[0], c[1] - s[1]) < 12)) places.push(s);
lumJ.sort((p, q) => p - q); const lp95 = lumJ.length ? lumJ[Math.floor(0.95 * lumJ.length)] : 0, lineShare = lines.length / Math.max(1, lumJ.length);
const linePlaces = []; for (const s2 of lines) if (!linePlaces.some((c) => Math.hypot(c[0] - s2[0], c[1] - s2[1]) < 12)) linePlaces.push(s2);
// score (s36): 100 - 120*hard share - 40*max(0, monotony-0.5) - min(30, seam places) - 10*max(0,p95-0.12)/0.1 - 1500*visible-line share - 0.6*max(0, brightness p95 - 15)
const penalties = {
  hard_edges: 120 * hard,
  monotony: 40 * Math.max(0, monoS - 0.5),
  seam_places: Math.min(30, places.length),
  sharpness_p95: 10 * Math.max(0, pc(0.95) - 0.12) / 0.1,
  brightness_lines: 1500 * lineShare,
  brightness_p95: 0.6 * Math.max(0, lp95 - 15),
};
// 2026-12-07: a design with no measured walkable ground used to score 100 (every metric was zero). Now it is NOT MEASURED: score null, exit code 2.
const measured = nV > 0 && grads.length > 0;
const score = measured ? Math.max(0, Math.round(100 - Object.values(penalties).reduce((sum, value) => sum + value, 0))) : null;
const coverage = Object.fromEntries(Object.entries(cov).map(([t, w]) => [t, +(w / nV).toFixed(3)]).sort((p, q) => q[1] - p[1]));
// theme candidates from the texture metadata
const theme = d.theme || (/snow|ice/i.test(L.ground || '') ? 'snow' : /sand|des/i.test(L.ground || '') ? 'desert' : /grs|grass/i.test(L.ground || '') ? 'green' : 'city');
let candidates = []; try { const meta = JSON.parse(readFileSync((KIT_ROOT + '/tools/game-data/catalog/texture-meta.json'), 'utf8'));
  candidates = Object.entries(meta).filter(([, r]) => (r.db?.allowed || []).includes(theme) && (r.bridge?.game_uses || []).some((u) => /ground/i.test(u)) && !(r.bridge?.avoid || []).includes(theme)).map(([t, r]) => `${t} (${r.db?.material || ''}${r.db?.colour ? ', ' + r.db.colour : ''}: ${r.bridge?.look || ''})`).slice(0, 40); } catch {}
const res = { design: name, theme, layers: L, settings: { rock_blend: d.terrain.rock_blend, accent_slope: d.terrain.accent_slope, ground_min: d.terrain.ground_min, rock_noise: d.terrain.rock_noise, rock_local: d.terrain.rock_local, tile: d.terrain.tile }, walkable_vertices: nV, coverage, sharpness_per_m: { p50: +pc(0.5).toFixed(3), p95: +pc(0.95).toFixed(3), max: +pc(1).toFixed(3), hard_share: +hard.toFixed(4) }, monotony: +monoS.toFixed(3), seam_places_0_45: places.length, brightness: { p95_jump: +lp95.toFixed(1), visible_line_share: +lineShare.toFixed(4), visible_line_places: linePlaces.length, line_at: linePlaces.slice(0, 10).map((p) => p.map((q) => Math.round(q))), texture_brightness: Object.fromEntries(Object.entries(lumC).map(([k, v]) => [k, Math.round(v)])) }, seam_at: places.slice(0, 10).map((p) => p.map((q) => Math.round(q))), score, candidates };
if (!measured) console.log(`${name}: BLEND SCORE NOT MEASURED (walkable vertices ${nV}, edges ${grads.length}): no score given; a missing measurement is not a pass`);
if (measured) console.log(`${name}: BLEND SCORE ${score}/100  hard edges ${(hard * 100).toFixed(2)}%  p95 ${res.sharpness_per_m.p95}/m  one-texture ground ${(monoS * 100).toFixed(0)}%  seam places ${places.length}  brightness p95 jump ${lp95.toFixed(0)}  visible lines ${(lineShare * 100).toFixed(2)}% in ${linePlaces.length} places`);
console.log('  texture brightness: ' + Object.entries(lumC).map(([k, v]) => k.replace('.tga', '') + ' ' + Math.round(v)).join(', '));
console.log('  coverage: ' + Object.entries(coverage).map(([t, w]) => `${t.replace('.tga', '')} ${(w * 100).toFixed(0)}%`).join(', '));
res.penalties = Object.fromEntries(Object.entries(penalties).map(([key, value]) => [key, +value.toFixed(3)]));
console.log('  point deductions: ' + JSON.stringify(res.penalties));
res.measured = measured;
if (outJ) writeFileSync(outJ, JSON.stringify(res, null, 2));
if (!measured) process.exitCode = 2;   // not measured: a gate must treat this as a failure

