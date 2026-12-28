// run-map-checks.mjs (7 Dec 2026): one command runs every check on a built map and writes a pass/fail record.
// Local AI runs this after each build. Each check is a tool that already exists and has its own tests.
// Usage: node run-map-checks.mjs <design name> <built mix> [--out <record.json>]
// Exit: 0 PASS (no problems), 1 FAIL (problems listed in the record), 2 cannot run.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [design, mix, ...rest] = process.argv.slice(2);
const outIdx = rest.indexOf('--out');
const outFile = outIdx >= 0 ? rest[outIdx + 1] : null;
if (!design || !mix) { console.log('Usage: node run-map-checks.mjs <design name> <built mix> [--out record.json]'); process.exit(2); }

function readDesign() {
  const file = path.join(here, 'designs', design + '.design.json');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '"pine_sno"';
}

// Each step: name, command, and how to read its exit (0 = pass). Output is kept for the record.
const steps = [
  { name: 'design placement (floating, sunk, uneven, overlap, pad gap)', cmd: ['node', ['check-object-placement.mjs', design]] },
  { name: 'buildings and mission pieces stand on the ground', cmd: ['node', ['mission-footing.mjs', design]] },
  { name: 'static objects on the ground (built level)', cmd: ['node', ['audit-level-statics.mjs', mix, design]] },
  // desert, city and grass maps have no snow pines, so there is nothing for that check to look at
  ...(/"pine_sno"/.test(readDesign()) ? [{ name: 'snow pine trunks on the built ground (within 0.3 m)', cmd: ['node', ['check-snow-pines.mjs', mix]] }] : []),
  { name: 'built objects at design spots, rock origins at baseline (find-objects-near)', cmd: ['node', ['check-built-objects.mjs', design, mix]] },
  { name: 'open-ground props on the built ground (W3D mesh bounds; skips pines, pads, building assemblies)', cmd: ['node', ['object-ground-check.mjs', mix, design]] },
  { name: 'no side of any prop or trunk hanging in the air (base ring against the ground)', cmd: ['node', ['rim-gap.mjs', mix, design]] },
  { name: 'covered tunnel ramps have no open sides (roof inside the hill)', cmd: ['node', ['roof-cover.mjs', design]] },
  { name: 'no pointed ground tips in the play area', cmd: ['node', ['peak-check.mjs', design]] },
  { name: 'tunnel textures continue from wall to ceiling, no streaked surfaces', cmd: ['node', ['texture-joins.mjs', design]] },
  { name: 'no holes: nothing but the map seen when looking down at cliffs and caves', cmd: ['node', ['hole-check.mjs', design]], minutes: 12 },
  { name: 'nothing built inside a cave reaches into its rock', cmd: ['node', ['in-rock.mjs', design]] },
  { name: 'no gap round any cave frame', cmd: ['node', ['--test', 'frame-closed.test.mjs']] },
  { name: 'both bases can be attacked (way in unseen, places to shoot from)', cmd: ['node', ['siege-check.mjs', design]] },
  { name: 'harvesters have a clear way to their Tiberium', cmd: ['node', ['check-harvester-path.mjs', path.dirname(path.resolve(here, mix))]], passIf: (out) => /BLOCKED ROUTES 0/.test(out) },
  { name: 'tunnels walkable mouth to mouth', cmd: ['node', ['find-walk-blocks.mjs', design, mix]], passIf: (out) => !/BLOCK|blocked/i.test(out) },
];

const record = { design, mix, date: new Date().toISOString(), checks: [], pass: true };
for (const s of steps) {
  const r = spawnSync(s.cmd[0], s.cmd[1], { cwd: here, encoding: 'utf8', timeout: (s.minutes ?? 4) * 60000 });
  const out = (r.stdout || '') + (r.stderr || '');
  const ok = s.passIf ? s.passIf(out) && r.status === 0 : r.status === 0;
  record.checks.push({ name: s.name, status: ok ? 'PASS' : 'FAIL', exit: r.status, tail: out.trim().split('\n').slice(-12).join('\n') });
  if (!ok) record.pass = false;
}
console.log(`MAP CHECKS: ${record.pass ? 'PASS' : 'FAIL'}`);
for (const c of record.checks) console.log(`  ${c.status}  ${c.name} (exit ${c.exit})`);
if (outFile) fs.writeFileSync(outFile, JSON.stringify(record, null, 2));
// --report: a finished run counts as done even with failures, so the local AI can read them and say so
if (rest.includes('--report')) for (const c of record.checks.filter((q) => q.status === 'FAIL')) console.log('FAILED CHECK: ' + c.name + ': ' + c.tail.split(String.fromCharCode(10)).slice(-3).join(' | ').slice(0, 300));
process.exit(record.pass || rest.includes('--report') ? 0 : 1);
