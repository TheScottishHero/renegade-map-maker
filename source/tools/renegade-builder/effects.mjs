// effects.mjs (27 Dec 2026, the owner: "use the flame and smoke we have from crash tanks", "see what we can use, lighting and stuff"): the game's own
// fire, smoke, spark and steam effects. readEffect() reads one of its files; particlesOf() works out where its puffs are at one moment, so a picture
// can show them (look.mjs); FIRES says which of them light the ground round them (network-map.mjs).
// A picture is one still moment and near the game's look, not exactly it. No collision: nobody is ever stopped by an effect.
import { crystalLights } from './crystal-glow.mjs';
import { WORK_GLOW } from './cool-works-2.mjs';
import { TOWN_GLOW } from './cool-town-2.mjs';
import { WONDER_GLOW } from './cool-wonders-2.mjs';
import { WORK_GLOW_3 } from './cool-works-3.mjs';
import { TOWN_GLOW_3 } from './cool-town-3.mjs';
import { WONDER_GLOW_3 } from './cool-wonders-3.mjs';
import { HOME_GLOW } from './cool-homes.mjs';
import { GATE_GLOW, FRONT_LAMPS } from './cool-gates.mjs';
import { TANK_GLOW } from './cool-tanks.mjs';
import { CITY_GLOW } from './cool-city.mjs';
import { SHOP_GLOW } from './cool-shops.mjs';
import { SHOP_GLOW_2 } from './cool-shops-2.mjs';
import { SHOP_GLOW_3 } from './cool-shops-3.mjs';
import { SHOP_GLOW_4 } from './cool-shops-4.mjs';
import { RECIPE_GLOW } from './furniture.mjs';
import { CENTRE_GLOW } from './cool-centre.mjs';
import { AVENUE_GLOW } from './cool-avenue.mjs';
import { LAND_GLOW } from './cool-lands.mjs';
import { SCIENCE_GLOW } from './cool-science.mjs';
import { RUIN_GLOW } from './cool-ruins.mjs';
import { WATER_GLOW } from './cool-water.mjs';
import { HOME_GLOW_2 } from './cool-homes-2.mjs';
import { SILO_GLOW } from './cool-silos.mjs';
import { TELEPAD_GLOW } from './cool-telepad.mjs';
import { baseName } from './finishes.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isReal, realSize } from './real-pieces.mjs';

// A flame must sit IN or ON the thing that burns: loose flames on open ground looked like floating bits (the owner, 27 Dec: "floating stuff that
// shouldn't be there"). effectFaults() checks that.
// what each is for. Only these are placed by the map maker
// 27 Dec: e_perm_steam looked like lasting steam by its name. It is the puff of a bullet that hits a steam pipe (surfaceeffects.ini): 9 puffs and gone. `most` in
// the file says it: 0 lasts for ever, anything else is a one-off. effectFaults() refuses those now
export const EFFECTS = {
  e_19_fire5: 'a thick fire that licks round its own place: a burning engine, a fuel spill',
  e_19_smoke1: 'slow smoke, up to 10 m high and widening: over anything that burned', e_19_fire2: 'a low flame, about 2 m: a wreck', e_sparks2: 'blue-white sparks that fall: a cut cable, a torn hull', e_whitesmoke1: 'thick white mist, 3 m: the foot of a waterfall, a cooling tower', e_dsp_steam: 'a small wisp of steam that lasts: a valve, a cooking pot', e_dsp_fire: 'a small flame, 0.5 m: a torch, a stove, a bowl',
  'e_tib_low-mist': 'green mist along the ground: only over Tiberium', 'e_volc-smoke': 'a wide column of smoke: only a volcano',
};
// the light a fire throws: colour, how far (m) and how strong
export const FIRES = { e_dsp_fire: { colour: [1, 0.6, 0.25], reach: 5, power: 0.5 }, e_19_fire2: { colour: [1, 0.56, 0.2], reach: 9, power: 0.7 }, e_19_fire5: { colour: [1, 0.55, 0.2], reach: 13, power: 0.9 }, cht_fire: { colour: [1, 0.58, 0.22], reach: 10, power: 0.7 } };

