import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { audio } from '../audio/engine.js'
import Creature, { mat } from '../creatures/Creature.jsx'
import { notes, Halo } from '../world/Effects.jsx'
import { LAYOUT } from '../world/layout.js'

// pentatonic scale, so any tapping order sounds good over the backing music
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79]
const KEYS = 'asdfghjkl'
const COLORS = ['#ff5d8f', '#ff9a3d', '#ffe45c', '#8dff7a', '#4dffd0', '#58d6ff', '#7f9bff', '#b57bff', '#ff72e0']
export const excitement = { v: 0 }

function placements() {
  const out = []
  for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; out.push({ i, kind: i % 3 === 1 ? 'drum' : i % 3 === 2 ? 'crystal' : 'bell', x: t * 10.5, z: -t * t * 6 + 4.2, m: SCALE[i], color: COLORS[i] }) }
  return out
}

function Instrument({ d, register }) {
  const g = useRef(), ring = useRef(), light = useRef(), hit = useRef(9), hover = useRef(false)
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: d.color, emissive: d.color, emissiveIntensity: 0.45, roughness: 0.3 }), [])
  const play = () => {
    hit.current = 0; excitement.v = Math.min(1, excitement.v + 0.35)
    audio.gardenNote(d.kind, d.m + (d.kind === 'bell' ? 12 : 12))
    const v = new THREE.Vector3(); g.current.getWorldPosition(v); v.y += 3.4
    for (let i = 0; i < 4; i++) notes.emit(v, d.color)
  }
  useEffect(() => register(d.i, play), [])
  useFrame(({ clock }, dt) => {
    hit.current += dt
    const h = hit.current, t = clock.elapsedTime, k = audio.kick(), w = Math.exp(-h * 3.5)
    g.current.rotation.z = Math.sin(h * 16) * w * 0.28 + Math.sin(t * 1.1 + d.i) * 0.035
    g.current.scale.setScalar((1 + w * 0.22 + k * 0.025) * (hover.current ? 1.08 : 1))
    m.emissiveIntensity = 0.38 + w * 2 + k * 0.2 + (hover.current ? 0.3 : 0)
    ring.current.scale.setScalar(1 + h * 5); ring.current.material.opacity = Math.max(0, 0.85 - h * 0.85)
    light.current.material.opacity = 0.22 + w * 0.6
  })
  return <group position={[d.x, 0, d.z]}>
    <group ref={g} onClick={e => { if (e.delta > 8) return; e.stopPropagation(); play() }}
      onPointerOver={e => { e.stopPropagation(); hover.current = true; document.body.style.cursor = 'pointer' }} onPointerOut={() => { hover.current = false; document.body.style.cursor = '' }}>
      {d.kind === 'bell' && <>
        <mesh material={mat('#2f9d6a', 0.3)}><tubeGeometry args={[new THREE.CatmullRomCurve3([[0, 0, 0], [-0.25, 1.5, 0], [0, 2.8, 0], [0.55, 3.15, 0.1]].map(p => new THREE.Vector3(...p))), 24, 0.11, 8]} /></mesh>
        <mesh material={m} position={[0.6, 2.55, 0.1]} castShadow><latheGeometry args={[[[0.95, -0.55], [0.72, -0.38], [0.62, 0.05], [0.45, 0.4], [0.2, 0.55], [0.01, 0.6]].map(p => new THREE.Vector2(...p)), 28]} /></mesh>
        <mesh material={mat('#fff7c4', 2)} position={[0.6, 1.95, 0.1]}><sphereGeometry args={[0.2, 14, 10]} /></mesh>
        {[-1, 1].map(s => <mesh key={s} material={mat('#47c98a', 0.35)} position={[s * 0.55, 0.45, 0]} rotation={[0, 0, s * 0.6]} scale={[0.65, 0.1, 0.3]}><sphereGeometry args={[1, 16, 10]} /></mesh>)}
      </>}
      {d.kind === 'drum' && <>
        <mesh material={mat('#f3e8ff', 0.25)} position={[0, 0.65, 0]}><cylinderGeometry args={[0.42, 0.62, 1.3, 20]} /></mesh>
        <mesh material={m} position={[0, 1.2, 0]} scale={[1.25, 0.9, 1.25]} castShadow><sphereGeometry args={[1, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <mesh material={m} position={[0, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[1.25, 32]} /></mesh>
        {[0, 1, 2, 3, 4].map(i => <mesh key={i} material={mat('#ffffff', 1)} position={[Math.cos(i * 1.256) * 0.75, 1.9, Math.sin(i * 1.256) * 0.75]} scale={[0.19, 0.09, 0.19]}><sphereGeometry args={[1, 12, 8]} /></mesh>)}
        {[-0.2, 0.2].map(x => <mesh key={x} material={mat('#2a0f45')} position={[x, 0.82, 0.5]} rotation={[0, 0, 0]}><torusGeometry args={[0.1, 0.03, 8, 14, Math.PI]} /></mesh>)}
      </>}
      {d.kind === 'crystal' && <>
        {[[0, 1.5, 0, 0.62, 2.5, 0], [-0.65, 0.8, 0.2, 0.36, 1.4, 0.38], [0.68, 0.95, 0.1, 0.38, 1.6, -0.33]].map(([x, y, z, r, h, tl], i) => <mesh key={i} material={m} position={[x, y, z]} rotation={[0, i, tl]} scale={[r, h / 2, r]} castShadow><octahedronGeometry args={[1]} /></mesh>)}
        <mesh material={mat('#4a3a80', 0.2)} position={[0, 0.2, 0]} scale={[1.1, 0.4, 1]}><dodecahedronGeometry args={[1]} /></mesh>
      </>}
      <mesh position={[0, 1.8, 0]} visible={false}><cylinderGeometry args={[1.25, 1.25, 3.8, 8]} /></mesh>
    </group>
    <mesh ref={light} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><circleGeometry args={[1.7, 36]} /><meshBasicMaterial color={d.color} transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}><ringGeometry args={[0.9, 1.05, 48]} /><meshBasicMaterial color={d.color} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
  </group>
}

function Willow({ x, z, color }) {
  const strands = useRef([])
  useFrame(({ clock }) => { const t = clock.elapsedTime; strands.current.forEach((s, i) => { if (s) s.rotation.z = Math.sin(t * 1.4 + i) * (0.06 + excitement.v * 0.22) }) })
  return <group position={[x, 0, z]}>
    <mesh material={mat('#4a2a6e', 0.2)} position={[0, 3, 0]}><cylinderGeometry args={[0.35, 0.8, 6, 10]} /></mesh>
    {[[0, 6.9, 0, 2.2], [-1.8, 6.2, 0.3, 1.5], [1.8, 6.3, -0.2, 1.55], [0.3, 6.1, 1.8, 1.45], [-0.2, 6.2, -1.8, 1.4], [1, 7.6, 0.8, 1.2], [-1.1, 7.5, -0.5, 1.25]].map(([px, py, pz, r], i) => <mesh key={'c' + i} material={mat(color, 0.38 + (i % 3) * 0.06)} position={[px, py, pz]} scale={[r, r * 0.8, r]}><icosahedronGeometry args={[1, 2]} /></mesh>)}
    {Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283, r = 2.7 - (i % 3) * 0.35, len = 2 + (i % 4) * 0.6; return <group key={i} ref={el => (strands.current[i] = el)} position={[Math.cos(a) * r, 6, Math.sin(a) * r]}>
      <mesh material={mat(color, 0.8)} position={[0, -len / 2, 0]}><cylinderGeometry args={[0.025, 0.025, len, 5]} /></mesh>
      <mesh material={mat('#fff3b0', 2.2)} position={[0, -len, 0]}><octahedronGeometry args={[0.18]} /></mesh>
    </group> })}
  </group>
}

