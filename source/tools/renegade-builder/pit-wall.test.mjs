// 28 Dec 2026, three faults seen on pictures of finished maps that no check had found
import test from 'node:test';
import assert from 'node:assert/strict';
import { layout, networkMeshes } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { finishWays, wallOf } from './way-down.mjs';
import { wayFaults } from './way-check.mjs';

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

test('ground that lies across the foot of a ramp is a fault, and the lake valley has level ground there', async () => {
  const { LAKE_KIND } = await import('./lake-kind.mjs'), made = LAKE_KIND.make(), d = structuredClone(loadDesignFile('shipinn')), N = d.terrain.network, says = () => wayFaults(structuredClone(d)).filter((f) => /ground lies/.test(f));
  assert.ok(says().length, 'an old lake map has the bump'); const way = made.halls.find((h) => h.open), pad = made.drives.find((q) => q.path.every((p) => p[0] === (way.min[0] + way.max[0]) / 2)); assert.ok(pad, 'level ground before the ramp');
  const shift = N.tunnels.caves.halls.find((h) => h.open).min[1] - way.min[1]; N.drives.push({ ...pad, path: pad.path.map(([x, y]) => [x, y + shift]) }); if (N.east?.drives) N.east.drives.push({ ...pad, path: pad.path.map(([x, y]) => [x, y + shift]) }); assert.deepEqual(says(), []);
});

test('the wall of a finished way is one stone from the rim to the bottom, and covers the rock over the doorway', () => {
  // 8 m wide: an open ramp for tanks; 5 m wide: a house over the way
  for (const [x1, h] of [[-12, 0.8], [-15, 0]]) {
    const caves = [{ kind: 'cave', min: [-20, 0], max: [x1, 16], axis: 'y', z: [-6.7, 0], h: 4, open: true, dress: 'service', joined: true }, { kind: 'cave', min: [-20, -10], max: [x1, 0], axis: 'y', z: [-6.7, -6.7], h: 4, dress: 'service', sunk: true }], tris = [];
    finishWays(caves, { ground: (x, y) => (y < 4 ? h : 0), add: (g, passes, t) => { if (passes[0].tex === wallOf(caves[0])) tris.push(t); } });
    const over = tris.filter((t) => t.every((p) => Math.abs(p[1]) < 0.5 && p[0] > -20.1 && p[0] < x1 + 0.1)).flat(), low = Math.min(...tris.filter((t) => t.every((p) => Math.abs(p[1]) < 0.5)).flat().map((p) => p[2])); assert.ok(low < -2.4 && low > -2.75, 'comes down to the tunnel roof, not into the doorway: ' + low + ' ' + over.length);
  }
});
