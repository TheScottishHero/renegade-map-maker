import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exam, question } from './local-exam.mjs';
import { acquireLock, atomicWrite, guardedFetch, isStopped } from './pipeline-io.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const lessons = path.resolve(here, '../../updateforclaude/research/map-lessons');
const report = path.join(lessons, 'LOCAL-EXAM.md');
const stopped = () => isStopped(here);
const safe = model => !model.remote_host && !model.remote_model && !/:cloud$|^\d+\.\d+\.\d+\.\d+/i.test(model.name);

export function tally(rows, task, split, variant) {
  const selected = rows.filter(r => r.task === task && r.split === split && r.variant === variant && !r.skipped);
  return { right: selected.filter(r => r.correct).length, total: selected.length, errors: selected.filter(r => r.error).length };
}

export function wins(challenger, incumbent) {
  return challenger.total > 0 && challenger.total === incumbent.total && !challenger.errors && !incumbent.errors && challenger.right > incumbent.right;
}

export function heldOutGain(rows, task) {
  const expected = exam.filter(item => item.task === task && item.split === 'holdout').map(item => item.id).sort();
  const variants = ['baseline', 'candidate'];
  for (const variant of variants) {
    const ids = rows.filter(row => row.task === task && row.split === 'holdout' && row.variant === variant
      && !row.skipped && typeof row.correct === 'boolean').map(row => row.id).sort();
    if (ids.length !== expected.length || ids.some((id, index) => id !== expected[index])) return null;
  }
  const [baseline, candidate] = variants.map(variant => tally(rows, task, 'holdout', variant));
  return wins(candidate, baseline) ? { baseline, candidate } : null;
}

async function json(url, body) {
  const response = await guardedFetch(url, {
    signal: AbortSignal.timeout(body ? 45000 : 10000),
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  }, stopped);
  if (!response.ok) throw Error('HTTP ' + response.status + ': ' + (await response.text()).slice(0, 120));
  return response.json();
}

export async function hosted(name, host, done, { request = json, shouldStop = stopped } = {}) {
  let installed;
  try { installed = (await request(host.url + '/api/tags')).models.filter(safe); }
  catch (error) { done({ host: name, error: error.message }); return; }
  for (const model of installed.sort((a, b) => a.size - b.size)) {
    const rows = [];
    let vision;
    try {
      const info = await request(host.url + '/api/show', { model: model.name });
      if (!Array.isArray(info.capabilities)) throw Error('no capability list');
      vision = info.capabilities.includes('vision');
    } catch (error) { done({ host: name, model: model.name, error: error.message }); continue; }
    const timeouts = new Map();
    for (const split of ['tune', 'holdout']) for (const item of exam.filter(q => q.split === split)) {
      for (const variant of ['baseline', 'candidate']) {
        if (shouldStop()) throw Error('STOP requested');
        const { labels, images, prompt } = question(item, variant === 'candidate');
        const row = { id: item.id, task: item.task, split, variant };
        rows.push(row);
        if (images && !vision) { row.skipped = true; continue; }
        const failures = timeouts.get(item.task) ?? 0;
        if (failures >= 2) { row.error = 'unmeasured after two consecutive timeouts on this task'; continue; }
        const started = performance.now();
        try {
          const { response } = await request(host.url + '/api/generate', {
            model: model.name, stream: false, think: false, keep_alive: '30s',
            prompt: prompt + '\nReturn a JSON object with one field named answer. Allowed answers: ' + labels.join(', '),
            format: { type: 'object', required: ['answer'], properties: { answer: { type: 'string', enum: labels } } },
            options: { temperature: 0, seed: 42, num_predict: 96, num_ctx: 4096 },
            ...(images && { images: images.map(p => p.toString('base64')) }),
          });
          row.answer = JSON.parse(response).answer;
          if (!labels.includes(row.answer)) throw Error('invalid answer');
          row.correct = row.answer === item.answer;
          timeouts.delete(item.task);
        } catch (error) {
          row.error = error.message;
          timeouts.set(item.task, error.name === 'TimeoutError' ? failures + 1 : 0);
        }
        row.ms = Math.round(performance.now() - started);
      }
    }
    done({ host: name, model: model.name, digest: model.digest, rows });
  }
  for (const model of host.needed.filter(n => !installed.some(m => m.name === n))) done({ host: name, model, error: 'configured model missing' });
}

