// which-model.mjs (8 Dec 2026, the owner: use Qwen, keep gpt-oss; "if it's A then do A, if B then B").
//   A = Qwen on the Mac is running: a gpt-oss request is rewritten for Qwen (llama-server, OpenAI style) with Qwen's settings.
//   B = anything else: the request goes to gpt-oss on the PC exactly as the tool wrote it.
// A tool opts in by calling localFetch where it called fetch. Only gpt-oss text requests are ever moved: picture models,
// streaming and other models are left alone. LOCAL_MODEL_SET=gpt turns Qwen off for one run.
export const QWEN = { url: (process.env.MAP_AI_HOST_9931 ?? 'http://localhost:9931'), model: 'unsloth/Qwen4-35B-A3B-GGUF:UD-IQ2_XS' };
const MOVABLE = 'gpt-oss:20b';

// Qwen's own settings. Left to think freely it can use its whole reply allowance and answer nothing, so thinking is only
// on when a tool asks for medium or high, and every reply has a limit.
export const qwenSettings = (think, temperature = 0.2) => ({
  temperature, max_tokens: 7000, chat_template_kwargs: { enable_thinking: think === true || think === 'medium' || think === 'high' },
});

// Ollama's messages -> OpenAI's: tool calls need an id and their arguments as text
export function toOpenAi(messages) {
  const waiting = [];
  let n = 0;
  return messages.map((m) => {
    if (m.role === 'tool') return { role: 'tool', tool_call_id: waiting.shift() ?? 'call_0', content: String(m.content ?? '') };
    if (!m.tool_calls?.length) return { role: m.role, content: m.content ?? '' };
    return { role: m.role, content: m.content ?? '', tool_calls: m.tool_calls.map((c) => {
      const id = 'call_' + (++n);
      waiting.push(id);
      const args = c.function.arguments ?? {};
      return { id, type: 'function', function: { name: c.function.name, arguments: typeof args === 'string' ? args : JSON.stringify(args) } };
    }) };
  });
}

export function toQwen(path, body) {
  const messages = path === 'chat' ? toOpenAi(body.messages ?? [])
    : [...(body.system ? [{ role: 'system', content: body.system }] : []), { role: 'user', content: body.prompt ?? '' }];
  return {
    model: QWEN.model, stream: false, messages, ...qwenSettings(body.think, body.options?.temperature),
    ...(body.tools?.length ? { tools: body.tools } : {}),
    ...(body.format === 'json' ? { response_format: { type: 'json_object' } } : {}),
  };
}

// Qwen's reply -> the shape the tool expects from Ollama; null when there is nothing usable
export function toOllama(path, reply) {
  const message = reply?.choices?.[0]?.message;
  const calls = (message?.tool_calls ?? []).map((c) => ({ function: { name: c.function.name, arguments: JSON.parse(c.function.arguments || '{}') } }));
  const content = message?.content ?? '';
  if (!content.trim() && !calls.length) return null;
  const common = { model: QWEN.model, done: true, served_by: 'qwen' };
  return path === 'chat' ? { ...common, message: { role: 'assistant', content, ...(calls.length ? { tool_calls: calls } : {}) } } : { ...common, response: content };
}

export const qwenUp = (send = fetch) => send(QWEN.url + '/health', { signal: AbortSignal.timeout(3000) }).then((r) => !!r.ok).catch(() => false);

// for a tool with its own transport: Qwen's answer to an Ollama /api/generate body, or null so it carries on as before
export async function askQwen(body, send = fetch, env = process.env) {
  const options = { method: 'POST', body: JSON.stringify({ ...body, stream: false }) };
  const miss = async () => ({ ok: false, json: async () => ({}) });   // stands in for gpt-oss: nothing is sent there
  const r = await localFetch('http://qwen-only/api/generate', options, (url, o) => (url.startsWith('http://qwen-only') ? miss() : send(url, o)), env);
  return r.ok ? (await r.json()).response ?? null : null;
}

// the same arguments and the same kind of answer as fetch
export async function localFetch(url, options = {}, send = fetch, env = process.env) {
  const path = /\/api\/(chat|generate)$/.exec(String(url))?.[1];
  let body = null;
  if (path && env.LOCAL_MODEL_SET !== 'gpt') { try { body = JSON.parse(options.body); } catch { /* not ours */ } }
  if (body?.model === MOVABLE && body.stream === false && !body.images?.length && await qwenUp(send)) {
    try {
      const r = await send(QWEN.url + '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(280000), body: JSON.stringify(toQwen(path, body)) });
      const answer = r.ok ? toOllama(path, await r.json()) : null;
      if (answer) return new Response(JSON.stringify(answer), { status: 200, headers: { 'content-type': 'application/json' } });
      process.stderr.write('Qwen gave nothing usable: using gpt-oss\n');
    } catch (e) { process.stderr.write('Qwen failed (' + e.message + '): using gpt-oss\n'); }
    if (options.signal?.aborted) return send(url, { ...options, signal: AbortSignal.timeout(300000) });
  }
  return send(url, options);
}
