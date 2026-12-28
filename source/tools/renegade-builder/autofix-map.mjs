import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { builder, config, evidence, pipeline, readJson, root } from './batch-evidence.mjs';

const [map, ...args] = process.argv.slice(2);
if (!/^mb-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(map ?? '')) throw Error('Usage: node autofix.mjs <mb-map>');
const option = (name, fallback, min, max) => {
  const index = args.indexOf(name);
  const value = index < 0 ? fallback : Number(args[index + 1]);
  if (!Number.isSafeInteger(value) || value < min || value > max) throw Error('Invalid ' + name);
  return value;
};
const budget = option('--minutes', 30, 1, 120) * 60000;
const limit = option('--attempts', 3, 0, 20);
const deadline = Date.now() + budget;
const id = randomUUID().slice(0, 8);
const designs = join(builder, 'designs');
const name = map.slice(3);
const trial = name + '-cx18-' + id;
const source = join(designs, map + '.design.json');
const candidate = join(designs, 'mb-' + trial + '.design.json');
const home = join(root, 'tools/map-system/out/cx18-local-loop', map, id);
const history = join(home, '..', 'learning.jsonl');
const stageList = pipeline();
const order = stageList.order.filter(stage => !stage.off && config.stages.includes(stage.name));
const record = row => writeFileSync(history, JSON.stringify({ id, at: new Date().toISOString(), ...row }) + '\n', { flag: 'a' });
const fixes = readFileSync(join(root, 'ollama-package/FIXES.md'), 'utf8');

function writeJson(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
}

async function evaluate(design, attempt) {
  const runHome = join(home, String(attempt));
  mkdirSync(join(runHome, '00-kit'), { recursive: true });
  writeJson(join(runHome, '00-kit/stages.json'), { ...stageList, order });
  writeJson(candidate, design);
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw Error('Time limit reached');
  const result = await new Promise(resolve => {
    const child = spawn(process.execPath, [join(builder, 'mapbuilder.mjs'), trial], {
      cwd: builder, windowsHide: true, detached: process.platform !== 'win32',
      env: { ...process.env, MAPBUILDER_HOME: runHome, MAPBUILDER_PROJECT: root, MAPBUILDER_OFFLINE: '1', MAPBUILDER_BATCH: '1' },
    });
    let log = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (!child.pid) return;
      if (process.platform === 'win32') {
        spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 5000 });
      } else {
        try { process.kill(-child.pid, 'SIGKILL'); } catch (error) { if (error.code !== 'ESRCH') log += error.message; }
      }
      child.kill('SIGKILL');
    }, remaining);
    for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { log = (log + chunk).slice(-200000); });
    child.on('error', error => { clearTimeout(timer); resolve({ code: -1, log: log + error.message }); });
    child.on('close', code => {
      clearTimeout(timer);
      resolve({ code: timedOut ? -1 : code, log: timedOut ? log + '\nMapBuilder time limit reached\n' : log });
    });
  });
  writeFileSync(join(runHome, 'build.log'), result.log);
  const stages = order.map(stage => {
    const path = join(runHome, 'jobs', trial, 'stages', stage.name + '.json');
    return existsSync(path) ? readJson(path) : { stage: stage.name, score: 0, pass: false, executionFailed: true, checks: [] };
  });
  const failed = stages.flatMap(stage => stage.checks.filter(check => !check.pass).map(check => ({
    key: stage.stage + '/' + check.name,
    severity: config.hardChecks[stage.stage]?.some(prefix => check.name === prefix || check.name.startsWith(prefix + ' ')) ? 1000 : 100 - stage.score,
  }))).sort((a, b) => b.severity - a.severity);
  const incomplete = result.code !== 0 || stages.some(stage => stage.executionFailed);
  const score = Number((stages.reduce((sum, stage) => sum + stage.score, 0) / order.length).toFixed(2));
  return { score, incomplete, failed, passed: !incomplete && stages.every(stage => stage.pass), buildFailed: !stages.find(stage => stage.stage === 'build')?.pass };
}

async function choose(options, summary) {
  try {
    const recent = readFileSync(history, 'utf8').trim().split('\n').slice(-15);
    const response = await fetch('http://127.0.0.1:8790/api/autofix-choice', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      signal: AbortSignal.timeout(Math.max(1, Math.min(25000, deadline - Date.now()))),
      body: JSON.stringify({ options, summary, recent, fixes: fixes.split('\n').filter(line => /tile-seams|tunnel-plug|covered-bend/.test(line)) }),
    });
    const result = await response.json();
    if (response.ok && Number.isInteger(result.index) && options[result.index]) return { ...result, fix: options[result.index] };
  } catch { /* Use deterministic table order when the local Hub cannot answer. */ }
  return { fix: options[0], model: 'table order' };
}

