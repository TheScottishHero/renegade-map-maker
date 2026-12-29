// sky-words.mjs (29 Dec 2026): the words that ask for something coming down out of the sky, one list for every kind (../renegade-builder/sky-strikes.mjs). By itself: a wish is read before the game data is there
const H = String.raw`(?:showers?|storms?|rains?|strikes?|attacks?|bombardments?|raids?|barrages?|runs?)`, KIND = {
  meteor: String.raw`(?:meteors?|meteorites?|asteroids?|fireballs?) ${H}|${H} of (?:burning )?(?:meteors|meteorites|asteroids|fireballs)|falling (?:meteors|meteorites|asteroids|fireballs)|(?:meteors|meteorites|fireballs) (?:falling|raining|come down)`,
  gas: String.raw`(?:tiberium |poison )?(?:gas|chemical) (?:shells?|strikes?|attacks?|bombs?|bombardments?|barrages?|missiles?)|tiberium (?:strikes?|bombardments?|bombs?|rain|shells?)|toxic rain`,
  airstrike: String.raw`air ?strikes?|air ?raids?|bombing (?:runs?|raids?)|(?:a-?10|bomber)s? ${H}|(?:a-?10|bomber)s? (?:flying|fly) over`,
  nuke: String.raw`(?:nuclear|nuke|atomic|atom) (?:strikes?|bombs?|missiles?|attacks?|blasts?|explosions?)|nukes`,
};
export const KINDS = Object.keys(KIND);
const NO = String.raw`\b(?:no|without|not any|skip|leave out)\s+(?:(?:a|an|any|the)\s+)?`, re = (k, f = 'i') => new RegExp('\\b(?:' + KIND[k] + ')\\b', f), not = (k) => new RegExp(NO + '(?:' + KIND[k] + ')\\b', 'i');
// { meteor: how many places, or true for as many as usual }
export function strikesAsked(wish) {
  const w = String(wish ?? ''), out = {}; for (const k of KINDS) if (re(k).test(w) && !not(k).test(w)) { const n = +(new RegExp(String.raw`\b(\d{1,2}) (?:${KIND[k]})\b`, 'i').exec(w)?.[1] ?? new RegExp(String.raw`(?:${KIND[k]}) (?:on|at|in) (\d{1,2}) (?:places|spots|points)\b`, 'i').exec(w)?.[1] ?? 0); out[k] = n ? Math.max(2, Math.min(12, 2 * Math.round(n / 2))) : true; } return Object.keys(out).length ? out : null;
}
// "a meteor shower" is no wish for a crater, nor "an air strike" for an airbase: these words are taken out before the cards read the wish
export const withoutStrikes = (wish) => KINDS.reduce((s, k) => s.replace(re(k, 'gi'), ' '), String(wish ?? ''));
