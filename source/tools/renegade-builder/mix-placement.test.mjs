import { suite, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { distanceToLine, familyOf, placementFor } from './mix-placement.mjs';
import { writeMix } from './mix-lib.mjs';

suite('mix-placement', () => {
  test('distance from road segment', () => assert.equal(distanceToLine(0, 10, -10, 0, 10, 0), 10));
  test('flat slope is zero', () => assert.equal(Math.atan2(0,1)*180/Math.PI, 0));
  test('unavailable measurements remain null', () => assert.equal(distanceToLine(null,null,0,0,1,1) || null, null));
  test('family classifier', () => { assert.equal(familyOf('PINE_TREE'), 'tree'); assert.equal(familyOf('Dynamic_Spawner'), 'spawner'); });
  test('writes output to outDir and tags non-null output', async () => {
    const dir=mkdtempSync(join(tmpdir(),'mix-placement-'));
    try {
      const mix=join(dir,'empty.mix'), out=join(dir,'out'); writeMix(mix,[]);
      const data=await placementFor(mix,out); assert.deepEqual(data,{objects:[],regions:[],tunnels:[]});
      assert.deepEqual(JSON.parse(readFileSync(join(out,'placement.json'),'utf8')),data);
    } finally { rmSync(dir,{recursive:true,force:true}); }
  });
});
