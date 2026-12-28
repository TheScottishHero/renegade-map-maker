import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFirst } from './stage-order.mjs';
const names = (list) => buildFirst(list.split(' ').map((name) => ({ name }))).map((s) => s.name).join(' ');
test('build moves ahead of the first stage that judges the built map', () =>
  assert.equal(names('brief terrain tunnels textures bases defences objects lighting build harvester'), 'brief build terrain tunnels textures bases defences objects lighting harvester'));
test('an order that is already right is unchanged', () => assert.equal(names('bases build tunnels harvester'), 'bases build tunnels harvester'));
test('a list without build is unchanged', () => assert.equal(names('learn extract'), 'learn extract'));
