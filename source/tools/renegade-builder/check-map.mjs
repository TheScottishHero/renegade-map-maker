import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {scoreDesign} from './map-score.mjs';
import {designSpacing} from './map-spacing.mjs';
import {networkMeshes,layout} from './network-map.mjs';
import {tunnelReach} from './tunnel-reach.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
export const gate=(id,status,value,limit,place,recipeSetting,detail='')=>({id,status,value:value??null,limit:limit??null,place:place??null,recipeSetting:recipeSetting??null,detail});
export function textureChecks(d,{catalogue=read(path.join(root,'tools/game-data/catalog/texture-catalog.json')),owner=read(path.join(root,'tools/game-data/catalog/texture-uses.json'))}={}) {
  const byName=new Map(catalogue.map(t=>[t.texture,t])),surfaces=[],checks=[];
  for(const m of networkMeshes(d)) {
    let worst=1,degenerate=0,example=null;
    for(const pass of m.passes||[])for(const ids of m.tris){const [a,b,c]=ids.map(i=>m.verts[i]),[u,v,w]=ids.map(i=>pass.uvs[i]);const e=b.map((x,i)=>x-a[i]),f=c.map((x,i)=>x-a[i]),s=[v[0]-u[0],v[1]-u[1]],t=[w[0]-u[0],w[1]-u[1]],det=s[0]*t[1]-s[1]*t[0];
      if(Math.abs(det)<1e-10){degenerate++;example=a;continue;}
      const U=e.map((x,i)=>(x*t[1]-f[i]*s[1])/det),V=e.map((x,i)=>(f[i]*s[0]-x*t[0])/det),A=U.reduce((n,x)=>n+x*x,0),B=U.reduce((n,x,i)=>n+x*V[i],0),C=V.reduce((n,x)=>n+x*x,0),disc=Math.sqrt((A-C)**2+4*B*B),lo=(A+C-disc)/2,hi=(A+C+disc)/2,stretch=lo>1e-12?Math.sqrt(hi/lo):Infinity;
      if(stretch>worst){worst=stretch;example=a;}}
    const textures=(m.passes||[]).map(p=>p.texture),place={mesh:m.name,at:example||m.verts[0]},unknown=textures.filter(t=>!byName.has(t));
    surfaces.push({mesh:m.name,textures,maxUVStretch:Number.isFinite(worst)?+worst.toFixed(3):null,degenerateUVTriangles:degenerate,place});
    checks.push(gate('texture-catalogue:'+m.name,unknown.length?'unknown':'pass',unknown,[],place,null,'Catalogue presence does not certify suitability.'));
    checks.push(gate('texture-uv:'+m.name,degenerate||worst>4?'fail':'pass',{stretch:Number.isFinite(worst)?worst:null,degenerate}, {maxStretch:4,maxDegenerate:0},place,null,'Provisional engineering limit 4; not calibrated to owner preference. A failure requires a tool fix, not a recipe invention.'));
    for(const t of textures){const rule=owner.textures?.[t];if(rule&&['unused','needs-rule'].includes(rule.status))checks.push(gate('owner-texture:'+m.name+':'+t,'unknown',rule.status,'owner-approved use',place,null,rule.note));}
  }
  for(const id of ['surface-use-floor-wall','snow-outside-dirt-inside','matched-tunnel-sets','no-bland-faces','no-door-ledges-or-rock-fins'])checks.push(gate(id,'unknown',null,'rendered review plus catalogue evidence',null,null,'Judgement/evidence required; UV stretch and a catalogue match cannot prove this.'));
  return {surfaces,checks,judgement:'No vision model is called by this measurement function. Owner/render review remains separate.'};
}
export function checkMap(d,{limits={},players=null,geometry=true,textures=true}={}) {
  const checks=[],s=designSpacing(d,{players}),legacy=geometry?scoreDesign(d):null;
  if(legacy)checks.push(gate('design-score-gates',legacy.pass?'pass':'fail',legacy.fail,[],{map:d.name},null,'Detailed legacy text preserved; unmapped failures require a tool request.'));
  for(const [key,direction,setting] of [['emptyShare','max','trees'],['meanDistanceM','max','trees'],['areaPerBaseDistanceM','max',null],['objectsPer10000M2','min','trees'],['longestEmptyRunM','max','trees'],['poiNearestMeanM','max',null],['areaPerPlayerM2','max',null]]) {
    const bound=limits[key]?.[direction],value=s[key],known=Number.isFinite(bound)&&Number.isFinite(value);
    checks.push(gate('spacing:'+key,!known?'unknown':(direction==='max'?value<=bound:value>=bound)?'pass':'fail',value,{[direction]:bound??null,samples:limits[key]?.samples??0},s.largestEmptyPatches[0]?.at,setting,'Measured stock envelope is provisional; different object representations limit comparability.'));
  }
  const N=d.terrain.network,L=layout(d),reach=tunnelReach(d);
  checks.push(gate('tunnel-exit-distance',reach.worst<=60?'pass':'fail',reach.worst,{max:60},reach.at||null,'tunnels'));
  for(const [i,r] of L.ramps.entries()) {
    const axis=r.down?.endsWith('x')?0:1,slope=Math.abs(N.floor)/(r.max[axis]-r.min[axis]);
    checks.push(gate('tunnel-mountain:'+i,r.cover?'pass':'fail',!!r.cover,true,{at:r.min},'tunnels','Covered entrance intent; exported mountain/smoothness still needs review.'));
    checks.push(gate('tunnel-slope:'+i,slope<=.62?'pass':'fail',slope,{max:.62},{at:r.min},'tunnels'));
  }
  const texture=textures?textureChecks(d):null;if(texture)checks.push(...texture.checks);
  const failures=checks.filter(c=>c.status==='fail'),unknown=checks.filter(c=>c.status==='unknown');
  // Explicitly distinguish measured gates from missing review; neither is build sign-off.
  const measurementPass=failures.length===0;
  const compact=s.meanDistanceM===null?0:100/(1+s.meanDistanceM/24);
  return {version:1,map:d.name,pass:measurementPass&&!unknown.length,measurementPass,status:failures.length?'failed':unknown.length?'review-required':'pass',score:+((legacy?.score??0)*.75+compact*.25).toFixed(4),legacy,spacing:s,texture,checks,failures,unknown,toolRequests:failures.filter(f=>!f.recipeSetting).map(f=>({gate:f.id,request:'Provide a measured fix or recipe control; local AI must not edit code.'})),limitations:s.limitations};
}
export function checkFile(file,options={}) {
  if(fs.statSync(file).isDirectory()) {
    const manifest=read(path.join(file,'pipeline-build.json'));
    const result=checkMap(read(manifest.design),options),mix=path.join(file,'C&C_Peniswar.mix');
    for(const script of ['verify-chunks.mjs','check-scripts.mjs']){const r=spawnSync(process.execPath,[path.join(root,'tools/renegade-builder',script),mix],{encoding:'utf8',windowsHide:true,timeout:120000});result.checks.push(gate('build:'+script,r.status===0?'pass':'fail',r.status,0,{file:mix},null,String(r.stdout||'')+String(r.stderr||'')));}
    result.failures=result.checks.filter(c=>c.status==='fail');result.measurementPass=!result.failures.length;result.pass=result.measurementPass&&!result.unknown.length;result.status=result.failures.length?'failed':result.unknown.length?'review-required':'pass';return result;
  }
  return checkMap(read(file),options);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){try{const [file,limitsFile]=process.argv.slice(2);if(!file)throw Error('usage: node check-map.mjs <design.json|pipeline-build-folder> [references.json]');const r=checkFile(file,{limits:limitsFile?read(limitsFile).limits:{}});console.log(JSON.stringify(r));process.exitCode=r.measurementPass?0:1;}catch(e){console.log(JSON.stringify({status:'error',pass:false,error:e.message}));process.exitCode=1;}}
