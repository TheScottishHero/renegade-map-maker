import { KIT_ROOT } from './kit-root.mjs';
// mission-objects.mjs - what is inside the single-player missions (M00-M13) that we can reuse, TAGGED (22 Nov).
// For every mission (tools/game-data/mixes/M*__Data): static objects (.lsd: models, doors, lights, decorations) and dynamic objects
// (.ldd: preset name via presets-index.csv, game class, model via the physics list, position). Each kind is tagged:
// keycard, door, door-switch, powerup-weapon, powerup-health, powerup-other, vehicle, soldier/spawner, building, script-zone, effect,
// light, sound, tree/plant, decoration, other.  Keycards: Level_01/02/03_Keycard = green / yellow / red (security levels 1-3); doors that
// need them are DoorPhys statics whose preset sets the lock level (the same door logic our building doors use).
// Writes game-data/catalog/mission-objects.json and prints a summary.  Usage: node mission-objects.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { readStatics } from './lsd-statics-survey.mjs';
const T = (KIT_ROOT + '/tools'), MX = T + '/game-data/mixes/', A = T + '/game-data/Archive/always/';
const kidsOf = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, sz, c }); p += 8 + sz; } return o; };
const presets = {}; for (const l of readFileSync(T + '/game-data/catalog/presets-index.csv', 'latin1').split('\n').slice(1)) { const m = l.match(/^([^,]*),"([^"]*)",(\d+),([^,]*),([^,]*)/); if (m) presets[+m[3]] = { tag: m[1], name: m[2], cls: m[5] }; }
const tag = (n, cls) => { const s = (n || '').toLowerCase();
  if (/keycard|key_card|keycrd/.test(s)) return 'keycard'; if (/doorswitch|key_switch|swipe/.test(s)) return 'door-switch'; if (/door/.test(s)) return 'door';
  if (/^pow|powerup/.test(s) || cls === 'PowerUp') return /health|armor|armour/.test(s) ? 'powerup-health' : /weap|gun|rifle|launcher|ammo|_pistol|shotgun|chaingun|sniper|grenade|flame|c4|beacon/.test(s) ? 'powerup-weapon' : 'powerup-other';
  if (/spawn|soldier|commando|^nod_|^gdi_|minigunner|officer|engineer|civ|scientist|mutant|visceroid/.test(s) && !/vehicle|v_/.test(s)) return 'soldier/spawner';
  if (/vehicle|^v_|tank|apc|buggy|humvee|orca|apache|harvester|transport|chinook|mrls|artillery|bike|stealth/.test(s)) return 'vehicle';
  if (/zone|trigger|script|objective/.test(s)) return 'script-zone'; if (/^e_|smoke|fire|flame|spark|steam|explo|emit/.test(s)) return 'effect';
  if (/light|lamp|lite/.test(s)) return 'light'; if (/sound|snd|twiddler|music/.test(s)) return 'sound';
  if (/tree|pine|palm|bush|potplant|grass|shrub|(?<!power_?)plant/.test(s)) return 'tree/plant'; if (/^m[gn](pwr|ref|bar|hnd|wep|atr|obl|agd)|building|bldg/.test(s)) return 'building';
  if (/^dsp_|crate|barrel|box|sign|desk|chair|table|computer|monitor|rack|fence|sandbag|wreck|debris|rock/.test(s)) return 'decoration'; return 'other'; };
const out = {}; const add = (k, e) => { const r = (out[k] ||= { key: k, tag: e.tag, layer: e.layer, preset: e.preset ?? null, cls: e.cls ?? null, model: e.model ?? null, in_archive: e.model ? existsSync(A + e.model.toLowerCase() + '.w3d') : null, count: 0, missions: {}, example: null });
  r.count++; r.missions[e.mission] = (r.missions[e.mission] || 0) + 1; if (!r.example) r.example = { mission: e.mission, at: e.at }; };
