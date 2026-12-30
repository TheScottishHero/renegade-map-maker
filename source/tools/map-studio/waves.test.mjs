// strikes in waves: random places, a few nearly at once, uneven moments, and the same throw for the same map
import test from 'node:test'; import assert from 'node:assert/strict';
import { dice, scatter, waveIn, waveless, waves } from './waves.mjs'; import { strikesIn } from './storm-words.mjs'; import { expand } from './expand.mjs';
test('the words', () => {
  assert.equal(waveIn('an ion storm in waves of 10'), 10); assert.equal(waveIn('ion strikes, five at once'), 5); assert.equal(waveIn('batches of three rockets'), 3); assert.equal(waveIn('10 ion beams at the same time'), 10); assert.equal(waveIn('an ion storm'), undefined); assert.equal(waveIn('waves of 50'), 10);
  assert.equal(strikesIn(waveless('waves of 10 ion strikes')), 20); const b = expand('a desert with an ion storm in waves of 10'); assert.equal(b.ionStorm, 20); assert.equal(b.strikeWave, 10); assert.equal(expand('a desert').strikeWave, undefined);
});
test('twenty strikes in waves of five: four waves, staggered, with a pause between them', () => {
  const w = waves(20, 5, { first: 30, pause: 35, film: 27 }, dice('a')), t = w.map((q) => q.wait).sort((a, b) => a - b), gaps = t.slice(1).map((v, i) => v - t[i]);
  assert.equal(gaps.filter((g) => g > 20).length, 3); assert.ok(gaps.filter((g) => g <= 20).every((g) => g >= 0.49 && g < 1.9)); assert.ok(w.every((q) => q.round - q.wait - 27 >= 10)); assert.ok(w[0].round - t.at(-1) + t[0] < 90);
  assert.deepEqual(waves(20, 5, { first: 30, pause: 35, film: 27 }, dice('a')), w); assert.notDeepEqual(waves(20, 5, { first: 30, pause: 35, film: 27 }, dice('b')), w);
});
test('thrown places keep apart', () => { const free = Array.from({ length: 900 }, (_, i) => [(i % 30) * 4, Math.floor(i / 30) * 4]), got = scatter(free, 10, 24, dice('x')); assert.equal(got.length, 10); assert.ok(got.every((p, i) => got.every((q, k) => i === k || Math.hypot(p[0] - q[0], p[1] - q[1]) > 24))); });
