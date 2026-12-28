// One local pipeline: every step is tested, run and verified, and the result is written down. No Claude/Codex allowance.
// Run: node run-all.mjs --once      node run-all.mjs (repeats every 30 min)      node run-all.mjs --test
// Status: updateforclaude/research/map-lessons/RUN-STATUS.md and run-status.json     Stop: file STOP in this folder.
// New step = new entry in STEPS with its own check. Any *.test.mjs in this folder is run every cycle.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { setTimeout as delay } from 'node:timers/promises'; import { fileURLToPath } from 'node:url';
import { acquireLock, lockOwner, legacyRunner, atomicWrite, appendJournal, readJournal, checkCounts, fingerprint, guardedCommand, isStopped, waitWhileGame } from './pipeline-io.mjs';
import { legacyWorker, superviseWorker } from './pipeline-workers.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), L = path.resolve(HERE, '../../updateforclaude/research/map-lessons');
const ROOT = path.resolve(HERE, '../..');
const KIT_JOURNAL = path.join(L, 'kit-ai-reviews.jsonl');
export const EXAM_STEP = 'weekly local AI exam';
const WEEK = 7 * 24 * 60 * 60 * 1000;
const LOCK = path.join(HERE, 'run-all.lock'), STATUS = path.join(L, 'run-status.json');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(L, f), 'utf8'));
const lines = f => readJournal(path.join(L, f)).length;
const need = (ok, why) => { if (!ok) throw Error(why); };
const fresh = (f, since) => need(fs.existsSync(path.join(L, f)) && fs.statSync(path.join(L, f)).mtimeMs >= since - 2000, f + ' was not written');
const mapNames = () => fs.readdirSync(L).filter((f) => f.endsWith('.json')).filter((f) => { try { return !!readJson(f).facts; } catch { return false; } }).map((f) => f.slice(0, -5));

export function checkWork(out) {
  need(!/^FAIL\b/im.test(out), 'child reported a failure');
  const records = out.split(/\r?\n/).filter(line => line.startsWith('WORK '));
  need(records.length === 1, records.length ? 'duplicate work summary' : 'missing work summary');
  let summary;
  try { summary = JSON.parse(records[0].slice(5)); }
  catch (error) { throw Error('invalid work summary: ' + error.message); }
  try { return checkCounts(summary); }
  catch (error) { throw Error('invalid work summary: ' + error.message); }
}
const describeWork = out => {
  const w = checkWork(out);
  return `${w.completed} of ${w.attempted} completed; exclusions: ${JSON.stringify(w.exclusions)}`;
};
export function describePictureAccuracy(out) {
  const { metrics } = JSON.parse(out.trim());
  const models = Object.entries(metrics ?? {});
  need(models.length > 0 && models.every(([, fields]) => ['category', 'setting', 'theme'].every((field) =>
    Number.isInteger(fields[field]?.labelled) && Number.isInteger(fields[field]?.correct)
    && fields[field].correct >= 0 && fields[field].labelled >= fields[field].correct)), 'invalid owner accuracy summary');
  return models.map(([model, fields]) => model + ' — ' + Object.entries(fields).map(([field, m]) =>
    field + ' ' + (m.labelled ? m.correct + '/' + m.labelled : 'unmeasured')).join(', ')).join(' | ');
}

export async function ensureKitReviewerIdle({
  owner = () => lockOwner(KIT_JOURNAL),
  legacy = () => legacyWorker('kit-chain'),
} = {}) {
  need(!await owner() && !legacy(), 'standalone kit reviewer active; retry after it exits');
}

