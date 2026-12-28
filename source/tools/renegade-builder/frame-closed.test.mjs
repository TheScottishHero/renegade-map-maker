// 8 Dec 2026, the owner, of a mine frame standing alone in a bigger rock arch: "a massive fail... fully boxed in to the frame"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { frameGaps } from './frame-gaps.mjs';
import { STOCK_TIMBER, PLANS } from './entrance-frames.mjs';
import { portals } from './cave-portal.mjs';

const saved = fs.readdirSync(new URL('entrances/made', import.meta.url)).map((f) => [f, JSON.parse(fs.readFileSync(new URL('entrances/made/' + f, import.meta.url), 'utf8'))]);

for (const [name, front] of [['stock mine', STOCK_TIMBER], ...saved]) test('no space round the frame: ' + name, () => {
  const gaps = frameGaps(front);
  assert.equal(gaps.length, 0, gaps.length + ' open spots, e.g. ' + JSON.stringify(gaps.slice(0, 4)));
});

test('the smallest and largest frame the AI may design are closed too', () => {
  for (const [style, plan] of Object.entries(PLANS)) if (plan.texture) for (const [width, height] of [[10, 5], [12.6, 6.2]]) {
    assert.deepEqual(frameGaps({ style, width, height, post: plan.post[0], lean: plan.lean[1], lamps: 'one' }), [], `${style} ${width} x ${height}`);
  }
});

test('a mouth with no frame draws no broken shapes', () => {
  portals([{ min: [-30, -14], max: [30, 14], h: 11, portal: true, front: { style: 'bare' } }], { add: (g, p, t) => assert.ok(t.flat().every(Number.isFinite)), roof: () => 11, rock: 'rock.tga' });
});
