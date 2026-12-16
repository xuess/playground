import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { GameFrame } from '../components/Shell'
import { GAME_BY_ID, GameProps } from '../lib/games'
import { audio } from '../lib/audio'
import { say, sayGroup, useNarration } from '../lib/narration'
import { SparkleIcon, StarIcon } from '../components/Icons'

type DrawMode = 'brush' | 'rainbow' | 'magic' | 'glitter' | 'stamp' | 'eraser'
type StampId = 'star' | 'heart' | 'flower' | 'butterfly' | 'rainbow' | 'cloud'

const MODES: Array<{ id: DrawMode; icon: string; label: string; hint: string }> = [
  { id: 'brush', icon: '🖌️', label: '画笔', hint: '画出软软的线条' },
  { id: 'rainbow', icon: '🌈', label: '彩虹笔', hint: '一笔就有七种颜色' },
  { id: 'magic', icon: '🪄', label: '魔法笔', hint: '彩虹和星星一起跳舞' },
  { id: 'glitter', icon: '✨', label: '亮片笔', hint: '会留下亮晶晶的星屑' },
  { id: 'stamp', icon: '🌟', label: '印章', hint: '在纸上盖一个魔法图案' },
  { id: 'eraser', icon: '🧽', label: '橡皮', hint: '轻轻擦掉一小块' },
]

const COLORS = ['#ff7da4', '#ffa06a', '#ffd54a', '#80d9a4', '#58c8e8', '#7b8cff', '#b383ff', '#fffdf5', '#5d4d69']

const SIZES = [
  { value: 4, label: '小' },
  { value: 11, label: '中' },
  { value: 22, label: '大' },
]

const STAMPS: Array<{ id: StampId; icon: string; label: string }> = [
  { id: 'star', icon: '⭐', label: '小星星' },
  { id: 'heart', icon: '💗', label: '爱心' },
  { id: 'flower', icon: '🌸', label: '小花' },
  { id: 'butterfly', icon: '🦋', label: '蝴蝶' },
  { id: 'rainbow', icon: '🌈', label: '彩虹' },
  { id: 'cloud', icon: '☁️', label: '云朵' },
]

type ToolState = {
  mode: DrawMode
  color: string
  size: number
  stamp: StampId
}

type History = string[]

