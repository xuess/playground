import { Html, useCursor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { GameId, GameMeta, GAMES } from '../lib/games'
import { useMediaQuery, useReducedMotion } from '../lib/utils'
import { StarIcon } from '../components/Icons'
import { MoteField } from '../components/MoteField'

/* ------------------------------------------------------------------ */
/* Tiny procedural props                                              */
/* ------------------------------------------------------------------ */

const STAR_SHAPE = (() => {
  const shape = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 0.5 : 0.23
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  return shape
})()

const STAR_GEOMETRY = (() => {
  const geometry = new THREE.ExtrudeGeometry(STAR_SHAPE, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  })
  geometry.center()
  return geometry
})()

function StarMesh({
  color = '#ffd76c',
  scale = 1,
  position = [0, 0, 0],
  rotation,
}: {
  color?: string
  scale?: number
  position?: [number, number, number]
  rotation?: [number, number, number]
}) {
  return (
    <mesh geometry={STAR_GEOMETRY} scale={scale} position={position} rotation={rotation}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.35} />
    </mesh>
  )
}

function makeGlowTexture(inner = 'rgba(255,247,205,1)', outer = 'rgba(255,220,140,0)') {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  gradient.addColorStop(0, inner)
  gradient.addColorStop(0.2, 'rgba(255,240,190,.72)')
  gradient.addColorStop(0.55, 'rgba(255,220,180,.18)')
  gradient.addColorStop(1, outer)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 256, 256)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// One soft glow texture is enough for every lantern, pod and star. Reusing it
// avoids dozens of 256px canvas textures each time the hub remounts.
let sharedGlowTexture: THREE.CanvasTexture | null = null
function getGlowTexture() {
  if (!sharedGlowTexture) sharedGlowTexture = makeGlowTexture()
  return sharedGlowTexture
}

function Glow({ color = '#fff4cc', scale = 4, position = [0, 0, 0] as [number, number, number] }) {
  const texture = useMemo(() => getGlowTexture(), [])
  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial map={texture} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.85} />
    </sprite>
  )
}

function makeStripedTexture(a: string, b: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = a
  ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = b
  ctx.lineWidth = 15
  for (let x = -128; x < 256; x += 42) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 128, 128)
    ctx.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 1.4)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function CloudPuff({
  position,
  scale = 1,
  color = '#fffaf1',
  opacity = 0.94,
}: {
  position: [number, number, number]
  scale?: number | [number, number, number]
  color?: string
  opacity?: number
}) {
  return (
    <mesh position={position} scale={scale} castShadow={false}>
      <sphereGeometry args={[1, 18, 14]} />
      <meshStandardMaterial color={color} roughness={1} metalness={0} transparent opacity={opacity} />
    </mesh>
  )
}

