// tiberium.mjs (3 Dec 2026, the owner: a field on each side, each harvester using its own).
// Design: "tiberium": [x, y, z] (GDI side), plus "tiberium_nod": [x, y, z] or "tiberium_mirror": true. One field only = shared.
// The game (refinerygameobj.cpp CnC_Initialize) gives each refinery the NEAREST field zone, and the harvester (harvester.cpp Go_Harvest)
// drives to a random point in one quarter of that zone: +X +Y of its centre, 0 to half size minus 5.

export const ZONE_HALF = [22.826, 21.825];            // stock Under Tiberium_Field zone, not rotated
const REACH = ZONE_HALF.map((h) => h - 5);
const isNod = (key) => /^(Nod|Hand)/.test(key);

export function fields(d) {
  if (!d?.tiberium) return [];
  const [x, y, z] = d.tiberium;
  const nod = d.tiberium_nod ?? (d.tiberium_mirror ? [-x, y, z] : null);
  return nod ? [d.tiberium, nod] : [d.tiberium];
}
export const fieldFor = (d, key) => { const f = fields(d); return (isNod(key) && f[1]) || f[0] || null; };

// where the zone box must sit so the quarter the harvester visits is centred on the crystals
// band: how wide (in y) the strip is that the harvester visits. Behind a harvester gate it is 6 m: a truck needs 24 m to turn round, and this keeps the whole turn on level ground
export const zoneCentre = ([x, y, z], band = REACH[1]) => [x - REACH[0] / 2, y - band / 2, z];
export const harvestArea = ([x, y], band = REACH[1]) => ({ min: [x, y], max: [x + REACH[0], y + band] });

// refineries: [{ key, at: [x, y] }]
export function fieldProblems(d, refineries) {
  const f = fields(d), out = [];
  if (f.length === 2) for (const r of refineries) {
    const dist = f.map((p) => { const c = zoneCentre(p); return Math.hypot(c[0] - r.at[0], c[1] - r.at[1]); });
    const own = isNod(r.key) ? 1 : 0;
    if (dist[own] >= dist[1 - own]) out.push(`${r.key} would use the ${own ? 'GDI' : 'NOD'} field: it is nearer (${dist[1 - own].toFixed(0)} m) than its own (${dist[own].toFixed(0)} m)`);
  }
  const off = d.harvest_offset ?? 10, radius = d.tiberium_radius || 22;
  if (f.length && off > radius) out.push(`harvester route ends outside the field (harvest_offset ${off} m, field radius ${radius} m)`);
  const need = Math.hypot(...REACH) / 2;              // centre to corner of the quarter the harvester visits
  if (f.length && radius < need) out.push(`the harvester would stop outside the field (radius ${radius} m, needs at least ${Math.ceil(need)} m)`);
  return out;
}
