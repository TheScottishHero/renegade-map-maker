import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readRecipe, designFromRecipe } from './map-recipe.mjs';
import { checkRules } from './check-map-rules.mjs';
import { geometryFailures } from './map-score.mjs';
import { layout } from './network-map.mjs';
import { surfaceRoute, travel } from './travel.mjs';
import { grounding, groundSampler } from './placement-quality.mjs';
import { readModelNorms } from '../map-lab/metrics.mjs';
const json = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const frost = () => json('./recipes/frost.json');
// 26 Dec: compared with test-baselines/frost.json. The design saved on 3 Dec has 34 of its 250 objects sunk in the ground; the generator was
// mended on 13 Dec and now has none, so the old file is no longer the answer to match.
test('canonical frost recipe preserves its recorded design exactly, with nothing sunk', () => {
  const d = designFromRecipe(readRecipe(frost())), ground = groundSampler(d), norms = readModelNorms();
  assert.deepEqual(d, json('./test-baselines/frost.json'));
  assert.deepEqual(d.models.filter(m => grounding(m, ground, norms).status !== 'grounded').map(m => m.model + ' ' + m.at), []);
});
test('desert recipe builds with the tunnel-first network generator and the desert look (13 Dec)', () => {
  const recipe = json('./recipes/desert-test.json');
  const design = designFromRecipe(readRecipe(recipe));
  assert.equal(design.generator, 'snow-network+desert');
  assert.equal(design.terrain.layers.ground, 'l10_sandsmth.tga');
  const n = design.terrain.network?.tunnels;
  assert.ok(n && (n.halls.length + n.ramps.length) > 0, 'network tunnels are built');
  assert.ok(!(design.terrain.tunnels?.length), 'no old-style path tunnels');
});
test('desert test recipe with legacy: true still resolves to the old desert terrain and props', () => {
  const recipe = json('./recipes/desert-test.json');
  const design = designFromRecipe({ ...readRecipe(recipe), legacy: true });
  const source = json('./designs/desert-mesa-run.design.json');
  assert.equal(readRecipe(recipe).terrain, 'desert');
  assert.equal(design.terrain.layers.ground, 'l10_sandsmth.tga');
  assert.equal(design.terrain.layers.rock, 'l10_botcliff.tga');
  assert.ok(design.terrain.scatter.some(p => p.model === 'palm_c-l'));
  assert.ok(design.terrain.scatter.some(p => p.group === 'ROCK'));
  assert.equal(design.terrain.seed, recipe.seed);
  assert.deepEqual(design.terrain.layers, source.terrain.layers);
});
test('tunnel material sets are opt-in and preserve their selected recipe value', () => {
  const base = designFromRecipe(frost());
  for (const tunnelSet of ['brick','metal','wood']) {
    const design = designFromRecipe({ ...frost(), tunnelSet });
    assert.equal(design.tunnelSet, tunnelSet);
    assert.deepEqual(design.terrain.network, base.terrain.network);
  }
  assert.equal(base.tunnelSet, undefined);
  assert.throws(() => readRecipe({ ...frost(), tunnelSet: 'snow' }), /tunnelSet/);
});
test('baseDefences none omits the AGT and Obelisk while full remains the default', () => {
  assert.equal(readRecipe({}).options.baseDefences, 'full');
  assert.equal(readRecipe({ options: { baseDefences: 'none' } }).options.baseDefences, 'none');
  assert.throws(() => readRecipe({ options: { baseDefences: 'partial' } }), /baseDefences/);
  const design = designFromRecipe({ options: { baseDefences: 'none' } });
  assert.equal(design.pads.GDI_Advanced_Guard_Tower, undefined);
  assert.equal(design.pads.Nod_Obelisk, undefined);
  assert.equal(design.baseDefences, 'none');
});
test('optional baseDistance translates mirrored bases and their pad footprints', () => {
  const original = designFromRecipe({ ...frost(), size: { x: 600, y: 400 } });
  const originalCentroid = (design, prefix) => {
    const points = Object.entries(design.pads).filter(([k]) => prefix.test(k)).map(([, p]) => p);
    return points.reduce((c, p) => [c[0] + p[0] / points.length, c[1] + p[1] / points.length], [0, 0]);
  };
  const originalGdi = originalCentroid(original, /^GDI_/), originalNod = originalCentroid(original, /^(Nod_|Hand_of_Nod)/);
  const d = designFromRecipe({ ...frost(), size: { x: 600, y: 400 }, baseDistance: 1000 });
  const centroid = (prefix) => {
    const points = Object.entries(d.pads).filter(([k]) => prefix.test(k)).map(([, p]) => p);
    return points.reduce((c, p) => [c[0] + p[0] / points.length, c[1] + p[1] / points.length], [0, 0]);
  };
  const gdi = centroid(/^GDI_/), nod = centroid(/^(Nod_|Hand_of_Nod)/);
  assert.ok(Math.abs(Math.hypot(gdi[0] - nod[0], gdi[1] - nod[1]) - 1000) < 1);
  assert.ok(Math.abs((gdi[0] + nod[0]) / 2 - (originalGdi[0] + originalNod[0]) / 2) < 1);
  for (const key of ['GDI_Refinery', 'Nod_Refinery']) {
    const flat = d.terrain.flat.find((f) => f.key === key);
    assert.ok(flat, `${key} flat remains present`);
    assert.ok(Math.abs((flat.min[0] + flat.max[0]) / 2 - d.pads[key][0]) < 1);
  }
  assert.throws(() => readRecipe({ ...frost(), baseDistance: 0 }), /baseDistance/);
});

