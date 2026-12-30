// rocket-rains.mjs (29 Dec 2026): when a map is shelled with rockets, and where they come down. How it works in the game: ../renegade-builder/rocket-rain.mjs
import { openness } from '../renegade-builder/outline.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { RULE as RAIN, long } from '../renegade-builder/rocket-rain.mjs';
import { ground, inBase } from './teleporters.mjs';
export { salvosIn, wantsRain } from './rocket-words.mjs';

import { dice, scatter, waves } from './waves.mjs';

export const WAVE = { size: 4, pause: 30 };
export const RULE = { base: 24, gun: 26, gate: 26, apart: 26, ion: 32, cliff: 6, step: 3.5, hill: 9, level: 0.6 };
const WAYS = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)]);
// the eight places round the middle, a little uneven, and in an order that jumps about
const ringOf = (n, turn) => Array.from({ length: n }, (_, k) => { const s = (k * 3) % n, a = turn + s * 2 * Math.PI / n + 0.22 * Math.sin(k * 2.4 + turn), r = RAIN.ring[0] + (RAIN.ring[1] - RAIN.ring[0]) * ((k * 0.618 + turn) % 1); return [r * Math.cos(a), r * Math.sin(a)].map((v) => +v.toFixed(2)); });
export function addRain(design, count = 24, wave) {
  const d = structuredClone(design), N = d.terrain?.network, no = (why) => ({ design, report: { made: 0, why } }); if (!N?.outline) return no('this kind of map (streets) has no open ground for the rockets yet');
  const g = ground(d), W = d.extent.x, H = d.extent.y, half = Math.max(count, wave === undefined ? 0 : Math.min(30, 3 * wave)) / 2, shy = [...(d.turrets ?? []).map((t) => [Array.isArray(t) ? t : t.at, RULE.gun]), ...(d.extra_models ?? []).filter((m) => m.teleporter).map((m) => [m.at, m.model === 'rl-tankgate' ? RULE.gate + 14 : RULE.gate]), ...(d.ion_storm ?? []).map((p) => [p.at, RULE.ion])], both = (x) => [x, -x], free = [];
  for (let x = -W + 24; x <= -18; x += 4) for (let y = -H + 24; y <= H - 24; y += 4) {
    if (inBase(x, y, RULE.base) || openness(N.outline, x, y) < RULE.cliff || g.shut.some((q) => both(x).some((v) => v > q[0] - 3 && v < q[1] + 3) && y > q[2] - 3 && y < q[3] + 3) || shy.some(([p, r]) => both(x).some((v) => Math.hypot(v - p[0], y - p[1]) < r))) continue;
    const hits = ringOf(RAIN.rockets, (x * 0.37 + y * 0.11 + 100) % 1), z = heightAt(d, x, y); const off = hits.map(([i, j]) => Math.max(...[[x + i, y + j], [-x - i, y + j]].map(([a, b]) => (g.wet(a, b) || g.shut.some((q) => a > q[0] && a < q[1] && b > q[2] && b < q[3]) || g.things.some((q) => a > q[0] - 1.5 && a < q[1] + 1.5 && b > q[2] - 1.5 && b < q[3] + 1.5) ? 99 : Math.abs(heightAt(d, a, b) - z)))));
    if (off.some((v) => v > RULE.hill) || off.filter((v) => v < RULE.step).length < RULE.level * RAIN.rockets) continue;   // most of them come down where people walk; one or two may hit the hillside
    // a way in that no hill bars: 70 m of it lie open in front of every rocket
    const tan = Math.tan(RAIN.dive * Math.PI / 180), from = WAYS.map((w) => [w, Math.max(...hits.flatMap(([i, j]) => [6, 14, 24, 36, 50, 70].flatMap((s) => [1, -1].map((m) => heightAt(d, m * (x + i - w[0] * s), y + j - w[1] * s) - heightAt(d, m * (x + i), y + j) - s * tan))))]).sort((a, b) => a[1] - b[1])[0]; if (from[1] > -1.5) continue; free.push({ at: [x, y], hits, from: from[0].map((v) => +v.toFixed(4)) });
  }
  if (!free.length) return no('no open level ground outside the bases'); const roll = dice('rockets ' + d.name + W + H), at = scatter(free, half, RULE.apart, roll, (p) => p.at);
  const all = at.flatMap((p) => [p, { at: [-p.at[0], p.at[1]], hits: p.hits.map(([i, j]) => [-i, j]), from: [-p.from[0], p.from[1]] }]), n = all.length, size = Math.min(wave ?? WAVE.size, n), when = waves(n, size, { first: RAIN.first, pause: size === 1 ? RAIN.apart : WAVE.pause, film: long() }, roll);
  d.rocket_rain = all.map((p, i) => ({ ...p, ...when[i] }));
  return { design: d, report: { made: n, every: size === 1 ? RAIN.apart : WAVE.pause, wave: size, says: 'a rocket bombardment: ' + n + ' random places outside the bases, ' + (size === 1 ? 'a salvo of ' + RAIN.rockets + ' MRLS rockets about every ' + RAIN.apart : size + ' salvos of ' + RAIN.rockets + ' MRLS rockets nearly at once (' + size * RAIN.rockets + ' rockets), about every ' + WAVE.pause) + ' seconds. They whistle in for 4 seconds, then each one hurts every soldier and vehicle within ' + RAIN.blast + ' m, of both teams. Base buildings are not hurt' } };
}