// when: 'changed' = only when maps or tools changed; 'always' = every cycle (these carry on where they left off)
export const STEPS = [
  { name: EXAM_STEP, when: 'weekly', cmd: ['run-local-exam.mjs'], check: (out, since) => {
    fresh('LOCAL-EXAM.md', since);
    fresh('local-exam-results.json', since);
    const { errors, results, running } = readJson('local-exam-results.json');
    need(running === false && errors === 0 && results?.some(row => row.rows?.length > 0), 'local exam incomplete');
    return out.trim().split(/\r?\n/).at(-1);
  } },
  { name: 'required local models', when: 'always', cmd: ['../local-ai/models.mjs'], check: out => {
    need(out.trim(), 'model check returned no host results');
    return out.trim().split(/\r?\n/).join('; ');
  } },
  ...['doctor', 'mac-night'].map(name => ({ name, when: 'always', action: () => superviseWorker(name) })),
  { name: 'learn maps', when: 'always', cmd: ['learn-maps.mjs', '--find-all'], check: out => { need(mapNames().length > 0, 'no maps learned'); return describeWork(out); } },
  { name: 'positions against our design', when: 'changed', inputs: ['tools/renegade-builder/designs/mb-labfps.design.json'], cmd: ['verify-lessons.mjs', 'positions'], check: (out) => { const r = JSON.parse(out.slice(out.indexOf('{'))); need(r.positionMatchPct >= 99 && r.turnMatchPct >= 99, `position ${r.positionMatchPct}% turn ${r.turnMatchPct}% (need 99)`); return `position ${r.positionMatchPct}%, turn ${r.turnMatchPct}%`; } },
  { name: 'buildings against our design', when: 'changed', inputs: ['tools/renegade-builder/designs/mb-labfps.design.json'], cmd: ['verify-lessons.mjs', 'buildings'], check: out => { const r = JSON.parse(out.slice(out.indexOf('{'))); need(r.pass, `${r.missing} missing, ${r.displaced} displaced, ${r.measured}/${r.expected} measured`); return `${r.matched}/${r.expected} design pads matched`; } },
  { name: 'stock map against catalog', when: 'changed', inputs: ['tools/game-data/catalog/model-catalog.json'], cmd: ['verify-lessons.mjs', 'catalog'], check: out => { const r = JSON.parse(out.slice(out.indexOf('{'))); need(r.pass, `${r.map || 'no stock map'}: ${r.missingFromStockArchive.length} missing from archive, ${r.listedMatchesCatalog}/${r.stockModels} catalog matches`); return `${r.map}: ${r.listedMatchesCatalog}/${r.stockModels} models matched`; } },
  { name: 'second AI scores the statements', when: 'changed', outputs: ['ACCURACY.json'], cmd: ['verify-lessons.mjs', 'statements'], check: (_, since) => { fresh('ACCURACY.json', since); const a = readJson('ACCURACY.json'); need(a.sentences > 0 && a.judgeFailures.length === 0, 'no claims judged or judge returned incomplete results'); return `${a.supportedPct}% of ${a.sentences} supported (a score, not a pass mark)`; } },
  { name: 'script-checked differences', when: 'changed', outputs: ['CHECKED-FINDINGS.md'], cmd: ['verify-lessons.mjs', 'compare'], check: (_, since) => { fresh('CHECKED-FINDINGS.md', since); return 'CHECKED-FINDINGS.md written'; } },
  { name: 'themes', when: 'changed', inputs: ['tools/map-lab/theme-overrides.json', 'tools/renegade-builder/designs', 'tools/renegade-builder/recipes', 'tools/game-data/catalog/texture-catalog.json'], outputs: ['map-themes.json', 'objects-by-theme.jsonl'], cmd: ['theme-maps.mjs'], check: (_, since) => { fresh('map-themes.json', since); const n = Object.keys(readJson('map-themes.json')).length; need(n > 0, 'no themes'); return `${n} entries`; } },
  { name: 'measurements', when: 'changed', inputs: ['tools/game-data/catalog/texture-catalog.json', 'updateforclaude/research/map-lessons/texture-tags.jsonl'], outputs: ['dataset-props-measured.jsonl', 'model-norms.json', 'map-measures.json', 'ground-material-coverage.json'], test: ['measure-more.mjs', '--test'], cmd: ['measure-more.mjs'], check: (_, since) => { fresh('dataset-props-measured.jsonl', since); const detail = describeWork(_); need(/undocumented fields: none/.test(_), 'a measured field has no description in metrics.mjs'); fresh('model-norms.json', since); return detail; } },
  { name: 'build trial kits', when: 'changed', inputs: ['updateforclaude/research/map-lessons/dataset-props.jsonl', 'updateforclaude/research/map-lessons/dataset-props-measured.jsonl', 'updateforclaude/research/map-lessons/map-themes.json', 'updateforclaude/research/map-lessons/kits-trial/theme-vision.jsonl'], outputs: ['kits-trial/kits.json'], cmd: ['kits.mjs', 'build'], check: (out, since) => {
    const result = JSON.parse(out.trim());
    need(Number.isInteger(result.kits) && result.kits > 0, 'no kits built');
    fresh('kits-trial/kits.json', since);
    need(readJson('kits-trial/kits.json').kits.length === result.kits, 'kit count missing or mismatched');
    return result.kits + ' trial kits';
  } },
  { name: 'fit check of our trial map', when: 'changed', inputs: ['updateforclaude/research/map-lessons/dataset-props-measured.jsonl', 'updateforclaude/research/map-lessons/model-norms.json'], cmd: ['metrics.mjs', 'check', 'ours_mb-labfps'], check: (out) => { const r = JSON.parse(out.slice(out.indexOf('{'))); need(r.compared > 0, 'nothing compared'); return `${r.flagged} of ${r.compared} props unlike other maps (warnings)`; } },
  { name: 'object pictures seen by local AI', when: 'always', cmd: ['look.mjs', 'models', '--limit', '40'], check: describeWork },
  { name: 'map pictures seen by local AI', when: 'always', cmd: ['look.mjs', 'maps', '--limit', '15'], check: describeWork },
  { name: 'object uses from chat bridge', when: 'always', cmd: ['look.mjs', '--bridge', '--batches', '3'], check: describeWork },
  { name: 'kit reviews from chat bridge', when: 'always', before: ensureKitReviewerIdle,
    cmd: ['kit-chain.mjs', '--batches', '3'], check: (out, since) => {
      fresh('KIT-AI-REVIEWS.md', since);
      const detail = describeWork(out);
      return detail + '; ' + lines('kit-ai-reviews.jsonl') + ' journal entries';
    } },
  { name: 'what the local AI sees: owner accuracy', when: 'always', cmd: ['look.mjs', 'report'], check: (out, since) => { fresh('LOOKS-REPORT.md', since); fresh('LOOKS-RESULT-STATUS.json', since); return describePictureAccuracy(out); } },
  { name: 'texture picture tags', when: 'always', cmd: ['tag-textures.mjs', '--no-name', '--limit', '100'], check: describeWork },
  { name: 'texture uses from chat bridge', when: 'always', cmd: ['tag-textures.mjs', '--bridge', '--batches', '3'], check: describeWork },
];

