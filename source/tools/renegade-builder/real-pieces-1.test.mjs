// real-pieces-1.test.mjs: see real-pieces-load.mjs
import { run } from './real-pieces-load.mjs';
import test from 'node:test'; import assert from 'node:assert/strict'; import { share, real, PARTS } from './real-pieces-load.mjs';
test('the four parts together are every real-life piece, each one once', () => { const all = Array.from({ length: PARTS }, (_, k) => share(k)).flat(); assert.equal(all.length, real.length); assert.deepEqual(new Set(all), new Set(real)); assert.ok(real.length > 2900); });
run(0);
