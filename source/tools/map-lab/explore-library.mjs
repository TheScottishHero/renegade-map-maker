import fs from 'node:fs';
import path from 'node:path';

export function emptiness(d) {
  const p=(d.models??[]).map(m=>m.at), xs=p.map(a=>a[0]), ys=p.map(a=>a[1]);
  if(p.length<4)return {emptyPct:100,uncoveredPct:100,isolatedPct:100};
  let all=0,empty=0,uncovered=0,isolated=0;
  for(let x=Math.min(...xs);x<=Math.max(...xs);x+=6)for(let y=Math.min(...ys);y<=Math.max(...ys);y+=6){
    all++;const ds=p.map(a=>Math.hypot(a[0]-x,a[1]-y));if(Math.min(...ds)>20)empty++;if(Math.min(...ds)>40)uncovered++;if(ds.filter(v=>v<=20).length===1)isolated++;
  }
  return {emptyPct:+(100*empty/all).toFixed(1),uncoveredPct:+(100*uncovered/all).toFixed(1),isolatedPct:+(100*isolated/all).toFixed(1)};
}
export function chooseRecipe({base,options,best,random=Math.random}) {
  if(best?.length&&random()<.75){
    const top=best.slice(0,Math.min(12,best.length)), parent=top[Math.floor(random()*top.length)].recipe;
    const key=options[Math.floor(random()*options.length)], recipe=structuredClone(parent);
    recipe.seed=1+Math.floor(random()*200);
    if(key==='hills')recipe.hills=Math.max(0,Math.min(6,recipe.hills+(random()<.5?-1:1)));
    else if(key==='tunnels')recipe.tunnels=['few','normal','many'][Math.max(0,['few','normal','many'].indexOf(recipe.tunnels)+(random()<.5?-1:1))%3];
    else if(key==='trees')recipe.trees=['sparse','normal','dense'][Math.max(0,['sparse','normal','dense'].indexOf(recipe.trees)+(random()<.5?-1:1))%3];
    else recipe.options[key]=!recipe.options[key];
    return recipe;
  }
  return {...base,name:'lab',hills:Math.floor(random()*7),tunnels:['few','normal','many'][Math.floor(random()*3)],trees:['sparse','normal','dense'][Math.floor(random()*3)],options:{...base.options,...Object.fromEntries(options.map(o=>[o,random()<.5]))},seed:1+Math.floor(random()*200)};
}
export function updateLibrary({file,version,records,candidate}) {
  const old=records.filter(x=>x.recipe), top=old.sort((a,b)=>(b.score-(b.emptyMetrics?.emptyPct??b.empty??100))-(a.score-(a.emptyMetrics?.emptyPct??a.empty??100))).slice(0,20);
  const ranked=[...top,candidate].sort((a,b)=>(b.score-b.emptyMetrics.emptyPct)-(a.score-a.emptyMetrics.emptyPct));
  const next=ranked.slice(0,20), score=x=>x.score-x.emptyMetrics.emptyPct;
  fs.writeFileSync(file,next.map(x=>JSON.stringify(x)).join('\n')+'\n');
  const before=top[0],after=next[0];
  return {better:!!after&&(!before||score(after)>score(before)),bestDelta:before&&after?+(score(after)-score(before)).toFixed(2):null,version};
}
export function winnerSummary(rows) {
  if(!rows.length)return 'No passing maps recorded yet.';
  const avg=f=>+(rows.reduce((s,r)=>s+(f(r)||0),0)/rows.length).toFixed(1);
  const freq=k=>{const c={};for(const r of rows)c[String(r.recipe[k])]=(c[String(r.recipe[k])]||0)+1;return Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]??'unknown';};
  return `Local measured summary (${rows.length} winners): average score ${avg(r=>r.score)}, empty ground ${avg(r=>r.emptyMetrics?.emptyPct)}%; most common hills=${freq('hills')}, tunnels=${freq('tunnels')}, trees=${freq('trees')}. This is descriptive, not causal.`;
}
export function writeBest({out,records,version,stats}) {
  const rows=records.filter(x=>x.recipe).sort((a,b)=>(b.score-b.emptyMetrics.emptyPct)-(a.score-a.emptyMetrics.emptyPct)).slice(0,20);
  const lines=['# Best map recipes','',`Builder ${version}. Tried ${stats.tried}, passed ${stats.passed}, retained ${stats.kept}. Library: ${records.length}.`,'','| score | empty % | >40m empty % | isolated % | models | builder | verdict | build/check | hills | tunnels | trees | seed |','|---:|---:|---:|---:|---:|---|---|---|---:|---|---|---:|',...rows.map(x=>`| ${x.score} | ${x.emptyMetrics.emptyPct} | ${x.emptyMetrics.uncoveredPct} | ${x.emptyMetrics.isolatedPct} | ${x.models} | ${x.builder} | ${x.ownerVerdict??'pending'} | ${x.checked} | ${x.recipe.hills} | ${x.recipe.tunnels} | ${x.recipe.trees} | ${x.recipe.seed} |`),'','## Winner commonality',winnerSummary(rows),'','## Latest rescoring','Each builder version is rescored from the preserved recipes; deltas compare the best score less empty-ground percentage.',''];
  fs.writeFileSync(path.join(out,'BEST.md'),lines.join('\n'));
}
export function compareRescores(previous,current) {
  const before=new Map(previous.map(r=>[JSON.stringify(r.recipe),r.score-r.emptyMetrics.emptyPct]));
  const deltas=current.map(r=>({recipe:r.recipe,delta:+((r.score-r.emptyMetrics.emptyPct)-(before.get(JSON.stringify(r.recipe))??(r.score-r.emptyMetrics.emptyPct))).toFixed(2)}));
  return {better:deltas.filter(x=>x.delta>0).length,worse:deltas.filter(x=>x.delta<0).length,unchanged:deltas.filter(x=>x.delta===0).length,deltas};
}
