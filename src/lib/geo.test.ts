import { describe, expect, it } from 'vitest';
import { distanceKm, isValidCoordinate, latLonToVector3, pointInPolygon, vector3ToLatLon } from './geo';
import { validateName, validateText, looksLikeContactInfo } from './validation';
import { translate, localize } from './i18n';
import { hashString, seeded, todayISO } from './id';

describe('geo', () => {
  it('maps the equator/prime meridian to +X (SphereGeometry convention)', () => {
    const v = latLonToVector3(0, 0, 1);
    expect(v.x).toBeCloseTo(1);
    expect(v.z).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(0);
  });
  it('maps the north pole to +Y and 90E to -Z', () => {
    expect(latLonToVector3(90, 0, 1).y).toBeCloseTo(1);
    expect(latLonToVector3(0, 90, 1).z).toBeCloseTo(-1);
  });
  it('round-trips lat/lon through a vector', () => {
    for (const [lat, lon] of [[51.5074, -0.1278], [35.6762, 139.6503], [-33.9, 151.2], [19.4326, -99.1332]]) {
      const back = vector3ToLatLon(latLonToVector3(lat, lon, 2));
      expect(back.lat).toBeCloseTo(lat, 5);
      expect(back.lon).toBeCloseTo(lon, 5);
    }
  });
  it('detects points inside polygons and respects holes', () => {
    const square = [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]];
    expect(pointInPolygon(5, 5, square)).toBe(true);
    expect(pointInPolygon(15, 5, square)).toBe(false);
    const withHole = [...square, [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]]];
    expect(pointInPolygon(5, 5, withHole)).toBe(false);
    expect(pointInPolygon(2, 2, withHole)).toBe(true);
  });
  it('computes London-Dublin distance within known range (~460 km)', () => {
    const d = distanceKm(51.5074, -0.1278, 53.3498, -6.2603);
    expect(d).toBeGreaterThan(440);
    expect(d).toBeLessThan(480);
  });
  it('validates coordinates', () => {
    expect(isValidCoordinate(91, 0)).toBe(false);
    expect(isValidCoordinate(0, 181)).toBe(false);
    expect(isValidCoordinate(35.68, 139.69)).toBe(true);
  });
});

describe('validation', () => {
  it('rejects empty, long and contact-like names', () => {
    expect(validateName('   ').ok).toBe(false);
    expect(validateName('x'.repeat(40)).ok).toBe(false);
    expect(validateName('call me 555 123 4567').ok).toBe(false);
    expect(validateName('mia@example.com').ok).toBe(false);
    expect(validateName('visit www.site.com').ok).toBe(false);
  });
  it('accepts friendly names and trims whitespace', () => {
    const r = validateName('  Sir   Glowbert ');
    expect(r.ok).toBe(true);
    expect(r.value).toBe('Sir Glowbert');
  });
  it('validates messages', () => {
    expect(validateText('', 'message').ok).toBe(false);
    expect(validateText('I carved a happy pumpkin!').ok).toBe(true);
    expect(looksLikeContactInfo('hello there')).toBe(false);
  });
});

describe('i18n and helpers', () => {
  it('falls back to English for untranslated Tamil keys', () => {
    expect(translate('mode.local', 'ta')).toBe('Local demo mode');
    expect(translate('nav.back', 'ta')).not.toBe('Back');
  });
  it('localizes text objects', () => {
    expect(localize({ en: 'Hi', ta: 'வணக்கம்' }, 'ta')).toBe('வணக்கம்');
    expect(localize({ en: 'Hi' }, 'ta')).toBe('Hi');
  });
  it('is deterministic', () => {
    expect(hashString('a')).toBe(hashString('a'));
    const r1 = seeded(5);
    const r2 = seeded(5);
    expect(r1()).toBe(r2());
    expect(todayISO(new Date(2026, 9, 31))).toBe('2026-10-31');
  });
});
