// infantry-map.mjs (29 Dec 2026, the owner: "things like infantry only which would be ref power plant and bar/hand")
// Each team has a Power Plant, a Refinery and a Barracks or Hand of Nod, with its two gun towers or turrets. No War Factory, no Airstrip, no Advanced Guard Tower, no Obelisk:
// nobody can buy a vehicle. The harvester still drives, because the Refinery lives from it; it comes from a spawner of our own (small-base.mjs says why).
import { GONE } from '../renegade-builder/small-base.mjs';
export const INFANTRY = /\b(?:infantry|soldiers?|troops|foot)[- ]only\b|\bonly (?:infantry|soldiers|troops)\b|\binfantry (?:map|game|match|fight|battle)\b|\b(?:no|without(?: any)?) (?:vehicles?|tanks?)\b(?! (?:tracks?|traps?|wrecks?|roads?))/i;
export const wantsInfantry = (wish) => INFANTRY.test(wish ?? '');
// a finished layout with full bases becomes one for infantry. The ground, the roads and the tunnels stay as they were tested
export function onFoot(design) {
  const d = structuredClone(design); if (d.base === 'small') return d;
  const yard = { GDI: d.pads.GDI_War_Factory, Nod: d.pads.Nod_Airstrip }; if (!yard.GDI || !yard.Nod) throw new Error('an infantry map is made from a layout with full bases');
  d.base = 'small'; d.vehicles = false; d.vehicleYards = yard;
  for (const k of GONE) { delete d.pads[k]; delete d.building_lift?.[k]; delete d.yaw?.[k]; delete d.harvester_via?.[k]; }
  // what served the War Factory has nothing to serve
  d.extra_models = (d.extra_models ?? []).filter((m) => m.serves !== 'War_Factory');
  for (const s of d.npc_spawners ?? []) if (GONE.includes(s.on)) s.on = s.on.startsWith('Nod') ? 'Nod_Refinery' : 'GDI_Refinery';
  // the harvesters start on the empty yard: it is level and the roads lead there
  d.spawners = [...(d.spawners ?? []), ...['GDI', 'Nod'].map((t) => ({ preset: `Own_${t}_Harvester`, at: [...yard[t]], deg: yard[t][0] < 0 ? 0 : 180, mirror: false, lift: 0.8 }))];
  return d;
}
// the AI passes a request on in its own words. When it leaves "infantry only" out, the program puts it back
export const keepInfantry = (request, wish) => (wantsInfantry(String(request)) && !wantsInfantry(String(wish ?? '')) ? 'infantry only, ' + (wish ?? '') : wish);
