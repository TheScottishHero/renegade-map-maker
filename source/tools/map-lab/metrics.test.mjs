import test from 'node:test'; import assert from 'node:assert';
import { norms, check, undocumented, PROP_FIELDS, doc } from './metrics.mjs';
const row = (o) => ({ map: 'a', model: 'm', where: 'outdoors', floorGapM: 0, slopeDeg: 5, headroomM: null, size: { w: 1, l: 1, h: 2 }, ...o });
const n = norms([1, 2, 3, 4, 5].map((i) => row({ map: i % 2 ? 'a' : 'b' }))).m;
test('one map alone sets no rule', () => assert.deepEqual(check(row({ floorGapM: 4 }), norms([1, 2, 3, 4, 5].map(() => row({}))).m), []));

test('usual placement is not flagged', () => assert.deepEqual(check(row({}), n), []));
test('floating, indoors, steep and too tall are flagged', () => {
  assert.equal(check(row({ floorGapM: 4 }), n).length, 1);
  assert.equal(check(row({ where: 'indoors' }), n).length, 1);
  assert.equal(check(row({ slopeDeg: 40 }), n).length, 1);
  assert.equal(check(row({ headroomM: 1 }), n).length, 1);
});
test('our own maps do not set the usual values, and 5 placements are needed', () => {
  assert.deepEqual(norms([1, 2, 3, 4, 5].map(() => row({ map: 'ours_x' }))), {});
  assert.deepEqual(norms([row({})]), {});
});
test('a field without a description is reported', () => {
  assert.deepEqual(undocumented({ model: 'm', widthM: 3, mystery: 1 }), ['mystery']);
  for (const k of Object.keys(PROP_FIELDS)) assert.ok(doc().includes(`| ${k} |`));
});