const stopped = () => isStopped(HERE);
const node = args => guardedCommand(process.execPath, args, { cwd: HERE, stopped });

// one cycle; run and now are replaceable so the runner itself can be tested
export async function cycle(steps, { changed, previous = {}, run = node, now = Date.now, onStep = () => {}, wait = () => true, cancelled = () => false }) {
  const results = {};
  for (const s of steps) {
    const last = previous[s.name];
    const age = now() - Date.parse(last?.at);
    if (s.when === 'weekly' && last?.result === 'PASS' && age >= 0 && age < WEEK) { results[s.name] = last; continue; }
    if (s.when === 'changed' && !changed && previous[s.name]?.result === 'PASS') { results[s.name] = previous[s.name]; continue; }
    if (cancelled() || await wait() === false || cancelled()) break;
    onStep(s.name);
    const since = now(); let result = 'PASS', detail = '';
    try {
      if (s.test) { const t = await run(s.test); need(t.ok, 'self test failed: ' + t.out.slice(-200)); }
      need(!cancelled(), 'STOP requested');
      await s.before?.();
      need(!cancelled(), 'STOP requested');
      if (s.action) detail = await s.action();
      else {
        const r = await run(s.cmd);
        const output = r.out.trim();
        need(r.ok, 'exit error: ' + (s.name === 'required local models' ? output.replace(/\r?\n/g, '; ') : output.slice(-300)));
        detail = s.check(r.out, since);
      }
      need(!cancelled(), 'STOP requested');
    } catch (e) { result = 'FAIL'; detail = e.message.slice(0, 400); }
    results[s.name] = { result, detail, at: new Date(now()).toISOString(), minutes: +((now() - since) / 60000).toFixed(1) };
  }
  return results;
}

