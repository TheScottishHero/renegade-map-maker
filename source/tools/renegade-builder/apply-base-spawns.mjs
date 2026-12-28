import { KIT_ROOT } from './kit-root.mjs';
// apply-base-spawns.mjs (25 Nov 2026): add the team spawn points of each base building (presets) to a map's .ldd.
// Only buildings listed in the buildings file get spawns, so a map without an obelisk gets no obelisk spawns.
// Self-check: re-computes each building's purchase zones with the same transform and compares them with where the build pasted them.
// Usage: node apply-base-spawns.mjs <in.mix> <buildings.json> <build-log.txt> <out.mix>
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const { readMix, writeMix } = await import('./mix-lib.mjs');
const { addSpawners } = await import('./ldd-add-spawners.mjs');
const [inMix, bFile, logFile, outMix] = process.argv.slice(2);
if (!outMix) { console.error('usage: node apply-base-spawns.mjs <in.mix> <buildings.json> <build-log.txt> <out.mix>'); process.exit(1); }
if (existsSync(outMix)) { console.error('refusing to overwrite ' + outMix); process.exit(1); }
const presets = JSON.parse(readFileSync((KIT_ROOT + '/tools/renegade-builder/base-spawn-presets.json'), 'utf8')).presets;
// buildings file, or '-' = read the building list (name, yaw, record position) from the build log lines "building X ... record at (x, y, z)"
const parseBuildings = (logText) => { const out = []; for (const l of logText.split(/\r?\n/)) { const m = l.match(/^building (\S+)\s+\d+ Under shell meshes, yaw (-?\d+), pad \(([-\d.]+), ([-\d.]+)\).*record at \(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/); if (m) out.push({ name: m[1], yaw: +m[2], pad: [+m[3], +m[4]], record: [+m[5], +m[6], +m[7]] }); } return out; };
const buildings = bFile === '-' ? parseBuildings(readFileSync(logFile, 'utf8')) : JSON.parse(readFileSync(bFile, 'utf8'));
const pasted = {}; for (const l of readFileSync(logFile, 'utf8').split(/\r?\n/)) { const m = l.match(/^paste: node (\d+) -> \d+ at \(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/); if (m) (pasted[m[1]] ||= []).push([+m[2], +m[3], +m[4]]); }
const rot = (v, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const items = []; let node = 1820001; const report = [];
for (const b of buildings) {
  const P = presets[b.name]; if (!P) { report.push(`${b.name}: no preset, skipped`); continue; }
  // choose the rotation (0/90/180/270) that reproduces the pasted purchase zones; add spawns only if it matches within 1 m
  let best = { ang: null, err: 1e9, n: 0 };
  // 2 Dec (Claude): ignore preset zones more than 60 m from the building record. They belong to another building (e.g. Nod_Airstrip zone 1500281 at 87 m sits by the Nod Power Plant)
  // and made the check fail, so the airstrip got no spawns in any build
  for (const ang of [0, 90, 180, 270]) { let sum = 0, n = 0, max = 0; for (const z of P.zones) { const cand = pasted[z.node]; if (!cand || Math.hypot(z.rel[0], z.rel[1]) > 60) continue; const r = rot(z.rel, ang), e = Math.min(...cand.map((p) => Math.hypot(b.record[0] + r[0] - p[0], b.record[1] + r[1] - p[1]))); sum += e; n++; max = Math.max(max, e); } if (n && sum / n < best.err) best = { ang, err: sum / n, max, n }; }
  if (best.ang === null || best.max > 1) { report.push(`${b.name} (${P.team}): SKIPPED, purchase zones do not reproduce (best rotation ${best.ang}, max error ${best.max ? best.max.toFixed(1) : 'n/a'} m, ${best.n} zones); log yaw ${b.yaw}`); continue; }
  let kept = 0, dropped = 0;
  for (const s of P.spawns) { const r = rot(s.rel, best.ang), pos = [b.record[0] + r[0], b.record[1] + r[1], b.record[2] + s.rel[2] + 0.6]; if (Math.hypot(r[0], r[1]) > 45) { dropped++; continue; } items.push({ preset: P.spawner_preset, node: node++, pos: pos.map((v) => +v.toFixed(3)) }); kept++; }
  report.push(`${b.name} (${P.team}) log yaw ${b.yaw}, verified rotation ${best.ang}, zone check ${best.n} zones mean ${best.err.toFixed(2)} m max ${best.max.toFixed(2)} m: ${kept} spawns added${dropped ? `, ${dropped} dropped (too far)` : ''}`);
}const mix = readMix(inMix); const entries = mix.entries.map((e) => ({ name: e.name, data: Buffer.from(e.data) })); const ldd = entries.find((e) => /\.ldd$/i.test(e.name));
const r = addSpawners(ldd.data, items); ldd.data = r.data;
mkdirSync(dirname(outMix), { recursive: true }); writeMix(outMix, entries);
import('node:fs').then((fs) => fs.writeFileSync(dirname(outMix) + '/spawns.json', JSON.stringify(items.map((i, k) => ({ ...i, building: null })), null, 1)));
console.log(report.join('\n')); console.log(`added ${r.added} team spawners -> ${outMix}`);



