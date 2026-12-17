import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGristMetrics,
  calculateHopsMetrics,
  calculateWaterChemistry,
  calculateWaterVolumes,
  calculateYeastAndCarb,
  srmToHex,
} from './brewingMath.js';
import { BREWING_PROFILES, buildScaledRecipeForProfile } from '../data/brewingProfiles.js';
import { createImportedRecipeEntry } from './recipeArchive.js';

test('Los perfiles propios tienen identificadores únicos y generan recetas completas', () => {
  assert.ok(BREWING_PROFILES.length >= 20, 'Debe incluir un catálogo amplio de plantillas originales');
  assert.equal(new Set(BREWING_PROFILES.map((profile) => profile.id)).size, BREWING_PROFILES.length);
  assert.ok(BREWING_PROFILES.some((profile) => profile.id === 'pilsner'));
  assert.ok(BREWING_PROFILES.some((profile) => profile.id === 'stout'));

  for (const profile of BREWING_PROFILES) {
    const recipe = buildScaledRecipeForProfile(profile, 20, 75);
    const grist = calculateGristMetrics(recipe);
    const hops = calculateHopsMetrics({
      hops: recipe.hops,
      batchSizeL: recipe.batchSizeL,
      og: grist.og,
      preBoilSg: grist.preBoilSg,
      boilTimeMin: recipe.boilTimeMin,
    });

    assert.equal(recipe.styleId, profile.id);
    assert.equal(recipe.batchSizeL, 20);
    assert.ok(recipe.malts.length > 0, `${profile.id} debe incluir maltas`);
    assert.ok(recipe.hops.length > 0, `${profile.id} debe incluir lúpulos`);
    assert.ok(grist.og > 1, `${profile.id} OG debe ser mayor que 1`);
    assert.ok(hops.totalIBU > 0, `${profile.id} debe calcular amargor`);
  }
});

test('Escalar volumen de 20L a 40L mantiene OG e IBU consistentes', () => {
  const hopForwardProfile = BREWING_PROFILES.find((profile) => profile.id === 'hop-forward');
  const r20 = buildScaledRecipeForProfile(hopForwardProfile, 20, 75);
  const r40 = buildScaledRecipeForProfile(hopForwardProfile, 40, 75);

  const g20 = calculateGristMetrics(r20);
  const g40 = calculateGristMetrics(r40);
  assert.ok(Math.abs(g20.og - g40.og) < 0.002);

  const h20 = calculateHopsMetrics({ hops: r20.hops, batchSizeL: 20, og: g20.og, preBoilSg: g20.preBoilSg });
  const h40 = calculateHopsMetrics({ hops: r40.hops, batchSizeL: 40, og: g40.og, preBoilSg: g40.preBoilSg });
  assert.ok(Math.abs(h20.totalIBU - h40.totalIBU) < 2);
});

test('Importar una receta compartida crea una copia local válida', () => {
  const recipe = {
    styleId: 'pale-ale',
    recipeName: 'Mi Pale Ale',
    malts: [{ name: 'Malta Pale Ale', weightKg: 4 }],
    hops: [{ name: 'Cascade', weightG: 20 }],
  };
  const imported = createImportedRecipeEntry({
    title: '  Mi receta compartida  ',
    recipe,
    snapshot: { og: 1.05, fg: 1.01, abv: 5.2, ibu: 30, srm: 6 },
  });

  assert.equal(imported.title, 'Mi receta compartida');
  assert.equal(imported.recipe, recipe);
  assert.equal(imported.snapshot.ibu, 30);
  assert.ok(imported.savedId.startsWith('rec-'));
  assert.throws(
    () => createImportedRecipeEntry({ recipe: { malts: [], hops: 'invalid' } }),
    /Formato JSON inválido/
  );
});

test('Química del agua calcula correctamente adiciones de Gypsum, CaCl2 y pH de maceración', () => {
  const res = calculateWaterChemistry({
    baseWater: { ca: 2, mg: 0, na: 2, cl: 3, so4: 2, hco3: 5 },
    mashSalts: { gypsumG: 5, cacl2G: 2, epsomG: 1, bakingSodaG: 0, lacticAcidMl: 2 },
    spargeSalts: { gypsumG: 3, cacl2G: 1, epsomG: 0, bakingSodaG: 0, lacticAcidMl: 1 },
    mashWaterL: 15,
    spargeWaterL: 15,
    malts: [{ weightKg: 4.5, lovibond: 2.5, category: 'base' }],
  });

  assert.ok(res.finalWater.ca > 80);
  assert.ok(res.finalWater.so4 > res.finalWater.cl);
  assert.ok(res.so4ClRatio > 1.5);
  assert.ok(res.estimatedMashPh >= 5.0 && res.estimatedMashPh <= 5.6);
});

test('Volúmenes de agua y levadura devuelven valores físicamente coherentes', () => {
  const vols = calculateWaterVolumes({ totalGrainKg: 5, batchSizeL: 20, waterToGrainRatio: 3.0 });
  assert.equal(vols.mashWaterL, 15);
  assert.ok(vols.spargeWaterL > 10);
  assert.ok(vols.strikeTempC > 66);

  const yeast = calculateYeastAndCarb({ batchSizeL: 20, og: 1.052, pitchRateMillionPerMlPlato: 0.75, targetCo2Volumes: 2.5 });
  assert.ok(yeast.billionsNeeded > 150 && yeast.billionsNeeded < 250);
  assert.ok(yeast.dextroseG > 100 && yeast.dextroseG < 200);
  assert.equal(srmToHex(4), '#FFBF42');
});
