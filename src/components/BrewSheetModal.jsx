import React from 'react';
import { Printer, X, FileText } from 'lucide-react';
import { useBrew } from '../context/BrewContext.jsx';

export function BrewSheetModal({ open, onClose }) {
  const {
    recipe,
    activeStyle,
    gristMetrics,
    hopsMetrics,
    waterVolumes,
    waterChemistry,
    yeastAndCarb,
    mashSalts,
    spargeSalts,
  } = useBrew();

  if (!open) return null;

  const todayStr = new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-6 print:static print:p-0 print:bg-white print:overflow-visible">
      {/* Toolbar (oculta al imprimir) */}
      <div className="no-print max-w-4xl mx-auto mb-3 flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 shadow-xl">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
          <FileText className="w-4 h-4 text-amber-400" />
          Vista Previa — Hoja de Lote (Brew Sheet)
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Imprimir / Guardar PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
            Cerrar
          </button>
        </div>
      </div>

      {/* Hoja Imprimible A4/Carta */}
      <article className="brew-sheet-paper max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-5 print:shadow-none print:rounded-none print:p-0 print:max-w-none">
        {/* Encabezado */}
        <header className="border-b-2 border-slate-900 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
              BrewLab · Hoja de producción artesanal
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 leading-tight mt-0.5">
              {recipe.recipeName}
            </h1>
            <div className="text-xs text-slate-600 mt-0.5">
              Perfil de elaboración: <strong>{activeStyle.code} {activeStyle.name}</strong> ({activeStyle.category})
            </div>
          </div>
          <div className="text-left sm:text-right text-xs font-mono text-slate-700">
            <div>Fecha: {todayStr}</div>
            <div>
              Lote: <strong>{recipe.batchSizeL} L</strong> · Eficiencia: <strong>{recipe.efficiencyPct}%</strong>
            </div>
          </div>
        </header>

        {/* Parámetros Objetivo vs Registro Real */}
        <section className="grid grid-cols-5 gap-2 text-center border border-slate-300 rounded-lg p-2.5 bg-slate-50 font-mono text-xs">
          <div>
            <div className="text-[10px] uppercase text-slate-500 font-sans font-bold">OG Objetivo</div>
            <div className="text-sm font-extrabold">{gristMetrics.og.toFixed(3)}</div>
            <div className="text-[10px] text-slate-500">({gristMetrics.platoOG.toFixed(1)} °P)</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500 font-sans font-bold">FG Est.</div>
            <div className="text-sm font-extrabold">{gristMetrics.fg.toFixed(3)}</div>
            <div className="text-[10px] text-slate-500">({gristMetrics.platoFG.toFixed(1)} °P)</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500 font-sans font-bold">ABV Est.</div>
            <div className="text-sm font-extrabold">{gristMetrics.abv.toFixed(1)}%</div>
            <div className="text-[10px] text-slate-500">Aten: {gristMetrics.adjustedAttenuation.toFixed(0)}%</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500 font-sans font-bold">Amargor</div>
            <div className="text-sm font-extrabold">{hopsMetrics.totalIBU.toFixed(1)} IBU</div>
            <div className="text-[10px] text-slate-500">BU:GU {hopsMetrics.buGuRatio.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500 font-sans font-bold">Color</div>
            <div className="text-sm font-extrabold">{gristMetrics.srm.toFixed(1)} SRM</div>
            <div className="text-[10px] text-slate-500">{gristMetrics.ebc.toFixed(0)} EBC</div>
          </div>
        </section>

        {/* Maltas y Lúpulos */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Maltas */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <div className="bg-slate-900 text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider flex justify-between">
              <span>Maltas y Granos</span>
              <span className="font-mono">{gristMetrics.totalKg.toFixed(2)} kg</span>
            </div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-[10px] uppercase text-slate-600">
                  <th className="py-1.5 px-2.5 text-left">Ingrediente</th>
                  <th className="py-1.5 px-2 text-right">Kg</th>
                  <th className="py-1.5 px-2 text-right">%</th>
                  <th className="py-1.5 px-2 text-right">°L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {gristMetrics.malts.map((m, idx) => (
                  <tr key={m.uid || idx}>
                    <td className="py-1.5 px-2.5 font-medium">{m.name}</td>
                    <td className="py-1.5 px-2 text-right font-mono font-bold">{m.weightKg.toFixed(2)}</td>
                    <td className="py-1.5 px-2 text-right font-mono">{m.percent.toFixed(1)}%</td>
                    <td className="py-1.5 px-2 text-right font-mono">{m.lovibond.toFixed(0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Lúpulos */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <div className="bg-slate-900 text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider flex justify-between">
              <span>Lúpulos (Tinseth)</span>
              <span className="font-mono">{hopsMetrics.totalGrams} g</span>
            </div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-[10px] uppercase text-slate-600">
                  <th className="py-1.5 px-2.5 text-left">Lúpulo</th>
                  <th className="py-1.5 px-2 text-left">Uso</th>
                  <th className="py-1.5 px-2 text-right">g</th>
                  <th className="py-1.5 px-2 text-right">Tiempo</th>
                  <th className="py-1.5 px-2 text-right">IBU</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {hopsMetrics.hops.map((h, idx) => (
                  <tr key={h.uid || idx}>
                    <td className="py-1.5 px-2.5 font-medium">
                      {h.name} ({h.alphaAcid}%)
                    </td>
                    <td className="py-1.5 px-2 text-[11px]">{h.use}</td>
                    <td className="py-1.5 px-2 text-right font-mono font-bold">{h.weightG}</td>
                    <td className="py-1.5 px-2 text-right font-mono">
                      {h.use === 'dry_hop' ? `${h.timeMin}d` : `${h.timeMin}m`}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono">{h.ibu.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Volúmenes de Agua, Sales y pH */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="border border-slate-300 rounded-lg p-3 space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              Maceración, Lavado y Hervor
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono">
              <span>Agua Empaste (Mash):</span>
              <strong className="text-right">{waterVolumes.mashWaterL.toFixed(1)} L</strong>
              <span>Temp. Empaste (Strike):</span>
              <strong className="text-right">{waterVolumes.strikeTempC.toFixed(1)} °C</strong>
              <span>Macerado / Mash-Out:</span>
              <strong className="text-right">
                {recipe.mashTempC}°C ({activeStyle.process.mashTimeMin}m) / {activeStyle.process.mashOutTempC}°C
              </strong>
              <span>Agua Lavado (Sparge):</span>
              <strong className="text-right">{waterVolumes.spargeWaterL.toFixed(1)} L</strong>
              <span>Vol. Pre-Hervor / SG:</span>
              <strong className="text-right">
                {waterVolumes.preBoilVolumeL.toFixed(1)} L ({gristMetrics.preBoilSg.toFixed(3)})
              </strong>
              <span>Tiempo de Hervor:</span>
              <strong className="text-right">{recipe.boilTimeMin} min</strong>
            </div>
            <div className="text-[11px] text-slate-600 pt-1">
              <strong>Notas Hervor:</strong> {activeStyle.process.finingNote}
            </div>
          </div>

          <div className="border border-slate-300 rounded-lg p-3 space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1 flex justify-between">
              <span>Química del Agua y Sales</span>
              <span className="font-mono">pH Mash est.: {waterChemistry.estimatedMashPh.toFixed(2)}</span>
            </div>
            <div className="text-[11px] font-mono text-slate-700 bg-slate-100 rounded px-2 py-1">
              Final (ppm): Ca {waterChemistry.finalWater.ca.toFixed(0)} · Mg{' '}
              {waterChemistry.finalWater.mg.toFixed(0)} · Na {waterChemistry.finalWater.na.toFixed(0)} · Cl{' '}
              {waterChemistry.finalWater.cl.toFixed(0)} · SO₄ {waterChemistry.finalWater.so4.toFixed(0)} · SO₄:Cl{' '}
              {waterChemistry.so4ClRatio.toFixed(2)}
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
              <div>
                <div className="font-bold text-slate-700">Sales Mash ({waterVolumes.mashWaterL.toFixed(1)}L):</div>
                <div className="font-mono">
                  Gypsum: {mashSalts.gypsumG}g · CaCl₂: {mashSalts.cacl2G}g · Epsom: {mashSalts.epsomG}g · NaHCO₃:{' '}
                  {mashSalts.bakingSodaG}g · Láctico: {mashSalts.lacticAcidMl}mL
                </div>
              </div>
              <div>
                <div className="font-bold text-slate-700">Sales Sparge ({waterVolumes.spargeWaterL.toFixed(1)}L):</div>
                <div className="font-mono">
                  Gypsum: {spargeSalts.gypsumG}g · CaCl₂: {spargeSalts.cacl2G}g · Epsom: {spargeSalts.epsomG}g · Láctico:{' '}
                  {spargeSalts.lacticAcidMl}mL
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Levadura, Fermentación y Carbonatación */}
        <section className="border border-slate-300 rounded-lg p-3 text-xs space-y-2">
          <div className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
            Levadura, Fermentación y Envasado
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <strong>Cepa:</strong> {activeStyle.yeast.name}
              <div className="text-[11px] text-slate-600">
                Seca: {activeStyle.yeast.dry} | Líquida: {activeStyle.yeast.liquid}
              </div>
            </div>
            <div className="font-mono">
              <strong>Inoculación:</strong> {yeastAndCarb.billionsNeeded.toFixed(0)}B células (
              {recipe.pitchRate}M/mL/°P)
              <div className="text-[11px] text-slate-600">
                ~{yeastAndCarb.dryPacketsNeeded.toFixed(1)} sobres secos
              </div>
            </div>
            <div className="font-mono">
              <strong>Carbonatación:</strong> {recipe.co2Volumes} vol CO₂
              <div className="text-[11px] text-slate-600">
                Dextrosa: {yeastAndCarb.dextroseG.toFixed(0)}g | Keg @ 3°C: {yeastAndCarb.kegPsi.toFixed(1)} PSI
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {activeStyle.process.fermentationCurve.map((step, i) => (
              <div key={i} className="border border-slate-200 rounded p-1.5 bg-slate-50 text-[11px]">
                <strong className="font-mono">
                  Día {step.day} ({step.tempC}°C):
                </strong>{' '}
                {step.phase}
              </div>
            ))}
          </div>
        </section>

        {/* Registro Manual en Planta */}
        <section className="border border-slate-300 rounded-lg p-3 text-xs">
          <div className="font-bold uppercase tracking-wider text-slate-800 mb-2">
            Registro de Mediciones Reales (Brew Day Log)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-[11px]">
            <div className="border-b border-slate-400 pb-1">pH Mash Medido: __________</div>
            <div className="border-b border-slate-400 pb-1">SG Pre-Hervor: __________</div>
            <div className="border-b border-slate-400 pb-1">OG Medida: ______________</div>
            <div className="border-b border-slate-400 pb-1">Vol. Fermentador: _______</div>
            <div className="border-b border-slate-400 pb-1">FG Medida: ______________</div>
            <div className="border-b border-slate-400 pb-1">ABV Real: _______________</div>
            <div className="border-b border-slate-400 pb-1 col-span-2">Fecha Envasado: __________________</div>
          </div>
        </section>
      </article>
    </div>
  );
}
