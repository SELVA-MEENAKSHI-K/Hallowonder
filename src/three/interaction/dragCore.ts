/**
 * The rules of a drag, with no React and no three.js. A press that stays inside the dead zone and lets go is a click.
 * Once it leaves the dead zone it is a drag, and every move reports how far it travelled since the last move.
 */
export interface DragState {
  phase: 'idle' | 'down' | 'dragging';
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  /** Total distance from where the press began. */
  dx: number;
  dy: number;
  /** Distance since the previous move (zero until the drag really starts). */
  ddx: number;
  ddy: number;
}

export const idleDrag: DragState = { phase: 'idle', startX: 0, startY: 0, lastX: 0, lastY: 0, dx: 0, dy: 0, ddx: 0, ddy: 0 };

const num = (v: number) => (Number.isFinite(v) ? v : 0);

export function dragDown(x: number, y: number): DragState {
  const px = num(x);
  const py = num(y);
  return { phase: 'down', startX: px, startY: py, lastX: px, lastY: py, dx: 0, dy: 0, ddx: 0, ddy: 0 };
}

export function dragMove(s: DragState, x: number, y: number, deadzone = 6): DragState {
  if (s.phase === 'idle') return s;
  const px = num(x);
  const py = num(y);
  const dx = px - s.startX;
  const dy = py - s.startY;
  if (s.phase === 'down' && Math.hypot(dx, dy) < deadzone) return { ...s, dx, dy, ddx: 0, ddy: 0 };
  // the first move after leaving the dead zone carries the whole distance, so nothing is lost to the dead zone
  return { ...s, phase: 'dragging', lastX: px, lastY: py, dx, dy, ddx: px - s.lastX, ddy: py - s.lastY };
}

export function dragUp(s: DragState): { state: DragState; wasClick: boolean; wasDrag: boolean } {
  return { state: idleDrag, wasClick: s.phase === 'down', wasDrag: s.phase === 'dragging' };
}
