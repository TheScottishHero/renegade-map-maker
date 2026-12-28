import { KIT_ROOT } from './kit-root.mjs';
// fit-buildings.mjs - learn how a building's model (enc_*.w3d) is placed in a stock map relative to the building's record.
// For each stock map and each building node: find the enc file for the building type, match its meshes to the same-named meshes in
// the map terrain, and solve the yaw (0/90/180/270 degrees about the vertical axis) and the translation that map one onto the other.
// Then compute the building record's position relative to the model origin in the model's own frame ("local offset").
// If the local offsets agree across maps, a building can be placed anywhere with any yaw.
// Output: game-data/catalog/building-shell-fits.json and a printed table.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { listMeshes } from './w3d-move.mjs';

const ROOT = (KIT_ROOT + '/tools');
const ARCH = ROOT + '/game-data/Archive/always/';
const STOCK = ROOT + '/map-system/stock';
const NODES = ROOT + '/game-data/catalog/lvl-nodes/';
const OUT = ROOT + '/game-data/catalog/building-shell-fits.json';
const ENC = { GDI_Power_Plant: 'enc_gpwr', GDI_Barracks: 'enc_gbar', GDI_Refinery: 'enc_gref', GDI_War_Factory: 'enc_gwep', GDI_Advanced_Guard_Tower: 'enc_gagd',
  Nod_Power_Plant: 'enc_npwr', Hand_of_Nod: 'enc_nhnd', Nod_Refinery: 'enc_nref', Nod_Airstrip: 'enc_natr', Nod_Obelisk: 'enc_nobl' };
const YAW = { 0: (x, y) => [x, y], 90: (x, y) => [-y, x], 180: (x, y) => [-x, -y], 270: (x, y) => [y, -x] };
const parse = (l) => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') { q = !q; continue; } if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };

function terrainFor(map) {
  if (map === 'C&C_UNDER') return ARCH + 'mp_under.w3d';
  const dir = join(STOCK, map.replace('C&C_', 'C&C_').replace(/^C&C_([A-Z])([A-Z]*)$/, (m, a, b) => 'C&C_' + a + b.toLowerCase()));
  let files; try { files = readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.w3d') && !/_emis|airfix|_add|vis\.w3d/i.test(f)); } catch { return null; }
  const best = files.map((f) => [f, readFileSync(join(dir, f)).length]).sort((a, b) => b[1] - a[1])[0];
  return best ? join(dir, best[0]) : null;
}

const encMeshes = {};
const results = [];
for (const csv of readdirSync(NODES).filter((f) => /^C&C_[A-Z]+\.csv$/.test(f))) {
  const map = csv.replace('.csv', '');
  const tfile = terrainFor(map);
  if (!tfile) continue;
  const terrain = listMeshes(readFileSync(tfile));
  const rows = readFileSync(NODES + csv, 'utf8').trim().split('\n').slice(1).map(parse).filter((r) => r[2] === 'building');
  for (const r of rows) {
    const inst = r[3]; // e.g. mp_GDI_Power_Plant.1559647
    const type = Object.keys(ENC).find((k) => inst.includes(k));
    if (!type) continue;
    const encName = ENC[type];
    const enc = (encMeshes[encName] ||= listMeshes(readFileSync(ARCH + encName + '.w3d')));
    let best = null;
    for (const [yaw, fn] of Object.entries(YAW)) {
      const ds = [];
      for (const e of enc) {
        if (!/\^/.test(e.name) && !/^MG|^MN/.test(e.name)) continue;
        const cand = terrain.filter((t) => t.name === e.name);
        // sizes rotate with yaw: a quarter turn swaps x and y
        const [sx, sy] = (yaw === '90' || yaw === '270') ? [e.size[1], e.size[0]] : [e.size[0], e.size[1]];
        const t = cand.find((q) => Math.abs(q.size[0] - sx) < 1.5 && Math.abs(q.size[1] - sy) < 1.5 && Math.abs(q.size[2] - e.size[2]) < 1.5);
        if (!t) continue;
        const [rx, ry] = fn(e.centre[0], e.centre[1]);
        ds.push([t.centre[0] - rx, t.centre[1] - ry, t.centre[2] - e.centre[2]]);
      }
      if (ds.length < 2) continue;
      const spread = Math.max(...[0, 1, 2].map((a) => Math.max(...ds.map((d) => d[a])) - Math.min(...ds.map((d) => d[a]))));
      const mean = [0, 1, 2].map((a) => ds.reduce((s, d) => s + d[a], 0) / ds.length);
      if (!best || spread < best.spread) best = { yaw: +yaw, spread, delta: mean, matched: ds.length };
    }
    if (!best || best.spread > 1.5) { results.push({ map, type, fit: 'none' }); continue; }
    const node = [+r[6], +r[7], +r[8]];
    const wo = [node[0] - best.delta[0], node[1] - best.delta[1], node[2] - best.delta[2]];
    // back into the model's own frame: undo the yaw
    const inv = { 0: 0, 90: 270, 180: 180, 270: 90 }[best.yaw];
    const [lx, ly] = YAW[inv](wo[0], wo[1]);
    results.push({ map, type, enc: encName, yaw: best.yaw, spread: +best.spread.toFixed(2), matched: best.matched, origin: best.delta.map((v) => +v.toFixed(2)), node: node.map((v) => +v.toFixed(2)), local_offset: [+lx.toFixed(2), +ly.toFixed(2), +wo[2].toFixed(2)] });
  }
}
writeFileSync(OUT, JSON.stringify(results, null, 1));
console.log('map         building                  yaw  spread matched  local offset of the record from the model origin');
for (const r of results) console.log(`${r.map.padEnd(12)}${r.type.padEnd(26)}${r.fit ? 'no fit' : String(r.yaw).padStart(3) + '  ' + String(r.spread).padStart(5) + '  ' + String(r.matched).padStart(5) + '    ' + r.local_offset.join(', ')}`);
const byType = {};
for (const r of results) if (!r.fit) (byType[r.type] ||= []).push(r.local_offset);
console.log('\nlocal offset agreement by building type (spread across maps):');
for (const [t, arr] of Object.entries(byType)) { const sp = [0, 1, 2].map((a) => (Math.max(...arr.map((v) => v[a])) - Math.min(...arr.map((v) => v[a]))).toFixed(2)); console.log(`  ${t.padEnd(26)} ${arr.length} maps, spread ${sp.join(' ')}   typical ${arr[0].join(', ')}`); }
console.log('\nwrote', OUT);
