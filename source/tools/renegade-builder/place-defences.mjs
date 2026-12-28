import { modelProblems, propRouteProblems } from './check-models.mjs';
import { objectsOf, padsOf } from './check-overlap-objects.mjs';
import { isStreetLamp } from './object-rules.mjs';
import { floorD, heightAt } from './terrain-field.mjs';

const checkedModel = /^(VDX_|cht_fire|dsp_firelog|ref_ag_fire)/i;

export function wreckGroundRange(design, [x, y]) {
  const heights = [];
  for (let dx = -4; dx <= 4; dx++) {
    for (let dy = -3; dy <= 3; dy++) heights.push(heightAt(design, x + dx, y + dy));
  }
  return Math.max(...heights) - Math.min(...heights);
}

export function placeDefences(design) {
  if (!design.terrain || !design.extent) return;
  const pads = padsOf(design);
  const objects = objectsOf(design);
  const wrecks = new Set(objects.filter(object => object.kind === 'wreck').map(object => object.ref));
  const props = new Set(design.props ?? []);
  const candidates = [...(design.models ?? []).filter(model => checkedModel.test(model.model) && !model.own_spot), ...props];   // own_spot: map-studio placed it as part of a scene and checks it on the finished map
  const movable = new Set(candidates);
  const occupied = objects.filter(object => !movable.has(object.ref));
  const objectByRef = new Map(objects.map(object => [object.ref, object]));
  const rejected = new Set();

  function fits(item, at, moved) {
    const [x, y] = at;
    const object = objectByRef.get(item);
    const r = object?.r ?? 1;
    if (Math.abs(x) + r > design.extent.x || Math.abs(y) + r > design.extent.y) return false;
    if (moved && (isStreetLamp(item) || item.yard_cover || floorD(design, x, y) > -3)) return false;
    if (props.has(item) && propRouteProblems(design, [{ ...item, at }]).length) return false;
    if (!props.has(item) && modelProblems(design, [{ ...item, at }]).length) return false;
    if (wrecks.has(item) && wreckGroundRange(design, at) > 1.5) return false;
    if (!object) return true;
    if (occupied.some(other => Math.hypot(x - other.at[0], y - other.at[1]) < r + other.r + 0.5)) return false;
    return pads.every(({ min, max }) =>
      Math.hypot(Math.max(min[0] - x, 0, x - max[0]), Math.max(min[1] - y, 0, y - max[1])) >= r + 0.5);
  }

  // Retain the authored placement when possible. Search the nearest metre grid
  // points first and move mirror twins together so both teams keep the same cover.
  const offsets = [[0, 0]];
  for (let dx = -12; dx <= 12; dx++) for (let dy = -12; dy <= 12; dy++) {
    if (dx * dx + dy * dy > 0 && dx * dx + dy * dy <= 144) offsets.push([dx, dy]);
  }
  offsets.sort(([ax, ay], [bx, by]) => ax * ax + ay * ay - bx * bx - by * by);
  for (const item of candidates) {
    if (!movable.delete(item)) continue;
    const [x, y] = item.at;
    const twin = design.terrain.mirror && x !== 0 && candidates.find(other =>
      movable.has(other) && other.group === item.group && other.model === item.model &&
      other.kit === item.kit && other.at[0] === -x && other.at[1] === y);
    if (twin) movable.delete(twin);
    const items = twin ? [item, twin] : [item];
    const offset = offsets.find(([dx, dy]) => {
      const moved = dx !== 0 || dy !== 0;
      const at = [x + dx, y + dy];
      if (twin && (at[0] * x <= 0 || 2 * Math.abs(at[0]) < 2 * (objectByRef.get(item)?.r ?? 1) + 0.5)) return false;
      return items.every((object, index) => fits(object, index ? [-at[0], at[1]] : at, moved));
    });
    if (!offset) {
      for (const member of items) rejected.add(member);
      continue;
    }
    for (const [index, member] of items.entries()) {
      member.at = [(index ? -1 : 1) * (x + offset[0]), y + offset[1]];
      const object = objectByRef.get(member);
      if (object) occupied.push({ ...object, at: member.at });
    }
  }
  for (const key of ['models', 'props']) {
    if (design[key]) design[key] = design[key].filter(item => !rejected.has(item));
  }
}
