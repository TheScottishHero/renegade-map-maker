import test from 'node:test';
import assert from 'node:assert/strict';
import { basename } from 'node:path';
import { checkBuildMetrics } from './check-build-metrics.mjs';

test('post-build check uses an exclusive ours breakdown and reports warnings', () => {
  const calls = [];
  const expected = { map: 'ours_test-v1', props: 3, compared: 3, flagged: 1 };
  const result = checkBuildMetrics('out/test-v1/C&C_Peniswar.mix', {
    reserve: dir => assert.equal(basename(dir), expected.map),
    run: (_, [script, ...args]) => {
      calls.push(basename(script));
      if (basename(script) === 'metrics.mjs') assert.deepEqual(args, ['check', expected.map]);
      return JSON.stringify(expected);
    },
  });
  assert.deepEqual(calls, ['mix-inspect.mjs', 'learn-maps.mjs', 'measure-more.mjs', 'metrics.mjs']);
  assert.deepEqual(result, expected);
  assert.throws(() => checkBuildMetrics('out/test-v1/C&C_Peniswar.mix', {
    reserve: () => { throw Error('exists'); },
    run: () => assert.fail('must preserve the existing breakdown'),
  }), /exists/);
});
