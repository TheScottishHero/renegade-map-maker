// Canonical Frostfang writer. Recipe generation itself writes nothing.
import { readFileSync, writeFileSync } from 'node:fs';
import { designFromRecipe } from './map-recipe.mjs';
const recipe = JSON.parse(readFileSync(new URL('./recipes/frost.json', import.meta.url), 'utf8'));
const d = designFromRecipe(recipe);
writeFileSync(new URL('./designs/mb-frost.design.json', import.meta.url), JSON.stringify(d, null, 1));
console.log('mb-frost: '+d.props.length+' props, '+d.models.length+' models, '+d.spawners.length+' spawners');