function apply(design, fix) {
  const next = structuredClone(design);
  if (fix.setting === 'soft_transitions' && fix.value === true) next.terrain.soft_transitions = true;
  else if (fix.setting === 'harvest_offset' && fix.value === 10) next.harvest_offset = fix.value;
  else if (fix.setting === 'cut_floor_margin' && Number.isFinite(fix.value) && fix.value >= 0.3 && fix.value <= 1) {
    for (const tunnel of next.terrain.tunnels ?? []) tunnel.cut_floor_margin = fix.value;
  } else throw Error('Unknown setting in the fix table');
  return next;
}

async function run() {
  const seeded = map === 'mb-qa-1' && args.includes('--seed');
  const assertBatchIdle = () => {
    if (/^mb-qa-\d+$/.test(map) && !seeded && existsSync(join(evidence, 'designs.lock'))) {
      throw Error('The batch gate owns temporary QA designs during sign-off');
    }
  };
  assertBatchIdle();
  const original = !seeded && existsSync(source) ? readFileSync(source) : null;
  const seed = option('--seed', config.seed, 0, 0xffffffff);
  if (!original && !seeded) throw Error('Missing design ' + source);
  let design = original ? readJson(source) : readJson(join(designs, config.templates[seed % config.templates.length] + '.design.json'));
  if (!original) {
    design.name = name;
    design.terrain.seed = (2654435761 ^ seed) >>> 0;
  }
  const digest = data => createHash('sha256').update(data).digest('hex');
  const initial = digest(JSON.stringify(design));
  mkdirSync(home, { recursive: true });
  if (original) writeFileSync(join(home, 'original.design.json'), original);
  let best = await evaluate(design, 0);
  const baseline = best.score;
  record({ decision: 'baseline', ...best, seed: design.terrain.seed });
  const tried = new Set();
  for (let attempt = 1; attempt <= limit && Date.now() < deadline && !best.passed; attempt++) {
    const options = best.failed.flatMap(check => config.fixes[check.key] ?? [])
      .filter(fix => !tried.has(JSON.stringify(fix)) && digest(JSON.stringify(apply(design, fix))) !== digest(JSON.stringify(design)));
    if (!options.length) break;
    const { fix, model, lane } = await choose([...new Map(options.map(fix => [JSON.stringify(fix), fix])).values()], best);
    tried.add(JSON.stringify(fix));
    const next = apply(design, fix);
    const result = await evaluate(next, attempt);
    const keep = !result.incomplete && result.score > best.score && !result.failed.some(check =>
      check.severity === 1000 && !best.failed.some(prior => prior.key === check.key));
    record({ decision: keep ? 'kept' : 'restored', fix, model, lane, ...result });
    if (keep) { design = next; best = result; }
  }
  const changed = initial !== digest(JSON.stringify(design));
  if (changed && original) {
    assertBatchIdle();
    if (!readFileSync(source).equals(original)) throw Error('Source design changed during the trial');
    const next = source + '.' + id + '.tmp';
    writeJson(next, design);
    renameSync(next, source);
  }
  if (!args.includes('--no-visual') && original && (best.buildFailed || !best.passed || args.includes('--needs-eyes'))) {
    const queue = join(root, 'ollama-package/work/plans/queue');
    const plan = { name: 'autofix visual ' + map, jobs: [{ kind: 'qa', ver: 'cx18' + id, maps: [map], cx18Local: true }] };
    const temp = join(queue, 'cx18-' + id + '.tmp');
    writeJson(temp, plan);
    renameSync(temp, join(queue, 'cx18-' + id + '.json'));
    record({ decision: 'visual queued', version: plan.jobs[0].ver });
  }
  const result = { map, seed: design.terrain.seed, before: baseline, after: best.score, changed,
    designSaved: changed && !!original, complete: !best.incomplete, home };
  record({ decision: 'finished', ...result });
  console.log(JSON.stringify(result));
  if (best.incomplete) process.exitCode = 1;
}

try { await run(); }
catch (error) { console.error('autofix: ' + error.message); process.exitCode = 1; }
finally { rmSync(candidate, { force: true }); }
