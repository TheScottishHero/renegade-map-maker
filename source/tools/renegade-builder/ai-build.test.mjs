// ai-build.test.mjs: the local AI can run the listed tools and nothing else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { command, work, driver } from './ai-build.mjs';

test('a listed step becomes exactly one program with checked arguments', () => {
  assert.deepEqual(command({ action: 'furnish', mission: 'M01', model: 'l01-f_house', room: 'house', name: 'my-house' }), ['furnish.mjs', 'M01', 'l01-f_house', 'house', 'my-house']);
});

test('anything else is refused', () => {
  for (const step of [{ action: 'delete' }, { action: 'toString' }, { action: 'find', words: ['--review'] }, { action: 'find', words: ['a;b'] }, { action: 'keep', build: '../x' }]) assert.throws(() => command(step), JSON.stringify(step));
});

test('the loop runs steps until done and tells the model what was refused', async () => {
  const steps = [{ action: 'nope' }, { action: 'refresh' }, { action: 'done', summary: 'ok' }], ran = [];
  const r = await work('x', async () => steps.shift(), (argv) => { ran.push(argv[0]); return 'fine'; }, () => {});
  assert.equal(r.finished, true);
  assert.match(r.history[0].result, /refused/);
  assert.deepEqual(ran, ['asset-library.mjs']);
});

test('the same work is not done twice under a new name', async () => {
  const make = (name) => ({ action: 'furnish', mission: 'M01', model: 'x', room: 'house', name });
  const steps = [make('a'), make('a-2'), { action: 'done', summary: 'ok' }], ran = [];
  await work('x', async () => steps.shift(), (argv) => { ran.push(argv[4]); return 'made'; }, () => {});
  assert.deepEqual(ran, ['a']);
});

test('map and attack steps run only the fixed programs, and the job\'s theme and time are held to', async () => {
  const { command } = await import('./ai-build.mjs');
  const { wrong } = await import('./job-check.mjs');
  assert.deepEqual(command({ action: 'map', name: 'ai-map-1' }), ['vary-map.mjs', 'make', 'ai-map-1']);
  assert.deepEqual(command({ action: 'map', name: 'ai-map-1', theme: 'desert', time: 'night' }), ['vary-map.mjs', 'make', 'ai-map-1', 'theme=desert', 'time=night']);
  assert.throws(() => command({ action: 'map', name: 'ai-map-1', theme: 'moon' }), /bad theme/);
  assert.deepEqual(command({ action: 'attack', name: 'ai-map-1' }), ['siege-check.mjs', 'ai-map-1']);
  const job = 'make a random desert map at night, save it as ai-sands';
  assert.match(wrong(job, { action: 'map', name: 'ai-sands', time: 'night' }), /desert/);
  assert.equal(wrong(job, { action: 'map', name: 'ai-sands', theme: 'desert', time: 'night' }), null);
  assert.equal(wrong('make a random map and save it as ai-city-1', { action: 'map', name: 'ai-city-1' }), null);
});

test('named landmarks must be used, unnamed time is left to chance, and asked-for checks must be run', async () => {
  const { wrong, missing, landmarksAsked } = await import('./job-check.mjs');
  const job = 'make a random snow map with the landmarks walled-harvest and volcano-overlook, save it as ai-r, build the map, then run the checks on it';
  assert.deepEqual(landmarksAsked(job).sort(), ['volcano-overlook', 'walled-harvest']);
  assert.match(wrong(job, { action: 'map', name: 'ai-r', theme: 'snow' }), /walled-harvest/);
  assert.match(wrong(job, { action: 'map', name: 'ai-r', theme: 'snow', time: 'dusk', landmarks: ['walled-harvest', 'volcano-overlook'] }), /names no time/);
  assert.equal(wrong(job, { action: 'map', name: 'ai-r', theme: 'snow', landmarks: ['walled-harvest', 'volcano-overlook'] }), null);
  assert.ok(missing(job, [{ action: 'map', name: 'ai-r' }, { action: 'buildmap', name: 'ai-r' }]).includes('report the checks'));
  assert.deepEqual(missing(job, [{ action: 'map', name: 'ai-r' }, { action: 'buildmap', name: 'ai-r' }, { action: 'checks', name: 'ai-r' }]), []);
});

test('Qwen on the Mac is preferred, with gpt-oss when it is off, turned off or stops answering', async () => {
  const gpt = { ok: true, json: async () => ({ message: { content: '{"action":"landmarks"}' } }) };
  const qwen = { ok: true, json: async () => ({ choices: [{ message: { content: '{"action":"refresh"}' } }] }) };
  const up = async (url) => (url.includes('/api/chat') ? gpt : qwen);
  const on = await driver('http://pc', up, {});
  assert.equal(on.name, 'Qwen on the Mac');
  assert.equal((await on.think([])).action, 'refresh');
  const off = await driver('http://pc', async (url) => { if (url.includes(':9931')) throw new Error('refused'); return gpt; }, {});
  assert.equal(off.name, 'gpt-oss');
  assert.equal((await off.think([])).action, 'landmarks');
  assert.equal((await driver('http://pc', up, { AI_BUILD_URL: 'off' })).name, 'gpt-oss');
  let dead = false;
  const said = [];
  const drops = await driver('http://pc', async (url) => { if (dead && url.includes(':9931')) throw new Error('gone'); return url.includes('/api/chat') ? gpt : qwen; }, {}, (t) => said.push(t));
  dead = true;
  assert.equal((await drops.think([])).action, 'landmarks');
  assert.match(said.join(), /gpt-oss/);
});
