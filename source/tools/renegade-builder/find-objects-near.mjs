import { KIT_ROOT } from './kit-root.mjs';
// find-objects-near.mjs (7 Dec 2026): lists the static objects within a radius of a point in a BUILT map, with the height
// of each object's origin above the ground under it and the grounding verdict. Built to answer "which object is this photo of?".
// Uses list-static-objects.mjs (reads the .lsd inside the mix), grounding() from placement-quality.mjs, and loadDesignFile() for the ground.
// Usage: node find-objects-near.mjs <built mix> <design name> <x> <y> [--radius 15] [--json out.json]
// Output: one line per object, nearest first: name, model, distance, origin height over ground, verdict.
// Exit: 0 when the search ran (even with no hits), 2 when input cannot be read.
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { groundSampler, grounding } from './placement-quality.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

export function nearObjects(objs, d, x, y, radius = 15, norms = {}) {
  const ground = groundSampler(d);
  const hits = [];
  for (const o of objs) {
    const dist = Math.hypot(o.at[0] - x, o.at[1] - y);
    if (dist > radius) continue;
    const g0 = ground(o.at[0], o.at[1]);
    const originOverGround = Number.isFinite(g0) ? +(o.at[2] - g0).toFixed(2) : null;
    const g = grounding({ model: o.model, at: [o.at[0], o.at[1]], z: o.at[2], sink: 0, r: 1.2 }, ground, norms)   // built origin already includes the sink;
    hits.push({
      name: o.name,
      model: o.model,
      at: o.at,
      distance: +dist.toFixed(1),
      originOverGround,
      verdict: g.status,
      float: +(g.float ?? 0).toFixed(2),
      dig: +(g.dig ?? 0).toFixed(2),
      offset: o.offset,
    });
  }
  return hits.sort((a, b) => a.distance - b.distance);
}

if (process.argv[1] && /find-objects-near\.mjs$/.test(process.argv[1])) {
  const args = process.argv.slice(2);
  const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const x = Number(args[2]), y = Number(args[3]);
  const radius = Number(arg('--radius') ?? 15);
  if (!args[0] || !args[1] || !Number.isFinite(x) || !Number.isFinite(y)) {
    console.log('USAGE: find-objects-near.mjs <built mix> <design name> <x> <y> [--radius 15] [--json out.json]');
    process.exit(2);
  }
  let m, d;
  try { m = readMix(args[0]); d = loadDesignFile(args[1]); } catch (e) { console.log('CANNOT READ INPUT: ' + e.message); process.exit(2); }
  const lsd = m.entries.find((e) => /\.lsd$/i.test(e.name));
  if (!lsd) { console.log('NO .lsd IN MIX'); process.exit(2); }
  const objs = listStaticObjects(Buffer.from(lsd.data));
  let norms = {};
  try { norms = JSON.parse(fs.readFileSync((KIT_ROOT + '/updateforclaude/research/map-lessons/model-norms.json'), 'utf8')); } catch { /* grounding falls back to defaults */ }
  const hits = nearObjects(objs, d, x, y, radius, norms);
  console.log(`OBJECTS WITHIN ${radius} m OF (${x}, ${y}): ${hits.length}`);
  for (const h of hits) {
    console.log(`  ${h.model.padEnd(16)} at (${h.at.join(', ')})  dist ${h.distance} m  origin ${h.originOverGround} m over ground  verdict ${h.verdict}`);
  }
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(hits, null, 2));
  process.exit(0);
}
