import { Html, useCursor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { GameFrame } from '../components/Shell'
import { GAME_BY_ID, GameProps } from '../lib/games'
import { audio } from '../lib/audio'
import { say, useNarration } from '../lib/narration'
import { useMediaQuery } from '../lib/utils'
import { StarIcon } from '../components/Icons'
import { MoteField } from '../components/MoteField'

type FruitId = 'strawberry' | 'star' | 'blueberry'

const FRUITS: Array<{ id: FruitId; emoji: string; label: string; color: string }> = [
  { id: 'strawberry', emoji: '🍓', label: '草莓果', color: '#ff8fab' },
  { id: 'star', emoji: '⭐', label: '星星果', color: '#ffd35e' },
  { id: 'blueberry', emoji: '🫐', label: '蓝莓果', color: '#8f9fe8' },
]

type CritterId = 'bunny' | 'bear' | 'cat'

type CritterInfo = {
  id: CritterId
  name: string
  color: string
  light: string
  dark: string
  favorite: FruitId
  flower: string
  intro: string
  petLine: string
  feedLine: string
  favoriteLine: string
  fullLine: string
}

const CRITTERS: CritterInfo[] = [
  {
    id: 'bunny',
    name: '棉棉',
    color: '#ffaccd',
    light: '#ffe0eb',
    dark: '#d9648f',
    favorite: 'strawberry',
    flower: '#ffb3cc',
    intro: '摸摸我的软耳朵～',
    petLine: '呼噜呼噜，好舒服！',
    feedLine: '谢谢你的果果！',
    favoriteLine: '哇！是我最爱的草莓！',
    fullLine: '我心里开出一朵小花啦！',
  },
  {
    id: 'bear',
    name: '布布',
    color: '#8de0bd',
    light: '#dcfaea',
    dark: '#3f9474',
    favorite: 'star',
    flower: '#a6e4bf',
    intro: '想要一个大大的抱抱！',
    petLine: '抱抱收到，暖乎乎的！',
    feedLine: '咔嚓咔嚓，真好吃！',
    favoriteLine: '星星果亮晶晶，最喜欢啦！',
    fullLine: '我现在是世界上最开心的熊！',
  },
  {
    id: 'cat',
    name: '点点',
    color: '#ffc57d',
    light: '#ffebcb',
    dark: '#b97734',
    favorite: 'blueberry',
    flower: '#ffe09b',
    intro: '愿意陪我玩一会儿吗？',
    petLine: '咪呜～再摸一下下！',
    feedLine: '这个果子圆滚滚的！',
    favoriteLine: '蓝莓果是我的小宝藏！',
    fullLine: '我要开心得翻跟头啦！',
  },
]

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

const HEART_GEOMETRY = (() => {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0.28)
  shape.bezierCurveTo(0.36, 0.65, 0.9, 0.25, 0.45, -0.24)
  shape.bezierCurveTo(0.22, -0.48, 0, -0.6, 0, -0.82)
  shape.bezierCurveTo(0, -0.6, -0.22, -0.48, -0.45, -0.24)
  shape.bezierCurveTo(-0.9, 0.25, -0.36, 0.65, 0, 0.28)
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 2,
  })
  geom.center()
  return geom
})()

const STAR_GEOMETRY = (() => {
  const shape = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.5 : 0.23
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  shape.closePath()
  const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.03, bevelSegments: 2 })
  geom.center()
  return geom
})()

function Heart({
  index,
  color = '#ff86a8',
}: {
  index: number
  color?: string
}) {
  const ref = useRef<THREE.Mesh>(null)
  const start = useRef(performance.now() + index * 70)
  const offset = useMemo(
    () => ({
      x: Math.sin(index * 9.7) * 0.28,
      z: 0.44 + Math.cos(index * 4.3) * 0.12,
      speed: 0.8 + Math.random() * 0.32,
      spin: (Math.random() - 0.5) * 1.1,
    }),
    [index],
  )
  useFrame(() => {
    if (!ref.current) return
    const t = (performance.now() - start.current) / 1000
    const life = Math.max(0, Math.min(1, t / 1.2))
    ref.current.position.set(offset.x + Math.sin(t * 3 + index) * 0.14, 0.35 + t * 0.95, offset.z)
    ref.current.rotation.z = Math.sin(t * 4 + index) * 0.25
    ref.current.rotation.y = t * offset.spin
    const s = Math.sin(Math.min(1, t * 3.5) * Math.PI * 0.5) * (1 - life * 0.4)
    ref.current.scale.setScalar(Math.max(0.001, s * offset.speed * 0.19))
    ref.current.visible = t < 1.25
  })
  return (
    <mesh ref={ref} geometry={HEART_GEOMETRY} position={[0, 0, 0.42]}>
      <meshStandardMaterial color={index % 3 === 0 ? '#ffd2e2' : color} emissive={color} emissiveIntensity={0.22} roughness={0.35} />
    </mesh>
  )
}

