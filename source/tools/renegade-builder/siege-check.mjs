// siege-check.mjs (8 Dec 2026, the owner: "Always remember this"). A base that cannot be attacked means a game that never ends.
// For each team's base it checks, over the ground shape:
//   1. infantry can walk from the middle of the map to the enemy Power Plant without the base defence (AGT or Obelisk) seeing them
//   2. there are places outside the base with a clear line of sight to the Power Plant, and to the AGT or Obelisk
// Mines are the defending team's answer to way 1, so one narrow way is enough.
// Buildings count as cover over their pad (assumed 10 m high). Limits: towers and props do not block, and the defence range and
// heights are assumptions. Not a game test.
//   node siege-check.mjs <design>
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { heightAt } from './terrain-field.mjs';
import { missingFrom } from './small-base.mjs';
import { HALF_ROAD, PAVEMENT, OFFICE_DEPTH } from './city-street.mjs';

export const DEFENCE_RANGE = 120;   // metres; assumed, not measured in game
const G = 4, DEFENCE_TOP = 14, PLANT_TOP = 8, EYE = 1.7, NEEDED = 10, ROOF = 10;

export function cityOccluders(streets) {
  return streets.flatMap(({ c: [x, y], blocks = [], once, cross }, street) => {
    if (cross) return [];
    return (once ? [1] : [-1, 1]).flatMap((mirror) => blocks.map(([left, right, side, height], block) => {
      const ends = [mirror * (x + left), mirror * (x + right)];
      const near = y + side * (HALF_ROAD + PAVEMENT), far = near + side * OFFICE_DEPTH;
      return { key: 'street-' + street + '-' + mirror + '-' + block, height,
        min: [Math.min(...ends), Math.min(near, far)], max: [Math.max(...ends), Math.max(near, far)] };
    }));
  });
}

