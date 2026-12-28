import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
export const BUILDER = join(ROOT, 'tools/renegade-builder');
export const PREFIX = /^(snow-owner|mb-)/;
const config = JSON.parse(readFileSync(join(BUILDER, 'batch-signoff.json'), 'utf8'));
const hashSeed = (seed, index) => createHash('sha256').update(`${seed}:${index}`).digest().readUInt32LE(0);
const readJson = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));

export function parseArgs(argv) {
  const o = { count: 10, seed: 20261203, attempts: 2, minutes: 30, repeat: false, prepareOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--repeat') o.repeat = true;
    else if (k === '--prepare-only') o.prepareOnly = true;
    else if (['--count', '--seed', '--attempts', '--minutes'].includes(k)) {
      const n = Number(argv[++i]);
      if (!Number.isSafeInteger(n)) throw Error(`Invalid value for ${k}`);
      o[k.slice(2)] = n;
    } else throw Error(`Unknown option ${k}`);
  }
  if (o.count < 2 || o.count > 100 || o.seed < 0 || o.seed > 0xffffffff || o.attempts < 0 || o.attempts > 5 || o.minutes < 1 || o.minutes > 120) throw Error('Options outside safe limits (count 2..100, seed uint32, attempts 0..5, minutes 1..120)');
  return o;
}

function fallbackChoice(seed, index) {
  const n = hashSeed(seed, index);
  return { templateIndex: n % config.templates.length, terrainSeed: hashSeed(n, 0), wobble: 3 + (n % 1800) / 100, melt: 4 + ((n >>> 8) % 1600) / 100, bumps: 0.5 + ((n >>> 16) % 500) / 100, source: 'seeded local fallback' };
}

