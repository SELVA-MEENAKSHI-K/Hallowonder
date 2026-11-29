import { describe, expect, it } from 'vitest';
import { SIGN_FONT, latinOnly } from './latin';

describe('latinOnly (3D sign text filter)', () => {
  it('keeps ordinary text, digits, punctuation and accented Latin-1 letters', () => {
    expect(latinOnly('HappyHaunts 02: Café & Crème!')).toBe('HappyHaunts 02: Café & Crème!');
  });

  it('keeps line breaks, so multi-line signs work', () => {
    expect(latinOnly('Line one\nLine two')).toBe('Line one\nLine two');
  });

  it('drops emoji and characters outside Latin-1 (they would make the text library fetch a font from a CDN)', () => {
    expect(latinOnly('Pumpkin 🎃 Town')).toBe('Pumpkin  Town');
    expect(latinOnly('தமிழ் Tamil')).toBe(' Tamil');
    expect(latinOnly('日本 Tokyo')).toBe(' Tokyo');
    expect(latinOnly('🎃👻')).toBe('');
  });

  it('drops control characters other than the line break', () => {
    expect(latinOnly('a\tb\u0000c\u001fd')).toBe('abcd');
  });

  it('points at the local WOFF file, never a URL', () => {
    expect(SIGN_FONT.startsWith('/fonts/')).toBe(true);
    expect(SIGN_FONT).not.toMatch(/^https?:/);
    expect(SIGN_FONT.endsWith('.woff')).toBe(true);
  });
});
