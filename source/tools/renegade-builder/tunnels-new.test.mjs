// tunnels-new.test.mjs (28 Dec 2026): the roundabout tunnel and the overpass tunnel of tunnel-kinds.mjs. That every system is joined, level at its doors and
// wide enough is proved for all kinds in tunnels-join.test.mjs and tank-room.test.mjs; here is what makes these two what they are
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark, KINDS, SITES } from './landmarks.mjs';
import { TUNNEL_KINDS } from './tunnel-kinds.mjs';
import { heightAt } from './terrain-field.mjs';
import { layout } from './network-map.mjs';
import { shape } from './base-shape.mjs';
import { BASE } from './vary-map.mjs';
import { dressParts } from './cave-dress.mjs';
import { fromWords } from '../map-studio/expand.mjs';
const NEW = ['roundabout tunnel', 'overpass tunnel'];
const base = () => shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''))).design;
const ends = (kind) => [0, 1].map((end) => Object.fromEntries(Object.entries(TUNNEL_KINDS[kind].numbers).map(([n, v]) => [n, v[end]])));
const on = (kind, site, numbers) => addLandmark(base(), { title: kind, kind, site, numbers });

test('tanks climb at most 0.36, people at most 0.42, and a foot passage is 4 to 5 m wide', () => {
  for (const kind of NEW) for (const site of ['north', 'south']) for (const n of ends(kind)) {
    const { halls } = TUNNEL_KINDS[kind].make(n, { site }); assert.ok(halls.length >= 7, kind);
    for (const h of halls) {
      const k = h.axis === 'y' ? 1 : 0, sides = [0, 1].map((i) => h.max[i] - h.min[i]), slope = Math.abs(h.z[1] - h.z[0]) / sides[k], foot = Math.min(...sides) < 6 || h.foot;
      assert.ok(slope <= (foot ? 0.42 : 0.36) + 1e-9, kind + ' slope ' + slope.toFixed(2)); if (foot && !h.room) assert.ok(sides.some((s) => s >= 4 && s <= 5), kind + ' ' + sides);
      if (!foot) assert.ok(Math.min(...sides) >= 12, kind + ' ' + sides);
    }
  }
});
test('no post stands in the way: a hall that runs front to back is dressed along its length', () => {
  for (const kind of NEW) for (const h of KINDS[kind].make(ends(kind)[0], { site: 'north' }).halls) if (h.axis === 'y' && !h.open && h.max[0] - h.min[0] >= 12 && !(kind === 'roundabout tunnel' && h.min[1] === 6)) assert.ok(h.max[1] - h.min[1] >= 1.5 * (h.max[0] - h.min[0]), kind + ' ' + h.min);   // the two short sides of the ring end in other halls, where nothing is put
});
test('the overpass really is two roads, one over the other, with ground between them', () => {
  for (const site of ['north', 'south']) for (const numbers of ends('overpass tunnel')) {
    const d = on('overpass tunnel', site, numbers), L = layout(d), [sx, sy] = SITES[site], f = site === 'south' ? -1 : 1;
    for (const x of [-10, -6, -2]) for (const y of [0, 4, 8]) {
      const { air } = L.cell(sx + x - 1, sy + f * y - 1, sx + x + 1, sy + f * y + 1), p = [sx + x, sy + f * y];
      assert.equal(air.length, 2, 'a road below and a road above'); assert.ok(Math.abs(air[0][0](...p) + numbers.depth) < 0.01);
      const top = air[1][0](...p); assert.ok(Math.abs(top) < 0.05, 'the upper road is level: ' + top); assert.ok(top - air[0][1](...p) >= 1, 'ground between them');
    }
    for (const y of [-30, -15, 0, 15]) assert.ok(heightAt(d, sx - 6, sy + f * y) < 0.1, 'the cut is open at ' + y);
    assert.ok(heightAt(d, sx - 16, sy + f * 4) > 4 && heightAt(d, sx + 6, sy + f * 4) > 4, 'rock on both sides of the cut');
  }
});
test('the guard post is long enough to be furnished, and its doors deep enough for the walking check', () => {
  for (const kind of NEW) { const { halls } = KINDS[kind].make(ends(kind)[0], { site: 'north' }), size = (h) => [0, 1].map((i) => h.max[i] - h.min[i]), room = halls.find((h) => h.room); assert.ok(size(room)[0] >= 16 && size(room)[1] >= 6.6, kind); for (const h of halls) assert.ok((size(h)[0] - 1) * (size(h)[1] - 1) >= 6 && Math.min(...size(h)) >= 3, kind + ' ' + size(h)); }
});
test('no arm of the roundabout looks straight out through another, and its core is solid rock round a guard post', () => {
  const { halls } = KINDS['roundabout tunnel'].make({ depth: 3, mountain: 15 }, { site: 'north' }), inside = (x, y) => halls.some((h) => x >= h.min[0] && x <= h.max[0] && y >= h.min[1] && y <= h.max[1]);
  const free = (from, step) => { let n = 0, [x, y] = from; while (inside(x, y)) { x += step[0]; y += step[1]; n++; } return n; };
  for (const [from, step] of [[[-35, 0], [1, 0]], [[35, 26], [-1, 0]], [[17, -24], [0, 1]]]) assert.ok(free(from, step) < 60, 'view ' + free(from, step));
  for (const p of [[-9, 8], [9, 8], [-9, 18], [9, 18], [0, 7.5], [0, 18.5]]) assert.ok(!inside(...p), 'rock at ' + p); assert.ok(inside(0, 13));
});
test('a wish can name them, and a wish for something else does not get them', () => {
  assert.equal(fromWords('a desert with a roundabout tunnel').tunnels, 'roundabout'); assert.equal(fromWords('an underground crossroads for tanks').tunnels, 'roundabout');
  const over = fromWords('a snowy pass with an overpass tunnel'); assert.equal(over.tunnels, 'overpass'); assert.equal(over.bridges, undefined);
  assert.equal(fromWords('a town with an overpass').tunnels, undefined); assert.equal(fromWords('a valley with twin tunnels').tunnels, 'twin'); assert.equal(fromWords('a castle on two levels').tunnels, undefined);
});
test('no beam hangs without a post: a door 3 m deep between two halls gets no frame, a longer passage keeps its own', () => {
  const hall = (x0, x1, y0, y1, h) => ({ kind: 'cave', min: [x0, y0], max: [x1, y1], h, dress: 'military', joined: true }), beams = (own, others) => { const got = []; dressParts([own, ...others], { add: (g, passes, tri) => { if (passes[0].tex === 'pwr_mtl_beam01.tga') got.push(tri); }, roof: () => own.h, rock: 'r', high: 6 }); return got.flat().filter((p) => p[0] > own.min[0] && p[0] < own.max[0] && p[1] > own.min[1] && p[1] < own.max[1] && p[2] > 3); };
  const room = hall(-40, -20, 0, 8, 4), ring = hall(-60, -43, 0, 8, 6);
  assert.equal(beams(hall(-43, -40, 2, 6, 4), [room, ring]).length, 0); assert.ok(beams(hall(-43, -31, 2, 6, 4), [{ ...room, min: [-31, 0] }, ring]).length > 0);
});
