import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { makeCandidates } from './map-maker.mjs';
import { designFromRecipe, readRecipe, setTerrainClassesForTest } from './map-recipe.mjs';
import { checkRules } from './check-map-rules.mjs';
import { grounding, groundSampler } from './placement-quality.mjs';
import { scoreDesign } from './map-score.mjs';
import { readModelNorms } from '../map-lab/metrics.mjs';
const root=dirname(fileURLToPath(import.meta.url));
test('terrain classes validate unknown names, accept legacy theme, and can be extended by data', () => {
  assert.throws(() => readRecipe({ name:'unknown-terrain', terrain:'volcanic' }), /unknown terrain: volcanic/);
  assert.equal(readRecipe({ name:'legacy-theme', theme:'desert' }).terrain, 'desert');
  const snow = JSON.parse(readFileSync(join(root, 'terrain-classes.json'), 'utf8')).find(entry => entry.name === 'snow');
  const fixture = { ...snow, name:'fixture', textures:snow.textures.map(texture =>
    texture.role === 'ground' ? { ...texture, name:'fixture_ground.tga' } : texture) };
  const restore = setTerrainClassesForTest([fixture]);
  try {
    assert.equal(readRecipe({ name:'fixture-map', terrain:'fixture' }).terrain, 'fixture');
    const design = designFromRecipe({ name:'fixture-map', terrain:'fixture' });
    assert.equal(design.name, 'fixture-map');
    assert.equal(design.terrain.layers.ground, 'fixture_ground.tga');
  }
  finally { restore(); }
});
// recorded again on 26 Dec: the generator changed on 13 Dec (tunnel-first desert, objects stood on the ground)
test('snow and desert design outputs match their recorded baselines', () => {
  const baselines = {
    snow: 'b6474e064dbdd49d5dec95e6abf3bd0280aee687e21b1a2ce34e531f8401802a',
    desert: '83924a26790b4e29744f1ea3b1bfd43894b6271da682f8a38af5999db35c3d20',
  };
  for (const [terrain, filename] of [['snow','snow-placement-dec-5'],['desert','desert-placement-dec-5']]) {
    const recipe = JSON.parse(readFileSync(join(root, `recipes/${filename}.json`), 'utf8'));
    const actual = designFromRecipe(recipe);
    const digest = createHash('sha256').update(JSON.stringify(actual)).digest('hex');
    assert.equal(digest, baselines[terrain], `${terrain} output changed`);
  }
});
const temp=t=> { const p=mkdtempSync(join(root,'.map-maker-test-')); t.after(()=>rmSync(p,{recursive:true,force:true})); mkdirSync(join(p,'recipes')); return p; };
const run=(p,args)=>spawnSync(process.execPath,[join(root,'map-maker.mjs'),...args],{cwd:p,encoding:'utf8',timeout:240000});
test('command makes three sorted rows and ranked files without touching originals', t=> {
  const p=temp(t); writeFileSync(join(p,'recipes/trial.json'),JSON.stringify({name:'trial',seed:1}));
  const r=makeCandidates(JSON.parse(readFileSync(join(p,'recipes/trial.json'),'utf8')),{root:p,seeds:3,evaluate:d=>({pass:true,fail:[],score:d.terrain.seed,parts:{}})});
  assert.equal(r.exitCode,0);
  const report=readFileSync(join(p,'recipes/trial.report.md'),'utf8');
  const rows=report.split('\n').filter(l=>/^\| \d/.test(l)); assert.equal(rows.length,3);
  const scores=rows.map(l=>Number(l.split('|')[3])); assert.deepEqual(scores,[...scores].sort((a,b)=>b-a));
  assert.deepEqual(readdirSync(join(p,'designs')).sort(),[1,2,3].map(i=>`mb-trial-${i}.design.json`));
  assert.equal(JSON.parse(readFileSync(join(p,'recipes/trial.json'))).seed,1);
});
test('all failing candidates exit 1, name common failure, and write no best design', t=> {
  const p=temp(t);
  const result=makeCandidates({name:'bad'}, {root:p,seeds:3,evaluate:()=>({pass:false,fail:['falling snow'],score:0,parts:{}})});
  assert.equal(result.exitCode,1);
  assert.match(readFileSync(result.report,'utf8'),/Commonest failure: falling snow/);
  assert.deepEqual(readdirSync(join(p,'designs')),[]);
  // Run the actual command entrypoint in a child process with a failing gate.
  writeFileSync(join(p,'recipes/all-fail.json'),JSON.stringify({name:'all-fail'}));
  const script=`import {main} from ${JSON.stringify(new URL('./map-maker.mjs',import.meta.url).href)}; process.exitCode=main(['make','recipes/all-fail.json','--seeds','3'],{evaluate:()=>({pass:false,fail:['falling snow'],score:0,parts:{}})});`;
  const child=spawnSync(process.execPath,['--input-type=module','-e',script],{cwd:p,encoding:'utf8'});
  assert.equal(child.status,1,child.stderr);
  assert.match(child.stderr,/falling snow/);
  assert.deepEqual(readdirSync(join(p,'designs')),[]);
  // Exercise real command refusal too: an invalid recipe must never publish.
  writeFileSync(join(p,'recipes/bad.json'),JSON.stringify({name:'bad',options:{mystery:true}}));
  const r=run(p,['make','recipes/bad.json','--seeds','3']);
  assert.equal(r.status,1); assert.match(r.stderr,/mystery/);
  assert.deepEqual(readdirSync(join(p,'designs')),[]);
});
test('menu shows all statuses and invalid seed counts refuse before writing', t=> {
  const p=temp(t); const r=run(p,['menu']); assert.equal(r.status,0,r.stderr); assert.match(r.stdout,/researchBunker.*not built/);
  writeFileSync(join(p,'recipes/x.json'),'{}');
  for(const value of ['0','31','3.5','abc']) {
    const r=run(p,['make','recipes/x.json','--seeds',value]);
    assert.equal(r.status,1); assert.match(r.stderr,/seeds/);
  }
});
test('existing output is preserved and all-fail never labels stale files as best', t=> {
  const p=temp(t); mkdirSync(join(p,'designs'));
  const target=join(p,'designs/mb-frost-1.design.json'); writeFileSync(target,'original');
  assert.throws(()=>makeCandidates({}, {root:p,seeds:1,evaluate:()=>({pass:true,fail:[],score:1,parts:{}})}),/exists/);
  assert.equal(readFileSync(target,'utf8'),'original');
});
test('default run evaluates exactly thirty consecutive seeds', t=> {
  const p=temp(t), seen=[];
  const result=makeCandidates({name:'thirty',seed:4},{root:p,evaluate:d=> {
    seen.push(d.terrain.seed);
    return {pass:false,fail:['test gate'],score:0,parts:{}};
  }});
  assert.deepEqual(seen,Array.from({length:30},(_,i)=>i+4));
  assert.equal(result.rows.length,30);
  assert.equal(result.exitCode,1);
  assert.deepEqual(readdirSync(join(p,'designs')),[]);
});

