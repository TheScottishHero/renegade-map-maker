import test from 'node:test';
import assert from 'node:assert/strict';
import { todo, job } from './train-places.mjs';
import { missing, wrong } from './job-check.mjs';

const text = '|6|Hay field|bales, a cart|ready|\n|7|Village hut|a hut|ready|\n|9|Watermill|wheel|part|';

test('only ready places that are not saved yet are asked for', () => {
  assert.deepEqual(todo(text, (n) => n === 'ai-pl-7').map((p) => p.name), ['ai-pl-6']);
});

test('the job holds the builder to every preset, the map, the build and the checks, and names no theme', () => {
  const places = todo(text, () => false), asked = job(places, 'ai-places-1');
  assert.ok(!/village/i.test(asked));
  assert.deepEqual(missing(asked, []), ['make ai-pl-6', 'make ai-pl-7', 'make ai-places-1', 'build the map', 'report the checks']);
  assert.equal(wrong(asked, { action: 'invent', name: 'ai-pl-6' }), null);
});
