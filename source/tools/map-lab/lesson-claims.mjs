export function measuredClaims(facts, ours) {
  const fields = ['props', 'walkablePct', 'packagedTextures512'];
  for (const [kind, values] of Object.entries(facts.kinds ?? {})) {
    if (values.count < 5 || !(ours.kinds?.[kind]?.count >= 5)) continue;
    for (const key of ['medianGroup', 'alonePct', 'medianMetresToBase', 'againstPct', 'turnedPct']) fields.push('kinds.' + kind + '.' + key);
  }
  return fields.flatMap(field => {
    const a = valueAt(facts, field), b = valueAt(ours, field);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return [];
    return [{ field, thisMap: a, ourMap: b, text: `thisMap.${field} = ${a}; ourMap.${field} = ${b}; this map is ${a > b ? 'higher' : 'lower'} for ${field}.` }];
  });
}

function valueAt(object, field) {
  return field.split('.').reduce((value, key) => value && Object.hasOwn(value, key) ? value[key] : undefined, object);
}

export function fieldReferences(fields, measurements) {
  return Array.isArray(fields) && fields.length > 0 && fields.every(field =>
    typeof field === 'string' && /^(thisMap|ourMap)\./.test(field) && Number.isFinite(valueAt(measurements, field)));
}

export function reusableLesson(saved, input, rowsKey) {
  return Boolean(saved?.facts && !saved.ai?.error && rowsKey && saved.rowsKey === rowsKey &&
    Object.keys(input).every(key => saved.input?.[key] === input[key]) &&
    (input.noAI || saved.facts.map === 'ours_mb-labfps' || saved.facts.props < 10 || Array.isArray(saved.ai?.ideas)));
}
