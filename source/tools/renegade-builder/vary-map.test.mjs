// vary-map.test.mjs: random builds differ from each other, repeat from their seed, keep the rules, and lean to what was kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { vary, judge, weight, problems, BASE, TUNNELS } from './vary-map.mjs';

const base = JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8').replace(/^﻿/, ''));
const made = [1, 2, 3].map((s) => vary(base, s).design);

test('different seeds give different maps, the same seed gives the same map', () => {
  assert.equal(new Set(made.map((d) => JSON.stringify([d.vary.picks, d.vary.holds]))).size, 3);
  assert.deepEqual(vary(base, 2).design, made[1]);
});

test('every pick keeps the rules, including that both bases can be attacked', () => {
  for (const d of made) assert.deepEqual(problems(d), []);
});

test('every tunnel length can be built', () => {
  for (const name of Object.keys(TUNNELS)) {
    // a list holding only bins of the other lengths leaves this one
    const others = Object.keys(TUNNELS).filter((n) => n !== name).flatMap((n) => Array.from({ length: 200 }, () => ({ verdict: 'bin', picks: { tunnel: n } })));
    assert.equal(vary(base, 5, { theme: 'snow', time: 'day' }, others).design.vary.picks.tunnel, name);
  }
});

test('asking for a place and time gets it, both teams keep the same walls and towers', () => {
  const d = vary(base, 9, { theme: 'desert', time: 'dusk' }).design;
  assert.deepEqual(d.look, { theme: 'desert', time: 'dusk' });
  const at = (side) => d.extra_models.filter((m) => /tower|^wall-/.test(m.model) && Math.sign(m.at[0]) === side).map((m) => m.model + Math.abs(m.at[0]) + ',' + m.at[1]).sort();
  assert.deepEqual(at(-1), at(1));
});

test('a kept map makes its picks likelier, a binned one less likely', () => {
  const kept = judge([], { ...made[0], name: 'a' }, 'keep'), binned = judge([], { ...made[0], name: 'a' }, 'bin', 'no');
  const theme = made[0].vary.picks.theme;
  assert.ok(weight(kept, 'theme', theme) > 1);
  assert.ok(weight(binned, 'theme', theme) < 1);
});

test('nothing loose is left buried or sunk, whatever high ground and place was picked', async () => {
  const { heightAt } = await import('./terrain-field.mjs');
  const d = vary(base, 6, { theme: 'desert', time: 'dusk' }, Array.from({ length: 400 }, (_, i) => ({ verdict: 'bin', picks: { high: ['mounds', 'south ridge', 'tall lookout', 'north ridge'][i % 4] } }))).design;
  assert.equal(d.vary.picks.high, 'two ridges');
  // a place's own rocks may lie down in its crater: this is about the loose ones that were there before
  for (const m of d.models.filter((q) => /rock[0-9]/.test(q.model) && !q.landmark)) assert.ok(Math.abs(heightAt(d, ...m.at) - heightAt(base, ...m.at)) < 0.3, m.model + ' buried at ' + m.at);
});

test('the placement check the build uses finds nothing floating or sunk on random maps', async () => {
  const { checkPlacement } = await import('./check-object-placement.mjs');
  for (const d of [...made, vary(base, 93306, { theme: 'city', time: 'day' }).design]) assert.deepEqual(checkPlacement(d).filter((p) => /floating|sunk|uneven/.test(p.kind)), []);
});

test('pockets stay filled, and none leans into a bank behind the power plant', async () => {
  const { heightAt } = await import('./terrain-field.mjs');
  const town = vary(base, 90131, { theme: 'town' }).design;
  for (const d of [...made, town]) assert.ok(d.vary.holds.length >= 6, d.vary.holds.join());
  for (const m of town.models.filter((q) => q.pocket)) for (const dx of [-2.5, 2.5]) assert.ok(Math.abs(heightAt(town, m.at[0] + dx, m.at[1])) < 0.4, m.model + ' beside a bank ' + m.at);
});

test('only a generator goes behind the power plant, where the building reaches out', () => {
  for (const d of made) assert.ok(d.models.some((m) => m.pocket && m.model === 'dsp_genrtr' && Math.abs(Math.abs(m.at[0]) - 340) < 5));
  for (const d of made) assert.deepEqual(d.models.filter((m) => m.pocket && m.model === 'dsp_bench' && Math.abs(Math.abs(m.at[0]) - 340) < 5 && Math.abs(m.at[1] - 36) < 4), []);
});

test('a loose boulder on a steep bank is found, a place\'s own rock and one on the flat are not', async () => {
  const { onBank } = await import('./vary-map.mjs');
  const rock = { model: 'dsp_rock2', at: [-227, 54] };
  // the ground ai-task-1 had there: the shaped base rises behind this rock
  const shaped = JSON.parse(fs.readFileSync(new URL('designs/ai-task-1.design.json', import.meta.url), 'utf8'));
  assert.ok(onBank(shaped, rock));
  assert.ok(!onBank(shaped, { ...rock, landmark: true }) && !onBank(shaped, { ...rock, at: [0, 0] }));
});
