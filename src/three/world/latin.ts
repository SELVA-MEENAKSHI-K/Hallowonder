/**
 * Fredoka Bold for 3D signs, served from /public/fonts (SIL Open Font License). Never a CDN.
 * The 3D text library reads WOFF or TTF, not WOFF2, which is why the WOFF file ships next to the WOFF2 ones.
 */
export const SIGN_FONT = '/fonts/fredoka-latin-700-normal.woff';

/**
 * The 3D text library asks a CDN for a fallback font whenever a glyph is missing from the font it was given.
 * Fredoka's Latin file covers Basic Latin and Latin-1, so keeping text inside that range (plus line breaks) guarantees
 * the library never makes a network request, and the app keeps working offline. Emoji and other scripts are dropped.
 */
export const latinOnly = (s: string): string => s.replace(/[^\n\u0020-\u007E\u00A0-\u00FF]/g, '');
