import test from 'node:test';
import assert from 'node:assert/strict';
import { TANK_PIECES, TANK_GLOW } from './cool-tanks.mjs';
import { REAL_PIECES, realSize } from './real-pieces.mjs';
import { LAMPS } from './effects.mjs';
import { gaps } from './piece-gaps.mjs';
import { ALL, LIB, readRow, wished, check } from '../map-studio/structures.mjs';

const NAMES = Object.keys(TANK_PIECES), triangles = (n) => { let k = 0; REAL_PIECES[n].make({ face: (_, p) => { k += p.length - 2; }, note() {} }); return k; };
const scenes = Object.entries(ALL).filter(([, s]) => s.rows.flatMap(readRow).some((q) => NAMES.includes(q.model.replace(/^r[sdmb]-/, 'rl-'))));
test('20 objects: a name that fits, a foot in the ground, real numbers, no bigger than a piece may be', () => {
  assert.equal(NAMES.length, 20);
  for (const n of NAMES) { const { lo, hi, blocks } = realSize(n); assert.ok(n.startsWith('rl-') && n.length <= 15, n); assert.ok([...lo, ...hi].every(Number.isFinite), n); assert.ok(lo[2] <= -0.1 && lo[2] >= -0.45, n + ' foot ' + lo[2]); assert.ok(hi[0] - lo[0] < 12.6 && hi[1] - lo[1] < 12.6, n);
    assert.ok(Math.abs(lo[0] + hi[0]) < 3 && Math.abs(lo[1] + hi[1]) < 3, n + ' is not drawn round 0,0'); assert.ok(blocks.length > 0, n + ' stops nobody'); assert.ok(triangles(n) <= 2400, n + ' ' + triangles(n) + ' triangles'); }
});
test('nobody sees through them', () => { assert.deepEqual(NAMES.map((n) => gaps(n, { eyes: 12, lines: 220 })).filter((r) => r.gaps > 1).map((r) => r.name + ' ' + JSON.stringify(r.where[0])), []); });
test('every object has a scene with a reason, and a lamp only where the object is', () => {
  assert.deepEqual(check(), []); for (const n of NAMES) assert.ok(scenes.some(([, s]) => s.rows.join(' ').includes(n)), n + ' has no scene');
  for (const [n, s] of scenes) assert.ok(s.at.includes('base') || s.at.includes('tunnel') || s.needs?.length, n);
  for (const [n, l] of Object.entries(TANK_GLOW.lamps)) { assert.equal(LAMPS[n], l); const { lo, hi } = realSize(n); assert.ok(l.z < hi[2] && l.y < hi[1] && l.x > lo[0] && l.x < hi[0], n); }
});
test('salt and ploughs only in the snow, and a wish finds each scene by its name', () => {
  for (const [n, s] of scenes) { if (/snowplough|saltstore/.test(s.rows.join())) assert.deepEqual(s.looks, ['snow'], n); assert.ok(wished('a map with a ' + n).includes(n), n); }
  for (const [w, n] of [['a hull-down tank', 'dug in tank'], ['a ventilation tower', 'tunnel air tower'], ['a bridge layer', 'bridge laying tank'], ['a tank wash', 'tank cleaning basin']]) assert.ok(wished(w).includes(n), w); for (const n of wished('a tank repair')) assert.ok(LIB.called[n]);
});
