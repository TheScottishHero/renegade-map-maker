// texture-pick.mjs (3 Dec 2026, the owner: show ChatGPT a sheet of 6, ask which fits best, turn the answers into data the builder can read).
// Each tile shows the base texture (snow) fading into one candidate, repeated, so the PAIR and the tiling are judged. Names are never sent.
//   node texture-pick.mjs sheets <use>            make the pictures        (updateforclaude/research/texture-picks/<use>/)
//   node texture-pick.mjs ask <use> [--limit n]   send them through the free chat bridge (needs bridge-mac.sh running on the Mac)
//   node texture-pick.mjs merge <use>             answers -> tools/game-data/catalog/texture-picks.json
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, copyFileSync, mkdtempSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CAT = ROOT + 'tools/game-data/catalog/', DDS = ROOT + 'tools/game-data/Archive/always/';
// where a texture belongs (the owner judged by this: a wall texture can be wrong on open ground and right at a base)
export const BELONGS = ['cliff-edge', 'ground-patch', 'infantry-path', 'base-road', 'base-wall', 'bunker', 'none'];
// One job = one kind of map + one thing we would use a texture for ("I have a snow map: which is best for this?").
const MAP = { name: 'snow', base: 'l02_snow.tga' };
const flat = (e) => e.slope_share.flat + e.slope_share.gentle > 0.4;
const steep = (e) => e.slope_share.steep + e.slope_share.cliff > 0.4;
export const USES = {
  ground: { keep: flat, ask: 'patches mixed into open flat ground' },
  cliff: { keep: steep, ask: 'cliff and mountain rock with snow lying on it' },
  path: { keep: flat, ask: 'a narrow infantry path running between cliffs' },
  road: { keep: flat, ask: 'a road for tanks leaving a base' },
  wall: { keep: steep, built: true, ask: 'a wall at a base, standing in the snow' },
  bunker: { keep: () => true, built: true, ask: 'the sides of a bunker or small defence building' },
};
const BRIEF = readFileSync(new URL('./texture-brief.md', import.meta.url), 'utf8').trim();
export const question = (use, count) => `${BRIEF}

I have a ${MAP.name} map. Which of these textures is best for: ${USES[use].ask}?
The picture has ${count} numbered tiles. In each tile the LEFT side is the map's ${MAP.name} and it fades into a candidate texture on the right. Judge each candidate for that one job. First ask whether it would really be found on a ${MAP.name} map: anything from the wrong climate or season goes in bad. Also say where each one would belong best, one of: ${BELONGS.join(', ')}. Output this JSON: {"ranking":[all ${count} tile numbers, best first],"bad":[tile numbers you would never use for this],"belongs":[one word from the list for tile 1, then tile 2, and so on]}`;

// ChatGPT allows the owner 160 requests in 3 hours: stay under it and spread them, a batch each hour.
export function waitMs(sent, now, perHour = 50, per3h = 150) {
  let wait = 0;
  for (const [limit, span] of [[perHour, 3600e3], [per3h, 3 * 3600e3]]) {
    const recent = sent.filter((t) => now - t < span).sort((x, y) => x - y);
    if (recent.length >= limit) wait = Math.max(wait, recent[recent.length - limit] + span - now);
  }
  return wait;
}

