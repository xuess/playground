import { Html, useCursor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import * as THREE from 'three'
import { GameFrame } from '../components/Shell'
import { GAME_BY_ID, GameProps } from '../lib/games'
import { audio } from '../lib/audio'
import { say, useNarration } from '../lib/narration'
import { useMediaQuery } from '../lib/utils'
import { StarIcon } from '../components/Icons'
import { MoteField } from '../components/MoteField'

type StarId = 'courage' | 'gentle' | 'curious' | 'joy' | 'dream'

type HiddenStarData = {
  id: StarId
  name: string
  shortName: string
  color: string
  position: [number, number, number]
  clue: string
  line: string
}

const HIDDEN_STARS: HiddenStarData[] = [
  {
    id: 'courage',
    name: '勇气之星',
    shortName: '勇气',
    color: '#ffd970',
    position: [-1.88, 1.55, -0.5],
    clue: '我喜欢躲在老树暖暖的小树洞里，那里闻起来像木头和月光。',
    line: '你轻轻靠近，勇气就在树洞里亮了起来。',
  },
  {
    id: 'gentle',
    name: '温柔之星',
    shortName: '温柔',
    color: '#ffb3d8',
    position: [1.66, 1.04, 0.94],
    clue: '一朵大蘑菇的伞下，藏着最柔软的一点点光。',
    line: '你蹲下来，看见了藏在蘑菇伞下的温柔。',
  },
  {
    id: 'joy',
    name: '快乐之星',
    shortName: '快乐',
    color: '#9cebd4',
    position: [1.08, 1.18, 1.7],
    clue: '有水的地方就有笑声，去池塘边找找看吧。',
    line: '笑声掉进池塘，变成一颗会游泳的星星。',
  },
  {
    id: 'curious',
    name: '好奇之星',
    shortName: '好奇',
    color: '#c2a9ff',
    position: [0.25, 1.0, -2.18],
    clue: '古老的石圈总爱问问题，我就在它的正中间眨眼睛。',
    line: '你绕着岛走了一圈，好奇的星星为你的问题亮了。',
  },
  {
    id: 'dream',
    name: '梦想之星',
    shortName: '梦想',
    color: '#ffb781',
    position: [2.38, 2.9, -1.38],
    clue: '我坐在风筝的尾巴上，飞得比树梢还要高一点点。',
    line: '抬起头，梦想一直在风筝上等你呢。',
  },
]

const STAR_SHAPE = (() => {
  const shape = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.5 : 0.23
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  shape.closePath()
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.04,
    bevelSegments: 2,
  })
  geom.center()
  return geom
})()

function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  gradient.addColorStop(0, 'rgba(255,246,204,1)')
  gradient.addColorStop(0.18, 'rgba(255,233,166,.8)')
  gradient.addColorStop(0.5, 'rgba(255,207,145,.18)')
  gradient.addColorStop(1, 'rgba(255,207,145,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 256, 256)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

let sharedHaloTexture: THREE.CanvasTexture | null = null
function getHaloTexture() {
  if (!sharedHaloTexture) sharedHaloTexture = makeGlowTexture()
  return sharedHaloTexture
}

function Halo({
  color,
  scale = 2,
  opacity = 0.85,
  position = [0, 0, 0],
}: {
  color: string
  scale?: number
  opacity?: number
  position?: [number, number, number]
}) {
  const texture = useMemo(() => getHaloTexture(), [])
  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial map={texture} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  )
}

function CloudPuff({
  position,
  scale = 1,
  color = '#fff7ec',
  opacity = 0.75,
}: {
  position: [number, number, number]
  scale?: number | [number, number, number]
  color?: string
  opacity?: number
}) {
  return (
    <mesh position={position} scale={scale}>
      <sphereGeometry args={[1, 18, 14]} />
      <meshStandardMaterial color={color} transparent opacity={opacity} roughness={1} depthWrite={false} />
    </mesh>
  )
}

function Lantern({ position, color = '#ffd88e', scale = 1 }: { position: [number, number, number]; color?: string; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.38, 4]} />
        <meshBasicMaterial color="#6c5e76" />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.12, 14, 10, 0, Math.PI * 2, 0, Math.PI]} />
        <meshStandardMaterial color="#ffcf7e" emissive={color} emissiveIntensity={0.9} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.12, 0]} scale={[0.09, 0.06, 0.09]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#ffedb2" emissive={color} emissiveIntensity={1.4} />
      </mesh>
      <Halo color={color} scale={1.15} position={[0, -0.04, 0]} />
    </group>
  )
}

