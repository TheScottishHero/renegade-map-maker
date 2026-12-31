// sky-words.mjs (29 Dec 2026): the words that ask for something coming down out of the sky, one list for every kind (../renegade-builder/sky-strikes.mjs). By itself: a wish is read before the game data is there
const H = String.raw`(?:showers?|storms?|rains?|strikes?|attacks?|bombardments?|raids?|barrages?|runs?)`, KIND = {
  meteor: String.raw`(?:meteors?|meteorites?|asteroids?|fireballs?) ${H}|${H} of (?:burning )?(?:meteors|meteorites|asteroids|fireballs)|falling (?:meteors|meteorites|asteroids|fireballs)|(?:meteors|meteorites|fireballs) (?:falling|raining|come down)`,
  gas: String.raw`(?:tiberium |poison )?(?:gas|chemical) (?:shells?|strikes?|attacks?|bombs?|bombardments?|barrages?|missiles?)|tiberium (?:strikes?|bombardments?|bombs?|rain|shells?)|toxic rain`,
  airstrike: String.raw`air ?strikes?|air ?raids?|bombing (?:runs?|raids?)|(?:a-?10|bomber)s? ${H}|(?:a-?10|bomber)s? (?:flying|fly) over`,
  barrage: String.raw`(?<!rocket )artillery (?:barrages?|bombardments?|strikes?|fire|attacks?)|(?:creeping|rolling|shell) barrages?|(?:shelling|bombardments?) by artillery`,
  napalm: String.raw`napalm(?: (?:runs?|strikes?|attacks?|bombs?|bombings?|drops?))?|fire ?bomb(?:s|ings?)?`,
  eruption: String.raw`tiberium (?:eruptions?|vents?|geysers?)|(?:eruptions?|geysers?|vents?) of tiberium(?: gas)?|(?:erupting|exploding) tiberium`,
  volcano: String.raw`volcan(?:o|ic) (?:eruptions?|erupts?|bombs?)|(?:erupting|active) volcano(?:es)?|volcano(?:es)? (?:that erupts?|erupting)|lava (?:bombs?|rain|eruptions?)|eruptions? of (?:a |the )?volcano`,
  quake: String.raw`earth ?quakes?|quakes?|tremors?|seismic (?:shocks?|activity)`,
  mines: String.raw`mine ?(?:drops?|fields? drops?|laying)|(?:dropped|scattered|air ?dropped|falling) (?:mines|mine ?fields?)|(?:planes?|bombers?) (?:that )?(?:drop|drops|dropping|scatter|scattering) mines`,
  supply: String.raw`(?:supply|supplies|weapons?|ammo|crate|care package) (?:air ?)?drops?|air ?dropped (?:supplies|crates|weapons)|(?:crates|supplies) (?:on|by) parachutes?`,
  // 31 Dec: these are events and no strikes (../renegade-builder/map-events.mjs), asked for in the same way
  vehicle: String.raw`(?:vehicle|tank|car)s? (?:air ?)?drops?|air ?dropped (?:vehicles?|tanks?)|(?:vehicles?|tanks?) (?:on|by) (?:a )?parachutes?|free tanks?`,
  teamship: String.raw`(?:team|own|friendly|callable|called|allied) gunships?|gunships? (?:that |which |to )?(?:(?:can be |you |players? |we |is |are )?(?:call(?:ed|s)?|summon(?:ed|s)?)|(?:for|of|on) (?:each|both|the|your|my|own|a|every) (?:own )?(?:teams?|sides?)|(?:only )?(?:attack|shoot|hit|fight)(?:s|ing)? (?:at )?(?:only )?the (?:other|opposite|enemy|opposing)(?: team| side)?)|call(?:s|ing)? (?:in )?(?:a |the )?gunships?`,
  gunship: String.raw`(?:neutral |circling |hostile |enemy )*gunships?|circling (?:helicopters?|apaches?|orcas?)|(?:helicopters?|apaches?|orcas?) (?:that )?circl(?:es?|ing)`,
  mutants: String.raw`mutant (?:attacks?|raids?|waves?|ambush(?:es)?|nests?)|(?:attacks?|raids?|ambush(?:es)?) (?:by|of|from) mutants|mutants (?:that )?attack(?:s|ing)?|(?:roaming|wild|hostile|angry) mutants`,
  power: String.raw`power (?:cuts?|failures?|outages?)|black ?outs?|(?:base )?defen[cs]es? (?:that )?(?:go|going|switch|switching|turn|turning|shut|shutting) (?:off|down)`,
  nuke: String.raw`(?:nuclear|nuke|atomic|atom) (?:strikes?|bombs?|missiles?|attacks?|blasts?|explosions?)|nukes`,
};
export const KINDS = Object.keys(KIND), EVENTS = ['vehicle', 'gunship', 'teamship', 'mutants', 'power'];
// what starts a strike by hand. "timed", "by itself" or "also": it comes by itself as well
const THING = String.raw`(?:switch(?:es)?|consoles?|buttons?|levers?)`, SPOT = String.raw`(?:spots?|pads?|plates?|points?|markers?|zones?)`, STARTS = String.raw`(?:that|which|to) (?:\w+ )?(?:starts?|calls?|triggers?|sets? off|launch(?:es)?|fires?|begins?)`;
const HAND = { switch: String.raw`(?:(?:started|triggered|called|launched|set off) )?(?:by|with|from|using|at) (?:pressing )?(?:an? |the )?${THING}|${THING} ${STARTS}|press(?:ed|es|ing)? (?:an? |the )?${THING}`,
  trigger: String.raw`(?:(?:started|triggered|called|launched|set off) )?(?:by|with|from|using|at) (?:an? |the )?trigger ${SPOT}|trigger ${SPOT}|${SPOT} (?:on the ground )?${STARTS}|(?:(?:started|triggered|called|set off) by )?(?:step(?:s|ping)?|walk(?:s|ing)?|driv(?:es?|ing)|run(?:s|ning)?) (?:on|onto|over|into) (?:an? |the )?(?:marked )?${SPOT}` };
