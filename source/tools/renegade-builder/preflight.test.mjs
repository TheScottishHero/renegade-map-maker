import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { drift, verifiedCopy } from './preflight.mjs';

test('a copy is verified and drift sees changes', () => {
  const root = mkdtempSync(join(tmpdir(), 'preflight-')), a = join(root, 'a') + '/', b = join(root, 'b') + '/';
  for (const d of [a, b]) mkdirSync(d);
  writeFileSync(a + 'x.mjs', '1');
  assert.deepEqual(drift(a, b), ['x.mjs']);
  verifiedCopy(a + 'x.mjs', b + 'x.mjs');
  assert.equal(readFileSync(b + 'x.mjs', 'utf8'), '1');
  assert.deepEqual(drift(a, b), []);
  assert.deepEqual(readdirSync(b), ['x.mjs']);
  rmSync(root, { recursive: true });
});
test('a failed copy leaves no file behind', () => {
  const root = mkdtempSync(join(tmpdir(), 'preflight-'));
  assert.throws(() => verifiedCopy(join(root, 'missing'), join(root, 'out')));
  assert.deepEqual(readdirSync(root), []);
  rmSync(root, { recursive: true });
});
