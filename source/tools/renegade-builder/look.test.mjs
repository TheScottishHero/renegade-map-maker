import test from 'node:test'; import assert from 'node:assert/strict'; import { outside } from './look.mjs'; import { skyAt, PLAIN } from './sky.mjs';
const hill = [{ name: 'PW_FG0001', ground: true, v: [[-50, -50, 10], [50, -50, 10], [0, 60, 10]], t: [[0, 1, 2]] }];
test('a camera inside a hill climbs out of it, one in the open stays where it is', () => { const up = outside(hill, [0, 0, 5]); assert.ok(up[2] >= 13.9, String(up)); assert.deepEqual(outside(hill, [0, 0, 15]), [0, 0, 15]); });
test('below the horizon the picture stays plain, so that a hole in a map is still seen', () => { for (const k of ['day', 'dusk', 'night']) assert.deepEqual(skyAt(k, [0.7, 0.7, -0.1]), PLAIN); assert.notDeepEqual(skyAt('day', [0.9, 0, 0.3]), PLAIN); });