export function markdown(results, at, running = false) {
  const tasks = ['picture', 'texture', 'kit', 'tool'];
  const cell = (rows, task) => ['baseline', 'candidate'].map(variant => {
    const t = tally(rows, task, 'holdout', variant);
    return t.total ? t.right + '/' + t.total : 'n/a';
  }).join(' → ');
  const lines = results.map(r => {
    if (r.error) return '| ' + r.host + ' | ' + (r.model ?? 'inventory') + ' | — | — | — | — | — | ' + r.error.replace(/[\r\n|]+/g, ' ') + ' |';
    const seconds = ['baseline', 'candidate'].map(variant => {
      const durations = r.rows.filter(q => q.split === 'holdout' && q.variant === variant && Number.isFinite(q.ms) && !q.error);
      return durations.length ? (durations.reduce((sum, q) => sum + q.ms, 0) / durations.length / 1000).toFixed(2) : '—';
    }).join(' → ');
    return '| ' + [r.host, r.model, ...tasks.map(task => cell(r.rows, task)), seconds, r.rows.filter(q => q.error).length].join(' | ') + ' |';
  });
  const gains = results.flatMap(row => row.rows ? tasks.flatMap(task => {
    const gain = heldOutGain(row.rows, task);
    return gain ? [`- ${row.host} / ${row.model}, ${task} improved from ${gain.baseline.right} to ${gain.candidate.right} of ${gain.candidate.total}.`] : [];
  }) : []);
  return ['# Fixed local AI exam', '', 'Updated ' + at + (running ? ' (in progress)' : ''),
    '', 'Held-out correct/eligible cases, baseline → candidate. Errors count as wrong. n/a means the installed model lacks vision. Mean seconds are shown per variant for completed held-out requests, including model loading and request time.',
    '', 'Kit items use owner play-test decisions applied to proposed verdicts. The trial kit file has no signed verdicts. VISION-COMPARE.md keeps the historical filename-based 35-image run.',
    '', '| Host | Model | Picture | Texture | Kit contradiction | Map tool | Mean seconds | Errors |',
    '|---|---|---:|---:|---:|---:|---:|---|', ...lines, '',
    '## Complete held-out gains', '', ...(gains.length ? gains : ['No complete paired gains recorded.']), '',
    'These comparisons test the exam variants. Production defaults require a paired check of the production task.', ''].join('\n');
}

async function main() {
  const release = await acquireLock(report);
  if (!release) throw Error('local exam already running');
  try {
    const { hosts } = JSON.parse(fs.readFileSync(new URL('../local-ai/models.json', import.meta.url)));
    const results = [];
    function publish(running) {
      const at = new Date().toISOString();
      const errors = results.reduce((n, r) => n + (r.error ? 1 : r.rows.filter(q => q.error).length), 0);
      const ordered = [...results].sort((a, b) => a.host.localeCompare(b.host) || (a.model ?? '').localeCompare(b.model ?? ''));
      atomicWrite(report, markdown(ordered, at, running));
      atomicWrite(path.join(lessons, 'local-exam-results.json'), JSON.stringify({ at, errors, running, results: ordered }, null, 2) + '\n');
      return errors;
    }
    const jobs = await Promise.allSettled(Object.entries(hosts).map(([name, host]) => hosted(name, host, row => {
      results.push(row);
      publish(true);
      console.log(row.host, row.model ?? 'inventory', row.error ?? 'scored');
    })));
    for (const [i, job] of jobs.entries()) if (job.status === 'rejected') results.push({ host: Object.keys(hosts)[i], error: job.reason.message });
    const errors = publish(false);
    console.log(results.filter(r => r.rows).length + ' host/model scores, ' + errors + ' errors; see LOCAL-EXAM.md');
    if (errors || !results.some(r => r.rows)) process.exitCode = 1;
  } finally { release(); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
