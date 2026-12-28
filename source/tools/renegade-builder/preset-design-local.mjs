// preset-design-local.mjs: local AI (gpt-oss:20b, PC) writes one design note per top preset from the library. Numbers come from the library, not the model.
import fs from 'node:fs';
import path from 'node:path';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const base = 'downloads/to-learn/learnings-out/breakdown';
const lib = JSON.parse(fs.readFileSync(path.join(base, 'preset-library.json'), 'utf8')).presets.slice(0, 20);
const out = [];
for (const p of lib) {
  const prompt = `Command & Conquer Renegade map preset "${p.kind}": median size ${JSON.stringify(p.median_size_m)} metres, measured on ${p.maps} community maps, score ${p.median_score}/10. Write 2 short lines: where in a base or field this shape helps, and one risk for players. Do not invent numbers.`;
  const res = await fetch(routing.pc.url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: routing.pc.text, stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: prompt }] }) });
  const note = ((await res.json()).message?.content ?? '').trim();
  out.push(`## ${p.kind}\n- size (m): ${JSON.stringify(p.median_size_m)}, maps ${p.maps}, score ${p.median_score}\n- note: ${note || 'NO REPLY'}\n`);
}
fs.writeFileSync(path.join(base, 'PRESET-DESIGN.md'), ['# Preset design notes (local AI, top 20)', '', ...out].join('\n'));
console.log('notes', out.length);
