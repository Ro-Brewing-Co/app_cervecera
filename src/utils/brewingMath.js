/**
 * BrewLab — Motor de cálculos cerveceros
 * Fórmulas estándar de elaboración artesanal:
 * - Gravedad específica (PPG -> SG) con eficiencia del equipo
 * - Fórmula de Morey para color (SRM y EBC)
 * - Fórmula de Tinseth para IBU (con factor de whirlpool)
 * - Relación BU:GU y relación Sulfato/Cloruro
 * - Química del agua (ppm por sal añadida en mash/sparge y estimación de pH de maceración)
 * - Volúmenes de agua de maceración, absorción, lavado y evaporación
 * - Tasa de inoculación de levadura (M células / mL / °Plato) y carbonatación (volúmenes CO2)
 */

// Constantes de conversión métricas/imperiales
export const LITERS_PER_GALLON = 3.785411784;
export const KG_PER_LB = 0.45359237;
export const GRAMS_PER_OZ = 28.349523125;

// Conversión SG <-> °Plato (polinomio estándar ASBC/Brix)
export function sgToPlato(sg) {
  if (!sg || sg <= 1) return 0;
  return -616.868 + 1111.14 * sg - 630.272 * sg * sg + 135.997 * sg * sg * sg;
}

export function platoToSg(plato) {
  if (!plato || plato <= 0) return 1.0;
  return 1 + plato / (258.6 - (plato / 258.2) * 227.1);
}

// Conversión SRM <-> EBC
export function srmToEbc(srm) {
  return srm * 1.97;
}

export function ebcToSrm(ebc) {
  return ebc / 1.97;
}

/**
 * Mapa aproximado SRM -> color Hex realista para previsualización en vaso
 */
const SRM_COLOR_TABLE = [
  [1, '#FFE699'],
  [2, '#FFD878'],
  [3, '#FFCA5A'],
  [4, '#FFBF42'],
  [5, '#FBB123'],
  [6, '#F8A600'],
  [7, '#F39C00'],
  [8, '#EA8F00'],
  [9, '#E58500'],
  [10, '#DE7C00'],
  [11, '#D77200'],
  [12, '#CF6900'],
  [13, '#CB6200'],
  [14, '#C35900'],
  [15, '#BB5100'],
  [16, '#B54C00'],
  [17, '#B04500'],
  [18, '#A63E00'],
  [19, '#A13700'],
  [20, '#9B3200'],
  [22, '#8D2600'],
  [24, '#7E1E00'],
  [26, '#701800'],
  [28, '#621300'],
  [30, '#550F00'],
  [35, '#3B0900'],
  [40, '#240500'],
  [50, '#120302'],
];

export function srmToHex(srm) {
  if (srm <= 1) return SRM_COLOR_TABLE[0][1];
  for (let i = 0; i < SRM_COLOR_TABLE.length; i++) {
    if (srm <= SRM_COLOR_TABLE[i][0]) {
      return SRM_COLOR_TABLE[i][1];
    }
  }
  return '#090202';
}

/**
 * Calcula Gravedad Inicial (OG), Gravedad Pre-Hervor, Color SRM (Morey), % del grist
 */
