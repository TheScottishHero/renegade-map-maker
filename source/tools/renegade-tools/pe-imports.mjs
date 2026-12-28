// pe-imports.mjs - list a PE file's machine type and imported DLL names (static read, no execution).
import { readFileSync } from 'node:fs';
const f = process.argv[2];
const b = readFileSync(f);
const peOff = b.readUInt32LE(0x3c);
const machine = b.readUInt16LE(peOff + 4);
const magic = b.readUInt16LE(peOff + 24);
const numSec = b.readUInt16LE(peOff + 6);
const optSize = b.readUInt16LE(peOff + 20);
const secOff = peOff + 24 + optSize;
const dirOff = magic === 0x10b ? peOff + 24 + 96 : peOff + 24 + 112;
const impRVA = b.readUInt32LE(dirOff + 8);
const sections = [];
for (let i = 0; i < numSec; i++) {
  const o = secOff + i * 40;
  sections.push({ va: b.readUInt32LE(o + 12), vsz: b.readUInt32LE(o + 8), raw: b.readUInt32LE(o + 20) });
}
const rva2off = (rva) => { for (const s of sections) if (rva >= s.va && rva < s.va + Math.max(s.vsz, 1)) return rva - s.va + s.raw; return -1; };
const names = [];
if (impRVA) {
  let p = rva2off(impRVA);
  while (p >= 0 && b.readUInt32LE(p + 12) !== 0) {
    const nameOff = rva2off(b.readUInt32LE(p + 12));
    names.push(b.toString('latin1', nameOff, b.indexOf(0, nameOff)));
    p += 20;
  }
}
const mach = { 0x14c: 'x86 (32-bit)', 0x8664: 'x64 (64-bit)' }[machine] || hex(machine);
function hex(n) { return '0x' + n.toString(16); }
console.log(`${f.split(/[\/]/).pop()}: ${mach}`);
console.log('  imports: ' + names.join(', '));
