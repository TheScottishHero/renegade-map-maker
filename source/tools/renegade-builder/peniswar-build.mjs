import { KIT_ROOT } from './kit-root.mjs';
// peniswar-build.mjs - rebuild the Peniswar test map from the existing 3ds Max terrain and the editor-exported level data.
// Steps:
//  1. terrain: rotate the Y-up export to Z-up (file -y becomes height), drop the GUIDE placement meshes
//  2. buildings: merge each building's model (enc_*.w3d numbered meshes) onto its guide pad, facing set per team
//  3. level data: move the building records, the two team spawners and the pickups to match (ldd tools, in place)
//  4. pack C&C_Peniswar.mix with the terrain included (it was a loose file before)
// Usage: node peniswar-build.mjs <out-dir>
import { tuftPicture } from './grass-edges.mjs';
import { extraDefences, cloneDefenceControllers, nameExtraShell } from './extra-defences.mjs';
import { switchOff } from './pickups-off.mjs';
import { oneMesh } from './one-mesh.mjs';
import { swapsFor, swapPictures } from './texture-pack.mjs';
import { tintName, SHINES, outdoorPieces, hueOf, glassMesh } from './tint-names.mjs';
import { addTurrets, turretList, towerFiles } from './turrets.mjs';
import { fields, fieldFor, zoneCentre } from './tiberium.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { orientTerrain, fixModelName } from './w3d-orient.mjs';
import { listMeshes, placeMeshZ, placeMeshMatrix, setMeshAttributes } from './w3d-move.mjs';
import { loadGround } from './ground-height.mjs';
import { scatterProps } from './prop-scatter.mjs';
import { limitStreetLamps } from './object-rules.mjs';
import { placeDefences } from './place-defences.mjs';
import { placeYardCover } from './place-yard-cover.mjs';
import { reserveRouteMargins } from './traversal-routes.mjs';
import { addSpawners } from './ldd-add-spawners.mjs';
import { writeMix, readMix } from './mix-lib.mjs';
import { patchLevelStatics } from './lsd-gen.mjs';
import { doorStatics, addVaultSpawners, addSpawnerDefs, spawnerDefs } from './vaults.mjs';
import { missingFrom, removeBuildings, ownUsed } from './small-base.mjs';
import { linksOf, addTelepadRecords, addTelepadDefs } from './telepads.mjs';
import { walkDoors } from './walk-gate.mjs'; import { tankDoors, doorObject, doorFile, addDoorDefs, addRecords } from './tank-gate.mjs';
import { pointsOf, stormDefs, stormFiles, stormItems, stormSpawners } from './ion-storm.mjs';
import { awake, pointsOf as skyOf, strikeDefs, strikeFiles, strikeItems, strikeSpawners } from './sky-strikes.mjs';
import { eventDefs, eventFiles, eventItems, eventSpawners, eventsOf, teamZones } from './map-events.mjs';
import { pointsOf as rainOf, rainDefs, rainFiles, rainItems, rainSpawners } from './rocket-rain.mjs';
import { takeSilos, addSiloRecords, addSiloDefs, lightObjects, lightFile, siloTeam } from './silos.mjs';
import { generateDesign } from './design-gen.mjs';
import { addZones } from './ldd-add-zones.mjs';
import { pasteDynamic } from './ldd-paste-dynamic.mjs';
import { mergeDep } from './dep-merge.mjs';
import { attachBuildingScripts } from './ldd-building-scripts.mjs';
import { setBuildingTransforms } from './ldd-building-transforms.mjs';
import { readWaypaths } from './waypaths.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { addWaypaths } from './lsd-waypaths.mjs';
import { drivenLines, pathData, writePathData } from './harvester-gate.mjs';
import { makePlanner, vehicleGroundClearance } from './harvester-path.mjs';
import { soundObjects, addSounds } from './lsd-sounds.mjs';
import { soundItems } from './sounds.mjs';
import { caveGallery, tunnelList } from './tunnel-free.mjs';
import { addLadders } from './ldd-ladders.mjs';
import { loadKits, extractKitMeshes } from './structure-kits.mjs';
import { attachScripts } from './ldd-attach-script.mjs';
import { buildingPackage } from './building-package.mjs';
import { loadMissionModels, missionObjects, missionLadders, appendMissionFiles } from './mission-models.mjs';
import { pickupAssignments } from '../master-plan/pickup-layout.mjs';

const ROOT = (KIT_ROOT);
const T = ROOT + '/tools';
const ARCH = T + '/game-data/Archive/always/';
// the ORIGINAL Max export (Y-up, with GUIDE meshes). The editor project's Data copy was replaced with the corrected terrain, so read the backup.
const SRC_W3D = ROOT + '/LevelEdit/Renegade/Data/backup-before-zup/C&C_Peniswar.w3d';
const SRC_MIX = ROOT + '/LevelEdit/Renegade/Data/C&C_Peniswar.mix';
// --under: build on the complete stock Under level data (10 buildings, about 100 spawners, all game objects) instead of the editor export
const UNDER = process.argv.includes('--under');
const NODES = UNDER ? T + '/game-data/catalog/lvl-nodes/C&C_UNDER.csv' : T + '/map-system/out/peniswar-nodes.csv';
const UNDER_DIR = T + '/map-system/newmap/C&C_TestSpawn/';
const FITS = T + '/game-data/catalog/building-shell-fits.json';
const outDir = process.argv.slice(2).find((a) => !a.startsWith('--'));
const nameArg=process.argv.find((x)=>x.startsWith('--map-name=')), nameIndex=process.argv.indexOf('--map-name'), MAP_NAME=nameArg?nameArg.slice(11):nameIndex>=0?process.argv[nameIndex+1]:'C&C_Peniswar';
if (!outDir) { console.error('usage: node peniswar-build.mjs <out-dir> [--map-name C&C_<Name>]'); process.exit(1); }
if (!/^C&C_[A-Za-z0-9_]+$/.test(MAP_NAME)) throw new Error('map name must be C&C_ plus letters, digits or underscores');
// 28 Dec: a model name inside a map holds 15 letters. A longer map name keeps its .mix, .lsd and .ldd; the ground model in it gets the first 15
const INNER=MAP_NAME.slice(0,15), INNER_FILE=INNER.toLowerCase(), MAP_FILE=MAP_NAME.toLowerCase(), MAP_MODEL=INNER.toUpperCase(), OLD_MAP='C&C_Peniswar';
mkdirSync(outDir, { recursive: true });
const log = [];
const say = (s) => { log.push(s); console.log(s); };
function rewriteDdbMapName(input,mapName){
  const oldNames=['C&C_Peniswar','C&C_PENISWAR','c&c_peniswar'],newNames=[mapName,mapName.toUpperCase(),mapName.toLowerCase()];
  const patchLeaf=(buf)=>{const out=[];for(let p=0;p<buf.length;){let hit=-1,old='',rep='';for(let i=0;i<oldNames.length;i++){const b=Buffer.from(oldNames[i]+'.w3d\0','latin1'),at=buf.indexOf(b,p);if(at>=0&&(hit<0||at<hit)){hit=at;old=oldNames[i]+'.w3d\0';rep=newNames[i]+'.w3d\0';}}if(hit<0){out.push(buf.subarray(p));break;}let start=hit;while(start>=2&&hit-start<4&&buf[start-2]!==0&&buf[start-2]!==1&&buf[start-2]!==2&&buf[start-2]!==3&&buf[start-2]!==4&&buf[start-2]!==5&&buf[start-2]!==6&&buf[start-2]!==7)start--;const idAt=hit-2,len=old.length;if(idAt<0||buf[idAt+1]!==len||rep.length>255)throw new Error('unexpected DDB map reference framing');const leaf=Buffer.concat([buf.subarray(p,hit-1),Buffer.from([rep.length]),Buffer.from(rep,'latin1')]);out.push(leaf);p=hit+len;}return Buffer.concat(out);};
  const walk=(buf,start,end)=>{const parts=[];for(let p=start;p<end;){if(p+8>end)throw new Error('truncated DDB chunk header');const id=buf.readUInt32LE(p),raw=buf.readUInt32LE(p+4),size=raw&0x7fffffff,de=p+8+size;if(de>end)throw new Error('DDB chunk exceeds parent');let body=buf.subarray(p+8,de);if(raw>>>31)body=walk(buf,p+8,de);else body=patchLeaf(body);const h=Buffer.alloc(8);h.writeUInt32LE(id);h.writeUInt32LE((body.length|(raw&0x80000000))>>>0,4);parts.push(h,body);p=de;}return Buffer.concat(parts);};
  return walk(input,0,input.length);
}

// ---- 1. terrain
// --design <spec.json>: generate the terrain from a design spec (design-gen.mjs) instead of converting the Max export
const di = process.argv.indexOf('--design');
let terrain0, DESIGN = null, GEN = null, mission = { placements: [], files: [] };
if (di >= 0) {
  DESIGN = limitStreetLamps(JSON.parse(readFileSync(process.argv[di + 1], 'utf8')));
  if (DESIGN.terrain) reserveRouteMargins(DESIGN);
  mission = loadMissionModels(DESIGN.extra_models, T + '/game-data');
  { const swaps = swapsFor(DESIGN); let n = 0; if (swaps) for (const f of mission.files) if (/^r[lsdmb]-/i.test(f.name)) { const r = swapPictures(f.data, swaps); f.data = r.data; n += r.changed; } if (swaps) say('texture pack: ground ' + DESIGN.look.ground + ', ' + n + ' pictures changed on built things'); }
  for (const [name, factor] of outdoorPieces(DESIGN)) { const f = mission.files.find((q) => q.name.toLowerCase() === name + '.w3d'); if (f) f.data = tintW3d(Buffer.from(f.data), factor); }   // built pieces outdoors are as dark as the ground
  if (UNDER && mission.placements.length) throw new Error('extra_models requires generated level statics (omit --under)');
  if (DESIGN.terrain && DESIGN.terrain.scatter) DESIGN.props = [...(DESIGN.props || []), ...scatterProps(DESIGN)];   // rule-placed props (prop-scatter.mjs)
  // standalone game models (trees, bushes, effects: game-data/catalog/model-catalog.json) are static objects placed by name, not merged meshes
  DESIGN.models = [...(DESIGN.models || []), ...(DESIGN.props || []).filter((p) => p.model)]; DESIGN.props = (DESIGN.props || []).filter((p) => !p.model);
  placeDefences(DESIGN);
  placeYardCover(DESIGN);
  writeFileSync(join(outDir, 'placements.design.json'), JSON.stringify(DESIGN, (key, value) => key === '_x' ? undefined : value));
  const g = generateDesign(DESIGN); GEN = g.stats;
  terrain0 = Buffer.from(g.data);
  say(`terrain: generated from design ${process.argv[di + 1]}: ${g.stats.meshes} meshes, ${g.stats.tris} triangles, ${g.stats.verts} vertices (collision flags set by the generator)`);
} else {
  const o = orientTerrain(readFileSync(SRC_W3D), { rotate: true, dropPrefix: 'GUIDE' });
  terrain0 = o.data;
  say(`terrain: ${o.report.rotated} meshes rotated to Z-up, ${o.report.dropped.length} guide meshes dropped`);
  // collision: the export left every mesh with attributes 0 (no collision, so players fall through). Give ground meshes the stock terrain value 0xb0; leave the water surface non-solid.
  let solid = 0;
  for (const m of listMeshes(terrain0)) { if (!/^PW_/.test(m.name)) continue; if (/WATER/.test(m.name)) continue; const was = setMeshAttributes(terrain0, m.ds, m.de, 0xb0); if (was === 0) solid++; }
  say('collision: ' + solid + ' ground meshes set to 0xb0 (physical + projectile + camera); water surface left non-solid');
}
const tmp0 = join(outDir, 'terrain-oriented.w3d'); writeFileSync(tmp0, terrain0);
const ground = loadGround(tmp0);

// ---- 2. buildings on the guide pads (positions from the dropped GUIDE meshes, mapped to Z-up: game (x, y, z) = (x, z_file, -y_file))
const YAW = [(x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x]];
const B = [
  { key: 'GDI_Power_Plant', node: 'mp_GDI_Power_Plant', enc: 'enc_gpwr', pad: [-239, 45], yaw: 0 },
  { key: 'GDI_Refinery', node: 'mp_GDI_Refinery', enc: 'enc_gref', pad: [-240, -47], yaw: 0 },
  { key: 'GDI_Barracks', node: 'mp_GDI_Barracks', enc: 'enc_gbar', pad: [-205, 22], yaw: 0 },
  { key: 'GDI_War_Factory', node: 'mp_GDI_War_Factory', enc: 'enc_gwep', pad: [-209, -13], yaw: 0 },
  { key: 'GDI_Advanced_Guard_Tower', node: 'mp_GDI_Advanced_Guard_Tower', enc: 'enc_gagd', pad: [-158, 0], yaw: 0 },
  { key: 'Nod_Power_Plant', node: 'mp_Nod_Power_Plant', enc: 'enc_npwr', pad: [239, 45], yaw: 2 },
  { key: 'Nod_Refinery', node: 'mp_Nod_Refinery', enc: 'enc_nref', pad: [240, -47], yaw: 2 },
  { key: 'Hand_of_Nod', node: 'mp_Hand_of_Nod', enc: 'enc_nhnd', pad: [205, 22], yaw: 2 },
  { key: 'Nod_Airstrip', node: 'mp_Nod_Airstrip', enc: 'enc_natr', pad: [209, -13], yaw: 2 },
  { key: 'Nod_Obelisk', node: 'mp_Nod_Obelisk', enc: 'enc_nobl', pad: [158, 0], yaw: 2 },
];
const absent = [];   // buildings this map does not have: their records go out of the level (28 Dec; before, they stayed alive where the source level had them)
for (let i = B.length - 1; i >= 0; i--) if (missingFrom(DESIGN).includes(B[i].key)) absent.push(...B.splice(i,1));
// a design file may carry its own pads (footprint centres) for the ten buildings
// design.only: build just these buildings (test maps); the others get no shell and their game records are parked far below the map
const ONLY = DESIGN && DESIGN.only ? new Set(DESIGN.only) : null;
if (DESIGN && DESIGN.pads) for (const b of B) { if (DESIGN.pads[b.key]) b.pad = DESIGN.pads[b.key]; else if (!ONLY || ONLY.has(b.key)) throw new Error('design has no pad for ' + b.key); }
if (DESIGN && DESIGN.yaw) for (const b of B) if (DESIGN.yaw[b.key] !== undefined) b.yaw = DESIGN.yaw[b.key];
const extras = extraDefences(DESIGN);
if (extras.length && process.argv.includes('--enc-shells')) throw Error('extraObelisk trial requires stock Under shells');
if (extras.length && UNDER) throw Error('extraObelisk trial requires editor-export controllers (omit --under)');
for (const extra of extras) B.push({ ...B.find(b => b.key === extra.key), ...extra });
const hidden = [];
const fits = JSON.parse(readFileSync(FITS, 'utf8')).filter((f) => !f.fit);
const median = (a) => a.sort((p, q) => p - q)[Math.floor(a.length / 2)];
// the Obelisk had no fit in building-shell-fits.json; fit-record-offsets.mjs measured it from 5 stock maps (record sits 10.5 below and 4.75 behind the model origin).
// Wrong record offsets (the earlier guess put it 20 m too high) leave the building's own logic away from its shell, so it did not fire.
const OFFSET_OVERRIDE = { Nod_Obelisk: [0.24, -4.75, -10.53] };
const typicalOffset = (type) => { if (OFFSET_OVERRIDE[type]) return OFFSET_OVERRIDE[type]; return typicalOffset0(type); };
const typicalOffset0 = (type) => { const l = fits.filter((f) => f.type === type).map((f) => f.local_offset); return l.length ? [0, 1, 2].map((i) => +median(l.map((v) => v[i])).toFixed(2)) : null; };

