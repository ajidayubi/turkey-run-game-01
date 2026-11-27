// Gobble Getaway — tiny WebAudio synth, no sound files. Everything is an
// oscillator blip so the game ships zero audio assets and stays offline.
// The context is created lazily on the first user gesture (browsers block
// audio before that); in a headless shot run it simply never starts.
export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
  } catch {
    return null;
  }
  return audio.ctx;
}

function blip(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch { /* audio is cosmetic; never break the game */ }
}

export function playEvent(audio, name) {
  if (name === 'jump') blip(audio, 300, 0.18, 'sine', 0.12, 620);
  else if (name === 'pickup') blip(audio, 880, 0.12, 'triangle', 0.12, 1320);
  else if (name === 'feather') {
    blip(audio, 660, 0.1, 'triangle', 0.12, 990);
    setTimeout(() => blip(audio, 990, 0.14, 'triangle', 0.12, 1480), 90);
  } else if (name === 'hit') blip(audio, 140, 0.25, 'sawtooth', 0.16, 60);
  else if (name === 'gobble') {
    // A gobble: four quick low honks.
    [0, 110, 220, 330].forEach((d, i) => {
      setTimeout(() => blip(audio, i % 2 ? 220 : 180, 0.09, 'square', 0.08), d);
    });
  }
}
