import test from 'node:test';
import assert from 'node:assert/strict';
import { chunk } from './lsd-gen.mjs';
import { collisions } from './id-collision-check.mjs';
import { writeMix } from './mix-lib.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const record = id => chunk(0xdc2f95, Buffer.from([0, 4, id, 0, 0, 0]));
const entries = ids => [{ name: 'level.lsd', data: chunk(0x100101, ids.map(record), true) }];
test('duplicate static IDs fail and unique IDs pass', () => {
  assert.equal(collisions(entries([7, 7])).length, 1);
  assert.equal(collisions(entries([7, 8])).length, 0);
});
test('CLI exits 1 for duplicate and 0 for unique fixture', () => {
  const dir = mkdtempSync(join(import.meta.dirname, 'id-collision-fixture-'));
  try {
    for (const [ids, expected] of [[[7, 7], 1], [[7, 8], 0]]) {
      const file = join(dir, `${expected}.mix`);
      writeMix(file, entries(ids));
      const run = spawnSync(process.execPath, [join(import.meta.dirname, 'id-collision-check.mjs'), file], { encoding: 'utf8' });
      assert.equal(run.status, expected, run.stderr);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
export { entries };
