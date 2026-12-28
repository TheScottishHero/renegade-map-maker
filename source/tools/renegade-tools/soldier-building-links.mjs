import { KIT_ROOT } from '../renegade-builder/kit-root.mjs';
// soldier-building-links.mjs - INFERRED model links for soldier and building definitions.
// Inputs (catalog): soldiers-decoded.csv, buildings-decoded.csv, physdefs-models.csv
// Every model path written is checked for an exact (case-folded, slash-normalised) match in physdefs-models.csv.
// Usage: node soldier-building-links.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const CAT = (KIT_ROOT + '/tools/game-data/catalog');
const BS = String.fromCharCode(92); // backslash, written this way to keep the script free of escapes
const DOUBLE_BS = BS + BS;

function parseCsv(text) {
  const rows = []; let row = []; let field = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}
const csvEsc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.split('"').join('""') + '"' : s; };
const norm = (p) => { let s = p.split('/').join(BS).trim(); while (s.includes(DOUBLE_BS)) s = s.split(DOUBLE_BS).join(BS); return s.toLowerCase(); };
const readRows = (f) => parseCsv(readFileSync(`${CAT}/${f}`, 'utf8').replace(/^\uFEFF/, ''));
const dirOf = (p) => p.slice(0, p.lastIndexOf(BS));
const baseOf = (p) => p.slice(p.lastIndexOf(BS) + 1);

// ---- physics model table ----
const phys = readRows('physdefs-models.csv').slice(1);
const physCount = new Map();   // normalised path -> number of physdefs using it
const physFirstId = new Map(); // normalised path -> first physdef instance id
for (const [id, model] of phys) {
  const k = norm(model);
  physCount.set(k, (physCount.get(k) || 0) + 1);
  if (!physFirstId.has(k)) physFirstId.set(k, id);
}
const allPaths = [...physCount.keys()];
const CHAR = 'characters' + BS;

// ---- soldiers ----
const soldiers = readRows('soldiers-decoded.csv').slice(1);
const charFolders = new Map(); // folder (normalised) -> letters-only key
for (const p of allPaths) {
  if (!p.startsWith(CHAR)) continue;
  const folder = dirOf(p);
  charFolders.set(folder, folder.split(BS)[1].replace(/[^a-z]/g, ''));
}
const ALIAS = [['flamethrower', 'flametrooper'], ['rocketsoldier', 'rockettrooper'], ['1off', 'officer'], ['2sf', 'sf']];
function soldierKey(name) {
  let s = name.toLowerCase().split('3boss').join('');
  for (const [from, to] of ALIAS) s = s.split(from).join(to);
  return s.replace(/[^a-z]/g, '');
}

const soldierOut = [['definition', 'id', 'status', 'folder', 'model_path', 'physdefs_uses', 'exact_in_physdefs', 'physdef_instance_id', 'method', 'inference']];
let sLinked = 0, sNone = 0;
for (const [name, id] of soldiers) {
  const key = soldierKey(name);
  let best = null;
  for (const [folder, fkey] of charFolders) {
    if (!fkey || fkey.length < 4) continue;
    if (key.includes(fkey) && (!best || fkey.length > best.fkey.length)) best = { folder, fkey };
  }
  if (!best) { sNone++; soldierOut.push([name, id, 'none', '', '', '', '', '', 'no folder key in name', 'INFERRED']); continue; }
  // base model in that folder = the one used by the most physdefs (ties by path)
  const files = allPaths.filter((p) => p.startsWith(best.folder + BS) && p.endsWith('.w3d') && !p.slice(best.folder.length + 1).includes(BS));
  files.sort((a, b) => (physCount.get(b) - physCount.get(a)) || (a < b ? -1 : a > b ? 1 : 0));
  const pick = files[0];
  if (!pick) { sNone++; soldierOut.push([name, id, 'none', best.folder, '', '', '', '', 'folder has no physdef model', 'INFERRED']); continue; }
  sLinked++;
  soldierOut.push([name, id, 'candidate', best.folder, pick, physCount.get(pick), 'yes', physFirstId.get(pick), `folder key match (${best.fkey}); base file = most-used physdef in folder`, 'INFERRED']);
}

// ---- buildings ----
const buildings = readRows('buildings-decoded.csv').slice(1);
const buildingOut = [['definition', 'id', 'mesh_prefix', 'status', 'model_path', 'physdefs_uses', 'exact_in_physdefs', 'physdef_instance_id', 'method', 'inference']];
let bLinked = 0, bNone = 0;
for (const row of buildings) {
  const [name, id] = row;
  const pre = (row[6] || '').toLowerCase();
  const team = /gdi/i.test(name) ? 'gdi' : /nod/i.test(name) ? 'nod' : '';
  // aggregate files whose basename starts with the mesh prefix
  const cands = allPaths.filter((p) => baseOf(p).startsWith(pre) && p.includes('building aggregates') && p.endsWith('.w3d'));
  if (!pre || !cands.length) { bNone++; buildingOut.push([name, id, pre, 'none', '', '', '', '', 'no aggregate file with prefix', 'INFERRED']); continue; }
  const rank = (p) => (team && p.includes(team) ? 0 : 1) * 1000 + (/_ag_1\.w3d$/.test(p) ? 0 : /_ag_2\.w3d$/.test(p) ? 1 : /_ag_/.test(p) ? 2 : 3) * 10 + (p.includes('multiplay') ? 0 : 1);
  cands.sort((a, b) => (rank(a) - rank(b)) || (a < b ? -1 : a > b ? 1 : 0));
  const pick = cands[0];
  bLinked++;
  buildingOut.push([name, id, pre, 'candidate', pick, physCount.get(pick), 'yes', physFirstId.get(pick), `prefix match (${cands.length} aggregate files); team hint=${team || 'none'}; base _ag_1 preferred`, 'INFERRED']);
}

const toCsv = (rows) => rows.map((r) => r.map(csvEsc).join(',')).join('\n') + '\n';
writeFileSync(`${CAT}/soldier-model-candidates.csv`, toCsv(soldierOut), 'utf8');
writeFileSync(`${CAT}/building-model-candidates.csv`, toCsv(buildingOut), 'utf8');
console.log(`soldiers: ${soldiers.length} total, ${sLinked} with candidate model, ${sNone} none`);
console.log(`buildings: ${buildings.length} total, ${bLinked} with candidate model, ${bNone} none`);
console.log('wrote soldier-model-candidates.csv and building-model-candidates.csv');