function HiddenStar({
  star,
  found,
  hinted,
  onCollect,
  suppressUntil,
}: {
  star: HiddenStarData
  found: boolean
  hinted: boolean
  onCollect: (id: StarId) => void
  suppressUntil: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime
    ref.current.position.y = star.position[1] + Math.sin(t * 1.1 + star.position[0]) * 0.06
    ref.current.rotation.y = Math.sin(t * 0.55 + star.position[2]) * 0.35
    const pulse = 1 + Math.sin(t * 2 + star.position[0]) * 0.04
    ref.current.scale.setScalar(hovered ? pulse * 1.16 : pulse)
  })
  if (found) return null
  return (
    <group ref={ref} position={star.position}>
      <Halo color={star.color} scale={hinted ? 1.3 : 0.75} opacity={hinted ? 0.48 : 0.22} />
      <mesh geometry={STAR_SHAPE} scale={hinted ? 0.44 : 0.34}>
        <meshStandardMaterial color={star.color} emissive={star.color} emissiveIntensity={hovered || hinted ? 1.15 : 0.72} roughness={0.3} metalness={0.1} />
      </mesh>
      <MoteField count={hinted ? 22 : 8} scale={hinted ? [1.7, 1.7, 1.7] : [1.1, 1.1, 1.1]} size={hinted ? 0.1 : 0.07} speed={0.32} color={star.color} opacity={0.9} />
      <mesh
        position={[0, 0, 0]}
        onPointerDown={(event) => {
          event.stopPropagation()
          if (performance.now() < suppressUntil.current) return
          onCollect(star.id)
        }}
        onClick={(event) => {
          event.stopPropagation()
          if (performance.now() < suppressUntil.current) return
          onCollect(star.id)
        }}
        onPointerOver={(event) => {
          event.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[0.55, 16, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      {hinted && (
        <group>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.5, 0.6, 36]} />
            <meshBasicMaterial color={star.color} side={THREE.DoubleSide} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.76, 0.81, 36]} />
            <meshBasicMaterial color={star.color} side={THREE.DoubleSide} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <Html center position={[0, 0.85, 0]} zIndexRange={[12, 0]} style={{ pointerEvents: 'auto' }}>
            <button
              type="button"
              className={`treasure-star-label ${hovered ? 'is-hot' : ''}`}
              aria-label={`收集${star.name}`}
              onClick={(event) => {
                event.stopPropagation()
                if (performance.now() < suppressUntil.current) return
                onCollect(star.id)
              }}
            >
              {star.name}
            </button>
          </Html>
        </group>
      )}
    </group>
  )
}

function DreamTree({ children }: { children?: React.ReactNode }) {
  const glow = '#ffce85'
  return (
    <group position={[-1.95, 0.35, -0.9]}>
      <mesh position={[0, 1.15, 0]} rotation={[0, 0, -0.06]} castShadow>
        <cylinderGeometry args={[0.2, 0.38, 2.45, 9]} />
        <meshStandardMaterial color="#77677f" roughness={0.95} />
      </mesh>
      <mesh position={[0.15, 2.05, 0]} rotation={[0, 0, -0.48]} castShadow>
        <cylinderGeometry args={[0.1, 0.17, 1.15, 8]} />
        <meshStandardMaterial color="#77677f" roughness={0.95} />
      </mesh>
      <mesh position={[-0.25, 1.86, 0.04]} rotation={[0, 0, 0.46]} castShadow>
        <cylinderGeometry args={[0.09, 0.15, 1, 8]} />
        <meshStandardMaterial color="#77677f" roughness={0.95} />
      </mesh>
      <mesh position={[0.5, 2.55, -0.04]} scale={[0.9, 0.6, 0.75]} castShadow>
        <sphereGeometry args={[1, 22, 18]} />
        <meshStandardMaterial color="#5b8799" roughness={1} metalness={0} />
      </mesh>
      <mesh position={[-0.4, 2.7, 0.12]} scale={[0.78, 0.58, 0.7]} castShadow>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color="#6795a7" roughness={1} metalness={0} />
      </mesh>
      <mesh position={[0.04, 2.22, 0.45]} scale={[0.7, 0.45, 0.55]}>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color="#567f92" roughness={1} metalness={0} />
      </mesh>
      <mesh position={[0.48, 2.82, 0.08]} scale={[0.37, 0.3, 0.3]}>
        <sphereGeometry args={[1, 18, 14]} />
        <meshStandardMaterial color="#6b93a2" roughness={1} metalness={0} />
      </mesh>
      {/* warm tree hollow */}
      <mesh position={[0.05, 1.22, 0.31]} rotation={[0, 0, 0]}>
        <circleGeometry args={[0.32, 24]} />
        <meshStandardMaterial color="#241f31" roughness={1} />
      </mesh>
      <mesh position={[0.05, 1.22, 0.315]} rotation={[0, 0, 0]}>
        <circleGeometry args={[0.24, 24]} />
        <meshBasicMaterial color="#5e3f38" transparent opacity={0.8} />
      </mesh>
      <Lantern position={[0.52, 2.15, 0.55]} scale={0.8} color="#ffbf75" />
      <Lantern position={[-0.55, 2.3, 0.34]} scale={0.68} color="#ffd08c" />
      <Lantern position={[-0.64, 1.55, 0.45]} scale={0.5} color="#ffb96c" />
      {/* tiny swing */}
      <mesh position={[0.35, 0.9, 0.52]}>
        <boxGeometry args={[0.36, 0.035, 0.13]} />
        <meshStandardMaterial color="#b38b73" roughness={0.8} />
      </mesh>
      {[-0.14, 0.14].map((x) => (
        <mesh key={x} position={[0.35 + x, 1.25, 0.52]}>
          <cylinderGeometry args={[0.006, 0.006, 0.72, 4]} />
          <meshBasicMaterial color="#c9b49f" />
        </mesh>
      ))}
      {children}
    </group>
  )
}

