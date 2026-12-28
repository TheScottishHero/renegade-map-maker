// 8 Dec 2026, the owner, of a Fjords waterfall picture: "effects and textures like this"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { BASE } from './vary-map.mjs';
import { networkMeshes } from './network-map.mjs';

const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
const design = addLandmark(base, JSON.parse(fs.readFileSync(new URL('landmarks/waterfall.json', import.meta.url), 'utf8')));
const meshes = networkMeshes(design);
const group = (g) => meshes.filter((m) => m.name.startsWith('PW_' + g));
const west = (list) => list.flatMap((m) => m.tris.map((t) => t.map((i) => m.verts[i]))).filter((t) => t[0][0] < 0).length;
const east = (list) => list.flatMap((m) => m.tris.map((t) => t.map((i) => m.verts[i]))).filter((t) => t[0][0] > 0).length;

test('there is a tall waterfall for each team side', () => {
  for (const g of ['WR', 'WF', 'WP', 'WS']) {
    assert.ok(group(g).length, 'no ' + g);
    assert.equal(west(group(g)), east(group(g)), g + ' differs between the sides');
  }
  assert.ok(group('WF').some((m) => m.verts.some((v) => v[2] > 24)), 'tall');
});

test('the water moves and its foam is added light', () => {
  const m = group('WF')[0];
  assert.ok(m.passes[0].scroll, 'the water scrolls');
  assert.ok(m.passes[1].add && m.passes[1].scroll, 'moving foam on top');
});

test('the spray can be walked and driven through, the rock cannot', () => {
  assert.ok(group('WS').every((m) => m.solid === false));
  assert.ok(group('WR').every((m) => m.solid !== false));
});

import { stretch } from './texture-joins.mjs';
import { waterfalls } from './waterfall.mjs';

test('the rock round a waterfall is not streaked', () => {
  let all = 0, streaked = 0;
  const area = (P) => { const u = [0, 1, 2].map((k) => P[1][k] - P[0][k]), v = [0, 1, 2].map((k) => P[2][k] - P[0][k]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; };
  waterfalls([{ c: [-132, 132], w: 44, h: 18, fall: 9 }], { heightAt: () => 0, add: (group, passes, P) => {
    if (group !== 'WR' || area(P) < 0.05) return;
    all += area(P);
    const u = [0, 1, 2].map((k) => P[1][k] - P[0][k]), v = [0, 1, 2].map((k) => P[2][k] - P[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (stretch(P, P.map((p) => passes[0].uv(p, n))) > 3) streaked += area(P);
  } });
  assert.ok(streaked / all < 0.05, `${(100 * streaked / all).toFixed(1)} % of the rock is streaked`);
});