test('model norm warnings appear in the maker report without failing the candidate', t => {
  const result = makeCandidates({ name: 'metrics-warning', theme: 'snow', seed: 11 }, {
    root: temp(t), seeds: 1,
    evaluate: d => {
      const rock = d.models.find(m => m.model === 'dsp_rock2');
      rock.at = [-96, 14];
      return { pass: true, fail: [], score: 1, parts: {} };
    },
    norms: { dsp_rock2: { maps: 2, slopeDeg: { high: 0 }, floorGapM: { low: 0, mid: 0, high: 0 } } },
  });
  assert.equal(result.exitCode, 0);
  assert.equal(result.best.length, 1);
  assert.match(readFileSync(result.report, 'utf8'), /Prop warnings for seed 11[\s\S]*dsp_rock2.*degree slope/);
});

test('desert recipe gives both teams mirrored Tiberium fields', () => {
  const recipe = { ...JSON.parse(readFileSync(join(root, 'recipes/desert-try-1.json'), 'utf8')), legacy: true };   // the old Mesa Run desert
  const design = designFromRecipe(recipe);
  assert.deepEqual({ network: !!design.terrain.network, extent: design.extent,
    GDI_Barracks: design.pads.GDI_Barracks, Hand_of_Nod: design.pads.Hand_of_Nod }, {
    network: true, extent: { x: 330, y: 160 }, GDI_Barracks: [-150, 60], Hand_of_Nod: [150, 50],
  });
  assert.ok(!scoreDesign(design).fail.includes('missing surface or base pads'));
  assert.ok(!checkRules(design).fail.includes('missing surface or base pads'));
  assert.ok(design.tiberium[0] < 0);
  assert.equal(design.tiberium_mirror, true);
  assert.ok(!checkRules(design).fail.includes('each side needs its own Tiberium field'));
});

