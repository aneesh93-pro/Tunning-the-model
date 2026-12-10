export type RunwayPhase = 'taxiing' | 'takeoff' | 'resetting';

export const RUNWAY_WALL_PCT = 91;

export function computeRunwayEaseProgress(elapsedMs: number, durationMs = 5500): number {
  const safeDuration = Math.max(1, durationMs);
  const t = Math.max(0, Math.min(elapsedMs / safeDuration, 1));
  const eased =
    t <= 0.75
      ? (t / 0.75) * 82
      : 82 + (1 - Math.pow(1 - (t - 0.75) / 0.25, 2)) * 18;
  return Math.max(0, Math.min(eased, 100));
}

export function computeRunwayPlanePct(
  progress: number,
  wallPct = RUNWAY_WALL_PCT
): number {
  const clamped = Number.isFinite(progress) ? Math.max(0, Math.min(progress, 100)) : 0;
  return Math.min(clamped, wallPct);
}

export function computeExhaustWidth(progress: number, phase: RunwayPhase): number {
  if (phase !== 'taxiing' || !Number.isFinite(progress) || progress <= 30) {
    return 0;
  }
  return Math.min(((progress - 30) / 70) * 56, 56);
}

export function resolveRunwayPhase(
  progress: number,
  currentPhase: RunwayPhase,
  wallPct = RUNWAY_WALL_PCT
): RunwayPhase {
  if (currentPhase === 'resetting') return 'resetting';
  if (progress >= wallPct) return 'takeoff';
  return 'taxiing';
}

export function resolveRunwayStatusLabel(
  phase: RunwayPhase,
  statusText = 'Preparing for takeoff',
  takeoffText = 'Taking off!'
): string {
  if (phase === 'takeoff') return takeoffText;
  if (phase === 'resetting') return '...';
  return statusText;
}
