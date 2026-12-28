import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import { createHash, randomUUID } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

export function fingerprint(paths) {
  const hash = createHash('sha256');
  function visit(file) {
    hash.update(JSON.stringify(file));
    if (!fs.existsSync(file)) { hash.update('missing'); return; }
    const stat = fs.lstatSync(file);
    if (stat.isDirectory()) for (const name of fs.readdirSync(file).sort()) visit(path.join(file, name));
    else if (stat.isFile()) hash.update(createHash('sha256').update(fs.readFileSync(file)).digest());
    else if (stat.isSymbolicLink()) hash.update(fs.readlinkSync(file));
  }
  for (const file of paths) visit(file);
  return hash.digest('hex');
}

export function atomicWrite(file, data) {
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temp, data, { flag: 'wx', flush: true });
    fs.renameSync(temp, file);
  } finally { fs.rmSync(temp, { force: true }); }
}

export function readJournal(file) {
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  return lines.flatMap((line, i) => {
    if (!line.trim()) return [];
    try { return [JSON.parse(line)]; }
    catch (e) {
      if (i === lines.length - 1) return [];
      throw e;
    }
  });
}

export function appendJournal(file, row) {
  const entry = JSON.stringify(row) + '\n';
  if (fs.existsSync(file)) {
    const fd = fs.openSync(file, 'r');
    const last = Buffer.alloc(1);
    let original;
    try {
      const end = fs.fstatSync(fd).size;
      if (end) fs.readSync(fd, last, 0, 1, end - 1);
      if (end && last[0] !== 10) original = fs.readFileSync(fd);
    } finally { fs.closeSync(fd); }
    if (original) {
      const start = original.lastIndexOf(10) + 1;
      let valid = true;
      try { JSON.parse(original.subarray(start).toString()); } catch { valid = false; }
      if (!valid) atomicWrite(file + '.interrupted-' + randomUUID(), original.subarray(start));
      atomicWrite(file, Buffer.concat([valid ? original : original.subarray(0, start), Buffer.from((valid ? '\n' : '') + entry)]));
      return;
    }
  }
  fs.appendFileSync(file, entry, { flush: true });
}

function lockAddress(file) {
  const id = createHash('sha256').update(path.resolve(file).toLowerCase()).digest('hex');
  return process.platform === 'win32' ? '\\\\.\\pipe\\renegade-' + id : process.platform === 'linux' ? '\0renegade-' + id : path.join(os.tmpdir(), 'rg-' + id.slice(0, 24));   // a Mac has no nameless sockets: a file, which can stay behind
}

export async function acquireLock(file) {
  const server = net.createServer(socket => socket.end(String(process.pid)));
  return new Promise((resolve, reject) => {
    const at = lockAddress(file), taken = async e => {
      if (e.code !== 'EADDRINUSE') return reject(e);
      if (['win32', 'linux'].includes(process.platform) || await lockOwner(file)) return resolve(null);
      fs.rmSync(at, { force: true }); server.once('error', x => x.code === 'EADDRINUSE' ? resolve(null) : reject(x)); server.listen(at);   // nobody answers: left behind by a run that was stopped
    };
    server.once('listening', () => resolve(() => server.close())); server.once('error', taken); server.listen(at);
  });
}

export async function lockOwner(file) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(lockAddress(file));
    let pid = '';
    socket.on('data', data => { pid += data; });
    socket.on('end', () => resolve(Number(pid) || null));
    socket.on('error', e => ['ENOENT', 'ECONNREFUSED'].includes(e.code) ? resolve(null) : reject(e));
  });
}

export function legacyRunner(file) {
  if (process.platform !== 'win32' || !fs.existsSync(file)) return null;
  const pid = Number(fs.readFileSync(file, 'utf8'));
  if (!Number.isSafeInteger(pid) || pid < 1 || pid === process.pid) return null;
  const command = execFileSync('powershell.exe', ['-NoProfile', '-Command', '(Get-CimInstance Win32_Process -Filter "ProcessId = ' + pid + '").CommandLine'], { encoding: 'utf8', windowsHide: true, timeout: 10000 });
  return /(?:^|[\\/\s"])run-all\.mjs(?:["\s]|$)/i.test(command) ? pid : null;
}

