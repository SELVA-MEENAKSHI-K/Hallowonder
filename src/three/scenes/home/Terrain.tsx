import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { pathX, smoothstep, terrainHeight } from '@/lib/terrain';

const W = 150;
const D = 118;
const CZ = -28;

/** Rolling fantasy hills: real displaced geometry with night-time vertex colours. */
function buildTerrain(segX: number, segZ: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(W, D, segX, segZ);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, CZ);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const valley = new THREE.Color('#2a2f78');
  const crest = new THREE.Color('#5d68cf');
  const warm = new THREE.Color('#74428f');
  const far = new THREE.Color('#2f2582');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);
    const d = Math.abs(x - pathX(z));
    c.copy(valley).lerp(crest, smoothstep(-0.8, 5.5, h));
    c.lerp(warm, (1 - smoothstep(1.5, 7, d)) * 0.55);
    c.lerp(far, smoothstep(-20, -62, z) * 0.6);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export function Terrain({ detail }: { detail: 'high' | 'medium' | 'low' }) {
  const geo = useMemo(() => (detail === 'high' ? buildTerrain(150, 118) : detail === 'medium' ? buildTerrain(100, 80) : buildTerrain(64, 52)), [detail]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} emissive="#1c1560" emissiveIntensity={0.4} />
    </mesh>
  );
}

interface RibbonOptions {
  offset: number; // distance from the path centre line
  halfWidth: number;
  lift: number;
  z0?: number;
  z1?: number;
  step?: number;
  colorAt: (i: number, side: 0 | 1 | 2, out: THREE.Color) => void; // side: 0 left edge, 1 centre, 2 right edge
}

function buildRibbon({ offset, halfWidth, lift, z0 = 18, z1 = -21, step = 0.45, colorAt }: RibbonOptions): THREE.BufferGeometry {
  const n = Math.ceil((z0 - z1) / step) + 1;
  const positions = new Float32Array(n * 3 * 3);
  const colors = new Float32Array(n * 3 * 3);
  const indices: number[] = [];
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const z = z0 - i * step;
    const cx = pathX(z);
    const dx = pathX(z - 0.05) - pathX(z + 0.05);
    const len = Math.hypot(dx, -0.1) || 1;
    const px = (0.1 / len); // perpendicular (x component) of the tangent (dx, -0.1)
    const pz = (dx / len);
    for (let s = 0; s < 3; s++) {
      const along = offset + (s - 1) * halfWidth;
      const x = cx + px * along;
      const zz = z + pz * along;
      const k = (i * 3 + s) * 3;
      positions.set([x, terrainHeight(x, zz) + lift, zz], k);
      colorAt(i, s as 0 | 1 | 2, col);
      colors.set([col.r, col.g, col.b], k);
    }
    if (i < n - 1) {
      const a = i * 3;
      const b = (i + 1) * 3;
      for (let s = 0; s < 2; s++) indices.push(a + s, b + s, a + s + 1, a + s + 1, b + s, b + s + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** Warm, lantern-lit cobbled pathway that leads straight to the portal, trimmed with glowing gold lines. */
export function Pathway() {
  const assets = useMemo(() => {
    const stone = new THREE.Color('#d8b58f');
    const lit = new THREE.Color('#ffd9a6');
    const path = buildRibbon({
      offset: 0, halfWidth: 1.45, lift: 0.07,
      colorAt: (i, side, out) => {
        out.copy(side === 1 ? lit : stone).multiplyScalar(i % 4 < 2 ? 1 : 0.88); // alternating cobble bands
      },
    });
    const trimColor = (_i: number, _s: number, out: THREE.Color) => out.set('#ffffff');
    const trimL = buildRibbon({ offset: -1.6, halfWidth: 0.12, lift: 0.1, colorAt: trimColor });
    const trimR = buildRibbon({ offset: 1.6, halfWidth: 0.12, lift: 0.1, colorAt: trimColor });
    const trimMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: '#ffc872', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    trimMat.color.multiplyScalar(2.6);
    return { path, trimL, trimR, trimMat };
  }, []);
  useEffect(() => () => { assets.path.dispose(); assets.trimL.dispose(); assets.trimR.dispose(); assets.trimMat.dispose(); }, [assets]);
  return (
    <group>
      <mesh geometry={assets.path} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} emissive="#ffa860" emissiveIntensity={0.5} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <mesh geometry={assets.trimL} material={assets.trimMat} />
      <mesh geometry={assets.trimR} material={assets.trimMat} />
    </group>
  );
}
