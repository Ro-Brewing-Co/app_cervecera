import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import { BREWING_PROFILES, buildScaledRecipeForProfile } from '../data/brewingProfiles.js';
import { BASE_WATER_PRESETS } from '../data/brewingCatalog.js';
import { createImportedRecipeEntry } from '../utils/recipeArchive.js';
import {
  calculateGristMetrics,
  calculateHopsMetrics,
  calculateWaterVolumes,
  calculateWaterChemistry,
  calculateYeastAndCarb,
} from '../utils/brewingMath.js';

const STORAGE_ACTIVE_KEY = 'brewlab_active_v1';
const STORAGE_SAVED_KEY = 'brewlab_saved_v1';

const BrewContext = createContext(null);

function computeRecommendedSalts(baseWater, target, mashWaterL, spargeWaterL, malts) {
  const safeMashL = Math.max(1, mashWaterL || 15);
  const safeSpargeL = Math.max(1, spargeWaterL || 14);
  const totalL = safeMashL + safeSpargeL;

  // Diferencias necesarias en ppm
  const neededMg = Math.max(0, (target.mg || 0) - (baseWater.mg || 0));
  const epsomTotalG = Math.min(25, (neededMg * totalL) / 98.6);
  const so4FromEpsom = (epsomTotalG * 389.7) / totalL;

  const neededCl = Math.max(0, (target.cl || 0) - (baseWater.cl || 0));
  const cacl2TotalG = Math.min(35, (neededCl * totalL) / 482.3);

  const neededSo4 = Math.max(0, (target.so4 || 0) - (baseWater.so4 || 0) - so4FromEpsom);
  const gypsumTotalG = Math.min(40, (neededSo4 * totalL) / 557.7);

  const neededHco3 = (target.hco3 || 0) - (baseWater.hco3 || 0);
  const bakingSodaTotalG = neededHco3 > 15 ? Math.min(20, (neededHco3 * totalL) / 726.0) : 0;

  const mashShare = safeMashL / totalL;
  const spargeShare = safeSpargeL / totalL;

  const mashSalts = {
    gypsumG: Number((gypsumTotalG * mashShare).toFixed(1)),
    cacl2G: Number((cacl2TotalG * mashShare).toFixed(1)),
    epsomG: Number((epsomTotalG * mashShare).toFixed(1)),
    bakingSodaG: Number((bakingSodaTotalG * mashShare).toFixed(1)),
    lacticAcidMl: 0,
  };

  const spargeSalts = {
    gypsumG: Number((gypsumTotalG * spargeShare).toFixed(1)),
    cacl2G: Number((cacl2TotalG * spargeShare).toFixed(1)),
    epsomG: Number((epsomTotalG * spargeShare).toFixed(1)),
    bakingSodaG: 0,
    lacticAcidMl: 0,
  };

  // Ajuste iterativo fino de Ácido Láctico (88%) para buscar pH de maceración óptimo ~5.35
  const preCheck = calculateWaterChemistry({
    baseWater,
    mashSalts,
    spargeSalts,
    mashWaterL: safeMashL,
    spargeWaterL: safeSpargeL,
    malts,
  });

  if (preCheck.estimatedMashPh > 5.45) {
    // Cada 1 mL en ~15L reduce pH aprox 0.06-0.08
    for (let ml = 0.5; ml <= 15; ml += 0.5) {
      const test = calculateWaterChemistry({
        baseWater,
        mashSalts: { ...mashSalts, lacticAcidMl: ml },
        spargeSalts,
        mashWaterL: safeMashL,
        spargeWaterL: safeSpargeL,
        malts,
      });
      if (test.estimatedMashPh <= 5.38) {
        mashSalts.lacticAcidMl = Number(ml.toFixed(1));
        break;
      }
    }
  }

  // Acidificación ligera de lavado si el agua base es alcalina
  if ((baseWater.hco3 || 0) > 60) {
    spargeSalts.lacticAcidMl = Number((((baseWater.hco3 - 40) * safeSpargeL) / 518).toFixed(1));
  }

  return { mashSalts, spargeSalts };
}

function getInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.recipe && parsed.recipe.styleId) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh defaults
  }

  const defaultStyle = BREWING_PROFILES[0];
  const defaultRecipe = buildScaledRecipeForProfile(defaultStyle, 20, 75);
  const defaultWater = BASE_WATER_PRESETS[0].profile;
  const vols = calculateWaterVolumes({
    totalGrainKg: defaultRecipe.malts.reduce((acc, m) => acc + m.weightKg, 0),
    batchSizeL: defaultRecipe.batchSizeL,
    waterToGrainRatio: defaultRecipe.waterToGrainRatio,
    boilTimeMin: defaultRecipe.boilTimeMin,
    boilOffRateLPerHr: defaultRecipe.boilOffRateLPerHr,
    grainAbsorptionLPerKg: defaultRecipe.grainAbsorptionLPerKg,
    trubLossL: defaultRecipe.trubLossL,
    mashTempC: defaultRecipe.mashTempC,
  });
  const salts = computeRecommendedSalts(
    defaultWater,
    defaultStyle.waterTarget,
    vols.mashWaterL,
    vols.spargeWaterL,
    defaultRecipe.malts
  );

  return {
    recipe: defaultRecipe,
    autoScaleOnBatchChange: true,
    baseWaterPresetId: 'ro',
    baseWater: defaultWater,
    mashSalts: salts.mashSalts,
    spargeSalts: salts.spargeSalts,
  };
}