test('brief vehicle route becomes a mirrored road, dirt track and drivable corridor', () => {
  const route = { name: 'low_pass_tank_road', kind: 'road', width_m: 16 };
  const d = designFromRecipe({ ...frost(), size: { x: 600, y: 400 }, baseDistance: 1000, routes: [route] });
  const road = d.terrain.roads.find((item) => item.name === route.name);
  assert.ok(road);
  assert.equal(road.w, 16);
  assert.deepEqual(road.path.at(-1), [0, -64]);
  assert.ok(road.path[0][0] < -400, 'route reaches toward the translated base');
  assert.ok(d.terrain.network.tracks.some((item) => item.kind === 'dirt' && item.w === 16));
  const drive = d.terrain.network.drives.find((item) => item.name === route.name);
  assert.ok(drive);
  assert.deepEqual(drive.z, drive.path.map(() => 0));
  assert.throws(() => readRecipe({ ...frost(), routes: [ { ...route, width_m: 0 } ] }), /routes/);
});

test('seeded designs are repeatable, varied, mirrored and independent', () => {
  const r = { ...frost(), seed: 1 };
  const a = designFromRecipe(r), b = designFromRecipe(r);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.models, designFromRecipe({ ...r, seed: 2 }).models);
  a.models[0].at[0] = 0;
  assert.deepEqual(designFromRecipe(r), b);
});
test('invalid fields and unavailable options are named', () => {
  for (const [field, value] of [['hills',7],['seed',1.2],['trees','lush'],['theme','tropical'],['symmetry','uphill'],['size',5]])
    assert.throws(() => readRecipe({ ...frost(), [field]: value }), field === 'theme' ? /unknown terrain: tropical/ : new RegExp(field));
  assert.throws(() => readRecipe({ ...frost(), options: { researchBunker: true } }), /researchBunker.*not built/);
  assert.throws(() => readRecipe({ ...frost(), options: { mystery: false } }), /mystery/);
});
test('back door cuts both cliffs and provides a tower-avoiding surface route', () => {
  const off=designFromRecipe({}), on=designFromRecipe({options:{backDoor:true}});
  assert.ok(layout(off).height(-300,100)>8);
  assert.ok(layout(on).height(-300,100)<.1);
  for(const sign of [-1,1]) {
    const towers=on.turrets.map(([x,y])=>[sign*Math.abs(x),y]);
    const safe=p=>towers.every(t=>Math.hypot(t[0]-p[0],t[1]-p[1])>60);
    const points=[[0,180],[sign*300,180],[sign*300,50],[sign*272,50]];
    let from=[0,0];
    for(const to of points) {
      const r=surfaceRoute(on,from,to,{allowed:safe});
      assert.ok(Number.isFinite(r.distance),`unreachable rear leg ${from} -> ${to}`);
      assert.ok(r.path.every(safe)); from=to;
    }
    assert.ok(Number.isFinite(travel(on,[sign*300,180],[sign*272,50])));
  }
});
test('extra towers use mirrored covered gun emplacements and keep the mini tower cap', () => {
  const off=designFromRecipe({}),on=designFromRecipe({options:{extraTowers:true}});
  assert.equal(on.turrets.length,2);
  assert.ok(on.spawners.length>off.spawners.length);
  assert.deepEqual(checkRules(on).fail,[]);
});

