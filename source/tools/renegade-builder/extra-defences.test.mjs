import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { designFromRecipe, menu } from './map-recipe.mjs';
import { cloneDefenceControllers, objectList, nodeOf, micros, chunks, extraDefences } from './extra-defences.mjs';
import { attachBuildingScripts } from './ldd-building-scripts.mjs';
import { buildingPackage } from './building-package.mjs';
import { teamOf } from './turrets.mjs';
const source = () => readMix(decodeURIComponent(new URL('../../LevelEdit/Renegade/Data/C&C_Peniswar.mix', import.meta.url).pathname).replace(/^\/(\w:)/,'$1')).entries.find(e => e.name.toLowerCase() === 'c&c_peniswar.ldd').data;
const copies = [{ sourceNode: 150017, node:1880001 }, { sourceNode:150010, node:1880002 }];

test('extraObelisk is an opt-in mirrored trial, retaining canonical frost', () => {
  assert.equal(menu.find(m => m.id === 'extraObelisk').status, 'trial');
  const base = designFromRecipe({}), on = designFromRecipe({ options:{extraObelisk:true} });
  assert.deepEqual(base, JSON.parse(readFileSync(new URL('./test-baselines/frost.json',import.meta.url))));
  assert.deepEqual(extraDefences(base), []);
  const [g,n] = extraDefences(on);
  assert.equal(g.pad[0],-n.pad[0]); assert.equal(g.pad[1],n.pad[1]);
  assert.equal(on.terrain.flat.length,base.terrain.flat.length+2);
  assert.equal(on.turrets.length,2);
});

test('extra controllers keep class/preset/team and receive unique ids and owner-linked firing scripts', () => {
  const before = source(), original = Buffer.from(before), after = cloneDefenceControllers(before,copies);
  assert.deepEqual(before,original);
  const list = objectList(after).records;
  assert.equal(list.length,objectList(before).records.length+2);
  const ids = list.map(r => after.readUInt32LE(chunks(after,r.ds,r.de).find(k=>k.t===0x100100).ds));
  assert.equal(new Set(ids).size,ids.length);
  const scriptableIds = list.flatMap(r=>micros(after,r).filter(m=>m.chunk===0x255f4723&&m.id===1&&m.len===4).map(m=>after.readUInt32LE(m.off)));
  assert.equal(new Set(scriptableIds).size,scriptableIds.length);
  assert.equal(teamOf(after,1880001),1);
  assert.equal(teamOf(after,1880002),0);
  for (const c of copies) {
    const a = list.find(r=>nodeOf(after,r)===c.sourceNode), b = list.find(r=>nodeOf(after,r)===c.node);
    assert.equal(b.t,a.t);
    const values = r => micros(after,r).filter(m=>(m.chunk===0x364ca02f&&m.id===2)||(m.chunk===0xc56bd31&&m.id===2)).map(m=>after.subarray(m.off,m.off+m.len));
    assert.deepEqual(values(a),values(b));
  }
  const stock=readFileSync(new URL('../map-system/stock/C&C_Under/c&c_under.ldd',import.meta.url));
  const r=attachBuildingScripts(after,stock);
  assert.equal(r.scripts,attachBuildingScripts(before,stock).scripts+4);
  for (const c of copies) {
    const rec=objectList(r.data).records.find(x=>nodeOf(r.data,x)===c.node);
    const links=micros(r.data,rec).filter(m=>m.chunk===0x255f4723&&m.id===2).map(m=>r.data.readUInt32LE(m.off));
    assert.equal(links.length,2);
    const owner=r.data.readUInt32LE(chunks(r.data,rec.ds,rec.de).find(k=>k.t===0x100100).ds);
    const entries=[];
    const walk=(s,e)=>{for(const k of chunks(r.data,s,e)){if(k.t===0x7ceeb2e)entries.push(k);else if(k.c || k.t===0x36a82eab)walk(k.ds,k.de);}};
    walk(0,r.data.length);
    const serials=entries.flatMap(e=>micros(r.data,e).filter(m=>m.id===5&&m.len===4).map(m=>r.data.readUInt32LE(m.off)));
    assert.equal(new Set(serials).size,serials.length);
    for(const link of links){
      const entry=entries.find(k=>micros(r.data,k).some(m=>m.id===3&&m.len===4&&r.data.readUInt32LE(m.off)===link));
      assert.ok(entry);
      assert.ok(micros(r.data,entry).some(m=>m.id===4&&m.len===4&&r.data.readUInt32LE(m.off)===owner));
    }
  }
  assert.throws(()=>cloneDefenceControllers(after,copies),/duplicate/);
});

test('static package can be independently placed for both instances', () => {
  const p={type:'Nod_Obelisk',record:[0,0,0],yawDeg:180};
  const a=buildingPackage([p]),b=buildingPackage([{...p,record:[24,0,0]}]);
  assert.ok(a.length>0); assert.equal(a.length,b.length);
  a.forEach((o,i)=>{assert.equal(b[i].name,o.name);assert.ok(Math.abs(b[i].transform[3]-o.transform[3]-24)<1e-5);});
});
