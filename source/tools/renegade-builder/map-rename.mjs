import { KIT_ROOT } from './kit-root.mjs';
// map-rename.mjs (2 Dec 2026, kit 0.2.0): build maps directly under their real archive names.
// Usage: node map-rename.mjs --build <out-dir> --map-name C&C_<Name> [builder options]
// Self-test: node map-rename.mjs --self-test. Legacy 8-character renameMix remains for old exports during migration.
import { readMix, writeMix } from './mix-lib.mjs';
import { appendFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const RB=dirname(fileURLToPath(import.meta.url));
const PROJECT=(process.env.MAPBUILDER_PROJECT||(KIT_ROOT)).replace(/\\/g,'/'),EVIDENCE=join(PROJECT,'updateforclaude/hub/tool-results.jsonl');
function emit(r){mkdirSync(dirname(EVIDENCE),{recursive:true});appendFileSync(EVIDENCE,JSON.stringify(r)+'\n');console.log(JSON.stringify(r));}
export function validMapName(name){return typeof name==='string'&&/^C&C_[A-Za-z0-9_]+$/.test(name);}
export function buildNamedMap(outDir,mapName,args=[]){if(!validMapName(mapName))throw new Error('map name must be C&C_ plus letters, digits or underscores');const r=spawnSync(process.execPath,[join(RB,'peniswar-build.mjs'),outDir,...args,'--map-name',mapName],{cwd:RB,encoding:'utf8',windowsHide:true,maxBuffer:128*1024*1024});if(r.status!==0)throw new Error('named map build failed: '+String(r.stderr||r.stdout||'').slice(-2000));return join(outDir,mapName+'.mix');}
const CODES = { 'snow-forest-path': 'SNOWFRST', 'snow-grand-valley': 'SNOWGRND', 'snow-mountain-pass': 'SNOWPASS', 'snow-winter-b': 'SNOWWINT', 'snow-storm-b': 'SNOWSTRM', 'snow-highland': 'SNOWHIGH', 'snow-glacier-pass': 'SNOWGLAC', 'frozen-gauntlet': 'FROZGNTL', 'canyon-melt-v10': 'CANYMELT', 'city-downtown': 'CITYDOWN', 'desert-mesa-run': 'DESTMESA', 'grass-rolling-hills-b': 'GRASSHLS' };
export const codeFor = (name, given) => { const c = (given || CODES[name] || name.toUpperCase().replace(/[^A-Z0-9]/g, '').padEnd(8, 'X').slice(0, 8)).toUpperCase(); if (!/^[A-Z0-9]{8}$/.test(c)) throw new Error(`map code must be 8 letters/digits, got "${c}"`); return c; };
const patch = (buf, code) => Buffer.from(buf.toString('latin1').split('C&C_PENISWAR').join('C&C_' + code).split('C&C_Peniswar').join('C&C_' + code[0] + code.slice(1).toLowerCase()).split('c&c_peniswar').join('c&c_' + code.toLowerCase()), 'latin1');
export function renameMix(src, code, dest) {
  const mix = readMix(src); let left = 0;
  const entries = mix.entries.map((e) => { const hit = /peniswar/i.test(e.name) || /peniswar/i.test(e.data.toString('latin1', 0, Math.min(e.data.length, 4e7))); const data = hit ? patch(e.data, code) : e.data; left += (data.toString('latin1').match(/peniswar/gi) || []).length; return { name: e.name.replace(/c&c_peniswar/i, 'c&c_' + code.toLowerCase()), data }; });
  const r = writeMix(dest, entries), back = readMix(dest), ok = left === 0 && back.unnamed === 0 && back.entries.some((e) => e.name === 'c&c_' + code.toLowerCase() + '.lsd');
  return { ok, code, file: dest, bytes: r.bytes, left };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const a=process.argv.slice(2);if(a[0]==='--self-test'){const checks=[{name:'21-character boundary accepted',pass:validMapName('C&C_12345678901234567')},{name:'a long name is accepted',pass:validMapName('C&C_Grand_Theft_Renegade')},{name:'a name with a space is rejected',pass:!validMapName('C&C_Two Words')},{name:'unsafe punctuation rejected',pass:!validMapName('C&C_Snow-Map')}],r={id:'CX-11-SELFTEST',at:new Date().toISOString(),tool:'map-rename.mjs',pass:checks.every(x=>x.pass),checks};emit(r);process.exit(r.pass?0:1);}else if(a[0]==='--build'){const out=a[1],i=a.indexOf('--map-name'),name=a[i+1];if(!out||i<0||!name){console.error('usage: node map-rename.mjs --build <out-dir> --map-name C&C_<Name> [builder options]');process.exit(2);}try{const args=a.slice(2).filter((x)=>x!=='--map-name'&&x!==name);const mix=buildNamedMap(out,name,args);emit({id:'CX-11',at:new Date().toISOString(),tool:'map-rename.mjs',pass:true,map_name:name,mix});}catch(e){emit({id:'CX-11',at:new Date().toISOString(),tool:'map-rename.mjs',pass:false,error:e.message});process.exit(1);}}else{const [src,code,dest]=a;if(!dest){console.log('usage: node map-rename.mjs --build <out-dir> --map-name C&C_<Name> [builder options]');process.exit(2);}const r=renameMix(src,codeFor('',code),dest);console.log(`${r.ok?'OK':'FAILED CHECK'} ${dest} (C&C_${r.code}, ${r.bytes} bytes, peniswar left ${r.left})`);process.exit(r.ok?0:1);}}
