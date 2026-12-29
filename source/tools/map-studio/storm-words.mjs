// storm-words.mjs (29 Dec 2026): the words that ask for an ion storm. By itself, because a wish is read before the game data is there
const STRIKES = String.raw`ion (?:cannons? |beam )?(?:storms?|strikes?|beams?|rain|showers?|blasts?)|(?:storms?|rain|showers?) of ion (?:cannons?|beams?|strikes?)|ion cannons? (?:storms?|that (?:fire|strike|go off))|random ion cannons?`;
const ASKS = new RegExp('\\b(?:' + STRIKES + ')\\b', 'i'), NONE = new RegExp('\\b(?:no|without|not any|skip|leave out)\\s+(?:(?:a|an|any|the)\\s+)?(?:' + STRIKES + ')\\b', 'i');
export const wantsStorm = (wish) => ASKS.test(wish ?? '') && !NONE.test(wish ?? '');
// "an ion storm with 12 strikes"
export const strikesIn = (wish) => { const n = +(/\b(\d{1,2}) (?:ion |strikes?|beams?|places|spots|points)/i.exec(String(wish ?? ''))?.[1] ?? 20); return Math.max(4, Math.min(40, 2 * Math.round(n / 2))); };
