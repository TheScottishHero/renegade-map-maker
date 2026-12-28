// ddb-classes.mjs - decode vehicle (and later other game-object) definitions from objects.ddb.
// Pattern (verified on spawners): a 0x00100101 wrapper holds the class chunk (game-object def chunk, e.g. 0x40129
// for Vehicle) with its name chunk inside, and, as a SIBLING, the class variables chunk = class parent ID + 1.
// Field numbers come from the enums in sourcecode\Code\Combat\<class>.cpp (sequential from the enum start).
// Usage: node ddb-classes.mjs <objects.ddb> [--class vehicle] [--csv out.csv]

import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const file = args[0];
if (!file) { console.error('usage: node ddb-classes.mjs <objects.ddb> [--class vehicle] [--csv out.csv]'); process.exit(1); }
const cls = args.includes('--class') ? args[args.indexOf('--class') + 1] : 'vehicle';
const csvIdx = args.indexOf('--csv');
const csvOut = csvIdx >= 0 ? args[csvIdx + 1] : null;
const buf = readFileSync(file);

// Per class: game-object definition chunk, class parent ID (its CHUNKID_DEF_PARENT), and field numbers.
const CLASSES = {
  building: {
    defChunk: 0x00040134,       // CHUNKID_GAME_OBJECT_DEF_BUILDING
    varsChunk: 207011031,       // CHUNKID_DEF_PARENT (207011030) + 1   (building.cpp)
    maxDepth: 1,
    fields: {
      1: ['mesh_prefix', 's'], 2: ['mct_skin', 's'], 3: ['building_type', 'i32'], 4: ['legacy_building_team', 'i32'],
      5: ['gdi_damage_report_id', 'u32'], 6: ['nod_damage_report_id', 'u32'],
      7: ['gdi_destroy_report_id', 'u32'], 8: ['nod_destroy_report_id', 'u32'],
    },
  },
  soldier: {
    defChunk: 0x0004010f,       // CHUNKID_GAME_OBJECT_DEF_SOLDIER
    varsChunk: 909991657,       // CHUNKID_DEF_PARENT (909991656) + 1   (soldier.cpp)
    maxDepth: 1,                // deeper matches pick up another class's chunk with the same ID (checked: depth 1 gives plausible values)
    fields: {
      1: ['turn_rate', 'f32'], 2: ['jump_velocity', 'f32'], 3: ['skeleton_height', 'f32'], 4: ['skeleton_width', 'f32'],
      5: ['use_innate_behavior', 'b'], 6: ['innate_aggressiveness', 'f32'], 7: ['innate_take_cover_prob', 'f32'],
      10: ['first_person_hands', 's'], 12: ['use_innate_conversations', 'b'], 13: ['innate_is_stationary', 'b'],
      14: ['orator_type', 'i32'], 15: ['human_anim_override_def_id', 'u32'], 16: ['death_sound_preset', 'u32'],
      17: ['human_loiter_collection_def_id', 'u32'],
    },
  },
  vehicle: {
    defChunk: 0x00040129,       // CHUNKID_GAME_OBJECT_DEF_VEHICLE
    varsChunk: 930991657,       // CHUNKID_DEF_PARENT (930991656) + 1
    fields: {
      1: ['type', 'i32'], 2: ['type_name', 's'], 3: ['fire0_anim', 's'], 4: ['fire1_anim', 's'], 5: ['profile', 's'],
      6: ['weapon_turn_trans', 'f32x4'], 8: ['emitter_name', 's'], 9: ['emitter_offset', 'f32x3'],
      10: ['emitter2_name', 's'], 11: ['emitter2_offset', 'f32x3'], 18: ['phys_id', 'u32'],
      19: ['turn_radius', 'f32'], 20: ['occupants_visible', 'b'], 23: ['engine_start_sound', 'u32'],
      24: ['engine_run_sound', 'u32'], 25: ['engine_stop_sound', 'u32'], 26: ['engine_off_sound', 'u32'],
      27: ['sight_down_muzzle', 'b'], 28: ['aim_2d', 'b'], 29: ['squish_velocity', 'f32'],
      30: ['engine_max_pitch_factor', 'f32'], 31: ['vehicle_name_id', 'u32'], 32: ['num_seats', 'i32'],
      33: ['gdi_damage_report_id', 'u32'], 34: ['nod_damage_report_id', 'u32'],
      35: ['gdi_destroy_report_id', 'u32'], 36: ['nod_destroy_report_id', 'u32'],
    },
  },
};
const C = CLASSES[cls];
if (!C) { console.error('unknown class ' + cls + '; known: ' + Object.keys(CLASSES).join(', ')); process.exit(2); }

const names = new Map(); // instance id -> name for every definition (to resolve references)

