import { useEffect, useRef, useState } from 'react'
import { GameFrame } from '../components/Shell'
import { GAME_BY_ID, GameProps } from '../lib/games'
import { audio } from '../lib/audio'
import { sayGroup, useNarration } from '../lib/narration'
import { readStorage, writeStorage } from '../lib/storage'
import { useMediaQuery } from '../lib/utils'
import { StarIcon } from '../components/Icons'

const BUBBLE_COLORS = [
  { base: '#ff7fb4', light: '#ffe1ee', deep: '#b23b76' },
  { base: '#66d4f4', light: '#dffaff', deep: '#257d9e' },
  { base: '#9b83ff', light: '#ece6ff', deep: '#5b3fc4' },
  { base: '#ffc947', light: '#fff1ba', deep: '#a36e05' },
  { base: '#6fdcb1', light: '#ddfff0', deep: '#1d936c' },
  { base: '#ffa16d', light: '#ffebde', deep: '#b95c2f' },
]

const GOLD_COLOR = { base: '#ffd35e', light: '#fff8cf', deep: '#a36e05' }

function hexToRgba(hex: string, alpha: number) {
  const value = hex.replace('#', '')
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

type Bubble = {
  id: number
  x: number
  y: number
  r: number
  speed: number
  phase: number
  sway: number
  color: (typeof BUBBLE_COLORS)[number]
  note: number
  born: number
  blinkOffset: number
  special: boolean
  gradient?: CanvasGradient
}

type Spark = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  ttl: number
  size: number
  color: string
  shape: 'circle' | 'star' | 'note'
  rotation: number
  spin: number
  glyph?: string
}

type Ring = {
  x: number
  y: number
  life: number
  ttl: number
  color: string
  max: number
}

type FloatText = {
  x: number
  y: number
  life: number
  ttl: number
  text: string
  color: string
  vel: number
}

const GOAL = 18

