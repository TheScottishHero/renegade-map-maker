// local-model.mjs (28 Dec 2026): one way to talk to a model on your own computer, whichever program runs it.
// Ollama answers at /api/tags. Everything else (Basalt, LM Studio, llama.cpp, vLLM) answers at /v1/models, the OpenAI way.
// Messages go in and come out the way Ollama writes them, so the rest of the program knows one kind only.
import { readConfig } from './config.mjs';
const conf = readConfig().localAi; export const HOST = String(process.env.MAP_AI_HOST_11434 ?? conf.address).replace(/\/+(v1\/?)?$/, '');
export const WANT = process.env.MAP_LOCAL_MODEL || conf.model;
// a model that reads text only (Neutrino-2) says so in its own words: tell the person what to do instead
export const plainly = (t) => (/image|picture|vision/i.test(t) && /not support|unsupported|text only|cannot|does not/i.test(t) ? 'This AI reads words only and cannot look at pictures. Choose one that can, such as qwen3.5:9b, or describe the map in words.' : t);
const json = async (url, o) => { const r = await fetch(url, o), t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw new Error(url + ' answered ' + r.status); } if (j.error) throw new Error(plainly(typeof j.error === 'string' ? j.error : j.error.message ?? JSON.stringify(j.error))); if (!r.ok) throw new Error(url + ' answered ' + r.status); return j; };
// the models that run here: what Ollama only passes on to a cloud is left out
export async function models(host = HOST) {
  const wait = () => ({ signal: AbortSignal.timeout(5000) });
  try { const l = (await json(host + '/api/tags', wait())).models; if (Array.isArray(l)) return { kind: 'ollama', list: l.filter((m) => !m.remote_host && !/cloud/i.test(m.name)).map((m) => ({ name: m.name, able: m.capabilities })) }; } catch { /* no Ollama there */ }
  return { kind: 'openai', list: ((await json(host + '/v1/models', wait())).data ?? []).filter((m) => !/cloud|embed/i.test(m.id)).map((m) => ({ name: m.id })) };
}
export async function pick(want = WANT, host = HOST, needs = 'tools') {
  const { list } = await models(host), able = list.filter((m) => !m.able || m.able.includes(needs));
  return want ? list.find((m) => m.name === want)?.name : (able.find((m) => /qwen/i.test(m.name)) ?? able[0])?.name;
}
export function toOpenAI(messages) {
  let n = 0; const open = [];
  return messages.map((m) => {
    if (m.tool_calls?.length) return { role: 'assistant', content: m.content || '', tool_calls: m.tool_calls.map((c) => { const id = c.id ?? 'call_' + n++; open.push(id); const a = c.function.arguments; return { id, type: 'function', function: { name: c.function.name, arguments: typeof a === 'string' ? a : JSON.stringify(a ?? {}) } }; }) };
    if (m.role === 'tool') return { role: 'tool', tool_call_id: open.shift() ?? 'call_0', content: m.content };
    if (m.images?.length) return { role: m.role, content: [{ type: 'text', text: m.content }, ...m.images.map((i) => ({ type: 'image_url', image_url: { url: 'data:image/' + (i.startsWith('/9j/') ? 'jpeg' : i.startsWith('UklG') ? 'webp' : i.startsWith('R0lG') ? 'gif' : 'png') + ';base64,' + i } }))] };
    return { role: m.role, content: m.content ?? '' };
  });
}
export async function talk({ model, messages, tools, format, temperature = 0.3, room = 16384, most, wait = 240000 }, host = HOST) {
  const post = (url, body) => json(host + url, { method: 'POST', signal: AbortSignal.timeout(wait), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if ((await models(host)).kind === 'ollama') return (await post('/api/chat', { model, stream: false, think: false, options: { temperature, num_ctx: room, ...(most && { num_predict: most }) }, messages, ...(tools && { tools }), ...(format && { format }) })).message;
  const m = (await post('/v1/chat/completions', { model, stream: false, temperature, max_tokens: most ?? 6000, chat_template_kwargs: { enable_thinking: false }, messages: toOpenAI(messages), ...(tools && { tools }), ...(format && { response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: format } } }) })).choices?.[0]?.message;
  return m && { role: 'assistant', content: String(m.content ?? '').replace(/^[\s\S]*?<\/think>\s*/, ''), ...(m.tool_calls?.length && { tool_calls: m.tool_calls }) };
}
