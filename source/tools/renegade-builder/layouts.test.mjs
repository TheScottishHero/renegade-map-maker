// layouts.test.mjs: walls run round the edge, never through the middle; towers stand at corners.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { layout, yawFor } from './layouts.mjs';

const objects = { h: { title: 'stone house' }, c: { title: 'wooden cabin' }, b: { title: 'red wooden barn' }, s: { title: 'metal shed' }, t: { title: 'watchtower' } };
const edge = (p) => Math.max(Math.abs(p.at[0]), Math.abs(p.at[1]));

test('walls stay on the edge of an outpost and a farm', () => {
  for (const kind of ['outpost', 'farm']) {
    const walls = layout(kind, objects).filter((p) => /wall|barrier|fence/.test(p.ref.model ?? ''));
    assert.ok(walls.length > 8);
    for (const w of walls) assert.ok(edge(w) >= 14, kind + ' ' + w.at);
  }
});

test('the middle is left open and towers are at corners', () => {
  const all = layout('outpost', objects);
  for (const p of all) assert.ok(edge(p) >= 8, String(p.at));
  for (const t of all.filter((p) => p.ref.model === 'gdi-tower')) assert.ok(Math.abs(t.at[0]) >= 10 && Math.abs(t.at[1]) >= 10);
});

test('the saved base keeps its tower out of the middle', () => {
  for (const f of ['concrete-base', 'concrete-base-gdi']) {
    const t = JSON.parse(fs.readFileSync(new URL('preset-library/' + f + '.json', import.meta.url), 'utf8')).parts.find((h) => h.model === 'gdi-tower');
    assert.ok(Math.abs(t.offset[0]) >= 10 && Math.abs(t.offset[1]) >= 10);
  }
});

test('a door is turned to face the yard', () => assert.equal(yawFor(0, 270), 3));

test('a lighthouse is not a house', () => assert.ok(!layout('farm', { l: { title: 'two identical lighthouses' } }).some((p) => p.ref.id === 'l')));

test('the farmhouse is the whole stone house', () => assert.ok(layout('farm', {}).some((p) => p.ref.model === 'l01-f_house')));

test('a loose raised wall piece is never offered', async () => {
  const { belonging } = await import('./compose.mjs');
  const objects = { w: { title: 'weathered concrete wall section' }, b: { title: 'weathered concrete barricade' }, t: { title: 'destructible watchtower' } };
  assert.deepEqual(Object.keys(belonging('army outpost', objects)), ['t']);
});

test('an outpost has two towers, both in the front wall, and cells at the back', () => {
  const all = layout('outpost', objects), towers = all.filter((p) => p.ref.model === 'gdi-tower');
  assert.equal(towers.length, 2);
  for (const t of towers) assert.equal(t.at[1], -17.5);
  assert.ok(all.some((p) => p.ref.model === 'prison-cells' && p.at[1] > 10));
});

test('a farm has hay by the barn, drums by the shed, logs, trees and a wooden fence', () => {
  const all = layout('farm', objects), name = (p) => p.ref.prop ?? p.ref.model ?? '';
  const some = (re, where) => all.filter((p) => re.test(name(p))).every(where) && all.some((p) => re.test(name(p)));
  assert.ok(some(/haybail/, (p) => p.at[0] < -10));
  assert.ok(some(/metdrum|srcrate/, (p) => p.at[0] > 10));
  assert.ok(some(/log-pile|pine_grn/, () => true));
  assert.ok(some(/fence-wood/, (p) => Math.max(Math.abs(p.at[0]), Math.abs(p.at[1])) === 26));
});
