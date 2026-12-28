// spotcheck-local.mjs: local AI (gpt-oss:20b on PC) re-checks 30 random local texture tags against the stock tag database and writes SPOTCHECK.md.
import fs from 'node:fs';
import path from 'node:path';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const base = 'downloads/to-learn/learnings-out/breakdown';
const rows = fs.readFileSync(path.join(base, 'texture-tags-local.jsonl'), 'utf8').split('\n').filter(Boolean).map(JSON.parse).filter((r) => r.material !== 'unknown');
const sample = rows.sort(() => Math.random() - 0.5).slice(0, 30);
const lines = [];
for (const r of sample) {
  const prompt = `Texture "${r.texture}" was tagged material="${r.material}", theme="${r.theme}" from its name alone. Does the name support that tag? Reply exactly "yes" or "no" then a comma then the better material if no.`;
  const res = await fetch(routing.pc.url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: routing.pc.text, stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: prompt }] }) });
  const answer = ((await res.json()).message?.content ?? '').trim().replace(/\s+/g, ' ');
  lines.push(`| ${r.texture} | ${r.material} | ${r.theme} | ${answer || 'NO REPLY'} |`);
}
fs.writeFileSync(path.join(base, 'SPOTCHECK.md'), ['# Texture tag spot-check (local AI)', '', '| texture | material | theme | model check |', '|---|---|---|---|', ...lines, ''].join('\n'));
console.log('spot-check written', lines.length);
