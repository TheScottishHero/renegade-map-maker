import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runBuilderTests } from './run-tests.mjs';

test('builder test command runs builder and QA tests and leaves snapshots out of discovery', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'renegade-tests-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const folder of ['qa', 'flat-map-originals-20261203']) mkdirSync(join(cwd, folder));

  writeFileSync(join(cwd, 'builder.test.mjs'), "import test from 'node:test'; test('builder fixture', () => {});");
  const qaTest = join(cwd, 'qa', 'qa.test.mjs');
  writeFileSync(qaTest, "import test from 'node:test'; test('QA fixture', () => {});");
  writeFileSync(join(cwd, 'flat-map-originals-20261203', 'old.test.mjs'), "import './missing.mjs';");

  const passed = runBuilderTests({ cwd, stdio: 'pipe' });
  assert.equal(passed.status, 0, passed.stdout + passed.stderr);
  assert.match(passed.stdout, /builder fixture/);
  assert.match(passed.stdout, /QA fixture/);

  writeFileSync(qaTest, "throw new Error('QA failure fixture');");
  const failed = runBuilderTests({ cwd, stdio: 'pipe' });
  assert.equal(failed.status, 1);
  assert.match(failed.stdout + failed.stderr, /QA failure fixture/);
});
