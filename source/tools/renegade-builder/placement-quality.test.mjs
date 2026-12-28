import test from 'node:test';
import assert from 'node:assert/strict';
import { readModelNorms } from '../map-lab/metrics.mjs';
import { buildingApproaches, buildingFootprints } from './building-clearance.mjs';
import { designFromRecipe } from './map-recipe.mjs';
import { scatterProps } from './prop-scatter.mjs';
import { blocksPath, overlapsBox, propBounds } from './prop-bounds.mjs';
import { anchorShare, buildingPreference, emptyShare, environmentPreference, grounding, groundSampler, isEdge, placementQuality } from './placement-quality.mjs';

const norms = readModelNorms();
const crate = (x, y, deg = 0) => ({ model: 'dsp_palletbox2', at: [x, y], deg });
const terrain = () => ({ extent: { x: 80, y: 80 }, pads: {},
  terrain: { open: [{ ellipse: { c: [0, 0], r: [100, 100] } }], wall_h: 0, bumps: 0, wobble: 0 } });
const scatter = (d, rule) => scatterProps({ ...d, terrain: { ...d.terrain, scatter: [{ where: 'any', count: 1, model: 'dsp_palletbox2', ...rule }] } });
const offsets = [[0, 0], [2.5, 0], [0, 2.5]];

test('same-cell clutter scores better as a set and trial seeds vary it reproducibly', () => {
  const d = terrain();
  const score = models => placementQuality({ ...d, models }, norms).score;
  assert.ok(score([crate(4, 4), crate(6.5, 4), crate(4, 6.5)]) >
    score([crate(4, 4), crate(16, 4), crate(4, 16)]));
  const make = seed => designFromRecipe({ name: 'clutter-trial', seed, trees: 'dense' }, { norms }).models;
  const a = make(1), b = make(2);
  const sets = list => list.filter(p => p.model === 'dsp_palletbox2');
  assert.equal(sets(a).length, 6);
  assert.deepEqual(sets(a), sets(make(1)));
  assert.notDeepEqual(sets(a), sets(b));
  assert.ok(a.filter(p => p.model === 'pine_sno').length > 30);
  assert.ok(a.length <= 250);
  const trial = designFromRecipe({ name: 'clutter-trial', seed: 1, trees: 'dense' }, { norms });
  const approaches = buildingApproaches(trial, buildingFootprints(trial));
  assert.equal(approaches.length, 5);
  assert.ok(sets(a).every(p => approaches.every(r => !blocksPath(propBounds(p), r.path, r.half))));
  const dock = approaches.find(r => r.half === 3);
  assert.ok(blocksPath(propBounds(crate(...dock.path[0])), dock.path, dock.half));
});

test('three close members fit and a protected route through one member rejects its entire set', () => {
  const d = terrain(), original = scatter(d, { offsets, deg: 0 });
  assert.equal(original.length, 3);
  const boxes = original.map(p => propBounds(p, norms));
  assert.ok(!boxes.some((a, i) => boxes.slice(i + 1).some(b => overlapsBox(a, b))));
  const at = original[1].at;
  d.terrain.keep_out = [{ path: [at, at], w: .2 }];
  const res = scatter(d, { offsets, deg: 0 });
  assert.equal(res.length, 3);
  assert.ok(res.every(p => !blocksPath(propBounds(p), [at, at], .1)));
  assert.ok(res.every(p => original.every(q => p.at.join() !== q.at.join())));
  const two = scatter(terrain(), { offsets, count: 2, deg: 0, spacing: 25 });
  assert.equal(two.length, 6);
  assert.ok(Math.hypot(...two[0].at.map((x, i) => x - two[3].at[i])) >= 24.8);
});

test('building distance improves an equivalent set while dock access stays protected', () => {
  const d = terrain();
  d.pads = { GDI_Refinery: [0, 0] };
  d.tiberium = [55, 0, 0];
  assert.ok(buildingPreference([20, 20], d.pads) > buildingPreference([-65, 65], d.pads));
  const score = x => placementQuality({ ...d, models: [crate(x, 20), crate(x + 2.5, 20)] }, norms).score;
  assert.ok(score(10) > score(60));
  const out = scatter(d, { offsets, count: 6 });
  assert.equal(out.length, 18);
  assert.ok(out.every(p => !blocksPath(propBounds(p), [[0, 0], d.tiberium], 12)));
  const near = scatter(d, { offsets, nearBases: true, edgePreference: .7, spacing: 30 });
  assert.ok(Math.min(...near.map(p => Math.hypot(p.at[0], p.at[1]))) < 80);
});

