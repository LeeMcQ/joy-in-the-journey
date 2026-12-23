/** Optional tap sounds (Web Audio, off by default) and vibration. */

let ctx: AudioContext | null = null;
let enabled = false;

export const isSoundEnabled = () => enabled;
export const setSoundEnabled = (on: boolean) => { enabled = on; };

function tone(freq: number, seconds: number, volume: number, delay = 0, type: OscillatorType = "sine") {
  if (!enabled) return;
  try { ctx ??= new AudioContext(); } catch { return; }
  if (ctx.state === "suspended") void ctx.resume(); // iOS needs this after a tap
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(gain).connect(ctx.destination);
  const start = ctx.currentTime + delay;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.start(start);
  osc.stop(start + seconds + 0.01);
}

const buzz = (pattern: number | number[]) => { navigator.vibrate?.(pattern); };

export function feedbackTap() { tone(300, 0.04, 0.05, 0, "triangle"); buzz(10); }
export function feedbackSave() { tone(659, 0.15, 0.075); tone(784, 0.2, 0.06, 0.08); buzz(10); }
export function feedbackBookmark() { tone(880, 0.12, 0.06, 0, "triangle"); buzz(10); }
export function feedbackHighlight() { tone(1200, 0.06, 0.045); buzz(10); }
export function feedbackScripture() { tone(523, 0.5, 0.045); buzz(10); }
export function feedbackComplete() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 0.09, i * 0.15));
  buzz([15, 50, 15]);
}
