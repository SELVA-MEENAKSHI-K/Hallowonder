import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { audio } from '../audio/engine.js'
import { ribbed, mat } from '../creatures/Creature.jsx'
import { canvasTex, Halo } from './Effects.jsx'

const faceTex = [0, 1, 2].map(v => canvasTex(512, 256, g => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256)
  g.fillStyle = '#ffe27a'; g.shadowColor = '#ffb020'; g.shadowBlur = 16
  for (const x of [226, 286]) { g.beginPath(); if (v === 1) { g.lineWidth = 8; g.strokeStyle = '#ffe27a'; g.arc(x, 118, 14, Math.PI, 0); g.stroke() } else { g.ellipse(x, 112, v === 2 ? 11 : 14, v === 2 ? 20 : 15, 0, 0, 7); g.fill() } }
  g.beginPath(); g.moveTo(216, 142); g.quadraticCurveTo(256, v === 2 ? 192 : 200, 296, 142); g.quadraticCurveTo(256, 160, 216, 142); g.fill()
}))
export const lanternGeo = ribbed(12, 0.1)
// the face is painted on the sphere's front (+z) via an emissive map
const faceGeo = lanternGeo.clone()
{ const p = faceGeo.attributes.position, uv = faceGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setX(i, Math.atan2(p.getX(i), p.getZ(i)) / (Math.PI * 2) + 0.5) }
const pumpMats = faceTex.map(t => new THREE.MeshStandardMaterial({ color: '#f9761a', roughness: 0.5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.4 }))
pumpMats.forEach(m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(.16,.045,.004);') } })

export function JackPumpkin({ position, size = 1, float = 0.4, face = 0, phase = 0, rotation = 0, halo = true }) {
  const r = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase, k = audio.kick()
    r.current.position.y = position[1] + Math.sin(t * 1.3) * float
    r.current.rotation.set(0, rotation + Math.sin(t * 0.7) * 0.25, Math.sin(t * 0.9) * 0.1)
    r.current.scale.setScalar(size * (1 + k * 0.09))
  })
  return <group ref={r} position={position}>
    <mesh geometry={faceGeo} material={pumpMats[face % 3]} scale={[1, 0.82, 0.95]} />
    <mesh material={mat('#5b8f3a')} position={[0.05, 0.9, 0]} rotation={[0, 0, -0.35]}><cylinderGeometry args={[0.08, 0.14, 0.35, 8]} /></mesh>
    {halo && <Halo color="#ff8a1f" size={4} opacity={0.35} />}
  </group>
}

/* string of bulbs that chase with the beat */
const bulbGeo = new THREE.SphereGeometry(1, 10, 8)
export function Bulbs({ points, size = 0.17, colors = ['#ffcf4a', '#ff5fb0', '#63e6ff', '#8dff9a'] }) {
  const r = useRef()
  const cols = useMemo(() => colors.map(c => new THREE.Color(c)), [])
  const ready = useRef(false), tmp = useMemo(() => new THREE.Color(), [])
  useFrame(() => {
    const m = r.current
    if (!ready.current) { const o = new THREE.Object3D(); points.forEach((p, i) => { o.position.set(...p); o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(i, o.matrix) }); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); ready.current = true }
    const s = Math.floor(audio.beat() * 2)
    points.forEach((_, i) => m.setColorAt(i, tmp.copy(cols[(i + Math.floor(s / 4)) % cols.length]).multiplyScalar((i + s) % 3 === 0 ? 3 : 0.9)))
    m.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={r} args={[bulbGeo, undefined, points.length]} frustumCulled={false}><meshBasicMaterial toneMapped={false} /></instancedMesh>
}
export const catenary = (a, b, n = 16, sag = 1.2) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t] })
