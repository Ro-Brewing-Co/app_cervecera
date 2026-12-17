/**
 * Sintetizador de alertas sonoras usando Web Audio API (sin dependencias externas).
 * Funciona completamente en el cliente y offline.
 */

let sharedCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(ctx, freq, startOffset, duration, type = 'sine', peakGain = 0.18) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Alerta clara de dos/tres tonos para adición de lúpulo durante el hervor
 */
export function playHopAlertSound() {
  const ctx = getAudioContext();
  if (!ctx) return false;
  playTone(ctx, 784, 0, 0.18, 'triangle', 0.22); // G5
  playTone(ctx, 1046.5, 0.18, 0.24, 'triangle', 0.25); // C6
  playTone(ctx, 1318.5, 0.42, 0.35, 'sine', 0.22); // E6
  return true;
}

/**
 * Fanfarria corta al finalizar una etapa (Maceración o Hervor completo)
 */
export function playPhaseCompleteSound() {
  const ctx = getAudioContext();
  if (!ctx) return false;
  playTone(ctx, 523.25, 0, 0.16, 'sine', 0.2); // C5
  playTone(ctx, 659.25, 0.16, 0.16, 'sine', 0.2); // E5
  playTone(ctx, 783.99, 0.32, 0.18, 'sine', 0.22); // G5
  playTone(ctx, 1046.5, 0.5, 0.45, 'triangle', 0.24); // C6
  return true;
}