function HeartCloud({ burst }: { burst: number }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (burst === 0) return
    setShow(true)
    const timer = window.setTimeout(() => setShow(false), 1500)
    return () => window.clearTimeout(timer)
  }, [burst])
  if (!show) return null
  return (
    <group position={[0, 1.45, 0]}>
      {Array.from({ length: 6 }, (_, i) => (
        <Heart key={`${burst}-${i}`} index={i} />
      ))}
    </group>
  )
}

function FruitShape({ id, scale = 1 }: { id: FruitId; scale?: number }) {
  if (id === 'star') {
    return (
      <group scale={scale}>
        <mesh geometry={STAR_GEOMETRY}>
          <meshStandardMaterial color="#ffd95f" emissive="#ffbf35" emissiveIntensity={0.35} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.2, 0]} scale={0.14}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#83d59c" />
        </mesh>
      </group>
    )
  }
  if (id === 'blueberry') {
    return (
      <group scale={scale}>
        <mesh scale={[0.82, 1, 0.82]}>
          <sphereGeometry args={[0.25, 18, 14]} />
          <meshStandardMaterial color="#758ee0" emissive="#607ee2" emissiveIntensity={0.2} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.09, 0.025, 6, 12]} />
          <meshStandardMaterial color="#5e916f" />
        </mesh>
      </group>
    )
  }
  return (
    <group scale={scale} rotation={[0, 0, 0.1]}>
      <mesh scale={[0.9, 1.15, 0.9]}>
        <sphereGeometry args={[0.24, 18, 16]} />
        <meshStandardMaterial color="#ff708e" emissive="#ff527a" emissiveIntensity={0.18} roughness={0.45} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[Math.cos((i / 5) * Math.PI * 2) * 0.12, 0.27, Math.sin((i / 5) * Math.PI * 2) * 0.12]} rotation={[1.3, (i / 5) * Math.PI * 2, 0]} scale={[0.12, 0.03, 0.2]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#72c48a" />
        </mesh>
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[Math.sin(i * 4.4) * 0.14, Math.cos(i * 2.1) * 0.18, 0.205 + Math.sin(i * 1.4) * 0.05]} scale={0.015}>
          <sphereGeometry args={[1, 6, 5]} />
          <meshBasicMaterial color="#ffe7a8" />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Critter                                                             */
/* ------------------------------------------------------------------ */

