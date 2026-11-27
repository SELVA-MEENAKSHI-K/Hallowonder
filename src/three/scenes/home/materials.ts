import * as THREE from 'three';

/**
 * Standard (lit, shadow-receiving) material whose emissive glow follows each instance's own colour,
 * so one InstancedMesh can hold pumpkins/trees of many colours that all glow in their own hue.
 */
export function glowStandard(glow: number, roughness = 0.7): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness });
  const uniform = { value: glow };
  material.userData.glow = uniform;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = uniform;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance = diffuseColor.rgb * uGlow;');
  };
  material.customProgramCacheKey = () => 'hw-glow-standard';
  return material;
}

export function setGlow(material: THREE.MeshStandardMaterial, value: number) {
  (material.userData.glow as { value: number }).value = value;
}

/** Unlit material pushed above 1.0 so the Bloom pass makes it glow (not tone-mapped on its own). */
export function hdrBasic(color: string, boost: number): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  m.color.multiplyScalar(boost);
  return m;
}

export function xform(g: THREE.BufferGeometry, p: [number, number, number], s: [number, number, number] = [1, 1, 1], r: [number, number, number] = [0, 0, 0]): THREE.BufferGeometry {
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
  return g;
}
