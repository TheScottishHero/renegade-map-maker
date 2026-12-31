// rocket-words.mjs (29 Dec 2026): the words that ask for a rocket bombardment. By itself, because a wish is read before the game data is there
const R = String.raw`(?:mrls|mlrs|rockets?(?: artillery)?|missiles?)`, H = String.raw`(?:barrages?|bombardments?|rains?|showers?|salvos?|salvoes|storms?|strikes?|attacks?|shelling)`;
const RAIN = String.raw`${R}(?: ${R})? ${H}|${H} (?:of|from|with|by) (?:the |an? )?(?:falling )?${R}(?: ${R})?|falling (?:rockets|missiles)|rockets? (?:falls?|falling|raining|come down)|(?<!(?:artillery|gas|chemical|meteor|meteorite|asteroid|tiberium|shell) )bombardments?(?! by artillery)`; // 31 Dec: artillery alone is the barrage of shells (sky-words.mjs)
const ASKS = new RegExp('\\b(?:' + RAIN + ')\\b', 'i'), NONE = new RegExp('\\b(?:no|without|not any|skip|leave out)\\s+(?:(?:a|an|any|the)\\s+)?(?:' + RAIN + ')\\b', 'i');
export const wantsRain = (wish) => ASKS.test(wish ?? '') && !NONE.test(wish ?? '');
// "a rocket bombardment" is no wish for a rocket launch pad: the words are taken out before the places are read
export const withoutRain = (wish) => String(wish ?? '').replace(new RegExp('\\b(?:' + RAIN + ')\\b', 'gi'), ' ');
// "a rocket barrage on 8 places"
export const salvosIn = (wish) => { const n = +(/\b(\d{1,2}) (?:salvos?|salvoes|barrages?|bombardments?|rocket (?:strikes?|barrages?)|places|spots)\b/i.exec(String(wish ?? ''))?.[1] ?? 24); return Math.max(2, Math.min(24, 2 * Math.round(n / 2))); };