function drawStar(ctx: CanvasRenderingContext2D, radius: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.42
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function WhaleArt() {
  return (
    <svg className="whale-art" viewBox="0 0 700 320" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="whaleBody" x1="170" y1="90" x2="540" y2="260" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C8E4FF" />
          <stop offset=".55" stopColor="#95B4F0" />
          <stop offset="1" stopColor="#718BD9" />
        </linearGradient>
        <linearGradient id="whaleBelly" x1="290" y1="190" x2="430" y2="260" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EFF7FF" />
          <stop offset="1" stopColor="#C3D8FA" />
        </linearGradient>
        <linearGradient id="whaleFin" x1="320" y1="205" x2="355" y2="285" gradientUnits="userSpaceOnUse">
          <stop stopColor="#9AB7F0" />
          <stop offset="1" stopColor="#6F8CD8" />
        </linearGradient>
        <radialGradient id="spoutGlow">
          <stop stopColor="#FFF4C4" stopOpacity=".9" />
          <stop offset="1" stopColor="#FFF4C4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="whale-spout">
        <circle cx="250" cy="78" r="46" fill="url(#spoutGlow)" />
        <path d="M248 126c-2-18 1-27 9-39M257 126c10-14 21-21 34-25M242 126c-11-10-20-14-32-17" stroke="#FFF2BE" strokeWidth="3" strokeLinecap="round" opacity=".8" />
        <path d="m282 86 2.6 8.4 8.7-.7-7 5.3 2.5 8.5-6.8-5.6-6.7 5.6 2.3-8.5-6.9-5.3 8.8.7 2.5-8.4Z" fill="#FFE590" opacity=".9" />
      </g>
      <g className="whale-body">
        <path
          d="M156 180c34-60 116-93 209-84 74 7 137 42 172 91 9 13 15 26 18 39-25 24-80 43-147 48-100 8-187-13-237-49-8-18-14-33-15-45Z"
          fill="url(#whaleBody)"
        />
        <path
          d="M188 207c-19-6-38-22-53-49 24 10 46 17 66 19 11-15 26-26 44-34-8 25-10 53-6 79-20-4-37-9-51-15Z"
          fill="#8BA9E8"
        />
        <path
          d="M136 177c-28-20-46-47-56-75 26 17 48 27 69 31 12-14 27-26 44-35-15 29-21 57-19 84-16-1-29-3-38-5Z"
          fill="#7D9AE2"
        />
        <path
          d="M254 196c27 25 84 41 154 41 62 0 113-11 147-30-2 12-7 22-14 31-34 25-88 42-154 44-70 2-123-14-150-42 4-15 10-29 17-44Z"
          fill="url(#whaleBelly)"
          opacity=".92"
        />
        <path d="M330 205c-10 31-6 54 8 68 18-10 30-35 33-72l-41 4Z" fill="url(#whaleFin)" />
        <path d="M470 162c15-5 28-14 38-26 7 14 8 27 2 40-13 2-27-2-40-14Z" fill="#AAC3F4" />
        <ellipse cx="461" cy="153" rx="8" ry="10" fill="#40538F" />
        <ellipse cx="464" cy="149" rx="2.8" ry="3.6" fill="#fff" />
        <path d="M486 178c10 2 20-1 28-8" stroke="#53699F" strokeWidth="3.6" strokeLinecap="round" />
        <ellipse cx="495" cy="170" rx="13" ry="7" fill="#F4B5C5" opacity=".32" />
        <path d="M188 156c-8 7-11 16-8 24 12-1 24-5 34-11" stroke="#E6F2FF" strokeWidth="3" strokeLinecap="round" opacity=".55" />
        <g className="whale-notes" opacity=".9">
          <path d="M592 94v32a10 10 0 1 1-4-8V106l22-7v22a10 10 0 1 1-4-8V87l-14 7Z" fill="#FFE9A6" opacity=".62" />
          <path d="M628 55l1.4 4.4 4.6-.4-3.7 2.8 1.3 4.4-3.6-2.9-3.5 2.9 1.2-4.4-3.6-2.8 4.6.4L628 55Z" fill="#FFF7D9" opacity=".8" />
        </g>
      </g>
    </svg>
  )
}

function BubbleCanvas({
  onCount,
  onCombo,
  paused,
}: {
  onCount: (count: number) => void
  onCombo: (combo: number) => void
  paused: boolean
}) {
  const holderRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const countRef = useRef(0)
  const countCallback = useRef(onCount)
  const comboCallback = useRef(onCombo)
  const pausedRef = useRef(paused)
  const endedRef = useRef(false)

  useEffect(() => {
    countCallback.current = onCount
    comboCallback.current = onCombo
  }, [onCount, onCombo])
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const canvas = canvasRef.current
    const holder = holderRef.current
    if (!canvas || !holder) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = holder.clientWidth
    let height = holder.clientHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let bubbles: Bubble[] = []
    let sparks: Spark[] = []
    let rings: Ring[] = []
    let texts: FloatText[] = []
    let idCounter = 0
    let spawnTimer = 0
    let last = performance.now()
    let raf = 0
    let active = true
    let pointerDown = false
    let combo = 0
    let lastPopAt = 0
    const maxBubbles = 18

    const resize = () => {
      const newWidth = holder.clientWidth
      const newHeight = holder.clientHeight
      if (!newWidth || !newHeight) return
      const oldWidth = width
      const oldHeight = height
      width = newWidth
      height = newHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      if (oldWidth && oldHeight) {
        bubbles.forEach((b) => {
          b.x = (b.x / oldWidth) * width
          b.y = (b.y / oldHeight) * height
        })
      }
    }

    const makeBubble = (atBottom = true): Bubble => {
      const minR = width < 560 ? 24 : 28
      const maxR = width < 560 ? 48 : 58
      const r = minR + Math.random() * (maxR - minR)
      const special = Math.random() < 0.11
      return {
        id: idCounter++,
        x: r + 18 + Math.random() * Math.max(1, width - r * 2 - 36),
        y: atBottom ? height + r + 16 + Math.random() * height * 0.08 : Math.random() * height,
        r: special ? r * 1.06 : r,
        speed: (width < 560 ? 16 : 20) + Math.random() * (width < 560 ? 23 : 32),
        phase: Math.random() * Math.PI * 2,
        sway: 8 + Math.random() * 22,
        color: special ? GOLD_COLOR : BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)],
        note: Math.floor(Math.random() * 8),
        born: performance.now(),
        blinkOffset: Math.random() * 5,
        special,
      }
    }

    resize()
    const initialCount = Math.min(maxBubbles, Math.max(9, Math.floor(width / 120) + 4))
    for (let i = 0; i < initialCount; i++) {
      const b = makeBubble(false)
      b.y = height * 0.12 + ((i + 0.2) / initialCount) * height * 0.76 + Math.random() * height * 0.08
      bubbles.push(b)
    }

    const popAt = (x: number, y: number) => {
      let index = -1
      let closest = Infinity
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i]
        const d = Math.hypot(x - b.x, y - b.y)
        if (d < b.r + 18 && d < closest) {
          closest = d
          index = i
        }
      }
      if (index === -1) {
        rings.push({ x, y, life: 0, ttl: 0.5, color: '#d9f7ff', max: 34 })
        return
      }
      const bubble = bubbles[index]
      bubbles.splice(index, 1)
      const now = performance.now()
      combo = now - lastPopAt < 1400 ? combo + 1 : 1
      lastPopAt = now
      comboCallback.current(combo)
      const pan = (bubble.x / width) * 1.6 - 0.8
      audio.bubble(bubble.note, pan)
      if (bubble.special) audio.starBubble(pan)
      if (combo > 0 && combo % 4 === 0) audio.sparkleTap(combo % 4)

      const color = bubble.color
      const sparkCount = reduced ? 7 : bubble.special ? 26 : 16
      for (let i = 0; i < sparkCount; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 55 + Math.random() * 170
        const isNote = i < 2 || Math.random() > 0.82
        sparks.push({
          x: bubble.x + Math.cos(angle) * bubble.r * 0.4,
          y: bubble.y + Math.sin(angle) * bubble.r * 0.4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 24,
          life: 0,
          ttl: 0.65 + Math.random() * 0.7,
          size: isNote ? 12 + Math.random() * 9 : 2 + Math.random() * 7,
          color: isNote ? '#fff3c2' : i % 3 === 0 ? '#ffffff' : color.base,
          shape: isNote ? 'note' : Math.random() > 0.62 ? 'star' : 'circle',
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 8,
          glyph: i % 2 ? '♪' : '✦',
        })
      }
      rings.push({ x: bubble.x, y: bubble.y, life: 0, ttl: 0.55, color: color.light, max: bubble.r * 2.7 })
      texts.push({
        x: bubble.x,
        y: bubble.y - bubble.r * 0.2,
        life: 0,
        ttl: 1.1,
        text: bubble.special ? '+2 星光' : combo >= 3 ? `×${combo}` : ['叮', '啵', '咻'][Math.floor(Math.random() * 3)],
        color: bubble.special ? '#ffe8a2' : color.deep,
        vel: 34,
      })

      if (!endedRef.current) {
        const next = Math.min(GOAL, countRef.current + (bubble.special ? 2 : 1))
        countRef.current = next
        countCallback.current(next)
        if (next >= GOAL) {
          endedRef.current = true
          for (let i = 0; i < 45; i++) {
            const angle = Math.random() * Math.PI * 2
            sparks.push({
              x: width / 2,
              y: height * 0.55,
              vx: Math.cos(angle) * (100 + Math.random() * 240),
              vy: Math.sin(angle) * (100 + Math.random() * 220) - 80,
              life: 0,
              ttl: 1.2 + Math.random() * 1.2,
              size: 5 + Math.random() * 9,
              color: BUBBLE_COLORS[i % BUBBLE_COLORS.length].light,
              shape: i % 3 === 0 ? 'note' : 'star',
              rotation: Math.random() * Math.PI,
              spin: (Math.random() - 0.5) * 5,
              glyph: i % 2 ? '♫' : '✦',
            })
          }
        }
      }
    }

    const toLocal = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }

    const onDown = (event: PointerEvent) => {
      event.preventDefault()
      pointerDown = true
      try {
        canvas.setPointerCapture(event.pointerId)
      } catch {
        // Keep popping even if pointer capture is unavailable.
      }
      const { x, y } = toLocal(event)
      popAt(x, y)
    }
    const onMove = (event: PointerEvent) => {
      if (!pointerDown) return
      const { x, y } = toLocal(event)
      popAt(x, y)
    }
    const onUp = () => {
      pointerDown = false
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    const observer = new ResizeObserver(resize)
    observer.observe(holder)

    const draw = (now: number) => {
      if (!active) return
      const dt = Math.min(0.045, (now - last) / 1000)
      last = now
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      if (!pausedRef.current && !endedRef.current) {
        spawnTimer += dt
        if (spawnTimer > (width < 560 ? 0.32 : 0.34) && bubbles.length < maxBubbles) {
          spawnTimer = 0
          bubbles.push(makeBubble(true))
        }
      }

      const time = now / 1000
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i]
        if (!pausedRef.current) {
          b.y -= b.speed * dt
          b.x += Math.sin(time * 0.8 + b.phase) * b.sway * dt
          b.x = Math.max(b.r + 6, Math.min(width - b.r - 6, b.x))
        }
        if (b.y < -b.r - 30) {
          if (endedRef.current) {
            bubbles.splice(i, 1)
            continue
          }
          bubbles[i] = makeBubble(true)
          continue
        }
        drawBubble(ctx, b, time)
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i]
        ring.life += dt
        const t = ring.life / ring.ttl
        if (t >= 1) {
          rings.splice(i, 1)
          continue
        }
        ctx.save()
        ctx.globalAlpha = (1 - t) * 0.75
        ctx.strokeStyle = ring.color
        ctx.lineWidth = 3.5 * (1 - t) + 0.8
        ctx.beginPath()
        ctx.arc(ring.x, ring.y, ring.max * (0.18 + t * 0.82), 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.life += dt
        const t = s.life / s.ttl
        if (t >= 1) {
          sparks.splice(i, 1)
          continue
        }
        s.vx *= 0.982
        s.vy = s.vy * 0.982 + 62 * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.rotation += s.spin * dt
        ctx.save()
        ctx.globalAlpha = 1 - Math.pow(t, 2.2)
        ctx.translate(s.x, s.y)
        ctx.fillStyle = s.color
        ctx.strokeStyle = s.color
        if (s.shape === 'star') {
          ctx.rotate(s.rotation)
          drawStar(ctx, s.size)
          ctx.fill()
        } else if (s.shape === 'note') {
          ctx.font = `600 ${s.size + 8}px Fredoka, sans-serif`
          ctx.textAlign = 'center'
          ctx.fillText(s.glyph || '♪', 0, 0)
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, s.size * (0.5 + t * 0.5), 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      for (let i = texts.length - 1; i >= 0; i--) {
        const text = texts[i]
        text.life += dt
        const t = text.life / text.ttl
        if (t >= 1) {
          texts.splice(i, 1)
          continue
        }
        ctx.save()
        ctx.globalAlpha = Math.sin(Math.min(1, t * 1.5) * Math.PI)
        ctx.fillStyle = text.color
        ctx.font = '700 20px "ZCOOL KuaiLe", Fredoka, sans-serif'
        ctx.textAlign = 'center'
        ctx.translate(text.x, text.y - text.life * text.vel)
        ctx.rotate(Math.sin(t * 3) * 0.04)
        ctx.fillText(text.text, 0, 0)
        ctx.restore()
      }

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)

    return () => {
      active = false
      cancelAnimationFrame(raf)
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
    }
  }, [])

  return (
    <div ref={holderRef} className="bubble-canvas-holder">
      <canvas
        ref={canvasRef}
        className="bubble-canvas"
        role="img"
        aria-label="点一点向上飘的泡泡，它们会唱出不同的音符。收集 18 个音符，完成月光音乐会。"
      />
    </div>
  )
}

