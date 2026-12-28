import { loadDesign, modelProblems } from './check-models.mjs';
const names = ['canyon-melt-v10', 'desert-mesa-run', 'snow-glacier-pass', 'city-downtown', 'grass-rolling-hills'].map(loadDesign);
const anchors = [['VDX_GDI_HUMVEE', -62, 116], ['skip', 0, 0]]; const _unused = [['VDX_NOD_BUGGY', -52, 10], ['VDX_GDI_HUMVEE', -70, 100], ['VDX_NOD_TRUCK', -56, -44], ['VDX_GDI_HUMVEE', -72, -98], ['dsp_firelog', -40, 28], ['dsp_firelog', -44, -2]];
for (const [m, ax, ay] of anchors) { let best = null;
  for (let r = 0; r <= 26 && !best; r += 2) for (let a = 0; a < 360 && !best; a += 15) { const x = Math.round(ax + r * Math.cos(a * Math.PI / 180)), y = Math.round(ay + r * Math.sin(a * Math.PI / 180)); if (x > -30 || x < -118 || Math.abs(y) > 118) continue;
    const ms = [{ model: m, at: [x, y] }, { model: 'cht_fire', at: [x + 1.2, y + 1.2] }]; if (names.every((d) => modelProblems(d, ms).length === 0)) best = [x, y]; }
  console.log(m.padEnd(16), 'anchor', ax, ay, '->', best ? best.join(', ') : 'NO LEGAL SPOT within 26 m'); }