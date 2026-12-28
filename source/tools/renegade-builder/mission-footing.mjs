// mission-footing.mjs (8 Dec 2026): do whole buildings and pieces from missions (design.extra_models) stand properly? The other
// ground checks measure from a piece's file origin, which for these can be 60 m from where it stands, so they check this instead.
//   node mission-footing.mjs <design>
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { heightAt } from './terrain-field.mjs';
import { boxOf } from './zones.mjs';
import { isReal, realBlocks, realSize } from './real-pieces.mjs';

const INTO_ROCK = /wall|fence|barrier|cliff|rock/i;   // these are meant to run into a slope

// a built piece (real-pieces.mjs) is judged where it really touches the ground: each leg, kerb or box of it. A tunnel front has a hill behind
// and over it, so for a front it is the ground a soldier or tank crosses, just outside and just inside the opening, that must be level with it.
export function realFooting(d, m) {
  const base = m.z - realSize(m.model).lo[2], front = /^rl-(conc|brick|timb|blast|rock)-(\d+)$/.exec(m.model), out = [], at = m.model + ' at ' + m.at.join(',');
  if (front) {
    const half = +front[2] / 2 - 1, { lo, hi } = realSize(m.model), a = (m.yaw ?? 0) * Math.PI / 2, mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
    const world = (x, y) => [m.at[0] + (x - mid[0]) * Math.cos(a) - (y - mid[1]) * Math.sin(a), m.at[1] + (x - mid[0]) * Math.sin(a) + (y - mid[1]) * Math.cos(a)];
    const off = [-half, 0, half].map((x) => Math.abs(heightAt(d, ...world(x, lo[1] - 1.5)) - base)); if (Math.max(...off) > 0.6) out.push(at + ' has a ' + Math.max(...off).toFixed(1) + ' m step at its opening');
    return out;
  }
  const z = realBlocks(m).flat().map(([x, y]) => heightAt(d, x, y)); if (!z.length) return out;
  if (base - Math.min(...z) > 0.4) out.push(at + ' hangs ' + (base - Math.min(...z)).toFixed(1) + ' m over the ground');
  else if (Math.max(...z) - base > 0.6 && !/perim/.test(m.model)) out.push(at + ' is ' + (Math.max(...z) - base).toFixed(1) + ' m into the ground');
  return out;
}

export function footing(d) {
  const out = [];
  for (const m of d.extra_models ?? []) {
    if (m.under !== undefined) {   // on its own floor (a cave): judged against that floor
      const gap = (m.z ?? Infinity) - m.under;
      if (gap > 0.4 || gap < -1.2) out.push(m.model + ' at ' + m.at + ' is not on its floor (' + gap.toFixed(1) + ' m)');
      continue;
    }
    if (isReal(m.model)) { out.push(...realFooting(d, m)); continue; }
    if (m.anchor || !m.at || m.z < -1 || (m.z > 2 && !m.onHill)) continue;   // underground, or on top of something
    if ((d.terrain.lakes ?? []).some((L) => Math.hypot(m.at[0] - L.c[0], m.at[1] - L.c[1]) < L.r)) continue;   // a fence round a pond
    const [[x0, x1], [y0, y1]] = boxOf({ parts: [{ from: m.from, model: m.model, offset: m.at, yaw: m.yaw ?? 0 }] });
    // the same seating rule as mission-models.mjs: the middle value of the ground on a ring just outside the piece
    const r = Math.max(x1 - x0, y1 - y0) / 2 + 1, grounds = [];
    const ring = [-1, 0, 1].flatMap((i) => [-1, 0, 1].filter((j) => i || j).map((j) => heightAt(d, m.at[0] + i * r, m.at[1] + j * r))).sort((a, b) => a - b);
    const base = m.z ?? ring[4];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) grounds.push(heightAt(d, x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * j / 8));
    const gap = base - Math.min(...grounds), dug = Math.max(...grounds) - base;
    if (gap > 0.4) out.push(m.model + ' at ' + m.at + ' hangs ' + gap.toFixed(1) + ' m over the ground');
    else if (dug > 0.6 && !INTO_ROCK.test(m.model)) out.push(m.model + ' at ' + m.at + ' is ' + dug.toFixed(1) + ' m into the ground');
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = JSON.parse(fs.readFileSync(fileURLToPath(new URL('designs/' + process.argv[2] + '.design.json', import.meta.url)), 'utf8').replace(/^﻿/, ''));
  const bad = footing(d);
  console.log('BUILDING FOOTING: ' + (d.extra_models ?? []).length + ' pieces, ' + bad.length + ' flagged' + bad.map((b) => String.fromCharCode(10) + '  ' + b).join(''));
  process.exit(bad.length ? 1 : 0);
}