function drawBubble(ctx: CanvasRenderingContext2D, b: Bubble, time: number) {
  const wobble = Math.sin(time * 1.7 + b.phase) * 0.025
  const appearance = Math.min(1, (time * 1000 - b.born) / 650)
  const scale = 0.3 + appearance * 0.7
  ctx.save()
  ctx.translate(b.x, b.y)
  ctx.scale(scale * (1 + wobble), scale * (1 - wobble))
  if (b.special) {
    // A little ring of golden stars crowns the rare double-note bubble.
    ctx.save()
    ctx.rotate(time * 0.55 + b.phase)
    ctx.fillStyle = '#fff6c4'
    ctx.shadowColor = '#ffe28a'
    ctx.shadowBlur = b.r * 0.4
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2
      ctx.save()
      ctx.translate(Math.cos(angle) * b.r * 1.25, Math.sin(angle) * b.r * 1.25)
      ctx.rotate(angle)
      drawStar(ctx, b.r * 0.13)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.shadowColor = b.color.base
  ctx.shadowBlur = b.r * 0.9
  if (!b.gradient) {
    const gradient = ctx.createRadialGradient(-b.r * 0.32, -b.r * 0.38, b.r * 0.08, 0, 0, b.r)
    gradient.addColorStop(0, 'rgba(255,255,255,.96)')
    gradient.addColorStop(0.16, b.color.light)
    gradient.addColorStop(0.52, hexToRgba(b.color.base, 0.2))
    gradient.addColorStop(0.84, hexToRgba(b.color.base, 0.7))
    gradient.addColorStop(1, b.color.base)
    b.gradient = gradient
  }
  ctx.globalAlpha = 0.98
  ctx.fillStyle = b.gradient
  ctx.beginPath()
  ctx.arc(0, 0, b.r, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.globalAlpha = 0.65
  ctx.strokeStyle = b.color.base
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, b.r - 0.75, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = 0.7
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = Math.max(1.5, b.r * 0.055)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, 0, b.r * 0.74, Math.PI * 1.08, Math.PI * 1.38)
  ctx.stroke()
  ctx.globalAlpha = 0.62
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(-b.r * 0.32, -b.r * 0.43, b.r * 0.16, b.r * 0.09, -0.55, 0, Math.PI * 2)
  ctx.fill()

  // Tiny sleepy, friendly face on bigger bubbles.
  if (b.r > 24) {
    const blink = (time + b.blinkOffset) % 4.2 < 0.15
    ctx.globalAlpha = 0.82
    ctx.fillStyle = b.color.deep
    for (const x of [-0.23, 0.23]) {
      if (blink) {
        ctx.strokeStyle = b.color.deep
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.arc(x * b.r, -b.r * 0.02, b.r * 0.078, 0, Math.PI, false)
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.ellipse(x * b.r, -b.r * 0.02, b.r * 0.052, b.r * 0.078, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.strokeStyle = b.color.deep
    ctx.lineWidth = 2
    ctx.globalAlpha = 0.65
    ctx.beginPath()
    ctx.arc(0, b.r * 0.13, b.r * 0.11, 0.15, Math.PI - 0.15)
    ctx.stroke()
    ctx.globalAlpha = 0.3
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.ellipse(-b.r * 0.43, b.r * 0.18, b.r * 0.09, b.r * 0.05, 0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(b.r * 0.43, b.r * 0.18, b.r * 0.09, b.r * 0.05, -0.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function BubblesGame({ onExit, onComplete, muted, onToggleSound }: GameProps) {
  useNarration('bubbles_', 'bubbles_intro')
  const [count, setCount] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(() => {
    const stored = Number.parseInt(readStorage('dreamland-bubbles-best') ?? '0', 10)
    return Number.isFinite(stored) && stored > 0 ? stored : 0
  })
  const [won, setWon] = useState(false)
  const [paused] = useState(false)
  const [showIntro, setShowIntro] = useState(true)
  const called = useRef(false)
  const milestoneSpoken = useRef(0)
  const onCompleteRef = useRef(onComplete)
  const comboTimer = useRef<number | null>(null)
  const mobile = useMediaQuery('(max-width: 760px)')

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const next = count >= 12 ? 12 : count >= 6 ? 6 : 0
    if (next <= milestoneSpoken.current) return
    milestoneSpoken.current = next
    sayGroup(next === 12 ? 'bubbles_milestone_12' : 'bubbles_milestone_6')
  }, [count])

  useEffect(() => {
    const timer = window.setTimeout(() => setShowIntro(false), 4200)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    return () => {
      if (comboTimer.current) window.clearTimeout(comboTimer.current)
    }
  }, [])

  const handleCombo = (value: number) => {
    setCombo(value)
    // The combo pill used to stay on screen forever after the last pop.
    // Let it fade away when the chain really ends.
    if (comboTimer.current) window.clearTimeout(comboTimer.current)
    comboTimer.current = window.setTimeout(() => {
      setCombo(0)
      comboTimer.current = null
    }, 1500)
  }

  useEffect(() => {
    if (combo < 3 || combo <= bestCombo) return
    setBestCombo(combo)
    writeStorage('dreamland-bubbles-best', String(combo))
  }, [combo, bestCombo])

  useEffect(() => {
    if (count < GOAL || called.current) return
    called.current = true
    setWon(true)
    setShowIntro(false)
    audio.levelUp()
    const timer = window.setTimeout(() => onCompleteRef.current('bubbles'), 1900)
    return () => window.clearTimeout(timer)
  }, [count])

  const milestone = count >= 18 ? 3 : count >= 12 ? 2 : count >= 6 ? 1 : 0
  const stageStyle = {
    '--bubble-progress': `${(count / GOAL) * 100}%`,
  } as React.CSSProperties

  return (
    <GameFrame
      game={GAME_BY_ID.bubbles}
      onExit={onExit}
      muted={muted}
      onToggleSound={onToggleSound}
      className="bubbles-game"
    >
      <div className="bubble-world" style={stageStyle}>
        <div className="bubble-sky" aria-hidden="true">
          <div className="bubble-stars">
            {Array.from({ length: 28 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${(i * 37 + 9) % 97}%`,
                  top: `${(i * 19 + 4) % 62}%`,
                  animationDelay: `${(i % 8) * 0.4}s`,
                  opacity: 0.3 + (i % 5) * 0.14,
                  width: i % 6 === 0 ? '3px' : '2px',
                  height: i % 6 === 0 ? '3px' : '2px',
                }}
              />
            ))}
          </div>
          <div className="bubble-moon">
            <span className="moon-crater moon-crater-a" />
            <span className="moon-crater moon-crater-b" />
            <span className="moon-crater moon-crater-c" />
            <span className="moon-eye moon-eye-l" />
            <span className="moon-eye moon-eye-r" />
            <span className="moon-smile" />
          </div>
          <div className="bubble-cloud bubble-cloud-a" />
          <div className="bubble-cloud bubble-cloud-b" />
          <div className="bubble-cloud bubble-cloud-c" />
          <div className="bubble-aurora bubble-aurora-a" />
          <div className="bubble-aurora bubble-aurora-b" />
        </div>

        <div className="whale-swimmer">
          <WhaleArt />
        </div>

        <div className="bubble-sea" aria-hidden="true">
          <span className="bubble-sea-glow" />
          <span className="bubble-wave wave-a" />
          <span className="bubble-wave wave-b" />
          <span className="bubble-wave wave-c" />
        </div>

        <BubbleCanvas onCount={setCount} onCombo={handleCombo} paused={paused} />

        <div className="bubble-hud">
          <div className="bubble-score-card">
            <div className="bubble-score-head">
              <span className="bubble-score-emblem" aria-hidden="true">
                ♫
              </span>
              <div>
                <span className="bubble-score-eyebrow">MOONLIGHT CONCERT</span>
                <strong>月光音符</strong>
              </div>
              <span className="bubble-score-number">
                {count}
                <small> / {GOAL}</small>
              </span>
            </div>
            <div className="bubble-progress">
              <i />
              <span className="bubble-progress-glow" />
              {[6, 12].map((mark) => (
                <b key={mark} className={count >= mark ? 'is-lit' : ''} style={{ left: `${(mark / GOAL) * 100}%` }}>
                  <StarIcon size={13} />
                </b>
              ))}
            </div>
            <div className="bubble-milestones">
              {[
                { emoji: '🐚', label: '前奏' },
                { emoji: '🐠', label: '合唱' },
                { emoji: '🐋', label: '谢幕' },
              ].map((m, i) => (
                <span key={m.label} className={milestone > i ? 'is-lit' : ''}>
                  <b aria-hidden="true">{m.emoji}</b>
                  {m.label}
                </span>
              ))}
            </div>
            <div className="bubble-gold-legend">
              <span aria-hidden="true">✦</span> 金色星星泡泡一次亮 2 个音符
              {bestCombo >= 3 && <em>最高连击 ×{bestCombo}</em>}
            </div>
          </div>

          <div className="bubble-side-tip">
            <span className="bubble-side-note" aria-hidden="true">
              ♪
            </span>
            <p>每颗泡泡都是一个音符</p>
            <strong>点心 = 唱歌</strong>
            <span className="bubble-golden-hint">✦ 金色星星泡泡 = 2 个音符</span>
          </div>

          {combo >= 3 && (
            <div className="combo-pill" key={combo}>
              <span aria-hidden="true">♬</span> 连击 ×{combo}
              <i className="combo-timer" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className={`bubble-hint ${showIntro ? 'is-visible' : ''}`}>
          <span className="bubble-hand" aria-hidden="true">
            ☝️
          </span>
          <span>{mobile ? '用手指点点泡泡' : '用鼠标点点泡泡'}，把它变成一颗亮晶晶的音符</span>
        </div>

        {showIntro && (
          <div className="bubble-intro" aria-hidden="true">
            <span>嘘——海面上的泡泡</span>
            <strong>正在等你来唱歌</strong>
          </div>
        )}

        <div className={`bubble-victory ${won ? 'is-visible' : ''}`} role="status" aria-hidden={!won}>
          <div className="bubble-victory-glow" aria-hidden="true" />
          <span className="bubble-victory-emoji" aria-hidden="true">
            🌙
          </span>
          <span className="eyebrow">THE MOON IS LISTENING</span>
          <h2>月光音乐会，圆满谢幕！</h2>
          <p>十八颗音符乘着泡泡飞上天空，大鲸鱼和月亮都为你鼓掌。</p>
          <div className="bubble-victory-notes" aria-hidden="true">
            <span>♪</span>
            <span>♫</span>
            <span>✦</span>
            <span>♬</span>
          </div>
        </div>
      </div>
    </GameFrame>
  )
}
