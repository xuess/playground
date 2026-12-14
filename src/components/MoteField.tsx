import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

type MoteFieldProps = {
  count?: number
  scale?: [number, number, number]
  position?: [number, number, number]
  color?: string
  size?: number
  opacity?: number
  speed?: number
  drift?: number
}

/**
 * Round, softly glowing motes drawn with a tiny circular point shader.
 * They read as fairy dust instead of blocky screen-space squares.
 */
export function MoteField({
  count = 20,
  scale = [4, 2, 2],
  position = [0, 0, 0],
  color = '#fff4c4',
  size = 0.08,
  opacity = 0.8,
  speed = 0.18,
  drift = 0.12,
}: MoteFieldProps) {
  const points = useRef<THREE.Points>(null)
  const gl = useThree((state) => state.gl)

  const viewportCount = count
  const axes = [scale[0], scale[1], scale[2]] as const

  const { positions, basePositions, phases } = useMemo(() => {
    const positions = new Float32Array(viewportCount * 3)
    const basePositions = new Float32Array(viewportCount * 3)
    const phases = new Float32Array(viewportCount)
    for (let i = 0; i < viewportCount; i++) {
      const x = (Math.random() - 0.5) * axes[0]
      const y = (Math.random() - 0.5) * axes[1]
      const z = (Math.random() - 0.5) * axes[2]
      positions[i * 3] = x
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = z
      basePositions[i * 3] = x
      basePositions[i * 3 + 1] = y
      basePositions[i * 3 + 2] = z
      phases[i] = Math.random() * Math.PI * 2
    }
    return { positions, basePositions, phases }
  }, [viewportCount, axes[0], axes[1], axes[2]])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacity },
          uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
          uSize: { value: size * 780 },
          uTime: { value: 0 },
        },
        vertexShader: `
          attribute float aPhase;
          uniform float uPixelRatio;
          uniform float uSize;
          uniform float uTime;
          varying float vTwinkle;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(uSize * uPixelRatio / max(1.0, -mv.z), 1.2, 26.0);
            vTwinkle = 0.62 + 0.38 * sin(uTime * 1.4 + aPhase);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vTwinkle;
          void main() {
            vec2 centered = gl_PointCoord - vec2(0.5);
            float dist = length(centered);
            if (dist > 0.5) discard;
            float core = smoothstep(0.22, 0.0, dist);
            float halo = smoothstep(0.5, 0.05, dist);
            float alpha = (halo * 0.35 + core * 0.9) * uOpacity * vTwinkle;
            gl_FragColor = vec4(uColor + vec3(core * 0.18), alpha);
          }
        `,
      }),
    [color, opacity, size, gl],
  )

  useEffect(() => {
    return () => {
      material.dispose()
    }
  }, [material])

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime
    material.uniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 2)
    if (!points.current) return
    const attr = points.current.geometry.attributes.position as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    const t = clock.elapsedTime * speed
    for (let i = 0; i < count; i++) {
      const phase = phases[i]
      arr[i * 3] = basePositions[i * 3] + Math.sin(t * 0.7 + phase) * drift
      arr[i * 3 + 1] = basePositions[i * 3 + 1] + Math.sin(t * 0.55 + phase * 1.7) * drift * 0.75
      arr[i * 3 + 2] = basePositions[i * 3 + 2] + Math.cos(t * 0.4 + phase) * drift * 0.5
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={points} position={position} frustumCulled={false} material={material}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
    </points>
  )
}