function Cloud({
  position,
  scale = 1,
  tint = '#fff8ef',
  drift = 0,
  opacity = 0.9,
}: {
  position: [number, number, number]
  scale?: number
  tint?: string
  drift?: number
  opacity?: number
}) {
  const ref = useRef<THREE.Group>(null)
  const baseX = position[0]
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime
    ref.current.position.x = baseX + Math.sin(t * 0.08 + position[2]) * drift
    ref.current.position.y = position[1] + Math.sin(t * 0.32 + position[0]) * 0.08
  })
  return (
    <group ref={ref} position={position} scale={scale}>
      <CloudPuff position={[-1.1, -0.1, 0]} scale={[1.1, 0.7, 0.8]} color={tint} opacity={opacity} />
      <CloudPuff position={[0.35, 0.2, 0.1]} scale={[1.35, 0.95, 1]} color={tint} opacity={opacity} />
      <CloudPuff position={[1.5, -0.15, 0]} scale={[0.95, 0.65, 0.8]} color={tint} opacity={opacity} />
      <CloudPuff position={[-0.45, 0.35, 0.5]} scale={[0.78, 0.72, 0.7]} color={tint} opacity={opacity} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Island                                                             */
/* ------------------------------------------------------------------ */

function IslandRock() {
  const geometry = useMemo(() => {
    const g = new THREE.ConeGeometry(2.92, 3.7, 10, 5, false)
    g.rotateX(Math.PI)
    const positions = g.attributes.position
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i)
      const y = positions.getY(i)
      const z = positions.getZ(i)
      const angle = Math.atan2(z, x)
      const variation = 1 + Math.sin(angle * 3.1 + y * 2.3) * 0.075 + Math.cos(angle * 5.3) * 0.035
      positions.setX(i, x * variation)
      positions.setZ(i, z * variation)
    }
    g.computeVertexNormals()
    return g
  }, [])
  return (
    <group>
      <mesh geometry={geometry} position={[0, -1.63, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#a693dd" flatShading roughness={0.9} metalness={0} />
      </mesh>
      <mesh position={[0, -0.28, 0]} scale={[1.02, 0.25, 0.95]}>
        <sphereGeometry args={[2.95, 40, 14, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52]} />
        <meshStandardMaterial color="#8b78c6" flatShading roughness={0.9} />
      </mesh>
      {[-1.75, -0.6, 0.75, 1.9].map((x, i) => (
        <mesh
          key={i}
          position={[x, -1.5 - (i % 2) * 0.45, -0.2 + (i % 2) * 0.5]}
          rotation={[0.2, i * 1.7, 0.3]}
          scale={[0.3, 0.7 + (i % 2) * 0.3, 0.24]}
        >
          <coneGeometry args={[1, 1.7, 5]} />
          <meshStandardMaterial color={i % 2 ? '#c7b7ff' : '#f1b8e2'} emissive={i % 2 ? '#8d73d2' : '#dc8fc4'} emissiveIntensity={0.15} flatShading />
        </mesh>
      ))}
    </group>
  )
}

function IslandTop() {
  const flowers = useMemo(() => {
    const rng = (i: number) => {
      const x = Math.sin(i * 12.9898) * 43758.5453
      return x - Math.floor(x)
    }
    const colors = ['#ffb4cf', '#ffe18f', '#b9a8ff', '#ffc59e', '#a9f0d6']
    return Array.from({ length: 40 }, (_, i) => {
      const a = rng(i + 1) * Math.PI * 2
      const r = 1.55 + rng(i + 33) * 1.55
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r * 0.94
      const y = 1.0 - (x * x + z * z) * 0.035 + 0.03
      const foreground = i % 4 === 0
      return { x, y, z, color: colors[i % colors.length], scale: (0.8 + rng(i + 7) * 0.55) * (foreground ? 1.32 : 1), stem: 0.24 + rng(i + 9) * 0.22 }
    })
  }, [])

  return (
    <group>
      <mesh position={[0, -0.1, 0]} scale={[1.28, 0.38, 1.12]} receiveShadow>
        <sphereGeometry args={[2.85, 48, 22, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#69c893" roughness={0.82} metalness={0} />
      </mesh>
      <mesh position={[0, 0.14, -0.1]} scale={[1.18, 0.3, 1.02]} receiveShadow>
        <sphereGeometry args={[2.8, 44, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#82d7a4" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.3, -0.3]} scale={[0.9, 0.2, 0.8]} receiveShadow>
        <sphereGeometry args={[2.6, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#a5e6b7" roughness={1} />
      </mesh>

      {/* candy rim */}
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2
        const r = 3.35
        return (
          <mesh key={i} position={[Math.cos(a) * r, -0.2 + Math.sin(i * 1.7) * 0.04, Math.sin(a) * r * 0.9]} scale={[0.26, 0.16, 0.26]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={i % 3 === 0 ? '#ffc4da' : i % 3 === 1 ? '#fff2bb' : '#cbbdf7'} roughness={0.8} />
          </mesh>
        )
      })}

      {/* winding candy path */}
      {Array.from({ length: 9 }, (_, i) => {
        const z = 2.72 - i * 0.29
        const x = Math.sin(i * 1.05) * 0.28
        const y = 1.0 - (x * x + z * z) * 0.035 + 0.065
        return (
          <mesh key={i} position={[x, y, z]} rotation={[-Math.PI / 2, 0, i * 0.18 + 0.12]} scale={[0.3 + (i % 2) * 0.06, 0.42 + (i % 2) * 0.1, 1]}>
            <circleGeometry args={[1, 22]} />
            <meshStandardMaterial color={i % 2 ? '#ffe4ed' : '#ffefd7'} roughness={0.88} />
          </mesh>
        )
      })}

      {/* pond */}
      <group position={[1.8, 0.88, 0.55]} rotation={[-Math.PI / 2, 0, 0.15]}>
        <mesh scale={[1.1, 0.65, 1]}>
          <circleGeometry args={[1, 36]} />
          <meshStandardMaterial color="#7fdcf0" emissive="#5cc7ed" emissiveIntensity={0.16} roughness={0.28} metalness={0.05} />
        </mesh>
        <mesh position={[0.1, 0, 0.02]} scale={[0.95, 0.52, 1]}>
          <ringGeometry args={[0.82, 0.92, 36]} />
          <meshBasicMaterial color="#d9fbff" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-0.25, 0.08, 0.12]} scale={[0.22, 0.18, 1]} rotation={[0, 0, 0.3]}>
          <circleGeometry args={[1, 16]} />
          <meshStandardMaterial color="#91e2a8" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.22, -0.12, -0.1]} scale={[0.18, 0.13, 1]}>
          <circleGeometry args={[1, 16]} />
          <meshStandardMaterial color="#aeeeb2" side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* soft mossy patches and a star fountain */}
      {[
        [-1.2, 0.99, 1.2, 1.1, '#8fe3a9', 0.26],
        [1.35, 0.96, 1.7, 1.4, '#b4edb9', 0.22],
        [-1.1, 0.94, 2.1, 0.9, '#7bd49a', 0.2],
        [1.85, 0.98, -0.3, 0.8, '#a9e9b3', 0.22],
      ].map(([x, y, z, scale, color, opacity], i) => (
        <mesh key={i} position={[x as number, (y as number) - 0.02, z as number]} rotation={[-Math.PI / 2, 0, i * 0.7]} scale={[scale as number, (scale as number) * 0.62, 1]}>
          <circleGeometry args={[1, 28]} />
          <meshBasicMaterial color={color as string} transparent opacity={opacity as number} depthWrite={false} />
        </mesh>
      ))}
      <Fountain />
      {flowers.map((f, i) => (
        <group key={i} position={[f.x, f.y, f.z]} scale={f.scale * 1.55}>
          <mesh position={[0, f.stem / 2, 0]}>
            <cylinderGeometry args={[0.016, 0.022, f.stem, 5]} />
            <meshStandardMaterial color="#72bf95" />
          </mesh>
          {Array.from({ length: 5 }, (_, p) => {
            const a = (p / 5) * Math.PI * 2
            return (
              <mesh key={p} position={[Math.cos(a) * 0.075, f.stem + 0.04, Math.sin(a) * 0.075]} scale={[0.07, 0.04, 0.07]}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial color={f.color} emissive={f.color} emissiveIntensity={0.14} />
              </mesh>
            )
          })}
          <mesh position={[0, f.stem + 0.055, 0]}>
            <sphereGeometry args={[0.035, 8, 6]} />
            <meshStandardMaterial color="#ffe48b" emissive="#ffd84a" emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}

      {/* tiny mushrooms */}
      {[
        [-2.0, 0.58, 1.0],
        [-2.3, 0.55, 0.5],
        [2.45, 0.45, -0.3],
      ].map((p, i) => (
        <group key={i} position={p as [number, number, number]} scale={0.65 + i * 0.08}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.06, 0.1, 0.22, 8]} />
            <meshStandardMaterial color="#fff3df" />
          </mesh>
          <mesh position={[0, 0.24, 0]} scale={[0.24, 0.12, 0.24]}>
            <sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={i === 1 ? '#bba2ff' : '#ff9dbd'} roughness={0.6} />
          </mesh>
          <mesh position={[0.08, 0.29, 0.13]} scale={0.035}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#fff9e8" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function CandyTree({
  position,
  scale = 1,
  leaf = '#ffb4d2',
  fruit = '#ffe083',
}: {
  position: [number, number, number]
  scale?: number
  leaf?: string
  fruit?: string
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.17, 1, 8]} />
        <meshStandardMaterial color="#bb8a86" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.22, 0]} castShadow>
        <sphereGeometry args={[0.62, 20, 16]} />
        <meshStandardMaterial color={leaf} roughness={0.75} />
      </mesh>
      <mesh position={[-0.34, 1.0, 0.1]} castShadow>
        <sphereGeometry args={[0.38, 16, 12]} />
        <meshStandardMaterial color={leaf} roughness={0.8} />
      </mesh>
      <mesh position={[0.39, 1.04, -0.08]} castShadow>
        <sphereGeometry args={[0.4, 16, 12]} />
        <meshStandardMaterial color={leaf} roughness={0.8} />
      </mesh>
      <mesh position={[0.18, 1.62, 0.18]}>
        <sphereGeometry args={[0.11, 10, 8]} />
        <meshStandardMaterial color={fruit} emissive={fruit} emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[-0.4, 1.35, 0.34]}>
        <sphereGeometry args={[0.075, 10, 8]} />
        <meshStandardMaterial color={fruit} emissive={fruit} emissiveIntensity={0.5} />
      </mesh>
      <Glow position={[0.18, 1.62, 0.18]} color="#ffe6a0" scale={0.9} />
    </group>
  )
}


