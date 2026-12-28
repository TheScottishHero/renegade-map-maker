import test from 'node:test'; import assert from 'node:assert';
import { parse } from './chain.mjs'; import { problem } from './doctor.mjs';

test('answers need an asked id and every required field, once each', () => {
  const a = { id: 'x', ideas: [1] };
  assert.deepEqual(parse(JSON.stringify([a, a, { id: 'y' }, { id: 'zz', ideas: [] }]), new Set(['x', 'y']), ['ideas']), [a]);
});
test('a problem needs five items and more than a quarter bad', () => {
  assert.equal(problem(['f', 'f'], (x) => x === 'f'), null);
  assert.equal(problem(['f', 'o', 'o', 'o', 'o'], (x) => x === 'f'), null);
  assert.equal(problem(['f', 'f', 'o', 'o', 'o'], (x) => x === 'f').rate, 40);
});
