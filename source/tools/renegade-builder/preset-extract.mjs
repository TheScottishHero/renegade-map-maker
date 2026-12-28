import { KIT_ROOT } from './kit-root.mjs';
// preset-extract.mjs - cut ONE building out of a stock map as a self-contained PRESET: everything the map stores for it, in all three layers,
// with positions made relative to the building record (the game's building object). A preset can later be pasted anywhere with one transform.
//   layer 1 terrain (.w3d): the shell meshes (model prefix, e.g. MNHND) and any other terrain mesh inside the shell box
//   layer 2 statics (.lsd): interior, VIS helpers, lights, damage aggregates, MCT, doors, pedestals ... (byte-exact records)
//   layer 3 dynamic (.ldd): the building record itself, purchase/script zones, spawners, sound/arrow objects ... anything whose stored position is inside the box
// Usage: node preset-extract.mjs [C&C_Under] [Hand_of_Nod] [margin_m=6]
// Output: game-data/presets/<map>/<type>/ manifest.json, report.md, terrain/*.bin, statics/*.bin, dynamic/*.bin
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { terrainFile } from './structure-kits.mjs';

const T = (KIT_ROOT + '/tools');
const PREFIX = { GDI_Power_Plant: 'MGPWR', Nod_Power_Plant: 'MNPWR', GDI_Refinery: 'MGREF', Nod_Refinery: 'MNREF', GDI_Barracks: 'MGBAR', Hand_of_Nod: 'MNHND', GDI_War_Factory: 'MGWEP', Nod_Airstrip: 'MNATR', Nod_Obelisk: 'MNOBL', GDI_Advanced_Guard_Tower: 'MGAGD' };
const FREE = /^(MPDR_0|MPGDR_0|DSP_PEDISTAL|REF_TIB_DUMP|WEP#.*)$/i;
const [map = 'C&C_Under', type = 'Hand_of_Nod', marginArg = '6'] = process.argv.slice(2);
const margin = +marginArg, pre = PREFIX[type];
const dir = T + '/map-system/stock/' + map, base = map.toLowerCase();
const fileIn = (ext) => dir + '/' + readdirSync(dir).find((f) => f.toLowerCase().endsWith(ext));

function kidsOf(b, s, e) {
  const o = []; let p = s;
  while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, sz, c }); p += 8 + sz; }
  return o;
}
const hex = (n) => '0x' + n.toString(16);

// building record (origin of the preset)
const row = readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(','))
  .find((r) => r[0] === map.toUpperCase() && r[4] === 'mp_' + type);
if (!row) throw new Error('no building record for ' + type + ' in ' + map);
const O = [+row[6], +row[7], +row[8]];
const presetNames = {};
for (const l of readFileSync(T + '/game-data/catalog/presets-index.csv', 'utf8').split('\n').slice(1)) { const m = l.match(/^[^,]*,"([^"]*)",(\d+),([^,]*),([^,]*)/); if (m) presetNames[+m[2]] = { name: m[1], cls: m[4] }; }

// layer 1: terrain
const tbuf = readFileSync(terrainFile(map));
const meshes = listMeshes(tbuf);
const shell = meshes.filter((m) => m.name.toUpperCase().startsWith(pre));
const bmin = [0, 1, 2].map((a) => Math.min(...shell.map((m) => m.min[a])) - margin), bmax = [0, 1, 2].map((a) => Math.max(...shell.map((m) => m.max[a])) + margin);
const inBox = (p) => p.every((v, a) => v >= bmin[a] && v <= bmax[a]);
const terrain = meshes.filter((m) => m.name.toUpperCase().startsWith(pre) || (Math.max(...m.size) < 60 && inBox(m.centre)));

// layer 2: statics
const statics = readStatics(readFileSync(fileIn('.lsd'))).filter((s) => { const m = s.name.split('.')[0].toUpperCase(); const p = [s.t[3], s.t[7], s.t[11]]; return (m.startsWith(pre + '_') && Math.hypot(p[0] - O[0], p[1] - O[1]) < 120) || inBox(p); });
const CLS = { 0x20109: 'StaticPhys', 0x20a03: 'StaticAnimPhys (animated part)', 0x20a00: 'DoorPhys', 0x2010b: 'DecorationPhys/other' };