function Fountain() {
  const rings = useRef<THREE.Group>(null)
  const drops = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (rings.current) {
      rings.current.children.forEach((ring, i) => {
        const phase = (t * 0.32 + i * 0.33) % 1
        ring.scale.setScalar(0.45 + phase * 1.35)
        const material = (ring as THREE.Mesh).material as THREE.MeshBasicMaterial
        material.opacity = (1 - phase) * 0.32
      })
    }
    if (drops.current) {
      drops.current.children.forEach((drop, i) => {
        const phase = (t * 0.55 + i * 0.14) % 1
        const angle = i * 1.7
        drop.position.set(Math.cos(angle) * (0.35 + phase * 0.35), 0.32 + Math.sin(phase * Math.PI) * 0.6, Math.sin(angle) * (0.28 + phase * 0.28))
        const mesh = drop as THREE.Mesh
        mesh.scale.setScalar(0.016 + (1 - phase) * 0.018)
        ;((mesh).material as THREE.MeshBasicMaterial).opacity = Math.sin(phase * Math.PI) * 0.8
      })
    }
  })
  return (
    <group position={[0.22, 0.86, 1.92]} scale={0.8}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[0.56, 0.64, 0.16, 22]} />
        <meshStandardMaterial color="#f1dfc9" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.5, 28]} />
        <meshStandardMaterial color="#7fe0df" roughness={0.25} metalness={0.05} transparent opacity={0.86} />
      </mesh>
      <mesh position={[0, 0.26, 0]}>
        <cylinderGeometry args={[0.08, 0.19, 0.42, 12]} />
        <meshStandardMaterial color="#fff0df" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry args={[0.32, 0.22, 0.1, 16]} />
        <meshStandardMaterial color="#f9e6ce" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.59, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.27, 20]} />
        <meshStandardMaterial color="#8ae9e2" roughness={0.25} transparent opacity={0.8} />
      </mesh>
      <StarMesh position={[0, 0.92, 0]} scale={0.22} color="#ffe27b" />
      <Glow color="#ffe7a1" scale={1.3} position={[0, 0.88, 0]} />
      <group ref={rings}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.2, 0.235, 28]} />
            <meshBasicMaterial color="#bff9f1" transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <group ref={drops}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#d8fffa" transparent opacity={0.8} />
          </mesh>
        ))}
      </group>
      {[-0.5, 0.5].map((x, i) => (
        <mesh key={i} position={[x, 0.2, 0.32]} rotation={[-Math.PI / 2, 0, i ? 0.4 : -0.3]} scale={[0.16, 0.1, 1]}>
          <circleGeometry args={[1, 14]} />
          <meshStandardMaterial color="#96d6a0" side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

function Castle() {
  const roofTexture = useMemo(() => makeStripedTexture('#f07aa9', '#fff2df'), [])
  const roofTexture2 = useMemo(() => makeStripedTexture('#7f66dd', '#fff1dd'), [])
  useEffect(() => {
    return () => {
      roofTexture.dispose()
      roofTexture2.dispose()
    }
  }, [roofTexture, roofTexture2])
  const flagRef = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(clock.elapsedTime * 2.2) * 0.16
    }
  })
  return (
    <group position={[0, 0.26, -0.8]}>
      {/* little hill */}
      <mesh position={[0, 0.18, 0.1]} scale={[1.85, 0.42, 1.4]} castShadow receiveShadow>
        <sphereGeometry args={[1, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#9ee6bd" roughness={0.9} />
      </mesh>
      {/* main tower */}
      <mesh position={[0, 1.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.64, 0.82, 2.25, 20]} />
        <meshStandardMaterial color="#fff0e2" roughness={0.58} />
      </mesh>
      <mesh position={[0, 2.35, 0]} castShadow>
        <cylinderGeometry args={[0.86, 0.86, 0.22, 20]} />
        <meshStandardMaterial color="#ffd3e4" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.18, 0]} castShadow>
        <coneGeometry args={[1.1, 1.6, 24]} />
        <meshStandardMaterial map={roofTexture} roughness={0.45} />
      </mesh>
      <StarMesh position={[0, 4.16, 0]} scale={0.44} color="#ffdb6a" />
      <mesh ref={flagRef} position={[0, 4.1, 0]}>
        <mesh position={[0.36, 0.42, 0]} rotation={[0, 0, -0.08]}>
          <planeGeometry args={[0.75, 0.42]} />
          <meshStandardMaterial color="#ff89b9" side={THREE.DoubleSide} emissive="#ffb7d3" emissiveIntensity={0.2} />
        </mesh>
      </mesh>

      {/* side towers */}
      {[-1.2, 1.2].map((x, i) => (
        <group key={x} position={[x, 0.56, 0.18 - i * 0.08]}>
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.48, 1.65, 16]} />
            <meshStandardMaterial color={i ? '#f9ecde' : '#f5e8ff'} roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.58, 0]} castShadow>
            <coneGeometry args={[0.62, 1.2, 20]} />
            <meshStandardMaterial map={i ? roofTexture2 : roofTexture} roughness={0.45} />
          </mesh>
          <mesh position={[0, 2.18, 0]}>
            <sphereGeometry args={[0.09, 10, 8]} />
            <meshStandardMaterial color="#ffd976" emissive="#ffd976" emissiveIntensity={1} />
          </mesh>
        </group>
      ))}

      {/* door + windows */}
      <mesh position={[0, 0.76, 0.76]} rotation={[0.08, 0, 0]}>
        <planeGeometry args={[0.46, 0.74]} />
        <meshStandardMaterial color="#a673b8" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.06, 0.764]} rotation={[0.08, 0, 0]}>
        <circleGeometry args={[0.23, 18, 0, Math.PI]} />
        <meshStandardMaterial color="#a673b8" roughness={0.6} />
      </mesh>
      <mesh position={[0.14, 0.72, 0.78]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#ffe081" emissive="#ffd053" emissiveIntensity={1} />
      </mesh>
      {[
        [0, 1.85, 0.73, 0.19],
        [-0.38, 2.22, 0.64, 0.1],
        [0.38, 2.22, 0.64, 0.1],
      ].map(([x, y, z, s], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh>
            <circleGeometry args={[s as number, 16]} />
            <meshBasicMaterial color="#ffdf82" />
          </mesh>
          <Glow position={[0, 0, 0.02]} color="#ffe6a3" scale={(s as number) * 6} />
        </group>
      ))}
      {[-1.2, 1.2].map((x, i) => (
        <mesh key={i} position={[x, 1.1, 0.55]} rotation={[0.1, 0, 0]}>
          <circleGeometry args={[0.14, 16]} />
          <meshBasicMaterial color="#ffe8a4" />
        </mesh>
      ))}

      {/* bunting */}
      {Array.from({ length: 7 }, (_, i) => {
        const t = i / 6
        const x = -1.5 + t * 3
        const y = 2.46 + Math.sin(t * Math.PI) * 0.34
        return (
          <mesh key={i} position={[x, y, 0.68]} rotation={[0, 0, Math.sin(t * Math.PI + 0.3) * 0.08]}>
            <coneGeometry args={[0.11, 0.24, 3]} />
            <meshStandardMaterial color={i % 2 ? '#ffc5d8' : '#b9a8ff'} side={THREE.DoubleSide} />
          </mesh>
        )
      })}
      <mesh position={[0, 2.62, 0.7]}>
        <torusGeometry args={[1.54, 0.008, 5, 40, Math.PI * 1.05]} />
        <meshBasicMaterial color="#fff1d6" />
      </mesh>
    </group>
  )
}

function SpinnerFlower() {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.55
  })
  return (
    <group position={[-2.15, 0.58, 1.08]}>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.018, 0.026, 0.58, 6]} />
        <meshStandardMaterial color="#a5d5b2" />
      </mesh>
      <group ref={ref} position={[0, 0.58, 0]} rotation={[0.08, 0, 0]}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 0.15, Math.sin((i / 6) * Math.PI * 2) * 0.15, 0]} rotation={[0, 0, (i / 6) * Math.PI * 2]}>
            <planeGeometry args={[0.14, 0.25]} />
            <meshStandardMaterial color={i % 2 ? '#ffc3db' : '#d6c6ff'} side={THREE.DoubleSide} emissive={i % 2 ? '#ffa4c6' : '#b9a2ff'} emissiveIntensity={0.14} />
          </mesh>
        ))}
        <mesh>
          <sphereGeometry args={[0.06, 10, 8]} />
          <meshStandardMaterial color="#ffe37a" emissive="#ffd45a" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </group>
  )
}

function Rainbow() {
  const colors = ['#ff9ec6', '#ffbe9e', '#ffe08f', '#a8ecc1', '#93dcf7', '#bca9ff']
  return (
    <group position={[0.2, -1.4, -13.5]}>
      {colors.map((color, i) => (
        <group key={color}>
          <mesh>
            <torusGeometry args={[7.4 - i * 0.33, 0.2, 10, 80, Math.PI]} />
            <meshBasicMaterial color={color} transparent opacity={0.58} depthWrite={false} />
          </mesh>
          <mesh>
            <torusGeometry args={[7.4 - i * 0.33, 0.38, 10, 80, Math.PI]} />
            <meshBasicMaterial color={color} transparent opacity={0.1} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      ))}
      <Cloud position={[-7.1, 0, 0.3]} scale={1.3} tint="#fff5ed" opacity={0.65} />
      <Cloud position={[7.1, 0, 0.3]} scale={1.15} tint="#fff5ed" opacity={0.6} />
    </group>
  )
}

