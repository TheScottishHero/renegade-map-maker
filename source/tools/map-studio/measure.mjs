// measure.mjs (25 Dec 2026): how three-dimensional is a design? The same slope bands as the study of Westwood's maps
// (game-data/catalog/stock-map-patterns.json): flat under 10 degrees, walk under 40, steep under 70, cliff above.
import fs from 'node:fs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';

export function relief(d, reach = 0.55) {
  const { x: W, y: H } = d.extent, G = 4, band = { flat: 0, walk: 0, steep: 0, cliff: 0 }, zs = [];
  let area = 0, high = 0, n = 0;
  // the fighting ground between the two bases; the base yards are flat by rule
  for (let x = -W * reach; x < 0; x += G) for (let y = -H + 44; y < H - 44; y += G) {
    const z = heightAt(d, x, y), s = Math.hypot(heightAt(d, x + G, y) - z, heightAt(d, x, y + G) - z) / G, deg = Math.atan(s) * 180 / Math.PI, a = 1 / Math.cos(deg * Math.PI / 180);
    band[deg < 10 ? 'flat' : deg < 40 ? 'walk' : deg < 70 ? 'steep' : 'cliff'] += a; area += a; zs.push(z); n++; if (z > 3) high++;
  }
  zs.sort((a, b) => a - b);
  const pct = Object.fromEntries(Object.entries(band).map(([k, v]) => [k, Math.round(100 * v / area)]));
  return { ...pct, height: [0.05, 0.5, 0.95].map((q) => +zs[Math.floor(q * (n - 1))].toFixed(1)), above3m: Math.round(100 * high / n) };
}

export function stock() {
  const all = JSON.parse(fs.readFileSync(new URL('../game-data/catalog/stock-map-patterns.json', import.meta.url), 'utf8'));
  const mid = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
  const maps = Object.values(all).filter((m) => m.slope_area_pct);
  return { flat: mid(maps.map((m) => m.slope_area_pct.flat)), walk: mid(maps.map((m) => m.slope_area_pct.walk)), maps: maps.length };
}

// 0-100, for choosing between layouts that all pass: relief, how many kinds of place there are, levels, and ways across
export function interest(d, lanes) {
  const r = relief(d), kinds = new Set((d.landmarks ?? []).map((l) => l.kind)), places = (d.terrain.clear_sites ?? []).length / 2;
  const parts = {
    relief: Math.round(30 * Math.max(0, Math.min(1, (100 - r.flat) / 60))),
    kinds: Math.min(30, kinds.size * 6),
    places: Math.min(12, places * 6),
    levels: Math.min(16, Math.round(r.above3m * 0.5)),
    lanes: Math.min(12, (lanes?.foot ?? 1) * 3 + (lanes?.tank ?? 1) * 3),
  };
  return { score: Object.values(parts).reduce((a, b) => a + b, 0), parts, relief: r };
}