function kidsOf(start, end) {
  const out = []; let k = start;
  while (k + 8 <= end) {
    const t = buf.readUInt32LE(k), r = buf.readUInt32LE(k + 4), s = r & 0x7fffffff, c = (r & 0x80000000) !== 0;
    out.push({ type: t, start: k + 8, end: k + 8 + s, container: c }); k += 8 + s;
  }
  return out;
}
function nameOf(start, end) {
  let q = start, name = null, id = null;
  while (q + 2 <= end) {
    const m = buf.readUInt8(q), sz = buf.readUInt8(q + 1);
    if (q + 2 + sz > end) break;
    if (m === 0x01 && sz === 4) id = buf.readUInt32LE(q + 2);
    if (m === 0x03) name = buf.toString('latin1', q + 2, q + 2 + sz).replace(/\0+$/, '');
    q += 2 + sz;
  }
  return { name, id };
}
// First non-container chunk of the given type anywhere in [start, end).
function findType(start, end, type, maxDepth = 99) {
  for (const k of kidsOf(start, end)) {
    if (k.type === type && !k.container) return k;
    if (k.container && maxDepth > 0) { const f = findType(k.start, k.end, type, maxDepth - 1); if (f) return f; }
  }
  return null;
}
function decode(start, end) {
  const out = {};
  let q = start;
  while (q + 2 <= end) {
    const m = buf.readUInt8(q), sz = buf.readUInt8(q + 1);
    if (q + 2 + sz > end) { out._error = 'micro-chunk overrun'; break; }
    const d = q + 2;
    const f = C.fields[m];
    if (f) {
      const [key, t] = f;
      let v;
      if (t === 'i32') v = buf.readInt32LE(d);
      else if (t === 'u32') v = buf.readUInt32LE(d);
      else if (t === 'f32') v = buf.readFloatLE(d);
      else if (t === 'b') v = (sz >= 4 ? buf.readInt32LE(d) : buf.readUInt8(d)) !== 0;
      else if (t === 's') v = buf.toString('latin1', d, d + sz).replace(/\0+$/, '');
      else if (t === 'f32x3') v = [0, 4, 8].map(o => buf.readFloatLE(d + o).toFixed(2)).join(' ');
      else if (t === 'f32x4') v = [0, 4, 8, 12].map(o => buf.readFloatLE(d + o).toFixed(2)).join(' ');
      out[key] = v;
    } else out['micro_' + m] = sz <= 4 ? (sz === 4 ? buf.readUInt32LE(d) : buf.readUInt8(d)) : `${sz} bytes`;
    q += 2 + sz;
  }
  return out;
}

const rows = [];
function walk(start, end) {
  let p = start;
  while (p + 8 <= end) {
    const t = buf.readUInt32LE(p), r = buf.readUInt32LE(p + 4), s = r & 0x7fffffff, c = (r & 0x80000000) !== 0;
    const ds = p + 8, de = ds + s;
    if (de > end) return;
    // Vehicle structure (verified): the definition chunk 0x40129 holds the name chunk 0x100 and a wrapper that
    // contains the variables chunk (parent ID + 1) somewhere below it. Search the whole subtree for it.
    if (t === C.defChunk && c) {
      // the name is in the first 0x100 variables chunk of the subtree that carries micro-chunk 0x03
      let n = { name: null, id: null };
      (function findName(s, e) {
        for (const k of kidsOf(s, e)) {
          if (n.name) return;
          if (k.type === 0x100 && !k.container) { const x = nameOf(k.start, k.end); if (x.name) n = x; }
          else if (k.container) findName(k.start, k.end);
        }
      })(ds, de);
      if (n.name) names.set(n.id, n.name);
      const vars = findType(ds, de, C.varsChunk, C.maxDepth ?? 99);
      rows.push({ name: n.name, id: n.id, fields: vars ? decode(vars.start, vars.end) : null });
    }
    if (c) walk(ds, de);
    p = de;
  }
}
walk(0, buf.length);

const withVars = rows.filter(r => r.fields);
console.log(`${cls} definitions: ${rows.length}, with variables: ${withVars.length}`);
for (const r of withVars.slice(0, 8)) console.log(`${r.name} (#${r.id}): ${JSON.stringify(r.fields)}`);
if (csvOut) {
  const keys = [...new Set(withVars.flatMap(r => Object.keys(r.fields)))].sort();
  const lines = [['name', 'id', ...keys].join(',')];
  for (const r of withVars) lines.push([r.name, r.id, ...keys.map(k => { const v = r.fields[k]; return v === undefined ? '' : '"' + String(v).replace(/"/g, '""') + '"'; })].join(','));
  writeFileSync(csvOut, lines.join('\n') + '\n', 'utf8');
  console.log('wrote ' + csvOut);
}