function Critter({
  info,
  position,
  scale,
  hearts,
  fedFruit,
  feedSignal,
  interaction,
  happy,
  onTap,
}: {
  info: CritterInfo
  position: [number, number, number]
  scale: number
  hearts: number
  fedFruit: FruitId
  feedSignal: number
  interaction: number
  happy: boolean
  onTap: () => void
}) {
  const root = useRef<THREE.Group>(null)
  const squish = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const leftEar = useRef<THREE.Group>(null)
  const rightEar = useRef<THREE.Group>(null)
  const eyes = useRef<THREE.Group>(null)
  const mouth = useRef<THREE.Group>(null)
  const fruitRef = useRef<THREE.Group>(null)
  const feedStart = useRef(-1)
  const reactionStart = useRef(-1)
  const [hovered, setHovered] = useState(false)
  const [burst, setBurst] = useState(0)
  useCursor(hovered)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')

  useEffect(() => {
    if (interaction === 0) return
    reactionStart.current = performance.now()
    setBurst((b) => b + 1)
  }, [interaction])

  useEffect(() => {
    if (feedSignal === 0) return
    feedStart.current = performance.now()
    if (fruitRef.current) fruitRef.current.visible = true
  }, [feedSignal])

  useFrame(({ clock }, delta) => {
    if (!root.current || !squish.current || !head.current) return
    const t = clock.elapsedTime
    const now = performance.now()
    const idleBob = reduced ? 0 : Math.sin(t * 1.45 + position[0]) * 0.028
    let jump = 0
    let squash = 1
    if (reactionStart.current > 0) {
      const age = (now - reactionStart.current) / 1000
      if (age < 0.7) {
        jump = Math.sin(Math.min(1, age / 0.65) * Math.PI) * 0.42
        squash = 1 + Math.sin(age * 19) * 0.09 * (1 - age / 0.7)
      }
    }
    if (happy && !reduced) {
      jump += Math.max(0, Math.sin(t * 3.2 + position[0] * 2)) * 0.07
    }
    root.current.position.y = idleBob + jump
    const hoverScale = hovered ? 1.045 : 1
    root.current.scale.x = THREE.MathUtils.damp(root.current.scale.x, scale * hoverScale, 6, delta)
    root.current.scale.y = THREE.MathUtils.damp(root.current.scale.y, scale * hoverScale, 6, delta)
    root.current.scale.z = THREE.MathUtils.damp(root.current.scale.z, scale * hoverScale, 6, delta)
    root.current.rotation.y = Math.sin(t * 0.65 + position[0]) * 0.06
    squish.current.scale.set(1 / Math.max(0.82, squash), squash, 1 / Math.max(0.82, squash))
    head.current.rotation.z = Math.sin(t * 1.1 + position[0] * 3) * 0.045
    head.current.rotation.y = Math.sin(t * 0.72 + position[2]) * 0.06

    const earWiggle = Math.sin(t * 2.2 + position[0]) * 0.06
    if (leftEar.current) leftEar.current.rotation.z = 0.16 + earWiggle
    if (rightEar.current) rightEar.current.rotation.z = -0.16 - earWiggle

    if (eyes.current) {
      const cycle = (t + position[0] * 1.4) % 4.3
      eyes.current.scale.y = cycle < 0.13 ? 0.12 : 1
    }

    if (fruitRef.current) {
      if (feedStart.current > 0) {
        const age = (now - feedStart.current) / 1000
        if (age < 0.95) {
          fruitRef.current.visible = true
          const p = Math.min(1, age / 0.6)
          const eased = 1 - Math.pow(1 - p, 3)
          fruitRef.current.position.set(0.62 - eased * 0.62, 2.2 - eased * 0.95 + Math.sin(p * Math.PI) * 0.4, 0.38 + eased * 0.16)
          fruitRef.current.rotation.y = age * 4
          fruitRef.current.scale.setScalar(0.9 - p * 0.28)
          if (mouth.current) mouth.current.scale.y = 1 + Math.sin(Math.min(1, age / 0.45) * Math.PI) * 0.9
        } else {
          fruitRef.current.visible = false
          feedStart.current = -1
          if (mouth.current) mouth.current.scale.y = 1
        }
      }
    }
  })

  const isBunny = info.id === 'bunny'
  const isBear = info.id === 'bear'
  const isCat = info.id === 'cat'

  return (
    <group position={position}>
      <group ref={root} scale={scale}>
        {/* soft grass cushion */}
        <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[0.86, 32]} />
          <meshStandardMaterial color={info.flower} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.84, 0.93, 36]} />
          <meshBasicMaterial color="#fff7e9" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
        {Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.cos(a) * 0.78, 0.01, Math.sin(a) * 0.78]} scale={[0.06, 0.02, 0.06]}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#fff1cc" />
            </mesh>
          )
        })}

        <group ref={squish}>
          {/* body */}
          <mesh position={[0, 0.66, 0]} castShadow>
            <sphereGeometry args={[0.63, 28, 22]} />
            <meshStandardMaterial color={info.color} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.58, 0.48]} scale={[0.37, 0.4, 0.16]}>
            <sphereGeometry args={[1, 18, 14]} />
            <meshStandardMaterial color={info.light} roughness={0.8} />
          </mesh>
          {/* arms and feet */}
          {[-0.5, 0.5].map((x, i) => (
            <mesh key={i} position={[x, 0.72, 0.26]} scale={[0.19, 0.28, 0.2]} rotation={[0, 0, x > 0 ? -0.5 : 0.5]}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color={info.color} roughness={0.72} />
            </mesh>
          ))}
          {[-0.27, 0.27].map((x, i) => (
            <mesh key={i} position={[x, 0.055, 0.3]} scale={[0.24, 0.13, 0.29]} castShadow>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color={info.light} roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, 0.5, -0.53]} scale={0.24}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={info.light} roughness={0.85} />
          </mesh>

          {/* head */}
          <group ref={head} position={[0, 1.28, 0.02]}>
            <mesh castShadow>
              <sphereGeometry args={[0.61, 32, 26]} />
              <meshStandardMaterial color={info.color} roughness={0.68} />
            </mesh>
            {/* ears */}
            {isBunny && (
              <>
                <group ref={leftEar} position={[-0.3, 0.5, 0.02]} rotation={[0, 0, 0.16]}>
                  <mesh scale={[0.14, 0.4, 0.11]}>
                    <sphereGeometry args={[1, 18, 18]} />
                    <meshStandardMaterial color={info.color} roughness={0.7} />
                  </mesh>
                  <mesh position={[0, 0.03, 0.06]} scale={[0.075, 0.31, 0.04]}>
                    <sphereGeometry args={[1, 14, 14]} />
                    <meshStandardMaterial color="#ff9dbb" roughness={0.9} />
                  </mesh>
                </group>
                <group ref={rightEar} position={[0.3, 0.5, 0.02]} rotation={[0, 0, -0.16]}>
                  <mesh scale={[0.14, 0.4, 0.11]}>
                    <sphereGeometry args={[1, 18, 18]} />
                    <meshStandardMaterial color={info.color} roughness={0.7} />
                  </mesh>
                  <mesh position={[0, 0.03, 0.06]} scale={[0.075, 0.31, 0.04]}>
                    <sphereGeometry args={[1, 14, 14]} />
                    <meshStandardMaterial color="#ff9dbb" roughness={0.9} />
                  </mesh>
                </group>
              </>
            )}
            {isBear && (
              <>
                <mesh position={[-0.45, 0.35, 0]} scale={[0.22, 0.22, 0.13]}>
                  <sphereGeometry args={[1, 16, 14]} />
                  <meshStandardMaterial color={info.color} roughness={0.75} />
                </mesh>
                <mesh position={[-0.45, 0.35, 0.09]} scale={[0.11, 0.11, 0.06]}>
                  <sphereGeometry args={[1, 12, 10]} />
                  <meshStandardMaterial color="#a4dabd" roughness={0.9} />
                </mesh>
                <mesh position={[0.45, 0.35, 0]} scale={[0.22, 0.22, 0.13]}>
                  <sphereGeometry args={[1, 16, 14]} />
                  <meshStandardMaterial color={info.color} roughness={0.75} />
                </mesh>
                <mesh position={[0.45, 0.35, 0.09]} scale={[0.11, 0.11, 0.06]}>
                  <sphereGeometry args={[1, 12, 10]} />
                  <meshStandardMaterial color="#a4dabd" roughness={0.9} />
                </mesh>
              </>
            )}
            {isCat && (
              <>
                <group ref={leftEar} position={[-0.36, 0.4, 0]} rotation={[0, 0, 0.18]}>
                  <mesh rotation={[0, 0, 0.06]}>
                    <coneGeometry args={[0.2, 0.42, 14]} />
                    <meshStandardMaterial color={info.color} roughness={0.7} />
                  </mesh>
                  <mesh position={[0, -0.03, 0.09]} scale={[0.09, 0.18, 0.04]}>
                    <coneGeometry args={[1, 1, 10]} />
                    <meshStandardMaterial color="#ffb7b0" roughness={0.9} />
                  </mesh>
                </group>
                <group ref={rightEar} position={[0.36, 0.4, 0]} rotation={[0, 0, -0.18]}>
                  <mesh rotation={[0, 0, -0.06]}>
                    <coneGeometry args={[0.2, 0.42, 14]} />
                    <meshStandardMaterial color={info.color} roughness={0.7} />
                  </mesh>
                  <mesh position={[0, -0.03, 0.09]} scale={[0.09, 0.18, 0.04]}>
                    <coneGeometry args={[1, 1, 10]} />
                    <meshStandardMaterial color="#ffb7b0" roughness={0.9} />
                  </mesh>
                </group>
              </>
            )}

            {/* face */}
            <group ref={eyes} position={[0, 0.02, 0.56]}>
              {[-0.21, 0.21].map((x, i) => (
                <group key={i} position={[x, 0.04, 0.02]}>
                  <mesh scale={[0.062, 0.085, 0.04]}>
                    <sphereGeometry args={[1, 14, 12]} />
                    <meshBasicMaterial color="#4e3b4d" />
                  </mesh>
                  <mesh position={[0.02, 0.035, 0.032]} scale={0.018}>
                    <sphereGeometry args={[1, 8, 6]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                </group>
              ))}
            </group>
            <mesh position={[0, -0.12, 0.55]} scale={[0.26, 0.19, 0.09]}>
              <sphereGeometry args={[1, 20, 16]} />
              <meshStandardMaterial color={info.light} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.1, 0.63]} scale={[0.07, 0.05, 0.035]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color={info.dark} roughness={0.5} />
            </mesh>
            <group ref={mouth} position={[0, -0.21, 0.62]}>
              <mesh rotation={[0, 0, Math.PI]} scale={[0.08, 0.045, 0.02]}>
                <torusGeometry args={[1, 0.25, 6, 12, Math.PI]} />
                <meshBasicMaterial color={info.dark} />
              </mesh>
            </group>
            {[-0.38, 0.38].map((x, i) => (
              <mesh key={i} position={[x, -0.08, 0.5]} scale={[0.11, 0.06, 0.02]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshBasicMaterial color="#ff94ad" transparent opacity={0.45} />
              </mesh>
            ))}
            {isCat &&
              [-1, 1].map((dir) =>
                [0, 1].map((line) => (
                  <mesh key={`${dir}-${line}`} position={[0.4 * dir, -0.03 - line * 0.06, 0.55]} rotation={[0, 0, dir * (0.06 + line * 0.1)]}>
                    <boxGeometry args={[0.24, 0.008, 0.008]} />
                    <meshBasicMaterial color="#e2b37f" />
                  </mesh>
                )),
              )}
            {happy && (
              <group position={[0.37, 0.47, 0.15]} rotation={[0.1, 0.2, 0.2]}>
                <mesh geometry={STAR_GEOMETRY} scale={0.22}>
                  <meshStandardMaterial color="#ffdd64" emissive="#ffc52e" emissiveIntensity={0.55} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        <group ref={fruitRef} visible={false} position={[0.6, 2.1, 0.5]}>
          <FruitShape id={fedFruit} scale={0.8} />
        </group>
        <HeartCloud burst={burst} />

        {/* generous invisible touch target */}
        <mesh
          visible={true}
          position={[0, 0.95, 0.1]}
          onPointerOver={(event) => {
            event.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
          onClick={(event) => {
            event.stopPropagation()
            onTap()
          }}
        >
          <sphereGeometry args={[0.98, 12, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>

        <Html center position={[0, 2.17, 0]} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`critter-tag ${happy ? 'is-happy' : ''}`} style={{ '--critter-color': info.color, '--critter-deep': info.dark } as React.CSSProperties}>
            <div className="critter-tag-main">
              <strong>{info.name}</strong>
              <span className="critter-heart-row" aria-label={`${hearts} 颗心`}>
                {[0, 1, 2].map((i) => (
                  <i key={i} className={i < hearts ? 'is-full' : ''}>
                    ♥
                  </i>
                ))}
              </span>
            </div>
            <span className="critter-tag-message">
              {happy ? '今天超级幸福！' : hearts > 0 ? '还想和你玩～' : info.intro}
            </span>
          </div>
        </Html>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Meadow scenery                                                      */
/* ------------------------------------------------------------------ */

function Daisy({
  position,
  color = '#ffc6d8',
  scale = 1,
}: {
  position: [number, number, number]
  color?: string
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.012, 0.018, 0.32, 5]} />
        <meshStandardMaterial color="#77bd8d" />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.09, 0.34, Math.sin(a) * 0.09]} scale={[0.045, 0.025, 0.08]} rotation={[0, -a, 0]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>
        )
      })}
      <mesh position={[0, 0.35, 0]} scale={0.04}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color="#ffd96a" emissive="#ffce4b" emissiveIntensity={0.3} />
      </mesh>
    </group>
  )
}