const parts = [];                       // top-level chunks of the final terrain
{ let p = 0; while (p + 8 <= terrain0.length) { const sz = terrain0.readUInt32LE(p + 4) & 0x7fffffff; parts.push(terrain0.subarray(p, p + 8 + sz)); p += 8 + sz; } }
const placed = [];
// placement fitted from the 10 stock maps (fit-placement.mjs): per building type a tilt (some models are authored standing on an end), where the model
// origin sits above the ground (a refinery's origin is 16.8 m above the floor because of its basement), and where the level record sits relative to the origin.
const PL = JSON.parse(readFileSync(T + '/game-data/catalog/building-placement.json', 'utf8'));
const TILTM = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]]];
const RZ = (k) => { const c = [1, 0, -1, 0][k % 4], s2 = [0, 1, 0, -1][k % 4]; return [[c, -s2, 0], [s2, c, 0], [0, 0, 1]]; };
const UNDER_TERR = readFileSync(ARCH + 'mp_under.w3d');
const SHELL_PRE = { GDI_Power_Plant: 'MGPWR', Nod_Power_Plant: 'MNPWR', GDI_Refinery: 'MGREF', Nod_Refinery: 'MNREF', GDI_Barracks: 'MGBAR', Hand_of_Nod: 'MNHND', GDI_War_Factory: 'MGWEP', Nod_Airstrip: 'MNATR', Nod_Obelisk: 'MNOBL', GDI_Advanced_Guard_Tower: 'MGAGD' };
const UNDER_PRESET = Object.fromEntries(readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split(String.fromCharCode(10)).slice(1).map((l) => l.split(',')).filter((r) => r[0] === 'C&C_UNDER' && !/SFX/.test(r[1])).map((r) => [r[4].replace('mp_', ''), +r[3]]));
const UNDER_REC = Object.fromEntries(readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')).filter((r) => r[0] === 'C&C_UNDER' && !/SFX/.test(r[1])).map((r) => [r[4].replace('mp_', ''), [+r[6], +r[7], +r[8]]]));
const matmul = (P, Q) => P.map((row) => [0, 1, 2].map((j) => row[0] * Q[0][j] + row[1] * Q[1][j] + row[2] * Q[2][j]));
for (const b of B) {
  if (ONLY && !ONLY.has(b.key)) { hidden.push({ ...b, record: [hidden.length * 20 - 100, 0, -400] }); say(`building ${b.key}: not in this design (record parked at z -400)`); continue; }
  const fit = PL[b.key];
  if (!fit || !fit.record_offset) throw new Error('no placement fit for ' + b.key);
  // Shell from stock Under's own map (22 Nov): the stand-alone enc_* models are laid out differently (Airstrip 30x56 m instead of Under's 104x48 m,
  // Refinery 46 instead of 40 m wide), so the parts copied from Under did not fit them. Under's pieces fit the parts by construction.
  const uSh = (fit.samples || []).find((x) => x.map === 'C&C_Under');
  const uRec = UNDER_REC[b.key];
  if (uSh && uRec && !process.argv.includes('--enc-shells')) {
    const uk = ((uSh.yaw / 90) % 4 + 4) % 4, uo = YAW[uk](uSh.record_offset[0], uSh.record_offset[1]);
    const O = [uRec[0] - uo[0], uRec[1] - uo[1], uRec[2] - uSh.record_offset[2]];          // Under's shell origin
    const pre = SHELL_PRE[b.key];
    const ms = listMeshes(UNDER_TERR).filter((m) => m.name.toUpperCase().startsWith(pre + '^') && Math.hypot(m.centre[0] - O[0], m.centre[1] - O[1]) < 120);
    const k = ((b.yaw - uk) % 4 + 4) % 4, Rk = RZ(k);
    const rotv = (v) => [0, 1, 2].map((i) => Rk[i][0] * v[0] + Rk[i][1] * v[1] + Rk[i][2] * v[2]);
    let mn = [1e9, 1e9], mx = [-1e9, -1e9];
    for (const m of ms.filter((m) => !/PAD|LIFT/i.test(m.name))) for (let cI = 0; cI < 8; cI++) { const r = rotv([(cI & 1 ? m.max[0] : m.min[0]) - O[0], (cI & 2 ? m.max[1] : m.min[1]) - O[1], 0]); for (let a2 = 0; a2 < 2; a2++) { mn[a2] = Math.min(mn[a2], r[a2]); mx[a2] = Math.max(mx[a2], r[a2]); } }
    const ox = b.pad[0] - (mn[0] + mx[0]) / 2, oy = b.pad[1] - (mn[1] + mx[1]) / 2;
    const gz = ground.height(b.pad[0], b.pad[1], 'top'); if (gz === null) throw new Error(`no ground at the ${b.key} pad`);
    // Under's own ground reading can be off (overhang / cliff above: the AGT came out 29 m underground, 22 Nov); fall back to the 10-map median
    const omg = Math.abs(uSh.origin_minus_ground - fit.origin_minus_ground) > 3 ? fit.origin_minus_ground : uSh.origin_minus_ground;
    const oz = gz + omg + (DESIGN?.shell_lift ?? 0.05) + (DESIGN?.building_lift?.[b.key] ?? 0);   // 22 Nov: floors exactly at grass height lost to the grass (Obelisk); lift 5 cm
    const RO = rotv(O), tr = [ox - RO[0], oy - RO[1], oz - RO[2]];                         // v' = Rk v + tr  maps Under's origin onto ours
    for (const [meshIndex,m] of ms.entries()) { const copy = Buffer.from(UNDER_TERR.subarray(m.ds - 8, m.de)); placeMeshMatrix(copy, 8, copy.length, Rk, tr); if (b.extraNode) nameExtraShell(copy,pre,meshIndex); parts.push(copy); }
    const ro = YAW[b.yaw](uSh.record_offset[0], uSh.record_offset[1]);
    const record = [ox + ro[0], oy + ro[1], oz + uSh.record_offset[2]];
    placed.push({ ...b, meshes: ms.length, origin: [ox, oy, oz], record, ground: gz, footprint: [mx[0] - mn[0], mx[1] - mn[1]], fitted_offset: true, shell: 'under', underOrigin: O, k, preset: UNDER_PRESET[b.key] });
    say(`building ${b.key.padEnd(26)} ${String(ms.length).padStart(2)} Under shell meshes, yaw ${b.yaw * 90}, pad (${b.pad.join(', ')}), footprint ${(mx[0] - mn[0]).toFixed(0)}x${(mx[1] - mn[1]).toFixed(0)}, ground ${gz.toFixed(1)}, origin z ${oz.toFixed(1)}, record at (${record.map((v) => v.toFixed(1)).join(', ')})`);
    continue;
  }
  const enc = readFileSync(ARCH + b.enc + '.w3d');
  const allShell = listMeshes(enc).filter((m) => /\^/.test(m.name) && !/LIFT/.test(m.name));
  const meshes = allShell.filter((m) => !/PAD/.test(m.name));      // core shell: sets the footprint
  const extras = allShell.filter((m) => /PAD/.test(m.name));        // vehicle pad pieces (PAD_AREA): merged with the shell but not used for the footprint
  const M = matmul(RZ(b.yaw), TILTM[fit.tilt]);
  const mulv = (v) => [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
  let mn = [1e9, 1e9], mx = [-1e9, -1e9];                                  // footprint of the placed model (corners of every mesh box)
  for (const m of meshes) for (let cI = 0; cI < 8; cI++) { const r = mulv([cI & 1 ? m.max[0] : m.min[0], cI & 2 ? m.max[1] : m.min[1], cI & 4 ? m.max[2] : m.min[2]]); for (let a2 = 0; a2 < 2; a2++) { mn[a2] = Math.min(mn[a2], r[a2]); mx[a2] = Math.max(mx[a2], r[a2]); } }
  const ox = b.pad[0] - (mn[0] + mx[0]) / 2, oy = b.pad[1] - (mn[1] + mx[1]) / 2;   // origin so the footprint centre sits on the pad
  const gz = ground.height(b.pad[0], b.pad[1], 'top');
  if (gz === null) throw new Error(`no ground at the ${b.key} pad`);
  const oz = gz + fit.origin_minus_ground;                                  // origin height above the ground, as measured in the stock maps
  for (const m of [...meshes, ...extras]) {
    const copy = Buffer.from(enc.subarray(m.ds - 8, m.de));                 // whole MESH chunk including its 8-byte header
    placeMeshMatrix(copy, 8, copy.length, M, [ox, oy, oz]);
    parts.push(copy);
  }
  // record offset: stock Under's own sample when there is one (the parts are anchored the same way); the 10-map median otherwise (22 Nov)
  const uS = (fit.samples || []).find((x) => x.map === 'C&C_Under');
  const off = uS && uS.record_offset ? uS.record_offset : fit.record_offset;     // both are in the building's own frame
  const ro = YAW[b.yaw](off[0], off[1]);
  const record = [ox + ro[0], oy + ro[1], oz + off[2]];
  placed.push({ ...b, meshes: meshes.length, origin: [ox, oy, oz], record, ground: gz, footprint: [mx[0] - mn[0], mx[1] - mn[1]], fitted_offset: true });
  say(`building ${b.key.padEnd(26)} ${String(meshes.length).padStart(2)} meshes, tilt ${fit.tilt}, yaw ${b.yaw * 90}, pad (${b.pad.join(', ')}), footprint ${(mx[0] - mn[0]).toFixed(0)}x${(mx[1] - mn[1]).toFixed(0)}, ground ${gz.toFixed(1)}, origin z ${oz.toFixed(1)}, record at (${record.map((v) => v.toFixed(1)).join(', ')})`);
}
// box of a placed package model: the union of its mesh boxes pushed through the object transform
// Tiberium silos are working buildings (silos.mjs): their walls go into the ground model like those of every other building
const tankGates = DESIGN && !UNDER ? [...tankDoors(DESIGN), ...walkDoors(DESIGN)] : []; if (tankGates.length) say('gates: ' + tankGates.map((q) => q.name + ' ' + q.at.join(', ') + ' -> ' + q.to.join(', ') + ' at height ' + q.high).join('; '));   // tank-gate.mjs
const silos = DESIGN && !UNDER && !hidden.some((b) => /Refinery/.test(b.key)) ? takeSilos(mission, ground, parts, (b) => { const dark = [...outdoorPieces(DESIGN)].find(([n]) => siloTeam(n))?.[1] ?? 1; return dark === 1 ? b : tintW3d(Buffer.from(b), dark); }) : [], siloTeams = [...new Set(silos.map((q) => q.team))];
if (silos.length) say(`Tiberium silos: ${silos.map((q) => `${q.team} at (${q.at.map((v) => v.toFixed(1)).join(', ')}), ${q.shells} meshes, ${q.tubes ? 'tubes of ' + q.tubes + ' m to the refinery' : 'no tubes: the refinery is not beside it'}`).join('; ')}`);
const modelCache = new Map();
const tintedModels = new Map();
function modelTint(value) {
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('light_mult must be a number from 0 to 1');
  return value;
}
function tintW3d(buf, factor, alias) {
  const hue = factor < 1 ? hueOf(DESIGN) : [1, 1, 1];
  const tintRgb = (p) => {
    for (let ch = 0; ch < 3; ch++) buf[p + ch] = Math.round(buf[p + ch] * factor * hue[ch]);
  };
  const readName = (p, len) => buf.toString('latin1', p, p + len).split('\0')[0];
  const setName = (p, len, name) => {
    if (name.length >= len) throw new Error('W3D alias exceeds the name field');
    buf.fill(0, p, p + len);
    buf.write(name, p, len, 'latin1');
  };
  let original = '', materials = 0;
  function walk(start, end, parent) {
    for (let p = start; p < end;) {
      if (p + 8 > end) throw new Error('truncated W3D header');
      const id = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), size = raw & 0x7fffffff;
      const ds = p + 8, de = ds + size;
      if (de > end) throw new Error('truncated W3D payload');
      if (alias && parent === -1 && ![0, 0x100, 0x700, ...(DESIGN?.hour_light !== undefined ? [0x200, 0x740] : [])].includes(id)) {
        throw new Error('model alias supports mesh, hierarchy and HLOD chunks only');
      }
      if (!alias && parent === -1 && id === 0 && glassMesh(buf, ds, de)) { materials++; p = de; continue; }   // a lit lamp
      if (id === 0x2d && size === 32) {
        for (const offset of [4, 8, 12, 16]) tintRgb(ds + offset);
        materials++;
      } else if (id === 0x3b && size % 4 === 0) {
        for (let q = ds; q < de; q += 4) tintRgb(q);
        materials++;
      }
      // 26 Dec: most props also carry a click box and a small animation; both only name the model they belong to
      if (alias && id === 0x740 && parent === -1 && size >= 40) {
        const name = readName(ds + 8, 32), dot = name.indexOf('.');
        if (original && (dot < 0 ? name : name.slice(0, dot)).toUpperCase() !== original.toUpperCase()) throw new Error('unexpected W3D box owner');
        setName(ds + 8, 32, alias + (dot < 0 ? '' : name.slice(dot)));
      } else if (alias && id === 0x201 && size >= 36) {
        if (original && readName(ds + 20, 16).toUpperCase() !== original.toUpperCase()) throw new Error('animation of another model');
        setName(ds + 20, 16, alias);
      }
      if (alias && id === 0x101 && size >= 36) {
        original = readName(ds + 4, 16);
        setName(ds + 4, 16, alias);
      } else if (alias && id === 0x1f && size >= 116) {
        if (original) {
          const container = readName(ds + 24, 16);
          if (container.toUpperCase() !== original.toUpperCase()) throw new Error('unexpected W3D mesh container');
          setName(ds + 24, 16, alias);
        } else {
          original = readName(ds + 8, 16);
          if (readName(ds + 24, 16)) throw new Error('expected a standalone W3D mesh');
          setName(ds + 8, 16, alias);
        }
      } else if (alias && id === 0x701 && size >= 40) {
        for (const offset of [8, 24]) {
          if (readName(ds + offset, 16).toUpperCase() !== original.toUpperCase()) throw new Error('unexpected W3D HLOD name');
          setName(ds + offset, 16, alias);
        }
      } else if (alias && id === 0x704 && size >= 36) {
        const name = readName(ds + 4, 32), dot = name.indexOf('.');
        const suffix = dot < 0 ? '' : name.slice(dot);
        const other = (dot < 0 ? name : name.slice(0, dot)).toUpperCase() !== original.toUpperCase();
        if (other && DESIGN?.hour_light === undefined) throw new Error('external W3D HLOD reference');
        if (!other) setName(ds + 4, 32, alias + suffix);   // at night: a part borrowed from another model (a wheel, a flame) keeps its own name and light
      }
      if (raw >>> 31 || id === 0x2a) walk(ds, de, id);   // mission models do not mark their material list as a container
      p = de;
    }
  }
  walk(0, buf.length, -1);
  if (!materials || (alias && !original)) throw new Error('no supported W3D material or model name');
  return buf;
}
// 28 Dec: a bush of ten sheets goes into the map as one piece (one-mesh.mjs), by day too
const joined = new Map(), inOne = (model) => { const k = model.toLowerCase(); if (!joined.has(k)) { const f = /bush|plant|weed|fern|small_dead|tropic40/.test(k) && ['always', 'Always2', 'always3'].map((dir) => T + '/game-data/Archive/' + dir + '/' + k + '.w3d').find(existsSync); joined.set(k, f ? oneMesh(readFileSync(f)) : null); } return joined.get(k); };
function placedModelName(model, factor) {
  if (factor === 1 && !inOne(model)) return model.toUpperCase();
  const key = model.toLowerCase() + ':' + factor;
  if (!tintedModels.has(key)) {
    const alias = tintName(model, factor);
    const path = ['always', 'Always2', 'always3'].map((dir) => T + '/game-data/Archive/' + dir + '/' + model.toLowerCase() + '.w3d').find(existsSync);
    if (!path) throw new Error('missing W3D for tinted model ' + model);
    let data; try { data = tintW3d(Buffer.from(inOne(model) ?? readFileSync(path)), factor, alias); } catch (e) { if (DESIGN?.hour_light === undefined) throw e; say(`${model} keeps its daylight: ${e.message}`); tintedModels.set(key, null); }
    if (data) tintedModels.set(key, { alias, name: alias.toLowerCase() + '.w3d', data });
  }
  return tintedModels.get(key)?.alias ?? model.toUpperCase();
}
function modelBox(name, t) {
  const model = name.split('.')[0].toLowerCase();
  if (!modelCache.has(model)) { let mb = null; for (const d of ['always', 'Always2', 'always3']) { try { const bb = readFileSync(T + '/game-data/Archive/' + d + '/' + model + '.w3d'); const ms = listMeshes(bb); if (ms.length) { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const m of ms) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], m.min[a]); mx[a] = Math.max(mx[a], m.max[a]); } mb = { mn, mx }; } break; } catch {} } modelCache.set(model, mb); }
  const mb = modelCache.get(model); if (!mb) return { min: [t[3] - 5, t[7] - 5, t[11] - 5], max: [t[3] + 5, t[7] + 5, t[11] + 5] };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let c = 0; c < 8; c++) { const x = c & 1 ? mb.mx[0] : mb.mn[0], y = c & 2 ? mb.mx[1] : mb.mn[1], z = c & 4 ? mb.mx[2] : mb.mn[2]; const p = [t[0] * x + t[1] * y + t[2] * z + t[3], t[4] * x + t[5] * y + t[6] * z + t[7], t[8] * x + t[9] * y + t[10] * z + t[11]]; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); } }
  return { min: lo, max: hi };
}
// Props (22 Nov): real stock pieces (bunkers, lamps, trees, rocks, barriers, bridges ...) from the structure-kit library, copied in
// like the building shells. design.props: [{ group: 'BUNK' | 'LAMP' | 'LRG' | ..., kit?: '<kit id>', map?: 'Field', at: [x, y], yaw?: 0-3,
// sink?: metres pushed into the ground (rocks ~1.5), z?: absolute base height }]. The kit's lowest point sits on our ground at 'at'.
if (DESIGN && DESIGN.props && DESIGN.props.length) {
  const kits = loadKits(); const counts = {};
  for (const p of DESIGN.props) {
    const pool = kits.filter((k) => k.portable && (p.kit ? k.id === p.kit : k.group === p.group && (!p.map || k.map === 'C&C_' + p.map)));
    if (!pool.length) { say(`prop ${p.kit || p.group}: no portable stock kit found`); continue; }
    const kit = p.kit ? pool[0] : pool.sort((a, b) => a.triangles - b.triangles)[Math.floor(pool.length / 2)];
    // companions (22 Nov: the dead tree came without its trunk): stock pieces of the same map whose boxes overlap this kit belong with it
    const inside = (o, k2) => o.box.min[0] >= k2.box.min[0] - 1 && o.box.max[0] <= k2.box.max[0] + 1 && o.box.min[1] >= k2.box.min[1] - 1 && o.box.max[1] <= k2.box.max[1] + 1 && o.size[0] * o.size[1] <= k2.size[0] * k2.size[1];
    // a TRUNK: standing on the ground under a raised canopy, covering most of the canopy's footprint, not much bigger (Canyon's dead tree trunk is filed as 'NOD')
    const trunk = (o, k2) => { if (k2.box.min[2] < 1.5 || o.box.min[2] > 0.5) return false; const ox = Math.min(o.box.max[0], k2.box.max[0]) - Math.max(o.box.min[0], k2.box.min[0]), oy = Math.min(o.box.max[1], k2.box.max[1]) - Math.max(o.box.min[1], k2.box.min[1]); return ox > 0 && oy > 0 && ox * oy >= 0.6 * k2.size[0] * k2.size[1] && o.size[0] * o.size[1] <= 2 * k2.size[0] * k2.size[1]; };
    const ov = (a, b2) => a.box.min[0] < b2.box.max[0] && a.box.max[0] > b2.box.min[0] && a.box.min[1] < b2.box.max[1] && a.box.max[1] > b2.box.min[1];
    const group = [kit, ...kits.filter((o) => o !== kit && o.portable && o.map === kit.map && o.type === 'prop' && ov(o, kit) && (inside(o, kit) || trunk(o, kit)))];   // companion = a smaller piece whose footprint lies within this one (trunk under the canopy)
    const ms = group.flatMap((g) => extractKitMeshes(g)); if (!ms.length) continue;
    const bmn = [0, 1, 2].map((a) => Math.min(...group.map((g) => g.box.min[a]))), bmx = [0, 1, 2].map((a) => Math.max(...group.map((g) => g.box.max[a])));
    const c = [(bmn[0] + bmx[0]) / 2, (bmn[1] + bmx[1]) / 2, bmn[2]];
    const k = ((p.yaw || 0) % 4 + 4) % 4, R = RZ(k);
    // rest on the LOWEST ground under the footprint (22 Nov: rocks on the hill floated on the downhill side)
    const hx = (bmx[0] - bmn[0]) / 2, hy = (bmx[1] - bmn[1]) / 2, ext = k % 2 ? [hy, hx] : [hx, hy];
    const gs = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, b2]) => ground.height(p.at[0] + a * ext[0], p.at[1] + b2 * ext[1], 'top')).filter((v) => v !== null);
    const gz = p.z ?? (gs.length ? Math.min(...gs) : 9) - (p.sink ?? 0.35);   // 25 Nov (the owner: look planted, no gaps): props sink 0.35 m below the LOWEST ground under the footprint unless the design says otherwise
    const Rc = [0, 1, 2].map((i) => R[i][0] * c[0] + R[i][1] * c[1] + R[i][2] * c[2]);
    const factor = modelTint(p.light_mult ?? 1);
    for (const m of ms) {
      const copy = Buffer.from(m.buf);
      if (factor !== 1) tintW3d(copy, factor);
      placeMeshMatrix(copy, 8, copy.length, R, [p.at[0] - Rc[0], p.at[1] - Rc[1], gz - Rc[2]]);
      parts.push(copy);
    }
    counts[kit.group + (group.length > 1 ? '+' + group.slice(1).map((g) => g.group).join('+') : '')] = (counts[kit.group + (group.length > 1 ? '+' + group.slice(1).map((g) => g.group).join('+') : '')] || 0) + 1;
  }
  say(`props: ${Object.entries(counts).map(([g, n]) => n + 'x ' + g).join(', ')} from the stock structure-kit library`);
}
// 3 Dec: one field, or one per side (tiberium.mjs): FIELDS[0] GDI, FIELDS[1] Nod
const FIELDS = fields(DESIGN);
// Tiberium crystals (22 Nov): stock Under's 16 CRYSTAL meshes (glowing model mp_under_emis.w3d, texture l03_tibcrys, no collision) keep their
// layout around the field centre and their height above the ground; the field ground patch itself comes from design-gen (PW_TIBFIELD).
if (DESIGN && DESIGN.tiberium) {
  const emis = readFileSync(ARCH + 'mp_under_emis.w3d'), uG = loadGround(ARCH + 'mp_under.w3d');
  const UF = [22.3, -114.4]; let n = 0;
  // v9: Under's layout spans ~60 m and the crystals are ~0.5 m, too sparse to notice: 3 copies turned 0/120/240 deg, packed into the field radius, 1.5x size
  const R = DESIGN.tiberium_radius || 22, sc = 1.5, cr = listMeshes(emis).filter((m) => /^CRYSTAL/i.test(m.name));
  const span = Math.max(...cr.map((m) => Math.hypot(m.centre[0] - UF[0], m.centre[1] - UF[1])));
  for (const F of FIELDS) for (const turn of [0, 120, 240]) for (const m of cr) {
    const gu = uG.height(m.centre[0], m.centre[1], 'top'); if (gu === null) continue;
    const a = turn * Math.PI / 180, k = (R * 0.9) / span, rx = (m.centre[0] - UF[0]) * k, ry = (m.centre[1] - UF[1]) * k;
    const x = F[0] + rx * Math.cos(a) - ry * Math.sin(a), y = F[1] + rx * Math.sin(a) + ry * Math.cos(a); const go = ground.height(x, y, 'top'); if (go === null) continue;
    const c = Math.cos(a) * sc, s2 = Math.sin(a) * sc, M = [[c, -s2, 0], [s2, c, 0], [0, 0, sc]];
    const v = [m.centre[0], m.centre[1], gu]; const Mv = [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
    const copy = Buffer.from(emis.subarray(m.ds - 8, m.de)); placeMeshMatrix(copy, 8, copy.length, M, [x - Mv[0], y - Mv[1], go - Mv[2]]); parts.push(copy); n++;
  }
  say(`tiberium: ${n} crystal meshes from stock Under placed around ${FIELDS.map((f) => `(${f[0]}, ${f[1]})`).join(' and ')}`);
}
// --merge-interiors: the interior models (<B>_INT_N) are merged into the terrain like the shells (records alone did not draw them in game, 22 Nov)
const MERGED = /_INT_N$/i;
if (DESIGN && process.argv.includes('--merge-interiors')) {
  const pk = buildingPackage(placed.map((p) => ({ type: p.key, record: p.record, origin: p.origin, yawDeg: p.yaw * 90 })), () => {}, 'all').filter((o) => MERGED.test(o.name.split('.')[0]));
  let n = 0;
  for (const o of pk) {
    const model = o.name.split('.')[0].toLowerCase(); let mb = null;
    for (const d of ['always', 'Always2', 'always3']) { try { mb = readFileSync(T + '/game-data/Archive/' + d + '/' + model + '.w3d'); break; } catch {} }
    if (!mb) { say(`interior ${model}: model not found`); continue; }
    const t = o.transform, M = [[t[0], t[1], t[2]], [t[4], t[5], t[6]], [t[8], t[9], t[10]]];
    for (const m of listMeshes(mb)) { const copy = Buffer.from(mb.subarray(m.ds - 8, m.de)); placeMeshMatrix(copy, 8, copy.length, M, [t[3], t[7], t[11]]); parts.push(copy); n++; }
    say(`interior ${model}: merged into the terrain at (${[t[3], t[7], t[11]].map((v) => v.toFixed(1)).join(', ')})`);
  }
  say(`interiors: ${n} meshes merged`);
}
const fixed = fixModelName(Buffer.concat(parts), INNER);
const terrainFinal = fixed.data;
say('model: renamed to ' + MAP_MODEL + ' (the file name), hierarchy ' + fixed.hierName + ', ' + fixed.meshes + ' meshes listed in the model');
const terrainFile = join(outDir, INNER_FILE+'.w3d'); writeFileSync(terrainFile, terrainFinal);
say(`terrain written: ${terrainFinal.length} bytes, ${listMeshes(terrainFinal).length} meshes`);
const ground2 = loadGround(terrainFile, { groups: ['PW'] });             // map ground only (not the buildings) for spawns and pickups

// ---- 3. level data (.ldd) from the existing package
const { entries } = readMix(SRC_MIX);
const get = (n) => entries.find((e) => e.name.toLowerCase() === n.toLowerCase());
const lddIn = join(outDir, 'source.ldd'); writeFileSync(lddIn, UNDER ? readFileSync(UNDER_DIR + 'C&C_TestSpawn.ldd') : get('c&c_peniswar.ldd').data);
const parse = (l) => { const o = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') { q = !q; continue; } if (ch === ',' && !q) { o.push(cur); cur = ''; } else cur += ch; } o.push(cur); return o; };
const nodes = readFileSync(NODES, 'utf8').trim().split('\n').slice(1).map(parse);
const presetLines = readFileSync(T + '/game-data/catalog/presets-index.csv', 'utf8').split(String.fromCharCode(10));
const presetNames = new Map(presetLines.slice(1).filter(Boolean).map(parse).map((r) => [r[2], r[1]]));
const nameOf = (r) => presetNames.get(r[5]) || r[3];
const idOf = (inst) => { const r = nodes.find((x) => nameOf(x).includes(inst)); return r ? +r[4] : null; };
if (extras.length) writeFileSync(lddIn, cloneDefenceControllers(readFileSync(lddIn), extras.map(b => ({ sourceNode: idOf(B.find(p => p.key === b.key).node), node: b.extraNode }))));
const bMoves = [...placed, ...hidden].map((p) => ({ node: p.extraNode ?? idOf(p.node), x: +p.record[0].toFixed(3), y: +p.record[1].toFixed(3), z: +p.record[2].toFixed(3) }));
if (absent.length) { const r = removeBuildings(readFileSync(lddIn), absent.map((b) => idOf(b.node))); writeFileSync(lddIn, r.data); say(`buildings taken out of the level: ${absent.map((b) => b.key).join(', ')} (${r.gone})`); }
if (bMoves.some((m) => !m.node)) throw new Error('a building node was not found in the level');
writeFileSync(join(outDir, 'building-moves.json'), JSON.stringify(bMoves));
const lddB = join(outDir, 'level-buildings.ldd');
say('level buildings: ' + execFileSync('node', [T + '/renegade-tools/ldd-move-buildings.mjs', lddIn, lddB, join(outDir, 'building-moves.json')], { encoding: 'utf8' }).trim().split('\n').pop());

// spawners: two team spawners in the yards, pickups on open base ground
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const yardOk = (x, y) => { const s = ground2.surfaces(x, y); const fz = DESIGN && DESIGN.terrain ? DESIGN.terrain.floor_z ?? 0 : 9; const up = s.filter((z) => z > fz - 4 && z < fz + 3); /* yard level: the design's base height (old plateau maps 9 m) */ return up.length === 1 && placed.every((p) => dist([x, y], p.pad) > 14); };
const SA = (DESIGN && DESIGN.spawn_area) || { x: [-200, -110], y: [-50, 50], centre: [-180, 0] };
const spots = []; for (let x = SA.x[0]; x <= SA.x[1]; x += 8) for (let y = SA.y[0]; y <= SA.y[1]; y += 8) if (yardOk(x, y)) spots.push([x, y]);
const gdiSpot = (DESIGN && DESIGN.spawn_gdi) ? DESIGN.spawn_gdi : spots.sort((a, b) => dist(a, SA.centre) - dist(b, SA.centre))[0];   // design.spawn_gdi [x, y]: explicit GDI spawner (viewpoint test maps, 25 Nov)
if (!gdiSpot) throw new Error('No valid GDI spawn: widen spawn_area or set a checked spawn_gdi viewpoint.');
const sMoves = [];
const spawnerNodes = nodes.filter((r) => r[2] === 'spawner');
const team = (nm) => spawnerNodes.find((r) => nameOf(r).includes(nm));
// design.spawn_nod [x, y]: explicit Nod spawner (test maps); otherwise the mirror of the GDI spot
const nodSpot = DESIGN && DESIGN.spawn_nod ? DESIGN.spawn_nod : [-gdiSpot[0], gdiSpot[1]];
let gz1 = ground2.height(gdiSpot[0], gdiSpot[1], 'top'), gz2 = ground2.height(nodSpot[0], nodSpot[1], 'top');
if (DESIGN && DESIGN.spawn_gdi_z !== undefined) gz1 = DESIGN.spawn_gdi_z - 1; if (DESIGN && DESIGN.spawn_nod_z !== undefined) gz2 = DESIGN.spawn_nod_z - 1;   // 25 Nov: spawn height override (a viewpoint INSIDE a tunnel: z = floor + 1)
// design.spawn_inside { GDI: 'GDI_Barracks', Nod: 'Hand_of_Nod' } (the owner, 22 Nov: spawn inside buildings): the spot nearest the building centre
// with a floor at base level, a roof 2.5-12 m above it, and the same 1.5 m all round (not against a wall)
const insideSpot = (key) => { const b = placed.find((p) => p.key === key); if (!b) return null; const fz = DESIGN && DESIGN.terrain ? DESIGN.terrain.floor_z ?? 0 : 9;
  const floorAt = (x, y) => { const s = ground2.surfaces(x, y).sort((a, c) => a - c); const f = s.find((z) => z > fz - 1.5 && z < fz + 2.5); return f !== undefined && s.some((z) => z > f + 2.5 && z < f + 12) ? f : null; };
  let best = null; for (let dx = -16; dx <= 16; dx += 1) for (let dy = -16; dy <= 16; dy += 1) { const x = b.pad[0] + dx, y = b.pad[1] + dy, f = floorAt(x, y); if (f === null) continue;
    if (![[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([a, c]) => { const g = floorAt(x + a, y + c); return g !== null && Math.abs(g - f) < 0.3; })) continue;
    const d = Math.hypot(dx, dy); if (!best || d < best.d) best = { x, y, z: f, d }; } return best; };
// interiors are separate static models (not in the ground map), so take the INTERIOR MODEL's origin from the building preset
// (game-data/presets/Under/<key>/manifest.json, *_INT_N static, its z = the interior floor) and place it exactly as the build places
// purchase terminals: Under's record offset turned by the building's quarter turns, anchored on our shell origin.
const interiorSpot = (key) => { const p = placed.find((q) => q.key === key), mf = T + '/game-data/presets/Under/' + key + '/manifest.json'; if (!p || !existsSync(mf)) return null;
  const man = JSON.parse(readFileSync(mf, 'utf8')), st = (man.statics || []).find((s) => /_INT_N\./.test(s.name)); if (!st) return null;
  const uy = (PL[p.key]?.samples || []).find((x) => x.map === 'C&C_Under')?.yaw || 0, k = ((((p.yaw * 90 - uy) / 90) % 4) + 4) % 4, c = [1, 0, -1, 0][k], s2 = [0, 1, 0, -1][k];
  const us = (PL[p.key]?.samples || []).find((x) => x.map === 'C&C_Under'), uk = ((uy / 90) % 4 + 4) % 4, uo = us ? YAW[uk](us.record_offset[0], us.record_offset[1]) : [0, 0];
  const r = us ? [st.pos_rel[0] + uo[0], st.pos_rel[1] + uo[1], st.pos_rel[2] + us.record_offset[2]] : st.pos_rel, A = us ? p.origin : p.record;
  return { x: +(A[0] + c * r[0] - s2 * r[1]).toFixed(2), y: +(A[1] + s2 * r[0] + c * r[1]).toFixed(2), z: A[2] + r[2], d: 0 }; };
let gIn = null, nIn = null;
if (DESIGN && DESIGN.spawn_inside) { gIn = interiorSpot(DESIGN.spawn_inside.GDI) || insideSpot(DESIGN.spawn_inside.GDI); nIn = interiorSpot(DESIGN.spawn_inside.Nod) || insideSpot(DESIGN.spawn_inside.Nod); say(`spawn inside: GDI ${gIn ? DESIGN.spawn_inside.GDI + ' at (' + [gIn.x, gIn.y, gIn.z.toFixed(1)] + ')' : 'no inside spot found, yard used'}, Nod ${nIn ? DESIGN.spawn_inside.Nod + ' at (' + [nIn.x, nIn.y, nIn.z.toFixed(1)] + ')' : 'no inside spot found, yard used'}`); }
sMoves.push(gIn ? { node: +team('GDI Spawner')[4], x: gIn.x, y: gIn.y, z: +(gIn.z + 1).toFixed(3) } : { node: +team('GDI Spawner')[4], x: gdiSpot[0], y: gdiSpot[1], z: +(gz1 + 1).toFixed(3) });
sMoves.push(nIn ? { node: +team('Nod Spawner')[4], x: nIn.x, y: nIn.y, z: +(nIn.z + 1).toFixed(3) } : { node: +team('Nod Spawner')[4], x: nodSpot[0], y: nodSpot[1], z: +(gz2 + 1).toFixed(3) });
for (const m of sMoves) if (![m.x, m.y, m.z].every(Number.isFinite)) throw new Error('spawner position is not a number (design spawn_gdi / spawn_nod must be [x, y]): the game freezes loading such a map');
const pickups = spawnerNodes.filter((r) => /^MP_/.test(nameOf(r)));
const pool = spots.filter((s) => dist(s, gdiSpot) > 12);
// design.pickups [[x,y]...] (find-pickup-spots.mjs, 25 Nov): spread pickups over the play area, mirrored when the terrain is mirrored (the old pool of
// yard spots put two pickups on each of about 6 spots at the back edge: they stacked)
const PS = (DESIGN && DESIGN.pickups && DESIGN.pickups.length) ? DESIGN.pickups.flatMap((p, i) => DESIGN.pickups_east ? [[p[0], p[1]], DESIGN.pickups_east[i]] : (DESIGN.terrain && DESIGN.terrain.mirror) ? [[p[0], p[1]], [-p[0], p[1]]] : [[p[0], p[1]]]) : null;
const pickupPlaces = PS ? pickupAssignments(PS, pickups.map((r) => nameOf(r)), DESIGN?.pickups_off || []) : null;
if ((pickups.length && !PS || UNDER) && !pool.length) throw new Error('No valid pickup positions: keep a full spawn_area and use explicit team coordinates for QA viewpoints.');
if (UNDER && !spots.length) throw new Error('No yard spawner positions: widen spawn_area.');
pickups.forEach((r, i) => {
  if (PS) { const assignment = pickupPlaces.find((a) => a.name === nameOf(r)); if (!assignment) return; const p = assignment.position; sMoves.push({ node: +r[4], x: p[0], y: p[1], z: +(ground2.height(p[0], p[1], 'top') + 0.6).toFixed(3) }); return; }
  const s = pool[(i * 3) % pool.length]; const side = i % 2 === 0 ? 1 : -1;     // alternate sides so both teams have some
  const x = side === 1 ? s[0] : -s[0];
  sMoves.push({ node: +r[4], x, y: s[1], z: +(ground2.height(x, s[1], 'top') + 0.6).toFixed(3) });
});
if (UNDER) {
  // the stock Under level data has about 100 spawners: spread GDI spawners over the GDI yard, Nod spawners over the mirrored Nod yard,
  // and the others (crates, start points) over both yards, all at ground height
  sMoves.length = 0; let gi = 0, ni = 0, oi = 0;
  for (const r of spawnerNodes) {
    const nm = nameOf(r); let x, y;
    if (/GDI/.test(nm)) { const s = spots[gi++ % spots.length]; x = s[0]; y = s[1]; }
    else if (/Nod/.test(nm)) { const s = spots[ni++ % spots.length]; x = -s[0]; y = s[1]; }
    else { const s = pool[oi++ % pool.length]; x = oi % 2 ? s[0] : -s[0]; y = s[1]; }
    sMoves.push({ node: +r[4], x, y, z: +(ground2.height(x, y, 'top') + 1).toFixed(3) });
  }
  say(`under base: ${sMoves.length} spawners spread over ${spots.length} yard spots per side`);
}
writeFileSync(join(outDir, 'spawner-moves.json'), JSON.stringify(sMoves));
const lddS = join(outDir, 'level.ldd');
say('level spawners: ' + execFileSync('node', [T + '/renegade-tools/ldd-spawners.mjs', '--move', lddB, lddS, join(outDir, 'spawner-moves.json')], { encoding: 'utf8' }).trim().split('\n').pop());
// design.pickups_off (3 Dec): too many weapon spawns - switch the named ones off
if (DESIGN?.pickups_off?.length) { const off = pickups.filter((r) => DESIGN.pickups_off.some((n) => nameOf(r).includes(n))); const o = switchOff(readFileSync(lddS), off.map((r) => +r[4])); writeFileSync(lddS, o.data); say(`pickups switched off: ${o.off} (${off.map((r) => nameOf(r).replace(/^MP_(Weapon_)?|_Spawner$/g, '')).join(', ')})`); }
// design.spawners (22 Nov): new weapon / health / armour / random crate / gun emplacement spawners, by spawner definition NAME
// (catalog/spawner-defs.csv). points: extra spots; the game picks one of them at random each time. Mirrored maps get a mirrored copy.
if (DESIGN && DESIGN.spawners && DESIGN.spawners.length) {
  const defs = new Map(readFileSync(T + '/game-data/catalog/spawner-defs.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')).map((r) => [r[0], +r[1]]));
  for (const o of ownUsed(DESIGN)) defs.set(o.name, o.id);   // small-base.mjs: this map's own spawners
  const mir = DESIGN.terrain && DESIGN.terrain.mirror, list = [];
  for (const s of DESIGN.spawners) for (const sg of mir && s.mirror !== false ? [1, -1] : [1]) list.push({ ...s, at: [s.at[0] * sg, s.at[1]], points: (s.points || []).map((p) => [p[0] * sg, p[1]]) });
  const zAt = (p, lift = 0) => (ground2.height(p[0], p[1], 'top') ?? 0) + 0.3 + lift;   // 2 Dec: s.lift (emplacements sat sunk in the ground, the owner photo)
  const items = list.map((s, i) => { const id = defs.get(s.preset); if (!id) throw new Error('unknown spawner preset ' + s.preset + ' (see game-data/catalog/spawner-defs.csv)'); return { preset: id, deg: s.deg, node: 1800001 + i, pos: [s.at[0], s.at[1], s.z ?? zAt(s.at, s.lift)], points: [s.at, ...s.points].map((p) => [p[0], p[1], s.z ?? zAt(p, s.lift)]) }; });
  const r = addSpawners(readFileSync(lddS), items); writeFileSync(lddS, r.data);
  const cnt = {}; for (const s of list) cnt[s.preset] = (cnt[s.preset] || 0) + 1;
  say(`spawners added: ${Object.entries(cnt).map(([k, v]) => v + 'x ' + k).join(', ')} (${items.reduce((a, it) => a + it.points.length, 0)} spawn points)`);
}
// design.vaults (8 Dec): the key card bunkers' weapons, beacons, crates and the three cards (vaults.mjs)
if (DESIGN?.vaults) { const r = addVaultSpawners(readFileSync(lddS), DESIGN.vaults, (x, y) => ground2.height(x, y, 'top') ?? 0); writeFileSync(lddS, r.data); say(`key card bunkers: ${r.added} spawners (${DESIGN.vaults.respawn} s respawn)`); }
say(`team spawners at GDI (${sMoves[0].x}, ${sMoves[0].y}, ${sMoves[0].z})${gIn ? ' inside' : ''} and Nod (${sMoves[1].x}, ${sMoves[1].y}, ${sMoves[1].z})${nIn ? ' inside' : ''}; ${pickups.length} pickups moved onto base ground`);

// ---- 3a. functional zones cloned from stock Under (vehicle construction, beacon, Tiberium field), placed relative to our buildings and cave
if (DESIGN) {
  const z = addZones(readFileSync(lddS), placed.map((p) => ({ type: p.key, record: p.record, yawDeg: p.yaw * 90 })), FIELDS.length ? zoneCentre(FIELDS[0], DESIGN.harvest_band) : DESIGN.cave ? [DESIGN.cave.c[0], DESIGN.cave.c[1], DESIGN.cave.top_z + 5] : null, say, FIELDS[1] ? zoneCentre(FIELDS[1], DESIGN.harvest_band) : null, DESIGN.harvest_band);
  writeFileSync(lddS, z.data);
  // base turrets (3 Dec): self-firing, team by side (turrets.mjs)
  if (DESIGN.turrets?.length) { const t = addTurrets(readFileSync(lddS), turretList(DESIGN).map((x) => ({ team: x.team, pos: [x.at[0], x.at[1], ground2.height(x.at[0], x.at[1], 'top') ?? 0] }))); writeFileSync(lddS, t.data); say(`towers: ${t.objects} placed with ${t.scripts} firing scripts`); }
  say(`level zones: ${z.added} script zones cloned from stock Under (+${z.bytes} bytes)`);
  // purchase-terminal zones and arrow markers from the building presets (preset-extract.mjs), with their physics entries and scripts
  const underLdd = readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.ldd');
  const items = [];
  // 2 Dec (the owner photo: a Nod purchase terminal standing on the open airstrip apron): the Nod_Airstrip preset box is 116 m long, so on Under it also
  // swallowed the Nod Power Plant's terminal zone (node 1500281: 1.3 m from the power plant, 86.7 m from the airstrip). An object listed under several
  // buildings now goes only to the building it is closest to.
  const owner = new Map();
  for (const k of readdirSync(T + '/game-data/presets/Under')) { const f = T + '/game-data/presets/Under/' + k + '/manifest.json'; if (!existsSync(f)) continue;
    for (const d of JSON.parse(readFileSync(f, 'utf8')).dynamic || []) { const dd = Math.hypot(d.pos_rel[0], d.pos_rel[1]), o = owner.get(d.node); if (!o || dd < o.d) owner.set(d.node, { key: k, d: dd }); } }
  let misfiled = 0;
  for (const p of placed) {
    const mf = T + '/game-data/presets/Under/' + p.key + '/manifest.json';
    if (!existsSync(mf)) { say(`preset: none for ${p.key} (run preset-extract.mjs)`); continue; }
    const man = JSON.parse(readFileSync(mf, 'utf8'));
    const uy = (PL[p.key]?.samples || []).find((x) => x.map === 'C&C_Under')?.yaw || 0;
    const k = ((((p.yaw * 90 - uy) / 90) % 4) + 4) % 4, c = [1, 0, -1, 0][k], s2 = [0, 1, 0, -1][k];
    const Rz = [c, -s2, 0, s2, c, 0, 0, 0, 1];
    // purchase zones, turrets (0x40110), and only the arrows named for this building (the nearest-building rule mis-files some)
    const ARROWS = { Nod_Power_Plant: /PowerPlant/i, Nod_Refinery: /Refinery/i, Hand_of_Nod: /Hand_Of_NOD/i, Nod_Obelisk: /Obelisk/i, Nod_Airstrip: /Con_Yard|Airstrip/i, GDI_Power_Plant: /PowerPlant/i, GDI_Refinery: /Refinery/i, GDI_Barracks: /Barracks/i, GDI_War_Factory: /WarFactory|War_Factory|WF/i, GDI_Advanced_Guard_Tower: /Guard|AGT/i };
    // the Obelisk set brings two turrets of its own; a design that places the base towers itself must not get four on one side
    const wanted = (x) => x.phys_file && ((x.cls === '0x40110' && !DESIGN?.turrets?.length) || (x.cls === '0x4010a' && (!/Arrows/i.test(x.preset_name || '') || (ARROWS[p.key] || /./).test(x.preset_name))));
    for (const d of man.dynamic.filter(wanted)) {
      if (owner.get(d.node)?.key !== p.key) { misfiled++; continue; }   // belongs to another building (see above)
      const R = d.rotation;
      // anchor on the shell origin (as building-package does): position relative to Under's origin = rel to Under's record + Under's own record offset
      const us = (PL[p.key]?.samples || []).find((x) => x.map === 'C&C_Under'); const uk = ((uy / 90) % 4 + 4) % 4;
      const uo = us ? YAW[uk](us.record_offset[0], us.record_offset[1]) : [0, 0];
      const r = us ? [d.pos_rel[0] + uo[0], d.pos_rel[1] + uo[1], d.pos_rel[2] + us.record_offset[2]] : d.pos_rel, A = us ? p.origin : p.record;
      const pos = [A[0] + c * r[0] - s2 * r[1], A[1] + s2 * r[0] + c * r[1], A[2] + r[2]];
      const rot = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => Rz[i * 3] * R[j] + Rz[i * 3 + 1] * R[3 + j] + Rz[i * 3 + 2] * R[6 + j]));
      items.push({ node: d.node, pos, rot });
      { const dx = Math.max(Math.abs(pos[0] - p.pad[0]) - p.footprint[0] / 2, 0), dy = Math.max(Math.abs(pos[1] - p.pad[1]) - p.footprint[1] / 2, 0), other = placed.filter((b) => b !== p && Math.abs(pos[0] - b.pad[0]) <= b.footprint[0] / 2 + 1 && Math.abs(pos[1] - b.pad[1]) <= b.footprint[1] / 2 + 1); if (Math.hypot(dx, dy) > 1 || other.length) say(`  preset object ${d.preset_name || d.node} (${p.key}) at (${pos[0].toFixed(1)}, ${pos[1].toFixed(1)}, ${pos[2].toFixed(1)}) ${Math.hypot(dx, dy).toFixed(1)} m out of its footprint${other.length ? ", INSIDE " + other.map((b) => b.key).join("/") : ""}`); }
    }
  }
  const pd = process.argv.includes('--no-preset-objects') ? { data: readFileSync(lddS), objects: 0, scripts: 0 } : pasteDynamic(readFileSync(lddS), underLdd, items, say, { ownScripts: extras.length > 0 });
  writeFileSync(lddS, pd.data);
  say(`preset objects: ${pd.objects} purchase zones / arrow markers pasted with ${pd.scripts} scripts (${misfiled} skipped: filed under a building they do not belong to)`);
  // building scripts from stock Under (Obelisk firing, AGT, building explode) - 22 Nov
  const bs = attachBuildingScripts(readFileSync(lddS), underLdd, say); writeFileSync(lddS, bs.data); say(`building scripts: ${bs.scripts} attached`);
  // ladders (22 Nov): climb objects for every ladder the design's structures carry
  if (GEN && GEN.ladders && GEN.ladders.length) { const la = addLadders(readFileSync(lddS), GEN.ladders); writeFileSync(lddS, la.data); say(`ladders: ${la.added} climb objects (bottom + top) written`); }
  if (GEN) for (const t of GEN.tunnels || []) say(`tunnel ${t.name} (${t.kind}): ${t.length} m, ${t.covered} m covered, width ${t.width}, ramps ${t.ramp_length} m at ${t.ramp_slope_deg} deg, ${t.cover_boxes} cover boxes, ${t.blockers} blockers`);
  if (GEN) for (const x of GEN.structures || []) say(`structure ${x.name}: ${x.size.join('x')} m, roof at ${x.roof_z}, ramps ${JSON.stringify(x.ramps)}, ladders ${x.ladders.length}`);
  // building transforms (Airstrip / War Factory drop and exit point + direction) from stock Under - 22 Nov
  const bt = setBuildingTransforms(readFileSync(lddS), underLdd, placed.filter((p) => p.underOrigin).map(p => ({ ...p, node: p.extraNode ?? idOf(p.node) })), say); writeFileSync(lddS, bt.data); say(`building transforms: ${bt.set} set`);
  // Script spawners (22 Nov, v2 of the NPC test: placed Under soldiers did not appear in game). A script on an existing object (a building
  // record) creates units while the game runs. design.npc_spawners: [{ on: 'Nod_Obelisk', script: 'JFW_Spawn_Timer', params }]
  // JFW_Spawn_Timer params (scripts.dll): Time:float,TimerNum:int,SpawnCustom:int,TriggerCustom:int,TriggerID:int,SpawnPreset:string,SpawnLocation:vector3
  // 29 Dec (the owner played it: "this snow kills it"): a map with clear weather carries no weather script at all. It asked for a snow chance of 100 with a thickness of 0, and what a script of others makes of that nobody knows
  if (DESIGN.npc_spawners && (DESIGN.weather ?? 'clear') === 'clear') DESIGN.npc_spawners = DESIGN.npc_spawners.filter((s) => !/^(dp88_randomWeather|JFW_Fog_Create)$/.test(s.script));
  if (DESIGN.npc_spawners && DESIGN.npc_spawners.length) {
    const PRE_ID = {}; for (const l of presetLines.slice(1)) { const r = parse(l); if (r[1] && r[2]) PRE_ID[r[1]] = +r[2]; }
    const persistOf = (key) => { const b = readFileSync(lddS); const kk = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
      let L = { ds: 0, de: b.length }; for (const id of [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]) L = kk(L.ds, L.de).find((x) => x.t === id);
      for (const r of kk(L.ds, L.de).filter((x) => x.t >= 0x40133 && x.t <= 0x40141)) { let pre = null; (function w(c) { if (c.t === 0x364ca02f) { let q = c.ds; while (q + 2 <= c.de) { if (b[q] === 2) pre = b.readUInt32LE(q + 2); q += 2 + b[q + 1]; } } if (c.c) for (const x of kk(c.ds, c.de)) w(x); })(r); if (pre === PRE_ID['mp_' + key]) { const p0 = kk(r.ds, r.de).find((k) => k.t === 0x100100); return b.readUInt32LE(p0.ds); } } return null; };
    // host: a building (on: key) or a script zone by preset id (on_zone: 82060007 Beacon, 82060005 Vehicle_Construction, 82060004 Tiberium_Field)
    const zonePersist = (pid) => { const b = readFileSync(lddS); const kk = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
      let L = { ds: 0, de: b.length }; for (const id of [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]) L = kk(L.ds, L.de).find((x) => x.t === id);
      for (const r of kk(L.ds, L.de).filter((x) => x.t === 0x40122)) { let pre = null; (function w(c) { if (c.t === 0x364ca02f) { let q = c.ds; while (q + 2 <= c.de) { if (b[q] === 2) pre = b.readUInt32LE(q + 2); q += 2 + b[q + 1]; } } if (c.c) for (const x of kk(c.ds, c.de)) w(x); })(r); if (pre === pid) return b.readUInt32LE(kk(r.ds, r.de).find((k) => k.t === 0x100100).ds); } return null; };
    const list = DESIGN.npc_spawners.map((s) => { const persist = s.on_zone ? zonePersist(s.on_zone) : persistOf(s.on); if (persist === null) throw new Error('spawner host not found: ' + (s.on || s.on_zone)); return { persist, name: s.script, params: s.params }; });
    const at = attachScripts(readFileSync(lddS), list, { linkBase: 330000000, serialBase: 7200001 }); writeFileSync(lddS, at.data);
    say(`npc spawners: ${at.done.filter((x) => x.ok).length} scripts on ${[...new Set(DESIGN.npc_spawners.map((s) => s.on || 'zone ' + s.on_zone))].join(', ')}${at.done.some((x) => !x.ok) ? ' FAILED: ' + at.done.filter((x) => !x.ok).map((x) => x.name + ' ' + x.why).join('; ') : ''}: ${list.map((l) => l.name + '(' + l.params + ')').join('; ')}`);
  }
  // NPCs (22 Nov): AI soldiers cloned from stock Under's placed soldiers (class 0x4010e + physics entry), each optionally with a script.
  // design.npcs: [{ preset: 'GDI_MiniGunner_0', at: [x, y], script?: { name, params } }]; "{target:Nod_Obelisk}" in params = that
  // building's object id in OUR level (the building record's node id).
  if (DESIGN.npcs && DESIGN.npcs.length) {
    const PRE_ID = {}; for (const l of presetLines.slice(1)) { const r = parse(l); if (r[1] && r[2]) PRE_ID[r[1]] = +r[2]; }
    const nodeOfBuilding = (key) => { const b = readFileSync(lddS); const kk = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
      let L = { ds: 0, de: b.length }; for (const id of [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]) L = kk(L.ds, L.de).find((x) => x.t === id);
      for (const r of kk(L.ds, L.de).filter((x) => x.t >= 0x40133 && x.t <= 0x40141)) { let pre = null, node = null; (function w(c) { if (c.t === 0x364ca02f) { let q = c.ds; while (q + 2 <= c.de) { if (b[q] === 2) pre = b.readUInt32LE(q + 2); if (b[q] === 3) node = b.readUInt32LE(q + 2); q += 2 + b[q + 1]; } } if (c.c) for (const x of kk(c.ds, c.de)) w(x); })(r); if (pre === PRE_ID['mp_' + key]) return node; } return null; };
    const counts = {}; const items = DESIGN.npcs.map((n, k) => { const pid = PRE_ID[n.preset]; counts[pid] = (counts[pid] || 0) + 1; const z = (ground2.height(n.at[0], n.at[1], 'top') ?? 9) + 0.1; return { preset: pid, index: (counts[pid] - 1) % 40, pos: [n.at[0], n.at[1], z], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], tag: k }; });
    if (items.some((i) => !i.preset)) throw new Error('npc preset not found: ' + DESIGN.npcs.filter((n) => !PRE_ID[n.preset]).map((n) => n.preset).join(', '));
    const pn = pasteDynamic(readFileSync(lddS), underLdd, items, () => {}, { ptrBase: 276000000, nodeBase: 1760001 }); writeFileSync(lddS, pn.data);
    const scripts = []; for (const m of pn.made) { const n = DESIGN.npcs[m.tag]; if (!n.script) continue; const params = n.script.params.replace(/\{target:([A-Za-z_]+)\}/g, (_, key) => { const id = nodeOfBuilding(key); if (id === null) throw new Error('npc script target not found: ' + key); return String(id); }); scripts.push({ persist: m.persist, name: n.script.name, params }); }
    const at = attachScripts(readFileSync(lddS), scripts); writeFileSync(lddS, at.data);
    say(`npcs: ${pn.objects} soldiers placed (${Object.entries(counts).map(([p, c]) => c + 'x ' + p).join(', ')}), ${at.done.filter((x) => x.ok).length} scripts attached${at.done.some((x) => !x.ok) ? ', FAILED: ' + at.done.filter((x) => !x.ok).map((x) => x.why).join('; ') : ''}${scripts[0] ? ' e.g. ' + scripts[0].name + '(' + scripts[0].params + ')' : ''}`);
  }
}

