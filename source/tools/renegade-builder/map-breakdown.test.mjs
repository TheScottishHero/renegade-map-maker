import test from 'node:test';
import assert from 'node:assert/strict';
import { measure, lessons, kindOf, skipped } from './map-breakdown.mjs';

const mesh = (name, x, y, sx, sy, sz) => ({ name, centre: [x, y, sz / 2], size: [sx, sy, sz], min: [x - sx / 2, y - sy / 2, 0], max: [x + sx / 2, y + sy / 2, sz] });

test('numbered pieces are one kind, working parts are left out', () => {
  assert.equal(kindOf('lamp07'), 'LAMP');
  assert.equal(kindOf('BLDG_12'), 'BLDG');
  assert.ok(skipped('MNCON^') && skipped('VEHCOLL') && skipped('MNCON_VIS') && !skipped('LAMP'));
});

test('spacing and the gap between buildings are measured wall to wall', () => {
  const found = measure([mesh('LAMP01', 0, 0, 1, 1, 12), mesh('LAMP02', 28, 0, 1, 1, 12), mesh('BLDG01', 0, 50, 30, 20, 10), mesh('BLDG02', 46, 50, 30, 20, 30)]);
  assert.equal(found.kinds.LAMP.apart, 28);
  assert.equal(found.buildings.gap, 16);
  assert.deepEqual([found.buildings.high[0], found.buildings.high[2]], [10, 30]);
  assert.match(lessons('town', found)[0], /^town: 2 buildings.*16 m between/);
});
