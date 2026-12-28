import { KIT_ROOT } from './kit-root.mjs';
// fix-rock-heights.mjs (7 Dec 2026, the owner: rocks float in the air). Sets each dsp_rock1-4 model's height from the ground under its
// full underside, the same rule map-recipe uses (max ground under the underside minus the model's bottom), so the model sits on the ground.
// Usage: node fix-rock-heights.mjs <design-name>   (writes the design; backup .bak-rockz)
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { groundSampler, grounding } from './placement-quality.mjs';
import { propBounds } from './prop-bounds.mjs';
const readModelNorms = () => JSON.parse(readFileSync((KIT_ROOT + '/updateforclaude/research/map-lessons/model-norms.json'), 'utf8'));
const name = process.argv[2];
const filePath = (KIT_ROOT + '/tools/renegade-builder/designs/') + name + '.design.json';
const raw = JSON.parse(readFileSync(filePath, 'utf8').replace(/^﻿/, ''));
const norms = readModelNorms();
const ground = groundSampler(raw);
let fixed = 0, unresolved = [];
for (const m of raw.models) {
  if (!/^dsp_rock[1-4]$/.test(m.model) || (m.at[0] > 0 && m.keep === undefined && m.mirrorOf)) continue;
  const b = propBounds(m, norms);
  const offs = (b.underside ?? [[0, 0]]).map(([px, py]) => [px - m.at[0], py - m.at[1]]);
  const zFor = (at) => { const hs = offs.map(([dx, dy]) => ground(at[0] + dx, at[1] + dy)).filter(Number.isFinite); return hs.length ? Math.min(...hs) - b.bottom : undefined; };
  const z = zFor(m.at);
  if (!Number.isFinite(z)) { unresolved.push(m.at); continue; }
  const st = grounding({ ...m, z }, ground, norms).status;
  if (st !== 'grounded') unresolved.push([m.at, st]);
  m.z = +z.toFixed(3); fixed++;
}
if (!existsSync(filePath + '.bak-rockz')) copyFileSync(filePath, filePath + '.bak-rockz');
writeFileSync(filePath, JSON.stringify(raw, null, 1));
console.log(`${name}: rock heights set on ${fixed} rocks; not grounded: ${unresolved.length}`, JSON.stringify(unresolved.slice(0, 10)));
