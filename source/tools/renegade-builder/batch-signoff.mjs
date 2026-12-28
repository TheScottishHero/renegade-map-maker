import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { builder, config, evidence, fingerprint, pipeline, readJson, root } from './batch-evidence.mjs';

const usage = 'node batch-signoff.mjs <stage|stage/check|check|all> [--maps N] [--seed S] [--until-pass] [--attempts N] [--choose-fix local-settings.json]';
const [selector, ...args] = process.argv.slice(2);
const options = new Map();
for (let i = 0; i < args.length; i++) {
  const key = args[i];
  if (options.has(key) || !['--maps', '--seed', '--until-pass', '--attempts', '--choose-fix'].includes(key)) throw Error(usage);
  options.set(key, key === '--until-pass' ? true : args[++i]);
  if (options.get(key) === undefined) throw Error(usage);
}
if (!selector || selector === '--help') {
  console.log(usage);
  process.exit(selector ? 0 : 2);
}
function integer(key, fallback, min, max) {
  const value = Number(options.get(key) ?? fallback);
  if (!Number.isSafeInteger(value) || value < min || value > max) throw Error(`Invalid ${key}: ${value}`);
  return value;
}

const list = pipeline();
const stages = list.order.filter(s => !s.off && !config.excludedStages.includes(s.name));
const [prefix, exactCheck] = selector.split(/\/(.*)/s);
const stageSelected = stages.some(s => s.name === prefix);
if (exactCheck !== undefined && (!stageSelected || !exactCheck)) throw Error(usage);
const target = selector === 'all' || !stageSelected ? stages : stages.filter(s => s.name === prefix);
const hardStages = Object.keys(config.hardChecks);
if (hardStages.some(name => !stages.some(stage => stage.name === name))) throw Error('Pipeline is missing a required hard-failure stage');
const order = stages.filter(s => target.includes(s) || hardStages.includes(s.name));
const count = integer('--maps', config.minimumMaps, config.minimumMaps, 1000);
const seed = integer('--seed', config.seed, 0, 0xffffffff);
const attempts = options.has('--until-pass') ? integer('--attempts', config.attemptLimit, 1, 100) : 1;
const hash = fingerprint(list);
const id = new Date().toISOString().replace(/[^0-9]/g, '') + '-' + process.pid;
const work = join(evidence, id);
const receiptPath = join(evidence, id + '.receipt.json');
const json = (path, data, flags) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n', flags);
const maps = [];
const history = [];
let settings = {};
const touched = [];
const lock = join(evidence, 'designs.lock');
const reference = readJson(join(builder, 'designs', config.reference + '.design.json'));
function variant(index) {
  const template = config.templates[((index + seed) % config.templates.length)];
  const design = readJson(join(builder, 'designs', template + '.design.json'));
  const terrainSeed = (Math.imul(index + 1, 2654435761) ^ seed) >>> 0;
  const map = `mb-qa-${index + 1}`;
  const name = `${map.slice(3)}-batch-${id}`;
  design.name = name;
  design.terrain.seed = terrainSeed;
  return { map, name, template, seed: terrainSeed, design };
}
for (let i = 0; i < count; i++) maps.push(variant(i));
maps.push({ map: config.reference, name: 'snow-owner', template: config.reference, seed: reference.terrain.seed });
const identifiers = maps.map(({ map, name, template, seed }) => ({ map, name, template, seed }));
let photoCalibration;
const receipt = (status, pass = false) => {
  json(receiptPath + '.tmp', { status, selector, fingerprint: hash, seed, maps: identifiers, pass, settings, history });
  renameSync(receiptPath + '.tmp', receiptPath);
};
const designPath = name => join(builder, 'designs', 'mb-' + name + '.design.json');
const matches = (name, prefixes) => prefixes?.some(prefix => name === prefix || (prefix !== 'build' && name.startsWith(prefix)));
function rules(check, stage) {
  if (matches(check, config.hardChecks[stage])) return 100;
  return matches(check, config.gapChecks[stage]) ? config.gapPercent : config.stagePercent;
}
function measure(rows) {
  const checks = [];
  function metric(name, mark, passed) {
    const failures = rows.filter(row => !passed(row)).map(row => row.map);
    checks.push({ name, mark, percent: 100 * (rows.length - failures.length) / rows.length, failures });
  }
  metric('pipeline/worker completed', 100, row => row.completed);
  if (photoCalibration) metric('textures/photo calibration', 100, () => photoCalibration.pass);
  let selected = false;
  for (const stage of order) {
    metric(stage.name + '/checks completed', 100, row => {
      const checks = row.stages[stage.name]?.checks;
      return checks?.length && row.stages[stage.name].executionFailed === false;
    });
    const active = target.includes(stage);
    const whole = active && (selector === 'all' || (stageSelected && exactCheck === undefined));
    if (whole) {
      metric(stage.name, config.stagePercent, row => row.stages[stage.name]?.pass === true);
      selected = true;
    }
    const names = new Set(rows.flatMap(row => (row.stages[stage.name]?.checks ?? []).map(check => check.name)));
    for (const name of names) {
      const display = stage.name + '/' + name;
      const requested = active && (whole || (exactCheck ?? selector) === name);
      const hard = matches(name, config.hardChecks[stage.name]);
      if (!requested && !hard) continue;
      selected ||= requested;
      metric(display, hard ? 100 * (rows.length - config.maxHardFailures) / rows.length : rules(name, stage.name), row => {
        const checks = row.stages[stage.name]?.checks;
        const result = checks?.find(check => check.name === name);
        if (result) return result.pass === true;
        return checks?.length && matches(name, config.optionalChecks[stage.name]);
      });
    }
  }
  if (!selected) throw Error(`Unknown batch check: ${selector}`);
  const failed = checks.filter(check => check.percent < check.mark);
  const score = checks.reduce((sum, check) => sum + Math.min(check.percent, check.mark) / check.mark, 0) / checks.length;
  return { checks, failed, score };
}

