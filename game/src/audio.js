// WebAudio synth: pentatonic card chimes that rise with the spectrum chain.
let ctx = null;
let muted = false;
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.16, type = 'sine', gain = 0.12, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}
export function toggleMute() { muted = !muted; return muted; }
export function unlockAudio() { ensure(); }
export function isMuted() { return muted; }
export const sfx = {
  card(chain = 0) { tone(SCALE[Math.min(chain, SCALE.length - 1)], 0.18, 'triangle', 0.14); },
  hit() { tone(160, 0.12, 'square', 0.08); tone(90, 0.16, 'sine', 0.14); },
  block() { tone(340, 0.1, 'triangle', 0.1); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.07); },
  coin() { tone(1318, 0.1, 'sine', 0.1); tone(1760, 0.16, 'sine', 0.1, 0.07); },
  reward() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.09)); },
  burst() { SCALE.forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, i * 0.06)); },
  turn() { tone(440, 0.1, 'sine', 0.07); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.14, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.12, i * 0.18)); },
  click() { tone(700, 0.05, 'sine', 0.05); },
};
