import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark, landmarkProblems } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { BASE, problems } from './vary-map.mjs';
import { heightAt } from './terrain-field.mjs';
import { footing } from './mission-footing.mjs';
import { HALL_PIECES, HALL } from './hall-pieces.mjs';

const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
const d = addLandmark(base, { title: 't', kind: 'mountain base', site: 'north', numbers: {} });
const corners = (name) => { const all = []; HALL_PIECES[name].make({ face: (t, c) => all.push(...c) }); return all; };

test('rock over the hall, open ways in, nothing floating', () => {
  assert.ok(heightAt(d, -132, 132 - 20) > 12, 'no mountain');
  for (let x = -168; x <= -161; x++) assert.ok(heightAt(d, x, 132) < 0.2, 'mouth blocked at ' + x);
  assert.deepEqual([...problems(d), ...landmarkProblems(d), ...footing(d)], []);
});

test('tanks have a clear lane: nothing but flat floor inside it below the beams', () => {
  const half = HALL.lane / 2;
  for (const name of ['girder-frame', 'side-deck']) {
    const dy = name === 'side-deck' ? 13.2 : 0;
    assert.ok(corners(name).filter((p) => p[2] > 0.2 && p[2] < 6.5).every((p) => Math.abs(p[1] + dy) >= half), name + ' is in the lane');
  }
});

test('the side decks have a way up that can be walked', () => {
  const low = corners('side-deck').filter((p) => p[2] < 0.1 && Math.abs(p[0]) > 10);
  assert.ok(low.length > 0 && HALL.deck / (17 - 9) < 0.55);
});

test('the wall pictures of the hall pass the join and streak limits', async () => {
  const { joins, LIMITS } = await import('./texture-joins.mjs'), { networkMeshes } = await import('./network-map.mjs');
  const r = joins(networkMeshes(d));
  assert.ok(r.brokenShare <= LIMITS.brokenShare && r.streakShare <= LIMITS.streakShare, JSON.stringify(r));
});

test('the mountain has no hole over what stands inside it, here or in the open cave', async () => {
  const { networkMeshes, layout } = await import('./network-map.mjs');
  for (const kind of ['mountain base', 'open cave']) {
    const m = addLandmark(base, { title: 't', kind, site: 'north', numbers: {}, ...(kind === 'open cave' && { inside: 'ai-cave-cave-checkpoint' }) });
    const hall = layout(m).caves.filter((c) => c.min[0] < 0).sort((a, b) => (b.max[1] - b.min[1]) - (a.max[1] - a.min[1]))[0];
    let area = 0;
    for (const g of networkMeshes(m).filter((q) => /^PW_FG/.test(q.name))) for (const t of g.tris) {
      const [a, b, c] = t.map((i) => g.verts[i]), cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3;
      if (cx > hall.min[0] && cx < hall.max[0] && cy > hall.min[1] && cy < hall.max[1]) area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    }
    const whole = (hall.max[0] - hall.min[0]) * (hall.max[1] - hall.min[1]);
    assert.ok(area > whole * 0.98, kind + ': roof ' + Math.round(area) + ' of ' + whole + ' m2');
  }
});