const hand = (k, f = 'i') => new RegExp('\\b(?:' + HAND[k] + ')\\b', f);
const NO = String.raw`\b(?:no|without|not any|skip|leave out)\s+(?:(?:a|an|any|the)\s+)?`, re = (k, f = 'i') => new RegExp('\\b(?:' + KIND[k] + ')\\b', f), not = (k) => new RegExp(NO + '(?:' + KIND[k] + ')\\b', 'i');
// { meteor: how many places, or true for as many as usual }
export function strikesAsked(wish) {
  const w = String(wish ?? ''), out = {}; for (const k of KINDS) if (re(k).test(w) && !not(k).test(w)) { const n = +(new RegExp(String.raw`\b(\d{1,2}) (?:${KIND[k]})\b`, 'i').exec(w)?.[1] ?? new RegExp(String.raw`(?:${KIND[k]}) (?:on|at|in) (\d{1,2}) (?:places|spots|points)\b`, 'i').exec(w)?.[1] ?? 0); out[k] = n ? Math.max(2, Math.min(12, 2 * Math.round(n / 2))) : true; } 
  // a gunship somebody calls is a gunship of the own team. Only a spot can ask the game for the team, so a switch becomes a spot here
  const called = Object.keys(HAND).some((k) => hand(k).test(w)), timed = /\b(?:timer|timed|by (?:itself|themselves)|also|as well)\b/i.test(w); if (out.gunship && (out.teamship || called)) { const places = out.gunship; delete out.gunship; out.teamship = places; if (timed) out.gunship = true; }
  const by = Object.keys(HAND).filter((k) => hand(k).test(w)); if (by.length && Object.keys(out).every((k) => EVENTS.includes(k))) { if (out.teamship) return out; if (!/\b(?:strikes?|storm|attacks?|bomb|disaster)/i.test(w)) return Object.keys(out).length ? out : null; out.meteor = true; }
  for (const k of by) out[k] = true; if (by.length && /\b(?:timer|timed|by (?:itself|themselves)|also|as well)\b/i.test(w)) out.timed = true; return Object.keys(out).length ? out : null;
}
// "a meteor shower" is no wish for a crater, nor "an air strike" for an airbase: these words are taken out before the cards read the wish
export const withoutStrikes = (wish) => { const s = KINDS.reduce((t, k) => t.replace(re(k, 'gi'), ' '), String(wish ?? '')); return strikesAsked(wish) ? Object.keys(HAND).reduce((t, k) => t.replace(hand(k, 'gi'), ' '), s) : s; };
