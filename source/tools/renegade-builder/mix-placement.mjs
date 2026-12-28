import { KIT_ROOT } from './kit-root.mjs';
// Extract measurable object and terrain placement facts from a MIX archive.
import { readMix } from './mix-lib.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { listMeshes } from './w3d-move.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = (KIT_ROOT);
const CATALOG = join(ROOT, 'tools/game-data/catalog');
const finite = x => Number.isFinite(x);
const round = x => finite(x) ? +x.toFixed(1) : null;
const src = (type, detail) => ({ type, ...(detail ? { detail } : {}) });

export function distanceToLine(px, py, x1, y1, x2, y2) {
  const A = px - x1, B = py - y1, C = x2 - x1, D = y2 - y1;
  const len = C * C + D * D, param = len ? (A * C + B * D) / len : -1;
  const t = Math.max(0, Math.min(1, param)), dx = px - (x1 + t * C), dy = py - (y1 + t * D);
  return Math.hypot(dx, dy);
}

export function familyOf(name = '') {
  const n = String(name).toLowerCase();
  if (/spawn/.test(n)) return 'spawner';
  if (/tree|pine|palm|plant|bush/.test(n)) return 'tree';
  if (/rock|cliff|boulder/.test(n)) return 'rock';
  if (/repair|silo|bldg|building|refinery|power.?plant|barracks|hand.?of.?nod|airstrip/.test(n)) return 'building';
  if (/pickup|weapon|health|ammo|armor|crate/.test(n)) return 'pickup';
  return 'other';
}

function children(b, s, e) {
  const out = []; let p = s;
  while (p + 8 <= e) { const type = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), size = raw & 0x7fffffff, ds = p + 8, de = ds + size; if (de > e) break; out.push({ type, p, ds, de, size, cont: !!(raw >>> 31) }); p = de; }
  return out;
}

function readTerrainMeshes(b) {
  const out = [], containerTypes = new Set([0, 0x24, 0x25, 0x26, 0x28, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48, 0x100]);
  function walk(s, e) {
    for (const k of children(b, s, e)) {
      if (k.type === 0) {
        let verts = null, tris = null; const names = [], alphas = [];
        (function inner(a, z, inLight = false) { for (const c of children(b, a, z)) {
          if (c.type === 0x02 && !verts) verts = c;
          if (c.type === 0x20 && !tris) tris = c;
          if (c.type === 0x32 && !inLight) names.push(b.toString('latin1', c.ds, c.de).replace(/\0.*$/, '').toLowerCase());
          if (c.type === 0x3b && !inLight) alphas.push(Buffer.from(b.subarray(c.ds, c.de)));
          if (c.cont || containerTypes.has(c.type)) inner(c.ds, c.de, inLight || c.type === 0x25 || c.type === 0x26);
        } })(k.ds, k.de);
        if (!verts || !tris) continue;
        const v = []; for (let p = verts.ds; p + 12 <= verts.de; p += 12) v.push([0,1,2].map(i => b.readFloatLE(p + i * 4)));
        const t = []; for (let p = tris.ds; p + 32 <= tris.de; p += 32) { const ids = [0,1,2].map(i => b.readUInt32LE(p + i * 4)); if (ids.every(i => i < v.length)) t.push(ids); }
        out.push({ vertices: v, triangles: t, textures: [...new Set(names)], alphas });
      } else if (k.cont) walk(k.ds, k.de);
    }
  }
  walk(0, b.length); return out;
}

function terrainAt(meshes, x, y) {
  let best = null;
  for (const m of meshes) for (const [ia, ib, ic] of m.triangles) {
    const a = m.vertices[ia], b = m.vertices[ib], c = m.vertices[ic];
    const den = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]); if (Math.abs(den) < 1e-9) continue;
    const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den, v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den, w=1-u-v;
    if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
    const z=u*a[2]+v*b[2]+w*c[2]; if (best && best.z >= z) continue;
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    best={ z, slope: Math.atan2(Math.hypot(nx,ny),Math.abs(nz))*180/Math.PI, texture:m.textures[0] || null };
  }
  return best;
}

function nearestLineDistance(x, y, lines) {
  let d = null; for (const line of lines) for (let i=1;i<line.length;i++) { const p=line[i-1],q=line[i],n=distanceToLine(x,y,p[0],p[1],q[0],q[1]); if (d===null||n<d)d=n; } return d;
}

function materialNames(b) { return [...new Set((b.toString('latin1').match(/[A-Za-z0-9_+\\-]{2,64}\.(?:tga|dds)/gi)||[]).map(x=>x.toLowerCase()))]; }

