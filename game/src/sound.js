// Double Take Harbor · 双生港湾 — tiny synthesized sound effects.
// No audio files: every blip is an oscillator envelope. The context is created
// lazily on the first user gesture so browsers never block it.

let ctx = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.16) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0, 0.08, 'triangle', 0.1); },
  find(combo = 1) {
    const base = 660 * Math.pow(1.059, Math.min(combo - 1, 8));
    tone(base, 0, 0.14, 'sine', 0.18);
    tone(base * 1.5, 0.07, 0.2, 'sine', 0.18);
  },
  miss() { tone(160, 0, 0.22, 'sawtooth', 0.07); },
  hint() { tone(1180, 0, 0.16, 'sine', 0.12); tone(1560, 0.09, 0.22, 'sine', 0.1); },
  clear() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.32, 'triangle', 0.16)); },
  victory() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.4, 'triangle', 0.16)); },
};
