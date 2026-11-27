import { useEffect } from 'react';
import { ambient } from '@/services/audio';
import { useSettings } from '@/store/useSettings';

/** Plays a procedural ambient preset while mounted, only if the explorer turned sound on. */
export function useAmbient(preset: string) {
  const sound = useSettings((s) => s.sound);
  useEffect(() => {
    if (sound) ambient.play(preset);
    else ambient.stop();
    return () => ambient.stop();
  }, [sound, preset]);
}