function BigMushroom({ position, scale = 1, cap = '#c17eae', dot = '#ffe2c4', small = false }: { position: [number, number, number]; scale?: number; cap?: string; dot?: string; small?: boolean }) {
  const capWidth = small ? 0.3 : 0.72
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, capWidth * 0.4, 0]} castShadow>
        <cylinderGeometry args={[capWidth * 0.28, capWidth * 0.42, capWidth * 0.75, 10]} />
        <meshStandardMaterial color="#ead7c6" roughness={0.9} />
      </mesh>
      <mesh position={[0, capWidth * 0.92, 0]} scale={[capWidth * 1.55, capWidth * 0.45, capWidth * 1.25]} castShadow>
        <sphereGeometry args={[1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={cap} roughness={0.65} emissive={cap} emissiveIntensity={0.08} />
      </mesh>
      {!small &&
        [
          [-0.55, 1.02, 0.54, 0.08],
          [0.55, 0.98, 0.45, 0.06],
          [-0.25, 1.22, 0.25, 0.045],
          [0.35, 1.16, -0.4, 0.05],
        ].map(([x, y, z, s], i) => (
          <mesh key={i} position={[x, y, z]} scale={s}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color={dot} />
          </mesh>
        ))}
      <Halo color="#ff9ccf" scale={small ? 0.55 : 0.9} opacity={0.34} position={[0, capWidth * 0.9, 0]} />
    </group>
  )
}

function Pond() {
  return (
    <group position={[0.86, 0.8, 1.55]} rotation={[-Math.PI / 2, 0, 0.08]}>
      <mesh scale={[1.22, 0.75, 1]} receiveShadow>
        <circleGeometry args={[1, 40]} />
        <meshStandardMaterial color="#2d6f83" roughness={0.92} metalness={0} transparent opacity={0.92} emissive="#184b5d" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0.05, 0.02, 0]} scale={[1.05, 0.62, 1]}>
        <ringGeometry args={[0.7, 0.78, 40]} />
        <meshBasicMaterial color="#bff5f3" transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.18, 0.05, 0.1]} scale={[0.2, 0.13, 1]} rotation={[0, 0, 0.4]}>
        <circleGeometry args={[1, 16]} />
        <meshStandardMaterial color="#82c8a0" side={THREE.DoubleSide} />
      </mesh>
      <Halo color="#7ee8db" scale={0.48} opacity={0.13} position={[0.2, 0, 1.3]} />
    </group>
  )
}

function StandingStones() {
  return (
    <group position={[0.25, 0.68, -2.15]}>
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.86, 0.35, Math.sin(a) * 0.7]} rotation={[0, -a, (i % 2 ? 0.06 : -0.05)]} scale={[0.2, 0.7 + (i % 3) * 0.15, 0.16]} castShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#8d86b4" roughness={0.9} flatShading />
          </mesh>
        )
      })}
      <group position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.65, 0.72, 40]} />
        <meshBasicMaterial color="#a99aff" transparent opacity={0.22} side={THREE.DoubleSide} />
      </group>
      <Halo color="#bfaaff" scale={1.9} position={[0, 0.4, 0]} />
    </group>
  )
}

function Kite() {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.rotation.z = 0.22 + Math.sin(clock.elapsedTime * 0.55) * 0.08
    ref.current.position.y = 3.15 + Math.sin(clock.elapsedTime * 0.7 + 1) * 0.12
  })
  return (
    <group ref={ref} position={[2.55, 3.15, -1.35]} rotation={[0, -0.25, 0.22]}>
      <mesh rotation={[0, 0, Math.PI / 4]} castShadow>
        <planeGeometry args={[0.65, 0.65]} />
        <meshStandardMaterial color="#ffafc9" side={THREE.DoubleSide} emissive="#ff8fb9" emissiveIntensity={0.14} />
      </mesh>
      <mesh position={[-0.16, 0.16, 0.01]} rotation={[0, 0, Math.PI / 4]}>
        <planeGeometry args={[0.25, 0.25]} />
        <meshStandardMaterial color="#ffe095" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.15, -0.15, 0.01]} rotation={[0, 0, Math.PI / 4]}>
        <planeGeometry args={[0.24, 0.24]} />
        <meshStandardMaterial color="#bda8ff" side={THREE.DoubleSide} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.3 + i * 0.24, -0.55 - i * 0.26, 0]} rotation={[0, 0, -0.4 - i * 0.2]} scale={[0.16, 0.045, 1]}>
          <circleGeometry args={[1, 8]} />
          <meshStandardMaterial color={i % 2 ? '#ffd6e6' : '#b7e9ff'} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, -2.4, 0]} rotation={[0, 0, 0.18]}>
        <cylinderGeometry args={[0.004, 0.004, 4.3, 4]} />
        <meshBasicMaterial color="#ded4f7" transparent opacity={0.45} />
      </mesh>
    </group>
  )
}