export function BrewProvider({ children }) {
  const [initial] = useState(getInitialState);
  const [activeTab, setActiveTab] = useState('master');
  const [recipe, setRecipe] = useState(initial.recipe);
  const [autoScaleOnBatchChange, setAutoScaleOnBatchChange] = useState(
    initial.autoScaleOnBatchChange ?? true
  );
  const [baseWaterPresetId, setBaseWaterPresetId] = useState(initial.baseWaterPresetId || 'ro');
  const [baseWater, setBaseWater] = useState(initial.baseWater);
  const [mashSalts, setMashSalts] = useState(initial.mashSalts);
  const [spargeSalts, setSpargeSalts] = useState(initial.spargeSalts);

  const [savedRecipes, setSavedRecipes] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Persistencia automática en LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_ACTIVE_KEY,
        JSON.stringify({
          recipe,
          autoScaleOnBatchChange,
          baseWaterPresetId,
          baseWater,
          mashSalts,
          spargeSalts,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [recipe, autoScaleOnBatchChange, baseWaterPresetId, baseWater, mashSalts, spargeSalts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedRecipes));
    } catch {
      // Ignore quota errors
    }
  }, [savedRecipes]);

  const activeStyle = useMemo(
    () => BREWING_PROFILES.find((profile) => profile.id === recipe.styleId) || BREWING_PROFILES[0],
    [recipe.styleId]
  );

  // Cálculos sincronizados en tiempo real
  const gristMetrics = useMemo(
    () =>
      calculateGristMetrics({
        malts: recipe.malts,
        batchSizeL: recipe.batchSizeL,
        efficiencyPct: recipe.efficiencyPct,
        boilTimeMin: recipe.boilTimeMin,
        boilOffRateLPerHr: recipe.boilOffRateLPerHr,
        mashTempC: recipe.mashTempC,
        yeastAttenuationPct: recipe.yeastAttenuationPct,
      }),
    [
      recipe.malts,
      recipe.batchSizeL,
      recipe.efficiencyPct,
      recipe.boilTimeMin,
      recipe.boilOffRateLPerHr,
      recipe.mashTempC,
      recipe.yeastAttenuationPct,
    ]
  );

  const hopsMetrics = useMemo(
    () =>
      calculateHopsMetrics({
        hops: recipe.hops,
        batchSizeL: recipe.batchSizeL,
        og: gristMetrics.og,
        preBoilSg: gristMetrics.preBoilSg,
        boilTimeMin: recipe.boilTimeMin,
      }),
    [recipe.hops, recipe.batchSizeL, gristMetrics.og, gristMetrics.preBoilSg, recipe.boilTimeMin]
  );

  const waterVolumes = useMemo(
    () =>
      calculateWaterVolumes({
        totalGrainKg: gristMetrics.totalKg,
        batchSizeL: recipe.batchSizeL,
        waterToGrainRatio: recipe.waterToGrainRatio,
        boilTimeMin: recipe.boilTimeMin,
        boilOffRateLPerHr: recipe.boilOffRateLPerHr,
        grainAbsorptionLPerKg: recipe.grainAbsorptionLPerKg,
        trubLossL: recipe.trubLossL,
        mashTempC: recipe.mashTempC,
      }),
    [
      gristMetrics.totalKg,
      recipe.batchSizeL,
      recipe.waterToGrainRatio,
      recipe.boilTimeMin,
      recipe.boilOffRateLPerHr,
      recipe.grainAbsorptionLPerKg,
      recipe.trubLossL,
      recipe.mashTempC,
    ]
  );

  const waterChemistry = useMemo(
    () =>
      calculateWaterChemistry({
        baseWater,
        mashSalts,
        spargeSalts,
        mashWaterL: waterVolumes.mashWaterL,
        spargeWaterL: waterVolumes.spargeWaterL,
        malts: recipe.malts,
      }),
    [baseWater, mashSalts, spargeSalts, waterVolumes.mashWaterL, waterVolumes.spargeWaterL, recipe.malts]
  );

  const yeastAndCarb = useMemo(
    () =>
      calculateYeastAndCarb({
        batchSizeL: recipe.batchSizeL,
        og: gristMetrics.og,
        pitchRateMillionPerMlPlato: recipe.pitchRate,
        targetCo2Volumes: recipe.co2Volumes,
        fermentationTempC: recipe.fermentationTempC,
      }),
    [recipe.batchSizeL, gristMetrics.og, recipe.pitchRate, recipe.co2Volumes, recipe.fermentationTempC]
  );

  // Acciones principales
  const selectStyle = (styleId) => {
    const style = BREWING_PROFILES.find((profile) => profile.id === styleId);
    if (!style) return;
    const scaled = buildScaledRecipeForProfile(style, recipe.batchSizeL, recipe.efficiencyPct);
    setRecipe(scaled);

    const vols = calculateWaterVolumes({
      totalGrainKg: scaled.malts.reduce((a, m) => a + m.weightKg, 0),
      batchSizeL: scaled.batchSizeL,
      waterToGrainRatio: scaled.waterToGrainRatio,
      boilTimeMin: scaled.boilTimeMin,
      boilOffRateLPerHr: scaled.boilOffRateLPerHr,
      grainAbsorptionLPerKg: scaled.grainAbsorptionLPerKg,
      trubLossL: scaled.trubLossL,
      mashTempC: scaled.mashTempC,
    });
    const salts = computeRecommendedSalts(
      baseWater,
      style.waterTarget,
      vols.mashWaterL,
      vols.spargeWaterL,
      scaled.malts
    );
    setMashSalts(salts.mashSalts);
    setSpargeSalts(salts.spargeSalts);
  };

  const resetToStyleDefaults = () => {
    selectStyle(recipe.styleId);
  };

  const updateBatchSize = (newBatchL) => {
    const safeNew = Math.max(1, Math.min(500, Number(newBatchL) || 1));
    setRecipe((prev) => {
      if (!autoScaleOnBatchChange) {
        return { ...prev, batchSizeL: safeNew };
      }
      const ratio = safeNew / Math.max(1, prev.batchSizeL);
      return {
        ...prev,
        batchSizeL: safeNew,
        malts: prev.malts.map((m) => ({
          ...m,
          weightKg: Number((m.weightKg * ratio).toFixed(2)),
        })),
        hops: prev.hops.map((h) => ({
          ...h,
          weightG: Math.max(1, Math.round(h.weightG * ratio)),
        })),
      };
    });
  };

  const updateEfficiency = (newEff) => {
    const safeNew = Math.max(30, Math.min(95, Number(newEff) || 75));
    setRecipe((prev) => {
      if (!autoScaleOnBatchChange) {
        return { ...prev, efficiencyPct: safeNew };
      }
      const effRatio = prev.efficiencyPct / safeNew;
      return {
        ...prev,
        efficiencyPct: safeNew,
        malts: prev.malts.map((m) => ({
          ...m,
          weightKg:
            m.category === 'sugar'
              ? m.weightKg
              : Number((m.weightKg * effRatio).toFixed(2)),
        })),
      };
    });
  };

  const applyBaseWaterPreset = (presetId) => {
    const preset = BASE_WATER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setBaseWaterPresetId(presetId);
    setBaseWater({ ...preset.profile });
  };

  const autoBalanceWater = () => {
    const salts = computeRecommendedSalts(
      baseWater,
      activeStyle.waterTarget,
      waterVolumes.mashWaterL,
      waterVolumes.spargeWaterL,
      recipe.malts
    );
    setMashSalts(salts.mashSalts);
    setSpargeSalts(salts.spargeSalts);
  };

  const resetSalts = () => {
    const zero = { gypsumG: 0, cacl2G: 0, epsomG: 0, bakingSodaG: 0, lacticAcidMl: 0 };
    setMashSalts(zero);
    setSpargeSalts(zero);
  };

  const saveCurrentRecipe = (customTitle) => {
    const entry = {
      savedId: `rec-${Date.now()}`,
      savedAt: new Date().toISOString(),
      title: customTitle?.trim() || recipe.recipeName,
      recipe,
      baseWaterPresetId,
      baseWater,
      mashSalts,
      spargeSalts,
      snapshot: {
        og: gristMetrics.og,
        fg: gristMetrics.fg,
        abv: gristMetrics.abv,
        ibu: hopsMetrics.totalIBU,
        srm: gristMetrics.srm,
      },
    };
    setSavedRecipes((prev) => [entry, ...prev]);
    return entry;
  };

  const loadSavedRecipe = (entry) => {
    if (!entry?.recipe) return;
    setRecipe(entry.recipe);
    if (entry.baseWater) setBaseWater(entry.baseWater);
    if (entry.baseWaterPresetId) setBaseWaterPresetId(entry.baseWaterPresetId);
    if (entry.mashSalts) setMashSalts(entry.mashSalts);
    if (entry.spargeSalts) setSpargeSalts(entry.spargeSalts);
    setActiveTab('master');
  };

  const deleteSavedRecipe = (savedId) => {
    setSavedRecipes((prev) => prev.filter((r) => r.savedId !== savedId));
  };

  const importRecipeJson = (jsonObj) => {
    const importedEntry = createImportedRecipeEntry(jsonObj);
    const importedRecipe = importedEntry.recipe;

    setRecipe(importedRecipe);
    if (importedEntry.baseWater) setBaseWater(importedEntry.baseWater);
    if (importedEntry.baseWaterPresetId) setBaseWaterPresetId(importedEntry.baseWaterPresetId);
    if (importedEntry.mashSalts) setMashSalts(importedEntry.mashSalts);
    if (importedEntry.spargeSalts) setSpargeSalts(importedEntry.spargeSalts);
    setSavedRecipes((prev) => [importedEntry, ...prev]);
  };

  const value = {
    activeTab,
    setActiveTab,
    recipe,
    setRecipe,
    activeStyle,
    autoScaleOnBatchChange,
    setAutoScaleOnBatchChange,
    selectStyle,
    resetToStyleDefaults,
    updateBatchSize,
    updateEfficiency,
    gristMetrics,
    hopsMetrics,
    waterVolumes,
    waterChemistry,
    yeastAndCarb,
    baseWaterPresetId,
    setBaseWaterPresetId,
    baseWater,
    setBaseWater,
    applyBaseWaterPreset,
    mashSalts,
    setMashSalts,
    spargeSalts,
    setSpargeSalts,
    autoBalanceWater,
    resetSalts,
    savedRecipes,
    saveCurrentRecipe,
    loadSavedRecipe,
    deleteSavedRecipe,
    importRecipeJson,
  };

  return <BrewContext.Provider value={value}>{children}</BrewContext.Provider>;
}

export function useBrew() {
  const ctx = useContext(BrewContext);
  if (!ctx) throw new Error('useBrew debe usarse dentro de BrewProvider');
  return ctx;
}
