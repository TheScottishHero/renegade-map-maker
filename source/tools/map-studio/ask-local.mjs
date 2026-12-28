// ask-local.mjs (26 Dec 2026): the brief from a model on your own computer (Ollama). Reads { text, schema } on standard input, prints the answer.
// Only models that run here are used: anything named ":cloud" is sent away by Ollama and may cost money, so it is refused.
import { readConfig } from './config.mjs';
import fs from 'node:fs';
const HOST = process.env.MAP_AI_HOST_11434 ?? readConfig().localAi.address, { text, schema } = JSON.parse(fs.readFileSync(0, 'utf8'));
const list = (await (await fetch(HOST + '/api/tags', { signal: AbortSignal.timeout(5000) })).json()).models.filter((m) => !m.remote_host && !/cloud/i.test(m.name) && (m.capabilities ?? ['completion']).includes('completion'));
const want = process.env.MAP_LOCAL_MODEL, model = want ? list.find((m) => m.name === want) : list.find((m) => /qwen/i.test(m.name)) ?? list[0];
if (!model) { console.log(JSON.stringify({ error: want ? want + ' is not a model on this computer' : 'no local model is installed' })); process.exit(0); }
const r = await (await fetch(HOST + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(150000), body: JSON.stringify({ model: model.name, stream: false, think: false, format: schema, options: { temperature: 0.4, num_ctx: 8192 }, messages: [{ role: 'user', content: text }] }) })).json();
console.log(JSON.stringify(r.message?.content ? { model: model.name, text: r.message.content } : { error: r.error ?? 'empty answer' }));
