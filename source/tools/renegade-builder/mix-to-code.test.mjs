import test from 'node:test';
import assert from 'node:assert/strict';
import { compareBreakdowns } from './mix-to-code-batch.mjs';
import { compareDesign, decodeMix } from './mix-to-code.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readStatics } from './lsd-statics-survey.mjs';
import { readMix } from './mix-lib.mjs';

const stockData = new URL('../game-data/Renegade-install/backup/2/data/', import.meta.url);
const labLsd = new URL('../../updateforclaude/research/map-breakdowns/community/ours_mb-labfps/files/c&c_peniswar.lsd', import.meta.url);
const labDesign = new URL('./designs/mb-labfps.design.json', import.meta.url);

test('batch spacing and base distance use static positions without empty-neighbor NaN',()=>{
  const rows=compareBreakdowns([{name:'sample',data:{models:[{position:[-10,0,0]},{position:[10,0,0]},{position:[-9,0,0]}],map:{buildings:[{position:[-10,0,0]},{position:[10,0,0]}]}}}]);
  assert.equal(rows[0].staticCount,3);
  assert.equal(rows[0].medianNearestM,1);
  assert.equal(rows[0].baseCenterDistanceM,20);
});
test('batch reports unknown spacing for a single object',()=>{
  const [row]=compareBreakdowns([{name:'one',data:{models:[{position:[0,0,0]}],map:{buildings:[]}}}]);
  assert.equal(row.medianNearestM,null);assert.equal(row.baseCenterDistanceM,null);
});
test('design positions require exact model and planar coordinates',()=>{
  const models=[{model:'tree_a',position:[2,3,4]}];
  assert.equal(compareDesign(models,{statics:[{model:'tree_a',at:[2,3]}]}).positionsAgree,true);
  assert.equal(compareDesign(models,{statics:[{model:'tree_b',at:[2,3]}]}).positionsAgree,false);
});
const here = existsSync(labLsd) && existsSync(new URL('C&C_Under.mix', stockData)) ? {} : { skip: 'needs stock maps and the old lab build in data/' };
test('stock MIX and lab build models preserve LSD positions',here,()=>{
  for(const [mix,lsdName] of [['C&C_Under.mix','c&c_under.lsd'],['C&C_Glacier_Flying.mix','c&c_glacier_flying.lsd']]) {
    const path=fileURLToPath(new URL(mix, stockData)), decoded=decodeMix(path), raw=readMix(path).entries.find(e=>e.name.toLowerCase()===lsdName);
    const expected=readStatics(raw.data), byKey=new Map(decoded.models.map(m=>[m.model+JSON.stringify(m.position),m]));
    assert.equal(decoded.models.length,expected.length);
    for(const s of expected)assert.ok(byKey.has(s.name+JSON.stringify([3,7,11].map(i=>+s.t[i].toFixed(3)))));
  }
  const expected=readStatics(readFileSync(labLsd));
  const normalized=expected.map(s=>({model:s.name,position:[3,7,11].map(i=>+s.t[i].toFixed(3))}));
  const props=JSON.parse(readFileSync(labDesign,'utf8')).models;
  assert.ok(expected.length>0);assert.equal(compareDesign(normalized,{models:normalized}).matched,expected.length);
  assert.equal(compareDesign(normalized,{models:props}).compared,props.length);
});

test('lab build static positions match every design prop', here, () => {
  const models = readStatics(readFileSync(labLsd)).map(({ name, t }) => ({
    model: name,
    position: [t[3], t[7], t[11]],
  }));
  const design = JSON.parse(readFileSync(labDesign, 'utf8'));
  const comparison = compareDesign(models, { models: design.models });
  assert.equal(comparison.compared, design.models.length);
  assert.equal(comparison.positionsAgree, true);
});
