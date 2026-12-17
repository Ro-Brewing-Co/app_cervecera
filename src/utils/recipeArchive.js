export function createImportedRecipeEntry(jsonObj) {
  if (
    !jsonObj ||
    !jsonObj.recipe ||
    typeof jsonObj.recipe !== 'object' ||
    !Array.isArray(jsonObj.recipe.malts) ||
    !Array.isArray(jsonObj.recipe.hops)
  ) {
    throw new Error('Formato JSON inválido para BrewLab.');
  }

  const snapshotFields = ['og', 'fg', 'abv', 'ibu', 'srm'];
  const snapshotIsValid =
    jsonObj.snapshot &&
    snapshotFields.every((field) => Number.isFinite(jsonObj.snapshot[field]));

  return {
    savedId: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toISOString(),
    title: (typeof jsonObj.title === 'string' && jsonObj.title.trim()) ||
      jsonObj.recipe.recipeName ||
      'Receta importada',
    recipe: jsonObj.recipe,
    baseWaterPresetId: jsonObj.baseWaterPresetId,
    baseWater: jsonObj.baseWater,
    mashSalts: jsonObj.mashSalts,
    spargeSalts: jsonObj.spargeSalts,
    snapshot: snapshotIsValid ? jsonObj.snapshot : undefined,
  };
}