export function calculateGristMetrics({
  malts = [],
  batchSizeL = 20,
  efficiencyPct = 75,
  boilTimeMin = 60,
  boilOffRateLPerHr = 3.5,
  mashTempC = 66,
  yeastAttenuationPct = 76,
}) {
  const safeBatchL = Math.max(1, Number(batchSizeL) || 20);
  const safeEff = Math.min(100, Math.max(20, Number(efficiencyPct) || 75)) / 100;
  const batchGal = safeBatchL / LITERS_PER_GALLON;

  let totalKg = 0;
  let totalGravityPoints = 0;
  let totalMCU = 0;

  const enrichedMalts = malts.map((malt) => {
    const kg = Math.max(0, Number(malt.weightKg) || 0);
    const lb = kg / KG_PER_LB;
    const ppg = Number(malt.ppg) || 36;
    const lovibond = Math.max(1, Number(malt.lovibond) || 2);

    // En maltas añadidas como azúcar simple o extracto en hervor se podría usar 100%,
    // aquí usamos la eficiencia del equipo para granos macerables y 100% si es azúcar/extracto
    const effectiveEff = malt.category === 'sugar' ? 1.0 : safeEff;
    const points = (lb * ppg * effectiveEff) / batchGal;
    const mcu = (lb * lovibond) / batchGal;

    totalKg += kg;
    totalGravityPoints += points;
    totalMCU += mcu;

    return {
      ...malt,
      weightKg: kg,
      points,
      mcu,
    };
  });

  const maltsWithShare = enrichedMalts.map((m) => ({
    ...m,
    percent: totalKg > 0 ? (m.weightKg / totalKg) * 100 : 0,
  }));

  const og = 1 + totalGravityPoints / 1000;

  // Gravedad pre-hervor estimada considerando volumen evaporado
  const boilHours = Math.max(0, Number(boilTimeMin) || 60) / 60;
  const boilOffL = boilHours * (Number(boilOffRateLPerHr) || 3.5);
  const preBoilVolL = safeBatchL + boilOffL;
  const preBoilPoints = totalGravityPoints * (safeBatchL / preBoilVolL);
  const preBoilSg = 1 + preBoilPoints / 1000;

  // Ecuación de Morey: SRM = 1.4922 * (MCU ^ 0.6859)
  const srm = totalMCU > 0 ? 1.4922 * Math.pow(totalMCU, 0.6859) : 0;
  const ebc = srmToEbc(srm);

  // Ajuste de atenuación aparente por temperatura de macerado (+/- 1.5% por °C desde 66°C)
  const mashDelta = 66 - (Number(mashTempC) || 66);
  const adjustedAttenuation = Math.min(
    90,
    Math.max(58, (Number(yeastAttenuationPct) || 76) + mashDelta * 1.4)
  );

  const fgPoints = totalGravityPoints * (1 - adjustedAttenuation / 100);
  const fg = 1 + fgPoints / 1000;

  // Fórmula estándar ABV = (OG - FG) * 131.25 (o fórmula extendida)
  const abv = Math.max(0, (og - fg) * 131.25);

  return {
    malts: maltsWithShare,
    totalKg,
    og,
    fg,
    preBoilSg,
    preBoilVolL,
    boilOffL,
    abv,
    srm,
    ebc,
    srmHex: srmToHex(srm),
    adjustedAttenuation,
    gravityUnits: (og - 1) * 1000,
    platoOG: sgToPlato(og),
    platoFG: sgToPlato(fg),
  };
}

/**
 * Fórmula de Tinseth para IBUs:
 * Bigness factor = 1.65 * 0.000125^(wort_gravity - 1)
 * Boil Time factor = (1 - e^(-0.04 * time)) / 4.15
 * Utilization = Bigness * BoilTimeFactor
 * IBU = (Utilization * mg/L of added alpha acids)
 *
 * Ajustes estándar para tipos de adición:
 * - first_wort: +10% sobre tiempo total de hervor (ej. 60 min * 1.1)
 * - boil: fórmula clásica Tinseth por minutos de hervor
 * - whirlpool: utiliza temperatura de hopstand (80°C -> ~35% factor relativo de 20 min, 90°C -> ~55%, 75°C -> ~20%)
 * - dry_hop: 0 IBU isomerizados
 */