function NightFirefly({ seed }: { seed: number }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime * (0.28 + seed * 0.012) + seed
    ref.current.position.set(Math.sin(t) * 3.4 + Math.cos(seed) * 1.6, 0.8 + Math.sin(t * 1.8 + seed) * 0.7, Math.cos(t * 0.8) * 2 + Math.sin(seed * 2) * 1.5)
  })
  return (
    <mesh ref={ref} scale={0.035}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color={seed % 2 ? '#ffe79d' : '#b9f5e1'} />
    </mesh>
  )
}



function RockBase() {
  const geometry = useMemo(() => {
    const g = new THREE.ConeGeometry(2.95, 3.4, 10, 5, false)
    g.rotateX(Math.PI)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const angle = Math.atan2(z, x)
      const variation = 1 + Math.sin(angle * 3.2 + y * 2.4) * 0.085 + Math.cos(angle * 5.7) * 0.03
      pos.setX(i, x * variation)
      pos.setZ(i, z * variation)
      if (y < -0.3) pos.setY(i, y + Math.sin(angle * 4.2 + i) * 0.08)
    }
    g.computeVertexNormals()
    return g
  }, [])
  return (
    <group>
      <mesh geometry={geometry} position={[0, -1.7, 0]} scale={[1.06, 1, 1.03]} castShadow receiveShadow>
        <meshStandardMaterial color="#786b9f" roughness={0.93} flatShading />
      </mesh>
      {[
        [-1.6, -2.4, 0.6, '#9a8cff'],
        [1.3, -2.8, 0.7, '#ffc3e0'],
        [-0.3, -3.2, -0.9, '#8fe5de'],
      ].map(([x, y, z, color], i) => (
        <group key={i} position={[x as number, y as number, z as number]} rotation={[0.3, i * 1.7, 0.2]}>
          <mesh scale={[0.18, 0.55 + i * 0.08, 0.18]}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={color as string} emissive={color as string} emissiveIntensity={0.6} roughness={0.35} />
          </mesh>
          <Halo color={color as string} scale={0.9} opacity={0.3} />
        </group>
      ))}
    </group>
  )
}

function FloatingIslet({
  position,
  scale = 1,
  tint = '#93a5c6',
  glow = '#ffe6a8',
}: {
  position: [number, number, number]
  scale?: number
  tint?: string
  glow?: string
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.36 + position[0]) * 0.12
    ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.14 + position[2]) * 0.08
  })
  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh position={[0, -0.5, 0]} scale={[1, 1.5, 1]} rotation={[0, 0.4, 0]}>
        <dodecahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#675d8b" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 0.02, 0]} scale={[0.7, 0.2, 0.64]}>
        <sphereGeometry args={[1, 18, 12]} />
        <meshStandardMaterial color={tint} roughness={0.9} />
      </mesh>
      <mesh position={[0.1, 0.3, 0.08]} rotation={[0.2, 0.5, 0.25]} scale={[0.12, 0.4, 0.12]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={0.8} roughness={0.3} />
      </mesh>
      <Halo color={glow} scale={1.1} opacity={0.4} position={[0.1, 0.34, 0.1]} />
      <mesh position={[-0.29, 0.23, 0.2]} scale={0.08}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color="#ffc5dd" emissive="#ff9ec2" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0.3, 0.16, 0.1]}>
        <cylinderGeometry args={[0.02, 0.03, 0.35, 5]} />
        <meshStandardMaterial color="#7aaa8e" />
      </mesh>
      <mesh position={[0.3, 0.36, 0.1]} scale={0.065}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#fff0bd" emissive="#ffe08f" emissiveIntensity={0.6} />
      </mesh>
      <MoteField count={7} scale={[1.2, 0.8, 1]} position={[0, 0.3, 0]} size={0.05} color={glow} opacity={0.55} />
    </group>
  )
}

