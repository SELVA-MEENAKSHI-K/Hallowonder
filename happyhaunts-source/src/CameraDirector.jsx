import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { audio } from './audio/engine.js'
import { useStore } from './store.js'
import { LAYOUT } from './world/layout.js'

// [camera position, look-at target] in each area's local space
const SHOTS = {
  festival: [[[0, 8.5, 29], [0, 5, -1]], [[-11, 4, 18], [0, 4, 0]], [[3, 3.4, 12.5], [0, 3.4, 1]], [[14, 9, 20], [-1, 4, 0]], [[0, 15, 30], [0, 9, -6]]],
  dance: [[[0, 11, 24], [0, 1.8, 0]], [[-5.5, 5, 17], [0, 2, 0]], [[3, 3.2, 12], [0, 2, 0]], [[0.1, 25, 10], [0, 0, 0]], [[6.5, 7, 18], [0, 2.4, 0]]],
  singing: [[[0, 6, 22], [0, 4, 0]], [[-4, 3.4, 10.5], [-1, 3, 1]], [[5.5, 3.8, 11], [1.5, 2.9, 0]], [[0, 3.2, 9.6], [0, 2.9, 1]], [[11, 8, 19], [0, 3.8, -1]]],
  garden: [[[0, 9.5, 21.5], [0, 1.4, 0]], [[-5, 7.5, 19.5], [0, 1.5, 0]], [[5, 8, 19.5], [0, 1.5, 0]]]
}
const world = (area, [p, t]) => {
  const a = LAYOUT[area], up = new THREE.Vector3(0, 1, 0)
  return [p, t].map(v => new THREE.Vector3(...v).applyAxisAngle(up, a.rot).add(new THREE.Vector3(...a.pos)))
}
function desired(area, time) {
  const b = audio.beat()
  if (area === 'arrival') { const q = Math.sin(time * 0.09) * 0.75; return [new THREE.Vector3(Math.sin(q) * 48, 17 + Math.sin(time * 0.13) * 3, Math.cos(q) * 48 - 4), new THREE.Vector3(0, 9, -22), 0] }
  if (area === 'finale') {
    const bar = b / 4
    let a, r, h, ty = 3.4, cut
    if (bar < 4) { a = -0.5 + bar * 0.1; r = 33 - bar * 2; h = 17 - bar * 1.8; cut = 0 }
    else if (bar < 8) { a = (bar - 4) * 0.22 - 0.4; r = 20; h = 7; cut = 1 }
    else if (bar < 12) { a = 0.6 - (bar - 8) * 0.18; r = 14.5; h = 4.2; ty = 2.6; cut = 2 }
    else if (bar < 16) { a = -0.25 + (bar - 12) * 0.12; r = 25; h = 5; ty = 8; cut = 3 }
    else { const p = Math.min(1, (bar - 16) / 7), e = p * p * (3 - 2 * p); a = -0.12 * (1 - e) + Math.sin(time * 0.1) * 0.1 * p; r = 22 + e * 20; h = 14 + e * 7; ty = 3 + e * 8; cut = 4 }
    return [new THREE.Vector3(Math.sin(a) * r, h, Math.cos(a) * r), new THREE.Vector3(0, ty, 0), cut]
  }
  const list = SHOTS[area], every = area === 'singing' ? 8 : area === 'garden' ? 8 : 4
  const idx = Math.floor(Math.floor(b / 4) / every) % list.length
  const [p, t] = world(area, list[idx])
  p.x += Math.sin(time * 0.31) * 0.8; p.y += Math.sin(time * 0.43) * 0.35; p.z += Math.cos(time * 0.27) * 0.8
  return [p, t, idx]
}

export default function CameraDirector({ reduced }) {
  const { camera, gl, size } = useThree()
  const area = useStore(s => s.area), run = useStore(s => s.run)
  const s = useMemo(() => ({ pos: new THREE.Vector3(30, 30, 62), tgt: new THREE.Vector3(0, 8, -20), from: new THREE.Vector3(), fromT: new THREE.Vector3(), start: -1, dur: 0, shot: -1, arc: 0, yaw: 0, pitch: 0, zoom: 1, drag: null }), [])
  const pending = useRef(true)
  useEffect(() => { pending.current = true; s.yaw = s.pitch = 0; s.zoom = 1 }, [area, run])
  useEffect(() => {
    const el = gl.domElement, pts = new Map(); let pinch = 0
    const down = e => { pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0 }
    const move = e => {
      const o = pts.get(e.pointerId); if (!o) return
      if (pts.size === 1) { s.yaw = THREE.MathUtils.clamp(s.yaw - (e.clientX - o[0]) * 0.005, -1.3, 1.3); s.pitch = THREE.MathUtils.clamp(s.pitch + (e.clientY - o[1]) * 0.003, -0.15, 0.6) }
      pts.set(e.pointerId, [e.clientX, e.clientY])
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) s.zoom = THREE.MathUtils.clamp(s.zoom * pinch / d, 0.65, 1.35); pinch = d }
    }
    const up = e => { pts.delete(e.pointerId); pinch = 0 }
    const wheel = e => { s.zoom = THREE.MathUtils.clamp(s.zoom + e.deltaY * 0.0007, 0.65, 1.35) }
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: true })
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel) }
  }, [])
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime, [p, tg, shot] = desired(area, reduced ? t * 0.35 : t)
    const aspect = size.width / size.height
    const fit = aspect < 1.25 ? Math.min(2.1, Math.pow(1.25 / aspect, area === 'garden' ? 0.78 : 0.55)) : 1
    if (pending.current || (shot !== s.shot && s.start < 0)) {
      const travel = pending.current
      s.from.copy(s.pos); s.fromT.copy(s.tgt); s.start = t; s.dur = travel ? 3.6 : reduced ? 4 : 2.2; s.arc = travel ? Math.min(14, s.pos.distanceTo(p) * 0.22) : 0; pending.current = false
    }
    s.shot = shot
    if (s.start >= 0) {
      const k = Math.min(1, (t - s.start) / s.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
      s.pos.lerpVectors(s.from, p, e); s.pos.y += Math.sin(e * Math.PI) * s.arc; s.tgt.lerpVectors(s.fromT, tg, e)
      if (k >= 1) s.start = -1
    } else { const k = 1 - Math.exp(-Math.min(dt, 0.1) * 4); s.pos.lerp(p, k); s.tgt.lerp(tg, k) }
    if (!(s.drag)) { s.yaw *= Math.exp(-dt * 0.12); s.pitch *= Math.exp(-dt * 0.12) }
    v.copy(s.pos).sub(s.tgt).multiplyScalar(fit * s.zoom)
    v.applyAxisAngle(camera.up, s.yaw); v.y += s.pitch * v.length() * 0.6
    camera.position.copy(s.tgt).add(v); camera.position.y = Math.max(1.4, camera.position.y)
    camera.lookAt(s.tgt)
    const fov = aspect < 1 ? 56 : 48
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
    useStore.getState().tickTour()
  })
  return null
}
