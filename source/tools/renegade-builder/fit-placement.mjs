import { KIT_ROOT } from './kit-root.mjs';
// fit-placement.mjs - learn how each building shell (enc_*.w3d numbered meshes) is placed in the stock maps:
//   tilt (some models are authored standing on an end and are turned 90 degrees about X), yaw, where the model origin sits
//   relative to the ground beneath it, and where the level's building RECORD sits relative to the model origin.
// Transform used (model -> map):  p' = Rz(yaw) * Tilt(p) + origin,   Tilt(none) = identity,  Tilt(x90): (x, y, z) -> (x, -z, y)
// Output: game-data/catalog/building-placement.json    Usage: node fit-placement.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { listMeshes } from './w3d-move.mjs';

const T = (KIT_ROOT + '/tools');
const A = T + '/game-data/Archive/always/';
const STOCK = T + '/map-system/stock';
const TYPES = { GDI_Power_Plant: 'gpwr', GDI_Refinery: 'gref', GDI_Barracks: 'gbar', GDI_War_Factory: 'gwep', GDI_Advanced_Guard_Tower: 'gagd', Nod_Power_Plant: 'npwr', Nod_Refinery: 'nref', Hand_of_Nod: 'nhnd', Nod_Airstrip: 'natr', Nod_Obelisk: 'nobl' };
const MAPS = ['C&C_Under', 'C&C_Canyon', 'C&C_City', 'C&C_Complex', 'C&C_Field', 'C&C_Hourglass', 'C&C_Islands', 'C&C_Mesa', 'C&C_Volcano', 'C&C_Walls'];
const BUILD = readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(','));
const TILT = [(x, y, z) => [x, y, z], (x, y, z) => [x, -z, y], (x, y, z) => [x, z, -y]];
const YAW = [(x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x]];
const med = (a) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];

function terrainFile(map) {
  if (map === 'C&C_Under') return A + 'mp_under.w3d';
  const dir = join(STOCK, map);
  const f = readdirSync(dir).filter((n) => /\.w3d$/i.test(n) && !/_emis|airfix|_add|vis\.w3d|^(gd_|mgrep|mnrep|o_)/i.test(n));
  return join(dir, f.map((n) => [n, readFileSync(join(dir, n)).length]).sort((a, b) => b[1] - a[1])[0][0]);
}
function groundTris(file) {   // triangles of non-shell meshes
  const b = readFileSync(file), tris = [];
  (function walk(s, e, cur) {
    let p = s;
    while (p + 8 <= e) {
      const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0, ds = p + 8, de = ds + sz;
      if (de > e) break;
      if (t === 0 && c) { const m = { name: '', v: [], i: [] }; walk(ds, de, m); if (!/\^/.test(m.name) && !/^(MG|MN)[A-Z]{2,4}/i.test(m.name)) for (const [a, b2, c2] of m.i) if (m.v[a] && m.v[b2] && m.v[c2]) tris.push([...m.v[a], ...m.v[b2], ...m.v[c2]]); }
      else if (cur && t === 0x1f && !c) cur.name = b.toString('latin1', ds + 8, ds + 24).replace(/\0.*$/, '');
      else if (cur && t === 0x02 && !c) for (let q = ds; q + 12 <= de; q += 12) cur.v.push([b.readFloatLE(q), b.readFloatLE(q + 4), b.readFloatLE(q + 8)]);
      else if (cur && t === 0x20 && !c) for (let q = ds; q + 32 <= de; q += 32) cur.i.push([b.readUInt32LE(q), b.readUInt32LE(q + 4), b.readUInt32LE(q + 8)]);
      else if (c) walk(ds, de, cur);
      p = de;
    }
  })(0, b.length, null);
  return tris;
}
function surfaces(tris, x, y) {
  const out = [];
  for (const t of tris) {
    const d = (t[4] - t[7]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[1] - t[7]); if (Math.abs(d) < 1e-9) continue;
    const l1 = ((t[4] - t[7]) * (x - t[6]) + (t[6] - t[3]) * (y - t[7])) / d, l2 = ((t[7] - t[1]) * (x - t[6]) + (t[0] - t[6]) * (y - t[7])) / d, l3 = 1 - l1 - l2;
    if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) out.push(l1 * t[2] + l2 * t[5] + l3 * t[8]);
  }
  return out;
}

