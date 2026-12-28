import { overlaps } from './check-overlap-objects.mjs';
import { bareYards, yardCoverClearance as clearance, yardCoverKit, yardKeepClear } from './object-rules.mjs';
import { propRouteProblems } from './check-models.mjs';
import { floorD, heightAt } from './terrain-field.mjs';

const probes = [[0, 0], [clearance, 0], [-clearance, 0], [0, clearance], [0, -clearance]];
export function placeYardCover(design) {
  const terrain = design.terrain;
  if (!terrain?.yard_cover) return;   // 3 Dec: only when a design asks; the crate model has missing sides and blocked a harvester
  const pads = Object.entries(design.pads ?? {}).filter(([key]) => !design.only || design.only.includes(key));
  const refineries = pads.filter(([key]) => /Refinery/.test(key));
  if (refineries.length < 2 || !design.tiberium) return;
  const reach = terrain.yard_cover.max_radius;
  const step = 2;
  const offsets = [[0, 0]];
  for (let dx = -Math.floor(reach / step) * step; dx <= reach; dx += step) {
    for (let dy = -Math.floor(reach / step) * step; dy <= reach; dy += step) {
      if ((dx || dy) && Math.hypot(dx, dy) < reach) offsets.push([dx, dy]);
    }
  }
  offsets.sort(([ax, ay], [bx, by]) => ax * ax + ay * ay - bx * bx - by * by);
  const routes = refineries.map(([key, at]) => ({
    points: [at, ...(design.harvester_via?.[key] ?? []), design.tiberium],
  }));
  const keepClear = yardKeepClear(design, routes, clearance);
  const keepShoulderClear = yardKeepClear(design, routes, 7);
  design.props ??= [];
  for (let attempt = 0; attempt < 12; attempt++) {
    const placements = [...design.props, ...(design.models ?? []), ...(design.extra_models ?? [])];
    const gaps = bareYards(design, placements, routes).filter(side => !side.pass && side.at);
    if (!gaps.length) return;
    let additions;
    function findCover(addShoulder) {
      for (const { at: [x, y] } of gaps.sort((a, b) => b.radius - a.radius)) {
        const yardHeight = heightAt(design, x, y);
      for (const [dx, dy] of offsets) {
        const at = [x + dx, y + dy];
        if (Math.abs(at[0]) < clearance + 1) continue;
        const positions = terrain.mirror ? [at, [-at[0], at[1]]] : [at];
        if (positions.some(([px, py]) => keepClear(px, py) ||
          (addShoulder && (keepShoulderClear(px, py) || Math.abs(heightAt(design, px, py) - yardHeight) > 2)))) continue;
        const cover = positions.map(([px, py]) => ({
          group: 'BOX', kit: yardCoverKit, at: [px, py], yaw: px < 0 ? 0 : 2, yard_cover: true,
        }));
        if (propRouteProblems(design, cover).length) continue;
        const candidates = new Set(cover);
        if (overlaps({ ...design, props: [...design.props, ...cover] })
          .some(({ a, b }) => candidates.has(a.ref) || candidates.has(b.ref))) continue;
        const supported = () => positions.every(([px, py]) => {
          const z = heightAt(design, px, py);
          return floorD(design, px, py) <= -2 && Math.abs(z - yardHeight) <= 2 &&
            probes.every(([ox, oy]) => Math.abs(heightAt(design, px + ox, py + oy) - z) <= 0.8);
        });
        if (addShoulder) {
          terrain.open ??= [];
          terrain.open.push({ ellipse: { c: at, r: [7, 6] } });
          delete terrain._x;
          if (supported()) return cover;
          terrain.open.pop();
          delete terrain._x;
        } else if (supported()) return cover;
      }
      }
    }
    additions = findCover(false) ?? findCover(true);
    if (!additions) return;
    design.props.push(...additions);
  }
}
