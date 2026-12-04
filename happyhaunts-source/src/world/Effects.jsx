import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { audio } from '../audio/engine.js'

export const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
export const glowTex = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) })

export function Halo({ color, size = 4, opacity = 0.6, position, beat = 0 }) {
  const r = useRef()
  useFrame(() => { if (beat) r.current.scale.setScalar(size * (1 + audio.kick() * beat)) })
  return <sprite ref={r} position={position} scale={size}><spriteMaterial map={glowTex} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
}

/* ---------- fireworks: GPU particles in a ring buffer ---------- */
const MAX = 6000
export const fireworks = { queue: [], burst(pos, color, shape = 'sphere', loud = true) { if (this.queue.length < 30) this.queue.push({ pos: pos.slice(), color, shape, loud }) } }
const PALETTE = ['#ff8a2a', '#ff4fa8', '#7dffb0', '#58d6ff', '#ffe45c', '#b57bff']
export const randColor = () => PALETTE[Math.floor(Math.random() * PALETTE.length)]

export function Fireworks() {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const add = (n, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(MAX * s), s).setUsage(THREE.DynamicDrawUsage))
    add('position', 3); add('vel', 3); add('col', 3); add('birth', 1); add('life', 1)
    g.attributes.birth.array.fill(-100)
    return g
  }, [])
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute vec3 vel; attribute vec3 col; attribute float birth; attribute float life; uniform float time; uniform float px; varying vec3 vC; varying float vA;
      void main(){ float a = time - birth; float k = a / life; if(a < 0. || k > 1.){ gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; return; }
      vec3 p = position + vel * (1. - exp(-a*1.8))/1.8 + vec3(0.,-1.6*a*a,0.);
      vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv; gl_PointSize = px * (720. / -mv.z) * (1.-k*.6);
      vA = (1.-k*k) * (k > .6 ? .6 + .4*sin(time*40. + birth*900. + vel.x*7.) : 1.); vC = col; }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.; if(d>1.) discard; float g = pow(max(1.-d,0.0001),1.7); gl_FragColor = vec4(vC*2.8 + g*.6, min(1., g*1.5)*vA); }`
  }), [])
  const cur = useRef(0)
  useFrame(({ clock, gl }) => {
    const t = clock.elapsedTime
    material.uniforms.time.value = t; material.uniforms.px.value = gl.getPixelRatio()
    if (!fireworks.queue.length) return
    const A = geo.attributes, c = new THREE.Color()
    for (const f of fireworks.queue.splice(0)) {
      const heart = f.shape === 'heart', n = heart ? 260 : 170
      for (let i = 0; i < n; i++) {
        const j = cur.current = (cur.current + 1) % MAX
        let vx, vy, vz
        if (heart) { const a = i / n * Math.PI * 2, s = 1.05 * (i % 3 === 0 ? 0.82 : 1); vx = 16 * Math.sin(a) ** 3 * s; vy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s + 6; vz = (Math.random() - 0.5) }
        else { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), s = f.shape === 'ring' ? 15 : 8 + Math.random() * 7; vx = r * Math.cos(a) * s; vy = u * s * (f.shape === 'ring' ? 0.08 : 1); vz = r * Math.sin(a) * s }
        A.position.setXYZ(j, ...f.pos); A.vel.setXYZ(j, vx, vy, vz)
        c.set(i % 5 === 0 && !heart ? '#fff3c4' : f.color); A.col.setXYZ(j, c.r, c.g, c.b)
        A.birth.setX(j, t + Math.random() * 0.05); A.life.setX(j, heart ? 3.4 : 1.4 + Math.random())
      }
      if (f.loud) audio.boom()
    }
    for (const k in A) A[k].needsUpdate = true
  })
  return <points geometry={geo} material={material} frustumCulled={false} />
}

/* ---------- floating musical notes ---------- */
const noteTex = ['♪', '♫', '♬', '♩'].map(ch => canvasTex(96, 96, g => { g.font = 'bold 72px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#fff'; g.shadowBlur = 14; g.fillStyle = '#fff'; g.fillText(ch, 48, 52) }))
export const notes = { queue: [], emit(v, color) { if (this.queue.length < 40) this.queue.push({ x: v.x, y: v.y, z: v.z, color }) } }
export function Notes() {
  const refs = useRef([]), data = useRef(Array.from({ length: 90 }, () => ({ age: 9 }))), cur = useRef(0)
  useFrame((_, dt) => {
    for (const q of notes.queue.splice(0)) {
      const i = cur.current = (cur.current + 1) % 90, s = refs.current[i]
      data.current[i] = { age: 0, x: q.x + (Math.random() - 0.5) * 0.8, y: q.y, z: q.z + (Math.random() - 0.5) * 0.8, ph: Math.random() * 6 }
      s.material.color.set(q.color || randColor()).multiplyScalar(1.6)
    }
    data.current.forEach((d, i) => {
      const s = refs.current[i]; if (!s) return
      d.age += dt; s.visible = d.age < 2.6
      if (!s.visible) return
      s.position.set(d.x + Math.sin(d.age * 3 + d.ph) * 0.45, d.y + d.age * 1.5, d.z)
      s.scale.setScalar(Math.min(1, d.age * 6) * 0.85); s.material.opacity = Math.min(1, (2.6 - d.age) * 1.4)
      s.material.rotation = Math.sin(d.age * 4 + d.ph) * 0.3
    })
  })
  return <group>{data.current.map((_, i) => <sprite key={i} ref={el => (refs.current[i] = el)} visible={false}><spriteMaterial map={noteTex[i % 4]} transparent depthWrite={false} toneMapped={false} /></sprite>)}</group>
}

/* ---------- stage spotlight beams ---------- */
const beamGeo = new THREE.ConeGeometry(1, 1, 32, 1, true).translate(0, -0.5, 0)
export function Beam({ position, color, length = 16, width = 2.4, phase = 0, swing = 0.5, base = [0, 0] }) {
  const r = useRef()
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(color) }, k: { value: 1 } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = -position.y; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 c; uniform float k; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(clamp(abs(dot(normalize(vN),normalize(vV))),0.0001,1.),1.8); gl_FragColor = vec4(c, f*pow(clamp(1.-vY,0.,1.),1.3)*.42*k); }'
  }), [color])
  useFrame(() => {
    const b = audio.beat()
    r.current.rotation.set(base[0] + Math.cos(b * Math.PI / 4 + phase) * swing * 0.5, 0, base[1] + Math.sin(b * Math.PI / 4 + phase) * swing)
    m.uniforms.k.value = 0.7 + audio.kick() * 0.7
  })
  return <mesh ref={r} position={position} geometry={beamGeo} material={m} scale={[width, length, width]} />
}
