// verdict.test.mjs: keep and bin reach the AI, and the new step is fenced.
import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, lessons, mapSubject } from './verdict.mjs';
import { command } from './ai-build.mjs';

test('the latest verdict on a place wins and becomes a lesson', () => {
  const p = { id: 'a', title: 'sawmill', spec: { edge: 'wood' } };
  const list = judge(judge([], p, 'keep'), p, 'bin', 'too thin');
  assert.equal(list.length, 1);
  assert.match(lessons(list), /BINNED[\s\S]*sawmill[\s\S]*too thin/);
  assert.equal(lessons([]), '');
});

test('invent passes only plain words', () => {
  const argv = command({ action: 'invent', name: 'ai-x', title: 'x', edge: 'wood', back: ['barn'] });
  assert.deepEqual(argv.slice(0, 3), ['zones.mjs', 'save', 'ai-x']);
  assert.deepEqual(JSON.parse(argv[3]).back, ['barn']);
  assert.throws(() => command({ action: 'invent', name: 'ai-x', title: 'x', edge: 'wood', back: ['a;b'] }));
});

test('a played map can be judged too, and the reason reaches the AI', () => {
  const list = judge([], mapSubject('ai-x-map'), 'bin', 'road edge too low, tank rolls off');
  assert.match(lessons(list), /BINNED[\s\S]*map ai-x-map \(road edge too low, tank rolls off\)/);
});