// ---- choosing what to show ----
export function groups(names, size = 6, rounds = 3, seed = 1) {
  let s = seed;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const shuffle = (a) => a.map((v) => [rnd(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const out = [];
  for (let r = 0; r < rounds; r++) {
    const order = shuffle(names);
    for (let i = 0; i < order.length; i += size) {
      const sheet = order.slice(i, i + size);
      for (const extra of shuffle(names)) { if (sheet.length >= Math.min(size, names.length)) break; if (!sheet.includes(extra)) sheet.push(extra); }
      out.push(sheet);
    }
  }
  return out;
}

// ---- reading the answer ----
export function parseReply(text, count) {
  const found = String(text).match(/\{[^{}]*"ranking"[^{}]*\}/);
  if (!found) return null;
  let j;
  try { j = JSON.parse(found[0]); } catch { return null; }
  const ok = (a) => Array.isArray(a) && new Set(a).size === a.length && a.every((n) => Number.isInteger(n) && n >= 1 && n <= count);
  if (!ok(j.ranking) || j.ranking.length !== count || !ok(j.bad ?? [])) return null;
  const belongs = Array.isArray(j.belongs) && j.belongs.length === count && j.belongs.every((b) => BELONGS.includes(b)) ? j.belongs : null;
  return { ranking: j.ranking, bad: j.bad ?? [], ...(belongs && { belongs }) };
}

export function merge(answers) {
  const by = new Map();
  for (const { sheet, reply } of answers) reply.ranking.forEach((tile, place) => {
    const texture = sheet[tile - 1], e = by.get(texture) ?? { texture, sum: 0, seen: 0, bad: 0 };
    e.sum += 1 - place / (reply.ranking.length - 1);
    e.seen++;
    if (reply.bad.includes(tile)) e.bad++;
    const where = reply.belongs?.[tile - 1];
    if (where) (e.belongs ??= {})[where] = (e.belongs[where] ?? 0) + 1;
    by.set(texture, e);
  });
  return [...by.values()].map(({ sum, ...e }) => ({ ...e, score: Math.round((100 * sum) / e.seen) / 100 })).sort((a, b) => b.score - a.score || a.bad - b.bad);
}

// one line per tile per picture: exactly what was shown (texture codes) and what the judge said about it
export const LOG_HEAD = 'job,map,base_texture,sheet,tile,texture,rank,of,bad,belongs,judge';
export function logRows(use, id, sheet, reply, judge) {
  return sheet.map((texture, i) => [use, MAP.name, MAP.base, id, i + 1, texture, reply.ranking.indexOf(i + 1) + 1, sheet.length, reply.bad.includes(i + 1) ? 1 : 0, reply.belongs?.[i] ?? '', judge].join(','));
}

// ---- pictures ----
function decode(buf) {
  const h = buf.readUInt32LE(12), w = buf.readUInt32LE(16), dxt1 = buf.toString('ascii', 84, 88) === 'DXT1', px = Buffer.alloc(w * h * 3);
  const c565 = (v) => [(((v >> 11) & 31) * 255) / 31, (((v >> 5) & 63) * 255) / 63, ((v & 31) * 255) / 31];
  let p = 128;
  for (let by = 0; by < h; by += 4) for (let bx = 0; bx < w; bx += 4) {
    if (!dxt1) p += 8;
    const c0 = buf.readUInt16LE(p), c1 = buf.readUInt16LE(p + 2), idx = buf.readUInt32LE(p + 4);
    p += 8;
    const a = c565(c0), b = c565(c1), four = c0 > c1 || !dxt1;
    const pal = [a, b, a.map((v, i) => (four ? (2 * v + b[i]) / 3 : (v + b[i]) / 2)), four ? a.map((v, i) => (v + 2 * b[i]) / 3) : [0, 0, 0]];
    for (let k = 0; k < 16; k++) {
      const x = bx + (k & 3), y = by + (k >> 2);
      if (x < w && y < h) px.set(pal[(idx >>> (2 * k)) & 3].map(Math.round), (y * w + x) * 3);
    }
  }
  return { w, h, px };
}
const ddsPath = (name) => DDS + name.replace(/\.tga$/i, '.dds');

const noise = (x, y) => {
  const h = (i, j) => (((Math.imul(i, 374761393) ^ Math.imul(j, 668265263)) >>> 0) % 1000) / 1000;
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
};
const DIGITS = ['010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111'];

function sheetPicture(base, names) {
  const T = 384, R = 128, G = 12, cols = names.length > 6 ? 4 : 3, rows = Math.ceil(names.length / cols);
  const W = cols * T + (cols - 1) * G, H = rows * T + (rows - 1) * G, img = Buffer.alloc(W * H * 3);
  const B = decode(readFileSync(ddsPath(base)));
  const at = (t, x, y, ch) => t.px[(Math.floor(((y % R) * t.h) / R) * t.w + Math.floor(((x % R) * t.w) / R)) * 3 + ch];
  names.forEach((name, n) => {
    const C = decode(readFileSync(ddsPath(name))), ox = (n % cols) * (T + G), oy = Math.floor(n / cols) * (T + G);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const m = Math.min(1, Math.max(0, (x / T - 0.5 + (noise(x / 28, y / 28) - 0.5) * 0.55) / 0.3 + 0.5)), o = ((oy + y) * W + ox + x) * 3;
      for (let ch = 0; ch < 3; ch++) img[o + ch] = Math.round(at(B, x, y, ch) * (1 - m) + at(C, x, y, ch) * m);
    }
    for (let y = 0; y < 56; y++) for (let x = 0; x < 40; x++) {
      const on = x >= 8 && x < 32 && y >= 8 && y < 48 && DIGITS[n][Math.floor((y - 8) / 8) * 3 + Math.floor((x - 8) / 8)] === '1';
      img.fill(on ? 255 : 0, ((oy + y) * W + ox + x) * 3, ((oy + y) * W + ox + x) * 3 + 3);
    }
  });
  return png(W, H, img);
}

function png(W, H, img) {
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const l = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); l.writeUInt32BE(data.length); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// ---- commands ----
const JUDGE = 'codex gpt-6-luna low';
// Codex on this PC looks at one picture. It runs in an empty folder holding only the picture, so it cannot read the texture names.
function codex(dir, id, use) {
  const count = json(dir + id + '.names.json').length, box = mkdtempSync(join(tmpdir(), 'pick-'));
  copyFileSync(dir + id + '.png', join(box, 'sheet.png'));
  const cli = join(process.env.APPDATA, 'npm/node_modules/@openai/codex/bin/codex.js');
  const r = spawnSync(process.execPath, [cli, 'exec', '-m', 'gpt-6-luna', '-c', 'model_reasoning_effort="low"', '--sandbox', 'read-only', '--skip-git-repo-check', '--ephemeral', '-C', box, '-o', join(box, 'out.txt'), '-i', join(box, 'sheet.png'), '--', '-'],
    { input: question(use, count) + '\nAnswer from the attached picture only. Do not run commands.', encoding: 'utf8', timeout: 300000 });
  const out = existsSync(join(box, 'out.txt')) ? readFileSync(join(box, 'out.txt'), 'utf8') : '';
  const ok = Boolean(parseReply(out, count));
  if (ok) writeFileSync(dir + id + '.reply.txt', 'judge: ' + JUDGE + '\n' + out);
  console.log(ok ? `${use} ${id} answered` : `${use} ${id} no usable answer: ${(out || r.stderr || String(r.error)).trim().slice(-300)}`);
  return ok;
}

// answers -> the database (texture-picks.json) and the tile-by-tile log (texture-pick-log.csv)
export function save(picks) {
  const data = {}, rows = [LOG_HEAD];
  for (const use of Object.keys(USES)) {
    const dir = picks + use + '/';
    if (!existsSync(dir)) continue;
    const ids = readdirSync(dir).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort(), answers = [];
    for (const id of ids) {
      if (!existsSync(dir + id + '.reply.txt')) continue;
      const sheet = json(dir + id + '.names.json'), text = readFileSync(dir + id + '.reply.txt', 'utf8'), reply = parseReply(text, sheet.length);
      if (!reply) continue;
      answers.push({ sheet, reply });
      rows.push(...logRows(use, id, sheet, reply, text.match(/^judge: (.+)$/m)?.[1] ?? 'unknown'));
    }
    if (answers.length) data[use] = { map: MAP.name, base: MAP.base, ask: USES[use].ask, sheetsAnswered: answers.length, sheetsTotal: ids.length, judge: 'AI picture judge, unverified', textures: merge(answers) };
  }
  writeFileSync(CAT + 'texture-picks.json', JSON.stringify(data, null, 1));
  writeFileSync(CAT + 'texture-pick-log.csv', rows.join('\n') + '\n');
  console.log(`${rows.length - 1} tile verdicts, ${Object.keys(data).length} jobs -> texture-picks.json and texture-pick-log.csv in ${CAT}`);
}
function send(dir, id, use) {
  const count = JSON.parse(readFileSync(dir + id + '.names.json', 'utf8')).length;
  const r = spawnSync(process.execPath, ['bridge-image-ask.mjs', '--image', dir + id + '.png', '--question', question(use, count).replace(/\s*\n\s*/g, ' '), '--wait', '600'], { cwd: ROOT + 'ollama-package/bridge', encoding: 'utf8' });
  const ok = Boolean(parseReply(r.stdout, count));
  if (ok) writeFileSync(dir + id + '.reply.txt', r.stdout);
  console.log(ok ? `${use} ${id} answered` : `${use} ${id} no usable answer: ${String(r.stdout).trim().slice(0, 300)}`);
  return ok;
}

// every unanswered picture of every job, within the hourly allowance. Stops after 3 failures in a row (relay off or limit message).
async function queue(picks) {
  const ledger = picks + 'sent.json', sent = existsSync(ledger) ? JSON.parse(readFileSync(ledger, 'utf8')) : [];
  let failed = 0;
  for (const use of Object.keys(USES)) {
    const dir = picks + use + '/';
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((x) => x.endsWith('.png')).sort()) {
      const id = file.slice(0, -4);
      if (existsSync(dir + id + '.reply.txt')) continue;
      const wait = waitMs(sent, Date.now());
      if (wait) { console.log(`allowance used: waiting ${Math.ceil(wait / 60000)} min`); await new Promise((done) => setTimeout(done, wait)); }
      sent.push(Date.now());
      writeFileSync(ledger, JSON.stringify(sent.slice(-400)));
      failed = send(dir, id, use) ? 0 : failed + 1;
      if (failed >= 3) { console.log('stopped: 3 in a row got no answer'); return; }
    }
  }
  console.log('queue done');
}

const json = (p) => JSON.parse(readFileSync(p, 'utf8').replace(/^﻿/, ''));

function candidates(use) {
  const catalog = Object.values(json(CAT + 'texture-catalog.json')), themes = json(CAT + 'theme-db.json').textures;
  const list = Array.isArray(catalog[0]) ? catalog[0] : catalog;
  // ground-like materials are always shown, whatever the theme list says (the owner: use dirt and others to help): the judge decides. Building skins are left out.
  // natural materials are always shown, whatever the theme list says (the owner: use dirt and others to help): the judge decides.
  const built = (e) => /^(gd|gdi|nod|hnd|pwr|sam|shp|ref|stp|mg|mn|bar|wep|agd|atr|obl|con|com)[_-]/i.test(e.texture);
  return list.filter((e) => {
    const t = themes[e.texture], snowOk = t && (t.universal || t.allowed.includes('snow'));
    const natural = ['snow', 'sand', 'grass', 'dirt', 'rock'].includes(e.material);
    if (e.texture === MAP.base || e.m2 <= 500 || !existsSync(ddsPath(e.texture)) || !USES[use].keep(e) || /^alpha[_-]/i.test(e.texture)) return false;
    if (built(e)) return Boolean(USES[use].built) && e.m2 > 3000;
    return natural || (snowOk && ['road', 'concrete', 'metal', 'other'].includes(e.material) && (USES[use].built || e.material === 'road' || e.material === 'other'));
  }).map((e) => e.texture);
}

const [cmd, use] = process.argv.slice(2);
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!(USES[use] || cmd === 'queue' || cmd === 'codex' || cmd === 'merge') || !['sheets', 'ask', 'queue', 'codex', 'export', 'collect', 'merge'].includes(cmd)) { console.log(`usage: node texture-pick.mjs sheets|ask|queue|codex|export|collect|merge ${Object.keys(USES).join('|')}`); process.exit(1); }
  const picks = `${ROOT}updateforclaude/research/texture-picks/`;
  if (cmd === 'queue') { await queue(picks); save(picks); process.exit(0); }
  if (cmd === 'merge') { save(picks); process.exit(0); }
  if (cmd === 'codex') {
    // codex [use] [--limit n]: every unanswered picture, database updated every 5 answers; stops after 3 failures in a row
    const at = process.argv.indexOf('--limit'), limit = at > 0 ? +process.argv[at + 1] : Infinity;
    let done = 0, failed = 0;
    for (const u of USES[use] ? [use] : Object.keys(USES)) {
      for (const file of existsSync(picks + u) ? readdirSync(picks + u).filter((x) => x.endsWith('.png')).sort() : []) {
        const id = file.slice(0, -4);
        if (done >= limit || failed >= 3 || existsSync(`${picks}${u}/${id}.reply.txt`)) continue;
        failed = codex(`${picks}${u}/`, id, u) ? 0 : failed + 1;
        if (++done % 5 === 0) save(picks);
      }
    }
    save(picks);
    if (failed >= 3) console.log('stopped: 3 in a row got no answer');
    process.exit(failed >= 3 ? 1 : 0);
  }
  const dir = picks + use + '/';
  mkdirSync(dir, { recursive: true });
  if (cmd === 'sheets') {
    const names = candidates(use), all = groups(names, 6, 2);
    all.forEach((sheet, i) => {
      const id = `sheet-${String(i + 1).padStart(3, '0')}`;
      writeFileSync(dir + id + '.png', sheetPicture(MAP.base, sheet));
      writeFileSync(dir + id + '.names.json', JSON.stringify(sheet));
    });
    console.log(`${names.length} textures, ${all.length} sheets in ${dir}`);
  }
  const sheets = readdirSync(dir).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort();
  if (cmd === 'ask') {
    const at = process.argv.indexOf('--limit'), limit = at > 0 ? +process.argv[at + 1] : sheets.length;
    let sent = 0, failed = 0;
    for (const id of sheets) {
      if (sent >= limit || failed >= 3) break;
      if (existsSync(dir + id + '.reply.txt')) continue;
      const count = json(dir + id + '.names.json').length;
      const ok = send(dir, id, use);
      sent++;
      if (ok) failed = 0; else failed++;
    }
  }
  // export / collect: another AI that can see pictures (Codex on the Mac) judges the sheets from the server share. Names stay here.
  const share = `//the-server/YourDrive/Renegade Data/TexturePicks/${use}/`;
  if (cmd === 'export') {
    mkdirSync(share + 'replies', { recursive: true });
    for (const id of sheets) copyFileSync(dir + id + '.png', share + id + '.png');
    const count = json(dir + sheets[0] + '.names.json').length;
    writeFileSync(share + 'TASK.md', `# Judge ${sheets.length} texture pictures (${use})

Look at EACH sheet-NNN.png yourself, one at a time. For each, write replies/sheet-NNN.reply.txt containing only the JSON. Do not guess without looking; if you cannot see a picture, say so and stop. Skip sheets that already have a reply. Change nothing else.

Question for every picture:
${question(use, count)}
`);
    console.log(`${sheets.length} pictures and TASK.md in ${share}`);
  }
  if (cmd === 'collect') {
    let got = 0, refused = 0;
    for (const id of sheets) {
      const from = share + 'replies/' + id + '.reply.txt';
      if (!existsSync(from)) continue;
      if (parseReply(readFileSync(from, 'utf8'), json(dir + id + '.names.json').length)) { copyFileSync(from, dir + id + '.reply.txt'); got++; } else refused++;
    }
    console.log(`${got} answers collected, ${refused} unreadable, of ${sheets.length}`);
  }

}
