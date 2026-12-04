import * as THREE from 'three'
import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import World from './world/World.jsx'
import { Fireworks, Notes } from './world/Effects.jsx'
import Festival from './scenes/Festival.jsx'
import DanceParty from './scenes/DanceParty.jsx'
import SingingShow from './scenes/SingingShow.jsx'
import Garden from './scenes/Garden.jsx'
import Finale from './scenes/Finale.jsx'
import CameraDirector from './CameraDirector.jsx'
import HUD from './ui/HUD.jsx'
import { useStore } from './store.js'
import { LAYOUT } from './world/layout.js'

function Lights({ low }) {
  const area = useStore(s => s.area)
  const light = useRef(), target = useMemo(() => new THREE.Object3D(), []), v = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    v.set(...(LAYOUT[area]?.pos || [0, 0, 0]))
    target.position.lerp(v, Math.min(1, dt * 2)); target.updateMatrixWorld()
    light.current.position.copy(target.position).add({ x: 16, y: 30, z: 18 })
  })
  return <>
    <hemisphereLight args={['#a6a0ff', '#3a1650', 1.15]} />
    <primitive object={target} />
    <directionalLight ref={light} target={target} color="#cbd6ff" intensity={1.7} castShadow={!low} shadow-mapSize={[1024, 1024]} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-camera-far={90} shadow-bias={-0.0006} />
    <directionalLight position={[-20, 8, -10]} color="#ff72c0" intensity={0.8} />
    <directionalLight position={[0, 10, 30]} color="#ffc48a" intensity={0.45} />
  </>
}

function Scenes({ low }) {
  const area = useStore(s => s.area), run = useStore(s => s.run)
  const finale = area === 'finale'
  return <>
    <group visible={!finale}><Garden active={area === 'garden'} /></group>
    <Festival active={area === 'festival'} />
    <DanceParty active={area === 'dance'} low={low} />
    <SingingShow active={area === 'singing'} />
    {finale && <Finale key={run} />}
  </>
}

export default function App() {
  const mobile = useMemo(() => matchMedia('(max-width: 800px), (pointer: coarse)').matches, [])
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const [low, setLow] = useState(mobile)
  const [failed] = useState(() => { try { return !document.createElement('canvas').getContext('webgl2') } catch { return true } })
  if (failed) return <div className="fallback"><h1>HappyHaunts</h1><p>This festival needs WebGL 2. Try a current version of Chrome, Edge, Firefox or Safari with hardware acceleration turned on.</p></div>
  return <div className="stage">
    <Canvas shadows={!mobile} dpr={low ? [1, 1.25] : [1, 1.6]} camera={{ fov: 48, near: 0.5, far: 700, position: [30, 30, 62] }} gl={{ antialias: !mobile, powerPreference: 'high-performance' }}>
      <color attach="background" args={['#0b0826']} />
      <fog attach="fog" args={['#1f0f47', 55, 175]} />
      <PerformanceMonitor onDecline={() => setLow(true)} />
      <Lights low={low} />
      <World low={mobile} />
      <Scenes low={low} />
      <Fireworks />
      <Notes />
      <CameraDirector reduced={reduced} />
      <EffectComposer multisampling={low ? 0 : 4}>
        <Bloom mipmapBlur intensity={low ? 0.65 : 0.85} luminanceThreshold={0.72} luminanceSmoothing={0.2} />
        <Vignette offset={0.22} darkness={0.55} />
      </EffectComposer>
    </Canvas>
    <HUD />
  </div>
}
