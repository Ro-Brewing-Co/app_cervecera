import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  BellRing,
  Hop,
  CheckCircle2,
  Flame,
  Thermometer,
  Sparkles,
  FastForward,
} from 'lucide-react';
import { useBrew } from '../context/BrewContext.jsx';
import { playHopAlertSound, playPhaseCompleteSound } from '../utils/soundAlerts.js';

function formatClock(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function BrewDayModeView() {
  const { recipe, activeStyle, gristMetrics, waterVolumes } = useBrew();

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeAlert, setActiveAlert] = useState(null);

  // 1. Cronómetro de Maceración (Mash)
  const initialMashSec = Math.max(60, (activeStyle.process.mashTimeMin || 60) * 60);
  const [mashPhase, setMashPhase] = useState('mash'); // 'mash' | 'mashout'
  const [mashRemainingSec, setMashRemainingSec] = useState(initialMashSec);
  const [mashRunning, setMashRunning] = useState(false);

  // 2. Cronómetro de Hervor (Boil) y eventos de lúpulo
  const boilTotalSec = Math.max(60, (recipe.boilTimeMin || 60) * 60);
  const [boilRemainingSec, setBoilRemainingSec] = useState(boilTotalSec);
  const [boilRunning, setBoilRunning] = useState(false);
  const [confirmedEvents, setConfirmedEvents] = useState({});
  const triggeredEventsRef = useRef({});

  // 3. Cronómetro de Whirlpool
  const maxWpMin = useMemo(() => {
    const wpHops = recipe.hops.filter((h) => h.use === 'whirlpool');
    if (!wpHops.length) return 20;
    return Math.max(...wpHops.map((h) => Number(h.timeMin) || 20));
  }, [recipe.hops]);
  const [wpRemainingSec, setWpRemainingSec] = useState(maxWpMin * 60);
  const [wpRunning, setWpRunning] = useState(false);

  // Sincronizar duraciones al cambiar estilo/receta si no están corriendo
  useEffect(() => {
    setMashRunning(false);
    setMashPhase('mash');
    setMashRemainingSec((activeStyle.process.mashTimeMin || 60) * 60);
    setBoilRunning(false);
    setBoilRemainingSec((recipe.boilTimeMin || 60) * 60);
    setConfirmedEvents({});
    triggeredEventsRef.current = {};
    setWpRunning(false);
    setWpRemainingSec(maxWpMin * 60);
    setActiveAlert(null);
  }, [recipe.styleId, recipe.boilTimeMin, activeStyle.process.mashTimeMin, maxWpMin]);

  // Construcción ordenada de eventos del Hervor (Lúpulos + Clarificante)
  const boilEvents = useMemo(() => {
    const events = [];

    recipe.hops.forEach((h, idx) => {
      if (h.use === 'first_wort') {
        events.push({
          id: `hop-${h.uid || idx}`,
          kind: 'hop',
          label: `${h.weightG} g ${h.name}`,
          sublabel: `First Wort Hop (${h.alphaAcid}% AA) — Al iniciar el hervor`,
          triggerAtRemainingSec: boilTotalSec,
          displayMin: `${recipe.boilTimeMin}m (FWH)`,
        });
      } else if (h.use === 'boil') {
        const min = Math.min(recipe.boilTimeMin, Math.max(0, Number(h.timeMin) || 0));
        events.push({
          id: `hop-${h.uid || idx}`,
          kind: 'hop',
          label: `${h.weightG} g ${h.name}`,
          sublabel: `Adición en hervor (${h.alphaAcid}% AA)`,
          triggerAtRemainingSec: min * 60,
          displayMin: `${min} min`,
        });
      }
    });

    if (recipe.boilTimeMin >= 15) {
      events.push({
        id: 'fining-whirlfloc',
        kind: 'fining',
        label: 'Clarificante / Nutriente',
        sublabel: activeStyle.process.finingNote,
        triggerAtRemainingSec: 15 * 60,
        displayMin: '15 min',
      });
    }

    // Ordenar del inicio del hervor (más tiempo restante) al final (0 min)
    return events.sort((a, b) => b.triggerAtRemainingSec - a.triggerAtRemainingSec);
  }, [recipe.hops, recipe.boilTimeMin, boilTotalSec, activeStyle.process.finingNote]);

  // Intervalo Mash Timer
  useEffect(() => {
    if (!mashRunning) return;
    const id = setInterval(() => {
      setMashRemainingSec((prev) => {
        if (prev <= 1) {
          setMashRunning(false);
          if (soundEnabled) playPhaseCompleteSound();
          setActiveAlert({
            title: mashPhase === 'mash' ? '¡Maceración Completada!' : '¡Mash-Out Completado!',
            detail:
              mashPhase === 'mash'
                ? `Subir temperatura a ${activeStyle.process.mashOutTempC}°C para Mash-Out (${activeStyle.process.mashOutMin} min).`
                : 'Proceder al lavado (Sparge) y recolección en olla de hervor.',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [mashRunning, mashPhase, soundEnabled, activeStyle.process]);

  // Intervalo Boil Timer + detección de disparos de lúpulo
  useEffect(() => {
    if (!boilRunning) return;
    const id = setInterval(() => {
      setBoilRemainingSec((prev) => {
        const next = Math.max(0, prev - 1);

        // Revisar si algún evento cruzó su punto de disparo
        boilEvents.forEach((ev) => {
          if (!triggeredEventsRef.current[ev.id] && next <= ev.triggerAtRemainingSec) {
            triggeredEventsRef.current[ev.id] = true;
            if (soundEnabled) playHopAlertSound();
            setActiveAlert({
              title: `¡Adición de Hervor (${ev.displayMin})!`,
              detail: `${ev.label} — ${ev.sublabel}`,
              eventId: ev.id,
            });
          }
        });

        if (next === 0) {
          setBoilRunning(false);
          if (soundEnabled) playPhaseCompleteSound();
          setActiveAlert({
            title: '¡Fin del Hervor (00:00)!',
            detail: 'Apagar fuego, iniciar Whirlpool / Hopstand o enfriamiento rápido.',
          });
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [boilRunning, boilEvents, soundEnabled]);

  // Intervalo Whirlpool Timer
  useEffect(() => {
    if (!wpRunning) return;
    const id = setInterval(() => {
      setWpRemainingSec((prev) => {
        if (prev <= 1) {
          setWpRunning(false);
          if (soundEnabled) playPhaseCompleteSound();
          setActiveAlert({
            title: '¡Whirlpool Completado!',
            detail: `Enfriar mosto a ${activeStyle.yeast.optimalTempC}°C e inocular levadura.`,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [wpRunning, soundEnabled, activeStyle.yeast.optimalTempC]);

  const confirmEvent = (eventId) => {
    setConfirmedEvents((prev) => ({ ...prev, [eventId]: true }));
    if (activeAlert?.eventId === eventId) {
      setActiveAlert(null);
    }
  };

  const jumpBoilToNextEvent = () => {
    const pending = boilEvents.find(
      (ev) => !confirmedEvents[ev.id] && ev.triggerAtRemainingSec < boilRemainingSec
    );
    if (!pending) return;
    // Posicionar 3 segundos antes del siguiente evento para probar o ejecutar rápido
    const targetSec = Math.max(0, pending.triggerAtRemainingSec + 3);
    setBoilRemainingSec(targetSec);
  };

  const whirlpoolHops = recipe.hops.filter((h) => h.use === 'whirlpool');

  return (
    <div className="space-y-6">
      {/* Banner Header del Modo Día de Cocción */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/30 border border-amber-500/35 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
            <Timer className="w-4 h-4 animate-pulse" />
            Modo Día de Cocción en Vivo
          </div>
          <h2 className="text-xl font-extrabold text-slate-50 mt-0.5">
            {recipe.recipeName} · {recipe.batchSizeL} L ({gristMetrics.totalKg.toFixed(2)} kg)
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Empaste: <strong className="font-mono text-amber-300">{waterVolumes.mashWaterL.toFixed(1)} L @ {waterVolumes.strikeTempC.toFixed(1)}°C</strong> ·
            Lavado: <strong className="font-mono text-sky-300">{waterVolumes.spargeWaterL.toFixed(1)} L</strong> ·
            Pre-hervor: <strong className="font-mono text-emerald-300">{waterVolumes.preBoilVolumeL.toFixed(1)} L</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => playHopAlertSound()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 cursor-pointer"
          >
            <BellRing className="w-3.5 h-3.5" />
            Probar Alerta Sonora
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              soundEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-950 border-slate-700 text-slate-400'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {soundEnabled ? 'Alertas: ON' : 'Silenciado'}
          </button>
        </div>
      </div>

      {/* Banner de Alerta Activa */}
      {activeAlert && (
        <div className="rounded-2xl bg-amber-500/20 border-2 border-amber-400 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-amber-500/15 animate-pulse">
          <div className="flex items-start gap-3">
            <BellRing className="w-6 h-6 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-extrabold text-amber-200">{activeAlert.title}</div>
              <div className="text-xs text-slate-100 mt-0.5">{activeAlert.detail}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeAlert.eventId && (
              <button
                type="button"
                onClick={() => confirmEvent(activeAlert.eventId)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Confirmar Adición
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveAlert(null)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Grid de Cronómetros Principales: Maceración & Whirlpool + Hervor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Columna Izquierda: Mash + Whirlpool */}
        <div className="lg:col-span-5 space-y-6">
          {/* Mash Timer */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Thermometer className="w-4 h-4" />
                {mashPhase === 'mash'
                  ? `Maceración @ ${recipe.mashTempC}°C`
                  : `Mash-Out @ ${activeStyle.process.mashOutTempC}°C`}
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMashRunning(false);
                    setMashPhase('mash');
                    setMashRemainingSec((activeStyle.process.mashTimeMin || 60) * 60);
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                    mashPhase === 'mash' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Mash
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMashRunning(false);
                    setMashPhase('mashout');
                    setMashRemainingSec((activeStyle.process.mashOutMin || 10) * 60);
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                    mashPhase === 'mashout' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Mash-Out
                </button>
              </div>
            </div>

            <div className="text-center py-2">
              <div className="font-mono text-5xl font-extrabold tracking-tight text-slate-50">
                {formatClock(mashRemainingSec)}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setMashRunning((r) => !r)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  mashRunning
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                {mashRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {mashRunning ? 'Pausar' : 'Iniciar Mash'}
              </button>
              <button
                type="button"
                onClick={() => setMashRemainingSec((s) => s + 300)}
                className="px-2.5 py-2 rounded-xl text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                +5m
              </button>
              <button
                type="button"
                onClick={() => {
                  setMashRunning(false);
                  setMashRemainingSec(
                    mashPhase === 'mash'
                      ? (activeStyle.process.mashTimeMin || 60) * 60
                      : (activeStyle.process.mashOutMin || 10) * 60
                  );
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Reiniciar"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Whirlpool Timer */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400">
                <Sparkles className="w-4 h-4" />
                Whirlpool / Hopstand
              </div>
              <span className="font-mono text-xs text-slate-400">
                {whirlpoolHops.length
                  ? `${whirlpoolHops.reduce((a, h) => a + h.weightG, 0)} g @ ${
                      whirlpoolHops[0].whirlpoolTempC || 82
                    }°C`
                  : 'Reposo post-hervor'}
              </span>
            </div>

            <div className="text-center py-1">
              <div className="font-mono text-4xl font-extrabold text-slate-50">
                {formatClock(wpRemainingSec)}
              </div>
            </div>

            {whirlpoolHops.length > 0 && (
              <div className="space-y-1.5 text-xs">
                {whirlpoolHops.map((h, i) => (
                  <div
                    key={h.uid || i}
                    className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800"
                  >
                    <span className="font-semibold text-orange-300">
                      {h.weightG} g {h.name}
                    </span>
                    <span className="font-mono text-slate-400">
                      {h.timeMin} min @ {h.whirlpoolTempC || 82}°C
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setWpRunning((r) => !r)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  wpRunning
                    ? 'bg-orange-500/20 text-orange-300 border border-orange-500/50'
                    : 'bg-orange-500 hover:bg-orange-400 text-slate-950'
                }`}
              >
                {wpRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {wpRunning ? 'Pausar' : 'Iniciar Whirlpool'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setWpRunning(false);
                  setWpRemainingSec(maxWpMin * 60);
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Reiniciar"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Cronómetro Maestro de Hervor + Adiciones de Lúpulo */}
        <div className="lg:col-span-7 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <Flame className="w-4 h-4" />
                Cronómetro de Hervor y Adiciones de Lúpulo
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Duración total: <span className="font-mono text-slate-200">{recipe.boilTimeMin} min</span>
              </div>
            </div>

            <div className="font-mono text-5xl font-extrabold text-amber-300 tracking-tight">
              {formatClock(boilRemainingSec)}
            </div>
          </div>

          {/* Controles del Hervor */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBoilRunning((r) => !r)}
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                boilRunning
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
              }`}
            >
              {boilRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {boilRunning ? 'Pausar Hervor' : 'Iniciar Hervor'}
            </button>

            <button
              type="button"
              onClick={() => setBoilRemainingSec((s) => Math.max(0, s - 60))}
              className="px-3 py-2 rounded-xl text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Adelantar 1 minuto"
            >
              -1 min
            </button>
            <button
              type="button"
              onClick={() => setBoilRemainingSec((s) => Math.min(boilTotalSec, s + 60))}
              className="px-3 py-2 rounded-xl text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Añadir 1 minuto"
            >
              +1 min
            </button>
            <button
              type="button"
              onClick={jumpBoilToNextEvent}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 cursor-pointer"
              title="Saltar 3s antes de la próxima adición"
            >
              <FastForward className="w-3.5 h-3.5" />
              Próx. Adición
            </button>
            <button
              type="button"
              onClick={() => {
                setBoilRunning(false);
                setBoilRemainingSec(boilTotalSec);
                setConfirmedEvents({});
                triggeredEventsRef.current = {};
                setActiveAlert(null);
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              title="Reiniciar hervor"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Lista Cronológica de Adiciones */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Cola de Adiciones en Hervor ({boilEvents.length})
            </div>

            {boilEvents.map((ev) => {
              const secUntil = boilRemainingSec - ev.triggerAtRemainingSec;
              const isConfirmed = !!confirmedEvents[ev.id];
              const isDue = !isConfirmed && secUntil <= 0;

              return (
                <div
                  key={ev.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border transition-all ${
                    isConfirmed
                      ? 'bg-emerald-500/10 border-emerald-500/35 opacity-70'
                      : isDue
                      ? 'bg-amber-500/20 border-amber-400 shadow-md shadow-amber-500/10'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`px-2 py-1 rounded-lg font-mono text-xs font-bold shrink-0 ${
                        isDue
                          ? 'bg-amber-400 text-slate-950'
                          : isConfirmed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-amber-300'
                      }`}
                    >
                      @ {ev.displayMin}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                        {ev.kind === 'hop' && <Hop className="w-3.5 h-3.5 text-emerald-400" />}
                        {ev.label}
                      </div>
                      <div className="text-xs text-slate-400">{ev.sublabel}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-end sm:self-center">
                    {isConfirmed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Añadido
                      </span>
                    ) : isDue ? (
                      <button
                        type="button"
                        onClick={() => confirmEvent(ev.id)}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        ¡AÑADIR AHORA! (Confirmar)
                      </button>
                    ) : (
                      <span className="font-mono text-xs text-slate-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                        en {formatClock(secUntil)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
