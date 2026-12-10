export interface SplitGapThemeTokens {
  sky: [string, string, string];
  field: string;
  ink: string;
}

export function computeSplitGapFontSizeExpr(
  left: string,
  right: string,
  aspectRatio = 0.634
): string {
  const charUnits = Math.max(1, (left.length + right.length) * 0.56).toFixed(2);
  const ar = Math.max(0.2, aspectRatio).toFixed(3);
  return `clamp(24px, min(6.2cqw, 11cqh, (86cqw - min(42cqh, 34cqw) * ${ar} - 2 * clamp(14px, 2.4cqw, 40px)) / ${charUnits}), 150px)`;
}

export function computeSplitGapPointerNorm(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number }
): { tx: number; ty: number } {
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  const rawX = ((clientX - rect.left) / w) * 2 - 1;
  const rawY = ((clientY - rect.top) / h) * 2 - 1;
  return {
    tx: Math.max(-1, Math.min(1, Number.isFinite(rawX) ? rawX : 0)),
    ty: Math.max(-1, Math.min(1, Number.isFinite(rawY) ? rawY : 0)),
  };
}

export function stepSplitGapTilt(
  currentX: number,
  currentY: number,
  targetX: number,
  targetY: number,
  damping = 0.07
): { x: number; y: number; settled: boolean } {
  const x = currentX + (targetX - currentX) * damping;
  const y = currentY + (targetY - currentY) * damping;
  const settled = Math.abs(targetX - x) <= 0.0005 && Math.abs(targetY - y) <= 0.0005;
  return { x, y, settled };
}

export function computeSplitGapThemeTokens(
  isDark: boolean,
  sky?: [string, string, string],
  field?: string,
  ink?: string
): SplitGapThemeTokens {
  return {
    sky:
      sky ??
      (isDark ? ['#09132B', '#142752', '#1C356E'] : ['#9CC2EB', '#C5DDF7', '#E6F0FC']),
    field: field ?? (isDark ? '#0D1119' : '#F1F5F9'),
    ink: ink ?? (isDark ? '#F8FAFC' : '#0F172A'),
  };
}
