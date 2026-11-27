import * as THREE from 'three';

/**
 * Converts geographic coordinates to a point on a sphere, matching THREE.SphereGeometry UVs
 * for an equirectangular texture: longitude 0 faces +X, longitude 90°E faces -Z.
 */
export function latLonToVector3(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(lat);
  const lambda = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(
    radius * Math.cos(phi) * Math.cos(lambda),
    radius * Math.sin(phi),
    -radius * Math.cos(phi) * Math.sin(lambda),
  );
}

/** Inverse of latLonToVector3 (for picking points on the globe). */
export function vector3ToLatLon(v: THREE.Vector3): { lat: number; lon: number } {
  const n = v.clone().normalize();
  return { lat: THREE.MathUtils.radToDeg(Math.asin(n.y)), lon: THREE.MathUtils.radToDeg(Math.atan2(-n.z, n.x)) };
}

/** Ray-casting point-in-polygon test on a GeoJSON ring set ([outer, ...holes]). */
export function pointInPolygon(lon: number, lat: number, rings: number[][][]): boolean {
  let inside = false;
  rings.forEach((ring, idx) => {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
    }
    if (idx === 0) inside = hit;
    else if (hit) inside = false;
  });
  return inside;
}

export function isValidCoordinate(lat: number, lon: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

/** Great-circle distance in km (haversine). */
export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371;
  const dLat = THREE.MathUtils.degToRad(bLat - aLat);
  const dLon = THREE.MathUtils.degToRad(bLon - aLon);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(THREE.MathUtils.degToRad(aLat)) * Math.cos(THREE.MathUtils.degToRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Equirectangular pixel for texture painting. */
export function lonLatToPixel(lon: number, lat: number, w: number, h: number): [number, number] {
  return [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];
}
