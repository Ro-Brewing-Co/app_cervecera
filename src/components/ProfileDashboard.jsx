import React, { useMemo, useState } from 'react';
import { Droplets, Hop, Search, Thermometer, Wheat } from 'lucide-react';
import { BREWING_PROFILES } from '../data/brewingProfiles.js';
import { useBrew } from '../context/BrewContext.jsx';
import { BeerGlassPreview } from './BeerGlassPreview.jsx';

const GROUPS = [
  { id: 'all', label: 'Todos' },
  { id: 'balanced', label: 'Equilibrada' },
  { id: 'hop', label: 'Lúpulo' },
  { id: 'malt', label: 'Malta' },
  { id: 'dark', label: 'Oscuras' },
  { id: 'wheat', label: 'Trigo' },
  { id: 'lager', label: 'Lager' },
  { id: 'belgian', label: 'Belgas y saison' },
  { id: 'strong', label: 'Alta densidad' },
];

export function ProfileDashboard() {
  const {
    recipe,
    setRecipe,
    activeStyle,
    selectStyle,
    gristMetrics,
    hopsMetrics,
    waterChemistry,
    setActiveTab,
  } = useBrew();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');

  const profiles = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return BREWING_PROFILES.filter((profile) => {
      const matchesGroup = group === 'all' || profile.group === group;
      const text = `${profile.code} ${profile.name} ${profile.category}`.toLocaleLowerCase();
      return matchesGroup && (!term || text.includes(term));
    });
  }, [group, query]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">Plantillas originales · {BREWING_PROFILES.length} recetas</p>
            <h2 className="text-xl font-extrabold text-slate-50 mt-1">Elige un estilo y diseña tu receta</h2>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="relative">
              <span className="sr-only">Buscar perfiles</span>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar perfil"
                className="w-full sm:w-52 pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm"
              />
            </label>
            <label>
              <span className="sr-only">Nombre de la receta</span>
              <input
                value={recipe.recipeName}
                onChange={(event) => setRecipe((current) => ({ ...current, recipeName: event.target.value }))}
                className="w-full sm:w-56 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-amber-300"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {GROUPS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setGroup(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                group === item.id
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-950 text-slate-300 border-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {profiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => selectStyle(profile.id)}
              className={`text-left p-3 rounded-xl border ${
                activeStyle.id === profile.id
                  ? 'bg-amber-500/15 border-amber-400/70'
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
              }`}
            >
              <span className="font-mono text-xs font-bold text-amber-400">{profile.code}</span>
              <span className="block mt-1 text-xs font-bold text-slate-100">{profile.name}</span>
              <span className="block mt-1 text-[11px] text-slate-400">Plantilla editable</span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-slate-400">
          Elige una plantilla y personaliza el nombre, ingredientes y proceso. Guarda tu receta en este dispositivo; desde Recetas Guardadas puedes exportar el archivo JSON para compartirlo.
        </p>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <article className="xl:col-span-1 rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-mono text-amber-300">{activeStyle.code} · {activeStyle.category}</span>
              <h3 className="text-xl font-bold mt-1">{activeStyle.name}</h3>
              <p className="text-sm text-slate-400 mt-2">{activeStyle.tagline}</p>
            </div>
            <BeerGlassPreview srm={gristMetrics.srm} ebc={gristMetrics.ebc} styleCode={activeStyle.code} size="md" />
          </div>
          <dl className="mt-4 space-y-3 text-xs leading-relaxed">
            {Object.entries({ Aroma: activeStyle.sensory.aroma, Apariencia: activeStyle.sensory.appearance, Sabor: activeStyle.sensory.flavor, 'Sensación en boca': activeStyle.sensory.mouthfeel }).map(([label, value]) => (
              <div key={label}>
                <dt className="inline font-bold text-slate-200">{label}: </dt>
                <dd className="inline text-slate-300">{value}</dd>
              </div>
            ))}
          </dl>
        </article>

        <article className="xl:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
          <h3 className="font-bold text-slate-100">Métricas calculadas</h3>
          <p className="mt-1 text-xs text-slate-400">Estimaciones para esta receta; no son límites de estilo.</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
            {[
              ['OG', gristMetrics.og.toFixed(3)],
              ['FG', gristMetrics.fg.toFixed(3)],
              ['Alcohol', `${gristMetrics.abv.toFixed(1)}%`],
              ['Amargor', `${hopsMetrics.totalIBU.toFixed(1)} IBU`],
              ['Color', `${gristMetrics.srm.toFixed(1)} SRM`],
              ['pH macerado', waterChemistry.estimatedMashPh.toFixed(2)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                <div className="text-[11px] uppercase text-slate-400">{label}</div>
                <div className="font-mono font-bold text-amber-300 mt-1">{value}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
            {[
              ['grist', Wheat, 'Maltas'],
              ['hops', Hop, 'Lúpulos'],
              ['water', Droplets, 'Agua'],
              ['process', Thermometer, 'Proceso'],
            ].map(([tab, Icon, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className="flex items-center justify-center gap-2 rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs font-semibold hover:border-amber-500/50"
              >
                <Icon className="w-4 h-4 text-amber-400" />{label}
              </button>
            ))}
          </div>
        </article>
      </section>

      <section className="grid md:grid-cols-2 gap-5">
        <article className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
          <h3 className="font-bold mb-3">Maltas ({gristMetrics.totalKg.toFixed(2)} kg)</h3>
          <div className="space-y-2">
            {gristMetrics.malts.map((malt) => (
              <div key={malt.uid || malt.id} className="flex justify-between gap-3 text-sm border-b border-slate-800 pb-2">
                <span>{malt.name}</span><span className="font-mono text-amber-300">{malt.weightKg.toFixed(2)} kg</span>
              </div>
            ))}
          </div>
        </article>
        <article className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
          <h3 className="font-bold mb-3">Adiciones de lúpulo ({hopsMetrics.totalGrams} g)</h3>
          <div className="space-y-2">
            {hopsMetrics.hops.map((hop) => (
              <div key={hop.uid || `${hop.name}-${hop.timeMin}`} className="flex justify-between gap-3 text-sm border-b border-slate-800 pb-2">
                <span>{hop.name} · {hop.use.replace('_', ' ')}</span><span className="font-mono text-emerald-300">{hop.weightG} g</span>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