export function gameRunning({ platform = process.platform, exec = execFileSync } = {}) {
  if (platform !== 'win32') return false;
  const options = { encoding: 'utf8', windowsHide: true, timeout: 10000, stdio: ['ignore', 'pipe', 'pipe'] };
  try {
    // Use the read-only PowerShell process probe directly. tasklist can stall
    // under inference load, and its timeout is a spawnSync exception rather
    // than a useful "no game" result.
    const running = exec('powershell.exe', ['-NoProfile', '-Command',
      '[bool](Get-Process -Name game,game2 -ErrorAction SilentlyContinue)'], options).trim();
    if (!/^(true|false)$/i.test(running)) throw Error('game process status unavailable');
    return /^true$/i.test(running);
  } catch (e) { throw Error('game process status unavailable: ' + e.message); }
}
export function parseModelJson(raw) {
  if (typeof raw !== 'string' || !raw.trim()) throw Error('empty model response');
  const text = raw.trim(), start = text.indexOf('{'), end = text.lastIndexOf('}');
  if (start < 0 || end < start) throw Error('model response contains no JSON object');
  return JSON.parse(text.slice(start, end + 1));
}
export const isStopped = here => fs.existsSync(path.join(here, 'STOP'));

export async function waitWhileGame({ stopped, game = gameRunning, pause = () => delay(1000) }) {
  while (!stopped()) {
    if (!game()) return !stopped();
    await pause();
  }
  return false;
}

export async function guardedCommand(exe, args, { cwd, input, stopped, game = gameRunning, interval = 1000, timeout = 8 * 3600000 }) {
  if (stopped() || game()) return { ok: false, out: 'STOP or game active' };
  return new Promise(resolve => {
    const ownGroup = process.platform !== 'win32' && !process.env.RENEGADE_GUARDED_CHILD;
    const child = spawn(exe, args, { cwd, windowsHide: true, detached: ownGroup,
      env: { ...process.env, RENEGADE_GUARDED_CHILD: '1' } });
    let out = '', reason = '';
    child.stdout.on('data', chunk => { out = (out + chunk).slice(-(1 << 24)); });
    child.stderr.on('data', chunk => { out = (out + chunk).slice(-(1 << 24)); });
    child.stdin.on('error', () => {});
    child.stdin.end(input);
    const cancel = why => {
      if (reason) return;
      reason = why;
      try {
        if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 5000, stdio: 'ignore' });
        else process.kill(ownGroup ? -child.pid : child.pid, 'SIGKILL');
      } catch { child.kill('SIGKILL'); }
    };
    const poll = setInterval(() => {
      try { if (stopped() || game()) cancel('STOP or game active'); }
      catch (e) { cancel(e.message); }
    }, interval);
    const deadline = setTimeout(() => cancel('timed out'), timeout);
    child.once('error', e => { reason ||= e.message; });
    child.once('close', status => {
      clearInterval(poll);
      clearTimeout(deadline);
      resolve({ ok: !reason && status === 0, out: reason ? out + '\n' + reason : out });
    });
  });
}

export function checkedBatch(expected, answers, key, valid) {
  const names = new Set(expected.map(row => row[key]));
  if (!Array.isArray(answers) || answers.length !== names.size) throw Error('incomplete batch');
  for (const row of answers) if (!row || !names.delete(row[key]) || !valid(row)) throw Error('invalid or duplicate batch answer');
  return answers;
}

export function checkCounts({ attempted, completed, failed, exclusions = {} }) {
  const excluded = Object.values(exclusions);
  if (![attempted, completed, failed, ...excluded.map(x => x.count)].every(n => Number.isInteger(n) && n >= 0) ||
      excluded.some(x => !x.reason) || failed || attempted !== completed + excluded.reduce((sum, x) => sum + x.count, 0)) {
    throw Error('incomplete work: ' + JSON.stringify({ attempted, completed, failed, exclusions }));
  }
  return { attempted, completed, failed, exclusions };
}

export async function guardedFetch(url, options, stopped) {
  const controller = new AbortController();
  const check = () => {
    try { if (stopped() || gameRunning()) controller.abort(Error('STOP or game active')); }
    catch (e) { controller.abort(e); }
  };
  check();
  const timer = setInterval(check, 1000);
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.any([options.signal, controller.signal]) });
    const body = await response.arrayBuffer();
    return new Response(body, { status: response.status, headers: response.headers });
  } finally { clearInterval(timer); }
}
