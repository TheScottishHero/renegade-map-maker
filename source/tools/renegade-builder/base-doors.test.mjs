// 28 Dec (the owner): nothing blocks a door or a way into a base, and nothing small lies about by itself
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadDesignFile } from './check-object-placement.mjs'; import { solids } from './move-check.mjs'; import { keeper } from './yard-lanes.mjs';
import { doorWays, clutter, inBase, inDoorWays, lonely, strays, tidyBase } from './base-doors.mjs';
const base = () => { const d = loadDesignFile('pawfactory2'); return { ...d, models: [], extra_models: [], props: [] }; };
const drum = (x, y, more = {}) => ({ model: 'dsp_metdrum01', at: [x, y], deg: 0, ...more });
test('every base building has its doors, both teams alike in number of sides', () => { const says = doorWays(base()).map((w) => w.says); for (const b of ['GDI Power Plant', 'GDI Refinery', 'GDI Barracks', 'GDI War Factory', 'GDI Advanced Guard Tower', 'Nod Power Plant', 'Nod Refinery', 'Hand of Nod', 'Nod Airstrip', 'Nod Obelisk']) assert.ok(says.includes('a door of the ' + b), b); for (const s of ['west', 'east']) { assert.ok(says.includes('a tunnel into the ' + s + ' base')); assert.ok(says.includes('the gate of the ' + s + ' base')); } });
test('a drum in any door way or way in is seen, refused and taken out', () => {
  const k = keeper(base()); for (const w of doorWays(base())) { const c = [0, 1].map((i) => w.points.reduce((s, p) => s + p[i], 0) / w.points.length), d = { ...base(), models: [drum(...c), drum(c[0] + 1, c[1])] }; assert.ok(inDoorWays(solids(d), doorWays(d)).length, w.says); assert.equal(k.add([d.models[0]]), false, w.says); assert.equal(tidyBase(d).design.models.length, 0, w.says); }
});
test('one drum alone goes, a generator and a lamp may stand alone', () => {
  const alone = { ...base(), models: [drum(-226, 44)] }; assert.equal(lonely(alone).length, 1); assert.equal(tidyBase(alone).design.models.length, 0);
  const heap = { ...base(), models: [drum(-226, 44), drum(-226, 45.2), drum(-226, 46.4)] }; assert.equal(lonely(heap).length, 0); assert.equal(tidyBase(heap).design.models.length, 0, 'no heaps in a base either');
  assert.equal(lonely({ ...base(), models: [{ model: 'dsp_genrtr', at: [-226, 44], deg: 0 }] }).length, 0);
  assert.equal(strays({ ...base(), models: [drum(-60, 60)] }).length, 1, 'in the field too'); assert.equal(strays({ ...base(), models: [drum(-60, 60), drum(-60, 61.2, { under: -8 })] }).length, 2, 'the tunnel below is no company');
});
test('only buildings, floors, lamps and generators stand in a base; a repair yard only as a whole', () => {
  const real = (model, x, y) => ({ model, at: [x, y], yaw: 0, z: 0, real: true, solid: true });
  for (const m of ['rl-nissen', 'rl-genset', 'rl-lamp', 'rs-office']) assert.ok(inBase(m), m); for (const m of ['rl-drumrack', 'rl-tyres', 'rl-notice', 'rl-logs', 'rl-skip', 'rl-hazard', 'rl-flatbed', 'rl-hedgehog']) assert.ok(!inBase(m), m);
  assert.equal(clutter({ ...base(), extra_models: [real('rl-drumrack', -226, 44)] }).length, 1); assert.equal(clutter({ ...base(), extra_models: [real('rl-nissen', -226, 44)] }).length, 0);
  const yard = ['rl-enginehoist', 'rl-trackrack', 'rl-weldscreen'].map((m, i) => real(m, -230 + 4 * i, -40)); assert.equal(clutter({ ...base(), extra_models: yard }).length, 0); assert.equal(clutter({ ...base(), extra_models: yard.slice(0, 2) }).length, 2);
});
