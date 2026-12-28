// prop-scatter.mjs - place props AUTOMATICALLY on a freeform terrain by rules (22 Nov), so a design says "dead trees along the edges"
// instead of listing coordinates. d.terrain.scatter: [{ group, map?, count, where, spacing?, sink?, slope? }]
//   where: 'edge'  walkable ground 3-18 m in from the cliff foot (stock: trees, cactus, grass hug the walls, the lanes stay open)
//          'foot'  right at the cliff foot, half sunk (boulders where the wall meets the floor)
//          'open'  anywhere on walkable ground at least 18 m from walls (cover in the open)
// Rules always applied: ground slope under 15 deg (or slope), never on building pads (+8 m), roads / harvester routes (+6 m), the
// Tiberium field (+6 m), the C-130 flight corridor (terrain.keep_out paths), spawns (+14 m); at least `spacing` m between props.
// Mirrored maps: props are placed on the west half and mirrored, so both teams get the same cover.
import { buildingApproaches, buildingFootprints } from './building-clearance.mjs';
import { blocksPath, mirrorProp, overlapsBox, overlapsFootprint, propBounds, rotate } from './prop-bounds.mjs';
import { buildingPreference, clutter, distance, groundSampler, isEdge } from './placement-quality.mjs';
import { fieldFor } from './tiberium.mjs';
import { layout } from './network-map.mjs';
import { heightAt, floorD, expand } from './terrain-field.mjs';
import { isStreetLamp, streetLampAllowed } from './object-rules.mjs';
const hash = (i, s) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(s, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 13)) >>> 0) / 4294967295; };
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const pathD = (p, path) => { let m = 1e9; for (let i = 0; i + 1 < path.length; i++) m = Math.min(m, segD(p, path[i], path[i + 1])); return m; };
export function scatterProps(d) {
  const t = d.terrain; if (!t || !t.scatter) return [];
  const X = expand(d), ex = d.extent, mir = !!t.mirror, out = [], placed = [];
  const lampAllowed = (rule, x, y) => !isStreetLamp(rule) || (streetLampAllowed(d, [x, y]) && (!mir || streetLampAllowed(d, [-x, y])));
  const keep = [...(X.roads || []).map((r) => ({ path: r.path, half: r.w / 2 + 6, road: true })), ...(t.keep_out || []).flatMap((k) => [k, ...(mir ? [{ ...k, path: k.path.map(([x, y]) => [-x, y]) }] : [])]).map((k) => ({ path: k.path, half: k.w / 2 }))];
  // 7 Dec: nothing is scattered onto a placed preset (a boulder landed inside the bunker yard)
  for (const s of t.clear_sites || []) for (const p of [s.c, ...(mir ? [[-s.c[0], s.c[1]]] : [])]) keep.push({ path: [p, p], half: s.r + 2 });
  // the harvester's straight run from each Refinery to the field (the check uses this line, the waypath may bend off it)
  if (d.tiberium) for (const [k, p] of Object.entries(d.pads || {})) if (/Refinery/.test(k)) keep.push({ path: [p, ...((d.harvester_via || {})[k] || []), fieldFor(d, k)], half: 12, route: true });
  // 12 Dec (Faultline: palms inside the Tiberium field): keep clear of every refinery's actual field (fieldFor), the same zone
  // design-check uses (radius + 2) plus the usual 6 m, not only the single d.tiberium point.
  if (d.tiberium) for (const k of Object.keys(d.pads || {})) if (/Refinery/.test(k)) { const f = fieldFor(d, k); keep.push({ path: [f, f], half: (d.tiberium_radius || 22) + 8 }); }
  const spawns = [d.spawn_area?.centre, d.spawn_nod].filter(Boolean);
  // 2 Dec (the owner photo: pine through a rocket emplacement): trees keep 8 m from every placed spawner (turrets, emplacements), mirrored too
  // 2 Dec: trees keep 8 m from vehicle wrecks too (tank wrecks are ~8 m long)
  for (const m of (d.models || []).filter((q) => /^VDX_/i.test(q.model))) keep.push({ path: [m.at, m.at], half: 8 });
  for (const sp of d.spawners || []) for (const p of [sp.at, ...(mir ? [[-sp.at[0], sp.at[1]]] : [])]) keep.push({ path: [p, p], half: 8 });
  // 2 Dec s34 (the owner photo: hedgehog stuck through a pine trunk): trees keep 6 m from every kit prop (hedgehogs, barriers, lamps; bunkers 9 m), mirrored too
  for (const pr of d.props || []) for (const p of [pr.at, ...(mir ? [[-pr.at[0], pr.at[1]]] : [])]) keep.push({ path: [p, p], half: /BUNK/.test(pr.group || '') ? 9 : 6 });
  const ok = (x, y, r, rule) => {
    const fd = floorD(d, x, y); if (rule.where === 'edge' ? fd < -18 || fd > -3 : rule.where === 'foot' ? fd < -3 || fd > 0.5 : fd > -18) return false;
    const z = heightAt(d, x, y), s = Math.max(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => Math.abs(heightAt(d, x + a, y + b) - z))) / Math.max(r, 1);
    if (Math.atan(s) * 180 / Math.PI > (rule.slope ?? (rule.where === 'foot' ? 35 : 15))) return false;
    if (X.flat.some((f) => x > f.min[0] - 8 - r && x < f.max[0] + 8 + r && y > f.min[1] - 8 - r && y < f.max[1] + 8 + r)) return false;
    if (keep.some((k) => pathD([x, y], k.path) < k.half + r)) return false;
    if (d.tiberium && Math.hypot(x - Math.abs(d.tiberium[0]) * (x < 0 ? -1 : 1), y - d.tiberium[1]) < (d.tiberium_radius || 22) + 6 + r) return false;
    if (spawns.some((p) => Math.hypot(x - p[0], y - p[1]) < 14 + r)) return false;
    return placed.every((p) => Math.hypot(x - p[0], y - p[1]) > Math.max(rule.spacing ?? 12, p[2] + r + 2));
  };
  // street lights (22 Nov, the owner: road textures with lights at the side facing out): every 'every' m along each road, both sides,
  // 'offset' m beyond the road edge, turned to face away from the road (quarter turns: props turn in 90 deg steps)
  for (const rule of t.scatter.filter((r) => r.where === 'road')) for (const road of X.roads) {
    for (let i = 0; i + 1 < road.path.length; i++) { const a = road.path[i], b = road.path[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      for (let s2 = (rule.start ?? 10); s2 < L; s2 += rule.every ?? 30) for (const side of [1, -1]) {
        const nx = -uy * side, ny = ux * side, off = road.w / 2 + (rule.offset ?? 3), x = a[0] + ux * s2 + nx * off, y = a[1] + uy * s2 + ny * off;
        if ((mir && x > 0) || !lampAllowed(rule, x, y)) continue;
        if (keep.some((k) => !k.road && pathD([x, y], k.path) < (k.route ? 6 : k.half) + 2) || X.flat.some((f) => x > f.min[0] - 8 && x < f.max[0] + 8 && y > f.min[1] - 8 && y < f.max[1] + 8)) continue;
        if (Object.entries(d.pads || {}).some(([k, p]) => /Refinery/.test(k) && Math.hypot(x - p[0], y - p[1]) < 36)) continue;   
        if (placed.some((p) => Math.hypot(x - p[0], y - p[1]) < (rule.spacing ?? 12))) continue;
        const yaw = ((Math.round(Math.atan2(ny, nx) / (Math.PI / 2)) + (rule.yaw_add ?? 0)) % 4 + 4) % 4, base = { group: rule.group, ...(rule.map ? { map: rule.map } : {}), ...(rule.model ? { model: rule.model } : {}) };
        out.push({ ...base, at: [+x.toFixed(1), +y.toFixed(1)], yaw }); placed.push([x, y, 1]);
        if (mir) { out.push({ ...base, at: [+(-x).toFixed(1), +y.toFixed(1)], yaw: (6 - yaw) % 4 }); placed.push([-x, y, 1]); } } } }
  const ground = groundSampler(d);
  const pads = (t.flat ?? []).concat(X.flat, mir ? X.flat.map(f => ({ min: [-f.max[0], f.min[1]], max: [-f.min[0], f.max[1]] })) : []);
  const cuts = t.network ? [...layout(d).ramps, ...layout(d).mouths] : [];
  for (const road of t.network?.clear ?? []) if (road.w > 0) {
    keep.push({ path: road.path, half: road.w / 2 }, { path: road.path.map(([x, y]) => [-x, y]), half: road.w / 2 });
  }
  const anchors = [];
  const buildings = t.scatter.some(r => r.offsets || r.edgePreference !== undefined) ? buildingFootprints(d) : [];
  const protectedPaths = [...keep, ...buildingApproaches(d, buildings)];
  // offsets are local coordinates. count and spacing apply to whole sets.
  // Positive edgePreference favours shelter. Negative values favour open ground.
  t.scatter.filter((r) => r.where !== 'road').forEach((rule, ri) => {
    if (rule.offsets || rule.edgePreference !== undefined) {
      const seed = (rule.seed ?? 0) + ri * 7;
      const existing = [...(d.models ?? []), ...(d.props ?? []), ...out].map(p => propBounds(p));
      const candidates = Array.from({ length: 900 }, (_, i) => {
        const at = [-ex.x + hash(i, seed + 1) * ex.x * (mir ? 1 : 2), -ex.y + hash(i, seed + 2) * 2 * ex.y];
        const rating = .33 * hash(i, seed + 5) + (rule.edgePreference ?? 0) * Number(isEdge(at, ground))
          + (clutter(rule) ? (rule.nearBases ? 4 : 1) * buildingPreference(at, d.pads) : 0);
        return { at, i, rating };
      }).sort((a, b) => b.rating - a.rating);
      let got = 0;
      for (const { at, i } of candidates) {
        if (got >= (mir ? Math.ceil(rule.count / 2) : rule.count)) break;
        if (anchors.some(q => distance(q, at) < (rule.spacing ?? 12))) continue;
        const yaw = Math.floor(hash(i, seed + 3) * 4);
        const deg = rule.deg ?? (rule.rotation === 'aligned' || (rule.rotation !== 'free' && clutter(rule))
          ? yaw * 90 : Math.round(hash(i, seed + 4) * 360));
        const base = { ...(rule.group && { group: rule.group }), ...(rule.model && { model: rule.model, deg }),
          ...(rule.map && { map: rule.map }), ...(rule.sink !== undefined && { sink: rule.sink }), yaw };
        const west = (rule.offsets ?? [[0, 0]]).map(offset => ({ ...base,
          at: rotate(offset, rule.model ? deg : yaw * 90).map((v, k) => +(v + at[k]).toFixed(1)) }));
        const members = mir ? west.flatMap(p => [p, mirrorProp(p)]) : west;
        const boxes = members.map(p => propBounds({ ...p, radius: rule.radius }));
        if (members.some((p, j) => {
          const [x, y] = p.at, box = boxes[j], z = ground(x, y), fd = rule.where === 'any' ? 0 : floorD(d, x, y);
          if (rule.where === 'edge' ? fd < -18 || fd > -3 : rule.where === 'foot' ? fd < -3 || fd > .5 : rule.where !== 'any' && fd > -18) return true;
          return !lampAllowed(rule, x, y) || !Number.isFinite(z) ||
            box.points.some(q => !Number.isFinite(ground(...q)) || Math.abs(ground(...q) - z) > distance(p.at, q) * Math.tan((rule.slope ?? 15) * Math.PI / 180)) ||
            protectedPaths.some(k => blocksPath(box, k.path, k.half)) ||
            buildings.some(b => overlapsBox(box, b, 1)) ||
            (d.tiberium && [d.tiberium, fieldFor(d, 'Nod_Refinery')].some(f => blocksPath(box, [f, f], (d.tiberium_radius || 22) + 6))) ||
            pads.some(f => overlapsBox(box, f, 8)) || cuts.some(f => overlapsBox(box, f, 2)) ||
            (mir && (j % 2 === 0 ? box.max[0] >= 0 : box.min[0] <= 0)) ||
            spawns.some(s => blocksPath(box, [s, s], 14)) ||
            existing.some(b => overlapsFootprint(box, b, .2)) || boxes.slice(0, j).some(b => overlapsFootprint(box, b, .2));
        })) continue;
        out.push(...members);
        existing.push(...boxes);
        anchors.push(at, ...(mir ? [[-at[0], at[1]]] : []));
        for (const p of members) placed.push([...p.at, rule.radius ?? 3]);
        got++;
      }
      return;
    }
    const r = rule.radius ?? 3, want = mir ? Math.ceil(rule.count / 2) : rule.count; let got = 0;
    for (let i = 0; i < 6000 && got < want; i++) {
      const x = mir ? -ex.x + hash(i, ri * 7 + 1) * ex.x : -ex.x + hash(i, ri * 7 + 1) * 2 * ex.x, y = -ex.y + hash(i, ri * 7 + 2) * 2 * ex.y;
      if (!ok(x, y, r, rule) || !lampAllowed(rule, x, y)) continue;
      const yaw = Math.floor(hash(i, ri * 7 + 3) * 4), base = { ...(rule.group ? { group: rule.group } : {}), ...(rule.model ? { model: rule.model, deg: rule.deg ?? (rule.rotation === 'aligned' || (rule.rotation !== 'free' && clutter(rule)) ? yaw * 90 : Math.round(hash(i, ri * 7 + 4) * 360)) } : {}), ...(rule.map ? { map: rule.map } : {}), ...(rule.sink ? { sink: rule.sink } : {}) };
      out.push({ ...base, at: [+x.toFixed(1), +y.toFixed(1)], yaw }); placed.push([x, y, r]);
      if (mir) { out.push(mirrorProp({ ...base, at: [+x.toFixed(1), +y.toFixed(1)], yaw })); placed.push([-x, y, r]); }
      got++;
    }
  });
  return out;
}
