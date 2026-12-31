// pack.mjs: node map.mjs pack  -> output/renegade-map-maker.zip : the program, presets and guides, without game files, built maps, logs or private notes.
// Every file is looked at first. A game file or a private address stops the pack: nothing half-checked is written.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const LEAVE = [/\.(log|lock)$/i];   // the zip is the whole repository: the same folder, whether someone downloads or clones it
const GAME = /\.(dds|tga|w3d|mix|dat|dbs|lsd|ldd|exe|dll|big|pkg)$/i;
const PRIVATE = /[\w.]+@(gmail|outlook|hotmail|icloud)\.|\b(192\.168|10\.\d{1,3}|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d{1,3}\.\d{1,3}\b|BEGIN (RSA|OPENSSH|EC) PRIVATE|\b(sk-[A-Za-z0-9]{20,}|AIza[\w-]{30,})/;
export function pack(root) {
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, maxBuffer: 1 << 26 }).toString().split('\0').filter((f) => f && fs.existsSync(path.join(root, f)));
  const left = files.filter((f) => LEAVE.some((r) => r.test(f))), take = files.filter((f) => !left.includes(f)), stop = [], withheld = [];
  const need = /^(map\.mjs|presets\/|source\/tools\/map-studio\/|rules\/|guides\/|tables\/|[A-Z-]+\.md$)/;
  const send = take.filter((f) => {
    if (GAME.test(f) && !/^textures\//.test(f)) { withheld.push(f); return false; }
    const b = fs.readFileSync(path.join(root, f)); if (b.length < 4e6 && PRIVATE.test(b.toString('latin1'))) { (need.test(f) ? stop : withheld).push(f); return false; }
    return true;
  });
  // follow every import from the one command and the tests: a package that lacks a file it needs is no package
  const has = new Set(send), seen = new Set(), queue = send.filter((f) => need.test(f) && f.endsWith('.mjs')), lacking = [], builder = 'source/tools/renegade-builder/';
  while (queue.length) {
    const f = queue.pop(); if (seen.has(f)) continue; seen.add(f); const text = fs.readFileSync(path.join(root, f), 'utf8');
    for (const [, m] of text.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) { const to = path.posix.normalize(path.posix.join(path.posix.dirname(f), m)); if (!fs.existsSync(path.join(root, to))) continue; if (!has.has(to)) lacking.push(to + ' (needed by ' + f + ')'); else queue.push(to); }
    if (f.endsWith('studio.mjs')) for (const [, m] of text.matchAll(/'([\w-]+\.mjs)'/g)) if (files.includes(builder + m)) { if (!has.has(builder + m)) lacking.push(builder + m); else queue.push(builder + m); }
  }
  // and every file that a real design, build and check opened (traced once; presets/package-files.json)
  for (const f of JSON.parse(fs.readFileSync(path.join(root, 'presets/package-files.json'), 'utf8')).files) if (!has.has(f) && fs.existsSync(path.join(root, f))) lacking.push(f);
  if (lacking.length) return { ok: false, why: 'files the program needs were held back', files: [...new Set(lacking)] };
  if (stop.length) return { ok: false, why: 'private details in a file the package needs', files: stop };
  const out = path.join(root, 'output/renegade-map-maker.zip'), list = path.join(root, 'output/renegade-map-maker.txt'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.rmSync(out, { force: true }); fs.writeFileSync(list, send.join('\n'));
  execFileSync('zip', ['-q', '-X', out, '-@'], { cwd: root, input: send.join('\n') });
  return { ok: true, file: 'output/renegade-map-maker.zip', files: send.length, megabytes: +(fs.statSync(out).size / 1e6).toFixed(1), leftOut: left.length, withheld: withheld.slice(0, 40) };
}
