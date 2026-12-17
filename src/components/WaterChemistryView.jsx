import React from 'react';
import { Droplets, Wand2, RotateCcw, CheckCircle2, AlertTriangle, FlaskConical } from 'lucide-react';
import { useBrew } from '../context/BrewContext.jsx';
import { BASE_WATER_PRESETS } from '../data/brewingCatalog.js';

const IONS = [
  { key: 'ca', label: 'Calcio (Ca²⁺)', unit: 'ppm', minIdeal: 50, maxIdeal: 150 },
  { key: 'mg', label: 'Magnesio (Mg²⁺)', unit: 'ppm', minIdeal: 0, maxIdeal: 30 },
  { key: 'na', label: 'Sodio (Na⁺)', unit: 'ppm', minIdeal: 0, maxIdeal: 50 },
  { key: 'cl', label: 'Cloruro (Cl⁻)', unit: 'ppm', minIdeal: 0, maxIdeal: 200 },
  { key: 'so4', label: 'Sulfato (SO₄²⁻)', unit: 'ppm', minIdeal: 0, maxIdeal: 300 },
  { key: 'hco3', label: 'Bicarbonato (HCO₃⁻)', unit: 'ppm', minIdeal: 0, maxIdeal: 250 },
];

const SALTS = [
  { key: 'gypsumG', label: 'Sulfato de Calcio (Gypsum)', unit: 'g', max: 25, step: 0.1, hint: '+Ca²⁺, +SO₄²⁻' },
  { key: 'cacl2G', label: 'Cloruro de Calcio (CaCl₂)', unit: 'g', max: 25, step: 0.1, hint: '+Ca²⁺, +Cl⁻' },
  { key: 'epsomG', label: 'Sulfato de Magnesio (Epsom)', unit: 'g', max: 15, step: 0.1, hint: '+Mg²⁺, +SO₄²⁻' },
  { key: 'bakingSodaG', label: 'Bicarbonato de Sodio (NaHCO₃)', unit: 'g', max: 15, step: 0.1, hint: '+Na⁺, +HCO₃⁻ (sube pH)' },
  { key: 'lacticAcidMl', label: 'Ácido Láctico (88%)', unit: 'mL', max: 15, step: 0.2, hint: 'Reduce alcalinidad y pH' },
];

