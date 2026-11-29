import type { ComponentProps } from 'react';
import { Text } from '@react-three/drei';
import { SIGN_FONT, latinOnly } from './latin';

type TextProps = Omit<ComponentProps<typeof Text>, 'children' | 'font'>;

/** Text in the 3D scene, in the local Fredoka font, always outlined so it stays readable on any sky. Basic Latin and Latin-1 only. */
export function SignText({ children, fontSize = 0.3, color = '#ffffff', outlineColor = '#2a1b5e', outlineWidth = 0.035, anchorX = 'center', anchorY = 'middle', ...rest }: TextProps & { children: string }) {
  return (
    <Text font={SIGN_FONT} fontSize={fontSize} color={color} outlineColor={outlineColor} outlineWidth={outlineWidth} anchorX={anchorX} anchorY={anchorY} {...rest}>
      {latinOnly(children)}
    </Text>
  );
}
