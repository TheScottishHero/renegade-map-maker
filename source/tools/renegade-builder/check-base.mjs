import { KIT_ROOT } from './kit-root.mjs';
// check-base.mjs (25 Nov 2026): does the BASE still function? the owner: doors open and all doors present, every building complete.
// A building's package (interior, doors, terminals, lights, damage states, MCT, VIS pieces) comes from stock Under. The build log line "building package objects: <building> <n>, ..." lists the object count per
// building. This check compares every building with a BASELINE of counts (check-base-baseline.json, taken from a build that was verified in game on 25 Nov after the power plant fix: 34 objects for the GDI plant)
// and fails when a building is missing or has FEWER objects (a lost door or interior piece, like the prefix bug that dropped 19 pieces). More objects is fine.
// Usage: node check-base.mjs <build-log.txt>          |   node check-base.mjs --baseline <build-log.txt>   (write the baseline from a verified build)
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
const B = (KIT_ROOT + '/tools/renegade-builder/check-base-baseline.json');
export function buildLogPath(input) {
  if (!input) throw new Error('usage: node check-base.mjs <build-log.txt|build-out-dir> | --baseline <build-log.txt|build-out-dir>');
  try { return statSync(input).isDirectory() ? join(input, 'build-log.txt') : input; }
  catch (e) { if (e.code === 'ENOENT') return input; throw e; }
}
const args = process.argv.slice(2), write = args[0] === '--baseline', noBaseDefences = args.includes('--no-base-defences');
let log;
try { log = readFileSync(buildLogPath(write ? args[1] : args[0]), 'utf8'); }
catch (e) { console.error(`base check: cannot read build log: ${e.message}`); process.exit(8); }
// 3 Dec: the builder now prints one line per building, so read EVERY line (reading only the first reported 9 false MISSING).
// If a type appears twice (extra defences) keep the smallest count, so an incomplete second one is still caught.
const lines = [...log.matchAll(/building package objects: (.+)/g)]; if (!lines.length) { console.log('no "building package objects" line in the log'); process.exit(8); }
const out = new Set([...log.matchAll(/buildings taken out of the level: ([^(]+)/g)].flatMap((l) => l[1].split(',').map((s) => s.trim())));   // 28 Dec: small-base.mjs, buildings this map does not have
const counts = {}; for (const p of lines.flatMap((l) => l[1].split(','))) { const q = p.trim().match(/^(.*) (\d+)$/); if (q) counts[q[1]] = Math.min(counts[q[1]] ?? Infinity, +q[2]); }
if (write) { writeFileSync(B, JSON.stringify(counts, null, 1)); console.log('baseline written: ' + Object.entries(counts).map(([k, v]) => k + ' ' + v).join(', ')); process.exit(0); }
const base = JSON.parse(readFileSync(B, 'utf8')), bad = [];
for (const [k, v] of Object.entries(base)) { if (out.has(k)) { if (counts[k] !== undefined) bad.push(`${k}: taken out of the level, but its parts are still in the map`); continue; } if (noBaseDefences && ['GDI_Advanced_Guard_Tower','Nod_Obelisk'].includes(k)) continue; if (counts[k] === undefined) bad.push(`${k}: MISSING from the package (baseline ${v})`); else if (counts[k] < v) bad.push(`${k}: only ${counts[k]} objects, baseline ${v} (a door or interior piece was lost)`); }
console.log(`base check: ${Object.keys(base).length - out.size} buildings, ${bad.length ? bad.length + ' problems' : 'all complete (doors, interiors, terminals present)'}`); for (const b of bad) console.log('  - ' + b); process.exit(bad.length ? 8 : 0);
