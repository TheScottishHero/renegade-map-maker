// waves.mjs (30 Dec 2026, the owner: "can they be randomly around the map and in batches, so it could be a few at once staggered, or like 10"): where and when strikes come down.
// The game cannot choose a random place by itself (spawn.cpp takes the spawn point furthest from the player), so the places are thrown at random when the map is made, and fired in waves:
// which places belong to a wave, the moments between two strikes of it and the pause between two waves are uneven. The same map always gets the same throw
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export function dice(seed) { let a = hash(seed); return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const mixed = (list, roll) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(roll() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; };
// up to `count` of the free places, thrown at random, none nearer than `apart` to another. The best of some throws
export function scatter(free, count, apart, roll, at = (p) => p) {
  let best = []; for (let go = 0; go < 60 && best.length < count; go++) { const got = []; for (const p of mixed(free, roll)) { if (got.length >= count) break; if (got.every((q) => Math.hypot(at(p)[0] - at(q)[0], at(p)[1] - at(q)[1]) > apart)) got.push(p); } if (got.length > best.length) best = got; }
  return best;
}
// n strikes in waves of `size`: [{ wait, round }]. wait: seconds until its first film moves; round: after so many seconds it starts again. film: how long one film lasts
export function waves(n, size, { first, pause, stagger = [0.5, 1.8], film }, roll) {
  const order = mixed(Array.from({ length: n }, (_, i) => i), roll), out = []; let t = first;
  order.forEach((i, k) => { if (k && k % size === 0) t += pause * (0.75 + roll() * 0.5); else if (k) t += stagger[0] + roll() * (stagger[1] - stagger[0]); out[i] = +t.toFixed(2); });
  const round = Math.ceil(Math.max(...out) + film + 12); return out.map((wait) => ({ wait, round }));
}
// "in waves of 10", "10 at once", "batches of five", "one at a time"
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }, N = '(\\d{1,2}|' + Object.keys(WORDS).join('|') + ')';
const SAYS = [new RegExp('\\b(?:waves?|batch(?:es)?|groups?|volleys) of (?:about |up to )?' + N + '\\b', 'i'), new RegExp('\\b' + N + ' (?:[a-z]+ ){0,2}(?:at once|at a time|at the same time|together)\\b', 'i')];
// the same wish without those words: "waves of 10 ion strikes" does not ask for ten places
export const waveless = (wish) => SAYS.reduce((t, r) => t.replace(r, ' '), String(wish ?? ''));
export const waveIn = (wish) => { const m = SAYS.map((r) => r.exec(String(wish ?? ''))?.[1]).find(Boolean), n = m && (WORDS[m.toLowerCase()] ?? +m); return n ? Math.max(1, Math.min(10, n)) : undefined; };
