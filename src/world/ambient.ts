/**
 * 简易氛围音床（R6）：非常轻的持续音，可静音。
 * 仅在用户手势后启动，避免浏览器自动播放拦截。
 * 安静时段（R22）会压低环境音与交互音量。
 */
let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let osc: OscillatorNode | null = null;
let started = false;
let muted = false;
let quietHours = false;
let lastKind: "night" | "dawn" | "day" = "night";

function quietScale(): number {
  return quietHours ? 0.28 : 1;
}

function baseAmbientVol(kind: "night" | "dawn" | "day"): number {
  const vol = kind === "day" ? 0.01 : kind === "dawn" ? 0.014 : 0.012;
  return vol * quietScale();
}

function applyAmbientGain(): void {
  if (!gain || !ctx || muted) return;
  gain.gain.linearRampToValueAtTime(baseAmbientVol(lastKind), ctx.currentTime + 0.25);
}

export function ensureAmbient(): void {
  if (typeof window === "undefined" || started) return;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  gain = ctx.createGain();
  gain.gain.value = baseAmbientVol(lastKind);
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
  lastKind = kind;
  if (!ctx || !osc || !gain || muted) return;
  void ctx.resume();
  const now = ctx.currentTime;
  const freq = kind === "day" ? 164 : kind === "dawn" ? 138 : 110;
  osc.frequency.linearRampToValueAtTime(freq, now + 0.6);
  gain.gain.linearRampToValueAtTime(baseAmbientVol(kind), now + 0.4);
}

export function muteAmbient(): void {
  if (!gain || !ctx) return;
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem("lunara.muted", next ? "1" : "0");
  }
  if (muted) muteAmbient();
  else applyAmbientGain();
}

export function loadMuted(): boolean {
  if (typeof window === "undefined") return false;
  muted = window.localStorage.getItem("lunara.muted") === "1";
  return muted;
}

export function setQuietHours(on: boolean): void {
  quietHours = on;
  if (!muted) applyAmbientGain();
}

export function loadQuietHours(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem("lunara.parent.v1");
    if (raw) quietHours = !!JSON.parse(raw).quiet;
  } catch {
    quietHours = false;
  }
  return quietHours;
}

export function isQuietHours(): boolean {
  return quietHours;
}

function gatedPlay(fn: () => void): void {
  if (muted) return;
  fn();
}

function sfxPeak(base: number): number {
  return Math.max(0.0001, base * quietScale());
}

/** 短促开花音（因果反馈） */
export function playBloomChime(): void {
  gatedPlay(() => {
    ensureAmbient();
    if (!ctx || muted) return;
    void ctx.resume();
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(520, now);
    o.frequency.exponentialRampToValueAtTime(780, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(sfxPeak(0.05), now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.4);
  });
}

const NOTE_FREQ = [262, 294, 330, 392, 440] as const;

export function playMelodyNote(index: number): void {
  gatedPlay(() => {
    ensureAmbient();
    if (!ctx || muted) return;
    void ctx.resume();
    const now = ctx.currentTime;
    const freq = NOTE_FREQ[((index % NOTE_FREQ.length) + NOTE_FREQ.length) % NOTE_FREQ.length];
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(sfxPeak(0.07), now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.6);
  });
}

export function playSoftWhoosh(): void {
  gatedPlay(() => {
    ensureAmbient();
    if (!ctx || muted) return;
    void ctx.resume();
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(220, now);
    o.frequency.exponentialRampToValueAtTime(90, now + 0.5);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(sfxPeak(0.03), now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.6);
  });
}
