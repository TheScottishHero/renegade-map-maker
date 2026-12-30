import test from 'node:test'; import assert from 'node:assert/strict';
import { clearDoorways, doorways, inTheWay } from './clear-doorways.mjs'; import { loadDesignFile } from '../renegade-builder/check-object-placement.mjs';
// played on 30 Dec: a run of barbed wire right across the doorway of a joining tunnel
const wire = (x) => ({ from: 'C&C_CANYON', model: 'barbwire-run', at: [x, -127], yaw: 0, z: 0, under: 0, solid: true });
const small = () => ({ terrain: { network: { tunnels: { caves: { halls: [{ min: [-57, -126], max: [-53, -114], z: [0, -4.8], axis: 'y', link: true }, { min: [-57, -114], max: [-53, 12], z: [-4.8, -4.8], axis: 'y', sunk: true, link: true }] } } } }, models: [{ model: 'dsp_rock3', at: [-30, -134], deg: 0, z: 0, under: 0 }], extra_models: [wire(-50), wire(50), wire(-20)] });
test('30 Dec: wire, crates and wrecks in the doorway of a joining tunnel are found, in caves too, and go; the rest stays', () => {
  const d = small(); assert.deepEqual(doorways(d).map((w) => w.at), [[-55, -126], [55, -126]]); assert.deepEqual(doorways(d)[0].out, [0, -1]);
  assert.deepEqual(inTheWay(d).map((q) => q.name), ['barbwire-run', 'barbwire-run']); const r = clearDoorways(d);
  assert.equal(r.gone.length, 2); assert.equal(inTheWay(r.design).length, 0); assert.deepEqual(r.design.extra_models.map((m) => m.at[0]), [-20]); assert.equal(r.design.models.length, 1); assert.equal(d.extra_models.length, 3, 'the design given is not changed');
});