const DIRS = ['always', 'Always2', 'always3'].map((d) => fileURLToPath(new URL('../game-data/Archive/' + d + '/', import.meta.url)));
const known = new Map();
export function readEffect(name) {
  const id = name.toLowerCase(); if (known.has(id)) return known.get(id);
  const file = DIRS.map((d) => d + id + '.w3d').find(existsSync); let e = null;
  if (file) {
    const b = readFileSync(file), F = (a, n) => Array.from({ length: n }, (_, i) => b.readFloatLE(a + i * 4));
    (function walk(p, end) {
      while (p + 8 <= end) {
        const t = b.readUInt32LE(p), n = b.readUInt32LE(p + 4) & 0x7fffffff, a = p + 8;
        if (t === 0x500) { e = {}; walk(a, a + n); }
        else if (e && t === 0x503) Object.assign(e, { texture: b.toString('latin1', a, a + 260).split('\0')[0], life: b.readFloatLE(a + 268), rate: b.readFloatLE(a + 272), most: b.readFloatLE(a + 276), speed: F(a + 300, 3), pull: F(a + 312, 3) });
        else if (e && t === 0x504) Object.assign(e, { burst: b.readUInt32LE(a), born: { kind: b.readUInt32LE(a + 4), size: F(a + 8, 3) }, stray: F(a + 40, 3), out: b.readFloatLE(a + 68), over: b[a + 79], from: b[a + 83], grid: 2 ** b.readUInt32LE(a + 96) });
        else if (e && t === 0x505) {
          const [c, o, s] = [0, 4, 8].map((k) => b.readUInt32LE(a + k)); let q = a + 40; const keys = (count, read) => Array.from({ length: count }, () => { const k = [b.readFloatLE(q), read(q + 4)]; q += 8; return k; });
          e.colour = keys(c, (i) => [b[i], b[i + 1], b[i + 2]].map((v) => v / 255)); e.alpha = keys(o, (i) => b.readFloatLE(i)); e.size = keys(s, (i) => b.readFloatLE(i));
        } else if (e && t === 0x50b) { const count = b.readUInt32LE(a); e.frame = []; for (let i = 0; i <= count && 16 + i * 8 + 8 <= n + 8; i++) e.frame.push(i ? F(a + 16 + (i - 1) * 8 + 0, 2) : [0, b.readFloatLE(a + 20)]); }
        p = a + n;
      }
    })(0, b.length);
  }
  known.set(id, e); return e;
}
const along = (keys, t, zero) => {
  if (!keys?.length) return zero; let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++;
  const a = keys[i], b = keys[i + 1]; if (!b) return a[1]; const s = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1)));
  return Array.isArray(a[1]) ? a[1].map((v, k) => v + (b[1][k] - v) * s) : a[1] + (b[1] - a[1]) * s;
};
export function particlesOf(name, at, yaw = 0) {
  const e = readEffect(name); if (!e) return [];
  let seed = Math.abs(Math.round(at[0] * 73 + at[1] * 179 + at[2] * 37)) + 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const gap = 1 / Math.max(e.rate, 0.1), n = Math.min(120, Math.floor(e.life / gap)), c = Math.cos(yaw), s = Math.sin(yaw), out = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < Math.min(4, e.burst); k++) {
    const t = (i + 0.5) * gap, d = [rnd(), rnd(), rnd()], r = e.born.kind === 0 ? e.born.size : e.born.kind === 1 ? [e.born.size[0], e.born.size[0], e.born.size[0]] : [e.born.size[0], e.born.size[0], 0], from = d.map((v, j) => v * r[j]), len = Math.hypot(...from) || 1;
    const p = from.map((v, j) => v + (e.speed[j] + (e.out * v) / len + rnd() * e.stray[j]) * t + 0.5 * e.pull[j] * t * t);
    out.push({ p: [at[0] + p[0] * c - p[1] * s, at[1] + p[0] * s + p[1] * c, at[2] + p[2]], size: along(e.size, t, 1), colour: along(e.colour, t, [1, 1, 1]), a: Math.max(0, along(e.alpha, t, 1)), frame: Math.round(along(e.frame, t, 0)), grid: e.grid, over: e.over, from: e.from, texture: e.texture.toLowerCase() });
  }
  return out;
}
// the picture tool calls this when everything solid is drawn: puffs are drawn far to near, behind whatever stands in front of them
export function drawParticles(list, { W, H, F, cam, f, r, u, depth, img, texture }) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const q of list.map((x) => ({ ...x, d: x.p.map((v, i) => v - cam[i]) })).map((x) => ({ ...x, z: dot(x.d, f) })).filter((x) => x.z > 0.4).sort((a, b) => b.z - a.z)) {
    const im = texture(q.texture); if (!im) continue; const cx = W / 2 + F * dot(q.d, r) / q.z, cy = H / 2 - F * dot(q.d, u) / q.z, R = F * q.size / 2 / q.z, cell = im.w / q.grid, fx = q.frame % q.grid, fy = Math.floor(q.frame / q.grid) % q.grid, step = im.rgb.length / (im.w * im.h);
    for (let y = Math.max(0, Math.ceil(cy - R)); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, Math.ceil(cx - R)); x <= Math.min(W - 1, cx + R); x++) {
      if (depth[y * W + x] > 1 / q.z) continue;
      const px = Math.min(im.w - 1, Math.floor((fx + (x - cx + R) / (2 * R + 0.001)) * cell)), py = Math.min(im.h - 1, Math.floor((fy + (y - cy + R) / (2 * R + 0.001)) * cell)), o = (py * im.w + px) * step, i = (y * W + x) * 3;
      const al = (im.alpha ? im.alpha[py * im.w + px] / 255 : 1) * q.a;
      for (let j = 0; j < 3; j++) { const s = im.rgb[o + j] / 255 * q.colour[j] * (q.from === 2 ? 1 : q.a), b = img[i + j] / 255, v = q.over === 1 ? b + s * (q.from === 2 ? al : 1) : q.over === 3 ? s + b * (1 - s) : b * (1 - al) + s * al; img[i + j] = Math.max(0, Math.min(255, v * 255)); }
    }
  }
}