for (const dir of readdirSync(MX).filter((n) => /^M\d/.test(n))) {
  const m = dir.replace('__Data', ''), files = readdirSync(MX + dir); const lsd = files.find((f) => /\.lsd$/i.test(f)), ldd = files.find((f) => /\.ldd$/i.test(f));
  if (lsd) { try { for (const s of readStatics(readFileSync(MX + dir + '/' + lsd))) { const model = s.name.split('.')[0]; if (s.name.includes('.')) continue; add('static:' + model.toLowerCase(), { tag: tag(model), layer: 'static', model, mission: m, at: [s.t[3], s.t[7], s.t[11]].map((v) => +v.toFixed(1)) }); } } catch (e) { console.log(m, 'lsd', e.message); } }
  if (!ldd) continue; const b = readFileSync(MX + dir + '/' + ldd);
  const c461 = kidsOf(b, 0, b.length).find((k) => k.t === 0x3c51c461); if (!c461) continue; const c4 = kidsOf(b, c461.ds, c461.de).find((k) => k.t === 0x40000); const ea6 = c4 && kidsOf(b, c4.ds, c4.de).find((k) => k.t === 0x36a82ea6), ea5 = ea6 && kidsOf(b, ea6.ds, ea6.de).find((k) => k.t === 0x36a82ea5); if (!ea5) continue;
  const phys = new Map(); { const c20050 = kidsOf(b, c461.ds, c461.de).find((k) => k.t === 0x20050), c7001 = c20050 && kidsOf(b, c20050.ds, c20050.de).find((k) => k.t === 0x7001), list = c7001 && kidsOf(b, c7001.ds, c7001.de).find((k) => k.t === 0x890100);
    for (const e of list ? kidsOf(b, list.ds, list.de) : []) { let ptr = null, name = null, t = null; (function w(k) { if (k.c) { for (const c of kidsOf(b, k.ds, k.de)) w(c); return; } if (![0x660055, 0x555040].includes(k.t)) return; let q = k.ds; while (q + 2 <= k.de) { const id = b[q], len = b[q + 1]; if (k.t === 0x660055 && id === 0 && len === 4) ptr = b.readUInt32LE(q + 2); if (k.t === 0x555040 && id === 1) name = b.toString('latin1', q + 2, q + 2 + len).replace(/\0.*$/, ''); if (k.t === 0x555040 && id === 2 && len === 48) t = Array.from({ length: 12 }, (_, j) => b.readFloatLE(q + 2 + j * 4)); q += 2 + len; } })(e); if (ptr && t) phys.set(ptr, { model: name, t }); } }
  const m4 = (r) => { const o = []; (function w(k) { if (k.c) { for (const c of kidsOf(b, k.ds, k.de)) w(c); return; } let q = k.ds; while (q + 2 <= k.de) { const len = b[q + 1]; if (q + 2 + len > k.de) break; if (len === 4) o.push(b.readUInt32LE(q + 2)); q += 2 + len; } })(r); return o; };
  for (const r of kidsOf(b, ea5.ds, ea5.de)) { let preset = null; (function w(k) { if (k.t === 0x364ca02f) { let q = k.ds; while (q + 2 <= k.de) { const id = b[q], len = b[q + 1]; if (id === 2 && len === 4) preset = b.readUInt32LE(q + 2); q += 2 + len; } } if (k.c) for (const c of kidsOf(b, k.ds, k.de)) w(c); })(r);
    const ph = m4(r).map((v) => phys.get(v)).find(Boolean), P = presets[preset] || {}, name = P.name || 'preset ' + preset;
    add('dynamic:' + name, { tag: tag(name + ' ' + (ph?.model || ''), P.cls), layer: 'dynamic', preset, cls: P.cls || '0x' + r.t.toString(16), model: ph?.model, mission: m, at: ph ? [ph.t[3], ph.t[7], ph.t[11]].map((v) => +v.toFixed(1)) : null }); }
}
const list = Object.values(out).sort((a, b) => a.tag.localeCompare(b.tag) || b.count - a.count);
writeFileSync(T + '/game-data/catalog/mission-objects.json', JSON.stringify(list, null, 1));
const by = {}; for (const e of list) (by[e.tag] ||= []).push(e);
for (const [k, v] of Object.entries(by)) console.log(`\n## ${k} (${v.length} kinds, ${v.reduce((s, e) => s + e.count, 0)} placed)\n` + v.slice(0, 25).map((e) => `- ${e.key.replace(/^(static|dynamic):/, '')} [${e.layer}${e.cls ? ' ' + e.cls : ''}${e.model ? ', model ' + e.model : ''}] x${e.count} in ${Object.keys(e.missions).join('/')}`).join('\n'));
console.log(`\n${list.length} kinds -> game-data/catalog/mission-objects.json`);
