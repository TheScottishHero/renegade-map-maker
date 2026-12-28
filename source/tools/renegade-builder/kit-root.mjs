// Shared project root for every build script.
// The folder this file sits in, so the package runs from anywhere. RENEGADE_KIT is ignored on purpose: on the owner's machines it
// points at the live kit, and a copy must never read or write that. RENEGADE_PACKAGE_ROOT overrides it (tests only).
// Never write a drive path in a script: use KIT_ROOT or kitPath().
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = fileURLToPath(new URL('../../', import.meta.url));

export function kitRoot() {
  const raw = process.env.RENEGADE_PACKAGE_ROOT || HOME;
  return raw.replace(/\\/g, '/').replace(/\/+$/, '');
}

export const KIT_ROOT = kitRoot();

export function kitPath(...parts) {
  return path.posix.join(kitRoot(), ...parts);
}
