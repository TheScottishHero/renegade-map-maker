import test from 'node:test';
import assert from 'node:assert/strict';
import { faults, design, placed, lampsAt } from './street-lab.mjs';

const office = (width, height, gap) => ({ kind: 'office', width, height, gap });
const good = () => ({ north: [office(16, 12), office(14, 28, 8)], south: [office(18, 16), { kind: 'hut', gap: 6 }], lampsApart: 28 });

test('rows are placed by the code, middle of the row in the middle of the street', () => {
  assert.deepEqual(placed(good().north).map((p) => [p.from, p.to]), [[-19, -3], [5, 19]]);
  assert.deepEqual(faults(good()), []);
  assert.equal(design(good()).huts[0][1], -1);
  assert.deepEqual([lampsAt(28), lampsAt(36)], [[-28, 0, 28], [-18, 18]]);
});

test('a row too long, tight gaps and a flat skyline are refused with what to do', () => {
  const s = good();
  s.north = [office(24, 14), office(24, 16, 4), office(24, 15, 2)];
  s.south[0].height = 14;
  const why = faults(s).join(' | ');
  assert.match(why, /take off 18 m/);
  assert.match(why, /gap .* 4 to 16 m/);
  assert.match(why, /skyline is flat/);
});

test('the same layout twice is refused', () => assert.match(faults(good(), [good()])[0], /same layout/));
