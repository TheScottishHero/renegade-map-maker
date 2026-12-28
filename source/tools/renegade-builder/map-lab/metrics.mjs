// The one list of what we measure, what it means and how to use it. Every script that reads measurements imports this.
// Run: node metrics.mjs doc (writes METRICS.md)    node metrics.mjs check <map> (compare a map's props with the usual values)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const L = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../updateforclaude/research/map-lessons');

export const PROP_FIELDS = {
  size: ['m {w,l,h}', 'model bounding box', 'only place where it fits: width under the room width, height under the headroom'],
  where: ['text', 'outdoors / under cover / indoors / tunnel or underground', 'keep indoor models indoors and trees outdoors'],
  headroomM: ['m or null', 'distance to the first surface overhead (null = open sky)', 'must exceed the model height'],
  wallM: ['m or null', 'nearest steep surface at chest height within 10 m', 'low value = placed against a wall or cliff'],
  sidesClosed: ['0-8', 'directions with a wall within 10 m', '5 or more with a roof counts as indoors'],
  widthM: ['m or null', 'narrowest wall-to-wall distance through the spot (up to 25 m each way)', 'leave room to pass; vehicles need more than infantry'],
  viewM: ['m, capped 50', 'longest clear line at eye height', 'long view = needs cover; short view = already sheltered'],
  aboveMapMiddleM: ['m', 'height against the middle ground level', 'high or low ground'],
  floorGapM: ['m or null', 'model origin minus the surface below', 'far from the usual value = floating or sunk'],
  slopeDeg: ['degrees or null', 'slope of the surface below', 'do not put upright objects on steeper ground than usual'],
  groundTexture: ['name or null', 'texture of the surface below', 'which ground the object belongs on'],
  groundMaterialStatus: ['text', 'supporting-surface and catalogue coverage category', 'coverage'],
  groundTextureSource: ['object or null', 'shared name or map-local packaged texture', 'provenance'],
  groundMaterialInference: ['object or null', 'unverified vision material with model', 'review only'],
  groundMaterial: ['text or null', 'material of that texture from the game catalogue', 'theme matching'],
  groupSize: ['count', 'props in the same 6 m group', 'size of kit to copy'],
  nearestPropM: ['m or null', 'distance to the closest other prop', 'spacing inside a group; avoid overlap'],
  propsWithin8m: ['count', 'other props within 8 m', 'single object or part of a cluster'],
  toBaseM: ['m or null', 'distance to the nearer base centre', 'base dressing or field dressing'],
  baseTeam: ['GDI / Nod / null', 'which base is nearer', 'team styling and balance between sides'],
  offRouteM: ['m or null', 'distance from the straight line between the bases (not the real path)', 'near the line = likely combat cover'],
  alongRoutePct: ['0-100 or null', 'position along that line, 0 = GDI end, 100 = Nod end', 'check both halves get similar cover'],
};
export const MAP_FIELDS = {
  heightRangeM: ['m', 'spread of ground height (2nd to 98th percent)', 'flat or hilly'],
  extentM: ['m {x,y}', 'size of the level geometry', 'compare map scale'],
  baseGround: ['object', 'per-team sampled elevation, sample counts and missing footprints', 'coverage of base ground'],
  baseHeightDifferenceM: ['m or null', 'absolute difference between adequately sampled team ground heights', 'base elevation comparison'],
  baseApartM: ['m or null', 'distance between base centres', 'travel time; ours is far longer than the HD maps'],
  props: ['count', 'props measured', 'density'],
  indoorPct: ['percent', 'props roofed or indoors', 'how much of the dressing is inside'],
  sidePropRatio: ['0-1 or null', 'smaller team side props divided by larger', '1 = even dressing, low = one side bare'],
};
const BASE_KEYS = new Set(['map', 'model', 'x', 'y', 'z', 'yaw', 'kind', 'stock', 'theme', 'team', 'group', 'turned', 'against', 'baseM', 'metresToBase', 'turn']);
export const undocumented = (row, fields = PROP_FIELDS) => Object.keys(row).filter((k) => !(k in fields) && !BASE_KEYS.has(k));

