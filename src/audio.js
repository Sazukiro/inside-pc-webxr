// Простой синтезатор звуковых сигналов на Web Audio API.
let ctx = null;

function ensureContext() {
  if (ctx) return ctx;
  // Не создаём AudioContext до первого жеста пользователя: иначе браузер
  // выдаёт предупреждение autoplay, а в демо-режиме звук всё равно не нужен.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch (e) {
    ctx = null;
  }
  return ctx;
}

function blip(freq, start, duration, type = 'sine', gainValue = 0.06, endFreq = null) {
  const c = ensureContext();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + start);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), c.currentTime + start + duration);
  }
  gain.gain.setValueAtTime(0.0001, c.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(gainValue, c.currentTime + start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + duration);
  osc.connect(gain).connect(c.destination);
  osc.start(c.currentTime + start);
  osc.stop(c.currentTime + start + duration + 0.02);
}

// name: click | select | success | error | rotate | start
export function playSound(name) {
  try {
    switch (name) {
      case 'click':
        blip(520, 0, 0.06, 'triangle', 0.045);
        break;
      case 'select':
        blip(660, 0, 0.07, 'sine', 0.05);
        blip(880, 0.05, 0.06, 'sine', 0.03);
        break;
      case 'rotate':
        blip(300, 0, 0.025, 'sine', 0.018);
        break;
      case 'grab':
        blip(440, 0, 0.06, 'triangle', 0.04);
        blip(620, 0.045, 0.07, 'sine', 0.035);
        break;
      case 'drop':
        blip(520, 0, 0.05, 'triangle', 0.05);
        blip(760, 0.04, 0.1, 'sine', 0.045);
        break;
      case 'post':
        blip(880, 0, 0.2, 'square', 0.04);
        break;
      case 'success':
        blip(660, 0, 0.09, 'sine', 0.055);
        blip(880, 0.08, 0.09, 'sine', 0.055);
        blip(1100, 0.16, 0.16, 'sine', 0.06);
        break;
      case 'error':
        blip(190, 0, 0.18, 'sawtooth', 0.05, 120);
        blip(150, 0.16, 0.16, 'triangle', 0.035, 100);
        break;
      case 'start':
        blip(392, 0, 0.12, 'sine', 0.045);
        blip(523, 0.1, 0.12, 'sine', 0.045);
        blip(659, 0.2, 0.2, 'sine', 0.05);
        break;
      default:
        break;
    }
  } catch (e) {
    // Звук — необязательная функция; ошибки синтеза не должны ломать сцену.
  }
}
