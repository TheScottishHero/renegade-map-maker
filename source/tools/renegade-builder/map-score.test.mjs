import test from 'node:test';
import assert from 'node:assert/strict';
import { designFromRecipe } from './map-recipe.mjs';
import { travel } from './travel.mjs';
import { scoreDesign } from './map-score.mjs';
import { checkRules } from './check-map-rules.mjs';
test('frost passes with finite symmetric travel', () => {
  const d = designFromRecipe({});
  const a = d.pads.GDI_Barracks, b = d.pads.Hand_of_Nod;
  const ab = travel(d,a,b), ba = travel(d,b,a);
  assert.ok(Number.isFinite(ab));
  assert.ok(Math.abs(ab-ba)/ab <= .05);
  const r = scoreDesign(d);
  assert.deepEqual(r.fail, []);
  assert.equal(r.pass, true);
  assert.ok(r.score >= 0 && r.score <= 100);
});
test('falling snow and excess models are gated', () => {
  const d = designFromRecipe({});
  const w = d.npc_spawners.find(s=>s.script==='dp88_randomWeather');
  const p = w.params.split(','); p[10]='1'; w.params=p.join(',');
  d.models.push(d.models[0]);
  const r = scoreDesign(d);
  assert.equal(r.pass,false);
  assert.ok(r.fail.some(f=>/falling snow/.test(f)));
  assert.ok(r.fail.some(f=>/250/.test(f)));
});
test('map-maker candidates fail when build placement would report a sunk object', () => {
  const d=designFromRecipe({name:'placement-gate'});
  d.mapMakerCandidate=true;
  d.models=[{model:'dsp_rock1',at:[-96,14],z:-20}];
  const result=scoreDesign(d);
  assert.equal(result.pass,false);
  assert.ok(result.fail.some(f=>/^placement: dsp_rock1/.test(f)));
});
test('map-maker candidate accepts intentionally sunk wrecks checked with the build footprint rule', () => {
  const d=designFromRecipe({name:'wreck-placement-gate'});
  d.mapMakerCandidate=true;
  d.models=[{model:'VDX_GDI_HUMVEE',at:[-66,24],deg:60,sink:0.5}];
  const result=scoreDesign(d);
  assert.ok(!result.fail.some(f=>/^placement: VDX_GDI_HUMVEE/.test(f)), result.fail.join('; '));
});
test('snow recipe keeps cover within 9 m of each locked tower', () => {
  const d=designFromRecipe({name:'tower-cover-gate'});
  const failures=checkRules(d).fail.filter(f=>f.includes('tower at')&&f.includes('no cover'));
  assert.deepEqual(failures,[]);
});
test('empty flat terrain scores below frost for view and cover', () => {
  const frost = scoreDesign(designFromRecipe({}));
  const d = designFromRecipe({});
  Object.assign(d.terrain.network,{ ridges:[], rocks:[], lookouts:[], clear:[], tunnels:{kinds:{}, halls:[],ramps:[]} });
  d.props=[]; d.models=[]; d.spawners=[]; d.turrets=[];
  const empty = scoreDesign(d);
  assert.ok(empty.parts.view < frost.parts.view);
  assert.ok(empty.parts.cover < frost.parts.cover);
  assert.ok(empty.parts.density < frost.parts.density);
  assert.ok(empty.score < frost.score);
});
test('travel refuses an out-of-bounds endpoint', () => {
  assert.equal(travel(designFromRecipe({}),[1000,0],[0,0]),Infinity);
});
test('combined recipe options retain geometry gates; a sealed rear route is rejected', () => {
  const d=designFromRecipe({hills:6,tunnels:'many',trees:'dense',seed:2,options:{backDoor:true,extraTowers:true}});
  assert.deepEqual(scoreDesign(d).fail,[]);
  const broken=structuredClone(d);
  broken.turrets[0]=[-272,50];
  assert.ok(scoreDesign(broken).fail.some(f=>/backDoor/.test(f)));
});
