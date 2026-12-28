// ready.mjs (28 Dec 2026): node map.mjs ready -> may this folder be uploaded? Looks at every file git would send. Nothing is changed or sent.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const GAME = /\.(dds|tga|w3d|mix|dat|dbs|lsd|ldd|ddb|exe|dll|big|pkg)$/i, OWN = /^textures\/[^/]+\.(dds|tga)$/i, JUST_FOR_YOU = /^(config\.json|data\/|output\/|logs\/)|(^|\/)\.env/;
const PRIVATE = [['a mail address', /[\w.+-]+@(gmail|outlook|hotmail|icloud|yahoo)\.\w+/i], ['a home folder', /(\/Users\/|\/home\/|[A-Z]:(?:\\\\|\\|\/)Users(?:\\\\|\\|\/))(?!you\b|\[|\(|\.|<|\$|\*|['"`])[A-Za-z][\w.-]+/], ['an address in a home network', /\b(192\.168|10\.\d{1,3}|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d{1,3}\.\d{1,3}\b/], ['a key', /BEGIN (RSA |OPENSSH |EC )?PRIVATE KEY|\bsk-[A-Za-z0-9-]{20,}|\bAIza[\w-]{30,}|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_\w{30,}/]];
export function faultsIn(name, data, gameNames = new Set()) {
  if (JUST_FOR_YOU.test(name)) return ['belongs to this computer only'];
  if (OWN.test(name)) return gameNames.has(path.basename(name).toLowerCase().replace(/\.\w+$/, '')) ? ['has the name of a picture of the game'] : [];
  if (GAME.test(name)) return ['a game file or a built map'];
  if (data.length > 5e7) return ['bigger than 50 MB'];
  const text = data.toString('latin1'); return PRIVATE.filter(([, r]) => r.test(text)).map(([w]) => w);
}
export function ready(root) {
  let names; try { names = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root, maxBuffer: 1 << 26 }).toString().split('\0').filter((f) => f && fs.existsSync(path.join(root, f))); } catch { return { ok: false, why: 'this folder is no git repository: nothing to upload from' }; }
  const A = path.join(root, 'data/tools/game-data/Archive'), own = path.join(A, 'own-textures.json'), mine = new Set(fs.existsSync(own) ? JSON.parse(fs.readFileSync(own, 'utf8')) : []);
  const game = new Set(['always', 'Always2', 'always3'].flatMap((d) => fs.existsSync(path.join(A, d)) ? fs.readdirSync(path.join(A, d)) : []).filter((f) => !mine.has(f)).map((f) => f.toLowerCase().replace(/\.\w+$/, '')));
  const bad = names.flatMap((f) => faultsIn(f, fs.readFileSync(path.join(root, f)), game).map((w) => f + ': ' + w)), broken = names.filter((f) => /\.json$/.test(f)).flatMap((f) => { try { JSON.parse(fs.readFileSync(path.join(root, f), 'utf8').replace(/^\uFEFF/, '')); return []; } catch (e) { return [f + ': no good JSON (' + e.message.slice(0, 80) + ')']; } });
  const faults = [...bad, ...broken]; return { ok: !faults.length, files: names.length, megabytes: +(names.reduce((n, f) => n + fs.statSync(path.join(root, f)).size, 0) / 1e6).toFixed(1), faults, next: faults.length ? 'put these right first' : 'node map.mjs test, then upload: guides/UPDATING.md' };
}