// e_ref_fire is not for us: its flames start up to 6 m from its middle, so they burn on the bare grass round a camp fire (seen 27 Dec)
// ---- on every map: what burns, smokes or steams, and what throws light. Offsets are in the piece's own frame (x along it, front to -y)
export const ON_PIECES = {
  ...SILO_GLOW.effects,
  ...HOME_GLOW_2.effects,
  ...WATER_GLOW.effects,
  ...RUIN_GLOW.effects,
  ...SCIENCE_GLOW.effects,
  ...LAND_GLOW.effects,
  ...CITY_GLOW.effects,
  ...WORK_GLOW.effects, ...TOWN_GLOW.effects, ...WONDER_GLOW.effects, ...WORK_GLOW_3.effects, ...TOWN_GLOW_3.effects, ...WONDER_GLOW_3.effects, ...TANK_GLOW.effects,
  'rl-campfire': [['e_19_fire2', 0, 0, 0.22]], 'rl-meteor': [['e_19_smoke1', 0, 0, 2.6]], 'rl-heliwreck': [['e_19_smoke1', -0.3, 0, 2], ['e_19_fire2', 0.7, 0.3, 1.2]], 'rl-jetwreck': [['e_19_smoke1', -1.2, -0.2, 0.4]], 'rl-turretoff': [['e_19_smoke1', 0.3, 0.1, 1.2]], 'rl-borer': [['e_whitesmoke1', 3.1, 0, 3]], 'rl-tibpump': [['e_dsp_steam', 1.3, 0, 3.4]], 'rl-piperack': [['e_dsp_steam', 2.7, 0, 5.1]], 'rl-cooler': [['e_dsp_steam', 1.1, 0, 2.7]], 'rl-genset': [['e_dsp_steam', 1, 0.3, 2.25]], 'rl-pumphouse': [['e_dsp_steam', 1.2, 0, 3]],
};
export const ON_WRECKS = [['e_19_fire2', 0.7, 0, 1.3], ['e_19_smoke1', -0.5, 0.3, 1.5]];   // a burnt-out tank or truck
const MOST = 14;   // on each side of the map: every one costs the player's computer a little
export const FUMES = { dsp_tibmachine: 'dsp_tibtank', dsp_tib_basin: 'dsp_tibvat', dsp_torture: 'dsp_tibvat', dsp_torture1: 'dsp_tibvat', dsp_co2tank: 'dsp_oxygentank', 'dsp_f-tank': 'dsp_oxygentank', 'dsp_l-tank': 'dsp_oxygentank' };   // stock things that smoke, steam or give off gas, and what stands in for them under a roof of earth
export const isEffect = (model) => /^e_/i.test(model ?? '');
export const spin = (yaw, x, y) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x * c - y * s, x * s + y * c]; };
// where a piece's own 0,0,0 stands: it is placed by the middle of its outline and by its foot, but flames, steam and lamps are measured from its own zero
// (27 Dec, the owner: "campfires need to be on the logs": the fire stood half a metre beside them)
export const zero = (m) => { if (!isReal(m.model)) return { at: m.at, z: m.z }; const { lo, hi } = realSize(m.model), [dx, dy] = spin((m.yaw ?? 0) * Math.PI / 2, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2); return { at: [m.at[0] - dx, m.at[1] - dy], z: m.z - lo[2] }; };
// high(d, x, y): the ground (compose.mjs hands it over: terrain-field.mjs loads the land pictures, and those load this file)
export function addEffects(design, high = null) {
  const d = structuredClone(design), new_ = [], count = [0, 0]; 
  // the layout every map starts from still had smoke of a wreck that was taken away: only a landmark's own effects stay
  d.models = (d.models ?? []).filter((m) => !m.effect && (!isEffect(m.model) || m.landmark));
  // 31 Dec, the owner: "random smoke". The machine in the laboratory under the grass gives off gas, which rose through the roof and stood in the open like smoke
  // from nowhere. Under the ground the same place gets a thing without gas
  if (high) for (const m of d.models) if (FUMES[m.model?.toLowerCase()] && m.at && Number.isFinite(m.z) && m.z < high(d, ...m.at) - 1.5) m.model = FUMES[m.model.toLowerCase()];
  const put = (list, at, yaw, z) => { const side = at[0] <= 0 ? 0 : 1; for (const [model, x, y, up] of list) { if (count[side] >= MOST) return; count[side]++; const [dx, dy] = spin(yaw, x, y), h = +(z + up).toFixed(3); new_.push({ model, at: [+(at[0] + dx).toFixed(2), +(at[1] + dy).toFixed(2)], deg: 0, z: h, sink: 0, under: h, own_spot: true, effect: true }); } };
  count[0] = d.models.filter((m) => isEffect(m.model) && m.at?.[0] <= 0).length; count[1] = d.models.filter((m) => isEffect(m.model) && m.at?.[0] > 0).length;
  for (const m of d.models) if (/^vdx_/i.test(m.model) && Number.isFinite(m.z) && !d.models.some((q) => isEffect(q.model) && Math.hypot(q.at[0] - m.at[0], q.at[1] - m.at[1]) < 5)) put(ON_WRECKS, m.at, (m.deg ?? 0) * Math.PI / 180, m.z);
  for (const m of d.extra_models ?? []) if (ON_PIECES[baseName(m.model)] && m.at && Number.isFinite(m.z)) { const o = zero(m); put(ON_PIECES[baseName(m.model)], o.at, (m.yaw ?? 0) * Math.PI / 2, o.z); }
  d.models.push(...new_); return { design: d, added: new_.length };
}
// lamps burn at dusk and at night, a fire always. The light is painted into the ground and rock, so it costs nothing in the game
const WARM = [1, 0.86, 0.6], COLD = [0.86, 0.95, 1], HOUR = { day: [0, 0.4], dusk: [0.8, 0.95], night: [0.9, 1] };
export const isHot = (n) => /^rl-(meteor|heliwreck|jetwreck|turretoff)$/.test(n) || (ON_PIECES[n] ?? []).some(([e]) => /fire/.test(e));
export const LAMPS = { ...SILO_GLOW.lamps, ...TELEPAD_GLOW.lamps, ...HOME_GLOW_2.lamps, ...WATER_GLOW.lamps, ...RUIN_GLOW.lamps, ...SCIENCE_GLOW.lamps, ...LAND_GLOW.lamps, ...CITY_GLOW.lamps, ...SHOP_GLOW.lamps, ...SHOP_GLOW_2.lamps, ...SHOP_GLOW_3.lamps, ...SHOP_GLOW_4.lamps, ...RECIPE_GLOW.lamps, ...CENTRE_GLOW.lamps, ...AVENUE_GLOW.lamps, ...WORK_GLOW.lamps, ...TOWN_GLOW.lamps, ...WONDER_GLOW.lamps, ...WORK_GLOW_3.lamps, ...TOWN_GLOW_3.lamps, ...WONDER_GLOW_3.lamps, ...HOME_GLOW.lamps, ...GATE_GLOW.lamps, ...FRONT_LAMPS, ...TANK_GLOW.lamps, 'rl-searchlt': { x: 0, y: -7, z: 2.4, reach: 16, colour: COLD }, 'rl-lighthouse': { x: 0, y: 0, z: 9, reach: 30, colour: WARM }, 'rl-specimen': { x: 0, y: -1.4, z: 1.4, reach: 8, colour: [0.45, 1, 0.3] }, 'rl-tibpump': { x: 1.3, y: -1.6, z: 1.6, reach: 11, colour: [0.45, 1, 0.3] }, 'rl-meteor': { x: 0, y: 0, z: 1.6, reach: 13, colour: [1, 0.45, 0.15] }, 'rl-lightrail': { x: 0, y: -0.8, z: 0.8, reach: 8, colour: WARM }, 'rl-lamp': { x: 0, y: -1.9, z: 5, reach: 13, colour: WARM }, 'rl-flood': { x: 0, y: -6, z: 5, reach: 20, colour: COLD } };
export function lightsOf(d) {
  const [lamp, fire] = HOUR[d.look?.time ?? 'day'] ?? HOUR.day, out = [];
  for (const m of d.models ?? []) { const f = FIRES[m.model?.toLowerCase()]; if (f && m.at) out.push({ at: [m.at[0], m.at[1], m.z ?? null], colour: f.colour, reach: f.reach, power: f.power * fire }); }
  out.push(...crystalLights(d));
  // a place's own lights: always (Tiberium, a lit room) or only when the lamps burn
  for (const l of d.terrain?.network?.lights ?? []) if (l.always || lamp) for (const s of l.only ? [l.only === 'west' ? -Math.sign(l.at[0]) : Math.sign(l.at[0])] : l.at[0] === 0 ? [1] : [1, -1]) out.push({ at: [s * l.at[0], l.at[1], l.at[2] ?? null], colour: l.colour, reach: l.reach, power: (l.power ?? 1) * (l.always ? Math.max(0.5, lamp) : lamp) });
  if (lamp) for (const m of d.extra_models ?? []) { const l = LAMPS[baseName(m.model)]; if (l && m.at && Number.isFinite(m.z)) { const o = zero(m), [x, y] = spin((m.yaw ?? 0) * Math.PI / 2, l.x, l.y); out.push({ at: [o.at[0] + x, o.at[1] + y, o.z + l.z], colour: l.colour, reach: l.reach, power: lamp }); } }
  return out;
}
export function lighter(d) {
  const all = lightsOf(d), grid = new Map(), cell = 24; for (const l of all) for (let i = Math.floor((l.at[0] - l.reach) / cell); i <= (l.at[0] + l.reach) / cell; i++) for (let j = Math.floor((l.at[1] - l.reach) / cell); j <= (l.at[1] + l.reach) / cell; j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(l); }
  return (p, was) => { let c = was; for (const l of grid.get(Math.floor(p[0] / cell) + ',' + Math.floor(p[1] / cell)) ?? []) { const near = 1 - Math.hypot(p[0] - l.at[0], p[1] - l.at[1], l.at[2] === null ? 0 : p[2] - l.at[2]) / l.reach; if (near <= 0) continue; const k = Math.min(1, near * 1.5) ** 1.3 * l.power; c = c.map((v, j) => v + (l.colour[j] - v) * k * (l.colour[j] > v ? 1 : 0.6)); } return c; };
}