export type AtelierCanvasHandle = {
  undo: () => void
  clear: () => void
  exportArt: () => string
}

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, outer: number, inner = outer * 0.45, points = 5) {
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = -Math.PI / 2 + (i * Math.PI) / points
    const px = x + Math.cos(a) * r
    const py = y + Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function drawStamp(ctx: CanvasRenderingContext2D, stamp: StampId, x: number, y: number, size: number, color: string) {
  const s = size * 2.5
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((Math.random() - 0.5) * 0.55)
  ctx.shadowColor = 'rgba(113, 85, 140, .18)'
  ctx.shadowBlur = 14
  ctx.shadowOffsetY = 4

  if (stamp === 'star') {
    const gradient = ctx.createLinearGradient(-s, -s, s, s)
    gradient.addColorStop(0, '#ffe98c')
    gradient.addColorStop(1, '#ffb94d')
    ctx.fillStyle = gradient
    starPath(ctx, 0, 0, s * 0.85, s * 0.38, 5)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(255,255,255,.85)'
    ctx.beginPath()
    ctx.arc(-s * 0.15, -s * 0.24, s * 0.1, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#7c5d4b'
    ctx.beginPath()
    ctx.arc(-s * 0.2, -s * 0.02, s * 0.055, 0, Math.PI * 2)
    ctx.arc(s * 0.2, -s * 0.02, s * 0.055, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#7c5d4b'
    ctx.lineWidth = Math.max(1.5, s * 0.04)
    ctx.beginPath()
    ctx.arc(0, s * 0.07, s * 0.14, 0.15, Math.PI - 0.15)
    ctx.stroke()
  } else if (stamp === 'heart') {
    const gradient = ctx.createLinearGradient(0, -s, 0, s)
    gradient.addColorStop(0, '#ffadd1')
    gradient.addColorStop(1, color === '#fffdf5' ? '#ff7da4' : color)
    ctx.fillStyle = gradient
    ctx.beginPath()
    const top = -s * 0.15
    ctx.moveTo(0, s * 0.72)
    ctx.bezierCurveTo(-s * 1.1, -s * 0.1, -s * 0.6, -s * 1.0, 0, -s * 0.4)
    ctx.bezierCurveTo(s * 0.6, -s * 1.0, s * 1.1, -s * 0.1, 0, s * 0.72)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(255,255,255,.65)'
    ctx.beginPath()
    ctx.ellipse(-s * 0.3, -s * 0.3, s * 0.18, s * 0.1, -0.6, 0, Math.PI * 2)
    ctx.fill()
  } else if (stamp === 'flower') {
    const petal = color === '#fffdf5' ? '#ffd36b' : color
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      ctx.fillStyle = i % 2 ? petal : '#ffe09b'
      ctx.beginPath()
      ctx.ellipse(Math.cos(a) * s * 0.38, Math.sin(a) * s * 0.38, s * 0.34, s * 0.18, a, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.shadowBlur = 0
    ctx.fillStyle = '#ffdd76'
    ctx.beginPath()
    ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#916c54'
    ctx.beginPath()
    ctx.arc(-s * 0.07, -s * 0.02, s * 0.035, 0, Math.PI * 2)
    ctx.arc(s * 0.07, -s * 0.02, s * 0.035, 0, Math.PI * 2)
    ctx.fill()
  } else if (stamp === 'butterfly') {
    const wing = color === '#fffdf5' ? '#c5a7ff' : color
    const wing2 = '#ffc3dc'
    ctx.fillStyle = wing
    ctx.beginPath()
    ctx.ellipse(-s * 0.36, -s * 0.2, s * 0.42, s * 0.3, -0.5, 0, Math.PI * 2)
    ctx.ellipse(s * 0.36, -s * 0.2, s * 0.42, s * 0.3, 0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = wing2
    ctx.beginPath()
    ctx.ellipse(-s * 0.28, s * 0.26, s * 0.28, s * 0.22, 0.4, 0, Math.PI * 2)
    ctx.ellipse(s * 0.28, s * 0.26, s * 0.28, s * 0.22, -0.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#77607e'
    ctx.beginPath()
    ctx.ellipse(0, 0, s * 0.09, s * 0.43, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#77607e'
    ctx.lineWidth = Math.max(1.3, s * 0.035)
    ctx.beginPath()
    ctx.moveTo(-s * 0.02, -s * 0.38)
    ctx.quadraticCurveTo(-s * 0.2, -s * 0.7, -s * 0.3, -s * 0.67)
    ctx.moveTo(s * 0.02, -s * 0.38)
    ctx.quadraticCurveTo(s * 0.2, -s * 0.7, s * 0.3, -s * 0.67)
    ctx.stroke()
  } else if (stamp === 'rainbow') {
    const colors = ['#ff8fae', '#ffb078', '#ffe26f', '#8fe0a9', '#7ed3f1', '#a794ff']
    ctx.lineCap = 'round'
    colors.forEach((c, i) => {
      ctx.strokeStyle = c
      ctx.lineWidth = s * 0.15
      ctx.beginPath()
      ctx.arc(0, s * 0.4, s * (0.85 - i * 0.12), Math.PI, Math.PI * 2)
      ctx.stroke()
    })
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(255,255,255,.85)'
    for (const [cx, cy, r] of [
      [-s * 0.85, s * 0.26, s * 0.19],
      [s * 0.85, s * 0.26, s * 0.19],
    ]) {
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.arc(cx + (cx < 0 ? -r : r), cy, r * 0.75, 0, Math.PI * 2)
      ctx.arc(cx + (cx < 0 ? r : -r), cy + r * 0.45, r * 0.6, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    ctx.fillStyle = color === '#fffdf5' ? '#ffffff' : color
    ctx.globalAlpha = 0.92
    ctx.beginPath()
    ctx.arc(-s * 0.3, s * 0.05, s * 0.36, 0, Math.PI * 2)
    ctx.arc(s * 0.05, -s * 0.12, s * 0.46, 0, Math.PI * 2)
    ctx.arc(s * 0.43, s * 0.08, s * 0.3, 0, Math.PI * 2)
    ctx.arc(0, s * 0.15, s * 0.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(119, 121, 165, .45)'
    ctx.beginPath()
    ctx.arc(-s * 0.13, -s * 0.02, s * 0.04, 0, Math.PI * 2)
    ctx.arc(s * 0.13, -s * 0.02, s * 0.04, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(119, 121, 165, .45)'
    ctx.lineWidth = Math.max(1.3, s * 0.035)
    ctx.beginPath()
    ctx.arc(0, s * 0.04, s * 0.09, 0.2, Math.PI - 0.2)
    ctx.stroke()
  }

  // A few tiny sparkle companions around every stamp.
  ctx.shadowBlur = 0
  ctx.fillStyle = 'rgba(255,255,255,.85)'
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    const distance = s * (1.05 + (i % 2) * 0.2)
    ctx.globalAlpha = 0.7 - i * 0.08
    starPath(ctx, Math.cos(a) * distance, Math.sin(a) * distance, s * 0.075, s * 0.025, 4)
    ctx.fill()
  }
  ctx.restore()
}

const AtelierCanvas = forwardRef<
  AtelierCanvasHandle,
  ToolState & {
    onContentChange: (hasContent: boolean) => void
  }
>(function AtelierCanvas({ mode, color, size, stamp, onContentChange }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const holderRef = useRef<HTMLDivElement>(null)
  const toolRef = useRef<ToolState>({ mode, color, size, stamp })
  const historyRef = useRef<History>([])
  const drawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const hueRef = useRef(Math.random() * 360)
  const contentChangeRef = useRef(onContentChange)
  const rafRef = useRef(0)

  useEffect(() => {
    toolRef.current = { mode, color, size, stamp }
  }, [mode, color, size, stamp])

  useEffect(() => {
    contentChangeRef.current = onContentChange
  }, [onContentChange])

  const getContext = () => {
    const canvas = canvasRef.current
    if (!canvas) return null
    return canvas.getContext('2d')
  }

  const saveHistory = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    // Undo snapshots are big base64 PNGs. Capping their pixel size and count
    // keeps Safari/iPad memory happy during long drawing sessions.
    const maxSide = 1440
    const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height))
    let snapshot = ''
    if (scale < 1) {
      const small = document.createElement('canvas')
      small.width = Math.max(1, Math.round(canvas.width * scale))
      small.height = Math.max(1, Math.round(canvas.height * scale))
      const c = small.getContext('2d')
      if (!c) return
      c.drawImage(canvas, 0, 0, small.width, small.height)
      snapshot = small.toDataURL('image/png')
    } else {
      snapshot = canvas.toDataURL('image/png')
    }
    const history = historyRef.current
    history.push(snapshot)
    if (history.length > 9) history.shift()
  }

  const restoreDataUrl = (url: string) => {
    const canvas = canvasRef.current
    const ctx = getContext()
    if (!canvas || !ctx) return
    const cssW = canvas.clientWidth
    const cssH = canvas.clientHeight
    const img = new Image()
    img.onload = () => {
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.restore()
      ctx.drawImage(img, 0, 0, cssW, cssH)
    }
    img.src = url
  }

  const undo = () => {
    const history = historyRef.current
    if (history.length === 0) {
      audio.boop()
      return
    }
    history.pop()
    if (history.length > 0) {
      restoreDataUrl(history[history.length - 1])
      contentChangeRef.current(true)
    } else {
      const canvas = canvasRef.current
      const ctx = getContext()
      if (canvas && ctx) {
        ctx.save()
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.restore()
      }
      contentChangeRef.current(false)
    }
    audio.uiClick()
  }

  const clear = () => {
    const canvas = canvasRef.current
    const ctx = getContext()
    if (!canvas || !ctx) return
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.restore()
    historyRef.current = []
    contentChangeRef.current(false)
    audio.uiClick()
  }

  const exportArt = () => {
    const canvas = canvasRef.current
    if (!canvas) return ''
    const offscreen = document.createElement('canvas')
    offscreen.width = canvas.width
    offscreen.height = canvas.height
    const ctx = offscreen.getContext('2d')
    if (!ctx) return ''
    const w = offscreen.width
    const h = offscreen.height
    const gradient = ctx.createLinearGradient(0, 0, w, h)
    gradient.addColorStop(0, '#fffaf0')
    gradient.addColorStop(0.55, '#fff4ed')
    gradient.addColorStop(1, '#f5f1ff')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)
    const spots = [
      [0.13, 0.18, 0.16, 'rgba(255,189,209,.16)'],
      [0.87, 0.2, 0.21, 'rgba(190,174,255,.15)'],
      [0.78, 0.85, 0.24, 'rgba(160,232,201,.15)'],
    ]
    for (const [sx, sy, sr, fill] of spots) {
      ctx.fillStyle = fill as string
      ctx.beginPath()
      ctx.arc(w * (sx as number), h * (sy as number), Math.min(w, h) * (sr as number), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.drawImage(canvas, 0, 0)
    ctx.font = `${Math.max(14, w * 0.016)}px "ZCOOL KuaiLe", sans-serif`
    ctx.fillStyle = 'rgba(119, 94, 137, .35)'
    ctx.textAlign = 'right'
    ctx.fillText('✦ 梦幻儿童乐园 · 彩虹画室', w - w * 0.035, h - h * 0.035)
    return offscreen.toDataURL('image/png')
  }

  useImperativeHandle(ref, () => ({ undo, clear, exportArt }), [])

  useEffect(() => {
    const canvas = canvasRef.current
    const holder = holderRef.current
    if (!canvas || !holder) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let prevImage: HTMLImageElement | null = null
    let prevCssW = 0
    let prevCssH = 0

    const setup = () => {
      const rect = holder.getBoundingClientRect()
      const cssW = Math.max(1, rect.width)
      const cssH = Math.max(1, rect.height)
      if (Math.abs(cssW - prevCssW) < 1 && Math.abs(cssH - prevCssH) < 1) return
      if (canvas.width > 0 && canvas.height > 0) {
        const snapshot = canvas.toDataURL()
        prevImage = new Image()
        prevImage.src = snapshot
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(cssW * dpr)
      canvas.height = Math.floor(cssH * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      prevCssW = cssW
      prevCssH = cssH
      if (prevImage) {
        prevImage.onload = () => {
          ctx.save()
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.clearRect(0, 0, cssW, cssH)
          ctx.drawImage(prevImage!, 0, 0, cssW, cssH)
          ctx.restore()
        }
      }
    }

    setup()
    const observer = new ResizeObserver(setup)
    observer.observe(holder)

    const pointerPos = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }

    const applyStrokeSegment = (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const current = toolRef.current
      const canvasEl = canvasRef.current
      if (!canvasEl) return
      const c = canvasEl.getContext('2d')
      if (!c) return
      c.save()
      c.globalCompositeOperation = current.mode === 'eraser' ? 'destination-out' : 'source-over'
      c.lineCap = 'round'
      c.lineJoin = 'round'
      if (current.mode === 'rainbow') {
        const distance = Math.hypot(to.x - from.x, to.y - from.y)
        const steps = Math.max(1, Math.ceil(distance / 6))
        for (let i = 0; i < steps; i++) {
          const t0 = i / steps
          const t1 = (i + 1) / steps
          hueRef.current = (hueRef.current + 6) % 360
          c.strokeStyle = `hsl(${hueRef.current} 85% 64%)`
          c.lineWidth = current.size
          c.beginPath()
          c.moveTo(from.x + (to.x - from.x) * t0, from.y + (to.y - from.y) * t0)
          c.lineTo(from.x + (to.x - from.x) * t1, from.y + (to.y - from.y) * t1)
          c.stroke()
        }
      } else if (current.mode === 'magic') {
        const distance = Math.hypot(to.x - from.x, to.y - from.y)
        const steps = Math.max(1, Math.ceil(distance / 5))
        c.shadowBlur = Math.max(5, current.size * 0.9)
        for (let i = 0; i < steps; i++) {
          const t0 = i / steps
          const t1 = (i + 1) / steps
          hueRef.current = (hueRef.current + 9) % 360
          c.strokeStyle = `hsl(${hueRef.current} 92% 68%)`
          c.shadowColor = `hsl(${hueRef.current} 92% 72%)`
          c.lineWidth = current.size * (0.88 + Math.sin(i * 0.9) * 0.12)
          c.beginPath()
          c.moveTo(from.x + (to.x - from.x) * t0, from.y + (to.y - from.y) * t0)
          c.lineTo(from.x + (to.x - from.x) * t1, from.y + (to.y - from.y) * t1)
          c.stroke()
        }
        c.shadowBlur = 0
        const stars = Math.min(9, Math.max(3, Math.floor(distance / 16) + 2))
        for (let i = 0; i < stars; i++) {
          const t = Math.random()
          const px = from.x + (to.x - from.x) * t + (Math.random() - 0.5) * current.size * 2.4
          const py = from.y + (to.y - from.y) * t + (Math.random() - 0.5) * current.size * 2.4
          const radius = 1.8 + Math.random() * current.size * 0.34
          c.fillStyle = i % 3 === 0 ? '#ffe27f' : '#fff9d8'
          starPath(c, px, py, radius, radius * 0.36, 4)
          c.fill()
        }
      } else if (current.mode === 'glitter') {
        c.strokeStyle = current.color
        c.globalAlpha = 0.38
        c.lineWidth = current.size * 1.25
        c.beginPath()
        c.moveTo(from.x, from.y)
        c.lineTo(to.x, to.y)
        c.stroke()
        c.globalAlpha = 0.95
        c.fillStyle = current.color
        const dist = Math.hypot(to.x - from.x, to.y - from.y)
        const dots = Math.min(16, Math.max(3, Math.floor(dist / 5)))
        for (let i = 0; i < dots; i++) {
          const t = Math.random()
          const px = from.x + (to.x - from.x) * t + (Math.random() - 0.5) * current.size * 1.4
          const py = from.y + (to.y - from.y) * t + (Math.random() - 0.5) * current.size * 1.4
          const radius = 0.8 + Math.random() * current.size * 0.2
          c.beginPath()
          c.arc(px, py, radius, 0, Math.PI * 2)
          c.fill()
          if (i % 3 === 0) {
            c.fillStyle = '#fff8d6'
            starPath(c, px, py, radius * 2.6, radius * 0.8, 4)
            c.fill()
            c.fillStyle = current.color
          }
        }
      } else if (current.mode === 'eraser') {
        c.lineWidth = current.size * 2.3
        c.beginPath()
        c.moveTo(from.x, from.y)
        c.lineTo(to.x, to.y)
        c.stroke()
      } else {
        c.strokeStyle = current.color
        c.lineWidth = current.size
        c.beginPath()
        c.moveTo(from.x, from.y)
        c.lineTo(to.x, to.y)
        c.stroke()
        if (current.mode === 'brush' && current.size > 15) {
          c.globalAlpha = 0.18
          c.strokeStyle = '#ffffff'
          c.lineWidth = current.size * 0.22
          c.beginPath()
          c.moveTo(from.x - current.size * 0.12, from.y - current.size * 0.1)
          c.lineTo(to.x - current.size * 0.12, to.y - current.size * 0.1)
          c.stroke()
        }
      }
      c.restore()
    }

    const down = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return
      event.preventDefault()
      try {
        canvas.setPointerCapture(event.pointerId)
      } catch {
        // Some webviews don't have an active pointer to capture; drawing
        // still works without capture.
      }
      drawingRef.current = true
      const current = toolRef.current
      const point = pointerPos(event)
      lastPointRef.current = point
      if (current.mode === 'stamp') {
        drawStamp(ctx, current.stamp, point.x, point.y, current.size * 0.9 + 5, current.color)
        audio.stamp()
        contentChangeRef.current(true)
      } else {
        const c = canvas.getContext('2d')
        if (!c) return
        c.save()
        c.globalCompositeOperation = current.mode === 'eraser' ? 'destination-out' : 'source-over'
        c.globalAlpha = current.mode === 'glitter' ? 0.7 : 1
        if (current.mode === 'rainbow' || current.mode === 'magic') {
          hueRef.current = (hueRef.current + (current.mode === 'magic' ? 12 : 8)) % 360
          c.fillStyle = `hsl(${hueRef.current} ${current.mode === 'magic' ? 92 : 85}% ${current.mode === 'magic' ? 68 : 64}%)`
        } else {
          c.fillStyle = current.color
        }
        c.beginPath()
        c.arc(point.x, point.y, current.mode === 'eraser' ? current.size * 1.15 : current.size * 0.5, 0, Math.PI * 2)
        c.fill()
        if (current.mode === 'glitter' || current.mode === 'magic') {
          c.globalAlpha = 0.95
          const count = current.mode === 'magic' ? 8 : 5
          for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2
            const r = current.size * (0.4 + Math.random() * 0.9)
            c.fillStyle = current.mode === 'magic' ? (i % 3 === 0 ? '#ffe27f' : '#fff9d8') : i % 2 ? '#fff8d6' : current.color
            const radius = current.mode === 'magic' ? 2 + Math.random() * current.size * 0.34 : 1.5 + Math.random() * 2.5
            starPath(c, point.x + Math.cos(a) * r, point.y + Math.sin(a) * r, radius, radius * 0.45, 4)
            c.fill()
          }
        }
        c.restore()
        audio.paint(current.size / 22)
        contentChangeRef.current(true)
      }
    }

    const move = (event: PointerEvent) => {
      if (!drawingRef.current) return
      const current = toolRef.current
      const point = pointerPos(event)
      const last = lastPointRef.current
      if (!last) {
        lastPointRef.current = point
        return
      }
      if (current.mode === 'stamp') {
        if (Math.hypot(point.x - last.x, point.y - last.y) > 74 + current.size * 1.4) {
          drawStamp(ctx, current.stamp, point.x, point.y, current.size * 0.9 + 5, current.color)
          audio.stamp()
          lastPointRef.current = point
        }
        return
      }
      const events = event.getCoalescedEvents?.() ?? [event]
      let from = last
      for (const e of events) {
        const to = pointerPos(e)
        applyStrokeSegment(from, to)
        from = to
        audio.paint(current.size / 22)
      }
      lastPointRef.current = from
    }

    const up = (event: PointerEvent) => {
      if (!drawingRef.current) return
      drawingRef.current = false
      lastPointRef.current = null
      if (event.pointerType === 'mouse') {
        try {
          canvas.releasePointerCapture(event.pointerId)
        } catch {
          // The pointer may already be released by the browser.
        }
      }
      saveHistory()
    }

    const cancel = () => {
      if (!drawingRef.current) return
      drawingRef.current = false
      lastPointRef.current = null
      saveHistory()
    }

    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        undo()
      }
    }

    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key)
    return () => {
      observer.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <div ref={holderRef} className="atelier-canvas-holder">
      <canvas ref={canvasRef} className="atelier-canvas" aria-label="魔法画纸，按住鼠标或手指就可以画画。" />
    </div>
  )
})

function downloadArtwork(url: string, name = '我的梦幻画作') {
  const link = document.createElement('a')
  link.href = url
  link.download = `${name}.png`
  link.rel = 'noopener'
  // Safari needs the anchor to be attached while it is clicked.
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export function AtelierGame({ onExit, onComplete, muted, onToggleSound }: GameProps) {
  useNarration('atelier_', 'atelier_intro')
  const [mode, setMode] = useState<DrawMode>('brush')
  const [color, setColor] = useState(COLORS[0])
  const [size, setSize] = useState(SIZES[1].value)
  const [stamp, setStamp] = useState<StampId>('star')
  const [hasMarks, setHasMarks] = useState(false)
  const [finishOpen, setFinishOpen] = useState(false)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [artworks, setArtworks] = useState<string[]>([])
  const [preview, setPreview] = useState('')
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | null>(null)
  const finishTimer = useRef<number | null>(null)
  const finishSent = useRef(false)
  const onCompleteRef = useRef(onComplete)
  const canvasApi = useRef<AtelierCanvasHandle>(null)
  const currentMode = MODES.find((m) => m.id === mode)!

  const showToast = (text: string) => {
    setToast(text)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2200)
  }

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (finishTimer.current) window.clearTimeout(finishTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!finishOpen && !galleryOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      audio.cancelNarration()
      setFinishOpen(false)
      setGalleryOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finishOpen, galleryOpen])

  const startFinish = () => {
    if (!hasMarks) {
      audio.boop()
      const message = '先在画纸上留下一点点想象吧，比如一颗小星星。'
      showToast(message)
      say(message, 'narrator')
      setMode('stamp')
      setStamp('star')
      return
    }
    const art = canvasApi.current?.exportArt() ?? ''
    setPreview(art)
    setFinishOpen(true)
    audio.sparkleTap(2)
    sayGroup('atelier_finish_open')
  }

  const confirmFinish = () => {
    if (finishSent.current) return
    if (!preview) {
      setFinishOpen(false)
      const message = '这幅画还没准备好，再画一笔试试吧。'
      showToast(message)
      say(message, 'narrator')
      return
    }
    finishSent.current = true
    // Only hang the artwork after the child confirms; peeking "再画一会儿"
    // should not quietly add a half-finished piece to the wall.
    setArtworks((current) => [preview, ...current.filter((a) => a !== preview)].slice(0, 4))
    audio.levelUp()
    setFinishOpen(false)
    if (finishTimer.current) window.clearTimeout(finishTimer.current)
    finishTimer.current = window.setTimeout(() => {
      finishTimer.current = null
      onCompleteRef.current('atelier')
    }, 650)
  }

  const selectedStamp = STAMPS.find((s) => s.id === stamp)!

  return (
    <GameFrame
      game={GAME_BY_ID.atelier}
      onExit={onExit}
      muted={muted}
      onToggleSound={onToggleSound}
      className="atelier-game"
    >
      <div className="atelier-world">
        <div className="atelier-sky" aria-hidden="true">
          <div className="atelier-sun" />
          <div className="atelier-cloud atelier-cloud-a" />
          <div className="atelier-cloud atelier-cloud-b" />
          <div className="atelier-cloud atelier-cloud-c" />
          <div className="atelier-splat splat-a" />
          <div className="atelier-splat splat-b" />
          <div className="atelier-splat splat-c" />
          <div className="atelier-float-tool float-pencil">
            <span>🖌️</span>
          </div>
          <div className="atelier-float-tool float-palette">
            <span>🎨</span>
          </div>
          <div className="atelier-float-star star-a">✦</div>
          <div className="atelier-float-star star-b">✦</div>
          <div className="atelier-garland">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} style={{ '--i': i } as CSSProperties} />
            ))}
          </div>
        </div>

        <div className="atelier-stage">
          <div className="atelier-intro">
            <span className="atelier-intro-icon" aria-hidden="true">
              🌈
            </span>
            <div>
              <span className="eyebrow">A LITTLE STUDIO IN THE CLOUDS</span>
              <h1>把想象画出来</h1>
              <p>这里没有画错，只有还没被发现的小魔法。</p>
            </div>
            <div className="atelier-intro-stars" aria-hidden="true">
              <span>✦</span>
              <span>✧</span>
              <span>✦</span>
            </div>
          </div>

          <div className="atelier-board">
            <span className="atelier-tape tape-left" aria-hidden="true" />
            <span className="atelier-tape tape-right" aria-hidden="true" />
            <div className="atelier-board-head">
              <div className="atelier-board-title">
                <span aria-hidden="true">✎</span>
                <div>
                  <strong>我的魔法画纸</strong>
                  <small>{hasMarks ? '正在发生一个小小的奇迹…' : '还是一片等待被唤醒的白云'}</small>
                </div>
              </div>
              <div className="atelier-board-actions">
                <button type="button" className="paper-action-icon" onClick={() => canvasApi.current?.undo()} aria-label="撤销上一笔">
                  ↶
                </button>
                <button
                  type="button"
                  className="paper-action-icon"
                  onClick={() => {
                    canvasApi.current?.clear()
                    const message = '画纸变回一朵白云啦。'
                    showToast(message)
                    say(message, 'narrator')
                  }}
                  aria-label="清空画纸"
                >
                  🧹
                </button>
                <button
                  type="button"
                  className="paper-action-gallery"
                  onClick={() => {
                    audio.uiClick()
                    setGalleryOpen(true)
                  }}
                  aria-label={`打开作品墙，共有 ${artworks.length} 幅画`}
                >
                  <span aria-hidden="true">🖼️</span>
                  <span>作品墙</span>
                  {artworks.length > 0 && <b>{artworks.length}</b>}
                </button>
                <button type="button" className="paper-finish-button" onClick={startFinish}>
                  <SparkleIcon size={16} />
                  画好啦
                </button>
              </div>
            </div>

            <div className={`atelier-paper ${mode === 'glitter' ? 'is-glitter' : ''}`}>
              <div className="atelier-paper-grain" aria-hidden="true" />
              <AtelierCanvas
                ref={canvasApi}
                mode={mode}
                color={color}
                size={size}
                stamp={stamp}
                onContentChange={setHasMarks}
              />
              {!hasMarks && (
                <div className="atelier-placeholder" aria-hidden="true">
                  <span className="placeholder-hand">☝️</span>
                  <strong>从一颗星星开始吧</strong>
                  <span>按住鼠标，或者用小手指画一画</span>
                </div>
              )}
              <span className="paper-corner-doodle doodle-a" aria-hidden="true">✧</span>
              <span className="paper-corner-doodle doodle-b" aria-hidden="true">✦</span>
              <span className="paper-corner-doodle doodle-c" aria-hidden="true">☁</span>
            </div>

            <div className="atelier-board-foot">
              <span>{currentMode.icon} {currentMode.hint}</span>
              <span className="atelier-foot-dot" />
              <span>{hasMarks ? '你的梦正在纸上发光' : '画错了也没关系，这里可以随时重来'}</span>
            </div>
          </div>

          <div className="atelier-console">
            <div className="atelier-tool-row">
              <div className="atelier-modes" role="group" aria-label="选择画笔">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`tool-mode-button ${mode === m.id ? 'is-active' : ''}`}
                    onClick={() => {
                      audio.uiClick()
                      setMode(m.id)
                    }}
                    aria-pressed={mode === m.id}
                  >
                    <span className="tool-mode-icon" aria-hidden="true">{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
              <div className="atelier-size-group" role="group" aria-label="选择线条粗细">
                {SIZES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    className={`size-dot-button ${size === s.value ? 'is-active' : ''}`}
                    onClick={() => {
                      audio.uiClick()
                      setSize(s.value)
                    }}
                    aria-label={`${s.label}号笔触`}
                    aria-pressed={size === s.value}
                  >
                    <i style={{ width: 4 + s.value * 0.55, height: 4 + s.value * 0.55 }} />
                  </button>
                ))}
              </div>
            </div>

            <div className="atelier-lower-row">
              <div className="atelier-colors" role="group" aria-label="选择颜色">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`color-swatch ${color === c ? 'is-active' : ''}`}
                    style={{ '--swatch': c } as CSSProperties}
                    onClick={() => {
                      audio.uiClick()
                      setColor(c)
                    }}
                    aria-label={`选择颜色 ${c}`}
                    aria-pressed={color === c}
                  >
                    <i />
                  </button>
                ))}
              </div>
              <div className="atelier-color-note">
                <span className="color-note-dot" style={{ background: color }} />
                <span>{mode === 'rainbow' ? '彩虹会自己变换颜色' : mode === 'magic' ? '魔法笔会撒下彩虹和星星' : mode === 'eraser' ? '橡皮轻轻擦' : `正在用 ${selectedStamp.label} 的魔法`}</span>
              </div>
            </div>

            {mode === 'stamp' && (
              <div className="atelier-stamp-row">
                {STAMPS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`stamp-button ${stamp === s.id ? 'is-active' : ''}`}
                    onClick={() => {
                      audio.uiClick()
                      setStamp(s.id)
                    }}
                    aria-pressed={stamp === s.id}
                  >
                    <span aria-hidden="true">{s.icon}</span>
                    <small>{s.label}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {toast && (
          <div className="atelier-toast" role="status">
            <SparkleIcon size={17} /> {toast}
          </div>
        )}

        {finishOpen && (
          <div
            className="atelier-finish-backdrop"
            onPointerDown={() => {
              audio.cancelNarration()
              setFinishOpen(false)
            }}
          >
            <section
              className="atelier-finish-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="finish-title"
              onPointerDown={(event) => event.stopPropagation()}
            >
              <span className="finish-ray finish-ray-a" aria-hidden="true" />
              <span className="finish-ray finish-ray-b" aria-hidden="true" />
              <div className="finish-heading">
                <span className="finish-kicker">
                  <SparkleIcon size={16} /> A NEW LITTLE DREAM
                </span>
                <h2 id="finish-title">你的画，正在发光。</h2>
                <p>这不是一张普通的纸，是你刚刚从心里变出来的一小片宇宙。</p>
              </div>
              <div className="finish-art-frame">
                <img src={preview} alt="你刚刚完成的画作" />
                <span className="finish-tape finish-tape-l" aria-hidden="true" />
                <span className="finish-tape finish-tape-r" aria-hidden="true" />
              </div>
              <div className="finish-actions">
                <button
                  type="button"
                  className="finish-secondary"
                  onClick={() => {
                    audio.cancelNarration()
                    setFinishOpen(false)
                  }}
                >
                  再画一会儿
                </button>
                <button type="button" className="finish-primary" onClick={confirmFinish}>
                  把它挂进星星墙 <span aria-hidden="true">✦</span>
                </button>
              </div>
              <button
                type="button"
                className="finish-download"
                onClick={() => {
                  if (preview) downloadArtwork(preview)
                  const message = '画作已经开始下载啦，可以打印出来贴在墙上。'
                  showToast(message)
                  say(message, 'narrator')
                }}
              >
                ↓ 保存这张画
              </button>
            </section>
          </div>
        )}

        {galleryOpen && (
          <div className="atelier-gallery-backdrop" onPointerDown={() => setGalleryOpen(false)}>
            <section
              className="atelier-gallery-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="gallery-title"
              onPointerDown={(event) => event.stopPropagation()}
            >
              <button type="button" className="modal-close" onClick={() => setGalleryOpen(false)} aria-label="关闭作品墙">
                <span aria-hidden="true">×</span>
              </button>
              <span className="eyebrow">YOUR LITTLE GALLERY</span>
              <h2 id="gallery-title">云朵作品墙</h2>
              <p>每一幅画都是独一无二的，就像你一样。</p>
              {artworks.length === 0 ? (
                <div className="gallery-empty">
                  <span aria-hidden="true">🖼️</span>
                  <strong>墙上还空着呢</strong>
                  <p>按下「画好啦」，你的第一幅小宇宙就会挂上来。</p>
                </div>
              ) : (
                <div className="gallery-grid">
                  {artworks.map((art, i) => (
                    <figure key={i} className="gallery-piece" style={{ '--i': i } as CSSProperties}>
                      <img src={art} alt={`作品 ${i + 1}`} />
                      <figcaption>
                        <span>我的小宇宙 · {i + 1}</span>
                        <button type="button" onClick={() => downloadArtwork(art)} aria-label={`下载作品 ${i + 1}`}>
                          ↓
                        </button>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
              <div className="gallery-foot">
                <span>画作只保存在这次玩耍里，不会被分享给任何人。</span>
                <button
                  type="button"
                  className="finish-primary gallery-close-button"
                  onClick={() => setGalleryOpen(false)}
                >
                  继续画
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </GameFrame>
  )
}
