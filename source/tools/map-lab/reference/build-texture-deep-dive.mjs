import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const refDir = path.join(root, 'tools/map-lab/reference');
const inventory = JSON.parse(fs.readFileSync(path.join(refDir, 'inventory.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'tools/game-data/catalog/texture-catalog.json'), 'utf8'));
const structures = JSON.parse(fs.readFileSync(path.join(refDir, 'structures.json'), 'utf8'));
const maps = inventory.maps.filter(x => x.source === 'base game').map(x => JSON.parse(fs.readFileSync(path.join(refDir, 'maps', `${x.name}.json`), 'utf8')));
const cat = new Map(catalog.map(x => [x.texture.toLowerCase(), x]));
const canon = s => s.toLowerCase();
const terrainFor = m => {
  if (m.terrain !== 'other') return m.terrain;
  const n = m.name.toLowerCase();
  if (/city/.test(n)) return 'city';
  if (/field|islands|skirmish/.test(n)) return 'grass';
  if (/volcano|complex/.test(n)) return 'rocky';
  if (/mesa|canyon|hourglass|walls/.test(n)) return 'desert';
  return 'unclassified';
};
const classify = (name, info={}) => {
  const n=name.toLowerCase(), material=(info.material||'').toLowerCase(), role=(info.role||'').toLowerCase(), use=(info.main_use||'').toLowerCase();
  if (/wreck|debris|crash/.test(n)) return 'wreck';
  if (/vehicle|tank|buggy|truck|harvester|apache|helicopter|orca/.test(n)) return 'vehicle';
  if (/tree|bush|grass|cactus|joshua|plant|fern|flower|foliage/.test(n)) return 'nature';
  if (/road|path|tarmak|asphalt|pavement/.test(n) || use==='road') return 'road';
  if (/cliff|rock|mnt|mount|cave/.test(n) || material==='rock' || role.includes('cliff')) return 'cliff';
  if (/building|wall|roof|house|barn|silo|base|bunker|concrete|cement|metal|door/.test(n) || ['building','wall','roof'].includes(use)) return 'building';
  if (info && (material==='sand'||material==='snow'||material==='grass'||role==='ground'||use==='ground'||use==='floor')) return 'ground';
  return 'prop';
};

const textureMaps = new Map();
for (const m of maps) for (const [name,count] of Object.entries(m.terrainTextures||{})) {
  const k=canon(name); if(!textureMaps.has(k)) textureMaps.set(k, {name, perMap:{}});
  textureMaps.get(k).perMap[m.name]=count;
}
const textures=[...textureMaps.values()].map(x=>{
  const info=cat.get(canon(x.name));
  const seen=Object.keys(x.perMap);
  const terrainClasses=[...new Set(seen.map(n=>terrainFor(maps.find(m=>m.name===n))))];
  const evidence=info ? `catalog archive=${info.in_archive}; catalog map evidence=${Object.entries(info.used_in||{}).map(([m,n])=>`${m}:${n}`).join(', ')||'none'}` : 'not found in texture catalog; map texture counts are the evidence';
  return {name:x.name,kind:'texture',use:classify(x.name,info),theme:info?.theme||null,material:info?.material||null,stock:info?.in_archive ?? null,reuseScope:seen.length>=5?'broad-evidence (not literally all terrains)':terrainClasses.length>1?'multi-terrain evidence':'terrain-limited evidence',terrainClasses,evidence,perMap:x.perMap,totalMapCount:Object.values(x.perMap).reduce((a,b)=>a+b,0)};
}).sort((a,b)=>a.name.localeCompare(b.name));

const objectMaps=maps.map(m=>({name:m.name,terrain:terrainFor(m),modelNames:m.modelNames||{},familyCounts:m.modelCountsByFamily||{},stockEvidence:m.sourceEvidence||null,note:'Model-name counts/family counts are observed records, not validated placed preset totals.'}));
const objectCandidates=[];
for(const m of maps) for(const [name,count] of Object.entries(m.modelNames||{})) {
  const prior=objectCandidates.find(x=>x.name===name);
  if(prior){prior.perMap[m.name]=count;prior.terrainClasses=[...new Set([...prior.terrainClasses,terrainFor(m)])];}
  else objectCandidates.push({name,kind:'model/preset-name',use:classify(name),reuseScope:'map-evidence only',terrainClasses:[terrainFor(m)],stock:true,evidence:'Appears in base-game map summary modelNames; counts indicate indexed occurrences, not necessarily placed preset instances.',perMap:{[m.name]:count}});
}
for(const o of objectCandidates){const n=Object.keys(o.perMap).length;o.reuseScope=n>=5?'broad map evidence (not all terrain classes)':o.terrainClasses.length>1?'multi-terrain evidence':'terrain-specific/single-map evidence';}

const structureNotes=structures.structures.map(s=>({role:s.role,models:s.modelNames||[s.modelName].filter(Boolean),stockAssets:structures.sourceAssets,placementStatus:s.status,counts:null,evidence:`${structures.map}: ${s.status}; asset filename evidence only; not enough to claim placed instance counts or cross-terrain reuse.`}));
const terrainClasses=['grass','desert','mountain','rocky','city','snow','unclassified'];
const assignTerrain=t=>{
  if(t==='mountain')return ['snow','rocky','desert'];
  if(t==='rocky')return ['rocky']; if(t==='grass')return ['grass']; if(t==='city')return ['city']; if(t==='desert')return ['desert']; if(t==='snow')return ['snow']; return ['unclassified'];
};
for(const item of [...textures,...objectCandidates]) item.recommendedTerrains=item.terrainClasses.flatMap(assignTerrain).filter((v,i,a)=>a.indexOf(v)===i);

const summary=[...new Set([...textures.map(x=>x.use),...objectCandidates.map(x=>x.use)])].sort().map(use=>({use,textureCandidates:textures.filter(x=>x.use===use).length,objectNames:objectCandidates.filter(x=>x.use===use).length}));
const data={title:'Base-game texture and object deep dive',version:1,scope:{baseGameMaps:maps.length,source:'inventory.json base game entries; per-map maps/*.json summaries',terrainClassification:'Inventory terrain where present; other terrain inferred conservatively by map name, otherwise unclassified.',countsMeaning:'Texture counts are W3D terrain slot counts. Model-name counts are indexed model occurrences/family counts and are not verified placed preset counts.',availableTerrainClasses:terrainClasses,limitations:['textures.json/catalog evidence has no pixels','structure placements and transforms are incomplete','no general stock object preset catalog with placed counts is present in the reference set']},summary,perMap:objectMaps,textures,objects:objectCandidates,structures:structureNotes};
const md=[];
md.push('# Base-game texture and object deep dive','',`Scope: ${maps.length} base-game maps. Texture counts are terrain-slot counts; object model-name counts are indexed occurrences and must not be read as verified placed preset totals.`,'','## Summary table','','| Terrain/use | Textures | Object/model names | Practical reading |','|---|---:|---:|---|');
for(const t of terrainClasses) for(const s of summary){const relevant=textures.filter(x=>x.use===s.use&&x.recommendedTerrains.includes(t)).length;const objs=objectCandidates.filter(x=>x.use===s.use&&x.recommendedTerrains.includes(t)).length;if(relevant||objs)md.push(`| ${t} / ${s.use} | ${relevant} | ${objs} | Evidence-led candidates; see detailed lists below. |`);}
md.push('',`**Scope limits:** ${data.scope.limitations.join('; ')}. “All terrain” means broadly portable by function or supported on many terrain classes; no item is marked universally approved.`,``,`## Per-map counts`,``,`Texture entries show each map’s count; object names show indexed model-name occurrence counts and family totals. Maps marked “unclassified” remain so because inventory does not identify their terrain.`);
for(const m of maps){md.push('',`### ${m.name} — ${terrainFor(m)}`,`Textures (${Object.keys(m.terrainTextures||{}).length} names): ${Object.entries(m.terrainTextures||{}).map(([n,c])=>`${n} ×${c}`).join(', ')||'none indexed'}`,`Model names (${Object.keys(m.modelNames||{}).length}): ${Object.entries(m.modelNames||{}).map(([n,c])=>`${n} ×${c}`).join(', ')||'none indexed'}`,`Family counts: ${Object.entries(m.modelCountsByFamily||{}).map(([n,c])=>`${n}=${c??'unknown'}`).join(', ')||'not indexed'}`);}
for(const t of terrainClasses){md.push('',`## ${t[0].toUpperCase()+t.slice(1)} terrain`);for(const use of ['ground','cliff','road','building','prop','vehicle','nature','wreck']){const rows=[...textures,...objectCandidates].filter(x=>x.use===use&&x.recommendedTerrains.includes(t));md.push('',`### ${use}`);if(!rows.length){md.push('No defensible candidates in the indexed reference data.');continue;}for(const x of rows){const mapsUsed=Object.entries(x.perMap).map(([n,c])=>`${n} ×${c}`).join(', ');md.push(`- **${x.name}** — ${x.kind}; reuse: ${x.reuseScope}; stock: ${x.stock===null?'unknown':x.stock?'yes':'not confirmed in archive'}. Evidence: ${x.evidence}${mapsUsed?`; per-map: ${mapsUsed}`:''}`);}}}
md.push('','## Generic candidates and approval questions','','Generic functional candidates to review: portable props, barrels/crates, repair pads, old houses/barns/silos, and simple rocks/trees. This dataset does not establish that an old house, barn, or silo is a stock model across maps; repair-pad asset filenames are verified only for Glacier Flying. No candidate is approved automatically.','','### What I need you to decide','','- Which reuse candidates should be approved as generic across every terrain, and which should stay terrain-specific?','- Should the proposed terrain-name inference for maps currently labelled `other` be accepted, or should those maps remain unclassified until corrected source labels are available?','- Do you want a follow-up source with decoded placed-object presets/transforms so counts for houses, barns, silos, vehicles, and repair pads can be verified?','');
fs.writeFileSync(path.join(refDir,'texture-deep-dive.json'),JSON.stringify(data,null,2)+'\n');
fs.writeFileSync(path.join(refDir,'texture-deep-dive.md'),md.join('\n')+'\n');
console.log(`wrote ${textures.length} texture records, ${objectCandidates.length} model-name records, ${maps.length} maps`);