test('seeded model moves keep the original position when the learned slope check warns', () => {
  const input = { name: 'slope', seed: 5 };   // seed 5 tries to move a pine onto a slope
  const original = designFromRecipe({ ...input, seed: 11 });
  const unchecked = designFromRecipe(input, { norms: {} });
  const checked = designFromRecipe(input, { norms: { pine_sno: { maps: 2, slopeDeg: { high: 0 } } } });
  const rejected = unchecked.models.map((p, i) => i).filter(i => unchecked.models[i].at.join() !== checked.models[i].at.join());
  assert.ok(rejected.length > 0);
  for (const i of rejected) assert.deepEqual(checked.models[i].at, original.models[i].at);
});

test('small desert recipes keep cover and walkable terrain after base-distance translation', () => {
  const recipe = {
    ...json('./recipes/desert-test.json'), name: 'dustbowl-regression', seed: 199697117,
    hills: 0, size: { x: 256, y: 256 }, baseDistance: 392,
    options: { extraTowers: true, baseDefences: 'full' },
  };
  const d = designFromRecipe(recipe, { norms: {} });
  assert.deepEqual(checkRules(d).fail.filter(f => /tower at .*no cover/.test(f)), []);
  assert.deepEqual(geometryFailures(d).filter(f => f.startsWith('walkable-slope:')), []);
});

test('desert route insertion regrounds fixed dsp_rock1 pairs', () => {
  const recipe = {
    ...json('./recipes/desert-fix-7.json'), name: 'ironridge-route-rock-grounding',
    seed: 216678125, hills: 3, trees: 'sparse', tunnelSet: 'metal',
    size: { x: 600, y: 600 }, baseDistance: 1000,
    routes: [{ name: 'low_pass_tank_road', kind: 'road', width_m: 16 }],
    options: { extraTowers: true, baseDefences: 'full' },
  };
  const design = designFromRecipe(recipe), ground = groundSampler(design), norms = readModelNorms();
  const westRocks = design.models.filter(m => m.model === 'dsp_rock1' && m.at[0] < 0);
  assert.ok(westRocks.length > 0, 'desert recipe has mirrored rocks');
  assert.ok(!westRocks.some(m => m.at[0] === -330 && m.at[1] === -92), 'sunk anchor is relocated');
  for (const rock of westRocks) {
    assert.equal(grounding(rock, ground, norms).status, 'grounded', `${rock.model} at ${rock.at}`);
    const twin = design.models.find(m => m !== rock && m.model === rock.model && m.at[0] === -rock.at[0] && m.at[1] === rock.at[1]);
    assert.ok(twin, `mirrored twin for ${rock.at}`);
    assert.deepEqual(twin.at, [-rock.at[0], rock.at[1]]);
    assert.equal(grounding(twin, ground, norms).status, 'grounded', `${twin.model} at ${twin.at}`);
  }
});
