// sky-plans.mjs (29 Dec 2026): where meteors, gas shells, air strikes and nuclear strikes come down. How they work in the game: ../renegade-builder/sky-strikes.mjs
import { openness } from '../renegade-builder/outline.mjs'; import { heightAt } from '../renegade-builder/terrain-field.mjs'; import { KINDS, fall, long, reach } from '../renegade-builder/sky-strikes.mjs'; import { RULE as RAIN } from '../renegade-builder/rocket-rain.mjs';
import { ground, inBase } from './teleporters.mjs'; import { dice, waves } from './waves.mjs';
export const WAVE = { meteor: 3, gas: 2, airstrike: 2 };   // nuclear strikes always come one by one
export { strikesAsked } from './sky-words.mjs';
export const RULE = { gun: 6, gate: 6, step: 4, hill: 9, under: 14 };   // gun, gate: metres a blast stays away from a gun of a base and from a gate
const WAYS = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)]), flip = (p) => [-p[0], p[1]];
function hitsOf(kind, w, s) { const K = KINDS[kind]; if (K.line) return K.line.map((v) => [v * w[0], v * w[1]]); return Array.from({ length: K.n }, (_, k) => { const a = s * 6.28 + k * 2 * Math.PI / K.n + 0.2 * Math.sin(k * 2.4), r = K.ring[0] + (K.ring[1] - K.ring[0]) * ((k * 0.618 + s) % 1); return [r * Math.cos(a), r * Math.sin(a)]; }); }
// no hill in the way: for a plane along its whole path over the map, for what falls over the last 100 m
function clear(d, kind, p, z) { const K = KINDS[kind], H = (x, y) => Math.max(heightAt(d, x, y), heightAt(d, -x, y)); if (kind === 'nuke') return true;
  if (K.alt) { for (let s = -400; s <= 400; s += 8) { const x = p.at[0] + p.from[0] * s, y = p.at[1] + p.from[1] * s; if (Math.abs(x) < d.extent.x && Math.abs(y) < d.extent.y && H(x, y) > z + K.alt - RULE.under) return false; }
    const T = fall(K); return p.hits.every(([i, j]) => { const h = H(p.at[0] + i, p.at[1] + j); return [0.7, 0.8, 0.9, 0.96].every((q) => H(p.at[0] + i - p.from[0] * K.speed * T * (1 - q), p.at[1] + j - p.from[1] * K.speed * T * (1 - q)) < z + K.alt - (z + K.alt - h) * q * q + 0.5); }); }
  const tan = Math.tan(K.dive * Math.PI / 180); return p.hits.every(([i, j]) => { const x = p.at[0] + i, y = p.at[1] + j, h = heightAt(d, x, y); return [6, 14, 24, 36, 50, 70].every((s) => H(x - p.from[0] * s, y - p.from[1] * s) < h + s * tan - 1.5); }); }
