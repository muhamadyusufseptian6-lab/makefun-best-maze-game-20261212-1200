// audio.js — harbour sounds made from oscillators: drips, brass, a distant bell.
let ctx = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}
export const isMuted = () => muted;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const audio = ensureContext();
  if (!audio || muted) return;
  const t0 = audio.currentTime + at;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playSound(name) {
  if (muted) return;
  try {
    if (name === 'step') tone(190, 0, 0.05, 'triangle', 0.03);
    else if (name === 'bump') tone(90, 0, 0.09, 'square', 0.05);
    else if (name === 'key') { tone(880, 0, 0.12, 'triangle', 0.12); tone(1318, 0.09, 0.18, 'triangle', 0.12); }
    else if (name === 'gate') { tone(140, 0, 0.35, 'sawtooth', 0.06, 70); tone(523, 0.22, 0.2, 'triangle', 0.1); }
    else if (name === 'locked') { tone(220, 0, 0.08, 'square', 0.07); tone(185, 0.1, 0.1, 'square', 0.07); }
    else if (name === 'chest') [523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.16, 'triangle', 0.11));
    else if (name === 'flask') tone(440, 0, 0.16, 'sine', 0.1, 660);
    else if (name === 'compass') [784, 988].forEach((f, i) => tone(f, i * 0.09, 0.15, 'sine', 0.1));
    else if (name === 'sluice') tone(300, 0, 0.4, 'sine', 0.12, 900);
    else if (name === 'silt') tone(160, 0, 0.22, 'sine', 0.09, 80);
    else if (name === 'hound') { tone(392, 0, 0.14, 'sawtooth', 0.09, 311); tone(311, 0.14, 0.2, 'sawtooth', 0.09, 233); }
    else if (name === 'win') [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.12));
    else if (name === 'drown') tone(330, 0, 0.9, 'sine', 0.12, 82);
  } catch (err) {
    // A silent harbour is fine; never let audio break the chart.
  }
}
