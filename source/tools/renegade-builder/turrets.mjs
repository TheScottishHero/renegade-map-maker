// turrets.mjs (3 Dec 2026, the owner: more base towers; GDI needs its own, "there is one in Glacier Flying").
// Design: "turrets": [[x, y]...] on the west (GDI) half; each gets a Nod twin mirrored in x.
// The two tower presets (which stock object, its height, model files, scripts to leave off) are in tower-presets.json.
import { readFileSync } from 'node:fs';
import { pasteDynamic } from './ldd-paste-dynamic.mjs';

const STOCK = (map, file) => new URL(`../map-system/stock/${map}/${file}`, import.meta.url);
export const KIND = JSON.parse(readFileSync(new URL('./tower-presets.json', import.meta.url), 'utf8'));
const NODE_BASE = { GDI: 1780001, NOD: 1790001 }, PTR_BASE = { GDI: 282000000, NOD: 286000000 };
const VARIABLES = 207011214;      // DamageableGameObj variables chunk; micro 1 = team (GDI 1, Nod 0)

// design.turret_teams (optional): only these teams get their towers
// an entry [x, y] gives a GDI tower at (x, y) and a Nod twin at (-x, y); an entry [x, y, 'GDI'] gives one GDI tower only (7 Dec: equal defence counts per side)
export const turretList = (d) => (d?.turrets ?? []).flatMap(([x, y, only]) => only ? [{ team: only, at: [x, y] }] : [{ team: 'GDI', at: [x, y] }, { team: 'NOD', at: [-x, y] }])
  .filter((t) => d.turret_teams?.includes(t.team) ?? true);
export const towerFiles = (d) => [...new Set(turretList(d).map((t) => t.team))]
  .flatMap((team) => KIND[team].model_files.map((name) => ({ name, data: readFileSync(STOCK(KIND[team].map, name)) })));

function kids(b, s, e) {
  const o = [];
  for (let p = s; p + 8 <= e;) {
    const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff;
    if (p + 8 + sz > e) break;
    o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 });
    p += 8 + sz;
  }
  return o;
}
function micro(b, k, chunk, id) {
  if (k.c) { for (const c of kids(b, k.ds, k.de)) { const hit = micro(b, c, chunk, id); if (hit !== null) return hit; } return null; }
  if (k.t !== chunk) return null;
  for (let q = k.ds; q + 2 <= k.de; q += 2 + b[q + 1]) if (b[q] === id && b[q + 1] === 4) return q + 2;
  return null;
}
export function teamOf(b, node) {
  let list = { ds: 0, de: b.length };
  for (const id of [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]) list = kids(b, list.ds, list.de).find((x) => x.t === id);
  for (const r of kids(b, list.ds, list.de)) {
    const n = micro(b, r, 0x364ca02f, 3);
    if (n !== null && b.readUInt32LE(n) === node) { const at = micro(b, r, VARIABLES, 1); return at === null ? null : b.readInt32LE(at); }
  }
  return null;
}

// list: [{ team: 'GDI' | 'NOD', pos: [x, y, ground z] }]
// first: free numbers for a map that may have towers of ours already
export function addTurrets(lddBuf, list, log = () => {}, first = {}) {
  let data = lddBuf, objects = 0, scripts = 0;
  const nodes = new Array(list.length);
  for (const [team, kind] of Object.entries(KIND)) {
    const mine = list.map((t, i) => ({ t, i })).filter(({ t }) => t.team === team);
    if (!mine.length) continue;
    const items = mine.map(({ t }) => ({ node: kind.node, pos: [t.pos[0], t.pos[1], t.pos[2] + kind.height], rot: kind.rotation }));
    const r = pasteDynamic(data, readFileSync(STOCK(kind.map, kind.file)), items, log, { ptrBase: first[team]?.ptr ?? PTR_BASE[team], nodeBase: first[team]?.node ?? NODE_BASE[team], ownScripts: true, dropScripts: kind.drop_scripts });
    if (r.objects !== mine.length) throw new Error(`${team} tower could not be copied`);
    data = r.data; objects += r.objects; scripts += r.scripts;
    mine.forEach(({ i }, k) => { nodes[i] = (first[team]?.node ?? NODE_BASE[team]) + k; });
  }
  return { data, objects, scripts, nodes };
}
