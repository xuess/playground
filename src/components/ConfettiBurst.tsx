import { useEffect, useRef } from 'react'

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  gravity: number
  drag: number
  size: number
  rotation: number
  spin: number
  color: string
  shape: 'star' | 'circle' | 'ribbon' | 'heart'
  life: number
  ttl: number
}

const COLORS = ['#ff8fbf', '#ffd166', '#8be7d3', '#b9a6ff', '#8fd7ff', '#ffb17a', '#fff3c4', '#f496c8']

function starPath(ctx: CanvasRenderingContext2D, radius: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

export function ConfettiBurst({ active, bursts = 3 }: { active: boolean; bursts?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let alive = true
    let frame = 0
    const particles: Particle[] = []
    const start = performance.now()
    const timers: number[] = []

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    }
    resize()
    window.addEventListener('resize', resize)

    const burst = (originX: number, originY: number, amount: number, power: number) => {
      for (let i = 0; i < amount; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = power * (0.35 + Math.random() * 0.9)
        const shapeRoll = Math.random()
        particles.push({
          x: originX + (Math.random() - 0.5) * 40,
          y: originY + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - power * 0.4,
          gravity: 0.09 + Math.random() * 0.08,
          drag: 0.987,
          size: 4 + Math.random() * 10,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.22,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          shape: shapeRoll > 0.58 ? 'ribbon' : shapeRoll > 0.36 ? 'star' : shapeRoll > 0.15 ? 'circle' : 'heart',
          life: 0,
          ttl: 150 + Math.random() * 110,
        })
      }
    }

    burst(width * 0.5, height * 0.42, 90, 12)
    for (let b = 0; b < bursts; b++) {
      timers.push(
        window.setTimeout(() => {
          burst(width * (0.15 + Math.random() * 0.7), height * (0.24 + Math.random() * 0.16), 42, 10)
        }, 420 + b * 540),
      )
    }

    const draw = (now: number) => {
      if (!alive) return
      frame++
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      const elapsed = (now - start) / 1000
      const gravityScale = 1
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life++
        p.vx *= p.drag
        p.vy = p.vy * p.drag + p.gravity * gravityScale
        p.x += p.vx
        p.y += p.vy
        p.rotation += p.spin
        const t = p.life / p.ttl
        if (t >= 1 || p.y > height + 80) {
          particles.splice(i, 1)
          continue
        }
        const alpha = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.globalAlpha = alpha
        ctx.fillStyle = p.color
        if (p.shape === 'star') {
          starPath(ctx, p.size * 1.25)
          ctx.fill()
        } else if (p.shape === 'ribbon') {
          ctx.scale(1, 0.38)
          ctx.beginPath()
          ctx.roundRect(-p.size * 0.8, -p.size, p.size * 1.6, p.size * 2, p.size * 0.7)
          ctx.fill()
        } else if (p.shape === 'heart') {
          ctx.beginPath()
          ctx.moveTo(0, p.size * 0.7)
          ctx.bezierCurveTo(-p.size * 1.6, -p.size * 0.1, -p.size * 0.7, -p.size * 0.8, 0, -p.size * 0.3)
          ctx.bezierCurveTo(p.size * 0.7, -p.size * 0.8, p.size * 1.6, -p.size * 0.1, 0, p.size * 0.7)
          ctx.fill()
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      if (particles.length > 0 || elapsed < 5) {
        requestAnimationFrame(draw)
      } else {
        ctx.clearRect(0, 0, width, height)
      }
    }
    requestAnimationFrame(draw)

    return () => {
      alive = false
      window.removeEventListener('resize', resize)
      timers.forEach((t) => window.clearTimeout(t))
      cancelAnimationFrame(frame)
    }
  }, [active, bursts])

  if (!active) return null
  return <canvas ref={canvasRef} className="confetti-canvas" aria-hidden="true" />
}
