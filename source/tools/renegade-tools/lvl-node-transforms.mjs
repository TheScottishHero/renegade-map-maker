// lvl-node-transforms.mjs - read editor node transforms from a stock .LVL file.
// Source: Tools/LevelEdit/Node.cpp (NodeClass::Save / Load_Variables). Node variables are a chunk 0x100 with micro-chunks:
//   0x01 VARID_NAME (string), 0x02 IS_LOCKED, 0x03 VARID_PRESETID (u32), 0x04 VARID_ID (u32),
//   0x05 ROT_RESTRICT, 0x06 THISPTR, 0x07 VARID_TRANSFORM (Matrix3D = 12 floats, 3 rows x 4 columns, row-major).
// The translation is column 4: floats 3, 7, 11.
// Node type = nearest ancestor chunk 0x0005xxxx (0x50022 spawner, 0x50023 building, 0x50015 VIS point, ...).
// Usage: node lvl-node-transforms.mjs <file.LVL> <out.csv>
import { readFileSync, writeFileSync } from 'node:fs';

const [file, outCsv] = process.argv.slice(2);
if (!file || !outCsv) { console.error('usage: node lvl-node-transforms.mjs <file.LVL> <out.csv>'); process.exit(1); }
const buf = readFileSync(file);
const hex = (n) => '0x' + (n >>> 0).toString(16).padStart(8, '0');
const TYPE_NAMES = { 0x50022: 'spawner', 0x50023: 'building', 0x50015: 'vis_point', 0x5000f: 'node_15f', 0x5000c: 'node_0c', 0x5000a: 'node_0a' };
const rows = [['source_file', 'node_chunk', 'node_type', 'instance_name', 'node_id', 'preset_id', 'x', 'y', 'z', 'r11', 'r12', 'r13', 'r21', 'r22', 'r23', 'r31', 'r32', 'r33']];
const typeCounts = new Map();
let nodes = 0;

function microChunks(start, end) {
  const out = new Map();
  let p = start;
  while (p + 2 <= end) {
    const id = buf[p], size = buf[p + 1];
    if (p + 2 + size > end) break;
    if (!out.has(id)) out.set(id, buf.subarray(p + 2, p + 2 + size));
    p += 2 + size;
  }
  return out;
}

function readVariables(start, len, ancestorNode) {
  const m = microChunks(start, start + len);
  const tr = m.get(0x07);
  if (!tr || tr.length !== 48) return;
  const f = [];
  for (let k = 0; k < 12; k++) f.push(tr.readFloatLE(k * 4));
  const name = m.has(0x01) ? m.get(0x01).toString('latin1').replace(/\0+$/, '') : '';
  const u32 = (id) => (m.has(id) && m.get(id).length === 4 ? m.get(id).readUInt32LE(0) : '');
  const typ = ancestorNode ? (TYPE_NAMES[ancestorNode.type] || '') : '';
  nodes++;
  if (ancestorNode) typeCounts.set(typ || hex(ancestorNode.type), (typeCounts.get(typ || hex(ancestorNode.type)) || 0) + 1);
  rows.push([file.split(/[\\/]/).pop(), ancestorNode ? hex(ancestorNode.type) : '', typ, name, u32(0x04), u32(0x03),
    ...[f[3], f[7], f[11], f[0], f[1], f[2], f[4], f[5], f[6], f[8], f[9], f[10]].map((v) => (Number.isFinite(v) ? v.toFixed(4) : ''))]);
}

// walk the chunk tree; ancestors carry the last 0x0005xxxx container type seen
function walk(start, end, depth, ancestorNode) {
  let p = start;
  while (p + 8 <= end) {
    const type = buf.readUInt32LE(p);
    const raw = buf.readUInt32LE(p + 4);
    const container = (raw & 0x80000000) !== 0;
    const size = raw & 0x7fffffff;
    const body = p + 8;
    const bodyEnd = Math.min(body + size, end);
    if (body + size > end) break;
    if (type === 0x00000100) {
      readVariables(body, size, ancestorNode);
    } else if (container && depth < 40) {
      const isNode = (type >>> 16) === 0x0005 && TYPE_NAMES[type] !== undefined;
      walk(body, bodyEnd, depth + 1, isNode ? { type } : ancestorNode);
    }
    p = body + size;
  }
}

walk(0, buf.length, 0, null);
writeFileSync(outCsv, rows.map((r) => r.map((v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.split('"').join('""') + '"' : s; }).join(',')).join('\n') + '\n', 'utf8');
console.log(`${file.split(/[\\/]/).pop()}: ${nodes} nodes with a transform`);
for (const [k, v] of typeCounts) console.log(`  ${k}: ${v}`);
console.log('wrote ' + outCsv);
