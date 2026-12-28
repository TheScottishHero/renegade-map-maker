// tunnel-sweep.mjs (2 Dec 2026): test the VEH tunnel over a grid of widths, heights, depths and ramp angles,
// offline, with no game and no full build. For each combination it writes a temporary design (tunnel-sweep-<n>.design.json),
// runs find-flush.mjs (lids flush with the ground) and find-texture-seams.mjs (no texture gaps), then deletes the temp design.
// Usage: node tunnel-sweep.mjs [base-design] [--keep]
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const DESIGNS = join(HERE, 'designs');
const base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'canyon-melt-v10-vp-tunnel';
const keep = process.argv.includes('--keep');
const src = JSON.parse(readFileSync(join(DESIGNS, base + '.design.json'), 'utf8'));

const WIDTHS = [8, 12, 14];
const HEIGHTS = [5, 7, 8];
const DEPTHS = [-8, -12, -16];
const RAMPS = [10, 20, 26];

function variant(w, h, depth, ramp) {
  const d = JSON.parse(JSON.stringify(src));
  const veh = (d.terrain?.tunnels || []).find((t) => t.name === 'VEH');
  if (!veh) throw new Error('base design has no VEH tunnel');
  Object.assign(veh, { w, h, depth, ramp_deg: ramp });
  return d;
}

function run(script, args) {
  try {
    const out = execFileSync(process.execPath, [join(HERE, script), ...args], { cwd: HERE, encoding: 'utf8', timeout: 170000, stdio: ['ignore', 'pipe', 'pipe'] });
    return { code: 0, text: out };
  } catch (e) {
    return { code: e.status ?? -1, text: String(e.stdout || '') + String(e.stderr || '') };
  }
}

const rows = [];
let n = 0;
for (const w of WIDTHS) for (const h of HEIGHTS) for (const depth of DEPTHS) for (const ramp of RAMPS) {
  n++;
  const name = `tunnel-sweep-${n}`;
  const file = join(DESIGNS, name + '.design.json');
  writeFileSync(file, JSON.stringify(variant(w, h, depth, ramp), null, 1));
  try {
    const flush = run('find-flush.mjs', [name, '0.25']);
    const seams = run('find-texture-seams.mjs', [name]);
    rows.push({ w, h, depth, ramp, flushCode: flush.code, flush: flush.text.trim().split('\n').pop(), seamCode: seams.code, seams: seams.text.trim().split('\n').pop() });
  } finally {
    if (!keep && existsSync(file)) unlinkSync(file);
  }
}

console.log('w   h  depth ramp | flush                                          | seams');
for (const r of rows) {
  const ok = r.flushCode === 0 && r.seamCode === 0;
  console.log(`${String(r.w).padEnd(3)} ${String(r.h).padEnd(2)} ${String(r.depth).padEnd(5)} ${String(r.ramp).padEnd(4)} | ${(r.flush || '').slice(0, 45).padEnd(45)} | ${(r.seams || '').slice(0, 60)} ${ok ? 'OK' : 'FAIL'}`);
}
const bad = rows.filter((r) => r.flushCode !== 0 || r.seamCode !== 0).length;
console.log(`combinations: ${rows.length}, failing: ${bad}`);