function IslandScene({
  mobile,
  found,
  hinted,
  onCollect,
  rotationTarget,
  suppressUntil,
}: {
  mobile: boolean
  found: StarId[]
  hinted: StarId | null
  onCollect: (id: StarId) => void
  rotationTarget: React.MutableRefObject<number>
  suppressUntil: React.MutableRefObject<number>
}) {
  const { camera } = useThree()
  const island = useRef<THREE.Group>(null)
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.position.set(0, mobile ? 4.3 : 2.9, mobile ? 16.8 : 9.35)
    cam.fov = mobile ? 44 : 41
    cam.updateProjectionMatrix()
    cam.lookAt(0, mobile ? 0.25 : 0.85, 0)
  }, [camera, mobile])

  useFrame((_, delta) => {
    if (!island.current) return
    island.current.rotation.y = THREE.MathUtils.damp(island.current.rotation.y, rotationTarget.current, 5, delta)
    island.current.position.y = -0.9 + Math.sin(performance.now() * 0.0004) * 0.035
  })

  const scale = mobile ? 0.78 : 1.05

  return (
    <>
      <ambientLight intensity={1.15} color="#c5c8ff" />
      <hemisphereLight args={['#aab8f0', '#4b365f', 1.25]} />
      <directionalLight
        position={[6, 9, 7]}
        intensity={2.55}
        color="#c9d8ff"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0008}
      />
      <pointLight position={[-2.5, 2.4, 2.2]} intensity={12} color="#ffc58c" distance={9} decay={2} />
      <pointLight position={[2, 1.2, 1]} intensity={9} color="#83edd9" distance={7} decay={2} />
      <pointLight position={[0, 4.4, -2]} intensity={12} color="#ae96ff" distance={10} decay={2} />
      <directionalLight position={[-4, 3, 5]} intensity={0.7} color="#ffd9ba" />

      <group position={[0, -0.9, 0]} scale={scale}>
        <group ref={island}>
          {/* floating rock island */}
          <RockBase />
          <mesh position={[0, 0.22, 0]} scale={[3.45, 0.65, 3.1]} receiveShadow>
            <sphereGeometry args={[1, 40, 22]} />
            <meshStandardMaterial color="#70a78f" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.38, 0]} scale={[3.18, 0.42, 2.86]} receiveShadow>
            <sphereGeometry args={[1, 40, 22]} />
            <meshStandardMaterial color="#8bbd9e" roughness={0.92} />
          </mesh>
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.cos(a) * 3.28, 0.34 + Math.sin(i * 3.2) * 0.05, Math.sin(a) * 2.94]} scale={[0.2, 0.12, 0.2]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color={i % 4 === 0 ? '#ffb1cf' : i % 4 === 1 ? '#d3b7ff' : i % 4 === 2 ? '#9ae1ca' : '#ffe199'} roughness={0.8} />
              </mesh>
            )
          })}
          {/* little path */}
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[0.22 + Math.sin(i * 1.35) * 0.3, 0.5 - i * 0.012, 2.42 - i * 0.48]} rotation={[-Math.PI / 2, 0, i * 0.1]} scale={[0.28, 0.42, 1]}>
              <circleGeometry args={[1, 18]} />
              <meshStandardMaterial color={i % 2 ? '#b8a4c5' : '#e2c4b4'} roughness={0.9} />
            </mesh>
          ))}
          {/* crystals */}
          {[
            [-2.8, -0.1, 1.4, '#9e8aff'],
            [2.7, -0.35, 1.15, '#76dbc7'],
            [-1.8, -0.9, 2.15, '#ffb7d6'],
            [1.4, -0.8, 2.3, '#b0a0ff'],
          ].map(([x, y, z, color], i) => (
            <group key={i} position={[x as number, y as number, z as number]} rotation={[0.2, i, 0.3]}>
              <mesh scale={[0.14, 0.4 + i * 0.06, 0.14]}>
                <octahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color={color as string} emissive={color as string} emissiveIntensity={0.65} roughness={0.3} />
              </mesh>
              <Halo color={color as string} scale={0.9} />
            </group>
          ))}

          {[
            [-1.4, 0.75, 1.2],
            [-0.7, 0.8, 0.4],
            [0.2, 0.78, 0.8],
            [0.8, 0.8, -0.2],
            [1.3, 0.78, 0.5],
          ].map(([x, y, z], i) => (
            <mesh key={`step-${i}`} position={[x, y, z]} rotation={[-Math.PI / 2, 0, i * 0.3]} scale={[0.23, 0.16, 1]}>
              <circleGeometry args={[1, 18]} />
              <meshStandardMaterial color={i % 2 ? '#b9a8d2' : '#d9c0cb'} roughness={0.92} />
            </mesh>
          ))}
          {Array.from({ length: 9 }, (_, i) => {
            const a = (i / 9) * Math.PI * 2 + 0.4
            return (
              <group key={`grass-${i}`} position={[Math.cos(a) * 2.7, 0.62, Math.sin(a) * 2.35]} rotation={[0, a, 0]}>
                {[-0.08, 0, 0.08].map((off, j) => (
                  <mesh key={j} position={[off, 0.16, 0]} rotation={[0, 0, off * 3]}>
                    <coneGeometry args={[0.035, 0.36 + j * 0.05, 4]} />
                    <meshStandardMaterial color={j === 1 ? '#8bcfa9' : '#6ab790'} roughness={0.9} />
                  </mesh>
                ))}
              </group>
            )
          })}
          <Pond />
          <DreamTree />
          <BigMushroom position={[1.52, 0.4, 0.22]} scale={0.72} cap="#c682b4" />
          <BigMushroom position={[2.25, 0.37, 0.6]} scale={0.5} cap="#aa8bdf" small />
          <BigMushroom position={[1.1, 0.38, 0.2]} scale={0.36} cap="#ffb0cc" small />
          <StandingStones />
          <Kite />

          {/* tiny tent at the back */}
          <group position={[-2.65, 0.44, -1.8]} rotation={[0, 0.5, 0]}>
            <mesh rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[0.48, 0.68, 4]} />
              <meshStandardMaterial color="#c2a5ca" roughness={0.82} />
            </mesh>
            <mesh position={[0, -0.29, 0.19]} rotation={[0,0,0]}>
              <planeGeometry args={[0.24, 0.4]} />
              <meshBasicMaterial color="#ffd7a0" transparent opacity={0.65} side={THREE.DoubleSide} />
            </mesh>
          </group>

          {/* lantern path */}
          <Lantern position={[0.65, 0.82, 1.9]} scale={0.55} color="#ffbc70" />
          <Lantern position={[2.4, 0.88, 1.7]} scale={0.5} color="#ffcf89" />
          <Lantern position={[-1.9, 0.84, 1.8]} scale={0.48} color="#ffb578" />
          <Lantern position={[2.6, 1.05, -1]} scale={0.45} color="#a6b1ff" />

          {/* glowing flowers */}
          {[
            [-2.7, 0.9, 0.7, '#ffb4d3'],
            [-0.8, 0.82, 2.25, '#ffe19b'],
            [2.35, 0.86, -0.15, '#bcaaff'],
            [0.15, 0.8, 1.95, '#a6edcf'],
            [-1.1, 0.78, -1.9, '#ffc79f'],
          ].map(([x, y, z, color], i) => (
            <group key={i} position={[x as number, y as number, z as number]}>
              <mesh position={[0, -0.2, 0]}>
                <cylinderGeometry args={[0.012, 0.017, 0.35, 5]} />
                <meshStandardMaterial color="#5c9879" />
              </mesh>
              <mesh scale={0.06}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color={color as string} emissive={color as string} emissiveIntensity={0.7} />
              </mesh>
              <Halo color={color as string} scale={0.5} />
            </group>
          ))}

          {/* the five hidden star friends */}
          {HIDDEN_STARS.map((star) => (
            <HiddenStar key={star.id} star={star} found={found.includes(star.id)} hinted={hinted === star.id} onCollect={onCollect} suppressUntil={suppressUntil} />
          ))}
        </group>

        <FloatingIslet position={[-4.4, -0.1, -0.8]} scale={0.62} tint="#8fb6c6" glow="#ffd483" />
        <FloatingIslet position={[4.35, 0.8, -1.9]} scale={0.5} tint="#a698d3" glow="#b9f4da" />
        <FloatingIslet position={[-3.5, 2.35, -3.6]} scale={0.34} tint="#8fa2c9" glow="#ffc4df" />
        {/* clouds around the floating island, outside the rotation so they feel airy */}
        <CloudPuff position={[-4.1, -2.3, 0.3]} scale={[1.2, 0.4, 0.65]} opacity={0.2} color="#c3bce9" />
        <CloudPuff position={[3.8, -2.2, 0.2]} scale={[1.35, 0.38, 0.7]} opacity={0.18} color="#e4c9dd" />
        <CloudPuff position={[0.5, -2.55, 1.5]} scale={[1.45, 0.46, 0.8]} opacity={0.13} color="#b4cbea" />
        {Array.from({ length: 12 }, (_, i) => (
          <NightFirefly key={i} seed={i + 1} />
        ))}
        <MoteField count={62} scale={[15, 7, 9]} position={[0, 2.5, -1]} size={0.1} speed={0.2} drift={0.16} color="#ffe8b3" opacity={0.8} />
        <MoteField count={20} scale={[9, 3, 6]} position={[0, 1, 1]} size={0.13} speed={0.14} drift={0.22} color="#a6f0dd" opacity={0.5} />
      </group>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Game                                                                */