export function siege(d, trace) {
  const caves = (d.terrain.network?.tunnels.caves?.halls ?? []).concat(d.terrain.network?.tunnels.caves?.mouths ?? []);
  const inCave = (x, y) => caves.some((r) => Math.abs(x) >= -r.max[0] - 1 && Math.abs(x) <= -r.min[0] + 1 && y >= r.min[1] - 1 && y <= r.max[1] + 1);
  const cache = new Map();
  const height = (x, y) => { const k = x + ',' + y; if (!cache.has(k)) cache.set(k, heightAt(d, x, y)); return cache.get(k); };
  const walkAt = (x, y) => (inCave(x, y) ? 0 : height(x, y));
  // is anything of the ground between the two points above the straight line?
  const buildings = (d.terrain.flat ?? []).filter((f) => !/tib|spawn/.test(f.key))
    .concat(cityOccluders(d.terrain.network?.streets ?? []));
  const inPad = (f, x, y) => x > f.min[0] && x < f.max[0] && y > f.min[1] && y < f.max[1];
  // own: the buildings at the two ends of the line do not hide them
  const sees = ([ax, ay, az], [bx, by, bz], own = []) => {
    const cover = buildings.filter((f) => !own.includes(f.key) && !inPad(f, ax, ay) && !inPad(f, bx, by));
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
    for (let i = 1; i < n; i++) {
      const t = i / n, x = Math.round(ax + (bx - ax) * t), y = Math.round(ay + (by - ay) * t);
      const line = az + (bz - az) * t + 0.2;
      if (height(x, y) > line || cover.some((f) => line < (f.height ?? ROOF) && inPad(f, x, y))) return false;
    }
    return true;
  };
  const { x: W, y: H } = d.extent, out = {};
  for (const [team, side, plant, defence] of [['GDI', -1, 'GDI_Power_Plant', 'GDI_Advanced_Guard_Tower'], ['Nod', 1, 'Nod_Power_Plant', 'Nod_Obelisk']]) {
    // 28 Dec: a base without its main defence (small-base.mjs) has nothing that sees far: only the way in and the places to shoot the Power Plant from count
    const none = missingFrom(d).includes(defence), P = [...d.pads[plant]], D = none ? [d.pads[plant][0] - side * 82, 0] : [...d.pads[defence]];
    const eye = [D[0], D[1], height(...D) + DEFENCE_TOP];
    const watched = (x, y) => !none && !inCave(x, y) && Math.hypot(x - D[0], y - D[1]) < DEFENCE_RANGE && sees(eye, [x, y, walkAt(x, y) + 1]);
    // walk outwards from the middle, never into sight of the defence
    // a shaped map can have a mountain in its middle: start where a road meets the middle line
    const road = (d.terrain.network?.outline?.strokes ?? []).map((s) => s.path.reduce((a, p) => (Math.abs(p[0]) < Math.abs(a[0]) ? p : a))).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]) || Math.abs(a[1]) - Math.abs(b[1]))[0];
    const from = road ? road.map((v) => Math.round(v / G) * G) : [0, 0];
    // a bunker can stand right there: begin on the nearest open ground up or down the middle line, never inside a building
    const start = Array.from({ length: 41 }, (_, i) => [from[0], from[1] + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * G]).find(([x, y]) => !buildings.some((f) => inPad(f, x, y)) && !watched(x, y)) ?? from;
    const queue = [start], seen = new Set([start.join()]);
    let reached = false;
    while (queue.length && !reached) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of [[G, 0], [-G, 0], [0, G], [0, -G]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (seen.has(k) || Math.abs(nx) > W - 20 || Math.abs(ny) > H - 20) continue;
        if (Math.abs(walkAt(nx, ny) - walkAt(x, y)) > G * 0.75 || buildings.some((f) => inPad(f, nx, ny)) || watched(nx, ny)) continue;
        seen.add(k); queue.push([nx, ny]);
        if (Math.hypot(nx - P[0], ny - P[1]) < 28) reached = true;
      }
    }
    // spots outside the base (towards the middle, past the defence) to shoot from
    const spots = { plant: 0, defence: 0 };
    for (let x = 20; x <= Math.abs(D[0]) - 12; x += 8) for (let y = -H + 40; y <= H - 40; y += 8) {
      const at = [side * x, y, walkAt(side * x, y) + EYE];
      if (inCave(at[0], y) || buildings.some((f) => inPad(f, at[0], y))) continue;
      const far = (T) => Math.hypot(at[0] - T[0], y - T[1]);
      if (far(P) < 220 && sees(at, [P[0], P[1], height(...P) + PLANT_TOP])) spots.plant++;
      if (far(D) < 220 && sees(at, eye)) spots.defence++;
    }
    const problems = [];
    if (!reached) problems.push('infantry cannot get to the ' + team + ' Power Plant without the defence seeing them');
    if (spots.plant < NEEDED) problems.push('nowhere to shoot the ' + team + ' Power Plant from (' + spots.plant + ' spots)');
    if (!none && spots.defence < NEEDED) problems.push('nowhere to shoot the ' + team + ' defence from (' + spots.defence + ' spots)');
    if (trace) trace[team] = { seen, watched, walkAt };
    out[team] = { sneakIn: reached, spots, problems };
  }
  out.problems = [...out.GDI.problems, ...out.Nod.problems];
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = JSON.parse(fs.readFileSync(fileURLToPath(new URL('designs/' + process.argv[2] + '.design.json', import.meta.url)), 'utf8').replace(/^﻿/, ''));
  const r = siege(d);
  for (const team of ['GDI', 'Nod']) console.log(team + ' base: infantry can sneak in ' + (r[team].sneakIn ? 'yes' : 'NO') + ', spots to shoot the Power Plant ' + r[team].spots.plant + ', the defence ' + r[team].spots.defence);
  console.log(r.problems.length ? 'ATTACK CHECK FAILED: ' + r.problems.join('; ') : 'ATTACK CHECK OK');
  process.exit(r.problems.length ? 1 : 0);
}
