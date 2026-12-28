import { readFileSync } from 'node:fs';
import { expand, floorD, heightAt } from './terrain-field.mjs';
import { tunnelList } from './tunnel-free.mjs';

const { street_lamps: rules } = JSON.parse(readFileSync(new URL('./object-rules.json', import.meta.url), 'utf8'));
const lampName = new RegExp(rules.names, 'i');

export function isStreetLamp(object) {
  return rules.groups.includes(object.group?.toUpperCase()) || [object.kit, object.model].some(name => name && lampName.test(name));
}

export function streetLampAllowed(design, [x, y]) {
  const settlements = (design.object_areas ?? []).filter(area => ['city', 'village', 'houses'].includes(area.kind));
  if (settlements.some(({ min, max }) => x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1])) return true;
  return Object.entries(design.pads ?? {}).some(([key, pad]) =>
    (!design.only || design.only.includes(key)) &&
    Math.hypot(x - pad[0], y - pad[1]) <= rules.base_radius_m);
}

export function limitStreetLamps(design) {
  for (const key of ['props', 'models', 'extra_models']) {
    if (design[key]) design[key] = design[key].filter(object =>
      !isStreetLamp(object) || (Array.isArray(object.at) && streetLampAllowed(design, object.at)));
  }
  return design;
}

export const yardCoverKit = 'Under:BOX@-84,-9';
// BOX18 is 1.8 m square. Reserve its full footprint and a half-metre gap.
export const yardCoverClearance = Math.hypot(0.9, 0.9) + 0.5;

export function yardKeepClear(design, routes, margin = 0) {
  const mirrored = path => path.map(([x, y]) => [-x, y]);
  const corridors = [
    ...expand(design).roads.map(r => ({ path: r.path, width: r.w / 2 + 3 })),
    ...(design.terrain.keep_out ?? []).flatMap(r => [r.path, ...(design.terrain.mirror ? [mirrored(r.path)] : [])].map(path => ({ path, width: r.w / 2 + 3 }))),
    ...routes.map(r => ({ path: r.points, width: r.points.length > 5 ? 10 : 7 })),
  ];
  const tunnels = tunnelList(design);
  return (x, y) => corridors.some(({ path, width }) => path.slice(1).some(([bx, by], i) => {
    const [ax, ay] = path[i], dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    const u = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
    return Math.hypot(x - ax - u * dx, y - ay - u * dy) < width + margin;
  })) || tunnels.some(g => {
    const p = g.proj(x, y);
    return p.dist < g.W / 2 + 14 + margin && (p.s < g.R + 14 + margin || p.s > g.L - g.R - 14 - margin);
  });
}

export function bareYards(design, placements, routes) {
  const { radius, max_radius, step = 4 } = design.terrain.yard_cover;
  const pads = Object.entries(design.pads ?? {}).filter(([name]) => !design.only || design.only.includes(name)).map(([, pos]) => pos);
  const cover = [...pads, ...placements.filter(p => !isStreetLamp(p) && (!p.model || /^(pine|vdx_|tree|bush|rock)/i.test(p.model))).map(p => p.at)];
  const footprints = (design.terrain.flat ?? []).filter(f => f.key in (design.pads ?? {}) && (!design.only || design.only.includes(f.key)));
  const footprintDistance = (x, y, { min, max }) => Math.hypot(Math.max(0, min[0] - x, x - max[0]), Math.max(0, min[1] - y, y - max[1]));
  const relief = [...(design.terrain.rocks ?? []), ...(design.terrain.mounds ?? []).filter(m => m.h >= 2)];
  for (const { c } of relief) {
    cover.push(c);
    if (design.terrain.mirror) cover.push([-c[0], c[1]]);
  }
  const sides = [{ team: 'GDI', radius: 0, at: null, samples: 0 }, { team: 'Nod', radius: 0, at: null, samples: 0 }];
  const keepClear = yardKeepClear(design, routes);
  for (let x = -design.extent.x; x <= design.extent.x; x += step) for (let y = -design.extent.y; y <= design.extent.y; y += step) {
    if (!pads.some(p => Math.hypot(x - p[0], y - p[1]) <= radius) || floorD(design, x, y) > -4 || keepClear(x, y)) continue;
    const building = Math.min(...footprints.map(f => footprintDistance(x, y, f)));
    if (building === 0) continue;
    const z = heightAt(design, x, y);
    if ([[step, 0], [-step, 0], [0, step], [0, -step]].some(([dx, dy]) => Math.abs(heightAt(design, x + dx, y + dy) - z) > step * 0.7)) continue;
    const nearest = Math.min(building, ...cover.map(p => Math.hypot(x - p[0], y - p[1])));
    const side = sides[x < 0 ? 0 : 1]; side.samples++;
    if (nearest > side.radius) { side.radius = nearest; side.at = [x, y]; }
  }
  return sides.map(side => ({ ...side, radius: +side.radius.toFixed(2), pass: side.samples > 0 && side.radius <= max_radius }));
}
