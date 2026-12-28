import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark, landmarkProblems } from './landmarks.mjs';
import { problems, BASE } from './vary-map.mjs';
import { shape } from './base-shape.mjs';
import { heightAt } from './terrain-field.mjs';
import { DECK, END } from './bridge-pieces.mjs';

const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
const put = (kind, site) => addLandmark(base, { title: 't', kind, site, numbers: {} });

for (const site of ['north of middle', 'south of middle']) {
  test('the bridge stands once, on level ground, at the ' + site, () => {
    const d = put('bridge', site);
    assert.equal(d.extra_models.filter((m) => m.model === 'tib-bridge').length, 1);
    const y = d.landmarks.at(-1).box[2] / 2 + d.landmarks.at(-1).box[3] / 2;
    for (let x = -END - 2; x <= END + 2; x += 2) assert.ok(Math.abs(heightAt(d, x, y)) < 0.1, 'ground at x ' + x + ' is ' + heightAt(d, x, y));
    assert.ok(d.models.some((m) => m.model === 'dsp_sandbags' && m.z > DECK - 0.1));
    assert.deepEqual([...problems(d), ...landmarkProblems(d)], []);
  });
}

test('the cavern has a way in and out and its crystals stand on its floor, not on the mountain', () => {
  const d = put('tiberium cavern', 'north'), caves = d.terrain.network.tunnels.caves;
  assert.ok(caves.halls.length >= 3 && caves.mouths.length >= 2);
  const inside = d.models.filter((m) => m.landmark && /tib/.test(m.model));
  assert.ok(inside.length >= 12);
  assert.ok(inside.every((m) => m.z < 3), 'highest ' + Math.max(...inside.map((m) => m.z)));
  assert.deepEqual([...problems(d), ...landmarkProblems(d)], []);
});

test('the layout check does not call deck and cave objects floating', async () => {
  const { checkPlacement } = await import('./check-object-placement.mjs');
  for (const [kind, site] of [['bridge', 'south of middle'], ['tiberium cavern', 'north']]) {
    const bad = checkPlacement(put(kind, site)).filter((p) => /floating|sunk|uneven/.test(p.kind));
    assert.deepEqual(bad, [], kind);
  }
});

test('the tower bridge has two towers and their walls at each end, doors to home, clear of the way underneath', () => {
  const d = put('tower bridge', 'south of middle'), towers = d.extra_models.filter((m) => m.model === 'gdi-tower' && Math.abs(m.at[0]) < 40);
  assert.equal(towers.length, 4);
  for (const t of towers) {
    assert.equal(t.yaw, t.at[0] < 0 ? 0 : 2);
    assert.ok(Math.abs(t.at[0]) - 4.5 > 9.5, 'tower reaches under the deck');
    const wall = d.extra_models.find((m) => m.model === 'wall-short' && m.at[0] === t.at[0] && Math.abs(m.at[1] - t.at[1]) < 6);
    assert.ok(wall, 'a tower with no wall running into it');
    for (const dx of [-4.5, 0, 4.5]) assert.ok(Math.abs(heightAt(d, t.at[0] + dx, t.at[1])) < 0.1, 'tower not on level ground');
  }
  assert.deepEqual([...problems(d), ...landmarkProblems(d)], []);
});