// ---- 3b. static level file: the editor export never placed the terrain (no terrain record), so the map had no ground at all.
// Add a terrain record that points at the terrain definition in the map database (ID 1000000001), as C&C_TestHills does.
const TERRAIN_DEF_ID = 1000000001;
function addTerrainRecord(lsd) {
  // the stock Under terrain record (verified in lsd-terrain.mjs): 0x101 container, 52-byte body, definition ID at record offset 48
  const stock = readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.lsd');
  const rec = Buffer.from(stock.subarray(276525, 276525 + 60));
  if (rec.readUInt32LE(0) !== 0x101 || rec.readUInt32LE(4) !== ((52 | 0x80000000) >>> 0) || rec.readUInt32LE(48) !== 5387) throw new Error('stock terrain record not where expected');
  rec.writeUInt32LE(TERRAIN_DEF_ID, 48);
  const chain = [0x20000, 0x4433220, 0x4500, 0x104];
  const heads = []; let s = 0, e = lsd.length;
  for (const id of chain) {
    let p = s, hit = null;
    while (p + 8 <= e) { const t = lsd.readUInt32LE(p), sz = lsd.readUInt32LE(p + 4) & 0x7fffffff; if (t === id) { hit = { p, de: p + 8 + sz }; break; } p += 8 + sz; }
    if (!hit) throw new Error('chunk 0x' + id.toString(16) + ' not found in the level static file');
    heads.push(hit); s = hit.p + 8; e = hit.de;
  }
  const insertAt = heads[heads.length - 1].de;                   // end of the static object list body
  const outBuf = Buffer.concat([lsd.subarray(0, insertAt), rec, lsd.subarray(insertAt)]);
  for (const h of heads) { const raw = outBuf.readUInt32LE(h.p + 4); outBuf.writeUInt32LE((raw + rec.length) >>> 0, h.p + 4); }
  return outBuf;
}
let lsdFixed;
if (UNDER) {
  // stock Under static file: its terrain record already exists (definition 5387 at file offset 276573); re-point it at the Peniswar definition
  lsdFixed = Buffer.from(readFileSync(UNDER_DIR + 'C&C_TestSpawn.lsd'));
  if (lsdFixed.readUInt32LE(276525) !== 0x101 || lsdFixed.readUInt32LE(276573) !== 5387) throw new Error('Under terrain record not where expected');
  lsdFixed.writeUInt32LE(TERRAIN_DEF_ID, 276573);
  say(`level static file: Under terrain record re-pointed from 5387 to ${TERRAIN_DEF_ID}`);
} else {
  // NOTE: the earlier "terrain record" (addTerrainRecord) was a mistake. The 0x20000 > 0x4433220 > 0x4500 block is the static culling TREE
  // (version chunk, then AABB nodes), not an object list, so the added record was a fake tree node. Left unused. The real fault is that
  // this level has no static objects at all (block 0x20001 is empty); see PENISWAR_STATUS.md, update 4.
  // Generate the missing static objects: one StaticPhys per terrain mesh ("C&C_PENISWAR.<mesh>") plus a culling tree that holds them all.
  const mm = listMeshes(terrainFinal); let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const m of mm) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], m.min[a]); mx[a] = Math.max(mx[a], m.max[a]); }
  const mmByName = new Map(listMeshes(terrainFinal).map((m) => [m.name, m]));
  const objNames = fixed.names.map((n) => { const m = mmByName.get(n); return { name: `${MAP_MODEL}.${n}`, box: m ? { min: m.min, max: m.max } : undefined }; });
  if (DESIGN) { const pkgArg = process.argv.find((x) => x.startsWith('--pkg=')); const pk = placed.flatMap(p => buildingPackage([{ type: p.key, record: p.record, origin: p.origin, yawDeg: p.yaw * 90 }], say, pkgArg ? pkgArg.slice(6) : 'all').map(o => ({ ...o, instance: p.extraNode ?? p.key }))); for (const o of pk) if (!(process.argv.includes('--merge-interiors') && MERGED.test(o.name.split('.')[0]))) objNames.push({ name: o.name, transform: o.transform, raw: o.raw, tRel: o.tRel, box: modelBox(o.name, o.transform), ownType: o.type, ownInstance: o.instance }); say(`building package: ${pk.length} static objects (interiors, damage states, terminals, lights, doors) added`); }
  // 2 Dec (the owner photo: a part stuck through a GDI building wall): CLASH check, every package object must stand at its own building, not inside another one
  if (DESIGN) { const inBox = (p, b, m) => Math.abs(p[0] - b.pad[0]) <= b.footprint[0] / 2 + m && Math.abs(p[1] - b.pad[1]) <= b.footprint[1] / 2 + m; const clash = [];
    for (const o of objNames.filter((q) => q.transform && /./.test(q.name) === false || q.transform)) { const p = [o.transform[3], o.transform[7]]; const own = placed.filter((b) => inBox(p, b, 2)); if (o.ownType && own.length && !own.some((b) => b.key === o.ownType)) clash.push(`${o.name} (${o.ownType}) at (${p[0].toFixed(1)}, ${p[1].toFixed(1)}) inside ${own.map((b) => b.key).join("/")}`); }
    for (const o of objNames.filter((q) => q.ownType && q.transform)) { const b = placed.find((x) => (x.extraNode ?? x.key) === (o.ownInstance ?? o.ownType)), p = [o.transform[3], o.transform[7]]; if (b && !inBox(p, b, 1)) { const dx = Math.max(Math.abs(p[0] - b.pad[0]) - b.footprint[0] / 2, 0), dy = Math.max(Math.abs(p[1] - b.pad[1]) - b.footprint[1] / 2, 0); say(`  outside own footprint: ${o.name} (${o.ownType}) at (${p[0].toFixed(1)}, ${p[1].toFixed(1)}) ${Math.hypot(dx, dy).toFixed(1)} m out`); } }
    for (const q of [...(DESIGN.props || []), ...(DESIGN.models || [])]) { const inB = placed.filter((b) => inBox(q.at, b, 3)); if (inB.length) clash.push(`${q.group || q.model} at (${q.at[0]}, ${q.at[1]}) inside ${inB.map((b) => b.key).join("/")}`); }
    say(clash.length ? `CLASH: ${clash.length} objects inside a building they do not belong to:\n  ` + clash.join('\n  ') : 'CLASH OK: every object stands clear of other buildings'); }
  // 27 Nov (the owner: destroyed objects still sit in the ground): most VDX_* wreck models have their ORIGIN near the middle of the body (lowest point 0.9-1.5 m BELOW the origin), so putting the origin on the ground buried them by that much. originLift = -(lowest mesh point) read from the model's W3D headers; 0 when the lowest point is within 0.3 m of the origin.
  const originLift = (name) => { try { const f = (KIT_ROOT + '/tools/game-data/Archive/always/') + name.toLowerCase() + '.w3d'; if (!existsSync(f)) return 0; const bb = readFileSync(f); let lo = 1e9, loB = 1e9; /* 2 Dec (the owner: buggy floating): loose debris meshes (OBJECT01 -1.46) hang below the body; use the body/wheel meshes when the model has them */ const walk = (st, en) => { let p = st; while (p + 8 <= en) { const t = bb.readUInt32LE(p), raw = bb.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (t === 0x1f && sz >= 100) { const nm = bb.toString("latin1", p + 16, p + 32).replace(/ .*/, ""); const v = bb.readFloatLE(p + 8 + 84); lo = Math.min(lo, v); if (/^V_(CHASSIS|WHEELS|TRUCKBUST)/i.test(nm)) loB = Math.min(loB, v); } if (raw >>> 31) walk(p + 8, p + 8 + sz); p += 8 + sz; } }; walk(0, bb.length); if (loB < 1e9) lo = loB; return lo < -0.3 && lo > -3 ? -lo : 0; } catch { return 0; } };
  if (DESIGN && DESIGN.models && DESIGN.models.length) { for (const m of DESIGN.models) { const r = ((m.deg ?? (m.yaw || 0) * 90) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), z = (m.z ?? (/pine/i.test(m.model) ? (() => { const g = (x, y) => ground2.height(x, y) ?? ground.height(x, y, 'top') ?? ground.height(x, y); /* 7 Dec (the owner: still floating): seat the whole trunk foot (radius 1.3 m), not just its centre, or the downhill side hangs */ const hs = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [1.3 * Math.cos(i * Math.PI / 4), 1.3 * Math.sin(i * Math.PI / 4)])].map(([a, b]) => g(m.at[0] + a, m.at[1] + b)).filter((v) => Number.isFinite(v)); return hs.length ? Math.min(...hs) - 0.05 : 0; })() : (() => { const rr = m.r ?? 1.2, hs = [[0, 0], [rr, 0], [-rr, 0], [0, rr], [0, -rr]].map(([a, b]) => ground.height(m.at[0] + a, m.at[1] + b, 'top')).filter((v) => v !== null); return hs.length ? Math.min(...hs) : 0; })())) - (m.sink ?? (/^VDX_|pine/i.test(m.model) ? 0 : 0.15)); /* 25 Nov: generic models rest on the lowest footprint point and sink 0.15 m (wrecks are fitted separately) */ let tf = [c, -s, 0, m.at[0], s, c, 0, m.at[1], 0, 0, 1, z];
      // 25 Nov (the owner: wrecks sunk / tilted into the ground): vehicle wrecks (VDX_*) are laid ON the ground plane: fit a plane to the ground under the footprint (2 m ahead/behind, 1.3 m either side),
      // tilt the wreck to it, and lift it so the lowest footprint corner clears the ground by 0.12 m (a burning wreck half under a slope looks buried)
      if (/^VDX_/i.test(m.model) && m.z === undefined) { const gh = (x, y) => ground.height(x, y, 'top') ?? z, F = [c, s], Rr = [-s, c], pts = [[2.2, 0], [-2.2, 0], [0, 1.3], [0, -1.3], [2.2, 1.3], [2.2, -1.3], [-2.2, 1.3], [-2.2, -1.3]].map(([f, r]) => [f, r, gh(m.at[0] + F[0] * f + Rr[0] * r, m.at[1] + F[1] * f + Rr[1] * r)]);
        const gf = (pts[0][2] - pts[1][2]) / 4.4, gr = (pts[2][2] - pts[3][2]) / 2.6, n = [-(gf * F[0] + gr * Rr[0]), -(gf * F[1] + gr * Rr[1]), 1], nl = Math.hypot(...n), nn = n.map((v) => v / nl), f0 = [c, s, 0], d0 = f0[0] * nn[0] + f0[1] * nn[1], xf = [f0[0] - nn[0] * d0, f0[1] - nn[1] * d0, -nn[2] * d0], xl = Math.hypot(...xf), X = xf.map((v) => v / xl), Y = [nn[1] * X[2] - nn[2] * X[1], nn[2] * X[0] - nn[0] * X[2], nn[0] * X[1] - nn[1] * X[0]];
        const zc = pts.reduce((q, p) => q + p[2], 0) / pts.length; let lift = 0; for (const [f, r, gz] of pts) { const hz = zc + gf * f + gr * r; lift = Math.max(lift, gz - hz); }
        tf = [X[0], Y[0], nn[0], m.at[0], X[1], Y[1], nn[1], m.at[1], X[2], Y[2], nn[2], zc + lift + 0.12 + originLift(m.model) - (m.sink || 0)]; }
      const factor = modelTint(m.light_mult ?? DESIGN.model_light_mult?.[m.model.toLowerCase()] ?? (DESIGN.hour_light !== undefined && !SHINES.test(m.model) ? DESIGN.hour_light : 1));
      const name = placedModelName(m.model, factor);
      objNames.push({ name, transform: tf, ...(name === m.model.toUpperCase() ? {} : { box: modelBox(m.model, tf) }) });
    }
    const cnt = {}; for (const m of DESIGN.models) cnt[m.model] = (cnt[m.model] || 0) + 1;
    say('models (static objects): ' + Object.entries(cnt).map(([k, v]) => v + 'x ' + k).join(', '));
  }
  for (const object of missionObjects(mission.placements, ground)) {
    objNames.push(object);
    for (let a = 0; a < 3; a++) {
      mn[a] = Math.min(mn[a], object.box.min[a]);
      mx[a] = Math.max(mx[a], object.box.max[a]);
    }
  }
  { const ml = missionLadders(mission.placements, ground); if (ml.length) { const la = addLadders(readFileSync(lddS), ml, 311000000); writeFileSync(lddS, la.data); say(`mission ladders: ${la.added} climb objects written`); } }
  for (const placement of mission.placements) say('mission model: ' + placement.key + ', ' + placement.meshes.length + ' meshes at ' + placement.at.join(','));
  if (silos.length || DESIGN?.vaults || tankGates.length) { const used = new Set(objNames.filter((o) => o.raw).map((o) => { const i = o.raw.indexOf(Buffer.from([0x95, 0x2f, 0xdc, 0x00])); return i < 0 ? 0 : o.raw.readUInt32LE(i + 10); }));
    objNames.push(...lightObjects(silos, used), ...tankGates.map((q) => doorObject(q, used)));
    if (DESIGN?.vaults) { const doors = doorStatics(DESIGN.vaults, used); for (const d of doors) objNames.push({ ...d, keep: true }); say('key card doors: ' + DESIGN.vaults.list.map((q) => q.colour).join(', ')); } }
  const cloneArg = process.argv.find((x) => x.startsWith('--clone='));   // --clone=<regex>: these models keep their exact stock record (animated parts, doors)
  if (process.argv.includes('--v17-statics')) for (const o of objNames) { if (o.keep) continue; if (!(cloneArg && o.raw && new RegExp(cloneArg.slice(8), 'i').test(o.name.split('.')[0]))) { delete o.raw; delete o.tRel; } delete o.box; }   // v17 method: generated plain records, one-box culling tree
  lsdFixed = patchLevelStatics(get('c&c_peniswar.lsd').data, objNames, { min: mn.map((v) => v - 1), max: mx.map((v) => v + 1) });
  say(`level static file: generated ${objNames.length} static objects and a culling tree (${get('c&c_peniswar.lsd').data.length} -> ${lsdFixed.length} bytes)${fixed.renamed.length ? '; ' + fixed.renamed.length + ' duplicate mesh names made unique' : ''}`);
}

