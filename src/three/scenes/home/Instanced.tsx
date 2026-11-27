import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pathX, smoothstep, terrainHeight } from '@/lib/terrain';
import { seeded } from '@/lib/id';
import { glowStandard, hdrBasic, setGlow, xform } from './materials';
import { homeMotion } from './motion';
import type { LampSpec, PumpkinSpec, TreeSpec } from './layout';

const merge = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const g = mergeGeometries(parts, false);
  if (!g) throw new Error('Could not merge geometry');
  parts.forEach((p) => p.dispose());
  return g;
};

/* ------------------------------------------------------------------ */
/* Pumpkins: whole patch = 4 draw calls, every face glows and breathes  */
/* ------------------------------------------------------------------ */
function pumpkinBody() {
  return merge(Array.from({ length: 5 }, (_, i) => xform(new THREE.SphereGeometry(0.65, 11, 9), [0, 0, 0], [0.62, 0.95, 1], [0, (i / 5) * Math.PI, 0])));
}
function faceSmile() {
  const eye = (x: number) => xform(new THREE.SphereGeometry(0.09, 10, 8), [x, 0.12, 0.52], [1, 1.2, 0.4]);
  return merge([eye(-0.2), eye(0.2), xform(new THREE.TorusGeometry(0.2, 0.04, 6, 14, Math.PI), [0, -0.08, 0.52], [1.2, 1, 0.4], [0, 0, Math.PI])]);
}
function faceGrin() {
  const eye = (x: number) => xform(new THREE.TorusGeometry(0.08, 0.03, 6, 10, Math.PI), [x, 0.12, 0.52]);
  const tooth = (x: number) => xform(new THREE.BoxGeometry(0.07, 0.07, 0.05), [x, -0.14, 0.5]);
  return merge([eye(-0.2), eye(0.2), xform(new THREE.TorusGeometry(0.2, 0.045, 6, 14, Math.PI), [0, -0.12, 0.52], [1.3, 1, 0.4], [0, 0, Math.PI]), tooth(-0.1), tooth(0.1)]);
}
const pumpkinStem = () => xform(new THREE.CylinderGeometry(0.07, 0.11, 0.25, 8), [0, 0.62, 0], [1, 1, 1], [0, 0, 0.15]);