// layer 3: dynamic objects - any float triple inside the box
const ldd = readFileSync(fileIn('.ldd'));
const c461 = kidsOf(ldd, 0, ldd.length).find((k) => k.t === 0x3c51c461), c4 = kidsOf(ldd, c461.ds, c461.de).find((k) => k.t === 0x40000);
const ea6 = kidsOf(ldd, c4.ds, c4.de).find((k) => k.t === 0x36a82ea6), ea5 = kidsOf(ldd, ea6.ds, ea6.de).find((k) => k.t === 0x36a82ea5);
// physics list 0x3c51c461 > 0x20050 > 0x7001 > 0x890100 > 0x890101 entries: model name + 3x4 transform, keyed by pointer id (0x660055 micro 0).
// A game object links to its physics entry through a 4-byte pointer micro (for Simple objects: 0x364c9f2a micro 10).
const phys = new Map();
{
  const c20050 = kidsOf(ldd, c461.ds, c461.de).find((k) => k.t === 0x20050), c7001 = c20050 && kidsOf(ldd, c20050.ds, c20050.de).find((k) => k.t === 0x7001);
  const list = c7001 && kidsOf(ldd, c7001.ds, c7001.de).find((k) => k.t === 0x890100);
  for (const e of list ? kidsOf(ldd, list.ds, list.de) : []) {
    let ptr = null, name = null, t = null;
    (function w(k) { if (k.c || ![0x660055, 0x555040].includes(k.t)) { if (k.c) for (const c of kidsOf(ldd, k.ds, k.de)) w(c); return; } let q = k.ds; while (q + 2 <= k.de) { const id = ldd[q], len = ldd[q + 1]; if (k.t === 0x660055 && id === 0 && len === 4) ptr = ldd.readUInt32LE(q + 2); if (k.t === 0x555040 && id === 1) name = ldd.toString('latin1', q + 2, q + 2 + len).replace(/\0.*$/, ''); if (k.t === 0x555040 && id === 2 && len === 48) t = Array.from({ length: 12 }, (_, j) => ldd.readFloatLE(q + 2 + j * 4)); q += 2 + len; } })(e);
    if (ptr && t) phys.set(ptr, { model: name, t, raw: Buffer.from(ldd.subarray(e.p, e.de)) });
  }
}
const allB = readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')).filter((r) => r[0] === map.toUpperCase() && !/SFX/.test(r[1])).map((r) => ({ type: r[4].replace('mp_', ''), pos: [+r[6], +r[7], +r[8]] }));
const nearestType = (p) => allB.reduce((a, b) => { const d = Math.hypot(b.pos[0] - p[0], b.pos[1] - p[1]); return !a || d < a.d ? { d, type: b.type } : a; }, null);
const micros4 = (r) => { const o = []; (function w(k) { if (k.c) { for (const c of kidsOf(ldd, k.ds, k.de)) w(c); return; } let q = k.ds; while (q + 2 <= k.de) { const id = ldd[q], len = ldd[q + 1]; if (q + 2 + len > k.de) break; if (len === 4) o.push(ldd.readUInt32LE(q + 2)); q += 2 + len; } })(r); return o; };
const dynamic = [];
for (const r of kidsOf(ldd, ea5.ds, ea5.de)) {
  const ph = micros4(r).map((v) => phys.get(v)).find(Boolean);
  if (ph) {
    let preset = null, node = null;
    (function w(k) { if (k.t === 0x364ca02f) { let q = k.ds; while (q + 2 <= k.de) { const id = ldd[q], len = ldd[q + 1]; if (id === 2 && len === 4) preset = ldd.readUInt32LE(q + 2); if (id === 3 && len === 4) node = ldd.readUInt32LE(q + 2); q += 2 + len; } } if (k.c) for (const c of kidsOf(ldd, k.ds, k.de)) w(c); })(r);
    const p = [ph.t[3], ph.t[7], ph.t[11]], nb = nearestType(p);
    if (inBox(p) || (nb && nb.type === type && nb.d < 45)) { dynamic.push({ cls: hex(r.t), preset, preset_name: presetNames[preset]?.name || null, node, model: ph.model, pos_rel: p.map((v, i) => +(v - O[i]).toFixed(3)), rotation: [0, 1, 2, 4, 5, 6, 8, 9, 10].map((i) => +ph.t[i].toFixed(4)), pos_layout: 'physics entry', size: 8 + r.sz, raw: Buffer.from(ldd.subarray(r.p, r.de)), phys_raw: ph.raw }); continue; }
    continue;
  }
  let preset = null, node = null;
  (function w(k) { if (k.t === 0x364ca02f) { let q = k.ds; while (q + 2 <= k.de) { const id = ldd[q], len = ldd[q + 1]; if (id === 2 && len === 4) preset = ldd.readUInt32LE(q + 2); if (id === 3 && len === 4) node = ldd.readUInt32LE(q + 2); q += 2 + len; } } if (k.c) for (const c of kidsOf(ldd, k.ds, k.de)) w(c); })(r);
  let hit = null;
  for (const [stride, first, kind] of [[16, 12, 'matrix 3x4'], [4, 0, 'xyz']]) for (let q = r.ds; q + first + 2 * stride + 4 <= r.de && !hit; q += 1) { const p = [0, 1, 2].map((i) => ldd.readFloatLE(q + first + i * stride)); if (p.every(Number.isFinite) && inBox(p) && p.some((v) => Math.abs(v) > 0.5)) hit = { off: q + first - r.p, p, kind }; }
  if (hit) dynamic.push({ cls: hex(r.t), preset, preset_name: presetNames[preset]?.name || null, node, pos_rel: hit.p.map((v, i) => +(v - O[i]).toFixed(3)), pos_offset_in_record: hit.off, pos_layout: hit.kind, size: 8 + r.sz, raw: Buffer.from(ldd.subarray(r.p, r.de)) });
}

