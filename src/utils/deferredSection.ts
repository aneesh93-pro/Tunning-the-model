export function shouldActivateOnMount(
  hasIntersectionObserver: boolean,
  eager = false
): boolean {
  if (eager) return true;
  return !hasIntersectionObserver;
}

export function isWithinViewportMargin(
  rectTop: number,
  rectBottom: number,
  viewportHeight: number,
  marginPx = 350
): boolean {
  if (!Number.isFinite(rectTop) || !Number.isFinite(rectBottom) || !Number.isFinite(viewportHeight)) {
    return false;
  }
  const safeMargin = Math.max(0, marginPx);
  return rectTop <= viewportHeight + safeMargin && rectBottom >= -safeMargin;
}

export function shouldPauseAmbientRender(
  documentHidden: boolean,
  inViewport: boolean,
  occludedByOverlay = false
): boolean {
  return documentHidden || !inViewport || occludedByOverlay;
}

export function computeMinFrameIntervalMs(maxFps?: number): number {
  if (!maxFps || !Number.isFinite(maxFps) || maxFps <= 0 || maxFps >= 60) {
    return 0;
  }
  return 1000 / maxFps;
}
