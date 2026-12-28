import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const text = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '');

function phase(problem, report) {
  if (/build checks failed|build package failed/i.test(report) || /build error/i.test(problem)) return 'build';
  if (/launch failed/i.test(report)) return 'launch';
  if (/runner error/.test(problem)) return 'runner';
  if (/no pictures|targeted route evidence|picture checks flag|capture has no usable frames/i.test(problem)) return 'capture';
  if (problem === 'none found by the checks') return 'none';
  if (/tunnel|placement|texture seams|lid step|neutrality|sky showing/i.test(problem)) return 'map-check';
  return 'unclassified';
}

const next = {
  build: 'Open the packager error before retrying.',
  launch: 'Read the matching launch log and last recognised screen.',
  runner: 'Check the recorded runner error and script lint.',
  capture: 'Inspect the named gameplay frame and driver log before recapturing.',
  'map-check': 'Compare the exact failed check with the last verified build.',
  unclassified: 'Review the underlying QA report.',
  none: 'none',
};

export function qaFacts(tag) {
  if (!/^ap-[\w-]+$/.test(tag)) throw new Error('Expected an autopilot run tag');
  const source = 'updateforclaude/research/auto/' + tag + '/report.md';
  const rows = text(join(root, source)).split(/\r?\n/).filter(line =>
    /^\| [^|]+ \| \d+ \|/.test(line));
  if (!rows.length) throw new Error('No completed QA table rows: ' + tag);
  return rows.map(evidence => {
    const fields = evidence.split('|').slice(1, -1).map(value => value.trim());
    if (fields.length !== 5) throw new Error('Unexpected QA table format: ' + tag);
    const [map, pictures, problem, rating, ref] = fields;
    const rel = ref.replaceAll('\\', '/');
    const validRef = /^updateforclaude\/research\/qa\/[\w-]+\/report\.md$/.test(rel);
    const reportPath = validRef ? join(root, rel) : null;
    const hasReport = reportPath !== null && existsSync(reportPath);
    const report = hasReport ? text(reportPath) : '';
    const stage = phase(problem, report);
    const timingPath = hasReport ? join(reportPath, '..', 'qa-timing.json') : null;
    let timing = null;
    if (timingPath && existsSync(timingPath)) {
      try { timing = JSON.parse(text(timingPath)); } catch { /* optional timing metadata */ }
    }
    return { source, evidence, map, pictures: Number(pictures), rating, phase: stage,
      nextCheck: next[stage], report: validRef ? rel : null, reportPresent: hasReport, timing,
      visualReview: 'unverified' };
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const tag = process.argv[2];
  const rows = qaFacts(tag);
  const out = join(root, 'updateforclaude/research/auto', tag, 'qa-facts.json');
  const temp = out + '.' + process.pid + '.tmp';
  writeFileSync(temp, JSON.stringify(rows, null, 2) + '\n');
  renameSync(temp, out);
  console.log('QA facts: ' + rows.length + ' rows');
}
