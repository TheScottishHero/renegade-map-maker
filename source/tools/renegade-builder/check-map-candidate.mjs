// Read-only receipt for the local model's exact design and packaged map.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const builder = dirname(fileURLToPath(import.meta.url));
const root = resolve(builder, '../..');
const [name, filename] = process.argv.slice(2);
if (!/^[a-z0-9_-]+$/i.test(name ?? '') || !/\.mix$/i.test(filename ?? '')) {
  throw new Error('Expected <design stem> <path to packaged .mix>');
}

function projectFile(path) {
  const absolute = realpathSync(path);
  const pathFromRoot = relative(root, absolute);
  if (!pathFromRoot || isAbsolute(pathFromRoot) || /^\.\.(?:[\\/]|$)/.test(pathFromRoot)) {
    throw new Error('The audit inputs must be inside the Renegade project');
  }
  return { absolute, path: pathFromRoot.split('\\').join('/'), data: readFileSync(absolute) };
}

const design = projectFile(join(builder, 'designs', name + '.design.json'));
const packageFile = projectFile(resolve(builder, filename));
const parsed = JSON.parse(design.data.toString('utf8').replace(/^\uFEFF/, ''));
const sha256 = ({ data }) => createHash('sha256').update(data).digest('hex');
const packagePath = packageFile.absolute;

function check(id, script, args, { expected, reportCode } = {}) {
  const result = spawnSync(process.execPath, [join(builder, script), ...args], {
    cwd: builder, encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 8e6,
  });
  const stdout = (result.stdout || '').trim();
  const stderr = (result.stderr || result.error?.message || '').trim();
  const output = stdout.split(/\r?\n/);
  const summary = [
    ...output.filter(line => /=>|broken$|underside|leaks:|overlap|seam pairs|lid vertices|\bobjects, \d+ flagged\b|^MODELS/i.test(line)).slice(0, 18),
    ...(output.length ? [output.at(-1)] : []),
    ...(stderr ? [stderr.slice(-500)] : []),
  ];
  const status = result.status === 0 && (!expected || expected(stdout))
    ? 'pass'
    : reportCode !== undefined && result.status === reportCode
      ? 'review'
      : 'fail';
  return { id, status, exitCode: result.status, evidence: [...new Set(summary)] };
}

const checks = [
  check('design', 'design-check.mjs', [design.absolute], { expected: text => /=> 0 errors\b/.test(text) }),
  check('package-chunks', 'verify-chunks.mjs', [packagePath]),
  check('script-links', 'check-scripts.mjs', [packagePath], { expected: text => /\b\d+ linked, 0 broken$/.test(text.trim()) }),
];
if (parsed.terrain?.tunnels?.length) {
  checks.push(
    check('tunnel-floor', 'check-tunnel-floor-volume.mjs', [name, packagePath, '--strict']),
    check('tunnel-surfaces', 'check-tunnel-surface-overlap.mjs', [packagePath, '--strict']),
    check('tunnel-faces', 'find-tunnel-leaks.mjs', [name, packagePath, 'front', '--strict-decks'], {
      expected: text => {
        const counts = [...text.matchAll(/leaks: sides (\d+), floor (\d+), roof (\d+)/g)];
        return counts.length > 0 && counts.every(([, side, floor, roof]) => +side + +floor + +roof === 0);
      },
    }),
    check('lid-flushness', 'find-flush.mjs', [name, '0.25'], { reportCode: 6 }),
  );
}
if (parsed.terrain) {
  if (Array.isArray(parsed.tiberium)) checks.push(check('wreck-and-effect-clearance', 'check-models.mjs', [name]));
  checks.push(
    check('object-footprint-review', 'check-visual-placement.mjs', [name, '-q'], { reportCode: 7 }),
    check('texture-seams', 'find-texture-seams.mjs', [name, '0.6'], { reportCode: 5 }),
  );
}
const failed = checks.some(result => result.status === 'fail');
console.log(JSON.stringify({
  status: failed ? 'failed' : 'build checked',
  design: { path: design.path, sha256: sha256(design) },
  package: { path: packageFile.path, sha256: sha256(packageFile) },
  checks,
  gameplay: 'pending',
}, null, 2));
if (failed) process.exitCode = 2;
