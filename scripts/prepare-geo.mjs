// Reduces the Natural Earth 110m countries file (public domain) to the properties HALLOWONDER needs.
// Source: https://www.naturalearthdata.com/ (public domain)
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';

const src = 'public/data/ne_110m_admin_0_countries.raw.geojson';
const out = 'public/data/countries.geojson';
const raw = JSON.parse(readFileSync(src, 'utf8'));
const round = (c) => (typeof c[0] === 'number' ? [Math.round(c[0] * 100) / 100, Math.round(c[1] * 100) / 100] : c.map(round));

const features = raw.features
  .filter((f) => f.geometry)
  .map((f) => ({
    type: 'Feature',
    properties: { name: f.properties.NAME, iso: f.properties.ISO_A2_EH ?? f.properties.ISO_A2 },
    geometry: { type: f.geometry.type, coordinates: round(f.geometry.coordinates) },
  }));

writeFileSync(out, JSON.stringify({ type: 'FeatureCollection', features }));
unlinkSync(src);
console.log(`countries.geojson: ${features.length} features`);