function Moon({ onSecret }: { onSecret: () => void }) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  return (
    <group
      position={[-6.3, 5.3, -13]}
      onClick={(event) => {
        event.stopPropagation()
        onSecret()
      }}
      onPointerOver={(event) => {
        event.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      <Glow color="#ffe7b0" scale={12} />
      <mesh>
        <sphereGeometry args={[2.55, 40, 32]} />
        <meshStandardMaterial color="#fff0c9" emissive="#ffd98f" emissiveIntensity={0.8} roughness={0.62} />
      </mesh>
      {[
        [-0.8, 0.55, 2.28, 0.38],
        [0.72, 1.05, 2.28, 0.24],
        [-0.25, -1.15, 2.27, 0.3],
        [1.25, -0.55, 2.2, 0.17],
      ].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[s, s, 0.16]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#f4dba6" roughness={1} transparent opacity={0.55} />
        </mesh>
      ))}
      {/* a sleepy little face */}
      <group position={[0, 0.2, 2.28]}>
        {[-0.55, 0.55].map((x, i) => (
          <mesh key={i} position={[x, 0, 0.08]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.15, 0.035, 8, 14, Math.PI]} />
            <meshBasicMaterial color="#8c749f" />
          </mesh>
        ))}
        {[-0.95, 0.95].map((x, i) => (
          <mesh key={`blush-${i}`} position={[x, -0.25, 0.08]} scale={[0.2, 0.1, 0.03]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#f2a6ac" transparent opacity={0.55} />
          </mesh>
        ))}
        <mesh position={[0, -0.18, 0.09]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.16, 0.025, 8, 16, Math.PI]} />
          <meshBasicMaterial color="#a98ca6" />
        </mesh>
      </group>
      <mesh rotation={[1.18, 0.3, 0.5]}>
        <torusGeometry args={[3.65, 0.035, 8, 80]} />
        <meshBasicMaterial color="#f3ddff" transparent opacity={0.3} />
      </mesh>
    </group>
  )
}

function DreamWhale({ onSecret }: { onSecret: () => void }) {
  const ref = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime
    ref.current.position.y = 5.15 + Math.sin(t * 0.52) * 0.22
    ref.current.position.x = 4.15 + Math.sin(t * 0.22) * 0.45
    ref.current.rotation.z = Math.sin(t * 0.42) * 0.04
  })
  return (
    <group
      ref={ref}
      position={[4.15, 5.15, -8.6]}
      rotation={[0, -0.55, 0]}
      scale={0.66}
      onClick={(event) => {
        event.stopPropagation()
        onSecret()
      }}
      onPointerOver={(event) => {
        event.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      <Glow scale={4} color="#c4bbff" />
      <mesh scale={[1.22, 0.76, 0.86]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color="#a8b9f3" roughness={0.42} metalness={0.02} emissive="#7d91e8" emissiveIntensity={0.1} />
      </mesh>
      <mesh position={[0.1, -0.33, 0.16]} scale={[0.92, 0.38, 0.66]}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshStandardMaterial color="#e7edff" roughness={0.7} />
      </mesh>
      <mesh position={[-0.6, 0.05, 0.77]}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshBasicMaterial color="#3f4d8f" />
      </mesh>
      <mesh position={[-0.6, 0.09, 0.84]}>
        <sphereGeometry args={[0.028, 8, 6]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.48, 0.15, 0.64]} rotation={[0.2, -0.3, -0.3]} scale={[0.5, 0.16, 0.3]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#91a9ec" roughness={0.5} />
      </mesh>
      <mesh position={[1.1, 0.05, -0.05]} rotation={[0, 0, 0.45]} scale={[0.5, 0.2, 0.1]}>
        <coneGeometry args={[1, 1.1, 3]} />
        <meshStandardMaterial color="#91a9ec" roughness={0.5} />
      </mesh>
      <mesh position={[1.1, 0.35, -0.05]} rotation={[0, 0, -0.25]} scale={[0.5, 0.2, 0.1]}>
        <coneGeometry args={[1, 1.1, 3]} />
        <meshStandardMaterial color="#b1c0f5" roughness={0.5} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <StarMesh key={i} position={[-0.15 + i * 0.16, 0.78 + i * 0.11, 0]} scale={0.09 + i * 0.015} color="#fff0a6" />
      ))}
      <MoteField count={12} scale={[2.5, 1.4, 1.5]} size={0.07} speed={0.3} color="#fff2b0" opacity={0.75} />
    </group>
  )
}

