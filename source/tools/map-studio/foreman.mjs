// foreman.mjs (27 Dec 2026, the owner: "you keep them in line and give them tasks"): node map.mjs foreman [task] [again=yes]
// Gives the model on this computer its tasks one at a time, marks each map against what was asked by reading the finished design, sends it back once with
// exactly what is missing, and writes a report. The model never marks its own work. Nothing goes into the game folder.
import fs from 'node:fs';
import path from 'node:path';
import { insideOf } from '../renegade-builder/real-pieces.mjs';
const names = (d) => { const out = new Set(); (function walk(v, key) { if (typeof v === 'string') { if (/^(model|kind|name|dress|room|from)$/.test(key)) out.add(v.toLowerCase()); } else if (Array.isArray(v)) v.forEach((q) => walk(q, typeof q === 'string' ? 'name' : key)); else if (v && typeof v === 'object') for (const [k, q] of Object.entries(v)) walk(q, k); })({ ...d, note: '', name: '', landmarksWanted: [], studio: undefined, sounds: undefined }, ''); return [...out]; };
export function mark(task, map, design) {
  const missing = [];
  if (!map) return { ok: false, missing: ['no map was made'] };
  if (!map.ok) missing.push('the map did not pass its checks: ' + (map.failed?.join(', ') || map.why || 'no reason given'));
  if (!design) return { ok: false, missing: [...missing, 'there is no design to look at'] };
  if (task.theme && !task.theme.includes(design.theme)) missing.push('the look must be ' + task.theme.join(' or ') + ', it was ' + design.theme);
  const time = design.look?.time ?? 'day'; if (task.time && time !== task.time) missing.push('it must be ' + task.time + ', it was ' + time);
  const seen = names(design), all = [...new Set([...seen, ...seen.flatMap(insideOf)])], found = {};   // a cookhouse has a stove in it
  for (const [thing, proofs] of Object.entries(task.must ?? {})) { const hit = all.filter((n) => proofs.some((p) => n.includes(p.toLowerCase()))); if (hit.length) found[thing] = hit.slice(0, 4); else missing.push('there is no sign of ' + thing); }
  return { ok: !missing.length, missing, found };
}
export const sentBack = (task, m) => task.ask + '. This was tried before and sent back: ' + m.missing.join('; ') + '. Name those things plainly in the wish';
export async function foreman({ tasks, ask, design, state, save, only, again, say = () => {} }) {
  const list = tasks.filter((t) => !only || t.id === only); if (!list.length) return { ok: false, why: 'no such task. There are: ' + tasks.map((t) => t.id).join(', ') };
  for (const t of list) {
    if (state[t.id]?.ok && !again) continue;
    const tries = []; let m;
    for (const go of [1, 2]) {
      say(`task ${t.id}, try ${go}`);
      let r; try { r = await ask(go === 1 ? t.ask : sentBack(t, m), t); } catch (e) { r = { maps: [], says: 'stopped: ' + e.message }; }
      const all = (r.maps?.length ? r.maps : [null]).map((map) => ({ map, m: mark(t, map, map?.name && design(map.name)) })).sort((a, b) => a.m.missing.length - b.m.missing.length); const marked = all[0]; m = marked.m;
      if (t.maps > 1) {   // so many maps, every one good, and no two in the same land
        const good = all.filter((q) => q.m.ok), lands = new Set(good.map((q) => design(q.map.name).theme)); m = { ok: lands.size >= t.maps, missing: lands.size >= t.maps ? [] : [t.maps + ' different maps were asked for, ' + lands.size + ' are right', ...all.filter((q) => !q.m.ok).flatMap((q) => q.m.missing)], found: Object.fromEntries(good.map((q) => [q.map.name, q.m.found])) };
      }
      tries.push({ name: marked.map?.name, wish: marked.map?.wish, checks: marked.map?.passed, ...m, says: r.says ?? r.why, log: r.log }); say(`${t.id}: ${m.ok ? 'as asked' : 'sent back: ' + m.missing.join('; ')}`);
      if (m.ok) break;
    }
    state[t.id] = { ok: m.ok, map: tries.at(-1).name, tries }; save(state);
  }
  return { ok: list.every((t) => state[t.id]?.ok), done: Object.fromEntries(list.map((t) => [t.id, state[t.id]])), note: 'Marked by the program from the finished design. No map is finished before a person has played it.' };
}