// every effect must belong to something: a landmark's own list, a piece or a wreck close by, and only kinds that are known here
export function effectFaults(d) {
  const things = [...(d.models ?? []).filter((m) => m.at && !isEffect(m.model)), ...(d.extra_models ?? []).filter((m) => m.at)], out = [];
  for (const m of (d.models ?? []).filter((q) => isEffect(q.model))) {
    if (!EFFECTS[m.model.toLowerCase()]) out.push(m.model + ' is not a known effect'); if (readEffect(m.model)?.most > 0) out.push(m.model + ' is a one-off puff: it is gone within a second'); if (m.landmark && !Number.isFinite(m.z)) out.push(m.model + ' has no height');
    // steam may also be the mist where a waterfall lands, and smoke may leave the chimney of a house
    const reach = { 'crashed-ship': 32, 'launch-pad': 32, temple: 24, castle: 26, reactor: 24, station: 24, 'radio-dish': 24, forge: 30, 'lake-house': 5, 'dam-lake': 12 }, near = (x, y, r) => Math.hypot(x - m.at[0], y - m.at[1]) < r;
    const mist = m.model === 'e_whitesmoke1' && [-1, 1].some((s) => (d.terrain?.network?.falls ?? []).some((f) => near(s * f.c[0], f.c[1] - 3, f.fall / 2 + 2)) || (d.terrain?.network?.valley?.curtains ?? []).some((f) => near(s * (f.x + f.out), f.y, f.w / 2 + 1)));
    // a long piece has its chimney far from its middle: its own effect may stand where its own list puts it, and nowhere else (27 Dec, the lime kiln)
    const own = (d.extra_models ?? []).some((t) => t.at && Number.isFinite(t.z) && (ON_PIECES[baseName(t.model)] ?? []).some(([e, x, y]) => { if (e !== m.model) return false; const o = zero(t), [dx, dy] = spin((t.yaw ?? 0) * Math.PI / 2, x, y); return near(o.at[0] + dx, o.at[1] + dy, 0.6); }));
    if (!mist && !own && !things.some((t) => near(t.at[0], t.at[1], reach[t.model] ?? 4))) out.push(m.model + ' at ' + m.at.map(Math.round) + ' belongs to nothing');
  }
  return out;
}