function Balloon() {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = 1.2 + Math.sin(clock.elapsedTime * 0.48 + 1) * 0.22
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.35) * 0.06
  })
  return (
    <group ref={ref} position={[-4.9, 1.2, -3.8]} scale={0.62}>
      <mesh scale={[0.78, 1, 0.78]}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshStandardMaterial color="#ffb6cd" roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.5, 0]} scale={[0.52, 0.56, 0.52]}>
        <sphereGeometry args={[1, 24, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#ffe6a8" roughness={0.5} />
      </mesh>
      {[-0.7, -0.35, 0, 0.35, 0.7].map((x, i) => (
        <mesh key={i} position={[x, 0, 0]} rotation={[0, 0, 0]} scale={[0.05, 0.95, 0.75]}>
          <sphereGeometry args={[1, 14, 20]} />
          <meshStandardMaterial color={i % 2 ? '#fff3de' : '#ffcadb'} roughness={0.7} transparent opacity={0.8} />
        </mesh>
      ))}
      {[-0.28, 0.28].map((x) => (
        <mesh key={x} position={[x, -1.16, 0]}>
          <cylinderGeometry args={[0.009, 0.009, 0.58, 4]} />
          <meshBasicMaterial color="#fff0d0" />
        </mesh>
      ))}
      <mesh position={[0, -1.55, 0]} scale={[0.34, 0.24, 0.28]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#c5966d" roughness={0.8} />
      </mesh>
      <mesh position={[0, -1.42, 0]} scale={[0.38, 0.2, 0.32]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#ffd993" emissive="#ffcf7b" emissiveIntensity={0.25} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Pods                                                               */
/* ------------------------------------------------------------------ */

function BubbleShell({ color, hovered }: { color: string; hovered: boolean }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uHover: { value: 0 },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uHover;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float fres = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.1);
            vec3 col = mix(uColor, vec3(1.0), fres * 0.46) * (0.7 + fres * 1.3);
            float alpha = 0.12 + fres * 0.52 + uHover * 0.05;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    [color],
  )
  useEffect(() => {
    return () => {
      material.dispose()
    }
  }, [material])
  useFrame((_, delta) => {
    const target = hovered ? 1 : 0
    material.uniforms.uHover.value = THREE.MathUtils.damp(material.uniforms.uHover.value, target, 8, delta)
  })
  return (
    <group>
      <mesh material={material} scale={1.02}>
        <sphereGeometry args={[0.88, 32, 24]} />
      </mesh>
      <mesh position={[0.36, 0.42, 0.64]} scale={[0.24, 0.13, 0.1]} rotation={[0.2, 0.3, 0.5]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh position={[-0.52, -0.34, 0.56]} scale={[0.1, 0.06, 0.04]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} />
      </mesh>
    </group>
  )
}

function CritterIcon() {
  return (
    <group scale={0.78} position={[0, 0.04, 0.08]}>
      <mesh position={[0, -0.12, 0]} scale={[0.55, 0.48, 0.48]}>
        <sphereGeometry args={[1, 24, 20]} />
        <meshStandardMaterial color="#ffafd0" roughness={0.62} emissive="#ff8fbf" emissiveIntensity={0.08} />
      </mesh>
      <mesh position={[-0.25, 0.42, 0]} scale={[0.16, 0.38, 0.16]} rotation={[0, 0, -0.16]}>
        <capsuleGeometry args={[0.5, 0.55, 4, 10]} />
        <meshStandardMaterial color="#ffc2dc" roughness={0.7} />
      </mesh>
      <mesh position={[0.25, 0.42, 0]} scale={[0.16, 0.38, 0.16]} rotation={[0, 0, 0.16]}>
        <capsuleGeometry args={[0.5, 0.55, 4, 10]} />
        <meshStandardMaterial color="#ffc2dc" roughness={0.7} />
      </mesh>
      {[-0.18, 0.18].map((x, i) => (
        <group key={i} position={[x, -0.06, 0.41]}>
          <mesh scale={[0.06, 0.08, 0.045]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshBasicMaterial color="#5d3e5b" />
          </mesh>
          <mesh position={[0.015, 0.025, 0.035]} scale={0.018}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.22, 0.43]} scale={[0.07, 0.045, 0.02]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color="#d46994" />
      </mesh>
      {[-0.34, 0.34].map((x, i) => (
        <mesh key={i} position={[x, -0.22, 0.38]} scale={[0.08, 0.045, 0.015]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#ff7fa9" transparent opacity={0.55} />
        </mesh>
      ))}
    </group>
  )
}

function BubbleIcon() {
  return (
    <group position={[0, 0.02, 0.05]}>
      {[
        [-0.28, 0.14, 0.18, '#a9efff'],
        [0.25, 0.24, 0.23, '#ffd9f2'],
        [0.13, -0.22, 0.15, '#d9ccff'],
      ].map(([x, y, s, color], i) => (
        <group key={i} position={[x as number, y as number, 0.2]}>
          <mesh scale={s as number}>
            <sphereGeometry args={[1, 20, 18]} />
            <meshPhysicalMaterial color={color as string} transparent opacity={0.5} roughness={0.08} metalness={0.05} emissive={color as string} emissiveIntensity={0.15} />
          </mesh>
          <mesh position={[-0.25, 0.27, 0.4]} scale={[0.18, 0.09, 0.04]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.7} />
          </mesh>
        </group>
      ))}
      <group position={[0.22, 0.42, 0.05]} rotation={[0, 0, -0.2]}>
        <mesh position={[0, -0.1, 0]}>
          <sphereGeometry args={[0.09, 12, 10]} />
          <meshStandardMaterial color="#fff4c4" emissive="#ffdf7c" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0.07, 0.09, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.35, 5]} />
          <meshStandardMaterial color="#fff4c4" emissive="#ffdf7c" emissiveIntensity={0.3} />
        </mesh>
      </group>
      <mesh position={[-0.44, 0.48, 0.1]} rotation={[0, 0, 0.16]}>
        <torusGeometry args={[0.17, 0.026, 6, 20, Math.PI * 1.5]} />
        <meshStandardMaterial color="#aee8ff" emissive="#82d8f4" emissiveIntensity={0.45} />
      </mesh>
    </group>
  )
}

function PuzzleIcon() {
  return (
    <group position={[0, 0.02, 0.05]}>
      {[
        [-0.27, 0.18, '#ffc5dd'],
        [0.2, 0.26, '#c1b1ff'],
        [0.21, -0.22, '#ffe09a'],
        [-0.27, -0.26, '#a7eacd'],
      ].map(([x, y, color], i) => (
        <mesh key={i} position={[x as number, y as number, 0.05 + i * 0.01]} rotation={[0, 0, (i - 1.5) * 0.2]} scale={[0.38, 0.38, 0.12]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={color as string} roughness={0.4} emissive={color as string} emissiveIntensity={0.1} />
        </mesh>
      ))}
      <StarMesh position={[0.1, 0.04, 0.3]} scale={0.36} color="#ffe278" />
    </group>
  )
}

function AtelierIcon() {
  return (
    <group position={[0, 0.03, 0.08]} rotation={[0.05, -0.05, 0.16]}>
      <mesh scale={[0.48, 0.42, 0.16]}>
        <sphereGeometry args={[1, 26, 18]} />
        <meshStandardMaterial color="#fff1d8" roughness={0.55} />
      </mesh>
      {[
        [-0.24, 0.16, '#ff9cc5'],
        [0.17, 0.22, '#ffd06b'],
        [0.29, -0.04, '#96e5cf'],
        [-0.16, -0.19, '#bba5ff'],
      ].map(([x, y, color], i) => (
        <mesh key={i} position={[x as number, y as number, 0.12]} scale={0.085}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color={color as string} emissive={color as string} emissiveIntensity={0.15} />
        </mesh>
      ))}
      <group position={[0.04, 0.04, 0.24]} rotation={[0, 0, -0.65]}>
        <mesh>
          <cylinderGeometry args={[0.03, 0.035, 0.7, 6]} />
          <meshStandardMaterial color="#f4a4c0" />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <coneGeometry args={[0.1, 0.25, 8]} />
          <meshStandardMaterial color="#9ce3d5" />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <sphereGeometry args={[0.06, 8, 6]} />
          <meshStandardMaterial color="#fff1a8" emissive="#ffe06c" emissiveIntensity={0.3} />
        </mesh>
      </group>
    </group>
  )
}

function TreasureIcon() {
  return (
    <group position={[0, 0.05, 0.1]}>
      <mesh position={[0, -0.08, 0]} scale={[0.54, 0.34, 0.22]}>
        <sphereGeometry args={[1, 22, 18]} />
        <meshStandardMaterial color="#82cfa8" roughness={0.62} />
      </mesh>
      <group position={[0.2, 0.2, 0.26]} rotation={[0, 0, -0.22]}>
        <mesh>
          <cylinderGeometry args={[0.035, 0.05, 0.74, 8]} />
          <meshStandardMaterial color="#9b7bd3" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.39, 0]}>
          <cylinderGeometry args={[0.1, 0.08, 0.1, 12]} />
          <meshStandardMaterial color="#ffd875" metalness={0.2} roughness={0.3} emissive="#ffcc58" emissiveIntensity={0.2} />
        </mesh>
      </group>
      <StarMesh position={[-0.23, 0.27, 0.34]} scale={0.36} color="#ffe486" />
      {[-0.67, -0.78, -0.9].map((x, i) => (
        <mesh key={i} position={[x + 0.5, 0.08 + i * 0.04, 0.2]} scale={0.035 - i * 0.006}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#fff0a4" />
        </mesh>
      ))}
    </group>
  )
}

function GardenIcon() {
  return (
    <group position={[0, -0.05, 0.1]} scale={0.9}>
      <mesh position={[0, -0.34, 0]} scale={[0.4, 0.3, 0.36]}>
        <cylinderGeometry args={[0.5, 0.36, 0.62, 16]} />
        <meshStandardMaterial color="#d99a70" roughness={0.62} />
      </mesh>
      <mesh position={[0, -0.19, 0]} scale={[0.45, 0.09, 0.41]}>
        <cylinderGeometry args={[0.5, 0.5, 0.2, 16]} />
        <meshStandardMaterial color="#f3bc90" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.032, 0.045, 0.62, 6]} />
        <meshStandardMaterial color="#62b57e" roughness={0.7} />
      </mesh>
      {[-1, 1].map((dir) => (
        <mesh key={dir} position={[dir * 0.13, 0.06, 0.04]} rotation={[0.2, 0, dir * -0.8]} scale={[0.16, 0.07, 0.1]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#8ed9a0" roughness={0.7} />
        </mesh>
      ))}
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.16, 0.42 + Math.sin(a) * 0.16, 0.06]} scale={[0.12, 0.09, 0.055]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={i % 2 ? '#ffafd0' : '#ffe18e'} emissive={i % 2 ? '#ff8fbb' : '#ffd35e'} emissiveIntensity={0.18} roughness={0.45} />
          </mesh>
        )
      })}
      <mesh position={[0, 0.42, 0.11]} scale={0.075}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#ffe27b" emissive="#ffc94e" emissiveIntensity={0.35} />
      </mesh>
    </group>
  )
}

