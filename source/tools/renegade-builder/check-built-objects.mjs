import { KIT_ROOT } from './kit-root.mjs';
// check-built-objects.mjs (7 Dec 2026): the final pre-check of a BUILT map. Every rock in the design must be present in the built level
// at its design spot, and its mesh bottom must be grounded (not floating, sunk or uneven), using the same grounding() rule as the design checker.
// Uses nearObjects() from find-objects-near.mjs, which is the same lookup as "find objects near me".
// Usage: node check-built-objects.mjs <design name> <built mix> [--json out.json]
// Exit: 0 PASS, 1 FAIL (problems listed), 2 cannot read input.
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { nearObjects } from './find-objects-near.mjs';

const MATCH_RADIUS = 1.0;   // a built object must sit within 1 m of its design spot

export function checkBuiltRocks(d, objs, norms = {}) {
  const problems = [];
  const rocks = (d.models || []).filter((m) => /^dsp_rock/i.test(m.model || '') && m.z != null);
  for (const m of rocks) {
    const hits = nearObjects(objs, d, m.at[0], m.at[1], MATCH_RADIUS, norms)
      .filter((h) => h.model.toUpperCase() === m.model.toUpperCase());
    if (hits.length === 0) {
      problems.push({ kind: 'missing', what: m.model, at: m.at });
      continue;
    }
    const h = hits[0];
    // on a raised floor or underground (under: the floor it rests on) the ground is not what holds it: it must be where the design put it
    if (m.under !== undefined) {
      const off = h.at[2] - m.z;
      if (Math.abs(off) > 0.5) problems.push({ kind: off > 0 ? 'floating' : 'sunk', what: m.model, at: m.at, off: +off.toFixed(2) });
      continue;
    }
    if (h.verdict === 'floating' || h.verdict === 'sunk' || h.verdict === 'uneven') {
      problems.push({ kind: h.verdict, what: m.model, at: m.at, float: h.float, dig: h.dig });
    }
  }
  return problems;
}

if (process.argv[1] && /check-built-objects\.mjs$/.test(process.argv[1])) {
  const args = process.argv.slice(2);
  const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  let m, d;
  try { m = readMix(args[1]); d = loadDesignFile(args[0]); } catch (e) { console.log('CANNOT READ INPUT: ' + e.message); process.exit(2); }
  const lsd = m.entries.find((e) => /\.lsd$/i.test(e.name));
  if (!lsd) { console.log('NO .lsd IN MIX'); process.exit(2); }
  const objs = listStaticObjects(Buffer.from(lsd.data));
  let norms = {};
  try { norms = JSON.parse(fs.readFileSync((KIT_ROOT + '/updateforclaude/research/map-lessons/model-norms.json'), 'utf8')); } catch { /* defaults */ }
  const problems = checkBuiltRocks(d, objs, norms);
  console.log(problems.length ? `BUILT OBJECT PROBLEMS: ${problems.length}` : 'BUILT OBJECT PROBLEMS: none');
  for (const p of problems) console.log('  ' + JSON.stringify(p));
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(problems, null, 2));
  process.exit(problems.length ? 1 : 0);
}