export function calculateHopIBU(hop, { batchSizeL = 20, boilGravity = 1.05, boilTimeMin = 60 }) {
  const weightG = Math.max(0, Number(hop.weightG) || 0);
  const alphaAcid = Math.max(0, Number(hop.alphaAcid) || 0) / 100;
  const safeBatchL = Math.max(1, Number(batchSizeL) || 20);
  const use = hop.use || 'boil';
  const timeMin = Math.max(0, Number(hop.timeMin) || 0);

  if (weightG === 0 || alphaAcid === 0 || use === 'dry_hop') {
    return { ibu: 0, utilization: 0 };
  }

  const bignessFactor = 1.65 * Math.pow(0.000125, Math.max(0, boilGravity - 1));
  let utilization = 0;

  if (use === 'boil') {
    const boilTimeFactor = (1 - Math.exp(-0.04 * timeMin)) / 4.15;
    utilization = bignessFactor * boilTimeFactor;
  } else if (use === 'first_wort') {
    const effectiveTime = Math.max(timeMin, boilTimeMin);
    const boilTimeFactor = (1 - Math.exp(-0.04 * effectiveTime)) / 4.15;
    utilization = bignessFactor * boilTimeFactor * 1.1;
  } else if (use === 'whirlpool') {
    // Factor de isomerización térmica según temperatura de Whirlpool (°C)
    const wpTemp = Number(hop.whirlpoolTempC) || 82;
    const tempScale =
      wpTemp >= 95 ? 0.65 : wpTemp >= 85 ? 0.45 : wpTemp >= 78 ? 0.28 : 0.12;
    const boilTimeFactor = (1 - Math.exp(-0.04 * timeMin)) / 4.15;
    utilization = bignessFactor * boilTimeFactor * tempScale;
  }

  // mg/L de alfa ácidos = (weightG * 1000 * alphaAcid) / batchSizeL
  const mgPerL = (weightG * 1000 * alphaAcid) / safeBatchL;
  const ibu = utilization * mgPerL;

  return {
    ibu,
    utilization: utilization * 100,
  };
}

export function calculateHopsMetrics({ hops = [], batchSizeL = 20, og = 1.05, preBoilSg = 1.044, boilTimeMin = 60 }) {
  const safeBatchL = Math.max(1, Number(batchSizeL) || 20);
  // Gravedad promedio del hervor entre pre-hervor y OG
  const avgBoilGravity = (preBoilSg + og) / 2;

  let totalIBU = 0;
  let totalGrams = 0;
  let dryHopGrams = 0;

  const enrichedHops = hops.map((hop) => {
    const { ibu, utilization } = calculateHopIBU(hop, {
      batchSizeL: safeBatchL,
      boilGravity: avgBoilGravity,
      boilTimeMin,
    });
    const weightG = Math.max(0, Number(hop.weightG) || 0);
    totalIBU += ibu;
    totalGrams += weightG;
    if (hop.use === 'dry_hop') {
      dryHopGrams += weightG;
    }

    return {
      ...hop,
      weightG,
      ibu,
      utilization,
    };
  });

  const gu = Math.max(1, (og - 1) * 1000);
  const buGuRatio = totalIBU / gu;
  const hopRateGPerL = totalGrams / safeBatchL;
  const dryHopRateGPerL = dryHopGrams / safeBatchL;

  let balanceLabel = 'Equilibrada';
  let balanceColor = 'text-emerald-400';
  if (buGuRatio < 0.35) {
    balanceLabel = 'Muy Maltosa / Dulce';
    balanceColor = 'text-amber-300';
  } else if (buGuRatio < 0.5) {
    balanceLabel = 'Inclinada a Malta';
    balanceColor = 'text-amber-400';
  } else if (buGuRatio <= 0.72) {
    balanceLabel = 'Equilibrada';
    balanceColor = 'text-emerald-400';
  } else if (buGuRatio <= 1.0) {
    balanceLabel = 'Lupulada / Amargor Definido';
    balanceColor = 'text-orange-400';
  } else {
    balanceLabel = 'Amargor Intenso (IPA / Imperial)';
    balanceColor = 'text-rose-400';
  }

  return {
    hops: enrichedHops,
    totalIBU,
    totalGrams,
    dryHopGrams,
    buGuRatio,
    hopRateGPerL,
    dryHopRateGPerL,
    balanceLabel,
    balanceColor,
  };
}

/**
 * Volúmenes de agua para Brew Day (Maceración, Absorción, Lavado, Hervor)
 */
