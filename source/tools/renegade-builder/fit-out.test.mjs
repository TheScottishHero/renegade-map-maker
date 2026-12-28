import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fitOut, lamps } from './cave-dress.mjs';
import { shape } from './base-shape.mjs';
import { BASE } from './vary-map.mjs';
import { networkMeshes, layout } from './network-map.mjs';

const tunnel = { kind: 'cave', min: [-188, 162], max: [-142, 170] };

test('a bare straight tunnel gets the steel and pipe fit-out, as high as its own roof', () => {
  const [c] = fitOut([tunnel], 5);
  assert.deepEqual([c.dress, c.h], ['military', 5]);
});

test('big caverns, bends, sloping and already dressed halls stay as they are', () => {
  const others = [{ ...tunnel, min: [-188, 140] }, { kind: 'cave', min: [-142, 150], max: [-134, 170] }, { ...tunnel, z: [0, -4] }, { ...tunnel, dress: 'tiberium' }, { ...tunnel, keep: [4, 1] }];
  assert.deepEqual(fitOut(others, 5), others);
});

test('in a narrow tunnel the lamps hug the walls, clear of the vehicles', () => {
  for (const [, dy] of lamps(fitOut([tunnel], 5)[0])) assert.ok(Math.abs(dy) >= 3.3, 'lamp at ' + dy);
});

test('the tunnels of the real map are fitted out and still wide enough to drive through', () => {
  const d = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
  const halls = layout(d).caves.filter((c) => c.dress === 'military');
  assert.ok(halls.length >= 2, 'fitted ' + halls.length);
  const made = networkMeshes(d).filter((m) => /^PW_C[DLP]/.test(m.name)).flatMap((m) => m.verts);
  for (const c of halls) {
    const my = (c.min[1] + c.max[1]) / 2, clear = (c.max[1] - c.min[1]) / 2 - 0.55;
    const inWay = made.filter((v) => v[0] > c.min[0] && v[0] < c.max[0] && Math.abs(v[1] - my) < clear && v[2] > 0.2 && v[2] < Math.min(4.2, c.h - 0.8));
    assert.equal(inWay.length, 0, 'in the way: ' + inWay.slice(0, 3).join(' | '));
  }
});
