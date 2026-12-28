import test from 'node:test';
import assert from 'node:assert/strict';
import { caveItems, faults, ROOM } from './cave-build.mjs';
import { arrange, measure } from './build-mode.mjs';

const { items } = caveItems();
const checkpoint = [{ use: 'wall-gate', x: 0, y: 0 }, { use: 'wall-half', x: -14, y: 0, to: [-9, 0] }, { use: 'wall-half', x: 9, y: 0, to: [14, 0] }, { use: 'barbwire-block', x: -9, y: -8 }];

test('walls, gate and barbed wire are offered in a cave, towers are not', () => {
  for (const n of ['wall-gate', 'wall-half', 'wall-short', 'barbwire-block', 'barbwire-run']) assert.ok(items.has(n), n);
  assert.ok(![...items.values()].some((i) => i.parts.some((h) => /tower/.test(h.model))));
});

test('the checkpoint the rules describe fits: gate flush, walls into the rock, wire clear of the way through', () => {
  const built = arrange(checkpoint, items, measure, ROOM);
  assert.equal(built.placed, built.of);
  assert.deepEqual(faults({ items: checkpoint }, items, built, 'a checkpoint with barbed wire'), []);
});

test('a gate with no walls, or walls missing a side, is refused', () => {
  const bad = checkpoint.slice(0, 2), built = arrange(bad, items, measure, ROOM);
  assert.match(faults({ items: [...bad, bad[0]] }, items, built, 'x').join(' '), /right side/);
});

test('a thing with no room near where it was asked is left out, not carried across the cave, and the model is told', () => {
  const asked = [...checkpoint, { use: 'm03-bunker', x: -10, y: 12 }, { use: 'm03-bunker', x: -10, y: 12 }, { use: 'm03-bunker', x: -10, y: 12 }];
  const built = arrange(asked, items, measure, ROOM);
  assert.ok(built.parts.filter((h) => h.model === 'm03-bunker').every((h) => h.offset[1] > 4));
  assert.match(faults({ items: asked }, items, built, 'x').join(' '), /no room/);
});

test('on a map each team has the open cave, its pieces standing on the cave floor under the mountain', async () => {
  const { addLandmark } = await import('./landmarks.mjs'), { shape } = await import('./base-shape.mjs'), { BASE, problems } = await import('./vary-map.mjs');
  const { footing } = await import('./mission-footing.mjs'), { heightAt } = await import('./terrain-field.mjs'), fs = await import('node:fs');
  const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
  const d = addLandmark(base, { title: 't', kind: 'open cave', site: 'north', numbers: {}, inside: 'ai-cave-cave-checkpoint' });
  const gates = d.extra_models.filter((m) => m.model === 'wall-gate' && m.under === 0);
  assert.equal(gates.length, 2);
  assert.ok(heightAt(d, ...gates[0].at) > 10, 'mountain over the gate');
  assert.deepEqual(footing(d), []);
  assert.deepEqual(problems(d), []);
});

test('the cave is not a box: arched roof, the entrance fits under it, walls lumpy but never beyond the rect', async () => {
  const { archHeight, wallBulge } = await import('./network-map.mjs');
  const c = { min: [-20, -14], max: [20, 14], h: 11, arch: 6.5 };
  assert.ok(archHeight(c, 0, 0) > 10.4 && archHeight(c, 0, 13.9) < 7.5);
  for (let x = -20; x <= 20; x += 2) for (const y of [-9, 0, 9]) assert.ok(archHeight(c, x, y) > 9.05, 'gate top hits the roof at ' + x + ',' + y);
  const bulges = Array.from({ length: 40 }, (_, i) => wallBulge(i - 20, 3, 6.5));
  assert.ok(Math.min(...bulges) >= 0 && Math.max(...bulges) - Math.min(...bulges) > 0.5);
});

test('the wall at the very mouth is not moved, so no sliver of sky opens at the corners', async () => {
  const { addLandmark } = await import('./landmarks.mjs'), { shape } = await import('./base-shape.mjs'), { BASE } = await import('./vary-map.mjs');
  const { networkMeshes, layout } = await import('./network-map.mjs'), fs = await import('node:fs');
  const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
  const d = addLandmark(base, { title: 't', kind: 'open cave', site: 'north', numbers: {} });
  const hall = layout(d).caves.find((c) => c.arch && c.min[0] < 0), walls = networkMeshes(d).filter((m) => /^PW_CW/.test(m.name)).flatMap((m) => m.verts);
  const near = walls.filter((v) => Math.abs(v[0] - hall.min[0]) < 0.01 && Math.abs(v[1] - hall.min[1]) < 3 && v[2] < 6.4);
  assert.ok(near.length > 0);
  assert.ok(near.every((v) => Math.abs(v[1] - hall.min[1]) < 0.01), 'a corner vertex has moved');
});