export function calculateWaterVolumes({
  totalGrainKg = 5,
  batchSizeL = 20,
  waterToGrainRatio = 3.0,
  boilTimeMin = 60,
  boilOffRateLPerHr = 3.5,
  grainAbsorptionLPerKg = 1.0,
  trubLossL = 1.5,
  mashTempC = 66,
  grainTempC = 20,
}) {
  const safeGrain = Math.max(0.5, Number(totalGrainKg) || 4);
  const safeBatch = Math.max(1, Number(batchSizeL) || 20);
  const ratio = Math.max(2.0, Number(waterToGrainRatio) || 3.0);
  const boilHours = Math.max(0, Number(boilTimeMin) || 60) / 60;

  const mashWaterL = safeGrain * ratio;
  const grainAbsorptionL = safeGrain * grainAbsorptionLPerKg;
  const boilOffL = boilHours * boilOffRateLPerHr;

  // Volumen requerido pre-hervor = Batch final en fermentador + pérdida trub/enfriado + evaporación
  const preBoilVolumeL = safeBatch + trubLossL + boilOffL;
  // Agua recuperada del macerado = agua de empaste - absorción del grano
  const firstRunningsL = Math.max(0, mashWaterL - grainAbsorptionL);
  const spargeWaterL = Math.max(0, preBoilVolumeL - firstRunningsL);
  const totalWaterL = mashWaterL + spargeWaterL;

  // Temperatura de agua de empaste (Strike Water Temp - fórmula de Palmer)
  // Tw = (0.41 / R) * (T2 - T1) + T2
  const strikeTempC = (0.41 / ratio) * (mashTempC - grainTempC) + mashTempC;

  return {
    mashWaterL,
    spargeWaterL,
    totalWaterL,
    grainAbsorptionL,
    firstRunningsL,
    preBoilVolumeL,
    boilOffL,
    trubLossL,
    strikeTempC,
  };
}

/**
 * Química del Agua y Sales Cerveceras
 * Aportes en ppm por 1 gramo de sal disuelto en 1 Litro de agua:
 * - Gypsum (CaSO4·2H2O): Ca +232.8 ppm, SO4 +557.7 ppm
 * - Cloruro de Calcio (CaCl2·2H2O): Ca +272.6 ppm, Cl +482.3 ppm
 * - Epsom (MgSO4·7H2O): Mg +98.6 ppm, SO4 +389.7 ppm
 * - Bicarbonato de Sodio (NaHCO3): Na +273.6 ppm, HCO3 +726.0 ppm
 * - Ácido Láctico 88% (1 mL/L): reduce alcalinidad ~ -425 ppm como CaCO3 (equiv -518 ppm HCO3)
 */
export const SALT_ION_FACTORS_PER_G_IN_1L = {
  gypsum: { ca: 232.8, so4: 557.7, cl: 0, mg: 0, na: 0, hco3: 0 },
  cacl2: { ca: 272.6, cl: 482.3, so4: 0, mg: 0, na: 0, hco3: 0 },
  epsom: { mg: 98.6, so4: 389.7, ca: 0, cl: 0, na: 0, hco3: 0 },
  bakingSoda: { na: 273.6, hco3: 726.0, ca: 0, mg: 0, cl: 0, so4: 0 },
};