function SaltControlCard({ title, volumeL, salts, onChange, accentClass }) {
  return (
    <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 className={`text-sm font-bold uppercase tracking-wider ${accentClass}`}>{title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Volumen asignado: <span className="font-mono text-slate-200 font-bold">{volumeL.toFixed(1)} L</span>
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        {SALTS.map((salt) => {
          const val = Number(salts[salt.key]) || 0;
          return (
            <div key={salt.key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-200">{salt.label}</span>
                  <span className="ml-2 text-[11px] text-slate-500">{salt.hint}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <input
                    type="number"
                    min="0"
                    max={salt.max * 3}
                    step={salt.step}
                    value={val}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        [salt.key]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-right font-mono text-xs font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-slate-400 font-mono w-5">{salt.unit}</span>
                </div>
              </div>
              <input
                type="range"
                min="0"
                max={salt.max}
                step={salt.step}
                value={Math.min(salt.max, val)}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    [salt.key]: Number(e.target.value),
                  }))
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function WaterChemistryView() {
  const {
    activeStyle,
    waterVolumes,
    waterChemistry,
    baseWaterPresetId,
    baseWater,
    setBaseWater,
    setBaseWaterPresetId,
    applyBaseWaterPreset,
    mashSalts,
    setMashSalts,
    spargeSalts,
    setSpargeSalts,
    autoBalanceWater,
    resetSalts,
  } = useBrew();

  const target = activeStyle.waterTarget;
  const ph = waterChemistry.estimatedMashPh;
  const phOptimal = ph >= 5.2 && ph <= 5.5;
  const phPct = Math.max(2, Math.min(98, ((ph - 4.6) / (6.0 - 4.6)) * 100));

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-400">
            <Droplets className="w-4 h-4" />
            Química del Agua y Sales Cerveceras
          </div>
          <h2 className="text-xl font-extrabold text-slate-50 mt-0.5">
            Perfil Objetivo: {target.profileName}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Estilo activo: <span className="text-amber-300 font-semibold">{activeStyle.code} {activeStyle.name}</span> ·{' '}
            {target.ratioNote}
          </p>
          {target.isApplicationEstimate && (
            <p className="mt-2 text-[11px] text-amber-300">
              Perfil de agua orientativo de la aplicación; ajústalo según el análisis de tu agua.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetSalts}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Limpiar Sales
          </button>
          <button
            type="button"
            onClick={autoBalanceWater}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-md shadow-amber-500/20 cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Autoajustar sales al perfil
          </button>
        </div>
      </div>

      {/* Agua Base (Perfiles Predefinidos + Inputs ppm) */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            1. Perfil Inicial del Agua Base (ppm y pH)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {BASE_WATER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyBaseWaterPreset(preset.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  baseWaterPresetId === preset.id
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
                title={preset.description}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {IONS.map((ion) => (
            <div key={ion.key} className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1" htmlFor={`base-${ion.key}`}>
                {ion.label}
              </label>
              <input
                id={`base-${ion.key}`}
                type="number"
                min="0"
                max="1000"
                value={baseWater[ion.key]}
                onChange={(e) => {
                  setBaseWaterPresetId('custom');
                  setBaseWater((prev) => ({ ...prev, [ion.key]: Math.max(0, Number(e.target.value) || 0) }));
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-sm font-bold text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>
          ))}
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
            <label className="block text-[11px] font-semibold text-slate-400 mb-1" htmlFor="base-ph">
              pH Inicial Agua
            </label>
            <input
              id="base-ph"
              type="number"
              min="4"
              max="9.5"
              step="0.1"
              value={baseWater.ph}
              onChange={(e) => {
                setBaseWaterPresetId('custom');
                setBaseWater((prev) => ({ ...prev, ph: Number(e.target.value) || 7.0 }));
              }}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-sm font-bold text-slate-100 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>
      </section>

      {/* Calculadora de Sales: Maceración vs Lavado */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SaltControlCard
          title="2A. Sales para Agua de Maceración (Mash)"
          volumeL={waterVolumes.mashWaterL}
          salts={mashSalts}
          onChange={setMashSalts}
          accentClass="text-amber-400"
        />
        <SaltControlCard
          title="2B. Sales para Agua de Lavado (Sparge)"
          volumeL={waterVolumes.spargeWaterL}
          salts={spargeSalts}
          onChange={setSpargeSalts}
          accentClass="text-sky-400"
        />
      </section>

      {/* Indicadores Sensoriales y pH de Maceración */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Relación Sulfato / Cloruro */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Relación Sulfato / Cloruro (SO₄²⁻ : Cl⁻)
            </h3>
            <span className="font-mono text-lg font-extrabold text-amber-400">
              {waterChemistry.so4ClRatio.toFixed(2)} : 1
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
            <div className="text-xs font-bold text-amber-300">{waterChemistry.ratioSensory}</div>
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>Maltoso (0.4:1)</span>
              <span>Balance (1.0:1)</span>
              <span>Amargor Seco (3.0+:1)</span>
            </div>
            <div className="relative h-2.5 rounded-full bg-gradient-to-r from-sky-500 via-emerald-500 to-amber-500 mt-1">
              <div
                className="absolute -top-1 w-3 h-4.5 rounded-sm bg-white border border-slate-900 shadow"
                style={{
                  left: `calc(${Math.min(97, Math.max(3, (waterChemistry.so4ClRatio / 4.0) * 100))}% - 6px)`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Estimación pH de Maceración */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-emerald-400" />
              Estimación de pH de Maceración
            </h3>
            <span
              className={`font-mono text-lg font-extrabold flex items-center gap-1.5 ${
                phOptimal ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {phOptimal ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              pH {ph.toFixed(2)}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Rango enzimático óptimo: <strong className="text-emerald-400 font-mono">5.20 – 5.50</strong></span>
              <span className="font-mono text-slate-400">RA: {waterChemistry.raCaCO3.toFixed(0)} ppm</span>
            </div>

            <div className="relative h-3 rounded-full bg-slate-800 overflow-visible">
              <div
                className="absolute top-0 bottom-0 bg-emerald-500/35 border border-emerald-400/50 rounded-full"
                style={{
                  left: `${((5.2 - 4.6) / 1.4) * 100}%`,
                  width: `${((5.5 - 5.2) / 1.4) * 100}%`,
                }}
              />
              <div
                className={`absolute -top-1 w-2.5 h-5 rounded-sm ${phOptimal ? 'bg-emerald-400' : 'bg-amber-400'}`}
                style={{ left: `calc(${phPct}% - 5px)` }}
              />
            </div>

            <p className="text-[11px] text-slate-400">
              {ph > 5.5
                ? 'pH algo alto: añade Ácido Láctico (88%) en el agua de maceración o más Calcio.'
                : ph < 5.2
                ? 'pH algo bajo (común en cervezas con muchas maltas tostadas): añade Bicarbonato de Sodio en maceración.'
                : 'pH óptimo para actividad enzimática alfa/beta-amilasa y extracción limpia de taninos.'}
            </p>
          </div>
        </div>
      </section>

      {/* Tabla Comparativa en Tiempo Real */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 overflow-x-auto">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200 mb-3">
          3. Tabla Comparativa de Iones (ppm totales combinados)
        </h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
              <th className="py-2.5 px-3">Ion</th>
              <th className="py-2.5 px-3 text-right">Inicial</th>
              <th className="py-2.5 px-3 text-right">Añadido (Mash+Sparge)</th>
              <th className="py-2.5 px-3 text-right">Perfil Final Resultante</th>
              <th className="py-2.5 px-3 text-right">Objetivo del perfil ({activeStyle.code})</th>
              <th className="py-2.5 px-3 text-right">Desviación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 font-mono">
            {IONS.map((ion) => {
              const initVal = Number(baseWater[ion.key]) || 0;
              const addVal = waterChemistry.combinedAdded[ion.key];
              const finalVal = waterChemistry.finalWater[ion.key];
              const targetVal = target[ion.key];
              const diff = finalVal - targetVal;
              const close = Math.abs(diff) <= Math.max(15, targetVal * 0.2);

              return (
                <tr key={ion.key} className="hover:bg-slate-800/30">
                  <td className="py-2.5 px-3 font-sans font-semibold text-slate-200">{ion.label}</td>
                  <td className="py-2.5 px-3 text-right text-slate-400">{initVal.toFixed(0)}</td>
                  <td className="py-2.5 px-3 text-right text-sky-300">
                    {addVal >= 0 ? `+${addVal.toFixed(1)}` : addVal.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-slate-100">{finalVal.toFixed(0)} ppm</td>
                  <td className="py-2.5 px-3 text-right text-amber-300">{targetVal} ppm</td>
                  <td className={`py-2.5 px-3 text-right font-semibold ${close ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {diff >= 0 ? `+${diff.toFixed(0)}` : diff.toFixed(0)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
