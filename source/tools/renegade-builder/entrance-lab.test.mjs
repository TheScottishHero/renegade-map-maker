// 8 Dec 2026, the owner: "get the logic, get the plans, learn how to do these and have the AI build them to learn"
import test from 'node:test';
import assert from 'node:assert/strict';
import { faults, prompt, LANE } from './entrance-lab.mjs';
import { mouths, grid, tidy } from './entrance-finder.mjs';
import { frame, STOCK_TIMBER } from './entrance-frames.mjs';

const good = { style: 'concrete', width: 11, height: 5.5, post: 1.4, lean: 0.2, lamps: 'both', dress: [{ thing: 'rock', side: 'left', off: 9.5, out: 3 }, { thing: 'boulder', side: 'right', off: 9.5, out: 3 }] };

test('a front like the game makes them passes', () => assert.deepEqual(faults(good), []));

test('nothing may stand in the way of tanks or break the style', () => {
  assert.match(faults({ ...good, dress: [...good.dress, { thing: 'drum', side: 'left', off: 3, out: 3 }] }).join(), /in the way of tanks/);
  assert.match(faults({ ...good, width: 8 }).join(), /tank does not fit/);
  assert.match(faults({ ...good, post: 0.4 }).join(), /post is/);
  assert.match(faults({ ...good, lamps: 'none' }).join(), /lamps/);
  assert.match(faults({ ...good, dress: [] }).join(), /boulder each side/);
});

test('the frame leaves the opening that was asked for', () => {
  for (const spec of [STOCK_TIMBER, good]) {
    const verts = [];
    frame((g, passes, pts) => verts.push(...pts), 0, 1, 0, { ...spec, lamps: 'none' });
    assert.ok(verts.length);
    assert.ok(verts.every(([, y, z]) => z > spec.height - 0.05 || Math.abs(y) >= spec.width / 2 - spec.lean - 0.05), spec.style);
    assert.ok(spec.width / 2 - spec.lean >= 4.5, 'a tank passes under the beam');
  }
});

test('the plans and earlier mistakes are told to the model', () => {
  const text = prompt('a mine', [{ verdict: 'bin', why: 'drums in a row' }]);
  for (const word of ['timber', 'concrete', 'steel', 'drums in a row', String(LANE)]) assert.ok(text.includes(word), word);
});

test('the finder knows a tunnel mouth from open ground', () => {
  // a floor 20 x 10 with a roof over its western half
  const quad = (x0, x1, z, up) => {
    const p = [[x0, 0, z], [x1, 0, z], [x1, 10, z], [x0, 10, z]];
    return [[p[0], p[1], p[2]], [p[0], p[2], p[3]]].map((v) => ({ v: up ? v : [v[0], v[2], v[1]] }));
  };
  const found = mouths(grid([...quad(0, 20, 0, true), ...quad(0, 10, 6, false)]));
  assert.equal(found.length, 1);
  assert.deepEqual([found[0].out, found[0].width, found[0].height, found[0].depth], [[1, 0], 10, 6, 10]);
  assert.equal(tidy(found.map((m) => ({ ...m, sides: 0 }))).length, 0, 'an overhang with nothing at the sides is not a way in');
});
