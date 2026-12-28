import { KIT_ROOT } from './kit-root.mjs';
// structure-kits.mjs - turn the stock maps' structure meshes into reusable KITS (a bunker, a crystal cluster, a lamp, a tunnel section ...).
// A kit = meshes of one group (name prefix) that sit within 14 m of each other in one stock map. For each kit we record its box, triangle count and
// textures, and whether every texture exists in the game's own archive ("portable"): portable kits can be dropped into any new map.
// Output: game-data/catalog/structure-kits.json (full) and structure-kits-summary.csv.
// Library: loadKits(), extractKitMeshes(kit) -> [{ buf, name }] raw MESH chunks ready for placeMeshMatrix.   CLI: node structure-kits.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { listMeshes } from './w3d-move.mjs';

const T = (KIT_ROOT + '/tools');
const A = T + '/game-data/Archive/always/';
const STOCK = T + '/map-system/stock';
const MAPS = ['C&C_Under', 'C&C_Canyon', 'C&C_City', 'C&C_Complex', 'C&C_Field', 'C&C_Hourglass', 'C&C_Islands', 'C&C_Mesa', 'C&C_Volcano', 'C&C_Walls'];
export const terrainFile = (map) => {
  if (map === 'C&C_Under') return A + 'mp_under.w3d';
  const dir = join(STOCK, map);
  const f = readdirSync(dir).filter((n) => /\.w3d$/i.test(n) && !/_emis|airfix|_add|vis\.w3d|^(gd_|mgrep|mnrep|o_)/i.test(n));
  return join(dir, f.map((n) => [n, readFileSync(join(dir, n)).length]).sort((a, b) => b[1] - a[1])[0][0]);
};
const TERRAINISH = /^(GRND|GROUND|TER|TERRAIN|TERTBX|FLOOR|VISFLOOR|VIS|V|MESH|HIDE|SADA|HOLE|TOP|MID|BASE)$/i;
const BUILDING = /^(MGREF|MNREF|MGWEP|MGBAR|MNATR|MNHND|MGPWR|MNPWR|MNOBL|MGAGD)$/i;
const groupOf = (name) => { const m = name.match(/^([A-Za-z]+)/); return m ? m[1].toUpperCase() : '?'; };

function meshTextures(buf, m) {      // texture names inside one mesh container
  const out = new Set();
  (function walk(s, e) {
    let p = s;
    while (p + 8 <= e) {
      const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0;
      if (p + 8 + sz > e) break;
      if (t === 0x32 && !c) out.add(buf.toString('latin1', p + 8, p + 8 + sz).replace(/\0.*$/, '').toLowerCase());
      else if (c || [0x24, 0x25, 0x26, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48].includes(t)) walk(p + 8, p + 8 + sz);
      p += 8 + sz;
    }
  })(m.ds, m.de);
  return [...out];
}
function triCount(buf, m) { let n = 0; for (let p = m.ds; p + 8 <= m.de;) { const t = buf.readUInt32LE(p), sz = buf.readUInt32LE(p + 4) & 0x7fffffff; if (t === 0x20) n = sz / 32; p += 8 + sz; } return n; }

export function loadKits() { return JSON.parse(readFileSync(T + '/game-data/catalog/structure-kits.json', 'utf8')); }
export function extractKitMeshes(kit) {
  const buf = readFileSync(terrainFile(kit.map));
  const want = new Set(kit.meshes.map((m) => m.name + '|' + m.cx));
  return listMeshes(buf).filter((m) => want.has(m.name + '|' + +m.centre[0].toFixed(1))).map((m) => ({ name: m.name, buf: Buffer.from(buf.subarray(m.ds - 8, m.de)), centre: m.centre, min: m.min, max: m.max }));
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('structure-kits.mjs')) {
  const gameTex = new Set(readdirSync(A).filter((n) => /\.(dds|tga)$/i.test(n)).map((n) => n.replace(/\.(dds|tga)$/i, '').toLowerCase()));
  const kits = [];
  for (const map of MAPS) {
    const buf = readFileSync(terrainFile(map));
    const ms = listMeshes(buf).map((m) => ({ ...m, group: groupOf(m.name), tex: meshTextures(buf, m), tris: triCount(buf, m) }))
      .filter((m) => !TERRAINISH.test(m.group) && Math.max(...m.size) < 150 && m.tris > 0);
    const byGroup = {};
    for (const m of ms) (byGroup[m.group] = byGroup[m.group] || []).push(m);
    for (const [group, list] of Object.entries(byGroup)) {
      const parent = list.map((_, i) => i);                       // union-find on 14 m proximity of box centres
      const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (Math.hypot(list[i].centre[0] - list[j].centre[0], list[i].centre[1] - list[j].centre[1], (list[i].centre[2] - list[j].centre[2]) * 0.5) < 14 + (list[i].size[0] + list[j].size[0]) / 4) parent[find(i)] = find(j);
      const clusters = {};
      list.forEach((m, i) => (clusters[find(i)] = clusters[find(i)] || []).push(m));
      for (const c of Object.values(clusters)) {
        const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
        for (const m of c) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], m.min[a]); mx[a] = Math.max(mx[a], m.max[a]); }
        const tex = [...new Set(c.flatMap((m) => m.tex))].filter((t) => !/\+|_lm|\\\d+/.test(t)).map((t) => t.replace(/\.tga$/, ''));
        const missing = tex.filter((t) => !gameTex.has(t));
        kits.push({ id: `${map.replace('C&C_', '')}:${group}@${((mn[0] + mx[0]) / 2).toFixed(0)},${((mn[1] + mx[1]) / 2).toFixed(0)}`, map, group, type: BUILDING.test(group) ? 'building' : 'prop',
          meshes: c.map((m) => ({ name: m.name, cx: +m.centre[0].toFixed(1) })), mesh_count: c.length, triangles: c.reduce((s, m) => s + m.tris, 0),
          box: { min: mn.map((v) => +v.toFixed(1)), max: mx.map((v) => +v.toFixed(1)) }, size: mn.map((v, i) => +(mx[i] - v).toFixed(1)), textures: tex, missing_textures: missing, portable: missing.length === 0 });
      }
    }
  }
  writeFileSync(T + '/game-data/catalog/structure-kits.json', JSON.stringify(kits));
  const byGroup = {};
  for (const k of kits) { const g = (byGroup[k.group] = byGroup[k.group] || { n: 0, portable: 0, maps: new Set(), tris: [], size: [], tex: new Set(), type: k.type }); g.n++; if (k.portable) g.portable++; g.maps.add(k.map); g.tris.push(k.triangles); g.size.push(Math.max(k.size[0], k.size[1])); for (const t of k.textures) g.tex.add(t); }
  const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const lines = ['group,type,kits,portable_kits,maps,median_tris,median_footprint_m,textures'];
  for (const [g, v] of Object.entries(byGroup).sort((a, b) => b[1].n - a[1].n)) lines.push([g, v.type, v.n, v.portable, v.maps.size, med(v.tris), med(v.size).toFixed(0), [...v.tex].slice(0, 6).join(' ')].join(','));
  writeFileSync(T + '/game-data/catalog/structure-kits-summary.csv', lines.join('\n'));
  console.log(`${kits.length} kits (${kits.filter((k) => k.portable).length} portable) in ${Object.keys(byGroup).length} groups`);
  for (const l of lines.slice(0, 32)) console.log(l);
}
