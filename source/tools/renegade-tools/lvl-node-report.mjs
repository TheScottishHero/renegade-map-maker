import { KIT_ROOT } from '../renegade-builder/kit-root.mjs';
// lvl-node-report.mjs - join the per-level node CSVs (from lvl-node-transforms.mjs) to the preset index,
// and write the power-up placements and a per-level summary.
// Inputs:  tools\game-data\catalog\lvl-nodes\<level>.csv, tools\game-data\catalog\presets-index.csv
// Outputs: tools\game-data\catalog\lvl-powerup-placements.csv, tools\game-data\catalog\lvl-node-summary.csv
// Usage: node lvl-node-report.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const CAT = (KIT_ROOT + '/tools/game-data/catalog');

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
const toCsv = (rows) => rows.map((r) => r.map(csvEsc).join(',')).join('\n') + '\n';

// preset index: instance_id -> { name, game_class }
const idx = parseCsv(readFileSync(`${CAT}/presets-index.csv`, 'utf8').replace(/^\uFEFF/, ''));
const ih = idx[0];
const iId = ih.indexOf('instance_id'), iName = ih.indexOf('name'), iCls = ih.indexOf('game_class');
const preset = new Map();
for (const r of idx.slice(1)) preset.set(String(r[iId]), { name: r[iName], cls: r[iCls] });

const dir = `${CAT}/lvl-nodes`;
const files = readdirSync(dir).filter((f) => f.endsWith('.csv')).sort();
const placements = [['level', 'node_chunk', 'node_type', 'instance_name', 'node_id', 'preset_id', 'preset_name', 'game_class', 'x', 'y', 'z']];
const summary = [['level', 'nodes', 'spawners', 'buildings', 'vis_points', 'objects_0c', 'waypath_0f', 'unnamed_no_node_type', 'nodes_with_known_class', 'powerup_nodes', 'vehicle_nodes', 'soldier_nodes']];
const classTotals = new Map();
const buildingsPlaced = [['level', 'instance_name', 'node_id', 'preset_id', 'preset_name', 'game_class', 'x', 'y', 'z']];
const spawnersPlaced = [['level', 'instance_name', 'node_id', 'preset_id', 'preset_name', 'game_class', 'x', 'y', 'z']];

for (const f of files) {
  const level = f.replace(/\.csv$/, '');
  const rows = parseCsv(readFileSync(`${dir}/${f}`, 'utf8')).slice(1);
  const c = { nodes: 0, spawners: 0, buildings: 0, vis: 0, objects: 0, waypath: 0, none: 0, known: 0, powerup: 0, vehicle: 0, soldier: 0 };
  for (const r of rows) {
    const [, chunk, type, name, nodeId, presetId, x, y, z] = r;
    c.nodes++;
    if (type === 'spawner') c.spawners++;
    else if (type === 'building') c.buildings++;
    else if (type === 'vis_point') c.vis++;
    else if (chunk === '0x0005000c') c.objects++;
    else if (chunk === '0x0005000f') c.waypath++;
    if (!chunk) c.none++;
    const p = preset.get(presetId);
    const cls = p ? p.cls : '';
    if (cls) c.known++;
    if (cls) classTotals.set(cls, (classTotals.get(cls) || 0) + 1);
    if (type === 'building') buildingsPlaced.push([level, name, nodeId, presetId, p ? p.name : '', cls, x, y, z]);
    if (type === 'spawner') spawnersPlaced.push([level, name, nodeId, presetId, p ? p.name : '', cls, x, y, z]);
    if (cls === 'PowerUp') { c.powerup++; placements.push([level, chunk, type, name, nodeId, presetId, p.name, cls, x, y, z]); }
    if (cls === 'Vehicle') c.vehicle++;
    if (cls === 'Soldier') c.soldier++;
  }
  summary.push([level, c.nodes, c.spawners, c.buildings, c.vis, c.objects, c.waypath, c.none, c.known, c.powerup, c.vehicle, c.soldier]);
}

writeFileSync(`${CAT}/lvl-powerup-placements.csv`, toCsv(placements), 'utf8');
writeFileSync(`${CAT}/lvl-node-summary.csv`, toCsv(summary), 'utf8');
writeFileSync(`${CAT}/lvl-building-placements.csv`, toCsv(buildingsPlaced), 'utf8');
writeFileSync(`${CAT}/lvl-spawner-placements.csv`, toCsv(spawnersPlaced), 'utf8');
console.log(`levels: ${files.length}`);
console.log(`power-up placements: ${placements.length - 1}`);
console.log('preset classes seen on nodes (top 12):');
[...classTotals].sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