// write
const out = T + '/game-data/presets/' + map.replace('C&C_', '') + '/' + type;
for (const d of ['terrain', 'statics', 'dynamic']) mkdirSync(out + '/' + d, { recursive: true });
const rel = (p) => p.map((v, i) => +(v - O[i]).toFixed(3));
const manifest = {
  preset: type, source_map: map, origin_building_record: O, box_rel: { min: rel(bmin), max: rel(bmax) }, margin_m: margin,
  note: 'All positions are relative to the building record. Raw chunks are byte-exact copies from the stock map; pasting needs: move by transform, fresh ids (cloneRaw / ldd-add-zones logic).',
  terrain: terrain.map((m, i) => { const f = `terrain/${i}_${m.name.replace(/[^\w#^-]/g, '_')}.bin`; writeFileSync(out + '/' + f, tbuf.subarray(m.ds - 8, m.de)); return { name: m.name, file: f, centre_rel: rel(m.centre), size: m.size.map((v) => +v.toFixed(2)), shell: m.name.toUpperCase().startsWith(pre) }; }),
  statics: statics.map((s, i) => { const f = `statics/${i}_${s.name.replace(/[^\w#^.-]/g, '_')}.bin`; writeFileSync(out + '/' + f, s.raw); return { name: s.name, class: CLS[s.cls] || hex(s.cls), file: f, pos_rel: rel([s.t[3], s.t[7], s.t[11]]), rotation: [s.t[0], s.t[1], s.t[2], s.t[4], s.t[5], s.t[6], s.t[8], s.t[9], s.t[10]].map((v) => +v.toFixed(4)), transform_offset_in_record: s.tRel }; }),
  dynamic: dynamic.map((d, i) => { const f = `dynamic/${i}_${d.cls}_${d.preset}.bin`; writeFileSync(out + '/' + f, d.raw); const { raw, phys_raw, ...rest } = d; let pf = null; if (phys_raw) { pf = f.replace('.bin', '_phys.bin'); writeFileSync(out + '/' + pf, phys_raw); } return { ...rest, file: f, phys_file: pf }; }),
};
writeFileSync(out + '/manifest.json', JSON.stringify(manifest, null, 1));

// report
const L = [`# Preset: ${type} (from ${map})`, '', `Building record at ${O.join(', ')}. Box (relative) ${manifest.box_rel.min.join(', ')} to ${manifest.box_rel.max.join(', ')}.`, '',
  `## Layer 1 terrain meshes: ${terrain.length} (${manifest.terrain.filter((t) => t.shell).length} shell)`, ...manifest.terrain.map((t) => `- ${t.name}${t.shell ? '' : ' (other, inside box)'} at ${t.centre_rel.join(', ')}`), '',
  `## Layer 2 static objects: ${statics.length}`, ...Object.entries(manifest.statics.reduce((a, s) => ((a[s.class] = a[s.class] || []).push(s.name.split('.')[0]), a), {})).map(([c, l]) => `- ${c}: ${l.length} - ${[...new Set(l)].join(', ')}`), '',
  `## Layer 3 dynamic objects: ${dynamic.length}`, ...Object.entries(manifest.dynamic.reduce((a, d) => { const k = `${d.cls} ${d.preset_name || 'preset ' + d.preset}`; a[k] = (a[k] || 0) + 1; return a; }, {})).map(([k, n]) => `- ${k}: ${n}`)];
writeFileSync(out + '/report.md', L.join('\n'));
console.log(L.join('\n'));
