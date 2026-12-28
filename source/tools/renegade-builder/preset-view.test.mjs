// preset-view.test.mjs: floors are found from the furniture, the ready list is read, and the new AI steps are fenced.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { floorsOf } from './preset-view.mjs';
import { ready } from './ai-ideas.mjs';
import { command } from './ai-build.mjs';

test('floors from the top down, a monitor on a desk is the same floor', () => {
  assert.deepEqual(floorsOf({ props: [{ up: -10 }, { up: -5 }, { up: -3.83 }, { up: 0 }, {}] }), [-5, -10]);
});

test('only ready places are offered', () => {
  const rows = ready(readFileSync(new URL('PLACE-IDEAS.md', import.meta.url), 'utf8'), ['depot']);
  assert.deepEqual(rows.map((r) => r.slice(0, 14)), ['37. Fuel depot']);
});

test('the new steps run only their own programs', () => {
  assert.deepEqual(command({ action: 'buildmap', name: 'ai-test-1' }), ['proving-ground.mjs', 'build', 'ai-test-1']);
  assert.deepEqual(command({ action: 'testmap', name: 'ai-test-1', presets: ['a', 'b'] }), ['proving-ground.mjs', 'make', 'ai-test-1', 'a', 'b']);
  assert.throws(() => command({ action: 'buildmap', name: '..\\x' }));
  assert.throws(() => command({ action: 'picture', preset: '-x' }));
});