test('snow recipe grounds sunk dsp_rock2 placements and their mirrored twins', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/snow-control-1.json'), 'utf8'));
  const design = designFromRecipe(recipe), norms = readModelNorms(), ground = groundSampler(design);
  const west = design.models.filter(m => m.model === 'dsp_rock2' && m.at[0] < 0);
  assert.ok(west.length >= 2);
  for (const rock of west) {
    const twin = design.models.find(m => m !== rock && m.model === rock.model && m.at[0] === -rock.at[0]);
    assert.ok(twin, `mirrored twin for ${rock.at}`);
    assert.deepEqual(twin.at, [-rock.at[0], rock.at[1]]);
    assert.equal(grounding(rock, ground, norms).status, 'grounded');
    assert.equal(grounding(twin, ground, norms).status, 'grounded');
  }
});

test('snow recipe lifts large dsp_rock3/4 footprints over rising ground', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/snow-fix-7.json'), 'utf8'));
  const design = designFromRecipe({ ...recipe, name: 'snow-rock-height-test' });
  const norms = readModelNorms(), ground = groundSampler(design);
  const rocks = design.models.filter(m => /^dsp_rock[34]$/.test(m.model));
  assert.ok(rocks.length > 0);
  for (const rock of rocks) {
    assert.equal(grounding(rock, ground, norms).status, 'grounded', `${rock.model} at ${rock.at}`);
    const twin = rocks.find(q => q !== rock && q.model === rock.model && q.at[0] === -rock.at[0] && q.at[1] === rock.at[1]);
    assert.ok(twin, `mirrored twin for ${rock.model} at ${rock.at}`);
    assert.ok(Number.isFinite(twin.z));
    assert.equal(grounding(twin, ground, norms).status, 'grounded');
  }
  const formerFailure = rocks.find(rock => rock.model === 'dsp_rock3' && rock.at[1] < -150 && Math.abs(rock.at[0]) < 140);
  assert.ok(formerFailure, 'the former (-123,-169.7) candidate remains represented');
  const candidate = { ...design, mapMakerCandidate: true };
  const failures = scoreDesign(candidate).fail;
  assert.ok(!failures.includes(`placement: ${formerFailure.model} at (${formerFailure.at.join(',')}): sunk`),
    'the full-footprint candidate is no longer scored as sunk');
});

test('snow fix-7 keeps dsp_rock2 and dsp_rock3 full footprints above sampled ground', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/snow-fix-7.json'), 'utf8'));
  const design = designFromRecipe({ ...recipe, name: 'snow-fix-7-rock-regression' });
  const norms = readModelNorms(), ground = groundSampler(design);
  for (const model of ['dsp_rock2', 'dsp_rock3']) {
    const rocks = design.models.filter(m => m.model === model);
    assert.ok(rocks.length >= 2, `${model} placements are represented`);
    assert.ok(rocks.some(m => m.at[0] < 0) && rocks.some(m => m.at[0] > 0), `${model} has both sides`);
    for (const rock of rocks) {
      assert.ok(Number.isFinite(rock.z), `${model} at ${rock.at} has explicit underside height`);
      assert.equal(grounding(rock, ground, norms).status, 'grounded', `${model} at ${rock.at}`);
    }
  }
  const candidate = { ...design, mapMakerCandidate: true };
  assert.ok(!scoreDesign(candidate).fail.some(f => /placement: dsp_rock[23].*: (sunk|uneven)/.test(f)));
});

test('snow tree family is grounded and clear of locked placement corridors for every seed', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/snow-fix-7.json'), 'utf8'));
  for (const seed of [recipe.seed, recipe.seed + 1, recipe.seed + 2, recipe.seed + 3, recipe.seed + 4]) {
    const design = designFromRecipe({ ...recipe, name: `snow-tree-seed-${seed}`, seed });
    const failures = scoreDesign({ ...design, mapMakerCandidate: true }).fail.filter(f => /placement: (pine|dsp_dead_bush|.*tree)/i.test(f));
    assert.deepEqual(failures, [], `seed ${seed}: ${failures.join('; ')}`);
  }
});

