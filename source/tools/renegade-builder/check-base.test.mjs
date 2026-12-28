import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./check-base.mjs', import.meta.url));
const baseline = fileURLToPath(new URL('./check-base-baseline.json', import.meta.url));

test('check-base accepts a build output folder and reads its build-log.txt', t => {
  const dir = mkdtempSync(join(tmpdir(), 'base-check-')); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const counts = JSON.parse(readFileSync(baseline, 'utf8'));
  writeFileSync(join(dir, 'build-log.txt'), 'building package objects: ' + Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ') + '\n');
  const output = execFileSync(process.execPath, [script, dir], { encoding: 'utf8' });
  assert.match(output, /base check: 10 buildings, all complete/);
});

test('check-base reports a missing folder log without an EISDIR stack', t => {
  const dir = mkdtempSync(join(tmpdir(), 'base-check-empty-')); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  assert.equal(result.status, 8);
  assert.match(result.stderr, /cannot read build log/);
  assert.doesNotMatch(result.stderr, /EISDIR|at file:/);
});

test('check-base recognizes the build folder contract even when its log is not there yet', t => {
  const dir = mkdtempSync(join(tmpdir(), 'base-check-no-log-')); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  assert.equal(result.status, 8);
  assert.match(result.stderr, /build-log\.txt/);
  assert.doesNotMatch(result.stderr, /EISDIR/);
});
