const DAY_MS = 86_400_000;

export type SkylinePalette = [string, string, string, string, string];

export const MINIMIND_SKYLINE_PALETTE_LIGHT: SkylinePalette = [
  '#E2E8F0',
  '#BFDBFE',
  '#60A5FA',
  '#2563EB',
  '#1E3A8A',
];

export const MINIMIND_SKYLINE_PALETTE_DARK: SkylinePalette = [
  '#1E293B',
  '#1E3A8A',
  '#1D4ED8',
  '#3B82F6',
  '#38BDF8',
];

export function getMiniMindSkylinePalette(isDark: boolean): SkylinePalette {
  return isDark ? MINIMIND_SKYLINE_PALETTE_DARK : MINIMIND_SKYLINE_PALETTE_LIGHT;
}

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Aggregates ISO timestamp strings into an ordered array of daily counts,
 * oldest day first and `endDate` (today) as the final element.
 */
export function buildDailyActivitySeries(
  timestamps: ReadonlyArray<string>,
  endDate: Date = new Date(),
  totalDays = 380
): number[] {
  const safeDays = Math.max(1, Math.floor(totalDays));
  const endDay = new Date(
    endDate.getFullYear(),
    endDate.getMonth(),
    endDate.getDate()
  );
  const startMs = endDay.getTime() - (safeDays - 1) * DAY_MS;

  const dayToIndex = new Map<string, number>();
  for (let i = 0; i < safeDays; i++) {
    const d = new Date(startMs + i * DAY_MS);
    dayToIndex.set(toLocalDayKey(d), i);
  }

  const counts = new Array<number>(safeDays).fill(0);
  for (const raw of timestamps) {
    if (!raw) continue;
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) continue;
    const idx = dayToIndex.get(toLocalDayKey(parsed));
    if (idx !== undefined) {
      counts[idx] += 1;
    }
  }
  return counts;
}

export interface StreakSpan {
  from: number;
  to: number;
}

export interface SkylineStreakMetrics {
  total: number;
  longest: StreakSpan;
  current: StreakSpan;
  bestIndex: number;
  max: number;
}

export function computeStreakMetrics(values: ReadonlyArray<number>): SkylineStreakMetrics {
  if (values.length === 0) {
    return {
      total: 0,
      longest: { from: 0, to: -1 },
      current: { from: 0, to: -1 },
      bestIndex: 0,
      max: 1,
    };
  }

  let bestSpan: StreakSpan = { from: 0, to: -1 };
  let run = 0;
  let total = 0;
  let bestIndex = 0;
  let maxVal = 0;

  for (let i = 0; i < values.length; i++) {
    const v = Math.max(0, values[i] ?? 0);
    total += v;
    if (v > maxVal) {
      maxVal = v;
      bestIndex = i;
    }
    run = v > 0 ? run + 1 : 0;
    if (run > bestSpan.to - bestSpan.from + 1) {
      bestSpan = { from: i - run + 1, to: i };
    }
  }

  let cur = 0;
  for (let i = values.length - 1; i >= 0 && (values[i] ?? 0) > 0; i--) {
    cur += 1;
  }

  return {
    total,
    longest: bestSpan,
    current:
      cur > 0
        ? { from: values.length - cur, to: values.length - 1 }
        : { from: values.length, to: values.length - 1 },
    bestIndex,
    max: Math.max(1, maxVal),
  };
}