function PostIcon() {
  return (
    <group position={[0, -0.07, 0.12]} rotation={[0, -0.08, 0]}>
      <mesh position={[0, 0.02, -0.06]} rotation={[0.1, 0, 0]} scale={[0.5, 0.33, 0.045]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#fff4dd" roughness={0.65} />
      </mesh>
      <mesh position={[0, -0.24, 0.06]} scale={[0.42, 0.34, 0.2]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ff9ab8" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.07, 0.06]} rotation={[0, 0, Math.PI / 4]} scale={[0.4, 0.4, 0.21]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffc2d4" roughness={0.45} />
      </mesh>
      <mesh position={[0, -0.13, 0.26]} scale={[0.27, 0.045, 0.02]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#6b4354" />
      </mesh>
      <mesh position={[0.37, 0.02, 0.08]} scale={[0.028, 0.3, 0.028]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#8b6a58" roughness={0.6} />
      </mesh>
      <mesh position={[0.48, 0.18, 0.08]} scale={[0.17, 0.1, 0.03]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ff6f9f" emissive="#ff9ab8" emissiveIntensity={0.25} roughness={0.45} />
      </mesh>
      <StarMesh position={[0, -0.26, 0.27]} scale={0.15} color="#ffe27a" />
    </group>
  )
}

function PodIcon({ id }: { id: GameId }) {
  if (id === 'critters') return <CritterIcon />
  if (id === 'bubbles') return <BubbleIcon />
  if (id === 'puzzle') return <PuzzleIcon />
  if (id === 'atelier') return <AtelierIcon />
  if (id === 'garden') return <GardenIcon />
  if (id === 'post') return <PostIcon />
  return <TreasureIcon />
}

function Pod({
  game,
  index,
  position,
  scale,
  mobile,
  complete,
  onSelect,
}: {
  game: GameMeta
  index: number
  position: [number, number, number]
  scale: number
  mobile: boolean
  complete: boolean
  onSelect: (id: GameId) => void
}) {
  const groupRef = useRef<THREE.Group>(null)
  const innerRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const reduceMotion = useReducedMotion()
  useCursor(hovered)
  const phase = index * 1.31

  useFrame(({ clock }, delta) => {
    if (!groupRef.current || !innerRef.current) return
    const t = clock.elapsedTime
    const targetY = reduceMotion ? 0 : Math.sin(t * 0.8 + phase) * 0.11
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetY, 3.5, delta)
    groupRef.current.rotation.y = Math.sin(t * 0.24 + phase) * 0.08
    const targetScale = hovered ? 1.075 : pressed ? 0.94 : 1
    innerRef.current.scale.setScalar(THREE.MathUtils.damp(innerRef.current.scale.x, targetScale, 7, delta))
    if (innerRef.current) {
      innerRef.current.rotation.y = Math.sin(t * 0.45 + phase) * 0.16 + (hovered ? 0.05 : 0)
    }
  })

  const activate = () => {
    setPressed(true)
    window.setTimeout(() => setPressed(false), 140)
    onSelect(game.id)
  }

  return (
    <group position={position}>
      <group
        ref={groupRef}
        position={[0, 0, 0]}
        scale={scale}
        onClick={(event) => {
          event.stopPropagation()
          activate()
        }}
        onPointerOver={(event) => {
          event.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <group ref={innerRef}>
          <mesh scale={0.92}>
            <sphereGeometry args={[0.88, 24, 18]} />
            <meshBasicMaterial color={game.color} transparent opacity={0.22} side={THREE.BackSide} depthWrite={false} />
          </mesh>
          <mesh scale={0.88}>
            <sphereGeometry args={[0.88, 24, 18]} />
            <meshBasicMaterial color={game.glow} transparent opacity={0.2} depthWrite={false} />
          </mesh>
          <Glow color={game.color} scale={1.9} position={[0, 0, -0.35]} />
          <BubbleShell color={game.color} hovered={hovered} />
          <PodIcon id={game.id} />
          <MoteField count={hovered ? 16 : 7} scale={[2.2, 2.2, 1.4]} size={0.065} speed={0.32} color={game.glow} opacity={hovered ? 0.95 : 0.62} />
        </group>
        {/* cloud nest */}
        <group position={[0, -0.78, 0]} scale={0.9}>
          <CloudPuff position={[-0.45, 0, 0]} scale={[0.58, 0.3, 0.45]} color={game.glow} opacity={0.9} />
          <CloudPuff position={[0.08, 0.1, 0]} scale={[0.7, 0.4, 0.56]} color="#fff9ee" opacity={0.95} />
          <CloudPuff position={[0.5, -0.02, 0]} scale={[0.48, 0.28, 0.4]} color={game.glow} opacity={0.86} />
        </group>
        {!mobile && (
          <mesh position={[0, -1, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.6, 0.6, 1]}>
            <ringGeometry args={[0.62, 0.82, 40]} />
            <meshBasicMaterial color={game.color} transparent opacity={0.36} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
        )}
        <Html
          center
          position={[0, mobile ? -1.16 : -1.28, 0.1]}
          zIndexRange={[30, 0]}
          style={{ pointerEvents: 'none' }}
          className="hub-label-holder"
        >
          <button
            className={`hub-label ${complete ? 'is-complete' : ''}`}
            style={{ '--game-color': game.color, '--game-deep': game.deep } as React.CSSProperties}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
            onClick={(e) => {
              e.stopPropagation()
              activate()
            }}
            aria-label={`${game.title}，${game.subtitle}`}
          >
            <span className="hub-label-copy">
              <strong>{game.title}</strong>
              <small>{game.subtitle}</small>
            </span>
            {complete ? (
              <span className="hub-label-star" title="已经收集星星">
                <StarIcon size={16} />
              </span>
            ) : (
              <span className="hub-label-play" aria-hidden="true">
                玩
              </span>
            )}
          </button>
        </Html>
      </group>
    </group>
  )
}

function Pods({ mobile, badges, onSelect }: { mobile: boolean; badges: GameId[]; onSelect: (id: GameId) => void }) {
  const desktopPositions: Record<GameId, [number, number, number]> = {
    critters: [-5.15, 1.5, 0.35],
    bubbles: [-3.4, 1.95, 0.95],
    garden: [-1.55, 2.3, 1.35],
    puzzle: [0.15, 2.48, 1.55],
    post: [1.85, 2.3, 1.35],
    atelier: [3.55, 1.93, 0.9],
    treasure: [5.15, 1.48, 0.35],
  }
  const mobilePositions: Record<GameId, [number, number, number]> = {
    critters: [-1.55, 4.4, -0.2],
    puzzle: [0, 4.25, 0.1],
    treasure: [1.55, 4.4, -0.2],
    bubbles: [-1.3, 3.0, 0.55],
    atelier: [1.3, 3.0, 0.55],
    garden: [-0.85, 1.65, 1.25],
    post: [0.85, 1.65, 1.25],
  }
  const desktopScales: Record<GameId, number> = {
    critters: 0.62,
    bubbles: 0.7,
    garden: 0.78,
    puzzle: 0.84,
    post: 0.78,
    atelier: 0.7,
    treasure: 0.62,
  }
  const mobileScales: Record<GameId, number> = {
    critters: 0.48,
    puzzle: 0.52,
    treasure: 0.48,
    bubbles: 0.54,
    atelier: 0.54,
    garden: 0.6,
    post: 0.6,
  }
  return (
    <group>
      {GAMES.map((game, i) => (
        <Pod
          key={game.id}
          game={game}
          index={i}
          position={(mobile ? mobilePositions : desktopPositions)[game.id]}
          scale={(mobile ? mobileScales : desktopScales)[game.id]}
          mobile={mobile}
          complete={badges.includes(game.id)}
          onSelect={onSelect}
        />
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Camera & atmosphere                                                */
/* ------------------------------------------------------------------ */

function CameraRig({ mobile }: { mobile: boolean }) {
  const { camera } = useThree()
  const reduced = useReducedMotion()
  const look = useRef(new THREE.Vector3(0, 1.35, 0))
  useFrame(({ clock, pointer }, delta) => {
    const t = clock.elapsedTime
    const baseX = 0
    const baseY = mobile ? 2.65 : 2.35
    const baseZ = mobile ? 18.5 : 13.4
    const targetX = baseX + (reduced ? 0 : pointer.x * (mobile ? 0.25 : 0.4) + Math.sin(t * 0.1) * 0.04)
    const targetY = baseY + (reduced ? 0 : pointer.y * (mobile ? 0.14 : 0.2) + Math.sin(t * 0.16) * 0.05)
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 2.8, delta)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 2.8, delta)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, baseZ, 1.8, delta)
    look.current.set(0, mobile ? 2.15 : 1.9, 0)
    camera.lookAt(look.current)
  })
  return null
}

function SkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTime: { value: 0 },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec3 vDir;

          float hash(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }

          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);

            vec3 low = vec3(1.0, 0.77, 0.72);
            vec3 midLow = vec3(0.98, 0.58, 0.78);
            vec3 midHigh = vec3(0.55, 0.46, 0.82);
            vec3 high = vec3(0.22, 0.23, 0.47);

            vec3 col = mix(low, midLow, smoothstep(0.15, 0.32, h));
            col = mix(col, midHigh, smoothstep(0.3, 0.5, h));
            col = mix(col, high, smoothstep(0.48, 0.82, h));

            float band1 = exp(-pow((h - 0.56 - sin(d.x * 4.0 + uTime * 0.08) * 0.035) * 18.0, 2.0));
            float band2 = exp(-pow((h - 0.68 - sin(d.z * 5.2 - uTime * 0.07) * 0.04) * 22.0, 2.0));
            col += vec3(0.32, 0.17, 0.36) * band1 * 0.20;
            col += vec3(0.16, 0.27, 0.38) * band2 * 0.17;

            float glow = pow(max(dot(d, normalize(vec3(-0.45, 0.32, -0.82))), 0.0), 11.0);
            col += vec3(1.0, 0.78, 0.59) * glow * 0.2;

            float milky = exp(-pow((h - 0.66 - d.x * 0.1) * 11.0, 2.0)) * 0.045;
            col += vec3(0.8, 0.72, 0.92) * milky;

            vec2 grid = vec2(atan(d.z, d.x) * 185.0, asin(clamp(d.y, -1.0, 1.0)) * 160.0);
            vec2 cell = floor(grid);
            float rnd = hash(cell + 17.3);
            vec2 starPos = vec2(hash(cell + 31.1), hash(cell + 79.7));
            vec2 local = fract(grid) - starPos;
            float pointDist = length(local * vec2(1.0, 1.25));
            float starPoint = smoothstep(0.2, 0.0, pointDist);
            float star = smoothstep(0.94, 1.0, rnd) * smoothstep(0.3, 0.52, h);
            float twinkle = 0.55 + 0.45 * sin(uTime * 1.7 + rnd * 30.0);
            col += vec3(1.0, 0.95, 0.77) * star * starPoint * twinkle * 1.4;

            float horizonGlow = smoothstep(0.48, 0.24, abs(h - 0.35));
            col = mix(col, vec3(1.0, 0.84, 0.69), horizonGlow * 0.1);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  )
  useEffect(() => {
    return () => {
      material.dispose()
    }
  }, [material])
  const ref = useRef<THREE.Mesh>(null)
  const { camera } = useThree()
  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime
    if (ref.current) ref.current.position.copy(camera.position)
  })
  return (
    <mesh ref={ref} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[42, 40, 24]} />
    </mesh>
  )
}

function Fireflies() {
  const group = useRef<THREE.Group>(null)
  const items = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: (Math.sin(i * 15.2) * 0.5 + 0.5) * 10 - 5,
        y: 0.5 + (Math.cos(i * 7.1) * 0.5 + 0.5) * 3.5,
        z: -2 + (Math.sin(i * 4.7) * 0.5 + 0.5) * 4.5,
        p: i * 1.7,
        s: 0.03 + (i % 3) * 0.013,
      })),
    [],
  )
  useFrame(({ clock }) => {
    if (!group.current) return
    const t = clock.elapsedTime
    group.current.children.forEach((child, i) => {
      const item = items[i]
      child.position.x = item.x + Math.sin(t * 0.6 + item.p) * 0.4
      child.position.y = item.y + Math.cos(t * 0.7 + item.p) * 0.26
    })
  })
  return (
    <group ref={group}>
      {items.map((item, i) => (
        <mesh key={i} position={[item.x, item.y, item.z]} scale={item.s}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color={i % 3 ? '#fff2ae' : '#ffc6df'} transparent opacity={0.9} />
        </mesh>
      ))}
    </group>
  )
}


