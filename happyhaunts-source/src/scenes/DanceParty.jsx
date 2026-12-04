import * as THREE from 'three'
import { useMemo, useRef, useLayoutEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { audio } from '../audio/engine.js'
import Creature, { mat, MOVES } from '../creatures/Creature.jsx'
import { Bulbs, catenary, lanternGeo, JackPumpkin } from '../world/Props.jsx'
import { Beam, Halo, notes } from '../world/Effects.jsx'
import { LAYOUT } from '../world/layout.js'

const N = 11, SIZE = 1.7
function Floor({ active, low }) {
  const r = useRef(), wave = useRef({ x: 0, z: 0, t: -99 }), clk = useRef(0)
  const tmp = useMemo(() => new THREE.Color(), [])
  const cols = useMemo(() => ['#ff3d9a', '#7a4dff', '#27d6ff', '#ffb52e', '#4dff9e'].map(c => new THREE.Color(c)), [])
  useLayoutEffect(() => { const o = new THREE.Object3D(); for (let i = 0; i < N * N; i++) { o.position.set((i % N - 5) * SIZE, 0, (Math.floor(i / N) - 5) * SIZE); o.updateMatrix(); r.current.setMatrixAt(i, o.matrix) } r.current.computeBoundingSphere() }, [])
  useFrame(({ clock }) => {
    const b = audio.beat(), bi = Math.floor(b), k = audio.kick(), mode = Math.floor(b / 16) % 3; clk.current = clock.elapsedTime
    const w = wave.current, age = clock.elapsedTime - w.t
    for (let i = 0; i < N * N; i++) {
      const x = i % N - 5, z = Math.floor(i / N) - 5, d = Math.hypot(x, z)
      let ci, lv
      if (mode === 0) { ci = Math.floor(d - b + 100); lv = Math.floor(d - bi + 100) % 3 === 0 ? 1 : 0.22 }
      else if (mode === 1) { ci = bi + ((x + z) & 1); lv = ((x + z + bi) & 1) ? 0.18 + k * 0.7 : 0.12 }
      else { const a = Math.atan2(z, x); ci = Math.floor((a / 6.283 + 0.5) * 10 + d * 0.4 - b); lv = 0.2 + 0.7 * Math.max(0, Math.sin(a * 3 - b * Math.PI / 2 + d * 0.5)) }
      if (age < 2) { const q = Math.exp(-Math.pow(Math.hypot(x - w.x, z - w.z) - age * 9, 2)); lv += q * 1.8 }
      r.current.setColorAt(i, tmp.copy(cols[((ci % 5) + 5) % 5]).multiplyScalar(lv * 1.25))
    }
    r.current.instanceColor.needsUpdate = true
  })
  return <group>
    <mesh material={mat('#1a0e3a', 0.2, 0.3)} position={[0, 0.17, 0]} receiveShadow><boxGeometry args={[N * SIZE + 0.9, 0.34, N * SIZE + 0.9]} /></mesh>
    {!low && active && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.35, 0]}><planeGeometry args={[N * SIZE, N * SIZE]} /><MeshReflectorMaterial resolution={512} blur={[200, 80]} mixBlur={0.8} mixStrength={5} mirror={0.7} color="#2a1858" metalness={0.5} roughness={0.7} /></mesh>}
    <instancedMesh ref={r} args={[undefined, undefined, N * N]} position={[0, 0.38, 0]} onClick={e => { if (e.delta > 8) return; const i = e.instanceId; wave.current = { x: i % N - 5, z: Math.floor(i / N) - 5, t: clk.current }; audio.chirp(); notes.emit(e.point) }}>
      <boxGeometry args={[SIZE * 0.9, 0.04, SIZE * 0.9]} /><meshBasicMaterial transparent opacity={0.78} toneMapped={false} />
    </instancedMesh>
  </group>
}

function DiscoPumpkin() {
  const r = useRef(), dots = useRef()
  const d = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ a: i * 2.4, r: 1.5 + (i % 17) * 0.65 })), [])
  const o = useMemo(() => new THREE.Object3D(), []), c = useMemo(() => new THREE.Color(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, k = audio.kick()
    r.current.rotation.y = t * 0.8; r.current.scale.setScalar(1.35 + k * 0.14)
    d.forEach((p, i) => { o.position.set(Math.cos(p.a + t * 0.55) * p.r, 0.43, Math.sin(p.a + t * 0.55) * p.r); o.rotation.x = -Math.PI / 2; o.scale.setScalar(0.12 + k * 0.1); o.updateMatrix(); dots.current.setMatrixAt(i, o.matrix); dots.current.setColorAt(i, c.setHSL((i * 0.07 + t * 0.05) % 1, 1, 0.75)) })
    dots.current.instanceMatrix.needsUpdate = true; dots.current.instanceColor.needsUpdate = true
  })
  return <>
    <group ref={r} position={[0, 10.2, 0]}>
      <mesh geometry={lanternGeo}><meshStandardMaterial color="#ffb347" metalness={0.65} roughness={0.2} emissive="#ff6a00" emissiveIntensity={0.7} flatShading /></mesh>
    </group>
    <Halo color="#ffa040" position={[0, 10.2, 0]} size={9} opacity={0.55} beat={0.3} />
    <instancedMesh ref={dots} args={[undefined, undefined, 70]} frustumCulled={false}><circleGeometry args={[1, 14]} /><meshBasicMaterial transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></instancedMesh>
  </>
}

