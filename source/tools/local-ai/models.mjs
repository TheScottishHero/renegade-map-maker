// Are the models our jobs use installed on each machine?  node models.mjs        (check; exit 1 if something is missing)
//                                                         node models.mjs --pull (download only what models.json lists)
// A machine that does not answer is reported, not counted as missing (the Mac sleeps).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const missing = (needed, installed) => needed.filter((m) => !installed.includes(m));

export async function checkModels(hosts, { request = fetch, log = console.log, pull = false } = {}) {
  let bad = 0;
  for (const [name, h] of Object.entries(hosts)) {
    let response;
    try { response = await request(h.url + '/api/tags', { signal: AbortSignal.timeout(15000) }); }
    catch { log(`${name}: not answering`); continue; }
    let installed;
    try {
      if (!response.ok) throw Error('HTTP ' + response.status);
      const { models } = await response.json();
      if (!Array.isArray(models) || models.some(m => typeof m?.name !== 'string')) throw Error('invalid model list');
      installed = models.map(m => m.name);
    } catch (e) { log(`${name}: model check failed (${e.message})`); bad++; continue; }
    const gap = missing(h.needed, installed);
    log(`${name}: ${gap.length ? 'missing ' + gap.join(', ') : 'all ' + h.needed.length + ' present'}`);
    for (const model of gap) {
      if (!pull) { bad++; continue; }
      try {
        const res = await request(h.url + '/api/pull', { method: 'POST', body: JSON.stringify({ model }) });
        let last = '';
        for await (const chunk of res.body) last = (last + Buffer.from(chunk).toString()).slice(-600);
        const ok = res.ok && last.includes('"success"');
        log(`${name}: ${model} ${ok ? 'downloaded' : 'FAILED ' + last.slice(-200)}`);
        if (!ok) bad++;
      } catch (e) { log(`${name}: ${model} FAILED ${e.message}`); bad++; }
    }
  }
  return bad ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { hosts } = JSON.parse(fs.readFileSync(path.join(HERE, 'models.json'), 'utf8'));
  process.exitCode = await checkModels(hosts, { pull: process.argv.includes('--pull') });
}