// The level data header (chunk 0x3c51c460, first chunk) names the static file it belongs to. The Under base names its own; point it at ours.
function swapLddHeader(ldd, lsdName) {
  if (ldd.readUInt32LE(0) !== 0x3c51c460) throw new Error('level data header not at the start');
  const oldSize = ldd.readUInt32LE(4) & 0x7fffffff;
  const nameBuf = Buffer.concat([Buffer.from(lsdName, 'latin1'), Buffer.from([0])]);
  // same layout as the stock Under header: micro 1 (name), micro 3 (2 bytes), micro 2 (4 bytes)
  const body = Buffer.concat([Buffer.from([0x01, nameBuf.length]), nameBuf, Buffer.from([0x03, 0x02, 0x00, 0x00]), Buffer.from([0x02, 0x04, 0x00, 0x00, 0x00, 0x00])]);
  const head = Buffer.alloc(8); head.writeUInt32LE(0x3c51c460, 0); head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body, ldd.subarray(8 + oldSize)]);
}

// dependency list: ours + stock Under's building/prop entries (22 Nov: PCT_ZONE.w3d etc. were missing, purchase terminals did not work)
const depM = mergeDep(get('c&c_peniswar.dep').data, readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.dep'));
const ownModels = DESIGN ? [...towerFiles(DESIGN), ...siloTeams.map(lightFile), ...tankGates.map(doorFile)] : [];   // models from other stock maps that travel inside ours
const tintDeps = Buffer.concat([...[...tintedModels.values()].filter(Boolean), ...ownModels.map((f) => ({ alias: f.name.replace(/.w3d$/, '') }))].flatMap(({ alias }) => [
  Buffer.from([1, alias.length + 1]), Buffer.from(alias.toLowerCase() + '\0', 'latin1'),
  Buffer.from([1, 5]), Buffer.from('.w3d\0', 'latin1'),
]));
const tintDepHeader = Buffer.alloc(8);
tintDepHeader.writeUInt32LE(0x04020527, 0);
tintDepHeader.writeUInt32LE(tintDeps.length, 4);
const DEP = tintDeps.length ? mergeDep(depM.data, Buffer.concat([tintDepHeader, tintDeps])).data : depM.data;
say(`dependency list: ${depM.kept} own + ${depM.added} stock Under entries + ${[...tintedModels.values()].filter(Boolean).length} tinted models`);

// ---- 3c. waypaths (22 Nov): harvester routes and vehicle pad exits, following stock Under's paths (waypaths.mjs decodes them).
// Each Under path that starts at one of our placed buildings: the part within 45 m of the building is copied (moved and turned with it, so the
// harvester leaves the dock and the pads the way it does in Under); paths that end in Under's Tiberium field then run straight over our
// ground to our field, one point every 8 m. Short pad-exit paths are copied whole.
if (DESIGN && DESIGN.tiberium && !UNDER && !process.argv.includes('--no-waypaths')) {
  const uw = readWaypaths(readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.lsd'));
  const UF = [22.3, -114.4, 12.8];                                                       // Under's Tiberium field zone
  const UNDER_DUMPS = readStatics(readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.lsd')).filter((x) => /^REF_TIB_DUMP/i.test(x.name)).map((x) => [x.t[3], x.t[7], x.t[11]]);
  const uP = placed.filter((p) => p.underOrigin);
  const mapP = (p, b) => { const c = [1, 0, -1, 0][b.k], s = [0, 1, 0, -1][b.k]; const d = [p[0] - b.underOrigin[0], p[1] - b.underOrigin[1]]; return [b.origin[0] + c * d[0] - s * d[1], b.origin[1] + s * d[0] + c * d[1], b.origin[2] + (p[2] - b.underOrigin[2])]; };
  const boxes = placed.map((p) => ({ key: p.key, mn: [p.pad[0] - p.footprint[0] / 2 - 2, p.pad[1] - p.footprint[1] / 2 - 2], mx: [p.pad[0] + p.footprint[0] / 2 + 2, p.pad[1] + p.footprint[1] / 2 + 2] }));
  const hits = (a, b) => boxes.filter((x) => { for (let i = 1; i < 40; i++) { const t = i / 40, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (p[0] > x.mn[0] && p[0] < x.mx[0] && p[1] > x.mn[1] && p[1] < x.mx[1]) return true; } return false; }).map((x) => x.key);
  const routes = [], seen = new Set();
  // 3 Dec: field routes are planned over the map ground (rocks, mounds, cliffs), not drawn straight (the owner: harvester stuck in a rock)
  const plannerFor = (own) => makePlanner({ height: (x, y) => ground2.height(x, y, 'top'), min: [-DESIGN.extent.x, -DESIGN.extent.y], max: [DESIGN.extent.x, DESIGN.extent.y], boxes: placed.filter((p) => !(p.key === own && /Airstrip/.test(own))).map((p) => ({ mn: [p.pad[0] - p.footprint[0] / 2, p.pad[1] - p.footprint[1] / 2], mx: [p.pad[0] + p.footprint[0] / 2, p.pad[1] + p.footprint[1] / 2] })), props: (DESIGN.props || []).map((p) => p.at).filter(Boolean) });
  for (const w of uw.paths) {
    const pts = w.pts.map((id) => uw.points.get(id)?.pos).filter(Boolean); if (!pts.length) continue;
    const key = pts.map((p) => p.map((v) => v.toFixed(0)).join(',')).join(';'); if (seen.has(key)) continue; seen.add(key);   // Under stores one path twice
    // nearest by the building's GAME RECORD (where vehicles come from), not its shell (22 Nov: Under's War Factory route was matched to the Barracks)
    const b = uP.map((x) => { const r = UNDER_REC[x.key] || x.underOrigin; return { x, d: Math.hypot(pts[0][0] - r[0], pts[0][1] - r[1]) }; }).sort((a, c) => a.d - c.d)[0];
    if (!b || b.d > 60) continue;
    // 29 Dec, infantry only: a road that belongs to a building we left out is no road of the building beside it (Nod's harvester was sent past the Hand of Nod)
    if (DESIGN.vehicleYards && Object.entries(UNDER_REC).some(([k, r]) => !uP.some((x) => x.key === k) && Math.hypot(pts[0][0] - r[0], pts[0][1] - r[1]) < b.d)) continue;
    const toField = Math.hypot(pts[pts.length - 1][0] - UF[0], pts[pts.length - 1][1] - UF[1]) < 25 || (/War_Factory/.test(b.x.key) && pts.length >= 6);
    if (!toField) { routes.push({ points: pts.map((p) => mapP(p, b.x)), label: `${b.x.key} pad exit` }); continue; }
    // keep Under's first ~22 m (the dock / pad exit), then our own layout: design.harvester_via[building] points, then the field
    const keep = []; let run = 0; for (let i = 0; i < pts.length; i++) { if (i) run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (run > (/War_Factory/.test(b.x.key) ? 10 : 22)) break;   /* 3 Dec: the factory exit turns into the border cliff beyond 10 m */ keep.push(mapP(pts[i], b.x)); }
    // Refinery (22 Nov, v10): the harvester unloads where the route ENDS on the way back (= the route start). Under's route starts 14 m in front
    // of the dock and Under reverses the rest with its pathfinding grid, which we lack, so ours stopped 14 m out. Start our route ON the dock
    // (stock dump piece REF_TIB_DUMP, moved with the building) with two points on the straight line out, so the final approach lines up.
    if (/Refinery/.test(b.x.key)) {
      const dump = UNDER_DUMPS.map((d) => ({ d, k: Math.hypot(d[0] - b.x.underOrigin[0], d[1] - b.x.underOrigin[1]) })).sort((a, c) => a.k - c.k)[0];
      if (dump && dump.k < 60) { const D = dump.d, P = pts[0]; const lerp = (t) => [D[0] + (P[0] - D[0]) * t, D[1] + (P[1] - D[1]) * t, D[2] + (P[2] - D[2]) * t]; keep.unshift(mapP(D, b.x), mapP(lerp(1 / 3), b.x), mapP(lerp(2 / 3), b.x)); }
    }
    const via = ((DESIGN.harvester_via || {})[b.x.key] || []).map((v) => [v[0], v[1], (ground2.height(v[0], v[1], 'top') ?? DESIGN.tiberium[2]) + 0.5]);
    const own = fieldFor(DESIGN, b.x.key);   // this team's field
    // 25 Nov: each team's route ends at ITS OWN side of the field (design.harvest_offset, default 8 m from the centre toward its refinery), not at the one shared
    // centre point: two harvesters arriving at the same point pushed each other and got stuck (the owner's photo)
    const hOff = DESIGN.harvest_offset ?? 10, hSide = /^(Nod|Hand)/.test(b.x.key) ? 1 : -1, hEnd = [own[0] + hSide * hOff, own[1], own[2]];
    const planner = plannerFor(b.x.key), legs = [...via, hEnd];
    const groundHeight = (x, y) => ground2.height(x, y, 'top');
    function planFrom(prefix) {
      const line = [], blocked = new Set();
      let a = prefix.at(-1), length = 0;
      for (const f of legs) {
        const way = planner(a, f) || (f === hEnd ? null : []);
        if (!way) blocked.add('NO OPEN GROUND PATH');
        for (const [x, y] of way ?? [[f[0], f[1]]]) {
          length += Math.hypot(x - a[0], y - a[1]);
          for (const key of hits(a, [x, y])) if (key !== b.x.key) blocked.add(key);
          a = [x, y, (groundHeight(x, y) ?? f[2]) + 0.5];
          line.push(a);
        }
      }
      return { points: [...prefix, ...line], blocked: [...blocked], length, prefixLength: prefix.length };
    }
    let route = planFrom(keep);
    // The stock factory lead-out can turn into a bank before the planned leg.
    // Keep the longest prefix that passes the full-width exported-route check.
    if (/War_Factory/.test(b.x.key) && vehicleGroundClearance(route.points, groundHeight).first) {
      for (let count = keep.length - 1; count >= 2; count--) {
        const candidate = planFrom(keep.slice(0, count));
        if (candidate.blocked.length || vehicleGroundClearance(candidate.points, groundHeight).first) continue;
        route = candidate;
        break;
      }
    }
    const { points, blocked, length, prefixLength } = route;
    routes.push({ points, label: `${b.x.key} -> Tiberium field (${prefixLength} points from Under, ${via.length} via, ${points.length - prefixLength} to the field, ${length.toFixed(0)} m${blocked.length ? ', BLOCKED BY ' + blocked.join(' ') : ', clear'})` });
  }
  // infantry only: the harvester starts on the empty yard and drives from there to its field over open ground
  for (const [team, at] of Object.entries(DESIGN.vehicleYards ?? {})) {
    const f = fieldFor(DESIGN, team + '_Refinery'), end = [f[0] + (team === 'Nod' ? 1 : -1) * (DESIGN.harvest_offset ?? 10), f[1]], z = (x, y) => (ground2.height(x, y, 'top') ?? f[2]) + 0.5;
    const way = plannerFor(team + '_yard')(at, end), points = [at, ...(way ?? [end])].map(([x, y]) => [x, y, z(x, y)]); let length = 0; points.forEach((p, i) => { if (i) length += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]); });
    routes.push({ points, label: `${team} vehicle yard -> Tiberium field (0 points from Under, 0 via, ${points.length} to the field, ${length.toFixed(0)} m${way ? ', clear' : ', BLOCKED BY NO OPEN GROUND PATH'})` });
  }
  // 29 Dec: a map with a harvester gate has roads through it, and path data so that the harvesters take them (harvester-gate.mjs)
  const gated = pathData(DESIGN, (x, y) => ground2.height(x, y, 'top'));
  if (gated) { routes.splice(0, routes.length, ...routes.filter((r) => !/Tiberium field/.test(r.label)), ...gated.roads.map((q) => ({ points: q.points, flags: 0x28, gate: true, label: q.team + ' harvester road ' + q.kind }))); }
  const wp = addWaypaths(lsdFixed, routes); lsdFixed = wp.data;
  if (gated) { lsdFixed = writePathData(lsdFixed, gated, routes.map((r, i) => (r.gate ? wp.names[i] : null)).filter((v) => v !== null)); say(`harvester gates: ${gated.boxes.length} boxes and ${gated.roads.length} roads of path data`); routes.splice(0, routes.length, ...routes.filter((r) => !r.gate), ...drivenLines(DESIGN).map((r) => ({ label: r.label, points: r.line.map(([x, y]) => [x, y, (ground2.height(x, y, 'top') ?? 0) + 0.5]) }))); }
  writeFileSync(join(outDir, 'routes.json'), JSON.stringify(routes));   // 3 Dec: read by check-harvester-path.mjs
  for (const r of routes) say(`waypath: ${r.label}, ${r.points.length} points`);
  say(`waypaths: ${wp.paths} paths, ${wp.points} points written`);
}

// ---- 3d. ambient sounds. Cave decoration has no field, damage or waypath entries.
const galleries = DESIGN ? tunnelList(DESIGN).map(caveGallery).filter(Boolean) : [];
if (DESIGN && !UNDER && (DESIGN.tiberium || galleries.length)) {
  const source = soundObjects(readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.lsd'));
  const items = [];
  if (DESIGN.tiberium) {
    const uG = loadGround(ARCH + 'mp_under.w3d');
    for (const field of FIELDS)
    for (const sound of source.filter(s => /ambtiberium/i.test(s.name) && s.pos)) {
      const x = field[0] + sound.pos[0] - 22.3, y = field[1] + sound.pos[1] + 114.4;
      const above = sound.pos[2] - (uG.height(sound.pos[0], sound.pos[1], 'top') ?? sound.pos[2]);
      items.push({ raw: sound.raw, pos: [x, y, (ground2.height(x, y, 'top') ?? field[2]) + above] });
    }
  }
  for (const gallery of galleries) {
    for (const [name, radius] of [['ambtiberium2.wav', 8], ['wndtunnel1.wav', 10]]) {
      const template = source.find(sound => sound.name.toLowerCase() === name && sound.pos);
      if (!template) throw new Error(`Cave ambient sound template missing: ${name}`);
      items.push({ raw: template.raw, pos: gallery.soundOrigin, radius });
      say(`cave ambience: ${name}, radius ${radius} m at ${gallery.soundOrigin.join(', ')}`);
    }
  }
  const heard = soundItems(DESIGN, (x, y) => ground2.height(x, y, 'top')); items.push(...heard);   // 27 Dec: wind, water, tunnels (sounds.mjs)
  if (heard.length) say(`sounds: ${heard.length} more ambient sounds, each moved from one of the game's own maps`);
  const sd = addSounds(lsdFixed, items); lsdFixed = sd.data;
  say(`sounds: ${sd.sounds} ambient objects at ${items.map((i) => '(' + i.pos.map((v) => v.toFixed(1)).join(', ') + ')').join(' ')}`);
}

if (DESIGN && DESIGN.sky_time !== undefined) {
  const { hour, minute, lightSource } = DESIGN.sky_time ?? {};
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 ||
      !Number.isInteger(minute) || minute < 0 || minute > 59 ||
      (lightSource !== undefined && lightSource !== 'sun' && lightSource !== 'moon')) {
    throw new Error('sky_time requires hour (0-23), minute (0-59), and optional lightSource (sun or moon)');
  }

  const findChunk = (start, end, type) => {
    for (let pos = start; pos + 8 <= end;) {
      const next = pos + 8 + (lsdFixed.readUInt32LE(pos + 4) & 0x7fffffff);
      if (next > end) break;
      if (lsdFixed.readUInt32LE(pos) === type) return { start: pos + 8, end: next };
      pos = next;
    }
    throw new Error('sky_time: missing or malformed LSD chunk 0x' + type.toString(16));
  };
  const background = findChunk(0, lsdFixed.length, 0x40126);
  const settings = findChunk(background.start, background.end, 0x11080732);
  const offsets = new Map();
  for (let pos = settings.start; pos + 2 <= settings.end;) {
    const id = lsdFixed[pos], size = lsdFixed[pos + 1];
    if (pos + 2 + size > settings.end) throw new Error('sky_time: malformed LSD microchunks');
    if (size === 4) offsets.set(id, pos + 2);
    pos += 2 + size;
  }
  const values = [[0x14, hour], [0x15, minute]];
  if (lightSource !== undefined) values.push([0x16, lightSource === 'moon' ? 1 : 0]);
  if (!values.every(([id]) => offsets.has(id))) throw new Error('sky_time: missing LSD time fields');
  for (const [id, value] of values) lsdFixed.writeUInt32LE(value, offsets.get(id));
  say(`sky time: ${hour}:${String(minute).padStart(2, '0')}${lightSource ? ' (' + lightSource + ')' : ''}`);
}

// design.rocket_rain (29 Dec): places outside the bases where salvos of rockets come down
if (rainOf(DESIGN).length) { const r = addSpawners(readFileSync(lddS), rainItems(DESIGN, (x, y) => ground2.height(x, y, 'top') ?? 0)); writeFileSync(lddS, r.data); say('rocket rain: ' + r.added + ' places'); }
// design.sky_strikes (29 Dec): meteors, gas shells, air strikes, nuclear strikes
if (skyOf(DESIGN).length) { const r = addSpawners(readFileSync(lddS), strikeItems(DESIGN, (x, y) => ground2.height(x, y, 'top') ?? 0)); writeFileSync(lddS, r.data); say('sky strikes: ' + r.added + ' places'); }
// design.map_events (31 Dec): tank drops, a gunship, mutants, power cuts, and the switches and spots that call a strike
if (eventsOf(DESIGN).length) { const r = addSpawners(readFileSync(lddS), eventItems(DESIGN, (x, y) => ground2.height(x, y, 'top') ?? 0)); writeFileSync(lddS, teamZones(r.data, DESIGN, (x, y) => ground2.height(x, y, 'top') ?? 0)); say('map events: ' + r.added); }
// design.ion_storm (29 Dec): strikes of the ion cannon at places outside the bases
if (pointsOf(DESIGN).length) { const r = addSpawners(readFileSync(lddS), stormItems(DESIGN, (x, y) => ground2.height(x, y, 'top') ?? 0)); writeFileSync(lddS, r.data); say('ion storm: ' + r.added + ' places'); }

// ---- 4. package
const links = DESIGN ? linksOf(DESIGN) : []; if (links.length) say('teleporters: ' + links.map((l) => l.name + ' ' + l.pads.map((p) => '(' + p.at.map((v) => v.toFixed(1)).join(', ') + ')').join(' <-> ')).join('; '));
const out = [
  { name: MAP_FILE+'.ldd', data: swapLddHeader(addTelepadRecords(addSiloRecords(readFileSync(lddS), readFileSync(lddIn), silos), links), MAP_NAME+'.lsd') },
  { name: MAP_FILE+'.lsd', data: lsdFixed },
  { name: MAP_FILE+'.dep', data: UNDER ? readFileSync(UNDER_DIR + 'C&C_TestSpawn.dep') : DEP },
  { name: MAP_FILE+'.ddb', data: addRecords(addDoorDefs(addTelepadDefs(addSiloDefs(DESIGN?.vaults || pointsOf(DESIGN).length || rainOf(DESIGN).length || skyOf(DESIGN).length || eventsOf(DESIGN).length || ownUsed(DESIGN).length ? addSpawnerDefs(rewriteDdbMapName(get('c&c_peniswar.ddb').data, INNER), [...(DESIGN.vaults ? spawnerDefs() : []), ...ownUsed(DESIGN), ...stormSpawners(DESIGN), ...rainSpawners(DESIGN), ...strikeSpawners(DESIGN), ...eventSpawners(DESIGN, (x, y) => ground2.height(x, y, 'top') ?? 0)]) : rewriteDdbMapName(get('c&c_peniswar.ddb').data, INNER), siloTeams), links), tankGates), [...stormDefs(DESIGN), ...rainDefs(DESIGN), ...strikeDefs(DESIGN), ...eventDefs(DESIGN)].map(awake)) },
  ...stormFiles(DESIGN),
  ...rainFiles(DESIGN, (x, y) => ground2.height(x, y, 'top') ?? 0),
  ...strikeFiles(DESIGN, (x, y) => ground2.height(x, y, 'top') ?? 0),
  ...eventFiles(DESIGN),
  { name: INNER_FILE+'.w3d', data: terrainFinal },
  { name: 's_a_human.w3d', data: get('s_a_human.w3d').data },
  ...[...[...tintedModels.values()].filter(Boolean)].map(({ name, data }) => ({ name, data })),
  ...ownModels,
];
// textures the terrain uses that are NOT in the shared game archive (always/Always2/always3): find them in the stock / mission map
// packages (InstallDisk/Data/*.mix) and ship them inside our map file (22 Nov; e.g. City's cc_road2). Players get them with the map.
{
  // lightmap names look like mp_under+\12.tga: keep the backslash in the match so they are seen whole, then skip them ('+')
  // lightmaps mp_xxx+\N.tga are stored as files mp_xxx+_N.dds: map the backslash so props from other maps bring their lighting along
  // names keep the game's spelling (backslash); our extracted archive copy spells it with '_', map packages keep the backslash
  const names = [...new Set((Buffer.concat([terrainFinal, ...[...[...tintedModels.values()].filter(Boolean)].map(({ data }) => data)]).toString('latin1').match(/[A-Za-z0-9_+\\\-]+\.(tga|dds)/gi) || []).map((n) => n.toLowerCase()))];
  const inArchive = (n) => ['always', 'Always2', 'always3'].some((d) => ['.dds', '.tga'].some((x) => existsSync(T + '/game-data/Archive/' + d + '/' + n.replace(/\\/g, '_').replace(/\.(tga|dds)$/i, '') + x)));
  // pictures from textures/ are not in the game: they travel inside the map
  const own = new Map(['../../../data/textures-pack', '../../../textures'].map((d) => join(import.meta.dirname, d)).flatMap((d) => (existsSync(d) ? readdirSync(d) : []).filter((f) => /\.(dds|tga)$/i.test(f)).map((f) => [f.toLowerCase().replace(/\.(dds|tga)$/, ''), [d, f]])));
  for (const n of new Set(names.map((q) => q.replace(/\.(tga|dds)$/i, '')))) if (own.has(n)) { out.push({ name: own.get(n)[1].toLowerCase(), data: readFileSync(join(...own.get(n))) }); say(`texture ${n}: not in the game, put into the map`); }
  const made = new Set(); for (const n of new Set(names.map((q) => q.replace(/\.(tga|dds)$/i, '')))) { const tuft = tuftPicture(n); if (tuft) { made.add(n); out.push({ name: n + '.dds', data: tuft }); say(`texture ${n}: made from the game's tuft of grass, put into the map`); } }
  const missing = names.filter((n) => !inArchive(n) && !made.has(n.replace(/\.(tga|dds)$/i, '')) && !own.has(n.replace(/\.(tga|dds)$/i, '')));
  if (missing.length) {
    const DD = ROOT + '/InstallDisk/Data/'; const found = new Map();
    for (const f of readdirSync(DD).filter((x) => /\.mix$/i.test(x))) {
      if (missing.every((m) => found.has(m))) break;
      let es; try { es = readMix(DD + f).entries; } catch { continue; }
      for (const m of missing) { if (found.has(m)) continue; const base = m.replace(/\.(tga|dds)$/i, ''); const e = es.find((x) => x.name.toLowerCase() === base + '.dds') || es.find((x) => x.name.toLowerCase() === base + '.tga'); if (e) found.set(m, { name: e.name.toLowerCase(), data: e.data, from: f }); }
    }
    for (const [m, e] of found) { out.push({ name: e.name, data: e.data }); say(`texture ${m}: not in the game archive, copied from ${e.from} into the map (${e.data.length} bytes)`); }
    for (const m of missing.filter((m) => !found.has(m))) say(`WARNING texture ${m}: not in the game archive or any stock / mission map package - it will show as missing`);
  }
}
appendMissionFiles(out, mission.files);
const mix = join(outDir, MAP_NAME+'.mix');
const r = writeMix(mix, out);
say(`package: ${mix} ${r.files} entries, ${r.bytes} bytes`);
// top-down picture of the finished map (terrain, buildings, props) like the in-game overhead map, written next to the package
try { execFileSync(process.execPath, [join(import.meta.dirname, 'terrain-study.mjs'), 'ours:' + join(outDir, INNER_FILE+'.w3d'), '--png=' + outDir, '--top'], { stdio: 'ignore' }); say(`overhead picture: ${join(outDir, 'ours_' + INNER_FILE.replace(/[^a-z0-9]+/g,'_') + '.w3d.png')}`); } catch (e) { say('overhead picture failed: ' + e.message); }
writeFileSync(join(outDir, 'build-log.txt'), log.join('\n'));