function write(results, running) {
  atomicWrite(STATUS, JSON.stringify({ updated: new Date().toISOString(), running, steps: results }, null, 1));
  const rows = Object.entries(results).map(([n, r]) => `| ${n} | ${r.result} | ${String(r.detail).replace(/\|/g, '/').replace(/\s+/g, ' ')} | ${r.at.slice(0, 16)} |`);
  atomicWrite(path.join(L, 'RUN-STATUS.md'), `# Local pipeline status\n\nUpdated ${new Date().toISOString().slice(0, 16)} UTC. ${running ? 'Now running: ' + running : 'Idle.'}\nPASS means the step ran and its own check held; it does not mean the maps were played.\n\n| step | result | detail | when |\n|---|---|---|---|\n${rows.join('\n')}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--test')) {
    const steps = [
      { name: 'good', when: 'always', cmd: ['a'], check: () => 'fine' },
      { name: 'bad check', when: 'always', cmd: ['a'], check: () => need(false, 'numbers wrong') },
      { name: 'bad test', when: 'always', test: ['t'], cmd: ['a'], check: () => 'never' },
      { name: 'kept', when: 'changed', cmd: ['a'], check: () => 'rerun' },
    ];
    const r = await cycle(steps, { changed: false, previous: { kept: { result: 'PASS', detail: 'old' } }, run: (a) => ({ ok: a[0] !== 't', out: '' }) });
    const again = await cycle([steps[3]], { changed: false, previous: { kept: { result: 'FAIL', detail: 'old' } }, run: () => ({ ok: true, out: '' }) });
    const ok = r.good.result === 'PASS' && r['bad check'].detail === 'numbers wrong' && r['bad test'].result === 'FAIL' && r.kept.detail === 'old' && again.kept.detail === 'rerun';
    console.log(ok ? 'PASS runner self test' : 'FAIL ' + JSON.stringify(r)); process.exit(ok ? 0 : 1);
  }
  const release = !stopped() && !legacyRunner(LOCK) && await acquireLock(LOCK);
  process.send?.({ acquired: Boolean(release) });
  if (!release) { console.log('runner already active or STOP requested'); process.exit(0); }
  try {
    try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
    let previous = {}, previousInputs = {};
    try {
      const lastExam = JSON.parse(fs.readFileSync(STATUS, 'utf8')).steps[EXAM_STEP];
      if (lastExam && fs.existsSync(path.join(L, 'LOCAL-EXAM.md')) && fs.existsSync(path.join(L, 'local-exam-results.json'))) previous[EXAM_STEP] = lastExam;
    } catch { /* first run or invalid status */ }
    while (!stopped()) {
      const tests = fs.readdirSync(HERE).filter(f => f.endsWith('.test.mjs')).map(f => ({ name: 'tests ' + f, when: 'always', cmd: ['--test', f], check: () => 'passed' }));
      const results = {}, inputs = {};
      let commonInput = '';
      for (const step of [...tests, ...STEPS]) {
        if (stopped()) break;
        const latest = { ...previous, ...results };
        const testFailed = tests.some(test => results[test.name]?.result === 'FAIL');
        const needsLessons = STEPS.indexOf(step) > STEPS.findIndex(s => s.name === 'learn maps');
        const needsMeasured = ['build trial kits', 'fit check of our trial map', 'object pictures seen by local AI', 'what the local AI sees: agreement'].includes(step.name);
        if ((testFailed && STEPS.includes(step)) || (needsLessons && results['learn maps']?.result !== 'PASS') ||
            (needsMeasured && results.measurements?.result !== 'PASS') ||
            (step.name === 'build trial kits' && results.themes?.result !== 'PASS') ||
            (step.name === 'kit reviews from chat bridge' && results['build trial kits']?.result !== 'PASS')) {
          results[step.name] = { result: 'FAIL', detail: 'prerequisite failed', at: new Date().toISOString() };
          continue;
        }
        let changed = false;
        if (step.when === 'changed') {
          commonInput ||= fingerprint([
            ...fs.readdirSync(HERE).filter(f => f.endsWith('.mjs')).map(f => path.join(HERE, f)),
            ...mapNames().sort().map(n => path.join(L, n + '.json')),
            path.join(L, 'rows'),
          ]);
          inputs[step.name] = commonInput + fingerprint((step.inputs ?? []).map(file => path.join(ROOT, file)));
          changed = inputs[step.name] !== previousInputs[step.name] ||
            (step.outputs ?? []).some(file => !fs.existsSync(path.join(L, file)));
        }
        Object.assign(results, await cycle([step], { changed, previous, cancelled: stopped,
          wait: () => waitWhileGame({ stopped }), onStep: n => write(latest, n) }));
        write({ ...previous, ...results }, null);
      }
      write(results, null);
      previousInputs = inputs;
      previous = results;
      const failed = [...tests, ...STEPS].filter(({ name }) => results[name]?.result !== 'PASS').map(({ name }) => name);
      let acc = null; try { acc = readJson('ACCURACY.json'); } catch {}
      appendJournal(path.join(L, 'accuracy-history.jsonl'), { at: new Date().toISOString(), maps: mapNames().length,
        supportedPct: results['second AI scores the statements']?.result === 'PASS' ? acc?.supportedPct ?? null : null,
        sentences: acc?.sentences ?? null, texturesTagged: lines('texture-tags.jsonl'), failed });
      console.log(new Date().toISOString(), failed.length ? 'FAILED: ' + failed.join(', ') : 'all steps passed');
      if (process.argv.includes('--once')) { process.exitCode = failed.length ? 1 : 0; break; }
      for (let seconds = 0; seconds < 1800 && !stopped(); seconds++) await delay(1000);
    }
  } finally { release(); }
}
