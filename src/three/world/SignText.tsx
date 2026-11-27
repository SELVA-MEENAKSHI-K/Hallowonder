import type { ComponentProps } from 'react';
import { Text } from '@react-three/drei';

/** Fredoka Bold, served from /public/fonts (SIL Open Font License). Never a CDN. */
export const SIGN_FONT = '/fonts/fredoka-latin-700-normal.woff';

/**
 * The 3D text library asks a CDN for fallback fonts when a glyph is missing from the given font.
 * Keeping the text inside Basic Latin + Latin-1 guarantees that never happens (and keeps the app offline-friendly).
 */
export const latinOnly = (s: string) => s.replace(/[^\u0020-\u00FF]/g, '');

type TextProps = Omit<ComponentProps<typeof Text>, 'children' | 'font'>;

export function SignText({ children, fontSize = 0.3, color = '#ffffff', outlineColor = '#2a1b5e', outlineWidth = 0.035, anchorX = 'center', anchorY = 'middle', ...rest }: TextProps & { children: string }) {
  return (
    <Text font={SIGN_FONT} fontSize={fontSize} color={color} outlineColor={outlineColor} outlineWidth={outlineWidth} anchorX={anchorX} anchorY={anchorY} {...rest}>
      {latinOnly(children)}
    </Text>
  );
}
