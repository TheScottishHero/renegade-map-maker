// lakes-houses.test.mjs (7 Dec 2026): lake basins are one-sided and dug below floor level; their water has no collision; solid mission houses get collision bits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { heightAt } from './terrain-field.mjs';
import { lakeWater } from './design-gen.mjs';
import { loadMissionModels } from './mission-models.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { listMeshes, setMeshAttributes } from './w3d-move.mjs';

const base = () => loadDesignFile('mb-round-snow-single-1-1');
const lake = { c: [-120, 100], r: 24, depth: 2.5 };

test('a lake digs its own spot by its depth and leaves the mirrored spot alone', () => {
  const dry = base(), wet = base(); wet.terrain.lakes = [lake];
  assert.ok(Math.abs((heightAt(dry, -120, 100) - heightAt(wet, -120, 100)) - 2.5) < 0.01);
  assert.equal(heightAt(wet, 120, 100), heightAt(dry, 120, 100));
});

test('each lake gets one non-solid water sheet below floor level', () => {
  const [w] = lakeWater({ terrain: { floor_z: 0, lakes: [lake] } });
  assert.equal(w.name, 'PW_WATER1');
  assert.equal(w.solid, false);
  assert.ok(w.verts.every((v) => v[2] === -0.5));
});

test('a solid mission house has the 0xb0 collision bits on every mesh', () => {
  const m = loadMissionModels([{ from: 'M01', model: 'l01-f_house', at: [0, 0], solid: true }], '../game-data');
  const data = Buffer.from(m.files.find((f) => f.name === 'l01-f_house.w3d').data);
  for (const mesh of listMeshes(data)) assert.equal(setMeshAttributes(data, mesh.ds, mesh.de, 0) & 0xb0, 0xb0, mesh.name);
});

test('the lake in the test design is dug into flat ground: its centre is a full depth below floor level', () => {
  const d = loadDesignFile('snow-lake-village-1'), L = d.terrain.lakes[0];
  for (const [dx, dy] of [[0, 0], [L.r * 0.3, 0], [0, -L.r * 0.3]]) assert.ok(Math.abs(heightAt(d, L.c[0] + dx, L.c[1] + dy) + L.depth) < 0.35, [dx, dy].join(','));
});
