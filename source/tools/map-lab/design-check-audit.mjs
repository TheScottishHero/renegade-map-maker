// Evidence audit for bridge design checks. These summaries describe available
// measurements; they deliberately do not turn proxies into gameplay verdicts.
import { readFileSync } from 'node:fs';

const percentile = (values, fraction) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))] : null;
};

export function designCheckEvidence(mapMeasures, propRows) {
  const stock = mapMeasures.filter((row) => !row.map.startsWith('ours_'));
  const ours = mapMeasures.filter((row) => row.map.startsWith('ours_'));
  const baseDistances = stock.map((row) => row.baseApartM).filter(Number.isFinite);
  const fields = ['widthM', 'viewM', 'toBaseM', 'offRouteM', 'alongRoutePct'];
  const propCoverage = Object.fromEntries(fields.map((field) => {
    const valid = (rows) => rows.filter((row) => Number.isFinite(row[field]));
    const s = valid(propRows.filter((row) => !row.map.startsWith('ours_')));
    const o = valid(propRows.filter((row) => row.map.startsWith('ours_')));
    return [field, { stockPlacements: s.length, stockMaps: new Set(s.map((row) => row.map)).size, oursPlacements: o.length, oursMaps: new Set(o.map((row) => row.map)).size }];
  }));
  return {
    mapCounts: { stock: stock.length, stockWithBaseDistance: baseDistances.length, ours: ours.length },
    baseDistanceM: { p10: percentile(baseDistances, 0.1), median: percentile(baseDistances, 0.5), p90: percentile(baseDistances, 0.9), min: Math.min(...baseDistances), max: Math.max(...baseDistances), atMost150: baseDistances.filter((value) => value <= 150).length },
    propCoverage,
  };
}

if (process.argv[1]?.endsWith('design-check-audit.mjs')) {
  const root = new URL('../../updateforclaude/research/map-lessons/', import.meta.url);
  const maps = JSON.parse(readFileSync(new URL('map-measures.json', root), 'utf8'));
  const props = readFileSync(new URL('dataset-props-measured.jsonl', root), 'utf8').split('\n').filter(Boolean).map(JSON.parse);
  console.log(JSON.stringify(designCheckEvidence(maps, props), null, 2));
}
