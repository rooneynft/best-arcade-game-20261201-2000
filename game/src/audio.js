// Tiny synthesised sound effects: no audio files, everything is an oscillator through
// WebAudio, created lazily on the first user gesture so browsers allow it. In shot mode
// (screenshots) nothing ever initialises it, so a headless run stays silent.
let context = null;
let muted = false;

function ensure() {
  if (context !== null) return context;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  } catch {
    return null;
  }
  return context;
}

function blip(freqA, freqB, seconds, type, gain) {
  const ctx = ensure();
  if (ctx === null || muted) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), ctx.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds + 0.02);
  } catch {
    // Sound is garnish: a failure here never breaks the game.
  }
}

export function unlockAudio() {
  ensure();
}

export function soundCoin(combo) {
  const base = 660 + Math.min(combo, 5) * 90;
  blip(base, base * 1.6, 0.12, 'sine', 0.12);
}

export function soundPower() {
  blip(420, 940, 0.22, 'triangle', 0.14);
}

export function soundHit() {
  blip(220, 55, 0.3, 'sawtooth', 0.2);
}

export function soundWave() {
  blip(520, 780, 0.18, 'triangle', 0.1);
  setTimeout(() => blip(780, 1040, 0.18, 'triangle', 0.1), 120);
}

export function soundOver() {
  blip(392, 392, 0.22, 'triangle', 0.14);
  setTimeout(() => blip(311, 311, 0.22, 'triangle', 0.14), 200);
  setTimeout(() => blip(233, 180, 0.4, 'triangle', 0.14), 400);
}

export function setMuted(value) {
  muted = value;
}
