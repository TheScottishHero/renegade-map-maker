import { readFileSync } from 'node:fs';
import { drawnMeshes } from './drawn-meshes.mjs';

const cache = new Map();
let read = null; const kits = () => (read ??= JSON.parse(readFileSync(new URL('../game-data/catalog/structure-kits.json', import.meta.url), 'utf8')));   // read when first asked: setup runs before the game data is there

export const angleOf = p => p.deg ?? (p.yaw ?? 0) * 90;
const radians = deg => deg * Math.PI / 180;
export function rotate([x, y], deg) {
  const c = Math.cos(radians(deg)), s = Math.sin(radians(deg));
  return [x * c - y * s, x * s + y * c];
}

export function mirrorProp(p) {
  return { ...p, at: [-p.at[0], p.at[1]], yaw: ((6 - (p.yaw ?? 0)) % 4 + 4) % 4,
    ...(p.deg !== undefined && { deg: ((180 - p.deg) % 360 + 360) % 360 }) };
}

function meshBounds(model) {
  if (!/^[a-z0-9_+.-]+$/.test(model)) return;
  if (!cache.has(model)) {
    let meshes = [];
    try {
      meshes = drawnMeshes(readFileSync(new URL('../game-data/Archive/always/' + model + '.w3d', import.meta.url)));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    cache.set(model, meshes);
  }
  return cache.get(model);
}

export function propBounds(p, norms = {}) {
  const model = p.model?.toLowerCase(), meshes = model ? meshBounds(model) : [];
  const pool = model ? [] : kits().filter(k => k.portable && (p.kit ? k.id === p.kit : k.group === p.group && (!p.map || k.map === 'C&C_' + p.map)));
  const kit = p.kit ? pool[0] : pool.sort((a, b) => a.triangles - b.triangles)[Math.floor(pool.length / 2)];
  const size = norms[model]?.size;
  const [w, l, h] = kit?.size ?? (size ? [size.w, size.l, size.h] : [8, 8, 0]);
  const fallback = p.radius;
  const min = meshes.length ? [0, 1, 2].map(i => Math.min(...meshes.map(m => m.min[i]))) : [-(fallback ?? w / 2), -(fallback ?? l / 2), 0];
  const max = meshes.length ? [0, 1, 2].map(i => Math.max(...meshes.map(m => m.max[i]))) : [fallback ?? w / 2, fallback ?? l / 2, h];
  const deg = p.model ? angleOf(p) : (p.yaw ?? 0) * 90;
  const corners = (lo, hi) => [lo[0], hi[0]].flatMap(x => [lo[1], hi[1]].map(y => rotate([x, y], deg).map((v, i) => v + p.at[i])));
  const points = corners(min, max);
  // A tree's canopy affects clearance. Only its lowest mesh can support it.
  const underside = meshes.filter(m => m.min[2] <= min[2] + .1).flatMap(m => corners(m.min, m.max));
  return { min: [0, 1].map(i => Math.min(...points.map(q => q[i]))), max: [0, 1].map(i => Math.max(...points.map(q => q[i]))),
    points, underside, deg, bottom: min[2], top: max[2], hasUnderside: meshes.length > 0 };
}

export const overlapsBox = (a, b, margin = 0) =>
  [0, 1].every(i => a.min[i] < b.max[i] + margin && a.max[i] > b.min[i] - margin);

// Test the two local axes of each rectangle after the broad-phase bounds check.
export function overlapsFootprint(a, b, margin = 0) {
  if (!overlapsBox(a, b, margin)) return false;
  return [a.deg, a.deg + 90, b.deg, b.deg + 90].every(deg => {
    const [x, y] = rotate([1, 0], deg);
    const left = a.points.map(p => p[0] * x + p[1] * y);
    const right = b.points.map(p => p[0] * x + p[1] * y);
    return Math.min(...left) < Math.max(...right) + margin && Math.min(...right) < Math.max(...left) + margin;
  });
}

// Clip the segment against the footprint expanded by the corridor half-width.
export function blocksPath(box, path, half) {
  return path.slice(1).some((b, j) => {
    const a = path[j];
    let lo = 0, hi = 1;
    for (const i of [0, 1]) {
      const min = box.min[i] - half, max = box.max[i] + half, delta = b[i] - a[i];
      if (!delta) {
        if (a[i] < min || a[i] > max) return false;
        continue;
      }
      const t = [(min - a[i]) / delta, (max - a[i]) / delta];
      lo = Math.max(lo, Math.min(...t));
      hi = Math.min(hi, Math.max(...t));
    }
    return lo <= hi;
  });
}