async function localChoice(seed, index) {
  const fallback = fallbackChoice(seed, index);
  const host = process.env.RENEGADE_QA_OLLAMA || 'http://127.0.0.1:11434';
  try {
    const tags = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(2500) }).then(r => r.json());
    const available = (tags.models || []).map(m => m.name);
    const model = ['qwen3:14b', 'gpt-oss:20b', 'qwen2.5-coder:14b'].find(x => available.includes(x));
    if (!model) return fallback;
    const prompt = `Return JSON only: {"templateIndex":integer,"terrainSeed":uint32,"wobble":number,"melt":number,"bumps":number}. Pick rough, intentionally varied QA terrain parameters for a disposable C&C Renegade map. Template index must be 0..${config.templates.length - 1}; wobble 3..21, melt 4..20, bumps 0.5..5.5. Use this deterministic seed ${seed}, map index ${index}.`;
    const response = await fetch(`${host}/api/generate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0.3, seed: hashSeed(seed, index), num_predict: 120 } }), signal: AbortSignal.timeout(15000) }).then(r => r.json());
    const match = String(response.response || '').match(/\{[^{}]+\}/);
    const row = match && JSON.parse(match[0]);
    if (!row || !Number.isInteger(row.templateIndex) || row.templateIndex < 0 || row.templateIndex >= config.templates.length || !Number.isInteger(row.terrainSeed) || row.terrainSeed < 0 || row.terrainSeed > 0xffffffff || !Number.isFinite(row.wobble) || row.wobble < 3 || row.wobble > 21 || !Number.isFinite(row.melt) || row.melt < 4 || row.melt > 20 || !Number.isFinite(row.bumps) || row.bumps < 0.5 || row.bumps > 5.5) return fallback;
    return { ...row, source: model };
  } catch { return fallback; }
}

export function buildDesign(template, choice, mapName) {
  if (!PREFIX.test(mapName) || !/^mb-qa-\d+$/.test(mapName)) throw Error(`Unsafe QA map name: ${mapName}`);
  const d = structuredClone(template);
  d.name = mapName.slice(3);
  d.note = `Disposable CX-16 random QA map. Seed ${choice.terrainSeed}; source template ${choice.template}. Never export as a release.`;
  d.terrain.seed = choice.terrainSeed;
  d.terrain.wobble = choice.wobble;
  d.terrain.melt = choice.melt;
  d.terrain.bumps = choice.bumps;
  return d;
}

export async function run(options = parseArgs(process.argv.slice(2))) {
  const out = join(ROOT, 'tools/map-system/out/cx16-qa');
  mkdirSync(out, { recursive: true });
  const manifestPath = join(out, `batch-${options.seed}.json`);
  const resultsPath = join(out, `results-${options.seed}.json`);
  const previous = existsSync(resultsPath) ? readJson(resultsPath) : null;
  const baselineDir = join(out, `baseline-${options.seed}`);
  let rows;
  if (options.repeat && existsSync(manifestPath)) {
    rows = readJson(manifestPath).maps;
    for (const row of rows) {
      if (!PREFIX.test(row.map) || !/^mb-qa-\d+$/.test(row.map)) throw Error(`Manifest has unsafe map name: ${row.map}`);
      const baseline = join(baselineDir, `${row.map}.design.json`);
      if (!existsSync(baseline)) throw Error(`Repeat baseline is missing: ${baseline}`);
      copyFileSync(baseline, join(BUILDER, 'designs', `${row.map}.design.json`));
    }
  }
  else {
    mkdirSync(baselineDir, { recursive: true });
    rows = [];
    for (let i = 0; i < options.count; i++) {
      const choice = await localChoice(options.seed, i + 1);
      const map = `mb-qa-${i + 1}`;
      const template = config.templates[choice.templateIndex];
      const source = join(BUILDER, 'designs', `${template}.design.json`);
      if (!existsSync(source)) throw Error(`Missing QA template ${source}`);
      const design = buildDesign(readJson(source), { ...choice, template }, map);
      const path = join(BUILDER, 'designs', `${map}.design.json`);
      if (existsSync(path)) throw Error(`Refusing to overwrite existing QA design: ${path}`);
      const bytes = JSON.stringify(design, null, 2) + '\n';
      writeFileSync(path, bytes, { flag: 'wx' });
      writeFileSync(join(baselineDir, `${map}.design.json`), bytes, { flag: 'wx' });
      rows.push({ map, seed: choice.terrainSeed, template, model: choice.source });
    }
    writeFileSync(manifestPath, JSON.stringify({ seed: options.seed, created: new Date().toISOString(), maps: rows }, null, 2) + '\n', { flag: 'wx' });
  }

  const report = [`# CX-16 QA batch ${options.seed}`, '', `Generated: ${new Date().toISOString()}`, `Maps: ${rows.length}`, options.repeat ? 'Repeat: started from the saved baseline designs.' : 'Repeat: initial seeded designs saved as the baseline.', '', '| map | terrain seed | template | parameter chooser | autofix result |', '|---|---:|---|---|---|'];
  const results = [];
  for (const row of rows) {
    if (!PREFIX.test(row.map) || !/^mb-qa-\d+$/.test(row.map)) throw Error(`Manifest has unsafe map name: ${row.map}`);
    const result = options.prepareOnly ? { status: 'prepared; run omitted' } : spawnSync(process.execPath, [join(BUILDER, 'autofix.mjs'), row.map, '--attempts', String(options.attempts), '--minutes', String(options.minutes), '--no-visual'], { cwd: ROOT, encoding: 'utf8', timeout: options.minutes * 60000 + 30000, windowsHide: true, maxBuffer: 2_000_000 });
    const raw = result?.stdout?.trim().split(/\r?\n/).filter(Boolean).pop();
    let outcome = options.prepareOnly ? result.status : 'failed';
    if (!options.prepareOnly && raw) { try { outcome = JSON.stringify(JSON.parse(raw)); } catch { outcome = (result.stderr || result.stdout || `exit ${result.status}`).trim().slice(-500); } }
    results.push({ ...row, status: outcome });
    report.push(`| ${row.map} | ${row.seed} | ${row.template} | ${row.model} | ${String(outcome).replaceAll('|', '/')} |`);
  }
  if (previous?.results?.length) {
    const old = new Map(previous.results.map(row => [row.map, row.status]));
    report.push('', '## Repeat comparison', '', '| map | prior status | current status |', '|---|---|---|');
    const brief = value => {
      try {
        const result = typeof value === 'string' ? JSON.parse(value) : value;
        return `score ${result.before} → ${result.after}; complete=${result.complete}`;
      } catch { return String(value ?? 'none').replaceAll('|', '/').slice(0, 160); }
    };
    for (const row of results) report.push(`| ${row.map} | ${brief(old.get(row.map))} | ${brief(row.status)} |`);
  }
  report.push('', 'Visual QA and gameplay were not launched by this runner. QA designs remain under the reserved mb-qa prefix and are never exported.');
  writeFileSync(join(out, `SUMMARY-${options.seed}.md`), report.join('\n') + '\n');
  writeFileSync(resultsPath, JSON.stringify({ seed: options.seed, results }, null, 2) + '\n');
  console.log(`CX-16 batch recorded: ${out}; maps=${rows.length}; prepareOnly=${options.prepareOnly}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await run(); } catch (error) { console.error(`cx16 QA batch: ${error.message}`); process.exitCode = 1; }
}