const result = {};
const cache = {};
for (const [type, enc] of Object.entries(TYPES)) {
  const shell = listMeshes(readFileSync(A + 'enc_' + enc + '.w3d')).filter((m) => /\^/.test(m.name) && !/LIFT|PAD/.test(m.name));
  const samples = [];
  for (const map of MAPS) {
    const rec = BUILD.find((r) => r[0].toUpperCase() === map.toUpperCase() && r[4] === 'mp_' + type);
    if (!rec) continue;
    const file = terrainFile(map); const mm = cache[file] || (cache[file] = listMeshes(readFileSync(file)));
    let best = null;
    for (let tilt = 0; tilt < TILT.length; tilt++) for (let yaw = 0; yaw < 4; yaw++) {
      const origins = [];
      for (const s of shell) {
        const tc = TILT[tilt](...s.centre), ts = TILT[tilt](...s.size).map(Math.abs);
        const size = yaw % 2 ? [ts[1], ts[0], ts[2]] : ts;
        const cand = mm.filter((m) => m.name === s.name && Math.abs(m.size[0] - size[0]) < 0.4 && Math.abs(m.size[1] - size[1]) < 0.4 && Math.abs(m.size[2] - size[2]) < 0.4);
        cand.sort((p, q) => Math.hypot(p.centre[0] - +rec[6], p.centre[1] - +rec[7]) - Math.hypot(q.centre[0] - +rec[6], q.centre[1] - +rec[7]));
        if (!cand.length) continue;
        const rc = YAW[yaw](tc[0], tc[1]);
        origins.push([cand[0].centre[0] - rc[0], cand[0].centre[1] - rc[1], cand[0].centre[2] - tc[2]]);
      }
      if (origins.length < 3) continue;
      let top = null;
      for (const c of origins) { const agree = origins.filter((v) => Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2]) < 0.6); if (!top || agree.length > top.length) top = agree; }
      if (top.length >= 3 && (!best || top.length > best.n)) best = { tilt, yaw, n: top.length, origin: [0, 1, 2].map((i) => med(top.map((v) => v[i]))) };
    }
    if (!best) continue;
    const d = [+rec[6] - best.origin[0], +rec[7] - best.origin[1]];
    const local = YAW[(4 - best.yaw) % 4](d[0], d[1]);
    const gt = cache[file + '#g'] || (cache[file + '#g'] = groundTris(file));
    // ground around the building: sample a ring just outside the footprint and take the surface nearest the record height (the pad is flat, so this is the floor level)
    let hx = 0, hy = 0; for (const sh of shell) { const tc = TILT[best.tilt](...sh.centre), ts = TILT[best.tilt](...sh.size).map(Math.abs); const sw = best.yaw % 2 ? [ts[1], ts[0]] : [ts[0], ts[1]]; const rc = YAW[best.yaw](tc[0], tc[1]); hx = Math.max(hx, Math.abs(rc[0]) + sw[0] / 2); hy = Math.max(hy, Math.abs(rc[1]) + sw[1] / 2); }
    const ring = []; for (let k = 0; k < 16; k++) { const ang = k * Math.PI / 8, px = best.origin[0] + (hx + 6) * Math.cos(ang), py = best.origin[1] + (hy + 6) * Math.sin(ang); const sf = surfaces(gt, px, py).filter((z) => Math.abs(z - +rec[8]) < 24).sort((p, q) => Math.abs(p - +rec[8]) - Math.abs(q - +rec[8])); if (sf.length) ring.push(sf[0]); }
    const groundZ = ring.length >= 4 ? med(ring) : null;
    samples.push({ map, tilt: best.tilt, yaw: best.yaw * 90, meshes: best.n, record_offset: [+local[0].toFixed(2), +local[1].toFixed(2), +(+rec[8] - best.origin[2]).toFixed(2)], origin_minus_ground: groundZ !== null ? +(best.origin[2] - groundZ).toFixed(2) : null, ring_points: ring.length });
  }
  const tiltVote = {}; for (const s of samples) tiltVote[s.tilt] = (tiltVote[s.tilt] || 0) + 1;
  const tilt = +Object.entries(tiltVote).sort((a, b) => b[1] - a[1])[0]?.[0];
  const use = samples.filter((s) => s.tilt === tilt);
  result[type] = { tilt: Number.isNaN(tilt) ? null : tilt, samples, record_offset: use.length ? [0, 1, 2].map((i) => +med(use.map((s) => s.record_offset[i])).toFixed(2)) : null, origin_minus_ground: use.filter((s) => s.origin_minus_ground !== null).length ? +med(use.filter((s) => s.origin_minus_ground !== null).map((s) => s.origin_minus_ground)).toFixed(2) : null };
  console.log(type.padEnd(26), `tilt ${result[type].tilt}`, `${use.length}/${samples.length} maps`, 'record offset', JSON.stringify(result[type].record_offset), 'origin above ground', result[type].origin_minus_ground, ' ', use.slice(0, 4).map((s) => `${s.map.slice(4)}@${s.yaw}:${s.record_offset}/${s.origin_minus_ground}`).join('  '));
}
writeFileSync(T + '/game-data/catalog/building-placement.json', JSON.stringify(result, null, 1));