export function addStrikes(design, asked = {}, wave) {
  let d = structuredClone(design); const N = d.terrain?.network, made = {}, left = []; if (!N?.outline) return { design, report: { made: 0, why: 'this kind of map (streets) has no open ground for it yet' } };
  const g = ground(d), W = d.extent.x, Y = d.extent.y, things = [...(d.turrets ?? []).map((t) => [Array.isArray(t) ? t : t.at, RULE.gun]), ...(d.extra_models ?? []).filter((m) => m.teleporter).map((m) => [m.at, m.model === 'rl-tankgate' ? RULE.gate + 10 : RULE.gate])];
  for (const [kind, want] of Object.entries(asked)) {
    const K = KINDS[kind]; if (!K) continue; const count = want === true ? K.places : want, far = reach(kind) - K.blast[0], free = [], others = [...(d.sky_strikes ?? []).map((p) => ({ at: p.at, hits: p.hits, blast: KINDS[p.kind].blast[0] })), ...(d.rocket_rain ?? []).map((p) => ({ at: p.at, hits: p.hits, blast: RAIN.blast })), ...(d.ion_storm ?? []).map((p) => ({ at: p.at, hits: [[0, 0]], blast: 16 }))];
    const wet = (x, y) => g.wet(x, y) || g.shut.some((q) => x > q[0] && x < q[1] && y > q[2] && y < q[3]) || g.things.some((q) => x > q[0] - 1.5 && x < q[1] + 1.5 && y > q[2] - 1.5 && y < q[3] + 1.5);
    for (let x = -W + 24; x <= -10; x += 4) for (let y = -Y + 24; y <= Y - 24; y += 4) {
      if (inBase(x, y, 6) || openness(N.outline, x, y) < 6 || wet(x, y) || wet(-x, y)) continue; const z = heightAt(d, x, y); if (Math.abs(heightAt(d, -x, y) - z) > 1.5) continue;
      for (const [w, from] of WAYS.entries()) {
        const hits = hitsOf(kind, from, (x * 0.37 + y * 0.11 + 100 + w * 0.083) % 1).map((h) => h.map((v) => +v.toFixed(2))), spots = hits.map(([i, j]) => [x + i, y + j]); if (spots.some(([a, b]) => Math.abs(a) > W - 8 || Math.abs(b) > Y - 8 || inBase(a, b, K.blast[0] + 1))) continue;
        const both = [...spots, ...spots.map(flip)]; if (both.some(([a, b]) => wet(a, b) || things.some(([p, r]) => Math.hypot(a - p[0], b - p[1]) < K.blast[0] + r))) continue; const off = both.map(([a, b]) => Math.abs(heightAt(d, a, b) - z)); if (off.some((v) => v > RULE.hill) || off.filter((v) => v < RULE.step).length < off.length * 0.6 || spots.filter(([a, b]) => openness(N.outline, a, b) > 2).length < hits.length * 0.6) continue;
        // no blast where the object of another film stands, its twin across the middle included
        if (spots.some(([a, b]) => Math.hypot(a + x, b - y) < K.blast[0] + 1) || others.some((o) => both.some(([a, b]) => Math.hypot(a - o.at[0], b - o.at[1]) < K.blast[0] + 1) || o.hits.some(([i, j]) => [x, -x].some((q) => Math.hypot(o.at[0] + i - q, o.at[1] + j - y) < o.blast + 1)))) continue;
        const p = { kind, at: [x, y], from: from.map((v) => +v.toFixed(4)), hits }; if (!clear(d, kind, p, z)) continue; free.push(p); break;
      }
    }
    // spread over the map: always the free place that lies furthest from those taken; and no blast on the film of another of its own kind
    const pick = [], gap = (p, q) => Math.min(Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1]), Math.hypot(p.at[0] + q.at[0], p.at[1] - q.at[1])), hurts = (p, q) => p.hits.some(([i, j]) => [q.at, flip(q.at)].some((o) => Math.hypot(p.at[0] + i - o[0], p.at[1] + j - o[1]) < K.blast[0] + 1));
    if (free.length) pick.push(free.reduce((a, p) => (Math.hypot(p.at[0] + 60, p.at[1]) < Math.hypot(a.at[0] + 60, a.at[1]) ? p : a))); while (free.length && pick.length < count / 2) { let best = null, most = K.space; for (const p of free) { const m = Math.min(...pick.map((q) => gap(p, q))); if (m > most && !pick.some((q) => hurts(p, q) || hurts(q, p))) { most = m; best = p; } } if (!best) break; pick.push(best); }
    const all = pick.flatMap((p) => [p, { ...p, at: flip(p.at), from: flip(p.from), hits: p.hits.map(flip) }]), n = all.length; if (!n) { left.push({ kind, says: K.says, why: 'no open ground far enough from the bases' }); continue; }
    const roll = dice(kind + d.name + W + Y), size = Math.min(n, kind === 'nuke' ? 1 : wave ?? WAVE[kind] ?? 1), when = waves(n, size, { first: K.first, pause: K.apart, film: long(kind) }, roll); d.sky_strikes = [...(d.sky_strikes ?? []), ...all.map((p, i) => ({ ...p, ...when[i] }))]; made[kind] = { places: n, wave: size, every: K.apart, reach: +(far + K.blast[0]).toFixed(0) };
  }
  const says = Object.entries(made).map(([k, m]) => KINDS[k].says + ': ' + m.places + ' places outside the bases, ' + (m.wave > 1 ? 'waves of ' + m.wave + ', ' : '') + KINDS[k].one + ' about every ' + m.every + ' seconds, hurting both teams within ' + KINDS[k].blast[0] + ' m of each hit' + (KINDS[k].cloud ? '; the gas stays for ' + KINDS[k].cloud.for + ' seconds' : '')).join('. ');
  return { design: Object.keys(made).length ? d : design, report: { made: Object.values(made).reduce((s, m) => s + m.places, 0), kinds: made, ...(left.length && { left }), ...(says ? { says: says + '. Base buildings are out of reach. It is all in the map file: nobody downloads anything' } : { why: left.map((l) => l.says + ': ' + l.why).join('; ') || 'nothing was asked for' }) } };
}
