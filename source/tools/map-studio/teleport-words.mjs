// teleport-words.mjs (29 Dec 2026): the words that ask for teleporters. By itself, because a wish is read before the game data is there
export const TELEPORT = /\b(?:tele(?:port(?:er|ers|s|ation|ing)?|[- ]?pads?)|warp (?:pads?|gates?)|portals?(?! yard)|star ?gates?)\b/i;
const NONE = /\b(?:no|without|not any|avoid|skip|leave out)\s+(?:(?:a|an|any|the)\s+)?(?:working\s+)?(?:tele(?:port\w*|[- ]?pads?)|portals?|star ?gates?|warp (?:pads?|gates?))\b/i;
// "teleporters from the base to the castle": the two ends somebody names, as they were said. teleporters.mjs finds the places
const NUM = String.raw`\(?-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\)?`, END = String.raw`(${NUM}|[a-z][a-z' ]{1,40}?)`;
export function waysIn(wish) { const m = new RegExp(TELEPORT.source + String.raw`[a-z ]{0,30}?\b(?:from|between)\s+` + END + String.raw`\s+(?:to|and|into)\s+` + END + String.raw`(?=\s*(?:$|[.;!?]|,|\band\b|\bwith\b|\bplus\b|\bon\b|\bin (?:this|the|my) map\b))`, 'i').exec(String(wish ?? '')); return m ? { from: m[1].trim(), to: m[2].trim() } : null; }
// 29 Dec: a gate for tanks is another thing than a gate for soldiers: "tank gates", "a teleporter for tanks", "a big stargate the mammoth fits through"
const T = '(?:tele(?:port(?:er|ers|s|ation)?|[- ]?pads?)|portals?(?! yard)|star ?gates?|warp (?:pads?|gates?)|ring gates?)', V = '(?:tanks?|vehicles?|mammoths?|harvesters?)', TANK = new RegExp('\\b(?:' + V + "(?:[- ]size[d]?)? (?:" + T + '|gates?)|(?:big|large|huge|giant) ' + T + '|' + T + '[a-z ]{0,12}? (?:for|that fits?|fit for|the size of|big enough for) (?:the |a |our |all |both |big |mammoth )*' + V + ')(?: too| as well| tanks?)?', 'i');
const NOTANK = new RegExp('\\b(?:no|without|not any|skip|leave out) (?:any |a )?(?:' + V + ' (?:' + T + '|gates?))', 'i');
export const wantsTankGates = (wish) => TANK.test(wish ?? '') && !NOTANK.test(wish ?? '');
export const tankWaysIn = (wish) => waysIn(String(wish ?? '').replace(TANK, 'teleporters'));
// what is left when the words about tanks are gone: a wish for tank gates alone gets no gates for soldiers
export const forSoldiers = (wish) => String(wish ?? '').replace(new RegExp(TANK.source, 'gi'), wantsTankGates(wish) ? 'thing' : '$&');
export const wantsTeleporters = (wish) => { const w = forSoldiers(wish); return TELEPORT.test(w) && !NONE.test(w); };
