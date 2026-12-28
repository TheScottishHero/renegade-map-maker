// catalogue-night.test.mjs: the overnight catalogue finds the mission assets, tests one, and cannot be broken by a model's reply.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint, climbPoints } from './catalogue-data.mjs';
import { inventory, build, test as check, readTags } from './catalogue-night.mjs';

test('it finds objects, cut structures and textures', () => {
  const kinds = new Set(inventory().map((i) => i.kind));
  assert.deepEqual([...kinds].sort(), ['cut', 'model', 'prop', 'texture']);
});
test('a mission barn builds and passes its checks', () => {
  const item = inventory().find((i) => i.id === 'M01:barn001');
  const facts = check(item, build(item));
  assert.deepEqual(facts.missing, []);
  assert.ok(facts.size[2] > 3);
});
test('a cut structure builds under its own name', () => {
  const item = inventory().find((i) => i.kind === 'cut');
  assert.ok(build(item).length > 200);
});
test('tags are cleaned, and unsure unless the model says true', () => {
  const t = readTags('note {"title":"Red Barn","tags":["Barbed Wire","x<y>"],"use":"cover","sure":"yes"} end');
  assert.deepEqual(t.tags, ['barbed-wire', 'x-y']);
  assert.equal(t.sure, false);
});

test('M00 comes first, and barbed wire from the archive is included', () => {
  const all = inventory();
  assert.equal(all[0].from, 'M00_TUTORIAL');
  assert.ok(all.some((i) => i.id === 'ARCHIVE:dsp_wirecoil'));
});
test('identical objects share a fingerprint; climb points go bottom then top', () => {
  const item = inventory().find((i) => i.id === 'M01:barn001'), data = build(item);
  assert.equal(fingerprint(data), fingerprint(Buffer.from(data)));
  const [a, b] = climbPoints([0, 0, 0], [1, 0], 4);
  assert.deepEqual([a.preset, b.preset, b.transform[11] - a.transform[11]], [959, 960, 4]);
});

test('base building textures that are only .tga are found', () => {
  const item = inventory().find((i) => i.id === 'M00_TUTORIAL:mgagd_int_lm003');
  assert.deepEqual(check(item, build(item)).missing, []);
});
