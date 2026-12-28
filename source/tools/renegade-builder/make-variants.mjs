import { KIT_ROOT } from './kit-root.mjs';
// make-variants.mjs (26 Nov 2026): the trial-and-error engine (the owner: weekly limit, let the PC and local AI do the trial and error; Claude reads one result sheet).
// Usage: node make-variants.mjs <exp-id> <base design> <matrix.json | inline json>
//   matrix = { "tunnel": "VEH", "fields": { "lamp_tex": ["dsp_light.tga","ob_light.tga"], "wall_uv": [4,8] } }   (cartesian product of the values; fields are any design fields of that tunnel, e.g. lamp_tex, frame_tex, wall_uv, lamp_every, style, cover_every)
// Writes designs/<base>-x<exp>-<n>.design.json for every combination, an experiment record updateforclaude/experiments/<exp>.json (variant -> settings) and a plan plans/queue/6x-exp-<exp>.json (QA of every variant, ver x<exp>).
// After the run: powershell contact-sheet.ps1 -Exp <exp> makes ONE picture of all variants with their settings; read that, pick the winner, copy its fields into the real designs.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
const [exp, base, mx] = process.argv.slice(2); if (!exp || !base || !mx) { console.log('usage: node make-variants.mjs <exp-id> <base design> <matrix json or file>'); process.exit(1); }
const R = (KIT_ROOT + '/'), D = R + 'tools/renegade-builder/designs/';
const matrix = JSON.parse(existsSync(mx) ? readFileSync(mx, 'utf8').replace(/^\uFEFF/, '') : mx);
const d0 = JSON.parse(readFileSync(D + base + '.design.json', 'utf8').replace(/^\uFEFF/, ''));
const keys = Object.keys(matrix.fields); let combos = [{}]; for (const k of keys) combos = combos.flatMap((c) => matrix.fields[k].map((v) => ({ ...c, [k]: v })));
const names = [], record = { id: exp, base, tunnel: matrix.tunnel || 'VEH', created: new Date().toISOString(), variants: [] };
combos.forEach((c, n) => { const d = JSON.parse(JSON.stringify(d0)); const name = `${base}-x${exp}-${n + 1}`; let hit = 0; if (matrix.target === 'terrain') { Object.assign(d.terrain, c); hit++; } else for (const t of d.terrain.tunnels) if (!matrix.tunnel || t.name === matrix.tunnel) { Object.assign(t, c); hit++; }   /* matrix.target 'terrain' = fields of design.terrain (rock_blend, tile, wobble ...) */ if (!hit) throw new Error('tunnel not found: ' + matrix.tunnel);
  d.name = `${d0.name || base} x${exp}-${n + 1}`; writeFileSync(D + name + '.design.json', JSON.stringify(d, null, 1)); names.push(name); record.variants.push({ n: n + 1, design: name, run: `${name}-x${exp}`, settings: c }); });
mkdirSync(R + 'updateforclaude/experiments', { recursive: true }); writeFileSync(R + `updateforclaude/experiments/${exp}.json`, JSON.stringify(record, null, 1));
const plan = { name: `experiment ${exp}: ${names.length} variants of ${base}`, jobs: [{ kind: 'qa', ver: 'x' + exp, maps: names }] };
const pf = R + `ollama-package/work/plans/queue/6${exp.length ? '5' : '5'}-exp-${exp}.json`; writeFileSync(pf, JSON.stringify(plan, null, 1));
console.log(`${names.length} variants written (${names[0]} ... ${names[names.length - 1]}); plan ${pf}`);
