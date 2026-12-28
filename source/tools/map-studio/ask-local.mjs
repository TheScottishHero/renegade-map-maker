// ask-local.mjs (26 Dec 2026): the brief from a model on your own computer. Reads { text, schema } on standard input, prints the answer.
// Only models that run here are used: anything named ":cloud" is sent away by Ollama and may cost money, so it is refused.
import fs from 'node:fs';
import { pick, talk, WANT } from './local-model.mjs';
const { text, schema } = JSON.parse(fs.readFileSync(0, 'utf8'));
try {
  const model = await pick(WANT, undefined, 'completion');
  if (!model) console.log(JSON.stringify({ error: WANT ? WANT + ' is not a model on this computer' : 'no local model is installed' }));
  else { const m = await talk({ model, messages: [{ role: 'user', content: text }], format: schema, temperature: 0.4, room: 8192, wait: 150000 }); console.log(JSON.stringify(m?.content ? { model, text: m.content } : { error: 'empty answer' })); }
} catch (e) { console.log(JSON.stringify({ error: e.message })); }
