import { readModelNorms } from '../map-lab/metrics.mjs';
import { heightAt, usesNetwork } from './terrain-field.mjs';
import { layout } from './network-map.mjs';
import { angleOf, propBounds } from './prop-bounds.mjs';

export const clutter = p => !/^VDX_/i.test(p.model ?? '') &&
  /crate|pallet|barrel|container|^barr$/i.test(p.model ?? p.group ?? '');
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const buildingPreference = (at, pads) => {
  const nearest = Math.min(...Object.values(pads ?? {}).map(p => distance(at, p)));
  // Midpoint of the 34.6–122.1 m comparison medians. Distance is always soft.
  return 1 / (1 + nearest / 78);
};

export function isEdge(at, ground) {
  const z = ground(...at);
  if (!Number.isFinite(z)) return false;
  return Array.from({ length: 8 }, (_, i) => i * Math.PI / 4).some(a => {
    const h = ground(at[0] + 6 * Math.cos(a), at[1] + 6 * Math.sin(a));
    return !Number.isFinite(h) || Math.abs(h - z) > 2.5;
  });
}

// A prop is anchored when the sampled ground changes around it or the sample
// reaches the edge of measured terrain. Small file samples are descriptive;
// this is a placement preference, not a hard rule.
export function anchorShare(props, ground) {
  const propsWithPosition = props.filter(p => Array.isArray(p.at) && p.at.length === 2);
  const scenery = propsWithPosition.filter(p => !/^cht_fire|e_19/i.test(p.model ?? ''));
  return scenery.length ? scenery.filter(p => isEdge(p.at, ground)).length / scenery.length : 0;
}

export function emptyShare(d) {
  if (!d.extent || !Number.isFinite(d.extent.x) || !Number.isFinite(d.extent.y)) return 1;
  const props = [...(d.models ?? []), ...(d.props ?? [])].filter(p => Array.isArray(p.at));
  const cell = 12, reach = 24;
  let total = 0, empty = 0;
  for (let x = -d.extent.x + cell / 2; x < d.extent.x; x += cell) {
    for (let y = -d.extent.y + cell / 2; y < d.extent.y; y += cell) {
      total++;
      if (!props.some(p => distance(p.at, [x, y]) <= reach)) empty++;
    }
  }
  return total ? empty / total : 1;
}

export function groundSampler(d) {
  return (x, y) => d.extent && (Math.abs(x) > d.extent.x || Math.abs(y) > d.extent.y)
    ? null : d.terrain ? heightAt(d, x, y) : d.floor?.z;
}

export function environmentPreference(norm, { where, wallM } = {}) {
  if (!norm?.maps || !where || !Object.keys(norm.where ?? {}).length) return null;
  const share = (norm.where[where] ?? 0) / 100;
  const wall = norm.wallM?.mid;
  const proximity = Number.isFinite(wallM) && Number.isFinite(wall) ? 1 / (1 + Math.abs(wallM - wall)) : 0;
  const confidence = Math.min(1, norm.maps / 4);
  return { score: confidence * (.8 * share + .2 * proximity) + (1 - confidence) * .5, maps: norm.maps, placed: norm.placed };
}

function environment(d, p) {
  if (p.z != null && usesNetwork(d)) {
    const L = layout(d);
    for (const room of [...L.halls, ...L.caves]) {
      if (!p.at.every((v, i) => v >= room.min[i] && v <= room.max[i])) continue;
      if (p.z >= L.height(...p.at)) continue;
      const wallM = Math.min(...p.at.flatMap((v, i) => [v - room.min[i], room.max[i] - v]));
      return { where: 'tunnel or underground', wallM };
    }
  }
  return { where: 'outdoors' };
}

export function placementQuality(d, norms = readModelNorms()) {
  const props = [...(d.props ?? []), ...(d.models ?? [])], sets = props.filter(clutter);
  const ground = groundSampler(d), scores = [];
  for (const p of sets) {
    const others = sets.filter(q => q !== p && distance(p.at, q.at) <= 6);
    const spacing = norms[p.model?.toLowerCase()]?.nearestPropM?.mid ?? 2.5;
    const nearest = Math.min(...others.map(q => distance(p.at, q.at)));
    const spacingFit = 1 / (1 + Math.abs(nearest - spacing) / spacing);
    // Three was the median clutter group on two comparison maps. Group sizes vary.
    const grouping = .7 * spacingFit + .3 / (1 + Math.abs(others.length + 1 - 3));
    const aligned = (1 + Math.cos(angleOf(p) * Math.PI / 45)) / 2;
    scores.push(.45 * grouping + .25 * buildingPreference(p.at, d.pads) + .2 * aligned + .1 * Number(isEdge(p.at, ground)));
  }
  const evidence = {};
  for (const p of props) {
    const model = p.model?.toLowerCase(), norm = norms[model];
    // Roof and wall dressing has a useful comparison. Do not reward sparse forests.
    if (!(norm?.where?.['tunnel or underground'] > 50)) continue;
    const result = environmentPreference(norm, environment(d, p));
    const { maps, placed } = result;
    scores.push(result.score);
    evidence[model] = { maps, placed };
  }
  const anchor = anchorShare(props, ground), emptiness = emptyShare(d);
  return { score: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0, evidence,
    measures: { anchorShare: +anchor.toFixed(3), clutterBaseDistanceM: sets.length && Object.keys(d.pads ?? {}).length
      ? +median(sets.map(p => buildingDistance(p.at, d.pads)).filter(Number.isFinite)).toFixed(1) : null,
    emptyShare: +emptiness.toFixed(3) } };
}

const median = values => { const a = [...values].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
const buildingDistance = (at, pads) => Math.min(...Object.values(pads).map(p => distance(at, p)));

export function grounding(p, ground, norms = {}) {
  const box = propBounds(p, norms), origin = ground(...p.at);
  const nominal = p.r ?? 1.2;
  const builderSamples = [[0, 0], [nominal, 0], [-nominal, 0], [0, nominal], [0, -nominal]]
    .map(([x, y]) => ground(p.at[0] + x, p.at[1] + y)).filter(Number.isFinite);
  const samples = (box.hasUnderside ? [p.at, ...box.underside].map(q => ground(...q)) : builderSamples).filter(Number.isFinite);
  if (!samples.length) return { status: 'unknown' };
  const z = (p.z ?? Math.min(...builderSamples)) - (p.sink ?? (/^VDX_/i.test(p.model ?? '') ? 0 : .15));
  if (!Number.isFinite(z)) return { status: 'unknown' };
  const usualGap = norms[p.model?.toLowerCase()]?.floorGapM?.mid ?? null;
  const gap = Number.isFinite(origin) ? z - origin : null;
  if (p.mount === 'wall' || p.mount === 'ceiling') return { status: 'mounted', gap, usualGap };
  const float = z + box.bottom - Math.min(...samples), dig = Math.max(...samples) - z - box.bottom;
  const status = float > 1.4 ? 'floating' : dig > 1.4 ? 'sunk'
    : Math.max(...samples) - Math.min(...samples) > 1.4 ? 'uneven' : 'grounded';
  return { status, float, dig, gap, usualGap };
}
