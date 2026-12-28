import test from 'node:test';
import assert from 'node:assert/strict';
import { snowPile, snowPileHeight } from './snow-piles.mjs';
import { designFromRecipe } from './map-recipe.mjs';
import { layout } from './network-map.mjs';
import { checkRules } from './check-map-rules.mjs';
import { readFileSync } from 'node:fs';
import { geometryFailures } from './map-score.mjs';

test('snow pile has a broad crouch-cover crest and continuous walkable approach', () => {
  const p=snowPile([-52,38]);
  assert.equal(snowPileHeight(p,-52,38),1.6);
  assert.equal(snowPileHeight(p,-50,38),1.6);
  assert.equal(snowPileHeight(p,-44,38),0);
  for(let x=-62;x<-42;x+=.1) assert.ok(Math.abs(snowPileHeight(p,x+.1,38)-snowPileHeight(p,x,38))/.1<=.401);
  assert.throws(()=>snowPileHeight({...p,h:8},0,0),/slope/);
});

test('test design is independent, mirrored, rules-compliant and preserves cleared driving routes', () => {
  const d=JSON.parse(readFileSync(new URL('./designs/mb-frost-defences.design.json',import.meta.url)));
  const before=structuredClone(d); delete before.terrain.network.snow_piles;
  const base=layout(before), on=layout(d);
  assert.equal(d.extraObelisk,true);
  assert.equal(d.terrain.network.snow_piles.length,2);
  assert.match(d.setting,/Alpine.*ploughed/);
  for(const p of d.terrain.network.snow_piles) {
    assert.ok(on.height(...p.c)>=1.4,'crest must survive terrain flattening');
    assert.ok(on.height(...p.c)<=2,'low pile only');
    for(let x=p.c[0]-p.r-2;x<=p.c[0]+p.r+2;x++) for(let y=p.c[1]-p.r-2;y<=p.c[1]+p.r+2;y++) {
      assert.equal(on.height(x,y),on.height(-x,y));
      // Compare actual resolved surface; steep pre-existing features are excluded
      // only where this addition has no effect.
      for(const [dx,dy] of [[1,0],[0,1]]) if(on.height(x,y)!==base.height(x,y)||on.height(x+dx,y+dy)!==base.height(x+dx,y+dy))
        assert.ok(Math.abs(on.height(x+dx,y+dy)-on.height(x,y))<=.621,`steep pile at ${x},${y}`);
    }
  }
  for(const road of d.terrain.network.clear) for(let i=1;i<road.path.length;i++) {
    const a=road.path[i-1],b=road.path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));
    for(let k=0;k<=n;k++) for(const side of [-1,0,1]) {
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]),x=a[0]+(b[0]-a[0])*k/n-side*(b[1]-a[1])/len*road.w/2,
        y=a[1]+(b[1]-a[1])*k/n+side*(b[0]-a[0])/len*road.w/2;
      assert.equal(on.height(x,y),base.height(x,y),'pile changes a cleared lane');
    }
  }
  assert.deepEqual(checkRules(d).fail,[]);
  assert.deepEqual(designFromRecipe({}),JSON.parse(readFileSync(new URL('./test-baselines/frost.json',import.meta.url))));
});

test('test design retains closed collision surfaces and the existing hillside gate', () => {
  const d=JSON.parse(readFileSync(new URL('./designs/mb-frost-defences.design.json',import.meta.url)));
  assert.deepEqual(geometryFailures(d),[]);
});