/* ------------------------------------------------------------------ */

export function TreasureGame({ onExit, onComplete, muted, onToggleSound }: GameProps) {
  useNarration('treasure_', 'treasure_intro')
  const mobile = useMediaQuery('(max-width: 760px)')
  const [found, setFound] = useState<StarId[]>([])
  const [hinted, setHinted] = useState<StarId | null>(null)
  const [clue, setClue] = useState('拖动小岛转一转，或者点下面的箭头，从不同方向找找五颗星宝。')
  const [message, setMessage] = useState('')
  const [complete, setComplete] = useState(false)
  const [hintPulse, setHintPulse] = useState(0)
  const foundRef = useRef<StarId[]>([])
  const rotationTarget = useRef(0)
  const suppressUntil = useRef(0)
  const dragRef = useRef<{ startX: number; startRotation: number; moved: boolean; pointerId: number } | null>(null)
  const hintTimer = useRef<number | null>(null)
  const msgTimer = useRef<number | null>(null)
  const completeSent = useRef(false)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    return () => {
      if (hintTimer.current) window.clearTimeout(hintTimer.current)
      if (msgTimer.current) window.clearTimeout(msgTimer.current)
    }
  }, [])

  useEffect(() => {
    if (found.length < HIDDEN_STARS.length || completeSent.current) return
    completeSent.current = true
    setComplete(true)
    setClue('五颗星宝都回家啦，夜光岛亮起了一串新的星座。')
    audio.levelUp()
    const timer = window.setTimeout(() => onCompleteRef.current('treasure'), 1900)
    return () => window.clearTimeout(timer)
  }, [found.length])

  const collect = (id: StarId) => {
    // R3F fires both pointerdown and click on the same tap; keep the guard
    // synchronous so the treasure chime only sings once.
    if (foundRef.current.includes(id) || performance.now() < suppressUntil.current) return
    const star = HIDDEN_STARS.find((s) => s.id === id)
    if (!star) return
    foundRef.current = [...foundRef.current, id]
    setFound(foundRef.current)
    setHinted(null)
    if (hintTimer.current) window.clearTimeout(hintTimer.current)
    setMessage(star.line)
    setClue(star.line)
    say(star.line, 'narrator')
    audio.treasure()
    if (msgTimer.current) window.clearTimeout(msgTimer.current)
    msgTimer.current = window.setTimeout(() => setMessage(''), 3200)
  }

  const rotateTo = (angle: number) => {
    let diff = Math.atan2(Math.sin(angle - rotationTarget.current), Math.cos(angle - rotationTarget.current))
    rotationTarget.current += diff
  }

  const nudge = (amount: number) => {
    rotationTarget.current += amount
    setHinted(null)
    setClue('换个方向看看，星宝喜欢躲在光影的后面。')
    audio.uiClick()
  }

  const giveHint = () => {
    const remaining = HIDDEN_STARS.filter((s) => !found.includes(s.id))
    if (remaining.length === 0) return
    const target = remaining[hintPulse % remaining.length]
    setHintPulse((n) => n + 1)
    setHinted(target.id)
    setClue(target.clue)
    say(target.clue, 'moon')
    const angle = -Math.atan2(target.position[0], target.position[2])
    rotateTo(angle)
    audio.hint()
    if (hintTimer.current) window.clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => setHinted(null), 6500)
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = { startX: event.clientX, startRotation: rotationTarget.current, moved: false, pointerId: event.pointerId }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Rotating still works without pointer capture.
    }
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    if (Math.abs(dx) > 4) drag.moved = true
    rotationTarget.current = drag.startRotation + dx * 0.0072
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    if (drag.moved) {
      suppressUntil.current = performance.now() + 220
      setHinted(null)
    }
    dragRef.current = null
  }

  const onPointerCancel = () => {
    dragRef.current = null
  }

  return (
    <GameFrame
      game={GAME_BY_ID.treasure}
      onExit={onExit}
      muted={muted}
      onToggleSound={onToggleSound}
      className="treasure-game"
    >
      <div className="treasure-world">
        <div className="treasure-sky" aria-hidden="true">
          <div className="treasure-nebula nebula-a" />
          <div className="treasure-nebula nebula-b" />
          <div className="treasure-moon">
            <span className="treasure-moon-glow" />
            <span className="treasure-moon-crater crater-a" />
            <span className="treasure-moon-crater crater-b" />
            <span className="treasure-moon-crater crater-c" />
            <span className="treasure-moon-eye eye-a" />
            <span className="treasure-moon-eye eye-b" />
            <span className="treasure-moon-cheek cheek-a" />
            <span className="treasure-moon-cheek cheek-b" />
          </div>
          <div className="treasure-stars">
            {Array.from({ length: 48 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${(i * 43 + 7) % 98}%`,
                  top: `${(i * 29 + 9) % 88}%`,
                  animationDelay: `${(i % 10) * 0.35}s`,
                  opacity: 0.2 + (i % 6) * 0.13,
                  width: i % 7 === 0 ? '3px' : '1.5px',
                  height: i % 7 === 0 ? '3px' : '1.5px',
                }}
              />
            ))}
          </div>
          <div className="treasure-horizon-glow" />
          <div className="treasure-mist mist-a" />
          <div className="treasure-mist mist-b" />
          <div className="treasure-shooting-star" />
        </div>

        <div
          className="treasure-viewport"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <Canvas
            shadows
            dpr={[1, 1.65]}
            camera={{ position: [0, mobile ? 4.3 : 2.9, mobile ? 16.8 : 9.35], fov: mobile ? 44 : 41, near: 0.1, far: 60 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace
              gl.toneMapping = THREE.NeutralToneMapping
              gl.toneMappingExposure = 1.02
            }}
          >
            <IslandScene
              mobile={mobile}
              found={found}
              hinted={hinted}
              onCollect={collect}
              rotationTarget={rotationTarget}
              suppressUntil={suppressUntil}
            />
          </Canvas>
        </div>

        <div className="treasure-hud">
          <div className="treasure-quest-card">
            <div className="treasure-quest-head">
              <div className="treasure-quest-icon" aria-hidden="true">
                ✦
              </div>
              <div>
                <span className="eyebrow">NIGHT-LIGHT ISLAND</span>
                <strong>把五颗星宝带回家</strong>
              </div>
              <span className="treasure-count">
                {found.length}
                <small>/5</small>
              </span>
            </div>
            <div className="treasure-slots" role="list" aria-label="星宝收集进度">
              {HIDDEN_STARS.map((star) => {
                const had = found.includes(star.id)
                return (
                  <span
                    key={star.id}
                    className={`treasure-slot ${had ? 'is-found' : ''}`}
                    style={{ '--star-color': star.color } as CSSProperties}
                    role="listitem"
                    aria-label={had ? `${star.name} 已找到` : `${star.name} 还没找到`}
                  >
                    <StarIcon size={16} />
                    <small>{star.shortName}</small>
                  </span>
                )
              })}
            </div>
            <p className="treasure-quest-copy" aria-live="polite">
              {found.length === 0 ? '小岛会转，星星会躲。慢慢找，它们也在等你。' : found.length === 5 ? '五颗星宝都回来了，夜空又多了一串温柔的光。' : `已经找到 ${found.length} 颗啦，还剩 ${5 - found.length} 颗在和你捉迷藏。`}
            </p>
          </div>

          <button type="button" className={`treasure-hint-button ${hinted ? 'is-hinting' : ''}`} onClick={giveHint} disabled={complete}>
            <span className="treasure-hint-moon" aria-hidden="true">🌙</span>
            <span>
              <strong>请月亮指路</strong>
              <small>让一颗星星偷偷发亮</small>
            </span>
          </button>
        </div>

        <div className={`treasure-clue ${hinted ? 'is-hinting' : ''}`} role="status">
          <span className="treasure-clue-star" aria-hidden="true">{hinted ? '✦' : '☾'}</span>
          <span>{clue}</span>
        </div>

        <div className="treasure-controls">
          <button type="button" className="treasure-rotate-button" onClick={() => nudge(-Math.PI / 4)} aria-label="向左转小岛">
            ↺
          </button>
          <div className="treasure-drag-tip">
            <span className="treasure-drag-hand" aria-hidden="true">✋</span>
            <span>拖动小岛转一转</span>
          </div>
          <button type="button" className="treasure-rotate-button" onClick={() => nudge(Math.PI / 4)} aria-label="向右转小岛">
            ↻
          </button>
        </div>

        {message && (
          <div className="treasure-found-toast" role="status">
            <span className="treasure-found-star" aria-hidden="true">✦</span>
            <span>{message}</span>
          </div>
        )}

        <div className={`treasure-finale ${complete ? 'is-visible' : ''}`} role="status" aria-hidden={!complete}>
          <div className="treasure-finale-glow" aria-hidden="true" />
          <span className="eyebrow">FIVE LITTLE LIGHTS, HOME AGAIN</span>
          <h2>星宝回家啦！</h2>
          <p>勇气、温柔、好奇、快乐和梦想——它们现在都在你的宝物袋里闪闪发光。</p>
          <div className="treasure-constellation" aria-hidden="true">
            <svg viewBox="0 0 320 130">
              <path d="M22 92 74 38 128 72 188 26 280 73" fill="none" stroke="rgba(255,235,174,.55)" strokeWidth="1.5" strokeDasharray="3 5" />
              {[
                [22, 92],
                [74, 38],
                [128, 72],
                [188, 26],
                [280, 73],
              ].map(([x, y], i) => (
                <g key={i}>
                  <circle cx={x} cy={y} r="9" fill="rgba(255,229,151,.12)" />
                  <path
                    d={`M${x} ${y - 8} L${x + 2.4} ${y - 2.4} L${x + 8} ${y} L${x + 2.5} ${y + 2.4} L${x} ${y + 8} L${x - 2.5} ${y + 2.4} L${x - 8} ${y} L${x - 2.4} ${y - 2.4}Z`}
                    fill="#ffe8a2"
                  />
                </g>
              ))}
            </svg>
          </div>
          <div className="treasure-finale-hearts" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${5 + ((i * 43) % 92)}%`,
                  top: `${8 + ((i * 31) % 84)}%`,
                  fontSize: `${8 + (i % 4) * 5}px`,
                  animationDelay: `${i * -0.3}s`,
                }}
              >✦</span>
            ))}
          </div>
        </div>
      </div>
    </GameFrame>
  )
}
