// teleport-words.mjs (29 Dec 2026): the words that ask for teleporters. By itself, because a wish is read before the game data is there
export const TELEPORT = /\b(?:tele(?:port(?:er|ers|s|ation|ing)?|[- ]?pads?)|warp (?:pads?|gates?)|portals?(?! yard)|star ?gates?)\b/i;
const NONE = /\b(?:no|without|not any|avoid|skip|leave out)\s+(?:(?:a|an|any|the)\s+)?(?:working\s+)?(?:tele(?:port\w*|[- ]?pads?)|portals?|star ?gates?|warp (?:pads?|gates?))\b/i;
// "teleporters from the base to the castle": the two ends somebody names, as they were said. teleporters.mjs finds the places
const NUM = String.raw`\(?-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\)?`, END = String.raw`(${NUM}|[a-z][a-z' ]{1,40}?)`;
export function waysIn(wish) { const m = new RegExp(TELEPORT.source + String.raw`[a-z ]{0,30}?\b(?:from|between)\s+` + END + String.raw`\s+(?:to|and|into)\s+` + END + String.raw`(?=\s*(?:$|[.;!?]|,|\band\b|\bwith\b|\bplus\b|\bon\b|\bin (?:this|the|my) map\b))`, 'i').exec(String(wish ?? '')); return m ? { from: m[1].trim(), to: m[2].trim() } : null; }
export const wantsTeleporters = (wish) => TELEPORT.test(wish ?? '') && !NONE.test(wish ?? '');
