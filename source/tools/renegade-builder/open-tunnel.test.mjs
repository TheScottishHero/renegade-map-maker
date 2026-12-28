import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark, landmarkProblems } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { BASE, problems } from './vary-map.mjs';
import { networkMeshes, layout } from './network-map.mjs';
import { joins, LIMITS } from './texture-joins.mjs';

const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
const d = addLandmark(base, { title: 't', kind: 'open tunnel', site: 'north', numbers: {} });
const hall = layout(d).caves.find((c) => c.glow && c.min[0] < 0), meshes = networkMeshes(d);
const mx = (hall.min[0] + hall.max[0]) / 2, my = (hall.min[1] + hall.max[1]) / 2;

test('the design is sound and the wall pictures pass', () => {
  assert.deepEqual([...problems(d), ...landmarkProblems(d)], []);
  const r = joins(meshes);
  assert.ok(r.brokenShare <= LIMITS.brokenShare && r.streakShare <= LIMITS.streakShare, JSON.stringify(r));
});

test('pillars on both sides, beams over the heads of tanks, a way through of 10 m each side of the middle pillar', () => {
  for (const sign of [1, -1]) {
    const here = meshes.filter((m) => /^PW_CK/.test(m.name)).flatMap((m) => m.verts).filter((v) => Math.abs(v[0] - sign * mx) < 24 && Math.abs(v[1] - my) < 20);
    assert.ok(here.length > 100, 'no pillars on one side');
  }
  const low = meshes.filter((m) => /^PW_C[KL]/.test(m.name)).flatMap((m) => m.verts).filter((v) => Math.abs(v[0] - mx) < 1 && v[2] < 5.5 && Math.abs(v[1] - my) < 16);
  assert.ok(low.every((v) => Math.abs(v[1] - my) < 6), 'the middle pillar is too fat');
});

test('green inside, plain at the open ends and outside', () => {
  const colour = (want) => meshes.filter((m) => /^PW_CF/.test(m.name)).flatMap((m) => m.verts.map((v, i) => [v, m.light[i]])).find(([v]) => want(v))?.[1];
  const inside = colour((v) => Math.abs(v[0] - mx) < 3 && Math.abs(v[1] - my) < 6), end = colour((v) => Math.abs(v[0] - hall.min[0]) < 0.1 && Math.abs(v[1] - my) < 6);
  assert.ok(inside[1] > inside[0] * 1.8, 'not green ' + inside);
  assert.ok(Math.abs(end[1] - end[0]) < 0.1, 'green spills out ' + end);
});
