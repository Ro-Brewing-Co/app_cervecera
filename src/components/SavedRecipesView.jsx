import React, { useState, useRef } from 'react';
import { FolderArchive, Save, Download, Upload, Trash2, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useBrew } from '../context/BrewContext.jsx';

async function shareRecipeJson(payload, recipeName) {
  const fileName = recipeName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'receta-brewlab';

  const json = JSON.stringify(payload, null, 2);
  if (Capacitor.isNativePlatform()) {
    const file = await Filesystem.writeFile({
      path: `${fileName}-${Date.now()}.json`,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: `Receta BrewLab: ${recipeName}`,
      text: 'Receta cervecera exportada desde BrewLab.',
      files: [file.uri],
      dialogTitle: 'Compartir receta',
    });
    return 'shared';
  }

  const sharedFile = new File([json], `${fileName}.json`, { type: 'application/json' });
  if (navigator.share && navigator.canShare?.({ files: [sharedFile] })) {
    await navigator.share({ title: `Receta BrewLab: ${recipeName}`, files: [sharedFile] });
    return 'shared';
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = sharedFile.name;
  link.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}

export function SavedRecipesView() {
  const {
    recipe,
    baseWater,
    mashSalts,
    spargeSalts,
    savedRecipes,
    saveCurrentRecipe,
    loadSavedRecipe,
    deleteSavedRecipe,
    importRecipeJson,
  } = useBrew();

  const [customTitle, setCustomTitle] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const fileInputRef = useRef(null);

  const handleSave = (e) => {
    e.preventDefault();
    saveCurrentRecipe(customTitle || recipe.recipeName);
    setCustomTitle('');
    setStatusMsg('Receta guardada en LocalStorage.');
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const handleShare = async (payload, recipeName) => {
    try {
      const result = await shareRecipeJson(payload, recipeName);
      setStatusMsg(result === 'shared'
        ? 'Se abrió el menú para compartir el archivo JSON.'
        : 'Archivo JSON exportado.');
    } catch (error) {
      setStatusMsg(`No se pudo compartir la receta: ${error.message || String(error)}`);
    }
  };

  const handleExportActive = () => {
    const payload = {
      app: 'BrewLab',
      exportedAt: new Date().toISOString(),
      title: recipe.recipeName,
      recipe,
      baseWater,
      mashSalts,
      spargeSalts,
    };
    handleShare(payload, recipe.recipeName);
  };

  const handleExportSaved = (entry) => {
    handleShare({
      app: 'BrewLab',
      exportedAt: new Date().toISOString(),
      title: entry.title,
      recipe: entry.recipe,
      baseWaterPresetId: entry.baseWaterPresetId,
      baseWater: entry.baseWater,
      mashSalts: entry.mashSalts,
      spargeSalts: entry.spargeSalts,
      snapshot: entry.snapshot,
    }, entry.title);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        importRecipeJson(parsed);
        setStatusMsg('Receta importada, guardada en este dispositivo y cargada como activa.');
        setTimeout(() => setStatusMsg(''), 3000);
      } catch (err) {
        setStatusMsg(err.message || 'Error al importar JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
            <FolderArchive className="w-4 h-4" />
            Recetas locales · compartir mediante archivo JSON
          </div>
          <h2 className="text-xl font-extrabold text-slate-50 mt-0.5">
            Mis Recetas Guardadas ({savedRecipes.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportActive}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            Compartir Activa (.json)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            Importar (.json)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </div>
      <p className="px-1 text-xs text-slate-400">
        Las recetas permanecen en este dispositivo y no se sincronizan en línea. Para compartir una receta, expórtala y envía el archivo JSON; al importarlo, se guarda en el dispositivo receptor.
      </p>

      {/* Guardar copia con nombre personalizado */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
      >
        <input
          type="text"
          value={customTitle}
          onChange={(e) => setCustomTitle(e.target.value)}
          placeholder={`Nombre para guardar (por defecto: ${recipe.recipeName})`}
          className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          Guardar Receta Actual
        </button>
      </form>

      {statusMsg && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4" />
          {statusMsg}
        </div>
      )}

      {/* Lista de recetas */}
      {savedRecipes.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/60 border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
          Todavía no tienes recetas guardadas. Personaliza una plantilla o la receta activa y pulsa{' '}
          <strong className="text-amber-400">Guardar Receta</strong>. Las recetas se quedan en este dispositivo hasta que las exportes.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savedRecipes.map((entry) => (
            <div
              key={entry.savedId}
              className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-slate-700 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      Plantilla {entry.recipe.styleId} · {entry.recipe.batchSizeL} L
                    </span>
                    <h3 className="text-base font-bold text-slate-100 mt-1.5">{entry.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteSavedRecipe(entry.savedId)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    title="Eliminar receta"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {entry.snapshot && (
                  <div className="grid grid-cols-4 gap-2 mt-3 font-mono text-xs text-center">
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">OG</div>
                      <div className="font-bold text-slate-100">{entry.snapshot.og.toFixed(3)}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">ABV</div>
                      <div className="font-bold text-emerald-400">{entry.snapshot.abv.toFixed(1)}%</div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">IBU</div>
                      <div className="font-bold text-amber-300">{entry.snapshot.ibu.toFixed(0)}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">SRM</div>
                      <div className="font-bold text-orange-300">{entry.snapshot.srm.toFixed(1)}</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                <span className="text-slate-500">
                  {new Date(entry.savedAt).toLocaleDateString('es-ES', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportSaved(entry)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 cursor-pointer"
                    title="Exportar esta receta para compartirla como archivo JSON"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Compartir
                  </button>
                  <button
                    type="button"
                    onClick={() => loadSavedRecipe(entry)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-semibold border border-amber-500/30 cursor-pointer"
                  >
                    Cargar
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
