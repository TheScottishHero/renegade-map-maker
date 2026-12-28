import test from 'node:test';
import assert from 'node:assert/strict';
import { work, runNode } from './ai-build.mjs';
import { wrong, missing } from './job-check.mjs';
import { request, readRun } from './train.mjs';

const job = 'Design these ideas: "a raised guard platform". Make a map with them and save it as ai-t. Build the map and run the checks.';

test('ideas are designed first, and the map is held to what was saved', () => {
  assert.match(wrong(job, { action: 'map', name: 'ai-t', landmarks: [] }, []), /design every idea first/);
  assert.match(wrong(job, { action: 'idea', idea: 'something else' }), /exactly as the job writes it/);
  const made = [{ action: 'idea', idea: 'a raised guard platform', made: 'ai-guard' }];
  assert.equal(wrong(job, { action: 'map', name: 'ai-t', landmarks: ['ai-guard'] }, made), null);
  assert.equal(wrong(job, { action: 'map', name: 'ai-t-2', landmarks: ['ai-guard'] }, made), null);
});

test('a map made again must be built and checked again', () => {
  const steps = [{ action: 'idea', idea: 'a raised guard platform' }, { action: 'map', name: 'ai-t' }, { action: 'buildmap', name: 'ai-t' }, { action: 'checks', name: 'ai-t' }, { action: 'map', name: 'ai-t-2' }];
  assert.deepEqual(missing(job, steps), ['build the map', 'report the checks']);
});

test('a local run goes idea, map, build, checks', async () => {
  const replies = [{ action: 'idea', idea: 'a raised guard platform' }, { action: 'map', name: 'ai-t', landmarks: ['ai-guard'] }, { action: 'buildmap', name: 'ai-t' }, { action: 'checks', name: 'ai-t' }], ran = [];
  const r = await work(job, async () => replies.shift(), (argv) => { ran.push(argv[0]); return argv[0] === 'idea.mjs' ? '  SAVED ai-guard (1 tries)' : 'ok'; }, () => {});
  assert.equal(r.finished, true);
  assert.deepEqual(ran, ['idea.mjs', 'vary-map.mjs', 'proving-ground.mjs', 'run-map-checks.mjs']);
});

test('an idea that cannot be made is said so, and the rest goes on', () => {
  const two = 'Design these ideas: "a raised guard platform", "a river with boats". Make a grass day map with them and save it as ai-t. Build the map and run the checks.';
  const steps = [{ action: 'idea', idea: 'a raised guard platform', made: 'ai-guard' }, { action: 'cannot', idea: 'a river with boats', why: 'no water' }];
  assert.equal(wrong(two, { action: 'map', name: 'ai-t', theme: 'grass', time: 'day', landmarks: ['ai-guard'] }, steps), null);
  assert.ok(!missing(two, steps).some((m) => m.startsWith('design')));
});

test('a made up request is the same for the same seed and reads back', () => {
  const a = request(42, 'ai-x');
  assert.deepEqual(a, request(42, 'ai-x'));
  assert.ok(a.ideas.length >= 2 && a.job.includes('save it as ai-x'));
  const got = readRun('  SAVED ai-a (1 tries)\n  MAP CHECKS: PASS\nDONE: all', a);
  assert.deepEqual([got.finished, got.checks, got.saved], [true, 'pass', ['ai-a']]);
});

test('failed checks are a failed step, whatever the exit code says', () => {
  assert.match(runNode(['x'], () => ({ status: 0, stdout: 'MAP CHECKS: FAIL', stderr: '' })), /^failed:/);
});
