import React, { useState } from 'react';
import { Hop, Plus, Trash2, Scale } from 'lucide-react';
import { useBrew } from '../context/BrewContext.jsx';
import { HOP_CATALOG } from '../data/brewingCatalog.js';

const HOP_USES = [
  { value: 'first_wort', label: 'First Wort (FWH)' },
  { value: 'boil', label: 'Hervor (Boil)' },
  { value: 'whirlpool', label: 'Whirlpool / Hopstand' },
  { value: 'dry_hop', label: 'Dry Hop' },
];

export function HopsCalculatorView() {
  const { recipe, setRecipe, gristMetrics, hopsMetrics } = useBrew();
  const [selectedHopName, setSelectedHopName] = useState(HOP_CATALOG[0].name);

  const addHop = () => {
    const item = HOP_CATALOG.find((h) => h.name === selectedHopName) || HOP_CATALOG[0];
    setRecipe((prev) => ({
      ...prev,
      hops: [
        ...prev.hops,
        {
          uid: `hop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: item.name,
          alphaAcid: item.defaultAA,
          weightG: 25,
          use: 'boil',
          timeMin: 15,
          whirlpoolTempC: 82,
        },
      ],
    }));
  };

  const updateHop = (uid, patch) => {
    setRecipe((prev) => ({
      ...prev,
      hops: prev.hops.map((h) => (h.uid === uid ? { ...h, ...patch } : h)),
    }));
  };

  const changeHopVariety = (uid, name) => {
    const item = HOP_CATALOG.find((h) => h.name === name);
    updateHop(uid, {
      name,
      alphaAcid: item ? item.defaultAA : 8.0,
    });
  };

  const removeHop = (uid) => {
    setRecipe((prev) => ({
      ...prev,
      hops: prev.hops.filter((h) => h.uid !== uid),
    }));
  };

  const buGuPct = Math.min(97, Math.max(3, (hopsMetrics.buGuRatio / 1.4) * 100));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-400">
            <Hop className="w-4 h-4" />
            Calculadora de Lúpulos e IBU (Fórmula Tinseth)
          </div>
          <h2 className="text-xl font-extrabold text-slate-50 mt-0.5">
            Amargor, Aromáticos y Relación BU:GU · {recipe.batchSizeL} L
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400">OG Hervor: </span>
            <span className="font-bold text-slate-100">{gristMetrics.og.toFixed(3)}</span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400">Tasa Total: </span>
            <span className="font-bold text-emerald-300">{hopsMetrics.hopRateGPerL.toFixed(1)} g/L</span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400">Dry Hop: </span>
            <span className="font-bold text-amber-300">{hopsMetrics.dryHopRateGPerL.toFixed(1)} g/L</span>
          </div>
        </div>
      </div>

      {/* IBU Estimate & BU:GU Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">Amargor estimado (Tinseth)</div>
          <div className="mt-2 font-mono text-3xl font-extrabold text-amber-300">{hopsMetrics.totalIBU.toFixed(1)} IBU</div>
          <p className="mt-2 text-xs text-slate-400">
            Estimación calculada desde las adiciones actuales; el resultado real depende del proceso y del equipo.
          </p>
        </div>

        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Scale className="w-4 h-4 text-amber-400" />
              Relación BU:GU (Amargor vs Gravedad)
            </div>
            <div className="font-mono text-base font-extrabold text-amber-300">
              {hopsMetrics.buGuRatio.toFixed(2)}
            </div>
          </div>

          <div className="relative h-2.5 rounded-full bg-gradient-to-r from-amber-300 via-emerald-400 to-rose-500">
            <div
              className="absolute -top-1 w-3 h-4.5 rounded-sm bg-white border border-slate-900 shadow"
              style={{ left: `calc(${buGuPct}% - 6px)` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              {hopsMetrics.totalIBU.toFixed(1)} IBU / {gristMetrics.gravityUnits.toFixed(1)} GU
            </span>
            <span className={`font-semibold ${hopsMetrics.balanceColor}`}>{hopsMetrics.balanceLabel}</span>
          </div>
        </div>
      </div>

      {/* Add Hop Bar */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <select
          value={selectedHopName}
          onChange={(e) => setSelectedHopName(e.target.value)}
          className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
        >
          {HOP_CATALOG.map((h) => (
            <option key={h.name} value={h.name}>
              {h.name} ({h.defaultAA}% AA) — {h.profile}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={addHop}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Agregar Lúpulo
        </button>
      </div>

      {/* Hops Table */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Variedad de Lúpulo</th>
              <th className="py-3 px-3">Momento / Uso</th>
              <th className="py-3 px-3 text-right">Cantidad (g)</th>
              <th className="py-3 px-3 text-right">% AA</th>
              <th className="py-3 px-3 text-right">Tiempo / Días</th>
              <th className="py-3 px-3 text-right">Utilización</th>
              <th className="py-3 px-3 text-right">Aporte IBU</th>
              <th className="py-3 px-3 text-center">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {hopsMetrics.hops.map((h) => (
              <tr key={h.uid} className="hover:bg-slate-800/25">
                <td className="py-3 px-4 min-w-[190px]">
                  <select
                    value={HOP_CATALOG.some((c) => c.name === h.name) ? h.name : ''}
                    onChange={(e) => changeHopVariety(h.uid, e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    {!HOP_CATALOG.some((c) => c.name === h.name) && (
                      <option value="">{h.name}</option>
                    )}
                    {HOP_CATALOG.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-3 min-w-[175px]">
                  <div className="flex flex-col gap-1">
                    <select
                      value={h.use}
                      onChange={(e) => updateHop(h.uid, { use: e.target.value })}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                    >
                      {HOP_USES.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                    {h.use === 'whirlpool' && (
                      <div className="flex items-center gap-1 text-[11px] text-slate-400">
                        <span>Temp:</span>
                        <input
                          type="number"
                          min="65"
                          max="98"
                          value={h.whirlpoolTempC || 82}
                          onChange={(e) =>
                            updateHop(h.uid, { whirlpoolTempC: Number(e.target.value) || 82 })
                          }
                          className="w-12 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 font-mono text-amber-300"
                        />
                        <span>°C</span>
                      </div>
                    )}
                  </div>
                </td>
                <td className="py-3 px-3 text-right">
                  <input
                    type="number"
                    min="0"
                    max="2000"
                    step="1"
                    value={h.weightG}
                    onChange={(e) =>
                      updateHop(h.uid, { weightG: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-right font-mono font-bold text-emerald-300 focus:outline-none focus:border-emerald-500"
                  />
                </td>
                <td className="py-3 px-3 text-right">
                  <input
                    type="number"
                    min="0.5"
                    max="25"
                    step="0.1"
                    value={h.alphaAcid}
                    onChange={(e) =>
                      updateHop(h.uid, { alphaAcid: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-right font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </td>
                <td className="py-3 px-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      max="120"
                      step="1"
                      value={h.timeMin}
                      onChange={(e) =>
                        updateHop(h.uid, { timeMin: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-14 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-right font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                    <span className="text-[11px] text-slate-400">
                      {h.use === 'dry_hop' ? 'd' : 'm'}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-3 text-right font-mono text-slate-400">
                  {h.utilization.toFixed(1)}%
                </td>
                <td className="py-3 px-3 text-right font-mono font-bold text-amber-300">
                  {h.ibu.toFixed(1)}
                </td>
                <td className="py-3 px-3 text-center">
                  <button
                    type="button"
                    onClick={() => removeHop(h.uid)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    title="Eliminar lúpulo"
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
