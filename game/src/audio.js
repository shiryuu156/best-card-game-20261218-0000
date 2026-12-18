// EMBER COURT — sound: tiny synthesized blips through WebAudio, no assets and
// no network. Created lazily on the first user gesture, so autoplay rules never
// bite. Mute is a plain flag the top bar shows.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }

export function toggleMuted() {
  muted = !muted;
  return muted;
}

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = AC ? new AC() : null;
  } catch {
    ctx = null;
  }
  return ctx;
}

function blip(freq, dur, type, gain) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export const sfx = {
  play() { blip(520, 0.09, 'triangle', 0.12); blip(780, 0.12, 'triangle', 0.08); },
  hit() { blip(180, 0.16, 'sawtooth', 0.14); blip(90, 0.2, 'square', 0.08); },
  heal() { blip(660, 0.14, 'sine', 0.1); blip(880, 0.18, 'sine', 0.08); },
  block() { blip(300, 0.1, 'square', 0.06); },
  turn() { blip(440, 0.08, 'triangle', 0.07); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.1), i * 110)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.26, 'sawtooth', 0.07), i * 130)); },
};
