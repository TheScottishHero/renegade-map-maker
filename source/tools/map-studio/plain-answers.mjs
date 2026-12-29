// plain-answers.mjs (29 Dec 2026): what a request needs besides an AI. Found by giving Qwen 3.5 and Neutrino-2 the same hard requests: both built a map
// (ten minutes) for "how do I put a map into the game?" and for "like the last one but better", lost "no water", and kept quiet about what no map can have.
import { themeOf } from './expand.mjs';
const MAKES = /\b(?:make|build|create|design|generate|draw|want|need|give me|do me|mak|bild)\b/i;
const ANSWERS = [
  [/\b(?:level ?edit(?:or)?|\.?lvl)\b/i, 'Open the map in the window and press "Put it in the Level Editor". Then start LevelEditor.exe, pick the map, and choose File, Open, Levels and its .lvl. By hand: node map.mjs editor <name>.'],
  [/\b(?:where|find)\b.*\b(?:map|maps|file|files|mix|picture|pictures|screenshots?|saved?)\b/i, 'Every map is in output/maps/<name>. The .mix is in with-base-spawns, the pictures are in pictures. In the window, "Open its folder" takes you there.'],
  [/\b(?:put|get|play|install|copy|load|use|run|start|add|open)\b.*\b(?:game|renegade|map|mix|server)\b/i, 'Open the map in the window and press "Put it in the game". It copies the .mix to the Data folder of Renegade. Then start the game, host a LAN game and pick the map. By hand: copy the .mix from output/maps/<name>/with-base-spawns to that Data folder.'],
  [/\b(?:delete|remove|get rid)\b/i, 'I never delete a map. Press "Open its folder" and delete the folder of the map yourself.'],
  [/\b(?:helicopters?|fly|flying|orca|apache)\b/i, 'Open a finished map and press "Make a flying version". You get a new map with helicopters and ramps to the roofs. The first one stays as it is.'],
  [/\b(?:how long|take long|minutes)\b/i, 'A new map takes about five to ten minutes. A flying version takes less than a minute.'],
  [/\b(?:model|ollama|qwen|neutrino|ai)\b/i, 'The menu AI at the top of the window lists the models that Ollama has. qwen3.5:9b is the one this program is tested with: ollama pull qwen3.5:9b.'],
  [/\b(?:picture|photo|image|drawing|plan|sketch)s?\b/i, 'Yes. Press "Add picture" and say whether it is a plan seen from above or a photo.'],
];
const OTHER = 'Say what the map should be: a land, day, dusk or night, and a few things to find on it. For example: a snowy valley at night with a castle and a bridge. START-HERE.pdf explains the rest.';
/** a question about the program gets an answer, not a map. "can you make a map with ..." is a request */
export function answerTo(request) {
  const t = String(request).trim(), asks = /^(?:please\s+|hi\W+|hello\W+|hey\W+|so\W+|ok(?:ay)?\W+)*(?:how|what|where|why|when|which|who|is|are|does|do|did|can|could|will)\b/i.test(t);
  if (!asks || (/^\W*(?:\w+\W+){0,3}?(?:can|could|will|would) (?:you|we|i|u) (?:please )?(?:have|get|make|build|create|design|do|draw)\b(?!\W*$)/i.test(t))) return null;
  if (/^(?:how about|what about|why not)\b/i.test(t) || (!/^(?:how|where|why|when|who)\b/i.test(t) && MAKES.test(t) && themeOf(t))) return null;
  return 'No map was made. ' + (ANSWERS.find(([re]) => re.test(t))?.[1] ?? OTHER);
}
/** "like the last one but better": nothing in it says what to build */
export function tooVague(request, things = 0) {
  const t = String(request).toLowerCase();
  return things || themeOf(t) || !/\b(?:last|previous|first|other|same|that|this) (?:one|map|time)\b|\bagain\b|^\W*(?:another|one more)(?: one| map)?\W*$/.test(t) ? null : 'No map was made. I do not know what the last one was or what should be better. Open that map and ask for a change there, or say what the new one should be: a land, day, dusk or night, and a few things to find on it.';
}
const NOT = /\b(?:no|without(?: any| a| an)?|not any|and no|nor)\s+([a-z]+(?:\s(?:pads?|towers?|fields?|stations?|roads?|streets?))?)/gi, IDLE = new Set('more less longer problem problems need idea one other limit rush matter gaps bugs'.split(' '));
/** what the person does not want, in their own words: "no water, no bridges" */
export const refusals = (request) => [...new Set([...String(request).toLowerCase().matchAll(NOT)].map((m) => m[1].trim()).filter((w) => !IDLE.has(w.split(' ')[0])))];
/** the wish with every refusal the model left out */
export const keepRefusals = (request, wish) => { const has = new Set(refusals(wish)), miss = refusals(request).filter((w) => !has.has(w)); return miss.length ? String(wish).replace(/[\s.,]+$/, '') + ', ' + miss.map((w) => 'no ' + w).join(', ') : wish; };
/** the program reads English only: a German wish lost its snow, night and castle without a word */
export const foreign = (wish) => { const w = String(wish).toLowerCase().match(/\p{L}+/gu) ?? [], odd = new Set('eine einer einen ein mit und ohne bei der die das karte nacht avec une dans carte nuit sans con una noche mapa sin zonder een kaart met nacht mappa notte senza della uma com noite mapy noc ze oraz'.split(' ')); return w.filter((q) => odd.has(q)).length >= 2 || w.filter((q) => /[^\x00-\x7f]/.test(q)).length >= 2; };
const NEVER = [
  [/\b(?:zero|no|low|less) gravity\b|\bweightless/i, 'other gravity'], [/\b(?:on|to) the moon\b|\bmoon (?:map|base|surface)\b|\bouter space\b/i, 'the moon or space'],
  [/\b(?:spaceship|car|tank|boat|horse)? ?rac(?:e|es|ing)\b/i, 'a race'], [/\b(?:capture the flag|deathmatch|zombie mode|king of the hill|battle royale|football|soccer)\b/i, 'another way to win'],
  [/\b(?:rain|storm|weather) that (?:changes|moves)\b|\bday (?:and|to) night (?:cycle|change)/i, 'weather or light that changes'], [/\b(?:new|custom|own) (?:weapons?|guns?|vehicles?|tanks?|units?|characters?)\b/i, 'new weapons, vehicles or units'],
];
/** what the words ask for and no map of this program can have. The AIs kept quiet about it, or said it was there */
export const never = (request) => { const t = String(request), l = NEVER.filter(([re]) => re.test(t)).map(([, n]) => n), del = /\b(?:delete|erase|wipe)\b.*\bmaps?\b/i.test(t); return [l.length && 'Checked by the program: these maps cannot have ' + l.join(', ') + '.', del && 'No map was deleted: I never delete one. Press "Open its folder" and delete it there.'].filter(Boolean); };
