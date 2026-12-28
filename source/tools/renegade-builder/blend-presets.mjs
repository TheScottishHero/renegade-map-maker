import { KIT_ROOT } from './kit-root.mjs';
// blend-presets.mjs (2 Dec 2026, the owner: "better blending tool / rating ... make presets"). Scores every blend preset of the design's theme (blend-presets.json) with blend-score.mjs
// and prints a ranked table; --apply <preset> writes that preset into the design (backup .bak-preset). Results: updateforclaude/research/blend/presets-<design>.json
// Usage: node blend-presets.mjs <design> [--apply <preset>]
import { readFileSync, writeFileSync, unlinkSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const B = (KIT_ROOT + '/tools/renegade-builder/'), OUT = (KIT_ROOT + '/updateforclaude/research/blend/');
const name = process.argv[2], ai = process.argv.indexOf('--apply'), apply = ai > 0 ? process.argv[ai + 1] : null;
const file = B + `designs/${name}.design.json`, raw = readFileSync(file, 'utf8').replace(/^\uFEFF/, ''), d = JSON.parse(raw), L = d.terrain.layers || {};
const theme = d.theme || (/snow|ice/i.test(L.ground || '') ? 'snow' : /sand|des/i.test(L.ground || '') ? 'desert' : 'green');
const presets = JSON.parse(readFileSync(B + 'blend-presets.json', 'utf8'))[theme] || {};
const withPreset = (p) => { const q = JSON.parse(raw); q.terrain.layers = { ...q.terrain.layers, ...p.layers }; Object.assign(q.terrain, p.terrain); return q; };
if (apply) { if (!presets[apply]) { console.log(`no preset ${apply} for ${theme}`); process.exit(1); } if (!existsSync(file + '.bak-preset')) copyFileSync(file, file + '.bak-preset'); const q = withPreset(presets[apply]); q.terrain.blend_preset = apply; writeFileSync(file, JSON.stringify(q, null, 2)); console.log(`${name}: preset ${apply} applied`); process.exit(0); }
mkdirSync(OUT, { recursive: true }); const rows = [];
for (const [pn, p] of Object.entries(presets)) { const tmp = `_preset-${pn}`; writeFileSync(B + `designs/${tmp}.design.json`, JSON.stringify(withPreset(p)));
  try { const js = OUT + `${name}-${pn}.json`; execFileSync(process.execPath, [B + 'blend-score.mjs', tmp, '--json', js], { stdio: 'pipe', timeout: 600000 }); const r = JSON.parse(readFileSync(js, 'utf8')); let gate = 0; try { execFileSync(process.execPath, [B + 'find-texture-seams.mjs', tmp, '0.6'], { stdio: 'pipe', timeout: 600000 }); } catch (e2) { gate = +((String(e2.stdout).match(/in (\d+) places/) || [])[1] || 99); } /* 2 Dec s32: the build seam gate (0.6); a preset that adds seam places there makes harsh lines in game */ rows.push({ preset: pn, gate_seams: gate, score: r.score, hard: r.sharpness_per_m.hard_share, p95: r.sharpness_per_m.p95, mono: r.monotony, seams: r.seam_places_0_45, coverage: r.coverage }); }
  catch (e) { rows.push({ preset: pn, error: String(e.message).slice(0, 120) }); } finally { unlinkSync(B + `designs/${tmp}.design.json`); } }
rows.sort((a, b) => ((a.gate_seams ? 1 : 0) - (b.gate_seams ? 1 : 0)) || (b.score ?? -1) - (a.score ?? -1));
console.log(`${name} (${theme}) blend presets, best first:`); for (const r of rows) console.log(r.error ? `  ${r.preset}: ERROR ${r.error}` : `  ${r.preset.padEnd(20)} score ${String(r.score).padStart(3)}  one-texture ${(r.mono * 100).toFixed(0)}%  seams ${r.seams}  hard ${(r.hard * 100).toFixed(2)}%  p95 ${r.p95}${r.gate_seams ? `  FAILS GATE (${r.gate_seams} seam places at 0.6)` : ""}`);
writeFileSync(OUT + `presets-${name}.json`, JSON.stringify(rows, null, 2));
