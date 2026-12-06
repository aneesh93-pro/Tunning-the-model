export type DepotPhase = 'idle' | 'running' | 'done';

export type EaseFn = (t: number) => number;

/* CSS cubic-bezier(), solved for x then sampled for y. */
export function bezier(x1: number, y1: number, x2: number, y2: number): EaseFn {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sx(t) - x;
      if (Math.abs(err) < 1e-5) return sy(t);
      const deriv = dx(t);
      if (Math.abs(deriv) < 1e-6) break;
      t -= err / deriv;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 24; i++) {
      const val = sx(t);
      if (Math.abs(val - x) < 1e-5) break;
      if (val < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

export const DEPOT_CONSTANTS = {
  OFF_LEFT: -130,
  PARKED: 50,
  OFF_RIGHT: 350,
  BAY_X: 96,
  ROAD_X: 89,
  ROAD_Y: 36.5,
  FLOOR_Y: 24.5,
  PARCEL_START_Y: -12,
  WHEEL_DEG: 7.639,
  PITCH_OX: 77.5,
  PITCH_OY: 34.5,
  SHUTTER_TOP: 8,
  BAY_H: 24,
} as const;

export const DEPOT_EASES = {
  LINEAR: ((t: number) => t) as EaseFn,
  EASE_OUT: bezier(0, 0, 0.58, 1),
  BRAKE: bezier(0.24, 0.62, 0.3, 1),
  LAUNCH: bezier(0.5, 0, 0.74, 0.52),
  SETTLE: bezier(0.22, 1, 0.36, 1),
  DROP: bezier(0.42, 0, 0.72, 1),
  SHUTTER_UP: bezier(0.3, 0.85, 0.35, 1),
  SHUTTER_DOWN: bezier(0.45, 0, 0.4, 1),
  HOP_RISE: bezier(0.2, 0.72, 0.4, 1),
  HOP_FALL: bezier(0.5, 0, 0.85, 0.6),
};

export class Channel {
  v: number;
  a: number;
  b: number;
  t = 1;
  d = 0;
  e: EaseFn = DEPOT_EASES.LINEAR;

  constructor(initial: number) {
    this.v = this.a = this.b = initial;
  }

  to(target: number, durationMs: number, ease: EaseFn) {
    this.a = this.v;
    this.b = target;
    this.d = durationMs;
    this.e = ease;
    this.t = durationMs > 0 ? 0 : 1;
    if (this.t === 1) {
      this.v = target;
    }
  }

  set(value: number) {
    this.v = this.a = this.b = value;
    this.t = 1;
  }

  tick(dtMs: number): boolean {
    if (this.t >= 1) return false;
    this.t = Math.min(1, this.t + dtMs / this.d);
    this.v = this.a + (this.b - this.a) * this.e(this.t);
    return true;
  }
}

export function computeShutterCutY(shutterProgress: number, aboard: boolean): number {
  const hidden = aboard ? Math.max(0, shutterProgress * DEPOT_CONSTANTS.BAY_H - 9) : -40;
  return -7.5 + hidden;
}

export function getDepotButtonAriaLabel(
  phase: DepotPhase,
  runningLabel: string,
  doneLabel: string
): string | undefined {
  if (phase === 'running') return runningLabel;
  if (phase === 'done') return `${doneLabel} — click to reset`;
  return undefined;
}
