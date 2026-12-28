import { KIT_ROOT } from './kit-root.mjs';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = (KIT_ROOT);
const qa = join(root, 'updateforclaude/research/qa');
const hub = 'http://127.0.0.1:8790/api';
const read = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
const checkpoint = /^((?:gdi|nod)\/[0-9]+-[a-zA-Z0-9_-]+\.png)$/;
export async function syncTargetedReviews() {
  const candidates = readdirSync(qa, { withFileTypes: true })
    .filter(dir => dir.isDirectory() && /^[a-zA-Z0-9_-]+$/.test(dir.name))
    .map(dir => ({
      tag: dir.name,
      evidence: join(qa, dir.name, 'targeted-evidence.json'),
      report: join(qa, dir.name, 'report.md'),
      receipt: join(qa, dir.name, 'local-review-receipt.json')
    }))
    .filter(run => !existsSync(run.receipt) && existsSync(run.report) && existsSync(run.evidence) &&
      statSync(run.evidence).mtimeMs <= statSync(run.report).mtimeMs &&
      Date.now() - statSync(run.report).mtimeMs < 48 * 3600e3)
    .sort((a, b) => statSync(a.report).mtimeMs - statSync(b.report).mtimeMs)
    .slice(0, 2);
  if (!candidates.length) return;
  const response = await fetch(hub + '/boards', { signal: AbortSignal.timeout(4000) });
  if (!response.ok) throw new Error('Hub boards unavailable: ' + response.status);
  const boards = await response.json();
  for (const run of candidates) {
    const title = 'Targeted QA evidence ' + run.tag;
    const existing = boards.find(board => board.title === title);
    if (existing) {
      writeFileSync(run.receipt, JSON.stringify(existing, null, 2), { flag: 'wx' });
      continue;
    }
    let data;
    try { data = JSON.parse(read(run.evidence)); } catch (error) {
      console.error('Targeted QA invalid manifest ' + run.tag + ': ' + error.message);
      continue;
    }
    if (!Array.isArray(data)) continue;
    const rel = 'updateforclaude/research/qa/' + run.tag;
    const frames = [];
    for (const entry of data) {
      if (!entry || !Array.isArray(entry.screenshots)) continue;
      const paths = entry.screenshots.filter(path => typeof path === 'string' && checkpoint.test(path) &&
        path.startsWith(entry.team + '/') && existsSync(join(qa, run.tag, path)));
      const sample = paths.find(path => /-junction\.png$/.test(path)) || paths[0];
      if (sample) frames.push(rel + '/' + sample);
    }
    const id = 'REV-' + (10000 + createHash('sha256').update(title).digest().readUInt32LE(0) % 90000);
    const text = [
      id + ' [big] Read ' + rel + '/report.md first, then targeted-evidence.json and the team drive logs in that folder. If qa-timing.json exists, cite the slowest stage and one measured duration. Compare only equivalent runs. A retry increases capture time and does not indicate a slower builder.',
      frames.length ? 'Use look_image on these gameplay checkpoints: ' + frames.join(' and ') + '.' :
        'No usable screenshot was listed. Diagnose the capture from the logs and mark visuals unverified.',
      'Check for menu or gameplay, actual team and intended map feature. Treat the folder team as a request, not proof. If identity or viewpoint is unclear, say so.',
      'Record the first failing stage and one smallest change or recapture to validate it. Give the exact existing plan, team or checkpoint to rerun. Look in VERIFY-LEDGER.md and fixes/fixbook.md for related work first.',
      'Output rule: source must be "' + rel + '/report.md" and evidence must quote one exact line. Cite the frame paths separately. Keep unverified observations out of the verified ledger. Report only.'
    ].join(' ');
    const result = await fetch(hub + '/board', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, text, from: 'autopilot' }), signal: AbortSignal.timeout(4000) });
    if (!result.ok) throw new Error('Could not queue ' + run.tag + ': ' + result.status);
    writeFileSync(run.receipt, JSON.stringify(await result.json(), null, 2), { flag: 'wx' });
  }
}
