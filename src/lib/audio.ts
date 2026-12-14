import { readStorage, writeStorage } from './storage'

// A tiny procedural music box. No audio files, no autoplay, no ads.
type NoteOptions = {
  duration?: number
  volume?: number
  type?: OscillatorType
  attack?: number
  release?: number
  pan?: number
  detune?: number
  delay?: number
  send?: number
}

const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
const DREAM_SCALE = [0, 2, 4, 7, 9, 12, 16, 19, 21, 24]

function midiToFreq(midi: number) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

class DreamAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicBus: GainNode | null = null
  private fxBus: GainNode | null = null
  private reverb: ConvolverNode | null = null
  private ambientTimer: number | null = null
  private arpTimer: number | null = null
  private step = 0
  private started = false
  private ambientWanted = false
  private visibilityBound = false
  private lastPaint = 0
  muted = false

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = readStorage('dreamland-muted') === 'true'
    }
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return this.ctx
    }
    if (typeof window === 'undefined') return null
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    let ctx: AudioContext
    try {
      ctx = new Ctor()
    } catch {
      // Some embedded browsers expose AudioContext but refuse to start it.
      return null
    }
    this.ctx = ctx

    try {
      this.master = ctx.createGain()
      this.master.gain.value = this.muted ? 0 : 0.9
      this.master.connect(ctx.destination)

      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -16
      compressor.knee.value = 18
      compressor.ratio.value = 4
      compressor.attack.value = 0.01
      compressor.release.value = 0.25
      compressor.connect(this.master)

      this.fxBus = ctx.createGain()
      this.fxBus.gain.value = 0.8
      this.fxBus.connect(compressor)

      this.musicBus = ctx.createGain()
      this.musicBus.gain.value = 0.5
      this.musicBus.connect(compressor)

      // A soft, generated hall for all those tiny bells.
      const seconds = 2.4
      const buffer = ctx.createBuffer(2, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
      for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel)
        for (let i = 0; i < data.length; i++) {
          const decay = Math.pow(1 - i / data.length, 2.8)
          data[i] = (Math.random() * 2 - 1) * decay * (channel === 0 ? 1 : 0.8)
        }
      }
      const convolver = ctx.createConvolver()
      convolver.buffer = buffer
      this.reverb = convolver
      const wet = ctx.createGain()
      wet.gain.value = 0.3
      convolver.connect(wet)
      wet.connect(compressor)
      return ctx
    } catch {
      // Leave the game completely playable with silent magic.
      this.ctx = null
      this.master = null
      this.fxBus = null
      this.musicBus = null
      this.reverb = null
      try {
        void ctx.close()
      } catch {
        // Nothing else to clean up.
      }
      return null
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted
    writeStorage('dreamland-muted', String(muted))
    if (this.master && this.ctx && this.ctx.state !== 'closed') {
      const t = this.ctx.currentTime
      this.master.gain.cancelScheduledValues(t)
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, t, 0.06)
    }
    // Don't keep scheduling silent notes while muted: it saves battery on
    // phones, and keeps the music box clean when it comes back.
    if (muted) {
      this.clearAmbientTimers()
    } else if (this.ambientWanted && !(typeof document !== 'undefined' && document.hidden)) {
      this.startAmbientTimers()
    }
  }

  private note(midi: number, opts: NoteOptions = {}) {
    if (!this.ctx || !this.fxBus || this.ctx.state === 'closed') return
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    const {
      duration = 0.45,
      volume = 0.08,
      type = 'sine',
      attack = 0.01,
      release = 0.3,
      pan = 0,
      detune = 0,
      delay = 0,
      send = 0.35,
    } = opts

    const t = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.value = midiToFreq(midi)
    osc.detune.value = detune
    const panner = this.ctx.createStereoPanner()
    panner.pan.value = Math.max(-1, Math.min(1, pan))
    osc.connect(gain)
    gain.connect(panner)
    panner.connect(this.fxBus)
    if (this.reverb) {
      const sendGain = this.ctx.createGain()
      sendGain.gain.value = send
      panner.connect(sendGain)
      sendGain.connect(this.reverb)
    }
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + release)
    osc.start(t)
    osc.stop(t + duration + release + 0.04)
  }

  private sparkle(midis: number[], opts: NoteOptions = {}) {
    midis.forEach((midi, i) => {
      this.note(midi, {
        delay: i * 0.055,
        volume: opts.volume ?? 0.035,
        duration: 0.35,
        type: 'triangle',
        send: 0.5,
        pan: (i % 2 === 0 ? -1 : 1) * 0.18,
        ...opts,
      })
    })
  }

  private noiseSweep(from: number, to: number, duration: number, volume = 0.06) {
    if (!this.ctx || !this.fxBus || this.ctx.state === 'closed') return
    const ctx = this.ctx
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.8
    const gain = ctx.createGain()
    const t = ctx.currentTime
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, to), t + duration)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.06)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    source.connect(filter)
    filter.connect(gain)
    gain.connect(this.fxBus)
    source.start(t)
    source.stop(t + duration)
  }

  startAmbient() {
    this.init()
    if (!this.ctx) return
    this.ambientWanted = true
    this.bindVisibility()
    if (document.hidden) return
    this.startAmbientTimers()
  }

  stopAmbient() {
    this.ambientWanted = false
    this.clearAmbientTimers()
  }

  private bindVisibility() {
    if (this.visibilityBound || typeof document === 'undefined') return
    this.visibilityBound = true
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        // AudioContext time can freeze in a hidden tab while timers keep
        // firing. Stopping them avoids a stack of notes all landing at once
        // when the page comes back.
        this.clearAmbientTimers()
      } else if (this.ambientWanted && !this.muted) {
        this.startAmbientTimers()
      }
    })
  }

  private clearAmbientTimers() {
    if (this.ambientTimer !== null) window.clearInterval(this.ambientTimer)
    if (this.arpTimer !== null) window.clearInterval(this.arpTimer)
    this.ambientTimer = null
    this.arpTimer = null
    this.started = false
  }

  private startAmbientTimers() {
    if (!this.ctx || this.started) return
    this.started = true
    this.step = 0
    const chords = [
      [48, 55, 60, 64, 67],
      [45, 52, 57, 60, 64],
      [41, 48, 53, 57, 60],
      [43, 50, 55, 59, 62],
    ]
    let chordIndex = 0
    const playPad = () => {
      if (!this.ctx || !this.musicBus) return
      const chord = chords[chordIndex % chords.length]
      chordIndex++
      chord.forEach((midi, i) => {
        this.note(midi + 12, {
          volume: 0.012,
          duration: 4.8,
          type: i % 2 ? 'sine' : 'triangle',
          attack: 1.2,
          release: 2.4,
          send: 0.6,
          pan: (i - 2) * 0.2,
        })
      })
    }
    playPad()
    this.ambientTimer = window.setInterval(playPad, 5200)

    const arpPattern = [0, 2, 4, 2, 1, 3, 5, 3, 0, 2, 4, 7, 4, 2, 3, 1]
    this.arpTimer = window.setInterval(() => {
      if (!this.ctx) return
      if (Math.random() < 0.26) return
      const chordRoots = [60, 57, 53, 55]
      const root = chordRoots[Math.floor(this.step / 8) % chordRoots.length]
      const noteOffset = arpPattern[this.step % arpPattern.length]
      const midi = root + DREAM_SCALE[noteOffset % DREAM_SCALE.length]
      this.note(midi, {
        volume: 0.018,
        duration: 0.7,
        type: 'triangle',
        release: 1.2,
        send: 0.7,
        pan: Math.sin(this.step * 0.7) * 0.35,
      })
      this.step++
    }, 620)
  }

  uiClick() {
    this.note(76, { volume: 0.035, duration: 0.12, release: 0.12, type: 'triangle' })
  }

  uiBack() {
    this.note(67, { volume: 0.032, duration: 0.14, release: 0.18, type: 'sine' })
    this.note(60, { volume: 0.025, duration: 0.2, release: 0.22, delay: 0.08, type: 'sine' })
  }

  magicOpen() {
    this.sparkle([72, 76, 79, 84, 88], { volume: 0.032, duration: 0.3 })
    this.noiseSweep(500, 2400, 0.5, 0.018)
  }

  pop(index = 0, pan = 0) {
    const note = 60 + PENTATONIC[((index % PENTATONIC.length) + PENTATONIC.length) % PENTATONIC.length]
    this.note(note + 12, {
      volume: 0.07,
      duration: 0.18,
      release: 0.26,
      type: 'sine',
      pan,
      send: 0.3,
    })
    this.note(note + 24, {
      volume: 0.022,
      duration: 0.12,
      release: 0.18,
      type: 'triangle',
      pan,
      send: 0.4,
    })
  }

  bubble(index = 0, pan = 0) {
    const note = 64 + PENTATONIC[index % PENTATONIC.length]
    this.note(note, {
      volume: 0.065,
      duration: 0.22,
      release: 0.5,
      type: 'sine',
      pan,
      send: 0.55,
    })
    this.note(note + 12, {
      volume: 0.016,
      duration: 0.35,
      release: 0.5,
      type: 'triangle',
      pan,
      send: 0.4,
    })
  }

  sparkleTap(index = 0) {
    const notes = [84, 88, 91, 96]
    this.note(notes[index % notes.length], {
      volume: 0.035,
      duration: 0.28,
      release: 0.45,
      type: 'sine',
      send: 0.6,
    })
    this.note(notes[index % notes.length] - 12, {
      volume: 0.018,
      duration: 0.3,
      release: 0.4,
      type: 'triangle',
      send: 0.45,
    })
  }

  pet(kind = 0) {
    const notes = [
      [69, 72, 76],
      [67, 72, 74],
      [72, 76, 79],
    ][kind % 3]
    notes.forEach((midi, i) => {
      this.note(midi, { delay: i * 0.055, volume: 0.042, duration: 0.22, release: 0.3, type: 'sine' })
    })
    this.note(55 + kind * 2, { volume: 0.035, duration: 0.18, release: 0.22, type: 'triangle', send: 0.1 })
  }

  feed() {
    this.note(64, { volume: 0.06, duration: 0.1, release: 0.12, type: 'triangle' })
    this.note(68, { volume: 0.05, duration: 0.12, release: 0.18, delay: 0.09, type: 'triangle' })
    this.note(72, { volume: 0.04, duration: 0.18, release: 0.3, delay: 0.18, type: 'sine' })
  }

  water() {
    this.noiseSweep(900, 300, 0.32, 0.02)
    this.note(72, { volume: 0.04, duration: 0.2, release: 0.35, type: 'sine', send: 0.5 })
    this.note(76, { volume: 0.03, duration: 0.24, release: 0.4, delay: 0.06, type: 'triangle', send: 0.5 })
  }

  sun() {
    this.sparkle([72, 76, 79, 84], { volume: 0.032, duration: 0.42 })
    this.note(60, { volume: 0.03, duration: 0.5, release: 0.6, type: 'sine', send: 0.4 })
  }

  whisper() {
    this.noiseSweep(420, 1200, 0.65, 0.012)
    this.note(69, { volume: 0.022, duration: 0.6, release: 0.8, type: 'sine', send: 0.7 })
    this.note(74, { volume: 0.018, duration: 0.55, release: 0.8, delay: 0.12, type: 'sine', send: 0.7 })
  }

  bloom() {
    this.sparkle([76, 79, 84, 88, 91, 96], { volume: 0.038, duration: 0.45 })
    this.note(60, { volume: 0.05, duration: 0.6, release: 0.9, type: 'triangle', send: 0.35 })
    this.note(67, { volume: 0.04, duration: 0.55, release: 0.8, delay: 0.08, type: 'sine', send: 0.5 })
  }

  stamp() {
    this.note(79, { volume: 0.04, duration: 0.16, release: 0.35, type: 'sine' })
    this.note(86, { volume: 0.025, duration: 0.12, release: 0.28, type: 'triangle' })
  }

  paint(size = 0.5) {
    if (!this.ctx) return
    const now = performance.now()
    if (now - this.lastPaint < 90) return
    this.lastPaint = now
    const notes = [69, 72, 74, 76, 79, 81, 84, 86]
    this.note(notes[Math.floor(Math.random() * notes.length)], {
      volume: 0.014 + size * 0.012,
      duration: 0.16,
      release: 0.25,
      type: 'sine',
      send: 0.45,
    })
  }

  success() {
    const notes = [60, 64, 67, 72, 76, 79, 84]
    notes.forEach((midi, i) => {
      this.note(midi, {
        delay: i * 0.085,
        volume: 0.055,
        duration: 0.34,
        release: 0.7,
        type: i % 2 ? 'triangle' : 'sine',
        send: 0.5,
        pan: (i - 3) * 0.08,
      })
    })
    this.sparkle([84, 88, 91, 96, 100], { delay: 0.46, volume: 0.025 })
  }

  levelUp() {
    const notes = [72, 76, 79, 84, 88]
    notes.forEach((midi, i) => {
      this.note(midi, {
        delay: i * 0.06,
        volume: 0.05,
        duration: 0.28,
        release: 0.5,
        type: 'triangle',
        send: 0.55,
      })
    })
  }

  boop() {
    this.note(65, { volume: 0.05, duration: 0.13, release: 0.13, type: 'sine' })
    this.note(64, { volume: 0.035, duration: 0.2, release: 0.2, type: 'sine', delay: 0.1 })
  }

  whoosh() {
    this.noiseSweep(180, 1700, 0.55, 0.025)
  }

  treasure() {
    this.sparkle([76, 79, 84, 88, 91, 96], { volume: 0.04, duration: 0.36 })
    this.note(52, { volume: 0.05, duration: 0.7, release: 0.8, type: 'triangle', send: 0.2 })
  }

  starBubble(pan = 0) {
    this.sparkle([79, 84, 88, 91, 96], { volume: 0.038, duration: 0.4, pan })
    this.note(64, { volume: 0.06, duration: 0.22, release: 0.5, type: 'sine', pan, send: 0.55 })
    this.note(76, { volume: 0.03, duration: 0.34, release: 0.6, type: 'triangle', pan, send: 0.6 })
  }

  hint() {
    this.note(88, { volume: 0.035, duration: 0.2, release: 0.6, type: 'sine', send: 0.8 })
    this.note(91, { volume: 0.03, duration: 0.4, release: 0.9, delay: 0.15, type: 'sine', send: 0.8 })
  }
}

export const audio = new DreamAudio()