test('snow seed 11 repairs fixed pine and dead bush placements too', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/snow-control-1.json'), 'utf8'));
  const design = designFromRecipe({ ...recipe, name: 'snow-tree-seed-eleven', seed: 11 });
  const failures = scoreDesign({ ...design, mapMakerCandidate: true }).fail.filter(f => /placement: (pine|dsp_dead_bush|.*tree)/i.test(f));
  assert.deepEqual(failures, []);
});

test('desert recipe places cover at every locked tower position', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/desert-fix-7.json'), 'utf8'));
  const design = designFromRecipe({ ...recipe, name: 'desert-cover-test' });
  const towerFailures = checkRules(design).fail.filter(f => f.includes('tower at') && f.includes('no cover'));
  assert.deepEqual(towerFailures, []);
  assert.ok(design.turrets.length > 0);
});

test('desert fix-7 recipe keeps its towers covered and has surface/base pads', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/desert-fix-7.json'), 'utf8'));
  const design = designFromRecipe(recipe);
  const failures = checkRules(design).fail;
  assert.ok(!failures.some(f => f.includes('tower at') && f.includes('no cover')));
  assert.ok(!scoreDesign(design).fail.includes('missing surface or base pads'));
});

test('desert fix-7 lifts both mirrored NOD buggies onto their full terrain footprint', () => {
  const recipe = { ...JSON.parse(readFileSync(join(root, 'recipes/desert-fix-7.json'), 'utf8')), legacy: true };   // only the old desert has buggies
  const design = designFromRecipe(recipe), norms = readModelNorms(), ground = groundSampler(design);
  const buggies = design.models.filter(m => m.model === 'VDX_NOD_BUGGY');
  assert.equal(buggies.length, 2);
  for (const buggy of buggies) {
    assert.ok(Number.isFinite(buggy.z));
    assert.equal(grounding(buggy, ground, norms).status, 'grounded', `${buggy.model} at ${buggy.at}`);
  }
  assert.deepEqual(buggies[1].at, [-buggies[0].at[0], buggies[0].at[1]]);
});

test('desert recipe grounds sunk mirrored Mesa Run humvees', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/desert-try-1.json'), 'utf8'));
  const design = designFromRecipe(recipe), norms = readModelNorms(), ground = groundSampler(design);
  const west = design.models.find(m => m.model === 'VDX_GDI_HUMVEE' && m.at[0] < 0 && m.at[1] > 0);
  const east = design.models.find(m => m.model === 'VDX_GDI_HUMVEE' && m.at[0] === -west.at[0] && m.at[1] === west.at[1]);
  assert.deepEqual(east.at, [-west.at[0], west.at[1]]);
  assert.equal(grounding(west, ground, norms).status, 'grounded');
  assert.equal(grounding(east, ground, norms).status, 'grounded');
});

test('snow recipe lifts mirrored Humvees to the full footprint height for the seeded snow terrain', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/snow-control-1.json'), 'utf8'));
  recipe.seed = 236308384;
  const design = designFromRecipe(recipe), norms = readModelNorms(), ground = groundSampler(design);
  const west = design.models.find(m => m.model === 'VDX_GDI_HUMVEE' && m.at[0] < 0 && m.at[1] > 0);
  const east = design.models.find(m => m.model === 'VDX_GDI_HUMVEE' && m.at[0] === -west.at[0] && m.at[1] === west.at[1]);
  assert.deepEqual(west.at, [-66, 24]);
  assert.deepEqual(east.at, [-west.at[0], west.at[1]]);
  assert.ok(west.z > 0.5);
  assert.ok(Math.abs(east.z - west.z) < 0.01);
  assert.equal(grounding(west, ground, norms).status, 'grounded');
  assert.equal(grounding(east, ground, norms).status, 'grounded');
});

test('snow recipe moves the sunk dsp_rock1 to a grounded mirrored spot', () => {
  const recipe = JSON.parse(readFileSync(join(root, 'recipes/snow-control-1.json'), 'utf8'));
  const design = designFromRecipe(recipe);
  const norms = readModelNorms(), ground = groundSampler(design);
  const west = design.models.find(m => m.model === 'dsp_rock1' && m.at[0] < 0 && Math.abs(m.at[0]) < 120);
  const east = design.models.find(m => m.model === 'dsp_rock1' && m.at[0] > 0 && m.at[0] < 120);
  assert.deepEqual(east.at, [-west.at[0], west.at[1]]);
  assert.equal(grounding(west, ground, norms).status, 'grounded');
  assert.equal(grounding(east, ground, norms).status, 'grounded');
});