async function runMap(map, home) {
  const env = { ...process.env, MAPBUILDER_HOME: home, MAPBUILDER_PROJECT: root, MAPBUILDER_OFFLINE: '1', MAPBUILDER_BATCH: '1' };
  const result = await new Promise(resolve => {
    const child = spawn(process.execPath, [join(builder, 'mapbuilder.mjs'), map.name], { env, cwd: builder, windowsHide: true });
    let log = '';
    child.stdout.on('data', data => { log += data; });
    child.stderr.on('data', data => { log += data; });
    child.on('error', error => resolve({ completed: false, log: log + error.message }));
    child.on('close', code => resolve({ completed: code === 0, log }));
  });
  const job = join(home, 'jobs', map.name);
  mkdirSync(job, { recursive: true });
  writeFileSync(join(job, 'batch.log'), result.log);
  const records = {};
  for (const stage of order) {
    const file = join(job, 'stages', stage.name + '.json');
    if (existsSync(file)) records[stage.name] = readJson(file);
  }
  const mapId = map.map;
  console.log(`${mapId} seed=${map.seed} ${map.template}: ${order.map(s => `${s.name}=${records[s.name]?.pass ? 'PASS' : 'FAIL'}`).join(' ')}`);
  return { map: mapId, completed: result.completed && Object.keys(records).length === order.length, stages: records };
}

async function run(number, settings) {
  const home = join(work, 'attempt-' + number);
  mkdirSync(join(home, '00-kit'), { recursive: true });
  json(join(home, '00-kit/stages.json'), { ...list, order });
  for (const map of maps.filter(map => map.design)) {
    const design = structuredClone(map.design);
    if (settings.soft_transitions !== undefined) design.terrain.soft_transitions = settings.soft_transitions;
    if (settings.harvest_offset !== undefined) design.harvest_offset = settings.harvest_offset;
    if (settings.cut_floor_margin !== undefined) {
      for (const tunnel of design.terrain.tunnels) tunnel.cut_floor_margin = settings.cut_floor_margin;
    }
    json(designPath(map.name), design);
  }
  const rows = new Array(maps.length);
  let next = 0;
  // Keep packaging concurrency bounded on the PC. Each map writes to its own job and build paths.
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (next < maps.length) {
      const index = next++;
      rows[index] = await runMap(maps[index], home);
    }
  }));
  const summary = measure(rows);
  json(join(home, 'checks.json'), { ...summary, maps: rows });
  for (const { name, percent, mark, failures } of summary.checks) {
    console.log(`${name}: ${percent.toFixed(2)}% (minimum ${mark}%)${failures.length ? ' FAIL ' + failures.join(', ') : ''}`);
  }
  return summary;
}