export function calculateWaterChemistry({
  baseWater,
  mashSalts,
  spargeSalts,
  mashWaterL = 15,
  spargeWaterL = 14,
  malts = [],
}) {
  const safeMashL = Math.max(1, Number(mashWaterL) || 15);
  const safeSpargeL = Math.max(0.5, Number(spargeWaterL) || 14);
  const totalL = safeMashL + safeSpargeL;

  const sumIons = (salts, volumeL) => {
    const g = Number(salts.gypsumG) || 0;
    const c = Number(salts.cacl2G) || 0;
    const e = Number(salts.epsomG) || 0;
    const b = Number(salts.bakingSodaG) || 0;
    const acidMl = Number(salts.lacticAcidMl) || 0;

    return {
      ca: (g * 232.8 + c * 272.6) / volumeL,
      mg: (e * 98.6) / volumeL,
      na: (b * 273.6) / volumeL,
      cl: (c * 482.3) / volumeL,
      so4: (g * 557.7 + e * 389.7) / volumeL,
      hco3: (b * 726.0 - acidMl * 518.0) / volumeL,
    };
  };

  const mashAdded = sumIons(mashSalts, safeMashL);
  const spargeAdded = sumIons(spargeSalts, safeSpargeL);

  // Perfil combinado en el mosto final (ponderado por volumen mash + sparge)
  const combinedAdded = {
    ca: (mashAdded.ca * safeMashL + spargeAdded.ca * safeSpargeL) / totalL,
    mg: (mashAdded.mg * safeMashL + spargeAdded.mg * safeSpargeL) / totalL,
    na: (mashAdded.na * safeMashL + spargeAdded.na * safeSpargeL) / totalL,
    cl: (mashAdded.cl * safeMashL + spargeAdded.cl * safeSpargeL) / totalL,
    so4: (mashAdded.so4 * safeMashL + spargeAdded.so4 * safeSpargeL) / totalL,
    hco3: (mashAdded.hco3 * safeMashL + spargeAdded.hco3 * safeSpargeL) / totalL,
  };

  const mashResult = {
    ca: Math.max(0, (Number(baseWater.ca) || 0) + mashAdded.ca),
    mg: Math.max(0, (Number(baseWater.mg) || 0) + mashAdded.mg),
    na: Math.max(0, (Number(baseWater.na) || 0) + mashAdded.na),
    cl: Math.max(0, (Number(baseWater.cl) || 0) + mashAdded.cl),
    so4: Math.max(0, (Number(baseWater.so4) || 0) + mashAdded.so4),
    hco3: (Number(baseWater.hco3) || 0) + mashAdded.hco3,
  };

  const finalWater = {
    ca: Math.max(0, (Number(baseWater.ca) || 0) + combinedAdded.ca),
    mg: Math.max(0, (Number(baseWater.mg) || 0) + combinedAdded.mg),
    na: Math.max(0, (Number(baseWater.na) || 0) + combinedAdded.na),
    cl: Math.max(0, (Number(baseWater.cl) || 0) + combinedAdded.cl),
    so4: Math.max(0, (Number(baseWater.so4) || 0) + combinedAdded.so4),
    hco3: (Number(baseWater.hco3) || 0) + combinedAdded.hco3,
  };

  // Relación SO4 : Cl
  const clSafe = Math.max(1, finalWater.cl);
  const so4ClRatio = finalWater.so4 / clSafe;

  let ratioSensory = 'Equilibrado (Malta y Lúpulo en armonía)';
  let ratioTone = 'emerald';
  if (so4ClRatio >= 3.0) {
    ratioSensory = 'Muy Seco y Crujiente — Realza fuertemente el amargor del lúpulo';
    ratioTone = 'amber';
  } else if (so4ClRatio >= 1.6) {
    ratioSensory = 'Lupulado — Realza el amargor y perfil seco del lúpulo';
    ratioTone = 'amber';
  } else if (so4ClRatio <= 0.55) {
    ratioSensory = 'Muy Maltoso y Sedoso — Realza cuerpo, dulzor y suavidad';
    ratioTone = 'sky';
  } else if (so4ClRatio < 0.85) {
    ratioSensory = 'Inclinado a Malta — Realza la maltosidad y redondez';
    ratioTone = 'sky';
  }

  // Estimación del pH de maceración (modelo de Alcalinidad Residual de Kolbach + acidez de maltas)
  // Alcalinidad Total (como CaCO3) = HCO3 * (50 / 61)
  const mashAlkalinityCaCO3 = mashResult.hco3 * 0.8197;
  // Alcalinidad Residual (RA) = Alk - (Ca / 3.5 + Mg / 7) * 2.5 (ppm CaCO3) -> fórmula estándar Kolbach (mEq/L * 50)
  const caMeq = mashResult.ca / 20.04;
  const mgMeq = mashResult.mg / 12.15;
  const raCaCO3 = mashAlkalinityCaCO3 - (caMeq / 3.5 + mgMeq / 7.0) * 50;

  // pH destilado ponderado del grist (base ~5.72, crystal/caramelo baja según Lovibond, tostadas bajan más)
  let totalKg = 0;
  let weightedDistilledPh = 0;
  malts.forEach((m) => {
    const kg = Math.max(0, Number(m.weightKg) || 0);
    const lov = Number(m.lovibond) || 2;
    let grainPh = 5.74;
    if (m.category === 'roasted' || lov >= 150) {
      grainPh = 4.65;
    } else if (m.category === 'crystal' || lov >= 15) {
      grainPh = Math.max(4.85, 5.65 - lov * 0.008);
    } else if (m.category === 'acidulated') {
      grainPh = 3.55;
    } else if (lov > 4) {
      grainPh = 5.62 - (lov - 4) * 0.015;
    }
    totalKg += kg;
    weightedDistilledPh += kg * grainPh;
  });

  const baseGristPh = totalKg > 0 ? weightedDistilledPh / totalKg : 5.72;
  // Cada +50 ppm de RA sube el pH de maceración ~0.08 - 0.10 unidades (ajustado por relación agua/grano)
  const waterToGrain = totalKg > 0 ? safeMashL / totalKg : 3.0;
  const raShift = (raCaCO3 / 50) * (0.065 + waterToGrain * 0.009);
  const estimatedMashPh = Math.min(6.4, Math.max(4.3, baseGristPh + raShift));

  return {
    mashAdded,
    spargeAdded,
    combinedAdded,
    mashResult,
    finalWater,
    so4ClRatio,
    ratioSensory,
    ratioTone,
    raCaCO3,
    estimatedMashPh,
  };
}

