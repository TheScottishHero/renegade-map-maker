import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { guardedCommand, guardedFetch } from './pipeline-io.mjs';
import settings from '../local-ai/models.json' with { type: 'json' };

export const CHECKER = settings.defaults.reviewChecker;

export function parseArray(text) {
  try {
    const rows = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
    return Array.isArray(rows) ? rows : [];
  } catch { return []; }
}

export async function reviewBatch({ facts, instructions, parse, key, bridge, check, save }) {
  const ask = async (ids, rows, feedback = '') =>
    parse(await bridge(instructions + '\n' + feedback + rows.join('\n')), new Set(ids));
  const flagged = [];
  async function inspect(answers, retry) {
    for (const answer of answers) {
      const fact = facts.get(answer[key]);
      const result = await check(fact, answer);
      if (result.contradicts && !retry) flagged.push({ answer, fact, reason: result.reason });
      else save(answer, {
        facts: fact,
        checked: result.contradicts ? 'STILL DISPUTED: ' + result.reason : retry ? 'accepted after a second answer' : 'no contradiction found by local AI',
        checker: CHECKER, source: 'chat bridge', verification: 'unverified',
      });
    }
  }
  const answers = await ask(facts.keys(), [...facts.values()]);
  await inspect(answers, false);
  if (flagged.length) {
    const feedback = 'Reconsider these flagged reviews against the evidence. Keep your answer if the checker is wrong.\n';
    await inspect(await ask(flagged.map(({ answer }) => answer[key]), flagged.map(({ answer, fact, reason }) =>
      fact + '\nEarlier answer: ' + JSON.stringify(answer) + '\nChecker: ' + reason), feedback), true);
  }
}

export function reviewServices({ root, prefix, stopped, examples }) {
  return {
    async bridge(prompt) {
      const p = await guardedCommand(path.join(process.env.LOCALAPPDATA, 'ownerAI/venv/Scripts/python.exe'),
        [path.join(root, 'ollama-package/bridge/bridge_node_job.py')], {
          input: JSON.stringify({ key: prefix + '-' + randomUUID(), prompt, url: 'http://localhost:18765', origin: 'the-pc', wait_s: 400 }),
          timeout: 450000, stopped,
        });
      if (!p.ok) throw Error(p.out || 'bridge subprocess failed');
      const result = JSON.parse(p.out.trim().split('\n').pop());
      if (!result.ok) throw Error(result.error);
      return result.text;
    },
    async check(fact, answer) {
      const res = await guardedFetch('http://localhost:11434/api/generate', {
        method: 'POST', signal: AbortSignal.timeout(300000), headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: CHECKER, stream: false, think: false, keep_alive: '2m', options: { temperature: 0, num_predict: 200 },
          format: { type: 'object', required: ['contradicts', 'reason'], properties: { contradicts: { type: 'boolean' }, reason: { type: 'string' } } },
          prompt: 'FACTS: ' + fact + '\nREVIEW: ' + JSON.stringify(answer) +
            '\nDoes the review explicitly contradict the evidence? ' + examples + ' Suggestions and opinions are allowed.',
        }),
      }, stopped);
      if (!res.ok) throw Error('HTTP ' + res.status);
      const result = JSON.parse((await res.json()).response);
      if (typeof result.contradicts !== 'boolean' || typeof result.reason !== 'string') throw Error('invalid checker response');
      return result;
    },
  };
}
