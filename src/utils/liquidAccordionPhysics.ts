export interface PoolBody {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  vw: number;
  vh: number;
}

export interface PoolShape {
  w: number;
  h: number;
  r: number;
}

export function createPoolBody(): PoolBody {
  return { x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, vw: 0, vh: 0 };
}

export function computeGapThinFactor(
  head: Pick<PoolBody, 'y' | 'h'>,
  tail: Pick<PoolBody, 'y' | 'h'>
): number {
  const gap = Math.abs(head.y - tail.y) - (head.h + tail.h);
  return Math.max(0, Math.min(1, (gap + 80) / 70));
}

export function computePoolShape(
  body: Pick<PoolBody, 'w' | 'h'>,
  thin: number,
  pinchScale: number,
  cornerRadius = 20
): PoolShape {
  const w = Math.max(0, body.w * (1 - pinchScale * thin));
  const h = Math.max(0, body.h);
  const r = Math.max(
    0,
    Math.min(cornerRadius + (Math.min(w, h) - cornerRadius) * thin, w, h)
  );
  return { w, h, r };
}

export function computeCanvasSteppedHeight(
  rootHeight: number,
  pad = 14,
  step = 96
): number {
  const safeHeight = Math.max(0, rootHeight);
  return Math.max(step, Math.ceil((safeHeight + pad * 2) / step) * step);
}

export function resolveAccordionToggle(
  current: number | null,
  clickedIndex: number,
  collapsible: boolean
): number | null {
  if (clickedIndex < 0) return current;
  if (current === clickedIndex) {
    return collapsible ? null : current;
  }
  return clickedIndex;
}

export function resolveAccordionKeyNav(
  key: string,
  index: number,
  itemCount: number
): number | null {
  if (itemCount <= 0) return null;
  if (key === 'ArrowDown') return (index + 1) % itemCount;
  if (key === 'ArrowUp') return (index - 1 + itemCount) % itemCount;
  if (key === 'Home') return 0;
  if (key === 'End') return itemCount - 1;
  return null;
}

export function isSoftwareWebGLRenderer(renderer: string | null | undefined): boolean {
  if (!renderer) return false;
  return /swiftshader|llvmpipe|softpipe|software/i.test(renderer);
}

export function computePhysicsSubSteps(
  elapsedSec: number,
  maxStepSec = 1 / 60,
  maxElapsedSec = 0.12
): { steps: number; dt: number } {
  const clamped = Math.max(0, Math.min(Number.isFinite(elapsedSec) ? elapsedSec : 0, maxElapsedSec));
  if (clamped === 0) return { steps: 1, dt: 0 };
  const steps = Math.max(1, Math.ceil(clamped / maxStepSec));
  return { steps, dt: clamped / steps };
}