export default function Garden({ active }) {
  const a = LAYOUT.garden
  const players = useRef({}), items = useMemo(placements, []), next = useRef(2), dancers = useRef([])
  const register = (i, fn) => { players.current[i] = fn; return () => delete players.current[i] }
  useEffect(() => {
    if (!active) return
    const k = e => { const i = KEYS.indexOf(e.key.toLowerCase()); if (i >= 0 && !e.repeat && !e.ctrlKey && !e.metaKey) players.current[i]?.() }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [active])
  useFrame((_, dt) => {
    excitement.v *= Math.exp(-dt * 0.45)
    if (!active) { next.current = 2; return }
    const b = audio.beat()
    // the garden plays a gentle phrase by itself every other bar
    if (b >= next.current) { const bar = Math.floor(b / 4); if (bar % 2 === 1 && excitement.v < 0.3) { const e = excitement.v; players.current[[0, 3, 6, 2, 5, 8, 4, 7, 1][Math.floor(b + bar) % 9]]?.(); excitement.v = e + 0.07 } next.current = Math.floor(b) + 1 }
    dancers.current.forEach((g, i) => { if (g) { const target = 1 + excitement.v * 0.18; g.scale.setScalar(g.scale.x + (target - g.scale.x) * 0.1) } })
  })
  const mv = () => excitement.v > 0.6 ? 'cheer' : excitement.v > 0.25 ? 'wave' : 'sway'
  return <group position={a.pos} rotation={[0, a.rot, 0]}>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[14, 64]} /><meshStandardMaterial color="#145c5a" emissive="#0a3b45" emissiveIntensity={0.5} roughness={0.8} /></mesh>
    {[5, 9.5, 13.8].map(r => <mesh key={r} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r, r + 0.12, 96]} /><meshBasicMaterial color="#6dffc0" transparent opacity={0.45} /></mesh>)}
    {items.map(d => <Instrument key={d.i} d={d} register={register} />)}
    <Willow x={-9.5} z={-8} color="#2fd9c3" /><Willow x={9.5} z={-8} color="#c45cff" /><Willow x={0} z={-12} color="#ff6fb5" />
    {[['sprout', -4, -2.6], ['ghost', -1.3, -4, '#d9fff2'], ['puff', 1.5, -4, '#ffe05c'], ['cat', 4.2, -2.6], ['pumpkin', 0, -0.8]].map(([t, x, z, c], i) =>
      <group key={i} position={[x, 0, z]} ref={el => (dancers.current[i] = el)}><Creature type={t} color={c} seed={i} rotation={-x * 0.06} move={mv} sync={false} /></group>)}
    <Sparkles count={90} scale={[24, 6, 20]} position={[0, 3, 0]} size={8} speed={0.7} color="#a8fff0" />
    <Halo color="#3dffc0" position={[0, 3, -13]} size={26} opacity={0.25} beat={0.1} />
    <pointLight position={[0, 6, 4]} color="#8affd8" intensity={60} distance={24} />
  </group>
}
