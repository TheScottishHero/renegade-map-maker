import { KIT_ROOT } from '../renegade-builder/kit-root.mjs';
// spawn-pairs.mjs - keep spawners attached to buildings.
// Pairs file: game-data/catalog/spawn-pairs-C_UNDER.json
//   { "buildings": { "<node>": {"x":..,"y":..,"z":..} }, "spawners": [ {"node":..,"building":..,"dx":..,"dy":..,"dz":..}, ... ] }
// Build: node spawn-pairs.mjs --build <level>   (stock layout: each spawner paired to its nearest building)
// Apply: node spawn-pairs.mjs --apply <level> <building-moves.json> <out-spawner-moves.json>
//   building-moves.json: [{"node":..,"x":..,"y":..,"z":..}] new building positions.
//   Writes spawner moves (for ldd-spawners.mjs --move) at building + offset.
import { readFileSync, writeFileSync } from 'node:fs';
const CAT = (KIT_ROOT + '/tools/game-data/catalog/');
const [mode, level, a, b] = process.argv.slice(2);
const pairsFile = CAT + 'spawn-pairs-' + level.replace(/&/g, '').replace(/ /g, '_') + '.json';

function loadBuildings() {
  const rows = readFileSync(CAT + 'ldd-buildings-C_UNDER.csv', 'utf8').trim().split('\n').slice(1)
    .filter((l) => !l.startsWith('record_offset')).map((l) => l.split(','));
  const out = {};
  for (const r of rows) out[r[9]] = { x: +r[1], y: +r[2], z: +r[3], name: r[11] };
  return out;
}
function loadSpawners() {
  return readFileSync(CAT + 'lvl-spawner-placements.csv', 'utf8').trim().split('\n').slice(1)
    .map((l) => l.split(',')).filter((r) => r[0] === level).map((r) => ({ node: +r[2], x: +r[6], y: +r[7], z: +r[8] }));
}

if (mode === '--build') {
  const B = loadBuildings();
  const spawners = loadSpawners().map((s) => {
    let best = null, bd = 1e9;
    for (const [n, b] of Object.entries(B)) { const d = Math.hypot(s.x - b.x, s.y - b.y); if (d < bd) { bd = d; best = n; } }
    const b = B[best];
    return { node: s.node, building: +best, dx: +(s.x - b.x).toFixed(4), dy: +(s.y - b.y).toFixed(4), dz: +(s.z - b.z).toFixed(4) };
  });
  writeFileSync(pairsFile, JSON.stringify({ buildings: B, spawners }, null, 1));
  console.log('wrote', pairsFile, spawners.length, 'pairs');
} else if (mode === '--apply') {
  const pairs = JSON.parse(readFileSync(pairsFile, 'utf8'));
  const moves = new Map(JSON.parse(readFileSync(a, 'utf8')).map((m) => [m.node, m]));
  const out = [];
  for (const p of pairs.spawners) {
    const bm = moves.get(p.building);
    const base = bm ?? pairs.buildings[p.building];
    if (!base) continue;
    out.push({ node: p.node, x: +(base.x + p.dx).toFixed(4), y: +(base.y + p.dy).toFixed(4), z: +(base.z + p.dz).toFixed(4) });
  }
  writeFileSync(b, JSON.stringify(out));
  console.log('wrote', b, out.length, 'spawner moves;', moves.size, 'building moves applied');
} else {
  console.error('usage: --build <level> | --apply <level> <building-moves.json> <out.json>');
  process.exit(1);
}
