import { useMemo } from 'react';
import * as THREE from 'three';

/** Gradient sky dome. Midnight blue lives only here, as a beautiful sky. */
export function SkyDome({ top = '#1c1450', mid = '#5b3bbd', bottom = '#ffb3d1', radius = 90 }: { top?: string; mid?: string; bottom?: string; radius?: number }) {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(radius, 24, 16);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cTop = new THREE.Color(top);
    const cMid = new THREE.Color(mid);
    const cBot = new THREE.Color(bottom);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / radius; // -1..1
      if (y > 0.25) c.copy(cMid).lerp(cTop, Math.min(1, (y - 0.25) / 0.6));
      else c.copy(cBot).lerp(cMid, Math.max(0, Math.min(1, (y + 0.15) / 0.4)));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }, [top, mid, bottom, radius]);
  return (
    <mesh geometry={geo} renderOrder={-10}>
      <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} />
    </mesh>
  );
}