function Butterfly({ seed = 0 }: { seed?: number }) {
  const ref = useRef<THREE.Group>(null)
  const wingL = useRef<THREE.Mesh>(null)
  const wingR = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (0.32 + seed * 0.03) + seed * 2.5
    if (ref.current) {
      ref.current.position.set(Math.sin(t) * 3.8 + seed * 0.3, 2.4 + Math.sin(t * 2.3) * 0.6, -1.6 + Math.cos(t) * 2.3)
      ref.current.rotation.y = Math.sin(t) * 0.6
    }
    const flap = Math.sin(clock.elapsedTime * 10 + seed) * 0.6
    if (wingL.current) wingL.current.rotation.y = flap
    if (wingR.current) wingR.current.rotation.y = -flap
  })
  return (
    <group ref={ref} scale={0.55}>
      <mesh>
        <sphereGeometry args={[0.035, 8, 6]} />
        <meshStandardMaterial color="#8b6d72" />
      </mesh>
      <mesh ref={wingL} position={[-0.08, 0, 0]} rotation={[0, 0.4, 0]}>
        <circleGeometry args={[0.13, 12]} />
        <meshStandardMaterial color={seed % 2 ? '#ffd276' : '#ffb3d4'} side={THREE.DoubleSide} transparent opacity={0.88} />
      </mesh>
      <mesh ref={wingR} position={[0.08, 0, 0]} rotation={[0, -0.4, 0]}>
        <circleGeometry args={[0.13, 12]} />
        <meshStandardMaterial color={seed % 2 ? '#ffd276' : '#ffb3d4'} side={THREE.DoubleSide} transparent opacity={0.88} />
      </mesh>
    </group>
  )
}