function FerrisWheel() {
  const wheel = useRef<THREE.Group>(null)
  const cabins = useRef<Array<THREE.Group | null>>([])
  const colors = ['#ffb3ca', '#ffd17c', '#9ee8d1', '#b7a3ff', '#9edcff', '#ffa486', '#ffc3e5', '#c9e99a', '#ffde9d', '#aeb6ff']
  useFrame(({ clock }) => {
    if (!wheel.current) return
    const angle = clock.elapsedTime * 0.16
    wheel.current.rotation.z = angle
    cabins.current.forEach((cabin) => {
      if (cabin) cabin.rotation.z = -angle
    })
  })
  return (
    <group position={[5.15, 3.0, -6.4]} scale={0.74} rotation={[0, -0.12, 0]}>
      <mesh position={[0, -1.9, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.72, 0.25, 16]} />
        <meshStandardMaterial color="#fff0dc" roughness={0.7} />
      </mesh>
      {[-1, 1].map((dir) => (
        <mesh key={dir} position={[dir * 0.34, -0.9, 0]} rotation={[0, 0, dir * 0.32]} castShadow>
          <cylinderGeometry args={[0.05, 0.08, 2.1, 8]} />
          <meshStandardMaterial color="#a597d6" roughness={0.7} />
        </mesh>
      ))}
      <CloudPuff position={[-0.5, -2.15, 0.1]} scale={[0.9, 0.3, 0.65]} color="#fff6eb" opacity={0.5} />
      <CloudPuff position={[0.55, -2.1, -0.1]} scale={[0.8, 0.28, 0.6]} color="#fff6eb" opacity={0.42} />
      <group ref={wheel}>
        <mesh>
          <torusGeometry args={[1.52, 0.065, 10, 48]} />
          <meshStandardMaterial color="#fff4e4" roughness={0.35} emissive="#ffe8dd" emissiveIntensity={0.2} />
        </mesh>
        <mesh>
          <torusGeometry args={[1.22, 0.022, 8, 48]} />
          <meshBasicMaterial color="#dccfff" transparent opacity={0.55} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2
          return (
            <group key={i} rotation={[0, 0, a]}>
              <mesh position={[0, 0.76, 0]}>
                <cylinderGeometry args={[0.018, 0.018, 1.52, 5]} />
                <meshBasicMaterial color="#e4d8ff" transparent opacity={0.8} />
              </mesh>
            </group>
          )
        })}
        <mesh>
          <sphereGeometry args={[0.16, 16, 12]} />
          <meshStandardMaterial color="#ffdc8e" emissive="#ffca5e" emissiveIntensity={0.55} />
        </mesh>
        <Glow color="#ffe3a1" scale={1.3} />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2
          return (
            <group
              key={i}
              position={[Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0.03]}
              rotation={[0, 0, 0]}
              ref={(el) => {
                cabins.current[i] = el
              }}
            >
              <mesh position={[0, -0.18, 0]} scale={[0.23, 0.2, 0.22]} castShadow>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color={colors[i]} roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.02, 0]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[0.24, 0.23, 4]} />
                <meshStandardMaterial color="#fff0d7" roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.2, 0.225]} scale={[0.08, 0.08, 0.02]}>
                <circleGeometry args={[1, 10]} />
                <meshBasicMaterial color="#fff4c0" />
              </mesh>
            </group>
          )
        })}
      </group>
      <SparkleLights />
    </group>
  )
}

