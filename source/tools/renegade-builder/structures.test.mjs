// the library of ready-made structures (presets/structures.json)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ALL, LIB, LIMITS, check, guide, layout, readRow, set, boxAt, suited, wished } from '../map-studio/structures.mjs';
import { isReal } from './real-pieces.mjs';

test('every structure is in order: its pieces exist, plants suit the ground, nobody gets stuck between two pieces', () => { assert.deepEqual(check(), []); assert.ok(Object.keys(ALL).length >= 100); });
test('every kind of place has something for every kind of ground', () => {
  for (const at of ['road', 'ramp', 'bridge', 'mouth', 'field', 'tunnel', 'cavern', 'base']) for (const look of ['snow', 'desert', 'grass', 'city', 'town', 'village']) assert.ok(suited(at, look).length >= (look === 'village' ? 1 : 2), at + ' in ' + look + ' has ' + suited(at, look).length);
});
test('rows become places: a space leaves room, a plus makes two pieces touch, @90 turns', () => {
  const [a, b, c] = readRow('rl-block+rl-block _3 rl-hut@90'); assert.deepEqual([a.model, b.gap, c.gap, c.deg], ['rl-block', 0.05, 3, 90]);
  for (const n of Object.keys(ALL)) { const L = layout(n), box = L.items.map((q) => boxAt(set(q.model, q.x, q.y, q.deg))); assert.ok(Math.abs(Math.max(...box.map((q) => q[1])) - Math.min(...box.map((q) => q[0])) - L.wide) < 0.9, n + ' is as wide as it says'); assert.ok(Math.min(...box.map((q) => q[2])) > -0.1 && Math.max(...box.map((q) => q[3])) < L.deep + 0.1, n + ' is as deep as it says'); }
});
test('what stands in a tunnel leaves the road free, what stands in a cave fits beside it', () => { for (const [n, s] of Object.entries(ALL)) for (const at of s.at) if (LIMITS[at]) assert.ok(layout(n).wide <= LIMITS[at][0] && layout(n).deep <= LIMITS[at][1], n); });
test('base groups are made of built pieces, which both teams get mirrored', () => { for (const [n, s] of Object.entries(ALL)) if (s.at.includes('base')) assert.ok(layout(n).items.every((q) => isReal(q.model)), n); });
test('a wish names structures by their name, one or more', () => { assert.deepEqual(wished('desert with an oil field, two pit heads').sort(), ['oil field', 'pit head']); assert.deepEqual(wished('a plain desert'), []); });
test('the guide holds every structure and is the one that was last written', () => { const g = guide(JSON.parse(fs.readFileSync(new URL('../../../presets/real-life.json', import.meta.url), 'utf8'))); for (const n of Object.keys(ALL)) assert.ok(g.includes('| ' + n + ' |'), n); for (const p of Object.keys(LIB.places)) assert.ok(g.includes('`' + p + '`')); assert.equal(fs.readFileSync(new URL('../../../guides/STRUCTURES.md', import.meta.url), 'utf8'), g, 'run: node map.mjs structures guide'); });

test('objects whose front is on their back are turned to face the road', () => {
  assert.equal(readRow('dsp_lockers')[0].deg, 180); assert.equal(readRow('dsp_locker@90')[0].deg, 0); assert.equal(readRow('dsp_table@90')[0].deg, 90);
});