const CREW = [['pumpkin'], ['ghost', '#ffd9f4'], ['cat'], ['sprout'], ['puff'], ['mummy'], ['bat'], ['pumpkin', '#ffd23f']]
export default function DanceParty({ active, low }) {
  const a = LAYOUT.dance
  const ring = useRef([]), spin = useRef(0)
  // 8-bar sections: circle parade, duets face to face, synchronised lines
  useFrame((_, dt) => {
    const b = audio.beat(), sec = Math.floor(b / 32) % 3, k = 1 - Math.exp(-2.5 * Math.min(dt, 0.05))
    spin.current += dt * 0.35
    ring.current.forEach((g, i) => {
      if (!g) return
      let x, z, ry
      if (sec === 0) { const q = i / 8 * 6.283 + spin.current; x = Math.cos(q) * 6.3; z = Math.sin(q) * 6.3; ry = Math.atan2(-x, -z) }
      else if (sec === 1) { const pair = Math.floor(i / 2), s = i % 2 ? 1 : -1, px = pair % 2 ? 4.2 : -4.2, pz = pair < 2 ? 3.4 : -3.6; x = px + s * (1.4 + Math.sin(b * Math.PI / 2) * 0.35); z = pz; ry = -s * 1.1 }
      else { x = (i % 4 - 1.5) * 3.4 + (i < 4 ? 0 : 1.2); z = i < 4 ? 3.6 : -2.4; ry = 0 }
      g.position.x += (x - g.position.x) * k; g.position.z += (z - g.position.z) * k
      let diff = ry - g.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); g.rotation.y += diff * k
    })
  })
  const posts = [[-10.4, -10.4], [10.4, -10.4], [10.4, 10.4], [-10.4, 10.4]]
  const lights = useMemo(() => posts.flatMap(([x, z], i) => { const [nx, nz] = posts[(i + 1) % 4]; return catenary([x, 8, z], [nx, 8, nz], 22, 1.7) }), [])
  return <group position={a.pos} rotation={[0, a.rot, 0]}>
    <Floor active={active} low={low} />
    <DiscoPumpkin />
    {posts.map(([x, z], i) => <group key={i} position={[x, 0, z]}>
      <mesh material={mat('#6b3cc2', 0.3)} position={[0, 4, 0]} castShadow><cylinderGeometry args={[0.22, 0.32, 8, 12]} /></mesh>
      <JackPumpkin position={[0, 8.8, 0]} size={0.85} face={i} phase={i} float={0.1} rotation={Math.atan2(-x, -z)} />
      <Beam position={[0, 8.1, 0]} color={['#ff4fa8', '#58d6ff', '#ffd34d', '#8dff9a'][i]} length={13} width={2.2} phase={i * 1.6} swing={0.35} base={[z > 0 ? 0.75 : -0.75, x > 0 ? -0.75 : 0.75]} />
    </group>)}
    <Bulbs points={lights} />
    <pointLight position={[0, 6, 0]} color="#c36bff" intensity={70} distance={26} />
    <group position={[0, 0.4, 0]}>
      {/* lead duo in the middle */}
      <Creature type="puff" color="#ff5fb0" position={[-1.25, 0, 0.3]} rotation={0.2} scale={1.3} move={bar => ['spin', 'point', 'jump', 'shimmy'][Math.floor(bar / 4) % 4]} />
      <Creature type="sprout" position={[1.25, 0, 0.3]} rotation={-0.2} scale={1.3} seed={1} move={bar => ['spin', 'point', 'jump', 'shimmy'][Math.floor(bar / 4) % 4]} />
      {CREW.map(([t, c], i) => <group key={i} ref={el => (ring.current[i] = el)} position={[Math.cos(i / 8 * 6.283) * 6.3, 0, Math.sin(i / 8 * 6.283) * 6.3]}>
        <Creature type={t} color={c} seed={i} move={bar => { const sec = Math.floor(bar / 8) % 3; return sec === 0 ? ['bounce', 'wave'][Math.floor(bar / 4) % 2] : sec === 1 ? ['clap', 'sway'][(Math.floor(bar / 2) + Math.floor(i / 2)) % 2] : ['point', 'jump', 'spin', 'clap'][Math.floor(bar / 2) % 4] }} />
      </group>)}
    </group>
    <Creature type="ghost" color="#c9f6ff" role="player" position={[0, 2.4, -12.3]} scale={1.3} shadow={false} />
    <group position={[0, 0, -11.3]}>
      <mesh material={mat('#34206b', 0.3)} position={[0, 1.4, 0]}><boxGeometry args={[6.4, 2.8, 1.4]} /></mesh>
      <Bulbs points={Array.from({ length: 15 }, (_, i) => [-2.8 + i * 0.4, 2.5, 0.75])} size={0.12} />
      {[-1.6, 1.6].map(x => <mesh key={x} material={mat('#58d6ff', 0.8)} position={[x, 2.9, 0]}><cylinderGeometry args={[0.85, 0.85, 0.15, 30]} /></mesh>)}
    </group>
  </group>
}
