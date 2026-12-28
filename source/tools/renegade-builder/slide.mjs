// slide.mjs (26 Dec 2026, the owner: the bases are too far apart). Every base was laid out for a map 840 m long. This moves both whole bases,
// with everything in them, towards the middle and shortens the front tunnel, so nothing in the base changes its place next to anything else.
// slideOf(design) tells every other tool how far, so a fixed base position is written once, for the long map, as X(design, x).
export const LONG = 420;
export const slideOf = (d) => (d?.slid ? LONG - (d.extent?.x ?? LONG) : 0);
const CUT = 178;   // from here outwards everything belongs to the base (its forward turret stands at 180)
export function slideX(x, y, s) {
  const a = Math.abs(x), side = x < 0 ? -1 : 1;
  if (!s) return x;
  if (y > 14 && y < 46 && a >= 100 && a <= 190) return +(side * (a >= 130 ? 130 - s / 2 + (a - 130) * (60 - s / 2) / 60 : a - s / 2)).toFixed(3);   // the front tunnel, half as far at its open end
  return a >= CUT ? +(side * (a - s)).toFixed(3) : x;
}
export const X = (d, x, y = 0) => slideX(x, y, slideOf(d));
const POINT = new Set(['at', 'c', 'min', 'max', 'spawn_nod', 'centre', 'tiberium']), LIST = new Set(['path', 'pickups', 'turrets', 'outline']);
const isPoint = (v) => Array.isArray(v) && v.length >= 2 && v.length <= 3 && v.every((n) => typeof n === 'number');
export function slide(design, s) {
  const d = structuredClone(design); if (!s || d.slid) return d;
  const move = (p) => [slideX(p[0], p[1], s), ...p.slice(1)];
  const walk = (o) => {
    for (const [k, v] of Object.entries(o)) {
      if (POINT.has(k) && isPoint(v)) o[k] = move(v);
      else if (LIST.has(k) && Array.isArray(v)) o[k] = v.map((p) => (isPoint(p) ? move(p) : p));
      else if (k === 'ways' && Array.isArray(v)) o[k] = v.map((w) => (isPoint(w) ? move(w) : w));
      else if (v && typeof v === 'object') walk(v);
    }
  };
  walk(d);
  for (const k of Object.keys(d.pads ?? {})) d.pads[k] = move(d.pads[k]);
  if (d.spawn_area?.x) d.spawn_area.x = d.spawn_area.x.map((x) => slideX(x, 0, s));
  d.extent = { ...d.extent, x: LONG - s }; d.slid = true;
  return d;
}
