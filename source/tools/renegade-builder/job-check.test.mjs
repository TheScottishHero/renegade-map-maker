// job-check.test.mjs: the wrong floors never get built, and an unfinished job is never called done.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wrong, missing } from './job-check.mjs';
import { work } from './ai-build.mjs';

const JOB = 'Make a bunker with two floors underground, an armoury then a store, and save it as ai-b. Draw a picture of it.';

test('wrong floors, wrong bunker and wrong name are stopped', () => {
  assert.match(wrong(JOB, { action: 'levels', name: 'ai-b', rooms: ['control', 'armoury', 'store'] }), /armoury, store/);
  assert.match(wrong(JOB, { action: 'bunker', name: 'ai-b' }), /levels/);
  assert.match(wrong(JOB, { action: 'levels', name: 'ai-b-2', rooms: ['armoury', 'store'] }), /ai-b/);
  assert.equal(wrong(JOB, { action: 'levels', name: 'ai-b', rooms: ['armoury', 'store'] }), null);
});

test('what is left out is listed', () => {
  assert.deepEqual(missing(JOB, [{ action: 'levels', name: 'ai-b' }]), ['draw the picture']);
});

test('done is refused until the job is complete, and says NOT DONE if it never is', async () => {
  const done = { action: 'done', summary: 'all good' };
  const steps = [{ action: 'levels', name: 'ai-b', rooms: ['armoury', 'store'] }, done, { action: 'picture', preset: 'ai-b' }, done], ran = [], said = [];
  const a = await work(JOB, async () => steps.shift(), (argv) => { ran.push(argv[0]); return 'ok'; }, (t) => said.push(t));
  assert.equal(a.finished, true);
  assert.deepEqual(ran, ['bunker-floors.mjs', 'preset-view.mjs']);
  const b = await work(JOB, async () => done, () => 'ok', (t) => said.push(t));
  assert.equal(b.finished, false);
  assert.match(said.at(-1), /NOT DONE: make ai-b, draw the picture/);
});

test('a bad reply is asked again and never crashes the job', async () => {
  const { ask, readStep } = await import('./ai-build.mjs');
  assert.deepEqual(readStep('sure: {"action":"refresh"}'), { action: 'refresh' });
  const replies = ['', '{"action":"refresh"}'];
  assert.deepEqual(await ask('h', [], async () => ({ json: async () => ({ message: { content: replies.shift() } }) })), { action: 'refresh' });
  assert.equal((await ask('h', [], async () => { throw new Error('down'); })).action, 'unreadable');
});

test('a finished job stops itself, and a name that was only drawn is not made', async () => {
  const steps = [{ action: 'place', name: 'ai-d', place: 'fuel depot' }, { action: 'picture', preset: 'ai-d' }, { action: 'apply-preset' }];
  const r = await work('Make a fuel depot and save it as ai-d. Draw a picture of it.', async () => steps.shift(), () => 'ok', () => {});
  assert.ok(r.finished && steps.length === 1);
  assert.deepEqual(missing(JOB, [{ action: 'picture', preset: 'ai-b' }]), ['make ai-b']);
});

test('landmarks a job only uses are not things to make', () => {
  const job = 'Make a new snow map, save as ai-heights-9, with landmarks ai-high-road and ai-high-ledge, build the map and run the checks';
  assert.deepEqual(missing(job, [{ action: 'map', name: 'ai-heights-9' }, { action: 'buildmap' }, { action: 'checks' }]), []);
  assert.deepEqual(missing('Save a new landmark as ai-brand-new-thing', []), ['make ai-brand-new-thing']);
});

test('a map the job copies from is not a thing to make, and a new map needs the real checks', () => {
  const job = 'Add the key card bunkers to the map ai-ridge-6 and save it as ai-x-cards, build the map and report the checks.';
  const made = [{ action: 'keycards', from: 'ai-ridge-6', name: 'ai-x-cards' }, { action: 'buildmap', name: 'ai-x-cards' }];
  assert.deepEqual(missing(job, [...made, { action: 'checks' }]), []);
  assert.deepEqual(missing(job, [...made, { action: 'report' }]), ['report the checks']);
  assert.deepEqual(missing('From ai-base make a map, save it as ai-y', [{ action: 'map', name: 'ai-y' }]), []);
});

test('presets a job puts on a map, and a design it is asked to delete, are not things to make', () => {
  assert.deepEqual(missing('Make a test map saved as ai-t holding the presets ai-bunker-command and ai-bunker-store', [{ action: 'testmap', name: 'ai-t' }]), []);
  assert.deepEqual(missing('On a copy of the map ai-ridge-6 put the preset ai-bunker-command on the west side, save it as ai-d', [{ action: 'design', name: 'ai-d' }]), []);
  assert.deepEqual(missing('Delete the map ai-ridge-6.', []), []);
});

test('an asked attack check is not skipped, and a map only worked on is not one to make', () => {
  assert.deepEqual(missing('make a desert map, save it as ai-t, and check both sides can be attacked', [{ action: 'map', name: 'ai-t' }]), ['check the bases can be attacked']);
  assert.deepEqual(missing('move the GDI power plant further back on ai-ridge-6', []), []);
  assert.deepEqual(missing('put ai-fuel-depot and ai-bunker-store on a test map, save it as ai-t', [{ action: 'testmap', name: 'ai-t' }]), []);
});

test('"tell me what the checks say" needs the checks read', () => {
  const job = 'put ai-a on a test map, save it as ai-t, build the map and tell me what the checks say';
  const made = [{ action: 'testmap', name: 'ai-t' }, { action: 'buildmap', name: 'ai-t' }];
  assert.deepEqual(missing(job, made), ['report the checks']);
  assert.deepEqual(missing(job, [...made, { action: 'report' }]), []);
});
