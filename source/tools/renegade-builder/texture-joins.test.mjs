// texture-joins.test.mjs (7 Dec 2026): the ceiling pattern continues from the walls on the real map, and a streaked face is measured.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addLandmark } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { BASE } from './vary-map.mjs';
import { joins, stretch, LIMITS } from './texture-joins.mjs';
import { networkMeshes } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

test('a vertical face textured from above is a streak; textured from the front it is not', () => {
  const face = [[0, 0, 0], [4, 0, 0], [4, 0, 4]];
  assert.ok(stretch(face, face.map((p) => [p[0] / 8, p[1] / 8])) > 100);
  assert.ok(stretch(face, face.map((p) => [p[0] / 8, p[2] / 8])) < 1.01);
});

test('church map: tunnel corners and stretching are inside the limits', () => {
  const made = networkMeshes(loadDesignFile('church-cottages-1')), r = joins(made.meshes ?? made);
  assert.ok(r.cornerM > 500 && r.brokenShare <= LIMITS.brokenShare, JSON.stringify(r));
  assert.ok(r.streakShare <= LIMITS.streakShare, JSON.stringify(r));
});

test('the cavern roof pattern folds onto both the side walls and the tunnel shoulders', () => {
  const base = shape(loadDesignFile(BASE)).design;
  base.theme ??= 'grass';
  // Reproduce the three failed variants from the 8 December batch.
  for (const [site, length, width, mountain, crystals] of [
    ['north', 28, 23, 13, 10.5],
    ['south', 30, 23, 13, 10.5],
    ['north middle', 26, 22.5, 11.5, 13],
  ]) {
    const kind = 'tiberium cavern';
    const design = addLandmark(base, { title: kind, kind, site, numbers: { length, width, mountain, crystals } });
    const [x0, x1, y0, y1] = design.landmarks.at(-1).box;
    const made = networkMeshes(design);
    const meshes = (made.meshes ?? made).map((mesh) => ({
      ...mesh,
      tris: mesh.tris.filter((tri) => tri.every((i) => {
        const [x, y] = mesh.verts[i];
        return -Math.abs(x) >= x0 && -Math.abs(x) <= x1 && y >= y0 && y <= y1;
      })),
    }));
    const report = joins(meshes);
    assert.ok(report.cornerM > 100, JSON.stringify(report));
    // The arch perimeter is the new joined surface; the 8 m mouth connectors
    // remain standard tunnels and retain their separate ceiling projection.
    const cavernOnly = joins(meshes.map((mesh) => ({ ...mesh, tris: mesh.tris.filter((tri) =>
      !tri.every((i) => mesh.verts[i][1] < y0 + 24)) })));
    assert.equal(cavernOnly.brokenM, 0, JSON.stringify(cavernOnly));
    assert.equal(report.streakM2, 0, JSON.stringify(report));
  }
});

// 28 Dec: the roof of a steep way down was measured as wider than long, and its pattern lay crosswise: 173 of 794 m did not meet the walls on this map
test('on a steep way down the roof pattern still runs along the tunnel', () => {
  const made = networkMeshes(loadDesignFile('shipinn')), r = joins(made.meshes ?? made, { seen: true });
  assert.ok(r.cornerM > 700 && r.brokenShare < 0.15, JSON.stringify(r));
});
