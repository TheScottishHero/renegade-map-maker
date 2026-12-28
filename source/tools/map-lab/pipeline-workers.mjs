import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';
import { acquireLock, isStopped, lockOwner } from './pipeline-io.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const workerLock = (name, here = HERE) => path.join(here, name + '.lock');
export const macHours = (hour = new Date().getHours()) => hour >= 22 || hour < 8;

// Older Windows workers may still be running without a process lock.
export function legacyWorker(name) {
  if (process.platform !== 'win32') return '';
  const pattern = `(?:^|[\\\\/\\s"])${name}\\.mjs(?:[\\s"]|$)`;
  return execFileSync('powershell.exe', ['-NoProfile', '-Command',
    `$ErrorActionPreference = 'Stop'; Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object CommandLine -Match '${pattern}' | Select-Object -ExpandProperty ProcessId`],
    { encoding: 'utf8', windowsHide: true, timeout: 10000 }).trim();
}

export async function withWorkerLock(name, eligible, work, {
  here = HERE, acquire = acquireLock, notify = acquired => process.send?.({ acquired }),
} = {}) {
  const allowed = () => !isStopped(here) && eligible();
  const release = allowed() && await acquire(workerLock(name, here));
  try {
    const acquired = Boolean(release) && allowed();
    notify(acquired);
    if (acquired) await work();
  } finally { if (release) release(); }
}

export function startWorker(name, here = HERE) {
  const log = fs.openSync(path.join(here, name + '.log'), 'a');
  let child;
  try {
    const args = name === 'doctor' ? ['--report-only'] : [];
    child = spawn(process.execPath, [path.join(here, name + '.mjs'), ...args],
      { cwd: here, detached: true, stdio: ['ignore', log, log, 'ipc'], windowsHide: true });
  } finally { fs.closeSync(log); }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { child.kill(); reject(Error('lock confirmation timed out')); }, 10000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', () => { clearTimeout(timer); reject(Error('exited before confirming lock')); });
    child.once('message', ({ acquired }) => {
      clearTimeout(timer);
      if (child.connected) child.disconnect();
      child.unref();
      resolve(acquired);
    });
  });
}

export async function superviseWorker(name, {
  stopped = () => isStopped(HERE), night = macHours, owner = () => lockOwner(workerLock(name)),
  legacy = () => legacyWorker(name), start = () => startWorker(name),
} = {}) {
  if (stopped()) return 'STOP present';
  if (name === 'mac-night' && !night()) return 'outside 22:00–08:00';
  if (await owner() || legacy()) return 'already running';
  if (stopped()) return 'STOP present';
  if (name === 'mac-night' && !night()) return 'outside 22:00–08:00';
  if (await start()) return 'started (lock confirmed)';
  if (stopped()) return 'STOP present';
  if (name === 'mac-night' && !night()) return 'outside 22:00–08:00';
  if (await owner()) return 'already running';
  throw Error('worker did not acquire its lock');
}
