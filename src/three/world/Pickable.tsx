import { useEffect, useRef, type ReactNode } from 'react';
import type { ThreeEvent } from '@react-three/fiber';

type V3 = [number, number, number];

/** Ids of every Pickable currently mounted. Tests compare this with the Action Dock, which must offer the same actions. */
const registry = new Map<string, number>();
export const pickableIds = (): string[] => [...registry.keys()];

interface Props {
  id: string;
  /** Called on click or tap. */
  onPick: (id: string) => void;
  /** Called with the id when the pointer enters, and with null when it leaves. Use it to highlight. */
  onHover?: (id: string | null) => void;
  position?: V3;
  disabled?: boolean;
  children: ReactNode;
}

/**
 * Makes a 3D object touchable: pointer cursor on hover, a click action, and a hover callback.
 * Every Pickable must also appear in the Action Dock, so the same thing can be done by keyboard.
 */
export function Pickable({ id, onPick, onHover, position, disabled, children }: Props) {
  const hovered = useRef(false);

  useEffect(() => {
    registry.set(id, (registry.get(id) ?? 0) + 1);
    return () => {
      const n = (registry.get(id) ?? 1) - 1;
      if (n <= 0) registry.delete(id);
      else registry.set(id, n);
      if (hovered.current) {
        document.body.style.cursor = '';
        hovered.current = false;
      }
    };
  }, [id]);

  return (
    <group
      position={position}
      onClick={
        disabled
          ? undefined
          : (e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              onPick(id);
            }
      }
      onPointerOver={
        disabled
          ? undefined
          : (e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              hovered.current = true;
              document.body.style.cursor = 'pointer';
              onHover?.(id);
            }
      }
      onPointerOut={() => {
        if (!hovered.current) return;
        hovered.current = false;
        document.body.style.cursor = '';
        onHover?.(null);
      }}
    >
      {children}
    </group>
  );
}
