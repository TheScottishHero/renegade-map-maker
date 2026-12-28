// ddb-models.mjs - link every named definition in objects.ddb to the .w3d model paths stored inside it.
// Walks the chunk tree keeping the innermost named definition, and attributes each .w3d path found in a leaf
// chunk to that definition. Output CSV: definition, game_class (nearest game-object chunk), model path.
// Usage: node ddb-models.mjs <objects.ddb> <out.csv>
import { readFileSync, writeFileSync } from 'node:fs';

const [file, out] = process.argv.slice(2);
if (!file || !out) { console.error('usage: node ddb-models.mjs <objects.ddb> <out.csv>'); process.exit(1); }
const buf = readFileSync(file);
const VARIABLES = 0x00000100;
const NAME_DEPTH = Number(process.env.NAME_DEPTH ?? 1); // how far below a container to look for its own name
const DEF_CLASS = {
  0x40103: 'C4', 0x40107: 'PowerUp', 0x40109: 'SAMSite', 0x4010b: 'Simple', 0x4010f: 'Soldier',
  0x40121: 'Spawner', 0x40123: 'ScriptZone', 0x40125: 'Transition', 0x40127: 'Weapon', 0x40128: 'Ammo',
  0x40129: 'Vehicle', 0x4012a: 'Explosion', 0x4012c: 'Cinematic', 0x4012e: 'DamageZone', 0x40130: 'SpecialEffects',
  0x40132: 'SakuraBoss', 0x40134: 'Building', 0x40136: 'Beacon', 0x40138: 'Refinery', 0x4013a: 'PowerPlant',
  0x4013c: 'SoldierFactory', 0x4013e: 'VehicleFactory', 0x40140: 'Airstrip', 0x40142: 'WarFactory',
  0x40144: 'ComCenter', 0x40146: 'RepairBay', 0x4014a: 'MendozaBoss', 0x4014c: 'RaveshawBoss',
};
const rows = [];
const seen = new Set();

// Find .w3d paths in a leaf chunk's bytes.
function pathsIn(start, end) {
  const s = buf.toString('latin1', start, end);
  const found = [];
  const re = /[A-Za-z0-9_\\\/ .+&\-]{3,200}\.w3d/gi;
  let m;
  while ((m = re.exec(s))) found.push(m[0].trim());
  return found;
}
// Name of a definition = micro-chunk 0x03 in the first variables chunk of its subtree (found before attributing paths).
function nameIn(start, end, depth = NAME_DEPTH) {
  let p = start;
  while (p + 8 <= end) {
    const type = buf.readUInt32LE(p);
    const raw = buf.readUInt32LE(p + 4);
    const size = raw & 0x7fffffff;
    const isC = (raw & 0x80000000) !== 0;
    const ds = p + 8, de = ds + size;
    if (de > end) return null;
    if (type === VARIABLES && !isC && size > 0) {
      let q = ds, name = null;
      while (q + 2 <= de) {
        const mid = buf.readUInt8(q), msz = buf.readUInt8(q + 1);
        if (q + 2 + msz > de) break;
        if (mid === 0x03) name = buf.toString('latin1', q + 2, q + 2 + msz).replace(/\0+$/, '');
        q += 2 + msz;
      }
      if (name) return name;
    }
    if (isC && depth > 0) { const n = nameIn(ds, de, depth - 1); if (n) return n; }
    p = de;
  }
  return null;
}
function walk(start, end, defName, gameClass) {
  let p = start;
  while (p + 8 <= end) {
    const type = buf.readUInt32LE(p);
    const raw = buf.readUInt32LE(p + 4);
    const size = raw & 0x7fffffff;
    const isC = (raw & 0x80000000) !== 0;
    const ds = p + 8, de = ds + size;
    if (de > end) return;
    let name = defName, cls = gameClass;
    if (isC) { const n = nameIn(ds, de, NAME_DEPTH); if (n) name = n; }
    if (DEF_CLASS[type]) cls = DEF_CLASS[type];
    if (!isC) {
      for (const pth of pathsIn(ds, de)) {
        const key = (name ?? '') + '|' + pth;
        if (!seen.has(key)) { seen.add(key); rows.push({ definition: name ?? '', game_class: cls ?? '', model: pth }); }
      }
    } else walk(ds, de, name, cls);
    p = de;
  }
}
walk(0, buf.length, null, null);

const esc = v => '"' + String(v).replace(/"/g, '""') + '"';
writeFileSync(out, 'definition,game_class,model\n' + rows.map(r => [esc(r.definition), esc(r.game_class), esc(r.model)].join(',')).join('\n') + '\n', 'utf8');
const withModel = new Set(rows.map(r => r.definition)).size;
console.log(`model links: ${rows.length}; definitions with a model: ${withModel}`);
console.log('wrote ' + out);

