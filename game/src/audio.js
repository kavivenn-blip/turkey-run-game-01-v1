// Sound, synthesised with WebAudio: no audio files, no network.
// Every sound is a few oscillators; the game stays silent until the player
// has interacted once, which is also what browsers require.
let audioContext = null;

function context() {
  if (audioContext) return audioContext;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    audioContext = new Audio();
  } catch {
    return null;
  }
  return audioContext;
}

export function unlockAudio() {
  const ctx = context();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function tone(freq, seconds, type, gain, when = 0, slideTo = null) {
  const ctx = context();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const amp = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    oscillator.connect(amp);
    amp.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

// A gobble: three quick descending clucks.
export function playGobble() {
  tone(320, 0.09, 'square', 0.08, 0, 180);
  tone(280, 0.09, 'square', 0.08, 0.1, 160);
  tone(240, 0.12, 'square', 0.08, 0.2, 140);
}

export function playPickup() {
  tone(660, 0.08, 'sine', 0.1, 0, 990);
}

export function playHit() {
  tone(160, 0.25, 'sawtooth', 0.14, 0, 60);
}

export function playSpotted() {
  tone(880, 0.12, 'square', 0.1, 0, 880);
  tone(880, 0.12, 'square', 0.1, 0.14, 880);
}

export function playZone() {
  tone(523, 0.12, 'triangle', 0.1, 0);
  tone(659, 0.16, 'triangle', 0.1, 0.12);
}

export function playEscaped() {
  [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.12, i * 0.13));
}

export function playCaught() {
  tone(220, 0.4, 'sawtooth', 0.12, 0, 55);
}
