import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark, landmarkProblems, SITES } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { BASE, problems } from './vary-map.mjs';
import { heightAt } from './terrain-field.mjs';
import { layout } from './network-map.mjs';

const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
const d = addLandmark(base, { title: 't', kind: 'cliff pass', site: 'north', numbers: {} });
const [x, y] = [-132, 132];

test('the bunker pad stays level above the steep cliff face', () => {
  assert.ok(Math.abs(heightAt(d, x, y - 17) - 10) < 0.6, 'top ' + heightAt(d, x, y - 17));
  assert.ok(heightAt(d, x + 15, y - 9) < 1, 'foot ' + heightAt(d, x + 15, y - 9));
  assert.ok(heightAt(d, x + 5, y - 14) - heightAt(d, x + 13, y - 14) > 7, 'face');
});

for (const kind of ['open tunnel', 'mountain base', 'cliff pass']) {
  test(kind + ' has a broad crown rising toward the side hill on both flanks', () => {
    for (const site of ['north', 'south']) {
      const design = addLandmark(base, { title: kind, kind, site, numbers: {} });
      const [x, y] = SITES[site], side = Math.sign(y), { cliffs } = layout(design);
      const sample = (dx, dy) => {
        const west = cliffs(x + dx, y + side * dy);
        assert.equal(cliffs(-x - dx, y + side * dy), west, 'east and west crowns differ');
        return west;
      };
      const front = sample(0, -12), back = sample(0, 43);
      assert.ok(back - front > 5, site + ' crown does not rise toward the side hill');
      for (const dx of [-2, 2]) assert.ok(Math.abs(sample(dx, 43) - back) < 4, site + ' crown is pointed');
      const shoulder = kind === 'cliff pass' ? 8 : 14;
      assert.ok(back - sample(shoulder, 43) > 3, site + ' crown does not round down across the shoulder');
    }
  });
}

test('the arch is open from side to side and the ramp can be driven up', () => {
  for (let dx = -17; dx <= -9; dx += 2) assert.ok(Math.abs(heightAt(d, x + dx, y)) < 0.2, 'mouth blocked at ' + dx);
  assert.deepEqual([...problems(d), ...landmarkProblems(d)], []);
});

test('the way up climbs evenly to the top, never too steep for a tank', () => {
  let before = heightAt(d, x - 34, y + 17);
  for (let dx = -32; dx <= -8; dx += 2) {
    const now = heightAt(d, x + dx, y + 17);
    assert.ok((now - before) / 2 < 0.55, 'step at ' + dx + ' is ' + (now - before));
    before = now;
  }
  assert.ok(before > 8.5, 'reaches the top: ' + before);
});

test('the walk from the ramp landing to the bunker stays level at both side sites', () => {
  for (const site of ['north', 'south']) {
    const design = site === 'north' ? d : addLandmark(base, { title: 't', kind: 'cliff pass', site, numbers: {} });
    const [cx, cy] = SITES[site];
    for (let dy = -17; dy <= 17; dy++) {
      for (const dx of [-5.75, -4.75, -3.75]) {
        assert.ok(Math.abs(heightAt(design, cx + dx, cy + dy) - 10) < 0.55, site + ' bunker approach at ' + dx + ',' + dy);
      }
    }
  }
});

test('cliff faces and the rock over the arch are stone, with no grass painted down them', async () => {
  const { networkMeshes } = await import('./network-map.mjs');
  const near = (v) => Math.abs(v[0] - x) < 14 && Math.abs(v[1] - y) < 30;
  const meshes = networkMeshes(d).filter((m) => m.verts.some(near));
  assert.ok(meshes.some((m) => /^PW_FGC/.test(m.name)), 'no rock faces');
  const hall = layout(d).caves.find((c) => c.cliff && c.min[0] < 0);
  const atEnd = (v) => near(v) && (Math.abs(v[0] - hall.min[0]) < 0.1 || Math.abs(v[0] - hall.max[0]) < 0.1);
  // since 29 Dec two kinds of stone may melt together here (soft-joins.mjs), so it is the picture of the soft ground that counts, not the number of layers. At the foot of a wall, below 1 m, the ground may run up
  const { mixAt } = await import('./soft-joins.mjs'), soft = (mix) => Object.entries(mix).reduce((n, [t, w]) => n + (/snow\.|grass|sand|drt|dirt/i.test(t) ? w : 0), 0);
  assert.ok(soft({ 'l02_snow.tga': 0.5 }) && meshes.some((m) => /^PW_FG\d/.test(m.name) && m.passes.some((q) => soft({ [q.texture]: 1 }))), 'the ground of this map has a soft picture');
  const over = meshes.filter((m) => /^PW_C[MW]/.test(m.name) && m.verts.some((v, i) => atEnd(v) && v[2] > (/^PW_CM/.test(m.name) ? -9 : 1) && soft(mixAt(m, i)) > 0.1));
  assert.equal(over.length, 0, 'grass fades down the rock over the arch');
});

test('the rock stands right up to both ends of the arch, so its sides are never open', () => {
  for (const dx of [-8, 8]) for (const dy of [-6, 6]) assert.ok(heightAt(d, x + dx, y + dy) > 7.5, 'open side at ' + dx + ',' + dy + ': ' + heightAt(d, x + dx, y + dy));
});

test('every strip of the arched roof faces into the cave', async () => {
  const { networkMeshes } = await import('./network-map.mjs');
  const roof = networkMeshes(d).filter((m) => /^PW_CC/.test(m.name));
  let bad = 0;
  for (const m of roof) for (const t of m.tris) {
    const [a, b, c] = t.map((i) => m.verts[i]);
    if (!(Math.abs((a[0] + b[0] + c[0]) / 3 - x) < 8 && Math.abs((a[1] + b[1] + c[1]) / 3 - y) < 6)) continue;
    const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    // towards the middle of the cave, a little above its floor
    const to = [0, y - (a[1] + b[1] + c[1]) / 3, 3 - (a[2] + b[2] + c[2]) / 3];
    if (n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0) bad++;
  }
  assert.equal(bad, 0);
});
