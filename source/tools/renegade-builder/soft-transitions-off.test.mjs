import test from 'node:test';
import assert from 'node:assert/strict';
import { usesSoftTransitions } from './terrain-field.mjs';
test('the soft field that renders as rock stays off by default and for old design flags', () => {
  for (const t of [{}, { soft_transitions: true }, { soft_transitions: false }]) assert.equal(usesSoftTransitions(t), false);
});
