// Synthesized WebAudio SFX — no audio files, no network.
let ctx = null, muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'square', vol = 0.08, slide = 0, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export function sfx(name) {
  if (muted) return;
  switch (name) {
    case 'count': tone(440, 0.16, 'square', 0.09); break;
    case 'go': tone(880, 0.42, 'square', 0.11); tone(1320, 0.42, 'triangle', 0.07, 0, 0.02); break;
    case 'pickup': tone(740, 0.1, 'triangle', 0.1); tone(1180, 0.16, 'triangle', 0.1, 0, 0.08); break;
    case 'boost': case 'pad': tone(220, 0.4, 'sawtooth', 0.07, 660); break;
    case 'drift': tone(520, 0.3, 'sawtooth', 0.06, 520); break;
    case 'spur': [660, 880, 1100, 1460].forEach((f, i) => tone(f, 0.16, 'triangle', 0.09, 0, i * 0.07)); break;
    case 'shield': tone(980, 0.3, 'sine', 0.1, -320); break;
    case 'block': tone(1200, 0.18, 'sine', 0.1, -500); break;
    case 'drop': tone(300, 0.16, 'triangle', 0.08, -140); break;
    case 'devil': tone(180, 0.5, 'sawtooth', 0.06, 420); break;
    case 'magnet': tone(340, 0.45, 'sine', 0.1, 760); break;
    case 'spin': tone(700, 0.55, 'square', 0.08, -560); break;
    case 'bump': tone(120, 0.12, 'square', 0.09, -50); break;
    case 'lap': tone(784, 0.14, 'triangle', 0.1); tone(1046, 0.2, 'triangle', 0.1, 0, 0.12); break;
    case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, 0, i * 0.13)); break;
    case 'lose': [440, 392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, 0, i * 0.15)); break;
    case 'click': tone(660, 0.07, 'triangle', 0.07); break;
  }
}