function SparkleLights() {
  return (
    <>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0.1]} scale={0.035}>
            <sphereGeometry args={[1, 6, 5]} />
            <meshBasicMaterial color="#fff0b1" />
          </mesh>
        )
      })}
    </>
  )
}

function ButterflyFriend({ seed = 0, color = '#ffc5de' }: { seed?: number; color?: string }) {
  const ref = useRef<THREE.Group>(null)
  const left = useRef<THREE.Mesh>(null)
  const right = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (0.24 + seed * 0.035) + seed * 2.2
    if (ref.current) {
      ref.current.position.set(Math.sin(t) * 4.2 - 0.3, 2.4 + Math.sin(t * 2.1) * 0.55 + seed * 0.2, 1.2 + Math.cos(t * 1.2) * 2.2)
      ref.current.rotation.y = Math.sin(t * 0.8) * 0.7
      ref.current.rotation.z = Math.sin(t * 1.6) * 0.08
    }
    const flap = Math.sin(clock.elapsedTime * 9 + seed) * 0.55
    if (left.current) left.current.rotation.y = flap
    if (right.current) right.current.rotation.y = -flap
  })
  return (
    <group ref={ref} scale={0.7}>
      <mesh>
        <capsuleGeometry args={[0.025, 0.12, 3, 6]} />
        <meshStandardMaterial color="#695873" />
      </mesh>
      <mesh ref={left} position={[-0.1, 0.01, 0]} rotation={[0.1, 0.3, 0.16]} scale={[0.16, 0.1, 0.04]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color={color} transparent opacity={0.92} emissive={color} emissiveIntensity={0.22} />
      </mesh>
      <mesh ref={right} position={[0.1, 0.01, 0]} rotation={[0.1, -0.3, -0.16]} scale={[0.16, 0.1, 0.04]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color={color} transparent opacity={0.92} emissive={color} emissiveIntensity={0.22} />
      </mesh>
    </group>
  )
}

function World({
  mobile,
  badges,
  onSelect,
  onSecret,
}: {
  mobile: boolean
  badges: GameId[]
  onSelect: (id: GameId) => void
  onSecret: (kind: 'moon' | 'whale') => void
}) {
  const island = useRef<THREE.Group>(null)
  const reduced = useReducedMotion()
  useFrame(({ clock }) => {
    if (!island.current) return
    island.current.rotation.z = reduced ? 0 : Math.sin(clock.elapsedTime * 0.23) * 0.007
    island.current.position.y = -1.4 + (reduced ? 0 : Math.sin(clock.elapsedTime * 0.34) * 0.035)
  })
  return (
    <>
      <SkyDome />
      <CameraRig mobile={mobile} />
      <ambientLight intensity={0.3} color="#ffe9e1" />
      <hemisphereLight args={['#ffe7c2', '#7f6bc7', 0.58]} />
      <directionalLight position={[6, 11, 7]} intensity={2.05} color="#fff0c7" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.001} />
      <pointLight position={[-6, 3, 5]} intensity={6} color="#ffa9d4" distance={14} decay={2} />
      <pointLight position={[5, 1.2, 4]} intensity={3.5} color="#a0e3ff" distance={10} decay={2} />

      <color attach="background" args={['#f7dff1']} />
      <fog attach="fog" args={['#e6cff3', 26, 52]} />

      <group ref={island} position={[0, -1.4, -2.6]} rotation={[0, -0.04, 0]} scale={1.3}>
        <IslandRock />
        <IslandTop />
        <Castle />
        {[
          [0, 0.91, -0.8, 2.2, 1.5, 0.16],
          [-2.25, 0.74, 0.7, 0.72, 0.5, 0.13],
          [2.15, 0.7, -0.5, 0.64, 0.44, 0.12],
          [-1.55, 0.69, -1.6, 0.5, 0.36, 0.1],
          [2.6, 0.63, -1.55, 0.44, 0.32, 0.1],
          [0.22, 0.87, 1.92, 0.7, 0.5, 0.12],
        ].map(([x, y, z, sx, sz, opacity], i) => (
          <mesh key={`shadow-${i}`} position={[x, y, z]} rotation={[-Math.PI / 2, 0, -0.1]} scale={[sx, sz, 1]}>
            <circleGeometry args={[1, 28]} />
            <meshBasicMaterial color="#3f7e60" transparent opacity={opacity} depthWrite={false} />
          </mesh>
        ))}
        <CandyTree position={[-2.25, 0.72, 0.7]} scale={0.92} leaf="#ff7fa9" />
        <CandyTree position={[2.15, 0.68, -0.5]} scale={0.78} leaf="#9b7cf0" fruit="#ffd27e" />
        <CandyTree position={[-1.55, 0.66, -1.6]} scale={0.62} leaf="#68d99e" fruit="#ffc2dc" />
        <CandyTree position={[2.6, 0.6, -1.55]} scale={0.55} leaf="#ffa569" />
        <SpinnerFlower />
      </group>

      <Pods mobile={mobile} badges={badges} onSelect={onSelect} />
      <Rainbow />
      <Moon onSecret={() => onSecret('moon')} />
      <DreamWhale onSecret={() => onSecret('whale')} />
      <Balloon />
      <FerrisWheel />
      <ButterflyFriend seed={0} color="#ffc5de" />
      <ButterflyFriend seed={1} color="#bda8ff" />
      <ButterflyFriend seed={2} color="#ffe59a" />

      <Cloud position={[-8.4, 4.6, -7.2]} scale={0.7} drift={1.0} opacity={0.34} />
      <Cloud position={[8.7, 3.6, -6.6]} scale={0.62} drift={0.8} opacity={0.28} tint="#ffe8f1" />
      <Cloud position={[0.4, -4.25, -2.2]} scale={1.05} drift={0.45} opacity={0.32} tint="#fff0e9" />
      <Cloud position={[-7.8, -2.8, -2.4]} scale={0.5} drift={0.9} opacity={0.16} tint="#fff1f6" />
      <Cloud position={[8.2, -2.9, -2]} scale={0.54} drift={0.8} opacity={0.15} tint="#fff3f0" />
      <Cloud position={[4.2, 6, -10]} scale={0.46} drift={0.5} opacity={0.25} tint="#f7eaff" />
      <Cloud position={[-4.4, 6.1, -10]} scale={0.42} drift={0.4} opacity={0.2} tint="#fff4e4" />

      <Fireflies />
      <MoteField count={76} scale={[22, 9, 10]} position={[0, 2, 0]} size={0.11} speed={0.2} drift={0.2} color="#fff8cf" opacity={0.75} />
      <MoteField count={16} scale={[14, 5, 5]} position={[0, 4.2, -3]} size={0.16} speed={0.15} drift={0.28} color="#ffdff1" opacity={0.4} />
    </>
  )
}

export function HubScene({
  badges,
  onSelect,
  onSecret,
}: {
  badges: GameId[]
  onSelect: (id: GameId) => void
  onSecret: (kind: 'moon' | 'whale') => void
}) {
  // Seven pods need the roomier phone layout a little earlier than the
  // original five-pod hub did, otherwise portrait tablets clip the outer pods.
  const mobile = useMediaQuery('(max-width: 980px)')
  return (
    <div className={`hub-canvas ${GAMES.length > 5 ? 'has-many-pods' : ''}`}>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, mobile ? 2.65 : 2.35, mobile ? 18.5 : 13.4], fov: mobile ? 46 : 43, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace
          gl.toneMapping = THREE.NeutralToneMapping
          gl.toneMappingExposure = 0.98
        }}
      >
        <World mobile={mobile} badges={badges} onSelect={onSelect} onSecret={onSecret} />
      </Canvas>
    </div>
  )
}

export default HubScene
