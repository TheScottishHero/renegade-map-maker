// ddb-index.mjs - index every preset definition in a Renegade .ddb (object database) by name and ID.
// Format (from sourcecode\Code\wwsaveload\definition.cpp): each definition has a CHUNKID_VARIABLES (0x00000100)
// chunk holding micro-chunks: 0x01 = instance ID (uint32), 0x03 = name (null-terminated string).
// The class chunk the definition sits in is recorded too (its ID is the class group; mapping to class names is a later step).
// Usage: node ddb-index.mjs <objects.ddb> [--csv out.csv]

import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const file = args[0];
if (!file) { console.error('usage: node ddb-index.mjs <objects.ddb> [--csv out.csv]'); process.exit(1); }
const csvIdx = args.indexOf('--csv');
const csvOut = csvIdx >= 0 ? args[csvIdx + 1] : null;
const buf = readFileSync(file);
const VARIABLES = 0x00000100;
const hex = n => '0x' + (n >>> 0).toString(16).padStart(8, '0');

const defs = [];
const problems = [];
function readVariables(start, end) {
  const out = { id: null, name: null };
  let q = start;
  while (q + 2 <= end) {
    const id = buf.readUInt8(q), sz = buf.readUInt8(q + 1);
    if (q + 2 + sz > end) { problems.push(`micro-chunk ${id} overruns at ${q}`); break; }
    if (id === 0x01 && sz === 4) out.id = buf.readUInt32LE(q + 2);
    if (id === 0x03) { const s = buf.toString('latin1', q + 2, q + 2 + sz); out.name = s.replace(/\0+$/, ''); }
    q += 2 + sz;
  }
  return out;
}

// Game-object definition chunk IDs (sourcecode\Code\Combat\combatchunkid.h, enum from CHUNKID_GAME_OBJECTS_BEGIN = 0x00040100).
// The class of a definition is the nearest ancestor in this range, which is more precise than the base envelope.
const DEF_CLASS = {
  0x40103: 'C4', 0x40107: 'PowerUp', 0x40109: 'SAMSite', 0x4010b: 'Simple', 0x4010f: 'Soldier', 0x40117: 'Tank(retired)',
  0x40121: 'Spawner', 0x40123: 'ScriptZone', 0x40125: 'Transition', 0x40127: 'Weapon', 0x40128: 'Ammo',
  0x40129: 'Vehicle', 0x4012a: 'Explosion', 0x4012c: 'Cinematic', 0x4012e: 'DamageZone', 0x40130: 'SpecialEffects',
  0x40132: 'SakuraBoss', 0x40134: 'Building', 0x40136: 'Beacon', 0x40138: 'Refinery', 0x4013a: 'PowerPlant',
  0x4013c: 'SoldierFactory', 0x4013e: 'VehicleFactory', 0x40140: 'Airstrip', 0x40142: 'WarFactory',
  0x40144: 'ComCenter', 0x40146: 'RepairBay', 0x4014a: 'MendozaBoss', 0x4014c: 'RaveshawBoss',
};
// Walk the chunk tree. Track the nearest enclosing class chunk (the first ancestor that is not a container wrapper).
function walk(start, end, parentType, depth, gameClass = null) {
  let p = start;
  while (p + 8 <= end) {
    const type = buf.readUInt32LE(p);
    const raw = buf.readUInt32LE(p + 4);
    const size = raw & 0x7fffffff;
    const isC = (raw & 0x80000000) !== 0;
    const ds = p + 8, de = ds + size;
    if (de > end) { problems.push(`chunk ${hex(type)} at ${p} overruns parent`); return; }
    const cls = DEF_CLASS[type] ?? gameClass;
    if (type === VARIABLES && !isC && size > 0) {
      const v = readVariables(ds, de);
      if (v.name) defs.push({ name: v.name, id: v.id, classChunk: hex(parentType), gameClass: gameClass ?? '', depth });
    }
    if (isC) walk(ds, de, type, depth + 1, cls);
    p = de;
  }
}
walk(0, buf.length, 0, 0);

// Tag by name prefix (provisional; checked against the model files later).
const prefixes = [
  [/^CnC_Ammo/, 'ammo'], [/^Civ|Civilian/i, 'civilian'], [/^CnC_(GDI|Nod)_.*Tank|_Tank|Mammoth|Medium|Light|Stealth|APC|MRLS|Humvee|Buggy|Harvester|Recon|Orca|Apache|Chinook|Hunter|Chopper|Hovercraft/i, 'vehicle-or-aircraft'],
  [/Building|_Barracks|_Refinery|_Factory|_Power|_Airstrip|_Obelisk|_Guard|_Tower|_Silo|_WeaponsFactory|Hand_of_Nod|Helipad|_Radar|_Hand/i, 'building'],
  [/Pickup|Powerup|Power_Up|Health|Armor|Crate/i, 'pickup'], [/^Weapon|_Weapon|Gun|Rifle|Launcher|Cannon|Shotgun|Flame|Sniper/i, 'weapon'],
  [/^mp_|^M\d/i, 'map-object'], [/Spawner|Spawn/i, 'spawner']
];
function tag(name) { for (const [re, t] of prefixes) if (re.test(name)) return t; return 'unsorted'; }
for (const d of defs) d.tag = d.gameClass ? d.gameClass : tag(d.name); // game-object class when known, else name prefix

const counts = {};
for (const d of defs) counts[d.tag] = (counts[d.tag] || 0) + 1;
console.log(`definitions with names: ${defs.length}   problems: ${problems.length}`);
console.log('by tag: ' + JSON.stringify(counts));
console.log('by class chunk: ' + JSON.stringify(defs.reduce((m, d) => { m[d.classChunk] = (m[d.classChunk] || 0) + 1; return m; }, {})));
if (problems.length) console.log('first problems: ' + problems.slice(0, 5).join(' | '));
if (csvOut) {
  const rows = ['tag,name,instance_id,class_chunk,game_class,depth'];
  for (const d of defs) rows.push([d.tag, '"' + d.name.replace(/"/g, '""') + '"', d.id ?? '', d.classChunk, d.gameClass, d.depth].join(','));
  writeFileSync(csvOut, rows.join('\n') + '\n', 'utf8');
  console.log('wrote ' + csvOut);
}
