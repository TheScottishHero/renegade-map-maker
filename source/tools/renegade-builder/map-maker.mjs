import { readModelNorms } from '../map-lab/metrics.mjs';
import { propWarnings } from './prop-metrics.mjs';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { menu, readRecipe, designFromRecipe } from './map-recipe.mjs';
import { scoreDesign } from './map-score.mjs';

// Evaluation is injectable for testing a run where every candidate fails a gate.
export function makeCandidates(input, {root=process.cwd(), seeds=30, evaluate=scoreDesign, norms=readModelNorms()}={}) {
  const recipe=readRecipe(input);
  if(!Number.isInteger(seeds) || seeds<1 || seeds>30) throw Error('seeds must be an integer from 1 to 30 (default 30)');
  if(!Number.isSafeInteger(recipe.seed+seeds-1)) throw Error('seed range exceeds safe integers');
  const designs=join(root,'designs'), report=join(root,'recipes',recipe.name+'.report.md');
  const targets=Array.from({length:Math.min(3,seeds)},(_,i)=>join(designs,`mb-${recipe.name}-${i+1}.design.json`));
  for(const p of [report,...targets]) if(existsSync(p)) throw Error(`output exists: ${p}; choose a new recipe name to preserve originals`);
  const rows=[];
  for(let i=0;i<seeds;i++) {
    const seed=recipe.seed+i, design=designFromRecipe({...recipe,seed}, { norms });
    design.mapMakerCandidate=true;
    // Keep scores, not terrain layout caches for all thirty candidates.
    rows.push({seed,...evaluate(design,norms),warnings:propWarnings(design, norms)});
  }
  rows.sort((a,b)=>Number(b.pass)-Number(a.pass) || b.score-a.score || a.seed-b.seed);
  const best=rows.filter(r=>r.pass).slice(0,3), failures=new Map();
  for(const row of rows) for(const reason of new Set(row.fail)) failures.set(reason,(failures.get(reason)??0)+1);
  const common=[...failures].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]))[0];
  const clean=s=>String(s).replaceAll('|','/').replaceAll('\n',' ');
  const lines=[`# Map maker: ${recipe.name}`,'',`Seeds: ${seeds}. Passing: ${rows.filter(r=>r.pass).length}.`,
    'In-memory design checks only; no build, installation or play-test sign-off.','',
    '| seed | gates | score | view | lanes | cover | travel | density | anchors | placement | base distance m | anchored % | empty % | failures |',
    '|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|',
    ...rows.map(r=>`| ${r.seed} | ${r.pass?'PASS':'FAIL'} | ${r.score} | ${r.parts.view??0} | ${r.parts.lanes??0} | ${r.parts.cover??0} | ${r.parts.travel??0} | ${r.parts.density??0} | ${r.parts.anchors??0} | ${r.parts.placement??0} | ${r.measures?.clutterBaseDistanceM??''} | ${Math.round(100*(r.measures?.anchorShare??0))} | ${Math.round(100*(r.measures?.emptyShare??0))} | ${r.fail.map(clean).join('; ')} |`),''];
  for (const row of rows) if (row.warnings.length) lines.push('Prop warnings for seed ' + row.seed, ...row.warnings.map(w => '- ' + clean(w)), '');
  const evidence = Object.assign({}, ...rows.map(row => row.evidence));
  for (const [model, {maps, placed}] of Object.entries(evidence)) lines.push('- Environment preference for ' + model + ' uses ' + placed + ' placements across ' + maps + ' maps.');
  if(common) lines.push(`Commonest failure: ${clean(common[0])} (${common[1]}/${seeds} seeds).`,'');
  if(!best.length) lines.push('All candidates failed. No best designs were written.');
  else lines.push('Best designs:',...best.map((r,i)=>`- designs/mb-${recipe.name}-${i+1}.design.json — seed ${r.seed}, score ${r.score}`));
  mkdirSync(designs,{recursive:true}); mkdirSync(join(root,'recipes'),{recursive:true});
  // All evaluation completes before any output. Exclusive writes preserve originals.
  for(let i=0;i<best.length;i++) writeFileSync(targets[i],JSON.stringify(designFromRecipe({...recipe,seed:best[i].seed}, { norms }),null,1)+'\n',{flag:'wx'});
  writeFileSync(report,lines.join('\n')+'\n',{flag:'wx'});
  return {exitCode:best.length?0:1,report,rows,best:best.map((r,i)=>({seed:r.seed,path:targets[i]})),commonFailure:common?.[0]};
}

export function main(args=process.argv.slice(2), options={}) {
  try {
    if(args.length===1 && args[0]==='menu') {
      for(const m of menu) console.log(`${m.id} [${m.status}]: ${m.question} ${m.adds}. Balance: ${m.balanceRule}.`);
      return 0;
    }
    if(args[0]!=='make' || !args[1] || ![2,4].includes(args.length) || (args.length===4&&args[2]!=='--seeds'))
      throw Error('usage: node map-maker.mjs menu | make recipes/<name>.json [--seeds 30]');
    const recipePath=resolve(options.root??process.cwd(),args[1]);
    const r=makeCandidates(JSON.parse(readFileSync(recipePath,'utf8')),{...options,seeds:args.length===4?Number(args[3]):30});
    console.log(`Report: ${r.report}`);
    if(r.exitCode) console.error(`All seeds failed: ${r.commonFailure??'unknown gate failure'}`);
    else for(const b of r.best) console.log(`Best: seed ${b.seed}: ${b.path}`);
    return r.exitCode;
  } catch(error) { console.error(error.message); return 1; }
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) process.exitCode=main();