export function PumpkinPatch({ items }: { items: PumpkinSpec[] }) {
  const body = useRef<THREE.InstancedMesh>(null);
  const faceA = useRef<THREE.InstancedMesh>(null);
  const faceB = useRef<THREE.InstancedMesh>(null);
  const stem = useRef<THREE.InstancedMesh>(null);
  const assets = useMemo(
    () => ({
      body: pumpkinBody(), faceA: faceSmile(), faceB: faceGrin(), stem: pumpkinStem(),
      bodyMat: glowStandard(0.32, 0.55),
      faceMat: hdrBasic('#ffe6a0', 2.2),
      stemMat: new THREE.MeshStandardMaterial({ color: '#4fb37a', roughness: 0.8 }),
      faceBase: new THREE.Color('#ffe6a0'),
    }),
    [],
  );
  useEffect(() => () => { assets.body.dispose(); assets.faceA.dispose(); assets.faceB.dispose(); assets.stem.dispose(); assets.bodyMat.dispose(); assets.faceMat.dispose(); assets.stemMat.dispose(); }, [assets]);

  const data = useMemo(() => {
    let a = 0;
    let b = 0;
    return items.map((it, i) => ({ ...it, y: terrainHeight(it.x, it.z), face: i % 2, slot: i % 2 ? b++ : a++ }));
  }, [items]);
  const countA = data.filter((d) => d.face === 0).length;
  const countB = data.length - countA;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const c = new THREE.Color();
    data.forEach((d, i) => body.current?.setColorAt(i, c.set(d.color)));
    if (body.current?.instanceColor) body.current.instanceColor.needsUpdate = true;
  }, [data]);

  useFrame(({ clock }) => {
    if (!body.current || !faceA.current || !faceB.current || !stem.current) return;
    const m = homeMotion();
    const t = clock.elapsedTime;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      const breathe = Math.sin(t * 1.5 + d.phase) * 0.07 * m;
      const hop = Math.max(0, Math.sin(t * 1.1 + d.phase * 2)) ** 6 * 0.4 * d.s * m; // an occasional happy hop
      dummy.position.set(d.x, d.y + 0.59 * d.s * (1 - breathe) + hop, d.z);
      dummy.rotation.set(0, d.yaw + Math.sin(t * 0.7 + d.phase) * 0.14 * m, 0);
      dummy.scale.set(d.s * (1 + breathe * 0.7), d.s * (1 - breathe), d.s * (1 + breathe * 0.7));
      dummy.updateMatrix();
      body.current.setMatrixAt(i, dummy.matrix);
      stem.current.setMatrixAt(i, dummy.matrix);
      (d.face ? faceB.current : faceA.current).setMatrixAt(d.slot, dummy.matrix);
    }
    body.current.instanceMatrix.needsUpdate = true;
    stem.current.instanceMatrix.needsUpdate = true;
    faceA.current.instanceMatrix.needsUpdate = true;
    faceB.current.instanceMatrix.needsUpdate = true;
    setGlow(assets.bodyMat, 0.32 + Math.sin(t * 1.2) * 0.07 * m);
    assets.faceMat.color.copy(assets.faceBase).multiplyScalar(2.1 + Math.sin(t * 2.0) * 0.5 * m); // slow candle-like glow, well under 3 Hz
  });

  return (
    <>
      <instancedMesh ref={body} args={[assets.body, assets.bodyMat, data.length]} frustumCulled={false} />
      <instancedMesh ref={stem} args={[assets.stem, assets.stemMat, data.length]} frustumCulled={false} />
      <instancedMesh ref={faceA} args={[assets.faceA, assets.faceMat, Math.max(1, countA)]} frustumCulled={false} />
      <instancedMesh ref={faceB} args={[assets.faceB, assets.faceMat, Math.max(1, countB)]} frustumCulled={false} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Lantern posts along the path (posts + glowing bulbs + caps)          */
/* ------------------------------------------------------------------ */
export function LanternField({ lamps }: { lamps: LampSpec[] }) {
  const post = useRef<THREE.InstancedMesh>(null);
  const bulb = useRef<THREE.InstancedMesh>(null);
  const cap = useRef<THREE.InstancedMesh>(null);
  const assets = useMemo(
    () => ({
      post: xform(new THREE.CylinderGeometry(0.05, 0.075, 2.3, 8), [0, 1.15, 0]),
      bulb: new THREE.SphereGeometry(0.22, 14, 12),
      cap: xform(new THREE.ConeGeometry(0.2, 0.18, 8), [0, 0, 0]),
      postMat: new THREE.MeshStandardMaterial({ color: '#2a2058', roughness: 0.8 }),
      bulbMat: hdrBasic('#ffffff', 2.6),
      capMat: new THREE.MeshStandardMaterial({ color: '#3b2c78', roughness: 0.7 }),
    }),
    [],
  );
  useEffect(() => () => { assets.post.dispose(); assets.bulb.dispose(); assets.cap.dispose(); assets.postMat.dispose(); assets.bulbMat.dispose(); assets.capMat.dispose(); }, [assets]);
  const data = useMemo(() => lamps.map((l) => ({ ...l, y: terrainHeight(l.x, l.z) })), [lamps]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const c = new THREE.Color();
    data.forEach((d, i) => {
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      post.current?.setMatrixAt(i, dummy.matrix);
      bulb.current?.setColorAt(i, c.set(d.color));
    });
    if (post.current) post.current.instanceMatrix.needsUpdate = true;
    if (bulb.current?.instanceColor) bulb.current.instanceColor.needsUpdate = true;
  }, [data, dummy]);

  useFrame(({ clock }) => {
    if (!bulb.current || !cap.current) return;
    const m = homeMotion();
    const t = clock.elapsedTime;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      const sway = Math.sin(t * 1.3 + d.phase) * 0.09 * m;
      const pulse = 1 + Math.sin(t * 2.4 + d.phase) * 0.14 * m;
      dummy.position.set(d.x + sway, d.y + 2.42, d.z + sway * 0.5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(pulse);
      dummy.updateMatrix();
      bulb.current.setMatrixAt(i, dummy.matrix);
      dummy.position.set(d.x + sway * 0.6, d.y + 2.7, d.z + sway * 0.3);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      cap.current.setMatrixAt(i, dummy.matrix);
    }
    bulb.current.instanceMatrix.needsUpdate = true;
    cap.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={post} args={[assets.post, assets.postMat, data.length]} frustumCulled={false} />
      <instancedMesh ref={bulb} args={[assets.bulb, assets.bulbMat, data.length]} frustumCulled={false} />
      <instancedMesh ref={cap} args={[assets.cap, assets.capMat, data.length]} frustumCulled={false} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Glowing candy-coloured trees (2 draw calls for the whole forest)     */
/* ------------------------------------------------------------------ */
export function InstancedTrees({ items }: { items: TreeSpec[] }) {
  const canopy = useRef<THREE.InstancedMesh>(null);
  const trunk = useRef<THREE.InstancedMesh>(null);
  const assets = useMemo(
    () => ({
      canopy: merge([
        xform(new THREE.SphereGeometry(0.7, 12, 9), [0, 1.45, 0]),
        xform(new THREE.SphereGeometry(0.45, 10, 8), [-0.45, 1.15, 0.1]),
        xform(new THREE.SphereGeometry(0.48, 10, 8), [0.45, 1.2, -0.1]),
        xform(new THREE.SphereGeometry(0.38, 10, 8), [0.05, 1.9, 0.1]),
      ]),
      trunk: xform(new THREE.CylinderGeometry(0.1, 0.17, 1.1, 8), [0, 0.55, 0]),
      canopyMat: glowStandard(0.34, 0.8),
      trunkMat: new THREE.MeshStandardMaterial({ color: '#4a2f55', roughness: 0.9 }),
    }),
    [],
  );
  useEffect(() => () => { assets.canopy.dispose(); assets.trunk.dispose(); assets.canopyMat.dispose(); assets.trunkMat.dispose(); }, [assets]);
  const data = useMemo(() => items.map((t) => ({ ...t, y: terrainHeight(t.x, t.z) })), [items]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const c = new THREE.Color();
    data.forEach((d, i) => canopy.current?.setColorAt(i, c.set(d.color)));
    if (canopy.current?.instanceColor) canopy.current.instanceColor.needsUpdate = true;
  }, [data]);

  useFrame(({ clock }) => {
    if (!canopy.current || !trunk.current) return;
    const m = homeMotion();
    const t = clock.elapsedTime;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, d.phase, Math.sin(t * 0.7 + d.phase) * 0.045 * m);
      dummy.scale.setScalar(d.s);
      dummy.updateMatrix();
      canopy.current.setMatrixAt(i, dummy.matrix);
      trunk.current.setMatrixAt(i, dummy.matrix);
    }
    canopy.current.instanceMatrix.needsUpdate = true;
    trunk.current.instanceMatrix.needsUpdate = true;
    setGlow(assets.canopyMat, 0.34 + Math.sin(t * 0.6) * 0.06 * m);
  });

  return (
    <>
      <instancedMesh ref={canopy} args={[assets.canopy, assets.canopyMat, data.length]} frustumCulled={false} />
      <instancedMesh ref={trunk} args={[assets.trunk, assets.trunkMat, data.length]} frustumCulled={false} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Sky lanterns that slowly rise across the whole village               */
/* ------------------------------------------------------------------ */
export function SkyLanterns({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const assets = useMemo(() => ({ geo: new THREE.CylinderGeometry(0.17, 0.24, 0.4, 10), mat: hdrBasic('#ffffff', 2.3) }), []);
  useEffect(() => () => { assets.geo.dispose(); assets.mat.dispose(); }, [assets]);
  const data = useMemo(() => {
    const r = seeded(77);
    const colors = ['#ffb86b', '#ffd99a', '#ff9bd0', '#ffc27a', '#b9a4ff'];
    return Array.from({ length: count }, (_, i) => ({ x: (r() - 0.5) * 50, z: 14 - r() * 46, y0: r() * 20, v: 0.35 + r() * 0.55, ph: r() * 6.3, c: colors[i % colors.length] }));
  }, [count]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    data.forEach((d, i) => ref.current?.setColorAt(i, c.set(d.c)));
    if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [data]);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const m = homeMotion();
    const t = clock.elapsedTime;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      const y = 1 + ((d.y0 + t * d.v * (0.4 + 0.6 * m)) % 20);
      const fade = smoothstep(1, 4, y) * (1 - smoothstep(14, 20, y));
      dummy.position.set(d.x + Math.sin(t * 0.4 + d.ph) * 1.4, y, d.z + Math.cos(t * 0.3 + d.ph) * 1.0);
      dummy.rotation.set(0, t * 0.3 + d.ph, Math.sin(t * 0.9 + d.ph) * 0.08);
      dummy.scale.setScalar(Math.max(0.001, fade) * 1.15);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[assets.geo, assets.mat, count]} frustumCulled={false} />;
}

/* ------------------------------------------------------------------ */
/* Fireflies drifting around the pathway                                */
/* ------------------------------------------------------------------ */
export function Fireflies({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const assets = useMemo(() => ({ geo: new THREE.SphereGeometry(0.08, 8, 6), mat: hdrBasic('#ffffff', 3) }), []);
  useEffect(() => () => { assets.geo.dispose(); assets.mat.dispose(); }, [assets]);
  const data = useMemo(() => {
    const r = seeded(31);
    const colors = ['#ffe58a', '#ffb3d1', '#8fe3c0', '#ffd24a', '#b9a4ff'];
    return Array.from({ length: count }, (_, i) => {
      const z = 16 - r() * 36;
      return { x: pathX(z) + (r() - 0.5) * 18, y: 0.5 + r() * 3.6, z, a: 0.5 + r() * 0.8, b: 0.4 + r() * 0.7, ph: r() * 6.3, s: 0.6 + r() * 0.9, c: colors[i % colors.length] };
    });
  }, [count]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    data.forEach((d, i) => ref.current?.setColorAt(i, c.set(d.c)));
    if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [data]);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const m = homeMotion();
    const t = clock.elapsedTime;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      dummy.position.set(d.x + Math.sin(t * d.a + d.ph) * 1.2 * m, d.y + Math.sin(t * d.b + d.ph * 2) * 0.6 * m, d.z + Math.cos(t * d.a * 0.8 + d.ph) * 1.2 * m);
      dummy.scale.setScalar(d.s * (0.55 + 0.45 * Math.sin(t * 1.6 + d.ph))); // slow twinkle (about 0.25 Hz)
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[assets.geo, assets.mat, count]} frustumCulled={false} />;
}
