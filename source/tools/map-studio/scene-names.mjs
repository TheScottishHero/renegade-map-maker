// scene-names.mjs (28 Dec 2026): the older roadside scenes (SCENES in field-dress.mjs) by the words a person uses. Those in structures.json have their own
// words there. "A fuel stop" was asked for, was not known as a thing, and nobody was told it was missing. Needs no game data, so ask-agent.mjs may read it.
import { refused } from './structures.mjs';
export const SAID = {
  'power line': 'power ?lines?', 'road lamp': 'road lamps?|street ?lamps?|street ?lights?', 'road post': 'road posts?|check ?posts?', 'freight yard': 'freight yards?|container yards?', 'site office': 'site offices?',
  'wall repairs': 'wall repairs?', 'farm store': 'farm stores?', 'wind pump': 'wind ?pumps?', 'water tower': 'water ?towers?', 'mine loading': 'mine loading', 'timber stack': 'timber stacks?|log piles?|stacks? of (?:timber|logs)', 'solar post': 'solar posts?|solar panels?',
  'wind turbine': 'wind ?turbines?', billboard: 'bill ?boards?', pipeline: 'pipe ?lines?', 'old camp': 'old camps?', 'garage yard': 'garage yards?', 'saw mill': 'saw ?mills?', 'broken-down truck': 'broken.?down (?:trucks?|lorry|lorries)', 'burnt-out patrol': 'burn[te]d?.?out patrols?',
  'watch camp': 'watch camps?', 'cable works': 'cable works', 'supply drop': 'supply drops?', 'fuel stop': 'fuel (?:stops?|stations?|depots?)',
};
const find = (n) => new RegExp('\\b(?:' + SAID[n] + ')\\b', 'gi');
// "a water tower" is no wish for a waterfall, nor "a power line" for a power cave: these names are taken out before the cards read the wish
const APART = ['water tower', 'power line', 'farm store', 'timber stack'];
export const without = (wish) => APART.reduce((s, n) => s.replace(find(n), ' '), String(wish));
export const namedScenes = (wish = '') => Object.keys(SAID).filter((n) => [...String(wish).matchAll(find(n))].some(([m]) => !refused(wish, m.toLowerCase())));
