// Map explorer. Create tools/map-lab/STOP to stop; this runner is already active.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { emptiness,chooseRecipe,writeBest,compareRescores } from './explore-library.mjs';
const HERE=path.dirname(fileURLToPath(import.meta.url)),ROOT=path.resolve(HERE,'../..'),RB=path.join(ROOT,'tools/renegade-builder'),OUT=path.join(ROOT,'updateforclaude/research/map-library');
const load=f=>import(pathToFileURL(path.join(RB,f)).href),{designFromRecipe}=await load('map-recipe.mjs'),{scoreDesign}=await load('map-score.mjs');
const base=JSON.parse(fs.readFileSync(path.join(RB,'recipes/frost.json'),'utf8')),options=JSON.parse(fs.readFileSync(path.join(RB,'map-menu.json'),'utf8')).filter(o=>o.status!=='not built'&&o.id in base.options).map(o=>o.id);
const KEEP=80,once=process.argv.includes('--once');try{os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const version=execFileSync('git',['log','-1','--format=%h','--','tools/renegade-builder'],{cwd:ROOT,encoding:'utf8'}).trim();fs.mkdirSync(OUT,{recursive:true});
const lib=path.join(OUT,'passes.jsonl'),tried=path.join(HERE,'tried.txt'),history=path.join(OUT,'rescores.jsonl'),seen=new Set(fs.existsSync(tried)?fs.readFileSync(tried,'utf8').split('\n'):[]),stats={tried:0,passed:0,kept:0,fails:{}};let misses=0;
const gameRunning=()=>/game2?\.exe/i.test(execFileSync('tasklist',{encoding:'utf8',windowsHide:true}).split('\n').filter(l=>/^game2?\.exe/i.test(l)).join(''));
function score(recipe){const d=designFromRecipe(recipe);d.mapMakerCandidate=true;return {d,r:scoreDesign(d),emptyMetrics:emptiness(d)}}
function rescore(){const rows=fs.existsSync(lib)?fs.readFileSync(lib,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[], before=rows.map(x=>({...x,emptyMetrics:x.emptyMetrics??{emptyPct:x.empty??100,uncoveredPct:0,isolatedPct:0}})), current=[];
 for(const old of before){const {r,emptyMetrics}=score(old.recipe);current.push({...old,score:r.score,parts:r.parts,emptyMetrics,pass:r.pass,checked:r.pass?'design checks only':'failed design checks',ownerVerdict:old.ownerVerdict??'pending'});}
 const cmp=compareRescores(before,current);fs.appendFileSync(history,JSON.stringify({at:new Date().toISOString(),builder:version,...cmp})+'\n');fs.writeFileSync(lib,current.map(x=>JSON.stringify(x)).join('\n')+'\n');writeBest({out:OUT,records:current,version,stats});return current;}
while(!fs.existsSync(path.join(HERE,'STOP'))){if(gameRunning()){Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,60000);continue;}
 const previous=fs.existsSync(lib)?fs.readFileSync(lib,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];let recipe=chooseRecipe({base,options,best:previous.filter(x=>x.pass).sort((a,b)=>b.score-a.score)});recipe.name='lab';const key=version+' '+JSON.stringify(recipe);
 if(seen.has(key)){if(++misses>1000)break;continue;}misses=0;seen.add(key);fs.appendFileSync(tried,key+'\n');let result;try{result=score(recipe)}catch(e){result={r:{pass:false,score:0,parts:{},fail:[String(e.message).slice(0,120)]},emptyMetrics:{emptyPct:100,uncoveredPct:100,isolatedPct:100}};}
 const {r,d,emptyMetrics}=result;stats.tried++;if(r.pass){stats.passed++;if(r.score>=KEEP){stats.kept++;const records=previous.filter(x=>x.recipe);const candidate={at:new Date().toISOString(),builder:version,score:r.score,parts:r.parts,emptyMetrics,models:d.models.length,recipe,pass:true,ownerVerdict:'pending',checked:'design checks only; build and route checks pending'};const ranked=[...records,candidate].sort((a,b)=>(b.score-(b.emptyMetrics?.emptyPct??b.empty??100))-(a.score-(a.emptyMetrics?.emptyPct??a.empty??100))).slice(0,200);fs.writeFileSync(lib,ranked.map(x=>JSON.stringify(x)).join('\n')+'\n');
   // No build integration until a confined offline builder is available.
  }}else for(const f of r.fail||[]){const k=String(f).replace(/-?\d+(\.\d+)?/g,'N').slice(0,100);stats.fails[k]=(stats.fails[k]||0)+1;}
 if(stats.tried%10===0||once){const current=rescore();writeBest({out:OUT,records:current,version,stats});}if(once)break;
}