function Meadow() {
  const flowers = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2 + 0.25
        const r = 2.2 + (i % 4) * 0.62
        return {
          position: [Math.cos(a) * r, Math.sin(i * 2.2) * 0.04, Math.sin(a) * r * 0.75 - 0.3] as [number, number, number],
          color: ['#ffc3d7', '#ffe298', '#c7b7ff', '#b9ecd2', '#ffd0ad'][i % 5],
          scale: 0.72 + (i % 3) * 0.23,
        }
      }),
    [],
  )
  return (
    <group>
      {/* rolling hills */}
      {[
        [-8, -4.8, -8, 7.5, 3.6, 4.2, '#a7dcb4'],
        [8, -5, -9, 8, 3.8, 4.5, '#b8e8c1'],
        [0, -5.5, -13, 12, 4.2, 5, '#99d5b3'],
      ].map(([x, y, z, sx, sy, sz, color], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]} scale={[sx as number, sy as number, sz as number]}>
          <sphereGeometry args={[1, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={color as string} roughness={1} />
        </mesh>
      ))}
      {/* main meadow */}
      <mesh position={[0, -0.25, -0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[5.8, 64]} />
        <meshStandardMaterial color="#88d38b" roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.2, -1.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.4, 64]} />
        <meshStandardMaterial color="#a1e2a0" roughness={1} transparent opacity={0.8} />
      </mesh>
      <mesh position={[0, -0.3, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.9, 4.05, 64]} />
        <meshBasicMaterial color="#fff3c9" transparent opacity={0.5} />
      </mesh>

      <Bunting />
      <MeadowTree position={[-4.1, 0.25, -2.1]} scale={1.15} color="#f3a2c2" fruit="#ffe2a1" />
      <MeadowTree position={[4.0, 0.2, -2.4]} scale={1.0} color="#ab97f2" fruit="#ffd0e1" />
      <MeadowTree position={[-2.8, 0.15, -4.3]} scale={0.66} color="#82cdb0" />
      <BigMushroom position={[-3.6, 0.3, 1.4]} scale={0.8} cap="#bc8ede" />
      <BigMushroom position={[3.85, 0.25, 1.25]} scale={0.65} cap="#ffa6c8" />
      <BigMushroom position={[3.2, 0.2, 2.1]} scale={0.42} cap="#94dcbb" small />
      {flowers.map((f, i) => (
        <Daisy key={i} position={f.position} color={f.color} scale={f.scale} />
      ))}
      {[
        [-3.6, 0.4, 1.5],
        [3.6, 0.3, 1.1],
        [-4.1, 0.2, -2.2],
        [4.3, 0.2, -2.5],
      ].map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]} scale={0.8 + i * 0.08}>
          <mesh position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.05, 0.09, 0.26, 8]} />
            <meshStandardMaterial color="#fff1de" />
          </mesh>
          <mesh position={[0, 0.31, 0]} scale={[0.28, 0.15, 0.28]}>
            <sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={i % 2 ? '#ffaeca' : '#b5a6ff'} roughness={0.6} />
          </mesh>
          <mesh position={[0.08, 0.35, 0.15]} scale={0.025}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#fff9e7" />
          </mesh>
        </group>
      ))}
      <Butterfly seed={0} />
      <Butterfly seed={1} />
      <Butterfly seed={2} />
      <MoteField count={34} scale={[9, 3.2, 5]} position={[0, 1.8, -1]} size={0.1} speed={0.22} drift={0.18} color="#fff7cd" opacity={0.8} />
      <MoteField count={12} scale={[7, 2, 4]} position={[0, 1.1, 0]} size={0.13} speed={0.18} drift={0.2} color="#ffd8eb" opacity={0.55} />
    </group>
  )
}