/**
 * Cálculo de Tasa de Inoculación (Pitch Rate) y Carbonatación
 */
export function calculateYeastAndCarb({
  batchSizeL = 20,
  og = 1.05,
  pitchRateMillionPerMlPlato = 0.75,
  targetCo2Volumes = 2.4,
  fermentationTempC = 19,
}) {
  const plato = sgToPlato(og);
  const ml = Math.max(1, batchSizeL) * 1000;
  // Células requeridas en billones (10^9) = (pitchRate * 10^6 * ml * plato) / 10^9
  const billionsNeeded = (pitchRateMillionPerMlPlato * ml * plato) / 1000;
  // Un sobre estándar de levadura seca de 11.5g aporta ~200B células viables (conservador ~120B-200B, usamos 150B realista)
  const dryPacketsNeeded = billionsNeeded / 150;
  // Un paquete líquido fresco aporta ~100B células
  const liquidPacksNeeded = billionsNeeded / 100;

  // Carbonatación: CO2 residual disuelto según temperatura máxima post-fermentación (fórmula estándar)
  const tempF = (fermentationTempC * 9) / 5 + 32;
  const residualCo2 = 3.0378 - 0.050062 * tempF + 0.00026555 * tempF * tempF;
  const neededCo2FromSugar = Math.max(0, targetCo2Volumes - residualCo2);
  // 1 g/L de dextrosa (corn sugar) produce ~0.262 volúmenes de CO2; sacarosa (azúcar de mesa) ~0.289 volúmenes
  const dextroseG = neededCo2FromSugar * (batchSizeL / 0.262);
  const sucroseG = neededCo2FromSugar * (batchSizeL / 0.289);

  // Presión recomendada de carbonatación forzada en barril a 3°C (37.4°F)
  const kegTempF = 37.4;
  const kegPsi =
    -16.6999 -
    0.0101059 * kegTempF +
    0.00116512 * kegTempF * kegTempF +
    0.173354 * kegTempF * targetCo2Volumes +
    4.24267 * targetCo2Volumes -
    0.0684226 * targetCo2Volumes * targetCo2Volumes;

  return {
    plato,
    billionsNeeded,
    dryPacketsNeeded,
    liquidPacksNeeded,
    residualCo2,
    dextroseG,
    sucroseG,
    kegPsi: Math.max(2, kegPsi),
  };
}
