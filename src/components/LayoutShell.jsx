import React, { useState } from 'react';
import {
  Award,
  Droplets,
  Wheat,
  Hop,
  Thermometer,
  FolderArchive,
  Save,
  RotateCcw,
  Beer,
  Menu,
  X,
  Sliders,
  Check,
  Timer,
  Printer,
} from 'lucide-react';
import { useBrew } from '../context/BrewContext.jsx';

const NAV_ITEMS = [
  { id: 'master', label: 'Perfiles y receta', shortLabel: 'Receta', icon: Award },
  { id: 'water', label: 'Química del Agua', shortLabel: 'Agua', icon: Droplets },
  { id: 'grist', label: 'Maltas y Color', shortLabel: 'Maltas', icon: Wheat },
  { id: 'hops', label: 'Lúpulos e IBU', shortLabel: 'Lúpulos', icon: Hop },
  { id: 'process', label: 'Equipo y Levadura', shortLabel: 'Proceso', icon: Thermometer },
  { id: 'brewday', label: 'Modo Día de Cocción', shortLabel: 'Cocción', icon: Timer },
  { id: 'saved', label: 'Recetas Guardadas', shortLabel: 'Archivo', icon: FolderArchive },
];

export function LayoutShell({ children, onOpenBrewSheet }) {
  const {
    activeTab,
    setActiveTab,
    recipe,
    activeStyle,
    autoScaleOnBatchChange,
    setAutoScaleOnBatchChange,
    updateBatchSize,
    updateEfficiency,
    gristMetrics,
    hopsMetrics,
    saveCurrentRecipe,
    resetToStyleDefaults,
    savedRecipes,
  } = useBrew();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saveFlash, setSaveFlash] = useState(false);

  const handleQuickSave = () => {
    saveCurrentRecipe();
    setSaveFlash(true);
    setTimeout(() => setSaveFlash(false), 1800);
  };

  return (
    <div className="no-print min-h-screen bg-[#0b1120] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900/95 border-r border-slate-800/90 z-30">
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-slate-800/90 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-500/20 text-slate-950">
            <Beer className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-50 leading-none">
              BrewLab
            </h1>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">
              Herramientas para elaborar cerveza
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Módulos Interconectados
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/10'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4.5 h-4.5 ${active ? 'text-amber-400' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {item.id === 'saved' && savedRecipes.length > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-md bg-slate-800 text-amber-400 border border-slate-700">
                    {savedRecipes.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Recipe Mini Telemetry */}
        <div className="p-4 m-3 rounded-xl bg-slate-950/80 border border-slate-800/90 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              {activeStyle.code} · Lote Activo
            </span>
            <span className="font-mono text-xs text-slate-300">{recipe.batchSizeL} L</span>
          </div>
          <div className="text-xs font-semibold text-slate-100 truncate">{recipe.recipeName}</div>
          <div className="grid grid-cols-3 gap-1.5 pt-1 text-center font-mono">
            <div className="rounded-lg bg-slate-900 p-1.5 border border-slate-800">
              <div className="text-[10px] text-slate-400">OG</div>
              <div className="text-xs font-bold text-slate-100">{gristMetrics.og.toFixed(3)}</div>
            </div>
            <div className="rounded-lg bg-slate-900 p-1.5 border border-slate-800">
              <div className="text-[10px] text-slate-400">IBU</div>
              <div className="text-xs font-bold text-amber-400">{hopsMetrics.totalIBU.toFixed(0)}</div>
            </div>
            <div className="rounded-lg bg-slate-900 p-1.5 border border-slate-800">
              <div className="text-[10px] text-slate-400">ABV</div>
              <div className="text-xs font-bold text-emerald-400">{gristMetrics.abv.toFixed(1)}%</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        {/* Top Global Synchronized Bar */}
        <header className="sticky top-0 z-20 bg-slate-900/90 backdrop-blur-md border-b border-slate-800/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            {/* Mobile Brand + Menu Toggle */}
            <div className="flex items-center gap-3 lg:hidden">
              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="p-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
                aria-label="Abrir menú"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <div className="flex items-center gap-2">
                <Beer className="w-5 h-5 text-amber-400" />
                <span className="font-extrabold text-sm">
                  BrewLab
                </span>
              </div>
            </div>

            {/* Global Batch Size & Efficiency Controls */}
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5">
                <label className="text-xs text-slate-400 font-medium" htmlFor="global-batch-l">
                  Lote (L):
                </label>
                <input
                  id="global-batch-l"
                  type="number"
                  min="1"
                  max="500"
                  step="1"
                  value={recipe.batchSizeL}
                  onChange={(e) => updateBatchSize(e.target.value)}
                  className="w-16 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5">
                <label className="text-xs text-slate-400 font-medium" htmlFor="global-eff">
                  Eficiencia (%):
                </label>
                <input
                  id="global-eff"
                  type="number"
                  min="35"
                  max="95"
                  step="1"
                  value={recipe.efficiencyPct}
                  onChange={(e) => updateEfficiency(e.target.value)}
                  className="w-14 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="button"
                onClick={() => setAutoScaleOnBatchChange((v) => !v)}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  autoScaleOnBatchChange
                    ? 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title="Si está activo, al cambiar Litros o Eficiencia se reescalan automáticamente maltas y lúpulos"
              >
                <Sliders className="w-3.5 h-3.5" />
                Auto-escalar: {autoScaleOnBatchChange ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('brewday')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  activeTab === 'brewday'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40'
                }`}
                title="Abrir Modo Día de Cocción con cronómetros y alertas sonoras"
              >
                <Timer className="w-3.5 h-3.5" />
                <span>Modo Día de Cocción</span>
              </button>

              <button
                type="button"
                onClick={onOpenBrewSheet}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors cursor-pointer"
                title="Exportar o imprimir la Hoja de Lote (Brew Sheet) en PDF"
              >
                <Printer className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Hoja de Lote / PDF</span>
              </button>

              <button
                type="button"
                onClick={resetToStyleDefaults}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                title="Restaurar la receta base del perfil actual"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                <span className="hidden xl:inline">Restaurar</span>
              </button>

              <button
                type="button"
                onClick={handleQuickSave}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
              >
                {saveFlash ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                {saveFlash ? 'Guardada' : 'Guardar'}
              </button>
            </div>
          </div>

          {/* Quick Icon Bar for Interconnected Tools (also serves as desktop/tablet shortcut strip) */}
          <div className="border-t border-slate-800/70 bg-slate-950/60 px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mr-1 whitespace-nowrap">
              Acceso Rápido:
            </span>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/30'
                      : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 hover:text-amber-300 border border-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                    active
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Module View */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
