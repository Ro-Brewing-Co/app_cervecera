import React, { useState } from 'react';
import { Wheat, Plus, Trash2, ArrowRightLeft } from 'lucide-react';
import { useBrew } from '../context/BrewContext.jsx';
import { MALT_CATALOG } from '../data/brewingCatalog.js';
import { BeerGlassPreview } from './BeerGlassPreview.jsx';
import { srmToEbc } from '../utils/brewingMath.js';

export function GristCalculatorView() {
  const { recipe, setRecipe, activeStyle, gristMetrics } = useBrew();
  const [selectedCatalogId, setSelectedCatalogId] = useState(MALT_CATALOG[0].id);

  const addMalt = () => {
    const item = MALT_CATALOG.find((m) => m.id === selectedCatalogId) || MALT_CATALOG[0];
    setRecipe((prev) => ({
      ...prev,
      malts: [
        ...prev.malts,
        {
          ...item,
          uid: `malt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          weightKg: 0.5,
        },
      ],
    }));
  };

  const updateMalt = (uid, patch) => {
    setRecipe((prev) => ({
      ...prev,
      malts: prev.malts.map((m) => (m.uid === uid ? { ...m, ...patch } : m)),
    }));
  };

  const substituteMalt = (uid, catalogId) => {
    const item = MALT_CATALOG.find((m) => m.id === catalogId);
    if (!item) return;
    updateMalt(uid, {
      id: item.id,
      name: item.name,
      ppg: item.ppg,
      lovibond: item.lovibond,
      category: item.category,
    });
  };

  const removeMalt = (uid) => {
    setRecipe((prev) => ({
      ...prev,
      malts: prev.malts.filter((m) => m.uid !== uid),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
            <Wheat className="w-4 h-4" />
            Calculadora y Ajuste de Maltas (Grist & Color)
          </div>
          <h2 className="text-xl font-extrabold text-slate-50 mt-0.5">
            Composición del Grist · {recipe.batchSizeL} L @ {recipe.efficiencyPct}% Eficiencia
          </h2>
        </div>

        {/* Controles rápidos de macerado / atenuación que afectan OG/FG */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
            <span className="text-slate-400">Temp. Macerado (°C):</span>
            <input
              type="number"
              min="60"
              max="72"
              step="0.5"
              value={recipe.mashTempC}
              onChange={(e) => setRecipe((p) => ({ ...p, mashTempC: Number(e.target.value) || 66 }))}
              className="w-14 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 font-mono font-bold text-amber-300"
            />
          </div>
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
            <span className="text-slate-400">Atenuación Base (%):</span>
            <input
              type="number"
              min="55"
              max="92"
              step="1"
              value={recipe.yeastAttenuationPct}
              onChange={(e) => setRecipe((p) => ({ ...p, yeastAttenuationPct: Number(e.target.value) || 75 }))}
              className="w-14 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 font-mono font-bold text-emerald-300"
            />
          </div>
        </div>
      </div>

      {/* Live Preview + Recipe Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 flex items-center justify-around gap-4">
          <BeerGlassPreview
            srm={gristMetrics.srm}
            ebc={gristMetrics.ebc}
            styleCode={activeStyle.code}
            size="lg"
          />
          <div className="space-y-2.5 font-mono text-xs">
            <div>
              <div className="text-[11px] text-slate-400 font-sans">Total Grano</div>
              <div className="text-xl font-extrabold text-slate-50">{gristMetrics.totalKg.toFixed(2)} kg</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-sans">Densidad Pre-Hervor</div>
              <div className="text-sm font-bold text-sky-300">{gristMetrics.preBoilSg.toFixed(3)}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-sans">Gravedad (°Plato)</div>
              <div className="text-sm font-bold text-amber-300">{gristMetrics.platoOG.toFixed(1)} °P</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-sans">Atenuación Ajustada</div>
              <div className="text-sm font-bold text-emerald-400">{gristMetrics.adjustedAttenuation.toFixed(1)}%</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 grid grid-cols-2 gap-3">
          {[
            ['Densidad inicial (OG)', gristMetrics.og.toFixed(3)],
            ['Densidad final (FG)', gristMetrics.fg.toFixed(3)],
            ['Alcohol estimado', `${gristMetrics.abv.toFixed(1)}%`],
            ['Color', `${gristMetrics.srm.toFixed(1)} SRM · ${gristMetrics.ebc.toFixed(0)} EBC`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <div className="text-xs text-slate-400">{label}</div>
              <div className="mt-1 font-mono text-lg font-bold text-amber-300">{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Malt Bar */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <select
          value={selectedCatalogId}
          onChange={(e) => setSelectedCatalogId(e.target.value)}
          className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
        >
          {MALT_CATALOG.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.lovibond} °L · {m.ppg} PPG)
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={addMalt}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Agregar Malta / Grano
        </button>
      </div>

      {/* Editable Grist Table */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Malta / Sustituir</th>
              <th className="py-3 px-3 text-right">Cantidad (kg)</th>
              <th className="py-3 px-3 text-right">% Grist</th>
              <th className="py-3 px-3 text-right">Color (°L)</th>
              <th className="py-3 px-3 text-right">Color (EBC)</th>
              <th className="py-3 px-3 text-right">PPG</th>
              <th className="py-3 px-3 text-right">Aporte OG</th>
              <th className="py-3 px-3 text-center">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {gristMetrics.malts.map((m) => (
              <tr key={m.uid} className="hover:bg-slate-800/25">
                <td className="py-3 px-4 min-w-[240px]">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <select
                      value={MALT_CATALOG.some((c) => c.id === m.id) ? m.id : ''}
                      onChange={(e) => substituteMalt(m.uid, e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:outline-none focus:border-amber-500"
                    >
                      {!MALT_CATALOG.some((c) => c.id === m.id) && (
                        <option value="">{m.name}</option>
                      )}
                      {MALT_CATALOG.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
                <td className="py-3 px-3 text-right">
                  <input
                    type="number"
                    min="0"
                    max="200"
                    step="0.05"
                    value={m.weightKg}
                    onChange={(e) =>
                      updateMalt(m.uid, { weightKg: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-right font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                  />
                </td>
                <td className="py-3 px-3 text-right font-mono font-bold text-slate-200">
                  {m.percent.toFixed(1)}%
                </td>
                <td className="py-3 px-3 text-right">
                  <input
                    type="number"
                    min="0.5"
                    max="600"
                    step="0.5"
                    value={m.lovibond}
                    onChange={(e) =>
                      updateMalt(m.uid, { lovibond: Math.max(0.5, Number(e.target.value) || 1) })
                    }
                    className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-right font-mono text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </td>
                <td className="py-3 px-3 text-right font-mono text-slate-400">
                  {srmToEbc(m.lovibond).toFixed(1)}
                </td>
                <td className="py-3 px-3 text-right">
                  <input
                    type="number"
                    min="15"
                    max="48"
                    step="1"
                    value={m.ppg}
                    onChange={(e) =>
                      updateMalt(m.uid, { ppg: Math.max(15, Number(e.target.value) || 35) })
                    }
                    className="w-14 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-right font-mono text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </td>
                <td className="py-3 px-3 text-right font-mono text-emerald-300">
                  +{m.points.toFixed(1)} pts
                </td>
                <td className="py-3 px-3 text-center">
                  <button
                    type="button"
                    onClick={() => removeMalt(m.uid)}
                    disabled={gristMetrics.malts.length <= 1}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-30 cursor-pointer"
                    title="Eliminar malta"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
