import { useEffect, useState } from 'react';

/** A deep-violet fade that closes over the screen while stepping through a door. One gradual change, never a flash. */
export function EnterFade({ ms, flight }: { ms: number; flight: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div
      aria-hidden="true"
      data-testid="enter-fade"
      className="pointer-events-none fixed inset-0 z-[70]"
      style={{ background: '#1c1450', opacity: on ? 1 : 0, transition: `opacity ${ms}ms ${flight ? 'cubic-bezier(0.75, 0, 1, 1)' : 'ease-out'}` }}
    />
  );
}