function MeadowTree({
  position,
  scale = 1,
  color = '#ffb3cf',
  fruit = '#ffe29a',
}: {
  position: [number, number, number]
  scale?: number
  color?: string
  fruit?: string
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.08, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.18, 2.1, 8]} />
        <meshStandardMaterial color="#a87a79" roughness={0.9} />
      </mesh>
      <mesh position={[0.2, 1.9, 0.08]} rotation={[0, 0, -0.5]} castShadow>
        <cylinderGeometry args={[0.05, 0.08, 0.85, 7]} />
        <meshStandardMaterial color="#a87a79" roughness={0.9} />
      </mesh>
      <mesh position={[0.22, 2.5, 0.1]} castShadow>
        <sphereGeometry args={[0.72, 18, 14]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[-0.4, 2.25, 0.1]} castShadow>
        <sphereGeometry args={[0.48, 16, 12]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0.72, 2.22, 0.04]} castShadow>
        <sphereGeometry args={[0.42, 16, 12]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0.3, 2.95, 0.15]} scale={0.13}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={fruit} emissive={fruit} emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[-0.35, 2.6, 0.53]} scale={0.09}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={fruit} emissive={fruit} emissiveIntensity={0.35} />
      </mesh>
      <MoteField count={5} scale={[1.6, 1.5, 1.3]} position={[0, 2.4, 0]} size={0.055} color={fruit} opacity={0.7} />
    </group>
  )
}

function BigMushroom({
  position,
  scale = 1,
  cap = '#bd8ee0',
  small = false,
}: {
  position: [number, number, number]
  scale?: number
  cap?: string
  small?: boolean
}) {
  const r = small ? 0.33 : 0.58
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, r * 0.5, 0]} castShadow>
        <cylinderGeometry args={[r * 0.3, r * 0.44, r, 10]} />
        <meshStandardMaterial color="#f1ddc8" roughness={0.9} />
      </mesh>
      <mesh position={[0, r * 1.04, 0]} scale={[r * 1.6, r * 0.62, r * 1.4]} castShadow>
        <sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={cap} roughness={0.6} emissive={cap} emissiveIntensity={0.1} />
      </mesh>
      {!small &&
        [
          [-0.5, 1.2, 0.45, 0.07],
          [0.55, 1.15, 0.35, 0.05],
          [0.15, 1.4, 0.1, 0.04],
        ].map(([x, y, z, s], i) => (
          <mesh key={i} position={[x, y, z]} scale={s}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#fff2d9" />
          </mesh>
        ))}
    </group>
  )
}

