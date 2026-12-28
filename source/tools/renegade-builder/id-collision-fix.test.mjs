import test from 'node:test';
import assert from 'node:assert/strict';
import { chunk } from './lsd-gen.mjs';
import { collisions } from './id-collision-check.mjs';
import { fixEntries } from './id-collision-fix.mjs';
const entries = ids => [{ name: 'level.lsd', data: chunk(0x100101, ids.map(id => chunk(0xdc2f95, Buffer.from([0, 4, id, 0, 0, 0]))), true) }];

test('fix keeps first ID and changes only duplicate bytes', () => {
  const source = entries([7, 7, 8]);
  const { entries: fixed, changed } = fixEntries(source);
  assert.equal(changed, 1);
  assert.equal(collisions(fixed).length, 0);
  const before = source[0].data, after = fixed[0].data;
  const differences = [...before.keys()].filter(i => before[i] !== after[i]);
  assert.ok(differences.length > 0 && differences.every(i => i >= 32 && i < 36));
  assert.equal(before.readUInt32LE(18), after.readUInt32LE(18));
});
