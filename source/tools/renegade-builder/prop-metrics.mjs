import { check, readModelNorms } from '../map-lab/metrics.mjs';
import { usesNetwork } from './terrain-field.mjs';
import { heightAt } from './terrain-field.mjs';
import { networkHeight } from './network-map.mjs';

export function propMetrics(design, prop, norm) {
  const [x, y] = prop.at;
  const height = usesNetwork(design) ? (x, y) => networkHeight(design, x, y)
    : design.terrain ? (x, y) => heightAt(design, x, y) : () => design.floor?.z;
  const floor = height(x, y);
  const radius = prop.r ?? 1.2;
  const samples = [[radius, 0], [-radius, 0], [0, radius], [0, -radius]].map(([dx, dy]) => height(x + dx, y + dy));
  const slopeDeg = Number.isFinite(floor) && samples.every(Number.isFinite)
    ? +(Math.atan2(Math.max(...samples.map(z => Math.abs(z - floor))), Math.max(radius, 0.01)) * 180 / Math.PI).toFixed(2) : null;
  // The design's surface is an estimate. Covered placements and final geometry are checked after packaging.
  const anchor = prop.z;
  const floorGapM = Number.isFinite(anchor) && Number.isFinite(floor) ? anchor - (prop.sink ?? (/^VDX_/i.test(prop.model) ? 0 : 0.15)) - floor : null;
  return { size: norm?.size, slopeDeg, floorGapM };
}

export function propWarnings(design, norms = readModelNorms()) {
  return (design.models ?? []).flatMap(prop => {
    const norm = norms[prop.model.toLowerCase()];
    return check(propMetrics(design, prop, norm), norm).map(message => prop.model + ' at (' + prop.at + '): ' + message);
  });
}

export function baseDistanceWarning(prop, norm) {
  const distance = Math.hypot(prop.at[0], prop.at[1]);
  const high = norm?.toBaseM?.high;
  return norm?.maps >= 3 && Number.isFinite(high) && distance > high
    ? `${prop.model} at (${prop.at}): ${distance.toFixed(0)} m from map centre exceeds measured base-distance high ${high} m`
    : null;
}
