import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, basename, dirname, resolve } from 'node:path';
import { readMix } from './mix-lib.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { listMeshes } from './w3d-move.mjs';
import { deflateSync } from 'node:zlib';

const DATA = dirname(decodeURIComponent(new URL(import.meta.url).pathname)).replace(/^\/(\w:)/,'$1')+'/../game-data';
const round = n => Number.isFinite(n) ? +n.toFixed(3) : null;
function chunks(b, s=0, e=b.length) {
  const out=[];
  for(let p=s;p+8<=e;) { const raw=b.readUInt32LE(p+4), end=p+8+(raw&0x7fffffff); if(end>e) break;
    out.push({id:b.readUInt32LE(p), ds:p+8, de:end, container:Boolean(raw&0x80000000)}); p=end; }
  return out;
}
function flatten(b) { const out=[]; const walk=(s=0,e=b.length)=>{ for(const n of chunks(b,s,e)){out.push(n);if(n.container)walk(n.ds,n.de);} }; walk(); return out; }
function entry(es, ext) { return es.find(e=>e.name.toLowerCase().endsWith(ext)); }
function rotation(t) { return [[t[0],t[1],t[2]],[t[4],t[5],t[6]],[t[8],t[9],t[10]]].map(r=>r.map(round)); }
function textureRefs(b,m) {
  const out=new Set(); const walk=(s,e)=>{ for(const n of chunks(b,s,e)){if(n.id===0x32)out.add(b.toString('latin1',n.ds,n.de).replace(/\0.*$/,'').toLowerCase());if(n.container)walk(n.ds,n.de);} };
  walk(m.ds,m.de); return [...out].sort();
}
function dynamicRecords(b) {
  const presets=new Map(readFileSync(DATA+'/catalog/presets-index.csv','latin1').split(/\r?\n/).map(l=>l.match(/^[^,]*,"([^"]*)",(\d+),/)).filter(Boolean).map(m=>[+m[2],m[1]]));
  const out=[];
  for(const n of flatten(b)) if(n.id===0x364ca02f||n.id===0x3c7f88ce) {
    let p=n.ds; const ms=new Map();
    while(p+2<=n.de) { const id=b[p],len=b[p+1]; if(p+2+len>n.de)break;ms.set(id,b.subarray(p+2,p+2+len));p+=2+len; }
    const idbuf=ms.get(n.id===0x3c7f88ce?3:2);
    if(idbuf?.length===4) { const id=idbuf.readUInt32LE(); out.push({kind:n.id===0x3c7f88ce?'spawner':'object',presetId:id,preset:presets.get(id)||null,position:null,rotation:null,decoded:'preset reference only; placement transform unresolved'}); }
  }
  return out;
}
const modelCatalog=new Set(JSON.parse(readFileSync(DATA+'/catalog/model-catalog.json','utf8')).map(x=>x.model.toLowerCase()));
const textureCatalog=new Set(JSON.parse(readFileSync(DATA+'/catalog/texture-catalog.json','utf8')).map(x=>x.texture.toLowerCase()));
export function decodeMix(path) {
  const es=readMix(path).entries, lsd=entry(es,'.lsd'), ldd=entry(es,'.ldd'), wlt=entry(es,'.wlt'), statics=lsd?readStatics(lsd.data):[];
  const models=statics.map(s=>({model:s.name,position:[3,7,11].map(i=>round(s.t[i])),rotation:rotation(s.t),classification:modelCatalog.has(s.name.toLowerCase())?'STOCK':'THEIRS'})).sort((a,b)=>a.model.localeCompare(b.model)||JSON.stringify(a.position).localeCompare(JSON.stringify(b.position)));
  const placements=models.map(({model,position,rotation})=>({model,position,rotation}));
  const buildings=placements.filter(x=>/^(MGREF|MNREF|MGPWR|MNPWR|MGBAR|MNHND|MNATR|MGWEP|MNOBL|MGAGD)/i.test(x.model));
  const terrain=es.filter(e=>/\.w3d$/i.test(e.name)).flatMap(e=>listMeshes(e.data).map(m=>({file:e.name,mesh:m.name,position:null,textures:textureRefs(e.data,m),area:null,slope:null,blend:null,extent:{min:m.min.map(round),max:m.max.map(round)},decoded:'bounds and texture references decoded; area, slope and blend require terrain-study'})));
  const textures=es.filter(e=>/\.(dds|tga)$/i.test(e.name)).map(e=>({name:e.name,size:e.name.toLowerCase().endsWith('.dds')&&e.data.length>=20?[e.data.readUInt32LE(16),e.data.readUInt32LE(12)]:null,classification:textureCatalog.has(e.name.toLowerCase())?'STOCK':'THEIRS'})).sort((a,b)=>a.name.localeCompare(b.name));
  return {map:{extent:null,buildings,repair_pads:[],silos:[],turrets:[],harvest_fields:[],tunnels:[],spawners:[],pickups:[],statics:placements,unresolved:'Dynamic transforms and design metadata are unresolved; empty groups do not assert absence.'},models,terrain,textures,lights:{source:wlt?.name||null,lights:null,decoded:wlt?'WLT light records not decoded by available study':'no WLT entry'},scripts:es.filter(e=>/\.(txt|ini|cfg|lua|cs)$/i.test(e.name)).map(e=>({file:e.name,text:e.data.toString('latin1')})),dynamic:ldd?dynamicRecords(ldd.data):[],files:es.length};
}
export function compareDesign(models, design) {
  const rows=[];
  for(const group of [design?.buildings,design?.models,design?.statics]) if(Array.isArray(group)) for(const item of group) {
    const name=item.model||item.name||item.key, at=item.at||item.position;
    if(!name||!Array.isArray(at)) continue;
    const hit=models.find(m=>m.model.toLowerCase()===String(name).toLowerCase()&&Math.abs(m.position[0]-at[0])<=0.01&&Math.abs(m.position[1]-at[1])<=0.01);
    rows.push({model:name,expected:at,matched:Boolean(hit)});
  }
  return {compared:rows.length,matched:rows.filter(x=>x.matched).length,positionsAgree:rows.length>0&&rows.every(x=>x.matched),rows};
}
function writePng(file,points) {
  if(!points.length)return false; const w=512,h=512,min=[0,1].map(i=>Math.min(...points.map(p=>p[i]))),max=[0,1].map(i=>Math.max(...points.map(p=>p[i]))),rgb=Buffer.alloc(w*h*3,245);
  for(const [x,y] of points){const px=Math.max(0,Math.min(w-1,Math.round((x-min[0])/Math.max(1,max[0]-min[0])*(w-1)))),py=h-1-Math.max(0,Math.min(h-1,Math.round((y-min[1])/Math.max(1,max[1]-min[1])*(h-1)))),o=(py*w+px)*3;rgb[o]=36;rgb[o+1]=95;rgb[o+2]=55;}
  const crc=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;}return (~c)>>>0;};
  const chunk=(t,d)=>{const n=Buffer.alloc(4);n.writeUInt32BE(d.length);const body=Buffer.concat([Buffer.from(t),d]),c=Buffer.alloc(4);c.writeUInt32BE(crc(body));return Buffer.concat([n,body,c]);};
  const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)rgb.copy(raw,y*(w*3+1)+1,y*w*3,(y+1)*w*3);const ih=Buffer.alloc(13);ih.writeUInt32BE(w);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;
  writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])); return true;
}
export function writeBreakdown(path,out) {
  mkdirSync(out,{recursive:true}); const d=decodeMix(path), es=readMix(path).entries, lsd=entry(es,'.lsd'), st=lsd?readStatics(lsd.data):[];
  const put=(n,v)=>writeFileSync(join(out,n),JSON.stringify(v,null,2)+'\n');
  put('map.json',d.map);put('models.json',d.models);put('terrain.json',d.terrain);put('textures.json',d.textures);put('lights.json',d.lights);put('scripts.json',d.scripts);
  const picture=writePng(join(out,'top-down.png'),st.map(s=>[s.t[3],s.t[7]]).filter(p=>p.every(Number.isFinite)));
  writeFileSync(join(out,'SUMMARY.md'),`# ${basename(path)}\n\n- MIX entries: ${d.files}\n- Static models: ${st.length}\n- Terrain meshes: ${d.terrain.length}\n- Textures: ${d.textures.length}\n- Dynamic records: ${d.dynamic.length} (preset references only; transforms unresolved)\n- Lights: ${d.lights.decoded}\n- Top-down: ${picture?'top-down.png':'unavailable: no readable static positions'}\n\nUnknown fields remain null and carry explicit limits.\n`);
  return d;
}
if(process.argv[1]?.replace(/\\/g,'/').endsWith('/mix-to-code.mjs')) { const [path,out]=process.argv.slice(2);if(!path||!out){console.error('Usage: node mix-to-code.mjs <map.mix> <out-dir>');process.exit(2);}writeBreakdown(path,out); }
