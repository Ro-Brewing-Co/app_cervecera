import React, { useState } from 'react';
import { Thermometer, Flame, FlaskConical, CheckSquare, Square, Gauge } from 'lucide-react';
import { useBrew } from '../context/BrewContext.jsx';
import { FermentationCurveChart } from './FermentationCurveChart.jsx';

export function ProcessGuideView() {
  const { recipe, setRecipe, activeStyle, gristMetrics, waterVolumes, yeastAndCarb } = useBrew();
  const [checkedSteps, setCheckedSteps] = useState({});

  const toggleStep = (key) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const brewDayChecklist = [
    {
      id: 'strike',
      title: `Calentar ${waterVolumes.mashWaterL.toFixed(1)} L de agua de maceración a ${waterVolumes.strikeTempC.toFixed(1)}°C`,
      detail: `Relación ${recipe.waterToGrainRatio} L/kg para ${gristMetrics.totalKg.toFixed(2)} kg de grano (añadir sales de Mash).`,
    },
    {
      id: 'mash',
      title: `Macerar a ${recipe.mashTempC}°C durante ${activeStyle.process.mashTimeMin} minutos`,
      detail: `Al finalizar, subir a ${activeStyle.process.mashOutTempC}°C por ${activeStyle.process.mashOutMin} min (Mash-Out).`,
    },
    {
      id: 'sparge',
      title: `Lavar (Sparge) con ${waterVolumes.spargeWaterL.toFixed(1)} L a 76°C`,
      detail: `Objetivo en olla: ${waterVolumes.preBoilVolumeL.toFixed(1)} L a densidad ${gristMetrics.preBoilSg.toFixed(3)}.`,
    },
    {
      id: 'boil',
      title: `Hervor vigoroso de ${recipe.boilTimeMin} minutos`,
      detail: `${activeStyle.process.finingNote} Evaporación esperada: ${waterVolumes.boilOffL.toFixed(1)} L.`,
    },
    {
      id: 'chill',
      title: `Enfriar a ${activeStyle.yeast.optimalTempC}°C, oxigenar e inocular ${yeastAndCarb.billionsNeeded.toFixed(0)}B células`,
      detail: `${activeStyle.yeast.dry} (${yeastAndCarb.dryPacketsNeeded.toFixed(1)} sobres) o ${activeStyle.yeast.liquid}.`,
    },
    {
      id: 'package',
      title: `Carbonatar a ${recipe.co2Volumes} volúmenes de CO₂`,
      detail: `En botella: ${yeastAndCarb.dextroseG.toFixed(0)} g dextrosa (${yeastAndCarb.sucroseG.toFixed(0)} g azúcar). En barril a 3°C: ${yeastAndCarb.kegPsi.toFixed(1)} PSI.`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-400">
          <Thermometer className="w-4 h-4" />
          Parámetros de Equipo, Brew Day y Fermentación
        </div>
        <h2 className="text-xl font-extrabold text-slate-50 mt-0.5">
          Control de Volúmenes, Tasa de Inoculación y Carbonatación
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Cada cambio aquí actualiza instantáneamente los cálculos de agua de lavado, gravedad pre-hervor, levadura y priming.
        </p>
      </div>

      {/* Equipment & Process Tuners */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
            <Flame className="w-4 h-4" />
            Calibración del Equipo (Maceración y Olla)
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <label className="block text-slate-400 mb-1">Relación Agua/Grano (L/kg)</label>
              <input
                type="number"
                min="2.0"
                max="5.0"
                step="0.1"
                value={recipe.waterToGrainRatio}
                onChange={(e) =>
                  setRecipe((p) => ({ ...p, waterToGrainRatio: Number(e.target.value) || 3.0 }))
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-amber-300"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <label className="block text-slate-400 mb-1">Absorción Grano (L/kg)</label>
              <input
                type="number"
                min="0.6"
                max="1.5"
                step="0.05"
                value={recipe.grainAbsorptionLPerKg}
                onChange={(e) =>
                  setRecipe((p) => ({ ...p, grainAbsorptionLPerKg: Number(e.target.value) || 1.0 }))
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-100"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <label className="block text-slate-400 mb-1">Tiempo de Hervor (min)</label>
              <input
                type="number"
                min="30"
                max="120"
                step="5"
                value={recipe.boilTimeMin}
                onChange={(e) =>
                  setRecipe((p) => ({ ...p, boilTimeMin: Number(e.target.value) || 60 }))
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-100"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <label className="block text-slate-400 mb-1">Evaporación Hervor (L/h)</label>
              <input
                type="number"
                min="1.0"
                max="10.0"
                step="0.2"
                value={recipe.boilOffRateLPerHr}
                onChange={(e) =>
                  setRecipe((p) => ({ ...p, boilOffRateLPerHr: Number(e.target.value) || 3.5 }))
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-100"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 col-span-2">
              <label className="block text-slate-400 mb-1">Pérdida Trub / Enfriado (L)</label>
              <input
                type="number"
                min="0"
                max="10"
                step="0.2"
                value={recipe.trubLossL}
                onChange={(e) =>
                  setRecipe((p) => ({ ...p, trubLossL: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-100"
              />
            </div>
          </div>
        </div>

        {/* Levadura y Carbonatación */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-purple-400 flex items-center gap-2">
            <FlaskConical className="w-4 h-4" />
            Levadura (Pitch Rate) y Carbonatación
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <label className="block text-slate-400 mb-1">Pitch Rate (M/mL/°P)</label>
              <input
                type="number"
                min="0.3"
                max="2.5"
                step="0.05"
                value={recipe.pitchRate}
                onChange={(e) =>
                  setRecipe((p) => ({ ...p, pitchRate: Number(e.target.value) || 0.75 }))
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-purple-300"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <label className="block text-slate-400 mb-1">Volúmenes CO₂</label>
              <input
                type="number"
                min="1.2"
                max="4.2"
                step="0.1"
                value={recipe.co2Volumes}
                onChange={(e) =>
                  setRecipe((p) => ({ ...p, co2Volumes: Number(e.target.value) || 2.4 }))
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-emerald-300"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <label className="block text-slate-400 mb-1">Temp. Máx Ferm (°C)</label>
              <input
                type="number"
                min="8"
                max="30"
                step="1"
                value={recipe.fermentationTempC}
                onChange={(e) =>
                  setRecipe((p) => ({ ...p, fermentationTempC: Number(e.target.value) || 19 }))
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-amber-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs pt-1">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] text-slate-400">Células Totales</div>
              <div className="text-base font-extrabold text-purple-300">
                {yeastAndCarb.billionsNeeded.toFixed(0)}B
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] text-slate-400">Sobres Secos</div>
              <div className="text-base font-extrabold text-slate-100">
                {yeastAndCarb.dryPacketsNeeded.toFixed(1)} u
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] text-slate-400">Dextrosa Priming</div>
              <div className="text-base font-extrabold text-emerald-300">
                {yeastAndCarb.dextroseG.toFixed(0)} g
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] text-slate-400">Keg @ 3°C</div>
              <div className="text-base font-extrabold text-amber-300">
                {yeastAndCarb.kegPsi.toFixed(1)} PSI
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Checklist Interactivo de Brew Day */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
          <Gauge className="w-4 h-4" />
          Checklist Interactivo de Producción ({activeStyle.code} {activeStyle.name})
        </h3>
        <div className="space-y-2">
          {brewDayChecklist.map((item) => {
            const done = !!checkedSteps[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleStep(item.id)}
                className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                  done
                    ? 'bg-emerald-500/10 border-emerald-500/40 opacity-75'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                {done ? (
                  <CheckSquare className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className={`text-sm font-bold ${done ? 'line-through text-slate-400' : 'text-slate-100'}`}>
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{item.detail}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Curva de Fermentación */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 mb-3">
          Perfil Térmico Recomendado
        </h3>
        <FermentationCurveChart curve={activeStyle.process.fermentationCurve} />
      </div>
    </div>
  );
}
