// ddb-spawners.mjs - decode every spawner definition in objects.ddb: delay, variation, max, primary flag,
// and the preset pool (names resolved from the definitions in the same file).
// Layout (sourcecode\Code\Combat\spawn.cpp): chunk 0x3c704876 (CHUNKID_DEF_PARENT) holds the definition
// name chunk and chunk 0x3c704877 (CHUNKID_DEF_VARIABLES) with micro-chunks, numbered from the enum:
//   1 DEFINITION_ID (repeated: the preset pool), 3 PLAYER_TYPE, 4 SPAWN_MAX, 5 SPAWN_DELAY (float),
//   8 SPAWN_DELAY_VARIATION (float), 9 IS_PRIMARY, 13 POST_EFFECT_SPAWN_DELAY (float), 14 SPECIAL_EFFECTS_OBJ_ID,
//   15 IS_SOLDIER_STARTUP, 16 GOTO_SPAWNER_POS, 17 TELEPORT_FIRST_SPAWN, 18 SCRIPT_NAME, 19 SCRIPT_PARAMETERS,
//   20 STARTS_DISABLED, 21 KILL_HIBERNATING_SPAWN, 22 GOTO_SPAWNER_POS_PRIORITY, 23 APPLY_SPAWN_MATERIAL_EFFECT,
//   24 IS_MULTIPLAY_WEAPON_SPAWNER. (Enum values 2, 6, 7, 10, 11, 12 are retired "XXX" slots.)
// Usage: node ddb-spawners.mjs <objects.ddb> [--csv out.csv]

import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const file = args[0];
if (!file) { console.error('usage: node ddb-spawners.mjs <objects.ddb> [--csv out.csv]'); process.exit(1); }
const csvIdx = args.indexOf('--csv');
const csvOut = csvIdx >= 0 ? args[csvIdx + 1] : null;
const buf = readFileSync(file);
const SPAWN_PARENT = 0x3c704876, SPAWN_VARS = 0x3c704877, DEF_VARS = 0x00000100;

const names = new Map();          // instance id -> name, from every definition in the file
const spawners = [];              // { name, id, vars }

// Walk; a spawner's name chunk and variables chunk sit inside its SPAWN_PARENT container.
function walk(start, end) {
  let p = start;
  while (p + 8 <= end) {
    const type = buf.readUInt32LE(p);
    const raw = buf.readUInt32LE(p + 4);
    const size = raw & 0x7fffffff;
    const isC = (raw & 0x80000000) !== 0;
    const ds = p + 8, de = ds + size;
    if (de > end) return;
    if (type === DEF_VARS && !isC && size > 0) {
      let q = ds, id = null, name = null;
      while (q + 2 <= de) {
        const mid = buf.readUInt8(q), msz = buf.readUInt8(q + 1);
        if (q + 2 + msz > de) break;
        if (mid === 0x01 && msz === 4) id = buf.readUInt32LE(q + 2);
        if (mid === 0x03) name = buf.toString('latin1', q + 2, q + 2 + msz).replace(/\0+$/, '');
        q += 2 + msz;
      }
      if (name) names.set(id, name);
    }
    // Structure (verified on objects.ddb): wrapper 0x00100101 holds the spawn parent 0x3c704876 (with the
    // name chunk 0x100 inside it) and, as a SIBLING, the spawn variables chunk 0x3c704877.
    if (type === 0x00100101 && isC) {
      const kids = []; let k = ds;
      while (k + 8 <= de) {
        const kt = buf.readUInt32LE(k), kr = buf.readUInt32LE(k + 4), ks = kr & 0x7fffffff, kc = (kr & 0x80000000) !== 0;
        kids.push({ type: kt, start: k + 8, end: k + 8 + ks, container: kc });
        k += 8 + ks;
      }
      const parent = kids.find(c => c.type === SPAWN_PARENT && c.container);
      const vars = kids.find(c => c.type === SPAWN_VARS);
      if (parent && vars) {
        let name = null, id = null;
        // the name chunk sits inside the parent
        let pk = parent.start;
        while (pk + 8 <= parent.end) {
          const ct = buf.readUInt32LE(pk), cr = buf.readUInt32LE(pk + 4), cs = cr & 0x7fffffff;
          if (ct === DEF_VARS && (cr & 0x80000000) === 0) {
            let q = pk + 8; const qe = pk + 8 + cs;
            while (q + 2 <= qe) { const mid = buf.readUInt8(q), msz = buf.readUInt8(q + 1); if (mid === 0x01 && msz === 4) id = buf.readUInt32LE(q + 2); if (mid === 0x03) name = buf.toString('latin1', q + 2, q + 2 + msz).replace(/\0+$/, ''); q += 2 + msz; }
          }
          pk += 8 + cs;
        }
        spawners.push({ name, id, vars: { start: vars.start, end: vars.end } });
      }
    }
    if (isC) walk(ds, de);
    p = de;
  }
}
walk(0, buf.length);

