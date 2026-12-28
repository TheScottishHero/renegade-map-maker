import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RAMP_DECK_THICKNESS, tunnelList, tunnelMeshes } from './tunnel-free.mjs';

const railName = 'PW_TUN0_RAIL';
const dimensions = { path: [[-125, -30], [125, -30]], w: 12, h: 7, depth: -12, ramp_deg: 20 };

function meshes(tunnel) {
  const design = { terrain: { floor_z: 0, tunnels: [tunnel] } };
  return tunnelMeshes(design, tunnelList(design), 'ground.tga');
}

test('the portal barrier only changes the rail mesh', () => {
  const before = meshes(dimensions);
  const after = meshes({ ...dimensions, portal_barrier: true });
  assert.deepEqual(after.filter(mesh => mesh.name !== railName), before.filter(mesh => mesh.name !== railName));
  const rail = after.find(mesh => mesh.name === railName);
  assert.equal(rail.passes[0].texture, 'l05_stone06.tga');
  assert.notEqual(rail.solid, false);
  assert(rail.surfaces.every(surface => surface === 1));
});

test('both open ramps have seamless barrier faces and full-width entry', () => {
  for (const cover_clear of [0, 3.4, 5]) {
    const after = meshes({
      ...dimensions, cover_clear, portal_barrier: true,
      barrier_inset: cover_clear ? 0.1 : 0, barrier_sink: cover_clear ? 0.16 : 0
    });
    const rail = after.find(mesh => mesh.name === railName);
    const lower = Math.min(...rail.verts.map(([, , z]) => z));
    const upper = Math.max(...rail.verts.map(([, , z]) => z));
    const grade = 0.03;
    assert(Math.abs(upper - grade - 1.8) < 1e-8);
    assert(Math.abs(grade - lower - 0.6) < 1e-8);

    const edges = new Map();
    for (const face of rail.tris) {
      for (let i = 0; i < 3; i++) {
        const a = rail.verts[face[i]];
        const b = rail.verts[face[(i + 1) % 3]];
        if (a[2] <= grade && b[2] <= grade) continue;
        const key = [a, b].map(point => point.map(value => value.toFixed(6)).join(',')).sort().join('|');
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    assert([...edges.values()].every(uses => uses === 2), 'above-ground edges must be shared by two faces');

    for (const [entry] of dimensions.path) {
      const atEntry = rail.verts.filter(([x]) => x === entry);
      assert(atEntry.length > 0);
      assert(atEntry.every(([, y]) => Math.abs(y + 30) >= dimensions.w / 2));
    }
    for (const end of [-1, 1]) {
      assert(rail.tris.some(tri => {
        const points = tri.map(index => rail.verts[index]);
        return points.every(([x]) => Math.sign(x) === end) &&
          points.some(([, y]) => y < -30) && points.some(([, y]) => y > -30);
      }), 'each side of the map needs a return across its covered edge');
    }
  }
});

test('covered ramp lids have a downward-facing soffit and outward-facing lips', () => {
  assert(!meshes({ ...dimensions, cover_clear: 0 }).some(mesh => mesh.name === 'PW_TUN0_SOF'));
  const generated = meshes(dimensions);
  const soffit = generated.find(mesh => mesh.name === 'PW_TUN0_SOF');
  const top = 0.03;
  const bottom = top - RAMP_DECK_THICKNESS;
  const sections = new Set();
  const lips = new Map();
  for (const face of soffit.tris) {
    const [a, b, c] = face.map(index => soffit.verts[index]);
    const normalX = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const normalZ = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if ([a, b, c].every(point => point[2] === bottom)) {
      assert(normalZ < 0, 'the ceiling face must be visible from the ramp');
      sections.add(Math.sign(a[0]));
    } else {
      assert([a, b, c].some(point => point[2] === top));
      assert.equal(Math.sign(normalX), Math.sign(a[0]), 'the lip must face out of its portal');
      lips.set(a[0], (lips.get(a[0]) ?? 0) + 1);
    }
  }
  assert.deepEqual([...sections].sort(), [-1, 1]);
  assert.deepEqual([...lips.values()], [2, 2]);
});