test('edge and open profiles prefer different eligible terrain', () => {
  const d = terrain();
  const ground = groundSampler(d);
  assert.ok(isEdge([76, 0], ground));
  assert.ok(!isEdge([0, 0], ground));
  assert.ok(isEdge([0, 0], (x, y) => x > 3 ? 3 : 0));
  const edge = scatter(d, { edgePreference: 1 })[0];
  const open = scatter(d, { edgePreference: -1 })[0];
  assert.ok(isEdge(edge.at, ground));
  assert.ok(!isEdge(open.at, ground));
});

test('anchors, base distance and emptiness are measured independently', () => {
  const d = designFromRecipe({});
  const quality = placementQuality(d, norms);
  assert.ok(quality.measures.anchorShare >= 0 && quality.measures.anchorShare <= 1);
  assert.ok(quality.measures.clutterBaseDistanceM > 0);
  const empty = { ...d, models: [], props: [] };
  assert.equal(emptyShare(empty), 1);
  assert.ok(emptyShare(d) < emptyShare(empty));
  assert.ok(anchorShare([{ at: [0, 0] }], () => 0) === 0);
  assert.ok(anchorShare([{ at: [0, 0] }], (x) => x > 2 ? 4 : 0) === 1);
});

test('sets share square alignment, vegetation turns freely, and mirrored degrees reflect', () => {
  const d = terrain();
  d.terrain.mirror = true;
  const set = scatter(d, { offsets, count: 2 });
  assert.equal(set.length, 6);
  assert.equal(set[0].deg % 90, 0);
  for (let i = 0; i < set.length; i += 2) {
    const [a, b] = set.slice(i, i + 2);
    assert.equal(a.deg, set[0].deg);
    assert.equal(b.deg, (540 - a.deg) % 360);
    assert.deepEqual(b.at, [-a.at[0], a.at[1]]);
  }
  assert.equal(scatter(d, { offsets, deg: 37 })[0].deg, 37);
  const trees = scatter(d, { offsets: [[0, 0]], count: 8, model: 'pine_sno' });
  assert.ok(trees.some(p => p.deg % 90 !== 0));
  assert.ok(new Set(trees.map(p => p.deg)).size > 2);
});

test('transformed bounds apply to pine, rocks, crates, vehicles and kits', () => {
  const blocked = (model, y) => blocksPath(propBounds({ model, at: [0, y], deg: 30 }, norms), [[-40, 0], [40, 0]], 6);
  assert.ok(blocked('pine_sno', 12));
  assert.ok(!blocked('dsp_rock2', 12));
  assert.ok(blocked('dsp_palletbox2', 6.5));
  assert.ok(blocked('VDX_GDI_HUMVEE', 6.5));
  assert.ok(blocksPath(propBounds({ group: 'BARR', at: [0, 1] }), [[-40, 0], [40, 0]], 1));
});

test('grounding uses physical underside and reports the observed origin gap separately', () => {
  const ground = () => 0;
  const p = { model: 'dsp_o2tank', at: [0, 0], sink: 0 };
  const z = -propBounds(p, norms).bottom;
  assert.equal(grounding({ ...p, z }, ground, norms).status, 'grounded');
  assert.equal(grounding({ ...p, z: z + 2 }, ground, norms).status, 'floating');
  assert.equal(grounding({ ...p, z: z - 2 }, ground, norms).status, 'sunk');
  const mounted = grounding({ ...p, z: 3, mount: 'wall' }, ground, norms);
  assert.equal(mounted.status, 'mounted');
  assert.equal(mounted.usualGap, norms.dsp_o2tank.floorGapM.mid);
});

test('sheltered wall dressing ranks above an outdoor exception and reports evidence', () => {
  const n = norms.dsp_fusebox;
  const sheltered = environmentPreference(n, { where: 'tunnel or underground', wallM: .1 });
  const exposed = environmentPreference(n, { where: 'outdoors' });
  assert.ok(sheltered.score > exposed.score && exposed.score > 0);
  assert.deepEqual({ maps: sheltered.maps, placed: sheltered.placed }, { maps: n.maps, placed: n.placed });
  assert.ok(environmentPreference({ ...n, maps: 1 }, { where: 'tunnel or underground', wallM: .1 }).score < sheltered.score);
  const d = designFromRecipe({});
  const hall = d.terrain.network.tunnels.halls[0];
  const p = { model: 'dsp_fusebox', at: [hall.min[0] + 4, hall.min[1] + .1], mount: 'wall' };
  const score = z => placementQuality({ ...d, props: [], models: [{ ...p, z }] }, norms);
  assert.ok(score(-8).score > score(10).score);
  assert.deepEqual(score(-8).evidence.dsp_fusebox, { maps: n.maps, placed: n.placed });
});