export async function placementFor(mixPath, outDir) {
  const { entries } = readMix(mixPath), staticsEntry = entries.find(e=>/\.lsd$/i.test(e.name));
  const terrainEntry = entries.filter(e=>/\.w3d$/i.test(e.name)).sort((a,b)=>b.data.length-a.data.length)[0];
  const catalog = JSON.parse(readFileSync(join(CATALOG,'texture-catalog.json'),'utf8'));
  const models = JSON.parse(readFileSync(join(CATALOG,'mission-objects.json'),'utf8'));
  const modelByName = new Map((Array.isArray(models)?models:[]).filter(m=>m.layer==='static').map(m=>[String(m.model||'').toLowerCase(),m]));
  const terrain = terrainEntry ? readTerrainMeshes(terrainEntry.data) : [];
  const allMeshes = terrainEntry ? listMeshes(terrainEntry.data) : [];
  const lines = allMeshes.filter(m=>/road|lane|path|track/i.test(m.name)).map(m=>[[m.min[0],m.min[1]],[m.max[0],m.max[1]]]);
  const mouthMeshes = allMeshes.filter(m=>/tunnel|portal|mouth/i.test(m.name));
  const objects = [];
  if (staticsEntry) for (const s of readStatics(staticsEntry.data)) {
    const x=s.t[3], y=s.t[7], z=s.t[11], ground=finite(x)&&finite(y)?terrainAt(terrain,x,y):null;
    const vals={ name:s.name, family:familyOf(s.name), x:round(x), y:round(y), z:round(z), height_above_ground:ground?round(z-ground.z):null,
      slope:ground?round(ground.slope):null, distance_to_road_or_lane:lines.length?round(nearestLineDistance(x,y,lines)):null,
      distance_to_tunnel_mouth:mouthMeshes.length?round(Math.min(...mouthMeshes.map(m=>Math.hypot(x-m.centre[0],y-m.centre[1])))):null,
      texture_under:ground?.texture||null };
    const measured=['name','x','y','z','height_above_ground','slope','distance_to_road_or_lane','distance_to_tunnel_mouth','texture_under'];
    vals.source=Object.fromEntries(measured.map(k=>[k, vals[k]===null?null:src('measured', k==='name'?'LSD static record':k.startsWith('distance')?'W3D mesh geometry':'LSD transform / terrain W3D triangles')]));
    const catalogRecord=modelByName.get(s.name.toLowerCase());
    vals.source.family=catalogRecord?src('catalogued','mission-objects.json'):src('inferred','familyOf: name keyword rules (tree/pine/palm/plant/bush; rock/cliff/boulder; repair/silo/building tokens; pickup/weapon/health/ammo/crate; spawn)');
    objects.push(vals);
  }
  // Terrain blend and boundaries are emitted only when vertex color alpha supplies a nontrivial blend mask.
  const regions=[];
  for (const m of terrain) if(m.textures.length>=2 && m.alphas.length) {
    const points=m.vertices.filter((_,i)=>m.alphas.some(a=>a[i*4+3]>0&&a[i*4+3]<255));
    if(points.length) regions.push({textures:m.textures.slice(0,2),blend_width:null,position:{x:round(points.reduce((s,p)=>s+p[0],0)/points.length),y:round(points.reduce((s,p)=>s+p[1],0)/points.length),z:round(points.reduce((s,p)=>s+p[2],0)/points.length)},source:{textures:src('measured','W3D material names'),blend_width:null,position:src('measured','W3D blend vertex positions')}});
  }
  const themes=new Map((Array.isArray(catalog)?catalog:[]).map(t=>[String(t.texture||'').toLowerCase(),t.theme||null]));
  const tunnelTex=materialNames(terrainEntry?.data||Buffer.alloc(0)).filter(n=>/tunnel|cave|tube|sewer|mine|portal/.test(n));
  const tunnels=mouthMeshes.map((m,i)=>({name:m.name||`tunnel-${i+1}`, textures_inside:null, mouths:[], source:{textures_inside:null}}));
  // Textures are not assigned to mouths or interior unless spatial W3D evidence identifies them.
  for(const t of tunnels){ t.candidate_catalogued_textures=tunnelTex.map(texture=>({texture,theme:themes.get(texture)||null,source:src('catalogued','texture-catalog.json')})); }
  for (const [i,o] of objects.entries()) if (modelByName.has(o.name.toLowerCase())) o.source.family=src('catalogued','mission-objects.json');
  const result={objects,regions,tunnels}; mkdirSync(outDir,{recursive:true}); writeFileSync(join(outDir,'placement.json'),JSON.stringify(result,null,2)); return result;
}
