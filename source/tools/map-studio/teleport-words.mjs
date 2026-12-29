// teleport-words.mjs (29 Dec 2026): the words that ask for teleporters. By itself, because a wish is read before the game data is there
export const TELEPORT = /\b(?:tele(?:port(?:er|ers|s|ation|ing)?|[- ]?pads?)|warp (?:pads?|gates?)|portals?(?! yard)|star ?gates?)\b/i;
const NONE = /\b(?:no|without|not any|avoid|skip|leave out)\s+(?:(?:a|an|any|the)\s+)?(?:working\s+)?(?:tele(?:port\w*|[- ]?pads?)|portals?|star ?gates?|warp (?:pads?|gates?))\b/i;
// "teleporters from the base to the castle": the two ends somebody names, as they were said. teleporters.mjs finds the places
const NUM = String.raw`\(?-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\)?`, END = String.raw`(${NUM}|[a-z][a-z' ]{1,40}?)`;
export function waysIn(wish) { const m = new RegExp(TELEPORT.source + String.raw`[a-z ]{0,30}?\b(?:from|between)\s+` + END + String.raw`\s+(?:to|and|into)\s+` + END + String.raw`(?=\s*(?:$|[.;!?]|,|\band\b|\bwith\b|\bplus\b|\bon\b|\bin (?:this|the|my) map\b))`, 'i').exec(String(wish ?? '')); return m ? { from: m[1].trim(), to: m[2].trim() } : null; }
// 29 Dec: a gate for tanks is another thing than a gate for soldiers: "tank gates", "a teleporter for tanks", "a big stargate the mammoth fits through"
const T = '(?:tele(?:port(?:er|ers|s|ation)?|[- ]?pads?)|portals?(?! yard)|star ?gates?|warp (?:pads?|gates?)|ring gates?)', V = '(?:tanks?|vehicles?|mammoths?)', TANK = new RegExp('\\b(?<!steel )(?:' + V + "(?:[- ]size[d]?)? (?:" + T + '|gates?)|(?:big|large|huge|giant) ' + T + '|' + T + '[a-z ]{0,12}? (?:for|that fits?|fit for|the size of|big enough for) (?:the |a |our |all |both |big |mammoth )*' + V + ')(?: too| as well| tanks?)?', 'i');
const NOTANK = new RegExp('\\b(?:no|without|not any|skip|leave out) (?:any |a )?(?:' + V + ' (?:' + T + '|gates?))', 'i');
export const wantsTankGates = (wish) => TANK.test(wish ?? '') && !NOTANK.test(wish ?? '');
// the harvester's own gate (29 Dec): "a harvester gate", "teleporters for the harvesters", "a gate for harvesters to the north side". One end is always its base, so one place is enough
const HV = "(?:tiberium )?harvest[eo]rs?(?:'s?)?", HARVEST = new RegExp('\\b(?:' + HV + ' (?:ring )?(?:' + T + '|gates?)|(?:(?:big|large|ring) )?(?:' + T + '|gates?) (?:for|that fits?) (?:[a-z]+ (?:and|,) )?(?:the |a |both |each |all )*' + HV + ')', 'i');
const NOHARVEST = new RegExp('\\b(?:no|without|not any|skip|leave out) (?:any |a )?' + HV + ' (?:' + T + '|gates?)', 'i');
export const wantsHarvesterGates = (wish) => HARVEST.test(wish ?? '') && !NOHARVEST.test(wish ?? '');
const after = (wish, what) => { const w = String(wish ?? ''), m = what.exec(w); return m ? w.slice(m.index + m[0].length).replace(/^[a-z]+/i, '') : ''; };
export function harvesterWaysIn(wish) { const s = after(wish, HARVEST), w = waysIn('teleporters' + s); if (w && new RegExp('^[a-z ]{0,30}?\\b(?:from|between)\\b', 'i').test(s)) return w; const m = new RegExp('^\\s*(?:to|at|near|by|with (?:the|its|their) (?:tiberium )?field (?:at|near|by|in|on)|and (?:the|its|their) (?:tiberium )?field (?:at|near|by|in|on))\\s+' + END + '(?=\\s*(?:$|[.;!?]|,|\\band\\b|\\bwith\\b|\\bplus\\b))', 'i').exec(s); return m ? { to: m[1].trim() } : null; }
// two ends belong to the gates they are said with: "teleporters from the base to the castle and tank gates from the base to the south"
export const tankWaysIn = (wish) => waysIn('teleporters' + after(wish, TANK));
// what is left when the words about tanks are gone: a wish for tank gates alone gets no gates for soldiers
export const forSoldiers = (wish) => { let w = String(wish ?? ''); for (const [want, r] of [[wantsHarvesterGates, HARVEST], [wantsTankGates, TANK]]) if (want(wish)) w = w.replace(new RegExp(r.source + String.raw`(?:[a-z ]{0,30}?\b(?:from|between)\s+` + END + String.raw`\s+(?:to|and|into)\s+` + END + String.raw`(?=\s*(?:$|[.;!?]|,|\band\b|\bwith\b|\bplus\b)))?`, 'gi'), 'thing'); return w; };
export const wantsTeleporters = (wish) => { const w = forSoldiers(wish); return TELEPORT.test(w) && !NONE.test(w); };
// the wish without its gates: "tank gates from the front gate" was also heard as a guarded gate in a cave
export const withoutGates = (wish) => { let w = forSoldiers(wish); if (w !== String(wish ?? '')) w = w.replace(/\bthing\b/g, ' '); return wantsTeleporters(w) ? w.replace(new RegExp(TELEPORT.source + String.raw`[a-z ]{0,30}?\b(?:from|between)\s+` + END + String.raw`\s+(?:to|and|into)\s+` + END + String.raw`(?=\s*(?:$|[.;!?]|,|\band\b|\bwith\b|\bplus\b|\bon\b|\bin (?:this|the|my) map\b))`, 'gi'), ' ') : w; };