const q = (a, f) => (a.length ? +[...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(2) : null);
const nums = (rows, k) => rows.map((r) => r[k]).filter((v) => typeof v === 'number');
// the usual values for each model, from other people's maps only, 5 or more placements
export function norms(rows) {
  const by = {}; for (const r of rows) if (!r.map.startsWith('ours')) (by[r.model] ??= []).push(r);
  const out = {};
  for (const [model, a] of Object.entries(by)) {
    if (a.length < 5) continue;
    const share = (k) => { const n = {}; for (const r of a) if (r[k] != null) n[r[k]] = (n[r[k]] || 0) + 1; return Object.fromEntries(Object.entries(n).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([v, c]) => [v, Math.round((100 * c) / a.length)])); };
    const range = (k) => ({ low: q(nums(a, k), 0.1), mid: q(nums(a, k), 0.5), high: q(nums(a, k), 0.9) });
    out[model] = { placed: a.length, maps: new Set(a.map((r) => r.map)).size, size: a.find((r) => r.size)?.size ?? null, where: share('where'), groundMaterial: share('groundMaterial'), floorGapM: range('floorGapM'), slopeDeg: range('slopeDeg'), wallM: range('wallM'), nearestPropM: range('nearestPropM'), toBaseM: range('toBaseM') };
  }
  return out;
}
// why one placement is unlike how others use that model; [] = nothing odd
export function check(row, n) {
  const out = [];
  if (row.size && row.headroomM !== null && row.headroomM !== undefined && row.size.h > row.headroomM + 0.5) out.push(`taller (${row.size.h} m) than the headroom (${row.headroomM} m)`);
  if (!n || n.maps < 2) return out; // one map is one maker's habit, not a usual value
  if (row.groundMaterial && Object.keys(n.groundMaterial ?? {}).length && !(row.groundMaterial in n.groundMaterial)) out.push('unusual ground material: ' + row.groundMaterial);
  if (row.where && !(row.where in n.where)) out.push(`others never use it ${row.where}`);
  if (typeof row.floorGapM === 'number' && n.floorGapM.mid !== null && (row.floorGapM > n.floorGapM.high + 1 || row.floorGapM < n.floorGapM.low - 1)) out.push(`floor gap ${row.floorGapM} m, usually ${n.floorGapM.mid} m (floating or sunk)`);
  if (typeof row.slopeDeg === 'number' && n.slopeDeg.high !== null && row.slopeDeg > n.slopeDeg.high + 15) out.push(`on a ${row.slopeDeg} degree slope, usually under ${n.slopeDeg.high}`);
  return out;
}
export const readRows = (f = path.join(L, 'dataset-props-measured.jsonl')) => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
export const readModelNorms = () => JSON.parse(fs.readFileSync(path.join(L, 'model-norms.json'), 'utf8'));
export const ownBreakdown = map => {
  if (!/^ours_[a-z0-9_-]+$/.test(map)) throw Error('expected a lowercase ours_<name> map');
  return path.join(L, '..', 'map-breakdowns', map);
};
export function checkMap(map, rows = readRows(), n = norms(rows)) {
  const mine = rows.filter((r) => r.map === map);
  const flagged = mine.map((r) => ({ model: r.model, x: r.x, y: r.y, z: r.z, problems: check(r, n[r.model]) })).filter((r) => r.problems.length);
  return { map, props: mine.length, compared: mine.filter((r) => n[r.model]?.maps >= 2).length, flagged };
}
export function doc() {
  const table = (f) => `| field | unit | what it is | how to use it |\n|---|---|---|---|\n${Object.entries(f).map(([k, v]) => `| ${k} | ${v.join(' | ')} |`).join('\n')}`;
  return `# What we measure\n\nMade by tools/map-lab/metrics.mjs; change it there. Measured from level files, not play-tested.\nData: dataset-props-measured.jsonl (one line per prop), map-measures.json, model-norms.json (usual values per model).\nCheck a map: node tools/map-lab/metrics.mjs check <map> (warnings, not failures).\n\n## Per prop\n${table(PROP_FIELDS)}\n\n## Per map\n${table(MAP_FIELDS)}\n`;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, map] = process.argv.slice(2);
  if (cmd === 'doc') { fs.writeFileSync(path.join(L, 'METRICS.md'), doc()); console.log('METRICS.md written'); }
  else if (cmd === 'check') {
    const name = map || 'ours_mb-labfps';
    if (!/^[a-z0-9_-]+$/.test(name)) throw Error('invalid map name');
    const dir = name.startsWith('ours_') ? ownBreakdown(name) : null;
    const measured = dir && fs.existsSync(path.join(dir, 'dataset-props-measured.jsonl'));
    const r = measured ? checkMap(name, readRows(path.join(dir, 'dataset-props-measured.jsonl')), readModelNorms()) : checkMap(name);
    fs.writeFileSync(path.join(measured ? dir : L, 'fit-' + r.map + '.json'), JSON.stringify(r, null, 1));
    const why = {}; for (const f of r.flagged) for (const p of f.problems) { const k = p.replace(/-?[\d.]+/g, 'N'); why[k] = (why[k] || 0) + 1; }
    console.log(JSON.stringify({ map: r.map, props: r.props, compared: r.compared, flagged: r.flagged.length, why }));
  } else console.log('usage: node metrics.mjs doc | check <map>');
}
