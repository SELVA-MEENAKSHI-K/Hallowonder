import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Writes a per-vertex colour from a callback. Colours are linear working-space values, like everything else in three. */
export function paint(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number, c: THREE.Color) => void): THREE.BufferGeometry {
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.setRGB(1, 1, 1);
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), c);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Paints one flat colour. */
export const flat = (g: THREE.BufferGeometry, hex: string) => paint(g, (_x, _y, _z, c) => c.set(hex));

/** Merges many parts into one geometry (one draw call). Every part must already have a colour attribute. Parts are disposed. */
export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepared = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p.clone();
    g.deleteAttribute('uv');
    return g;
  });
  const out = mergeGeometries(prepared, false);
  parts.forEach((p) => p.dispose());
  prepared.forEach((p) => p.dispose());
  if (!out) throw new Error('Could not merge geometry');
  return out;
}

/** In-place translate / scale / rotate (Euler XYZ), returning the same geometry. */
export function xf(g: THREE.BufferGeometry, p: [number, number, number] = [0, 0, 0], s: [number, number, number] | number = 1, r: [number, number, number] = [0, 0, 0]): THREE.BufferGeometry {
  const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), sc));
  return g;
}

/** A leaf or petal: a bent, tapered strip. Base at the origin, tip along +y, cups towards -z by `curl`. */
export function bladeGeometry(len: number, width: number, curl: number, base: string, tip: string, seg = 5, pointy = 0.62): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(width, len, 2, seg);
  g.translate(0, len / 2, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const v = pos.getY(i) / len;
    const taper = v < 0.12 ? 0.35 + (v / 0.12) * 0.65 : 1 - pointy * Math.pow((v - 0.12) / 0.88, 2.2);
    const e = (x * 2) / width;
    pos.setX(i, x * taper);
    pos.setZ(i, -curl * v * v - 0.45 * curl * e * e * v);
  }
  g.computeVertexNormals();
  const cb = new THREE.Color(base);
  const ct = new THREE.Color(tip);
  paint(g, (_x, y, _z, c) => c.copy(cb).lerp(ct, Math.min(1, (y / len) * 1.15)));
  return g;
}