function Bunting() {
  const { geometry, positions } = useMemo(() => {
    const points = [new THREE.Vector3(-4.5, 3.65, -2.5), new THREE.Vector3(0, 3.0, -2.7), new THREE.Vector3(4.5, 3.65, -2.5)]
    const curve = new THREE.CatmullRomCurve3(points)
    const geometry = new THREE.TubeGeometry(curve, 30, 0.011, 4, false)
    const positions = Array.from({ length: 11 }, (_, i) => curve.getPoint((i + 0.5) / 11))
    return { geometry, positions }
  }, [])
  const colors = ['#ffc0d8', '#ffe096', '#aee8cf', '#c3b1ff', '#ffa98c']
  return (
    <group>
      <mesh geometry={geometry}>
        <meshBasicMaterial color="#eadccb" transparent opacity={0.75} />
      </mesh>
      {positions.map((p, i) => (
        <mesh key={i} position={[p.x, p.y - 0.09, p.z]} rotation={[0, 0, Math.PI]} scale={[1, 1.2, 1]}>
          <coneGeometry args={[0.11, 0.24, 3]} />
          <meshStandardMaterial color={colors[i % colors.length]} side={THREE.DoubleSide} roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

function CritterScene({
  mobile,
  hearts,
  fedFruits,
  feedSignals,
  interactions,
  onTap,
}: {
  mobile: boolean
  hearts: number[]
  fedFruits: FruitId[]
  feedSignals: number[]
  interactions: number[]
  onTap: (i: number) => void
}) {
  const { camera } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.position.set(0, mobile ? 2.25 : 2.4, mobile ? 12.5 : 8.2)
    cam.fov = mobile ? 48 : 42
    cam.updateProjectionMatrix()
    cam.lookAt(0, 1.02, 0)
  }, [camera, mobile])

  const desktopPositions: Array<[number, number, number]> = [
    [-2.15, 0.12, 0.3],
    [0.05, 0.08, 0.8],
    [2.2, 0.1, 0.2],
  ]
  const mobilePositions: Array<[number, number, number]> = [
    [-1.33, 0.16, 0.45],
    [1.33, 0.12, 0.25],
    [0, 0.2, -1.25],
  ]
  const scales = mobile ? [0.92, 0.92, 0.86] : [1.08, 1, 1.04]
  return (
    <>
      <ambientLight intensity={0.5} color="#fff4e7" />
      <hemisphereLight args={['#fff0d0', '#77b78e', 0.8]} />
      <directionalLight
        position={[4, 8, 6]}
        intensity={2.65}
        color="#fff0c8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0008}
      />
      <pointLight position={[-5, 3, 4]} intensity={12} color="#ffaed1" distance={12} decay={2} />
      <pointLight position={[5, 2.4, 2]} intensity={8} color="#b5f4dc" distance={10} decay={2} />
      <Meadow />
      {CRITTERS.map((info, i) => (
        <Critter
          key={info.id}
          info={info}
          position={(mobile ? mobilePositions : desktopPositions)[i]}
          scale={scales[i]}
          hearts={hearts[i]}
          fedFruit={fedFruits[i]}
          feedSignal={feedSignals[i]}
          interaction={interactions[i]}
          happy={hearts[i] >= 3}
          onTap={() => onTap(i)}
        />
      ))}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Game                                                                */
/* ------------------------------------------------------------------ */

const CRITTER_VOICE: Record<CritterId, string> = { bunny: 'mian', bear: 'bu', cat: 'dian' }

export function CrittersGame({ onExit, onComplete, muted, onToggleSound }: GameProps) {
  useNarration('critters_', 'critters_intro')
  const mobile = useMediaQuery('(max-width: 760px)')
  const [hearts, setHearts] = useState([0, 0, 0])
  const [selectedFruit, setSelectedFruit] = useState<FruitId | null>(null)
  const [fedFruits, setFedFruits] = useState<FruitId[]>(['strawberry', 'star', 'blueberry'])
  const [feedSignals, setFeedSignals] = useState([0, 0, 0])
  const [interactions, setInteractions] = useState([0, 0, 0])
  const [message, setMessage] = useState('挑一个喜欢的小伙伴，轻轻点一下它吧。')
  const [completed, setCompleted] = useState(false)
  const completeSent = useRef(false)
  const onCompleteRef = useRef(onComplete)
  const total = hearts.reduce((a, b) => a + b, 0)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    if (total >= 9 && !completeSent.current) {
      completeSent.current = true
      setCompleted(true)
      setMessage('云兽谷开花啦！三位好朋友都在为你跳舞！')
      audio.levelUp()
      const timer = window.setTimeout(() => onCompleteRef.current('critters'), 1700)
      return () => window.clearTimeout(timer)
    }
  }, [total])

  const tapCritter = (index: number) => {
    if (completed) return
    const info = CRITTERS[index]
    const current = hearts[index]
    const fruit = selectedFruit
    const fruitInfo = fruit ? FRUITS.find((f) => f.id === fruit)! : null
    const next = [...hearts]
    const nextFed = [...fedFruits]
    const nextFeedSignals = [...feedSignals]
    const nextInteractions = [...interactions]
    nextInteractions[index] += 1
    setInteractions(nextInteractions)

    if (current >= 3) {
      setMessage(`${info.name}：${info.fullLine}`)
      say(info.fullLine, CRITTER_VOICE[info.id])
      audio.pet(index)
      return
    }

    if (fruit && fruitInfo) {
      const favorite = fruit === info.favorite
      const amount = favorite ? 2 : 1
      next[index] = Math.min(3, current + amount)
      const gained = next[index] - current
      nextFed[index] = fruit
      nextFeedSignals[index] += 1
      setFedFruits(nextFed)
      setFeedSignals(nextFeedSignals)
      setSelectedFruit(null)
      const line = favorite ? info.favoriteLine : info.feedLine
      setMessage(`${info.name}：${line}  +${gained} ♥`)
      say(line, CRITTER_VOICE[info.id])
      audio.feed()
      if (favorite) audio.sparkleTap(index)
    } else {
      next[index] = Math.min(3, current + 1)
      setMessage(`${info.name}：${info.petLine}`)
      say(info.petLine, CRITTER_VOICE[info.id])
      audio.pet(index)
    }

    setHearts(next)
    if (next[index] >= 3) {
      window.setTimeout(() => audio.levelUp(), 220)
    }
  }

  const hasSelected = selectedFruit !== null
  const selectedInfo = selectedFruit ? FRUITS.find((f) => f.id === selectedFruit)! : null

  return (
    <GameFrame
      game={GAME_BY_ID.critters}
      onExit={onExit}
      muted={muted}
      onToggleSound={onToggleSound}
      className="critters-game"
    >
      <div className="critters-sky" aria-hidden="true">
        <div className="critters-sun" />
        <div className="critters-sky-glow" />
        <div className="critters-cloud cloud-a" />
        <div className="critters-cloud cloud-b" />
        <div className="critters-cloud cloud-c" />
        <div className="critters-rainbow" />
        <div className="critters-pollen">
          {Array.from({ length: 10 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  left: `${(i * 43 + 8) % 94}%`,
                  top: `${(i * 31 + 12) % 80}%`,
                  animationDelay: `${(i % 5) * 0.7}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      <div className="critters-canvas">
        <Canvas
          shadows
          dpr={[1, 1.7]}
          camera={{
            position: [0, mobile ? 2.25 : 2.4, mobile ? 12.5 : 8.2],
            fov: mobile ? 48 : 42,
            near: 0.1,
            far: 40,
          }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace
            gl.toneMapping = THREE.ACESFilmicToneMapping
            gl.toneMappingExposure = 1.06
          }}
        >
          <CritterScene
            mobile={mobile}
            hearts={hearts}
            fedFruits={fedFruits}
            feedSignals={feedSignals}
            interactions={interactions}
            onTap={tapCritter}
          />
        </Canvas>
      </div>

      <div className="critters-hud">
        <div className="critter-goal">
          <span className="critter-goal-icon" aria-hidden="true">
            💗
          </span>
          <div className="critter-goal-copy">
            <span>友谊能量</span>
            <div className="critter-goal-bar">
              <i style={{ width: `${(total / 9) * 100}%` }} />
            </div>
          </div>
          <strong>
            {total}<small>/9</small>
          </strong>
        </div>
        <div className={`critter-message-pill ${hasSelected ? 'is-fruit-mode' : ''}`} role="status" aria-live="polite">
          <span aria-hidden="true">{hasSelected ? selectedInfo?.emoji : '💬'}</span>
          <span>
            {hasSelected
              ? `拿着${selectedInfo?.label}，去点一位云兽朋友吧！`
              : message}
          </span>
        </div>
      </div>

      <div className="fruit-dock-wrap">
        <div className="fruit-dock">
          <div className="fruit-dock-copy">
            <span className="fruit-dock-eyebrow">MAGIC SNACKS</span>
            <strong>{hasSelected ? '正在拿着果果' : '点一颗果果，再点云兽'}</strong>
          </div>
          <div className="fruit-row">
            {FRUITS.map((fruit) => (
              <button
                key={fruit.id}
                type="button"
                className={`fruit-button ${selectedFruit === fruit.id ? 'is-selected' : ''}`}
                style={{ '--fruit-color': fruit.color } as React.CSSProperties}
                onClick={() => {
                  audio.uiClick()
                  setSelectedFruit((current) => (current === fruit.id ? null : fruit.id))
                  const nextMessage = `拿起${fruit.label}啦，去送给喜欢它的云兽朋友吧。`
                  setMessage(nextMessage)
                  say(nextMessage, 'narrator')
                }}
                aria-pressed={selectedFruit === fruit.id}
              >
                <span className="fruit-emoji" aria-hidden="true">
                  {fruit.emoji}
                </span>
                <span>{fruit.label}</span>
              </button>
            ))}
          </div>
          <div className="fruit-dock-hint">
            <span aria-hidden="true">💡</span>
            {CRITTERS.map((c) => (
              <span key={c.id}>
                {c.name}
                <b>{FRUITS.find((f) => f.id === c.favorite)?.emoji}</b>
              </span>
            ))}
          </div>
        </div>
      </div>

      {completed && (
        <div className="critter-success-banner" role="status">
          <div className="critter-success-sparkles" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${8 + ((i * 37) % 84)}%`,
                  top: `${10 + ((i * 29) % 72)}%`,
                  fontSize: `${9 + (i % 4) * 4}px`,
                  animationDelay: `${i * -0.2}s`,
                }}
              >
                ✦
              </span>
            ))}
          </div>
          <span className="critter-success-emoji" aria-hidden="true">
            🌸
          </span>
          <strong>云兽谷开花啦！</strong>
          <p>三位好朋友都收到了你的爱，友谊的星星正在闪闪发光。</p>
          <div className="critter-success-stars">
            {[0, 1, 2].map((i) => (
              <span key={i}>
                <StarIcon size={20} />
              </span>
            ))}
          </div>
        </div>
      )}
    </GameFrame>
  )
}

