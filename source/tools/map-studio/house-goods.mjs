// house-goods.mjs (31 Dec 2026, the owner: "they should be in buildings not on map. We need power ups in the houses we create for people to go see and pickup").
// ensureHouses: each half has at least one house people can walk into, not far from the middle. If a layout has none, both get the same one.
// addPowerups: things to pick up in the houses, as many and the same kinds on both halves. switchRooms: the rooms a console may stand in. Which places in a house are free: ../renegade-builder/indoors.mjs
import { rooms } from '../renegade-builder/indoors.mjs'; import { putReal, realBox } from '../renegade-builder/real-pieces.mjs'; import { heightAt } from '../renegade-builder/terrain-field.mjs'; import { openness } from '../renegade-builder/outline.mjs';
import { ground, inBase } from './teleporters.mjs';
export const RULE = { most: 4, each: 4, near: 125, tilt: 0.3, road: 3, open: 5, spare: 2.5, middle: 24, reach: 110 };   // most: pickups for each half, each: in one house. near: metres from the middle a house with a console may be
export const GOODS = ['MP_Health+100_Spawner', 'CnC_Spawner_Crate_Weapon', 'MP_Armor+100_Spawner', 'MP_Weapon_RepairGun_Spawner'];
export const HOUSE = { grass: ['rl-workshop', 'rl-bunkwood'], village: ['rl-workshop', 'rl-bunkwood'], city: ['rl-radio', 'rl-workshop'] }, HUT = ['rl-bunkarmy', 'rl-workshop'];
const OPEN = /-(tankgate|trebuchet|templestair|heatshield|avafence|hopperbelt|tramstop|platform|halfbuilt|bandstand|shipwreck|headframe|blastgate|loadarm|cartshed|lavoir|switchyard|borderpost|shelter|headframe)$/;   // a roof, but no house
export const houses = (d) => rooms(d, (x, y) => inBase(x, y, 6)).filter((r) => !OPEN.test(r.model) && r.spots.length > 2);
const away = (r) => Math.hypot(r.at[0] * 0.5, r.at[1]);
export const switchRooms = (d) => [-1, 1].map((s) => houses(d).filter((r) => r.side === s).sort((a, b) => away(a) - away(b)));
export function ensureHouses(design, look = 'grass') {
  const no = (why) => ({ design, report: { made: 0, why } }); if (!design.terrain?.network?.outline) return no('a map of streets has its own houses');
  if (switchRooms(design).every((l) => l[0] && away(l[0]) < RULE.near)) return no('');
  const d = structuredClone(design), g = ground(d), N = d.terrain.network, W = Math.min(RULE.reach, d.extent.x - 60), Y = Math.min(RULE.reach, d.extent.y - 40);
  for (const model of HOUSE[look] ?? HUT) { let best = null;
    for (let x = -W; x <= -RULE.middle; x += 4) for (let y = -Y; y <= Y; y += 4) for (const yaw of [1, 0, 2, 3]) {
      const price = Math.hypot(x * 0.5, y) + (yaw === 1 ? 0 : 3); if (best && price >= best.price) continue; const pair = [putReal(model, x, y, yaw, 0), putReal(model, -x, y, yaw % 2 ? 4 - yaw : yaw, 0)]; if (inBase(x, y, 14)) continue;
      const fits = pair.every((m) => { const b = realBox(m), c = [b[0] - RULE.spare, b[1] + RULE.spare, b[2] - RULE.spare, b[3] + RULE.spare], P = []; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) P.push([c[0] + (c[1] - c[0]) * i / 4, c[2] + (c[3] - c[2]) * j / 4]);
        if ([...g.shut, ...g.things].some((q) => q[0] < c[1] && q[1] > c[0] && q[2] < c[3] && q[3] > c[2]) || P.some((p) => openness(N.outline, ...p) < RULE.open || g.wet(...p) || g.field(...p))) return false; const h = P.map((p) => heightAt(d, ...p)), top = Math.max(...h); if (top - Math.min(...h) > RULE.tilt) return false;
        if (P.some((p) => Math.min(...[...g.roads, ...(m.at[0] > 0 ? g.more : [])].map((r) => Math.min(g.far(p, r), g.far([-p[0], p[1]], r))), ...g.drive.map((r) => g.far(p, r))) < RULE.road)) return false; m.z = +(m.z + top).toFixed(3); return true; });
      if (fits) best = { price, pair, x, y }; }
    if (best) { (d.extra_models ??= []).push(...best.pair.map((m) => ({ ...m, scene: 'house with stores' }))); for (const k of ['models', 'props']) d[k] = (d[k] ?? []).filter((m) => !m.at || m.landmark || m.under !== undefined || best.pair.every((p) => { const b = realBox(p); return m.at[0] < b[0] - 2 || m.at[0] > b[1] + 2 || m.at[1] < b[2] - 2 || m.at[1] > b[3] + 2; }));
      if (switchRooms(d).every((l) => l.length)) return { design: d, report: { made: 2, model, at: [best.x, best.y] } }; return no('the house has no room in it: ' + model); } }
  return no('no level ground for a house on both halves');
}
export function addPowerups(design) {
  const d = structuredClone(design), taken = [...(d.map_events ?? []).filter((p) => p.z !== undefined), ...(d.spawners ?? []).filter((s) => s.indoors)].map((p) => p.at);
  // round the houses in turn, the nearest to the middle first: one thing in each before any gets a second
  const lists = switchRooms(d).map((l) => { const out = []; for (let n = 0; n < RULE.each; n++) for (const r of l) { const s = r.spots.find((q) => [...taken, ...out.map((o) => o.at)].every((t) => Math.hypot(t[0] - q.at[0], t[1] - q.at[1]) > 1.4)); if (s) out.push({ at: s.at, z: s.z, house: r.model }); } return out; }), n = Math.min(RULE.most, ...lists.map((l) => l.length));
  if (!n) return { design, report: { made: 0, why: 'no house on both halves' } }; for (const l of lists) l.slice(0, n).forEach((s, i) => (d.spawners ??= []).push({ preset: GOODS[i], at: s.at, z: +(s.z + 0.3).toFixed(3), mirror: false, indoors: s.house }));
  return { design: d, report: { made: n, goods: GOODS.slice(0, n), houses: lists.map((l) => [...new Set(l.slice(0, n).map((s) => s.house))]) } };
}
