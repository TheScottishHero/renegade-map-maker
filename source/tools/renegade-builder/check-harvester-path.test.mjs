import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { vehicleGroundClearance } from './harvester-path.mjs';

test('short Tiberium route length is not treated as a blocked route', () => {
  const route = [[0, 0, 0], [20, 0, 0]];
  const { first, worst } = vehicleGroundClearance(route, () => 0);
  assert.equal(first, null);
  assert.equal(worst, 0.5);
  assert.doesNotMatch(readFileSync(new URL('./check-harvester-path.mjs', import.meta.url), 'utf8'), /route stops short of the field/);
});

test('folder input without route evidence fails cleanly instead of treating the folder as a file', t => {
  const dir = mkdtempSync(join(tmpdir(), 'harvester-check-')); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = join(dirname(fileURLToPath(import.meta.url)), 'check-harvester-path.mjs');
  const result = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  assert.equal(result.status, 8);
  assert.match(result.stderr, /has no routes\.json/);
  assert.doesNotMatch(result.stderr, /EISDIR|at file:/);
});

test('built terrain-oriented W3D is accepted as the folder terrain artifact', t => {
  const dir = mkdtempSync(join(tmpdir(), 'harvester-check-terrain-')); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = join(dirname(fileURLToPath(import.meta.url)), 'check-harvester-path.mjs');
  writeFileSync(join(dir, 'terrain-oriented.w3d'), '');
  writeFileSync(join(dir, 'routes.json'), '[]');
  const result = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  assert.doesNotMatch(result.stderr, /EISDIR|has no C&C/);
});
