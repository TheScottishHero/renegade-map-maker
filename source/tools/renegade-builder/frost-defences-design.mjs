// Separate opt-in experiment. Never writes mb-frost or runs a build.
import { writeFileSync } from 'node:fs';
import { designFromRecipe } from './map-recipe.mjs';
const design = designFromRecipe({ name: 'frost-defences', hills: 2, options: { extraObelisk: true } });
// Test-only correction: stock airstrip footprint and C-130 axis require yaw 3.
design.yaw.Nod_Airstrip = 3;
// This bunker pair crosses that flight corridor. Keep the control design intact.
design.props = design.props.filter(p => !(p.group === 'BUNK' && p.at[1] === -62));
// The original vegetation was checked against the old (vertical) footprint.
// Clear mirrored partners around the correctly oriented horizontal apron.
design.models = design.models.filter(m => !(Math.abs(m.at[0]) >= 265 && Math.abs(m.at[0]) <= 375 && m.at[1] >= -95.2 && m.at[1] <= -40.8));
design.note = 'TRIAL: paired extra main defences and low roadside snow piles. Alpine winter pass maintenance-road setting. Game checks required; mb-frost unchanged.';
writeFileSync(new URL('./designs/mb-frost-defences.design.json', import.meta.url), JSON.stringify(design,null,2)+'\n');
console.log('wrote designs/mb-frost-defences.design.json (trial)');