const FIELDS = {
  3: ['player_type', 'u32'], 4: ['spawn_max', 'i32'], 5: ['spawn_delay', 'f32'], 8: ['spawn_delay_variation', 'f32'],
  9: ['is_primary', 'b'], 13: ['post_effect_spawn_delay', 'f32'], 14: ['special_effects_obj_id', 'u32'],
  15: ['is_soldier_startup', 'b'], 16: ['goto_spawner_pos', 'b'], 17: ['teleport_first_spawn', 'b'],
  18: ['script_name', 's'], 19: ['script_parameters', 's'], 20: ['starts_disabled', 'b'],
  21: ['kill_hibernating_spawn', 'b'], 22: ['goto_spawner_pos_priority', 'i32'], 23: ['apply_spawn_material_effect', 'b'],
  24: ['is_multiplay_weapon_spawner', 'b'],
};
function decode(v) {
  const out = { pool: [] };
  let q = v.start;
  while (q + 2 <= v.end) {
    const mid = buf.readUInt8(q), msz = buf.readUInt8(q + 1);
    if (q + 2 + msz > v.end) { out.error = `micro ${mid} overruns`; break; }
    const d = q + 2;
    if (mid === 1) out.pool.push(buf.readUInt32LE(d));
    else if (FIELDS[mid]) {
      const [key, t] = FIELDS[mid];
      let val;
      if (t === 'f32') val = buf.readFloatLE(d);
      else if (t === 'u32') val = buf.readUInt32LE(d);
      else if (t === 'i32') val = buf.readInt32LE(d);
      else if (t === 'b') val = msz >= 4 ? buf.readInt32LE(d) !== 0 : buf.readUInt8(d) !== 0;
      else if (t === 's') val = buf.toString('latin1', d, d + msz).replace(/\0+$/, '');
      out[key] = val;
    }
    q += 2 + msz;
  }
  return out;
}

const rows = spawners.map(s => {
  const d = decode(s.vars);
  return { name: s.name, id: s.id, ...d, pool_names: d.pool.map(i => names.get(i) ?? ('#' + i)) };
});
console.log(`spawner definitions: ${rows.length}   resolved preset names: ${names.size}`);
for (const r of rows.slice(0, 5)) console.log(`${r.name}: delay=${r.spawn_delay} var=${r.spawn_delay_variation} max=${r.spawn_max} primary=${r.is_primary} pool=[${r.pool_names.slice(0, 6).join(', ')}${r.pool_names.length > 6 ? ', ...' : ''}]`);
if (csvOut) {
  const cols = ['name', 'id', 'spawn_delay', 'spawn_delay_variation', 'spawn_max', 'player_type', 'is_primary', 'post_effect_spawn_delay', 'starts_disabled', 'pool_count', 'pool'];
  const lines = [cols.join(',')];
  for (const r of rows) lines.push([r.name ?? '', r.id ?? '', r.spawn_delay ?? '', r.spawn_delay_variation ?? '', r.spawn_max ?? '', r.player_type ?? '', r.is_primary ?? '', r.post_effect_spawn_delay ?? '', r.starts_disabled ?? '', r.pool.length, '"' + r.pool_names.join(' | ') + '"'].join(','));
  writeFileSync(csvOut, lines.join('\n') + '\n', 'utf8');
  console.log('wrote ' + csvOut);
}
