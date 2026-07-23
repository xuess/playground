/**
 * 简易氛围音床（R6）：非常轻的持续音，可静音。
 * 仅在用户手势后启动，避免浏览器自动播放拦截。
 */
let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let osc: OscillatorNode | null = null;
let started = false;

export function ensureAmbient(): void {
  if (typeof window === "undefined" || started) return;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  gain = ctx.createGain();
  gain.gain.value = 0.012;
  osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = 110;
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.08;
  lfoGain.gain.value = 8;
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  lfo.start();
  started = true;
}

export function setAmbientForAtmosphere(kind: "night" | "dawn" | "day"): void {
  if (!ctx || !osc || !gain) return;
  void ctx.resume();
  const now = ctx.currentTime;
  const freq = kind === "day" ? 164 : kind === "dawn" ? 138 : 110;
  const vol = kind === "day" ? 0.01 : kind === "dawn" ? 0.014 : 0.012;
  osc.frequency.linearRampToValueAtTime(freq, now + 0.6);
  gain.gain.linearRampToValueAtTime(vol, now + 0.4);
}

export function muteAmbient(): void {
  if (!gain || !ctx) return;
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
}
