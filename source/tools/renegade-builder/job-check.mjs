// job-check.mjs (7 Dec 2026): the local AI asked for 2 floors made 3 and called it done. The job's own words are checked in code:
// before a step runs (right floors, right name) and before "done" is accepted (nothing left out).

import fs from 'node:fs';

// the saved landmarks a job names (landmarks/<name>.json)
const landmarkNames = () => { const dir = new URL('landmarks/', import.meta.url); return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : []; };
export const landmarksAsked = (job) => landmarkNames().filter((n) => new RegExp('(^|[^a-z0-9-])' + n + '($|[^a-z0-9-])').test(job.toLowerCase()));

// the floors a job names, top first; null when the job is not about floors
export const floorsAsked = (job) => (/\bfloors?\b/i.test(job) ? job.toLowerCase().match(/\b(control|barracks|lab|armoury|store)\b/g) : null);
// names the job only USES ("with landmarks ai-a and ai-b") are not things to make (8 Dec: it tried to re-create them)
// a design the job copies from ("to the map ai-a", "from ai-a") is not one to make either (8 Dec: both models were marked unfinished)
const SOURCE = /\b(?:(?:to|delete) (?:the )?(?:map|design)|from(?: (?:the )?(?:map|design))?|copy of(?: the)?(?: map| design)?|on(?: (?:the )?(?:map|design))?) ai-[a-z0-9-]+/gi;
const namesIn = (job) => [...new Set(job.replace(SOURCE, ' ').replace(/\b(?:(?:with|using|holding) (?:the )?(?:landmarks?|presets?)|put(?: the presets?| the landmarks?)?) (?:ai-[a-z0-9-]+(?:,| and| )*)+/gi, ' ').match(/\bai-[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? [])];
const asked = (job) => job.match(/(?:save (?:it )?as|new name)\s+(ai-[a-z0-9]+(?:-[a-z0-9]+)*)/i)?.[1];

// the structures a job asks to be designed, each in double quotes after the word idea or ideas
export const ideasAsked = (job) => (/\bideas?\b[^"]*"/i.test(job) ? [...job.matchAll(/"([^"]{8,160})"/g)].map((m) => m[1]) : []);
// a failed map is tried again under the same name with -2, -3 or -4
const again = (n, base) => n === base || new RegExp('^' + base + '-[2-4]$').test(n ?? '');

// why this step must not run, or null
export function wrong(job, step, steps = []) {
  const ideas = ideasAsked(job);
  if (step.action === 'cannot' && !ideas.includes(step.idea)) return 'give "idea" exactly as the job writes it.';
  if (step.action === 'idea' && !ideas.includes(step.idea)) return 'give "idea" exactly as the job writes it: ' + ideas.map((i) => '"' + i + '"').join(', ') + '.';
  if (step.action === 'map' && ideas.length) {
    const made = steps.filter((s) => s.action === 'idea' && s.made).map((s) => s.made);
    if (ideas.some((i) => !steps.some((s) => (s.action === 'cannot' || (s.action === 'idea' && s.made)) && s.idea === i))) return 'design every idea first (idea), or say cannot for it, then make the map.';
    if ([...(step.landmarks ?? [])].sort().join() !== [...made].sort().join()) return 'the job names these landmarks: give "landmarks":' + JSON.stringify(made) + '.';
  }
  const rooms = floorsAsked(job);
  if (rooms && step.action === 'levels' && rooms.join() !== (step.rooms ?? []).join()) return 'the job names these floors, top first: ' + rooms.join(', ') + '. Use exactly those.';
  if (rooms && step.action === 'bunker' && rooms.join() !== 'lab') return 'bunker is only the one-floor lab. Use levels with rooms ' + rooms.join(', ') + '.';
  if (step.action === 'map') {
    const marks = landmarksAsked(job), given = [...(step.landmarks ?? [])].sort();
    if (!ideas.length && marks.length && given.join() !== [...marks].sort().join()) return 'the job names these landmarks: give "landmarks":' + JSON.stringify(marks) + '.';
    const words = job.toLowerCase().replace(/"[^"]*"/g, '').replace(/\bai-[a-z0-9-]+/g, '');
    for (const [key, all] of [['theme', /\b(snow|desert|grass|city|town|village)\b/g], ['time', /\b(day|dusk|night)\b/g]]) {
      const said = [...new Set(words.match(all) ?? [])];
      if (!said.length && step[key]) return 'the job names no ' + key + ': leave "' + key + '" out so it is picked at random.';
      if (said.length === 1 && step[key] !== said[0]) return 'the job says ' + said[0] + ': give "' + key + '":"' + said[0] + '".';
    }
  }
  const name = asked(job);
  if (name && ['levels', 'bunker', 'place', 'furnish', 'invent', 'map', 'newlandmark', 'keycards'].includes(step.action) && !namesIn(job).some((n) => (step.action === 'map' ? again(step.name, n) : step.name === n))) return 'the job says which names to save as: ' + namesIn(job).join(', ') + '.';
  return null;
}

// a job that names what to save is finished the moment nothing is missing: no need to wait for the model to say so
export const complete = (job, steps) => namesIn(job).length > 0 && !missing(job, steps).length;

// what the job asks for that no successful step has done
export function missing(job, steps) {
  const did = (action) => steps.some((s) => s.action === action);
  // a map made again must be built and checked again
  const maps = steps.filter((s) => s.action === 'map'), last = maps.length > 1 ? maps.at(-1).name : null;
  const redo = (action) => last && !steps.some((s) => s.action === action && s.name === last);
  return [
    ...ideasAsked(job).filter((i) => !steps.some((s) => ['idea', 'cannot'].includes(s.action) && s.idea === i)).map((i) => 'design the idea "' + i + '"'),
    ...namesIn(job).filter((n) => !steps.some((s) => again(s.name, n))).map((n) => 'make ' + n),
    ...(/\bkey ?cards?\b/i.test(job) && !did('keycards') ? ['add the key card bunkers (keycards)'] : []),
    ...(/\bcheck\b[^.]*\battack/i.test(job) && !did('attack') ? ['check the bases can be attacked'] : []),
    ...(/\bpicture\b/i.test(job) && !did('picture') ? ['draw the picture'] : []),
    ...(/\bbuild the map\b/i.test(job) && (!did('buildmap') || redo('buildmap')) ? ['build the map'] : []),
    ...(/\b(report|run|tell)\b.*\bchecks\b/i.test(job) && ((!did('checks') && (did('map') || did('keycards') || !did('report'))) || redo('checks')) ? ['report the checks'] : []),
  ];
}
