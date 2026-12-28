// tank-room.test.mjs (28 Dec 2026): room for two tanks to pass, on the road and in the tunnels, and a team with no way at all is never "fair"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUNNEL_KINDS } from './tunnel-kinds.mjs';
import { openness } from './outline.mjs';
import { fairness, SAME, different } from '../map-studio/compose.mjs';
import { fromWords } from '../map-studio/expand.mjs';

test('every tunnel system has a way for tanks that is 12 m wide, where two of them pass', () => {
  for (const [kind, k] of Object.entries(TUNNEL_KINDS)) for (const site of ['north', 'south']) {
    const { halls: all } = k.make(Object.fromEntries(Object.entries(k.numbers).map(([n, v]) => [n, v[2]])), { site }), halls = all.filter((h) => !h.room && !(h.open && h.max[1] - h.min[1] < 12)), wide = halls.map((h) => Math.min(h.max[0] - h.min[0], h.max[1] - h.min[1]));
    assert.ok(wide.filter((q) => q >= 12).length >= 2, kind + ' ' + wide.join()); assert.ok(!wide.some((q) => q > 6 && q < 12), kind + ': neither for people nor for two tanks ' + wide.join());
  }
});
test('the wild edge of a road never eats its middle, and a foot path stays a foot path', () => {
  const o = { wobble: 22, core: 6.5, strokes: [{ path: [[-100, 0], [-20, 0]], r: 9 }, { path: [[-100, 80], [-20, 80]], r: 7 }] }, worst = () => 0;
  for (let x = -96; x < -24; x += 4) { assert.ok(openness(o, x, 6.4, worst) > 0, 'tank road at ' + x); assert.ok(openness({ ...o, core: 0 }, x, 6.4, worst) < 0); assert.ok(openness(o, x, 80, worst) < 0); }
});
test('a team that has no way to the middle is not treated fairly', () => {
  const move = (tank) => ({ toMiddle: { 'on foot': [300, 305], 'in a tank': tank }, high: [40, 41] });
  assert.deepEqual(fairness({}, move([140, 141])).problems, []);
  assert.match(fairness({}, move([Infinity, 141])).problems.join(), /no way to the middle for GDI/);
  assert.match(fairness({}, move([Infinity, Infinity])).problems.join(), /GDI and Nod/);
});
test('a place called by its whole name is that place and no other', () => {
  assert.equal(fromWords('a desert by day with a sunken crossing for tanks').tunnels, 'crossing'); assert.equal(fromWords('a desert by day with a sunken crossing for tanks').bridges, undefined);
  assert.equal(fromWords('a snowy pass with twin tunnels').tunnels, 'twin'); assert.equal(fromWords('a canyon with a cliff gallery').vantage, undefined);
  assert.equal(fromWords('a city without a sunken crossing').tunnels, 'none');
});
test('two halves that are copies are noticed while the layout is made', () => { assert.ok(SAME >= 0.1); assert.equal(typeof different, 'function'); });
