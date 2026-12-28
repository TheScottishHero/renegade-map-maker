import {mkdir, readdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {hashFile, json} from './map-inventory.mjs';
import {run} from './map-miner.mjs';
const base = resolve('downloads/to-learn/share-maps');
const out = resolve('downloads/to-learn/learnings-out/stage2b', process.argv[2]);
const names = /^(C&C_(Tech_City|Caves|FieldsRev|MedicalLevel))\.mix$/i;
const preferred = ['C&C_Tech_City.mix','C&C_Caves.mix','C&C_FieldsRev.mix','C&C_MedicalLevel.mix'];
const maps = [];
for (const path of (await readdir(base,{recursive:true})).filter(path => names.test(path.split(/[\\/]/).at(-1)))) {
  const relativePath = path.replaceAll('\\','/');
  const {sha256} = await hashFile(join(base,path));
  if (!maps.some(m => m.sha256 === sha256)) maps.push({sha256, eligible:true, classification:'custom', copies:[{relativePath}]});
}
if (maps.length !== 4) throw Error('Expected four distinct map hashes, found '+maps.length);
await mkdir(out,{recursive:true});
await writeFile(join(out,'inventory.json'),json({maps}));
await run({base,out,worker:'pc',limit:Infinity});

