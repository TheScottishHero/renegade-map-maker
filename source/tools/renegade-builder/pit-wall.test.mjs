// 28 Dec 2026, three faults seen on pictures of finished maps that no check had found
import test from 'node:test';
import assert from 'node:assert/strict';
import { layout, networkMeshes } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { finishWays } from './way-down.mjs';

const near = (L, x, y) => L.cell(x - 0.2, y - 0.2, x + 0.2, y + 0.2);
test('a buried level tunnel never lifts the field above it: that was a step 0.8 m high right across the map', () => {
  for (const name of ['shipinn', 'tankvale']) {
    const L = layout(loadDesignFile(name)), under = L.caves.filter((c) => c.sunk && !c.open && Math.max(...(c.z ?? [0])) + c.h + 0.6 <= 0); let seen = 0;
    assert.ok(under.length, name + ' has buried tunnels');
    for (const c of under) for (let x = c.min[0] + 0.5; x < c.max[0]; x += 2) for (let y = c.min[1] + 0.5; y < c.max[1]; y += 2) {
      const q = near(L, x, y); if (q.kind !== 'cave') continue; seen++;
      assert.ok(q.air.at(-1)[0](x, y) - L.height(x, y) < 0.05, `${name}: the ground at ${x},${y} is ${(q.air.at(-1)[0](x, y) - L.height(x, y)).toFixed(2)} m too high`);
    }
    assert.ok(seen > 50, name + ' was really looked at');
  }
});

test('a doorstep rises with the ground in front of it', () => {
  const made = []; finishWays([{ min: [-2, 0], max: [2, 13], axis: 'y', z: [0, -4.8], h: 3.6, open: true, dress: 'military' }, { min: [-10, 13], max: [10, 17], z: [-4.8, -4.8], h: 3.6 }],
    { add: (group, passes, q) => made.push(...q), ground: (x, y) => Math.max(0, Math.min(0.5, -(y + 0.5) * 0.4)) });
  const front = made.filter((v) => Math.abs(v[1] + 1.7) < 0.01); assert.ok(front.length); assert.ok(Math.max(...front.map((v) => v[2])) > 0.48, 'the front edge of the step lies on the ground, not in it');
});

test('a wide open pit has walls of the rock round it, not of grey stone', () => {
  const d = loadDesignFile('redroundabout5'), pit = d.terrain.network.tunnels.caves.halls.find((c) => c.open && c.max[0] - c.min[0] >= 8); assert.ok(pit);
  const made = networkMeshes(d), on = (made.meshes ?? made).filter((m) => m.name.includes('CV') && m.tris.some((t) => t.every((i) => { const v = m.verts[i]; return v[0] >= pit.min[0] - 0.1 && v[0] <= pit.max[0] + 0.1 && v[1] >= pit.min[1] - 0.1 && v[1] <= pit.max[1] + 0.1; })));
  assert.ok(on.length); for (const m of on) assert.notEqual(JSON.stringify(m.passes).includes('l05_stone06'), true);
});

test('the road runs level out of a tunnel: the shoulder of the hill lay across it as a step of up to 2.8 m', () => {
  for (const [name, x, y, s] of [['twinbore', -83, 132, 1], ['twinbore', -83, 156, 1], ['icehighway', -91, 132, -1], ['snowhuts', -84, 132, -1]]) {
    const L = layout(loadDesignFile(name)); let was = 0;
    for (let t = 1; t <= 14; t++) { const z = L.height(x + s * t, y); assert.ok(Math.abs(z - was) < 0.55, `${name}: a step of ${(z - was).toFixed(1)} m, ${t} m in front of the opening at ${x},${y}`); was = z; }
    assert.ok(L.height(x - s * 6, y + 12) > 1 || L.height(x - s * 14, y - 12) > 1, name + ' still has its hill beside the opening');
  }
});