const tried = new Set();
function propose(failure) {
  const fixes = config.fixes[failure.name] ?? [];
  const remaining = fixes.filter(fix => !tried.has(JSON.stringify(fix)));
  if (options.has('--choose-fix')) {
    // The local AI may write {"setting":"cut_floor_margin","value":0.8} to this file.
    const choice = readJson(options.get('--choose-fix'));
    const approved = remaining.find(fix => fix.setting === choice.setting && fix.value === choice.value);
    if (approved) return approved;
  }
  return remaining[0];
}

mkdirSync(evidence, { recursive: true });
mkdirSync(lock);
try {
  mkdirSync(work);
  receipt('running');
  if (target.some(stage => stage.name === 'textures')) {
    const run = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
      join(builder, 'blend-photo-reference.ps1')], { encoding: 'utf8', timeout: 60000, windowsHide: true });
    photoCalibration = { pass: run.status === 0, output: run.stdout, error: run.error?.message ?? run.stderr };
    json(join(work, 'photo-calibration.json'), photoCalibration);
  }
  for (const map of maps.filter(map => map.design)) {
    json(designPath(map.name), map.design, { flag: 'wx' });
    touched.push(designPath(map.name));
  }
  let best = await run(1, settings);
  history.push({ number: 1, decision: 'baseline', score: best.score, checks: best.checks });
  for (let number = 2; number <= attempts && best.failed.length; number++) {
    const ranked = [...best.failed].sort((a, b) => (b.mark - b.percent) - (a.mark - a.percent));
    const failure = ranked.find(item => propose(item));
    if (!failure) break;
    const fix = propose(failure);
    tried.add(JSON.stringify(fix));
    const valid = fix.setting === 'cut_floor_margin' && Number.isFinite(fix.value) && fix.value >= 0.3 && fix.value <= 1
      || fix.setting === 'soft_transitions' && fix.value === true
      || fix.setting === 'harvest_offset' && fix.value === 10;
    if (!valid) throw Error('Invalid settings-only fix');
    const candidate = { ...settings, [fix.setting]: fix.value };
    const result = await run(number, candidate);
    const keep = result.score > best.score && !result.failed.some(check => check.mark === 100 &&
      check.failures.some(map => !best.checks.find(prior => prior.name === check.name)?.failures.includes(map)));
    history.push({ number, check: failure.name, fix, decision: keep ? 'kept' : 'restored', score: result.score, checks: result.checks });
    if (keep) { best = result; settings = candidate; }
    receipt('running');
  }
  json(join(work, 'accepted-settings.json'), settings);
  const needsReview = best.failed.filter(check => !config.fixes[check.name]);
  if (needsReview.length) console.log('No settings fix in table. Needs script or input review: ' + needsReview.map(check => check.name).join(', '));
  const unresolved = best.failed.filter(check => config.fixes[check.name]);
  if (unresolved.length) console.log('Settings target still below its mark: ' + unresolved.map(check => check.name).join(', '));
  if (fingerprint(pipeline()) !== hash) throw Error('Builder or batch inputs changed while the gate was running');
  receipt('complete', best.failed.length === 0);
  console.log(`${best.failed.length ? 'NOT SIGNED OFF' : 'BATCH PASSED'} ${receiptPath}`);
  process.exitCode = best.failed.length ? 1 : 0;
} catch (error) {
  receipt('aborted');
  throw error;
} finally {
  for (const path of touched) rmSync(path);
  rmdirSync(lock);
}
