import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { databasePath, textureName } from './blend-pairs.mjs';
import { scoreDesign } from './blend-transition.mjs';

const [input, report, apply] = process.argv.slice(2);
if (!input || !report || (apply && apply !== '--apply')) {
  throw Error('Usage: node blend-trial.mjs <design.json> <report.json> [--apply]');
}
const path = resolve(input);
const original = readFileSync(path, 'utf8');
const design = JSON.parse(original.replace(/^\uFEFF/, ''));
if (!design.terrain?.soft_transitions) throw Error('Trial requires the shared terrain and lid mask');
const database = JSON.parse(readFileSync(databasePath, 'utf8'));
const builder = dirname(fileURLToPath(import.meta.url));
const scratch = mkdtempSync(join(dirname(resolve(report)), 'blend-trial-'));
const candidate = join(scratch, 'trial.design.json');
const results = [];
let best;
try {
  const trials = [
    ['baseline', {}],
    ['wider fade', { blend_blur_m: 12 }],
    ['ragged edge', { rock_noise: 8 }],
    ['reduced scattered wear', { worn: { ...design.terrain.worn, patch: 0.25 } }],
  ];
  const layers = design.terrain.layers;
  const ground = textureName(layers.ground);
  const snow = /snow|ice/i.test(layers.ground);
  const suitable = name => snow && /(?:snow|l02_)/i.test(name) && /(?:rock|mnt|cliff)/i.test(name);
  const closest = predicate => database.pairs.flatMap(([a, b]) => a === ground && predicate(b) ? [b]
    : b === ground && predicate(a) ? [a] : []);
  const alternatives = closest(suitable).filter(name => name !== textureName(layers.rock)).slice(0, 2);
  for (const rock of alternatives) {
    trials.push(['closer rock texture', { layers: { ...layers, rock }, blend_blur_m: 12 }]);
  }
  if (layers.accent2) {
    const current = textureName(layers.accent2);
    const [accent2] = closest(name => {
      const texture = database.textures[name];
      return name !== current && /(?:worn|dirt|gravel|drtconc)/i.test(name)
        && (!snow || texture.universal || texture.allowed?.includes('snow'));
    });
    if (accent2) trials.push(['intermediate worn texture', { layers: { ...layers, accent2 } }]);
  }
  const run = (script, limit, rejected, ...args) => {
    const child = spawnSync(process.execPath, [join(builder, script), candidate, limit, ...args], {
      cwd: builder, encoding: 'utf8', timeout: 120000,
    });
    if (child.error || ![0, rejected].includes(child.status) || child.stderr) {
      throw Error(`${script}: ${child.error?.message ?? (child.stderr || `exit ${child.status}`)}`);
    }
    return child.stdout;
  };
  for (const [method, settings] of trials) {
    const trial = { ...design, terrain: { ...design.terrain, ...settings } };
    const json = JSON.stringify(trial, null, 2) + '\n';
    writeFileSync(candidate, json);
    const score = scoreDesign(structuredClone(trial), database);
    const seams = run('find-texture-seams.mjs', '0.2', 5, '--boundaries-only');
    const lid = run('check-lid-blend.mjs', '10', 1);
    const pass = score.pass && /: 0 seam pairs/.test(seams) && /pass drops over [\d.]+: 0\b/.test(seams)
      && /\b0 edge locations/.test(lid);
    const keep = pass && (!best || score.worst.rate < best.score.worst.rate);
    const row = { method, settings, score, pass, seams: seams.trim(), lid: lid.trim() };
    results.push(row);
    if (keep) best = { ...row, json };
  }
  if (apply && best?.method && best.method !== 'baseline') {
    if (readFileSync(path, 'utf8') !== original) throw Error('Design changed during the trial');
    const hash = createHash('sha256').update(original).digest('hex').slice(0, 12);
    const backup = path + '.bak-cx17-' + hash;
    try {
      writeFileSync(backup, original, { flag: 'wx' });
    } catch (error) {
      if (error.code !== 'EEXIST' || readFileSync(backup, 'utf8') !== original) throw error;
    }
    writeFileSync(path, best.json);
  }
  const result = { design: input, pass: !!best, applied: Boolean(apply && best && best.method !== 'baseline'),
    winner: best?.method ?? null, results };
  for (const row of results) row.decision = best?.score === row.score ? 'selected' : 'discarded';
  writeFileSync(report, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
  if (!best) process.exitCode = 1;
} finally {
  rmSync(candidate, { force: true });
  rmdirSync(scratch);
}
