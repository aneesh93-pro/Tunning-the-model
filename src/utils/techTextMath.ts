export type PerimeterEdgePoint = [x: number, y: number, nx: number, ny: number];

export const approach = (current: number, target: number, dt: number, seconds: number): number =>
  current + (target - current) * (1 - Math.exp(-dt / seconds));

export const clamp01 = (value: number): number => Math.min(1, Math.max(0, Number(value) || 0));

export const smoothstep = (edge0: number, edge1: number, value: number): number => {
  if (edge1 === edge0) return value >= edge1 ? 1 : 0;
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export const noise = (...values: number[]): number => {
  let h = 2166136261;
  for (const value of values) {
    h = Math.imul(h ^ (value | 0), 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967296;
};

export const signed = (value: number): string =>
  value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0';

export const perimeterPoint = (
  distance: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): PerimeterEdgePoint => {
  const w = Math.max(0, x2 - x1);
  const h = Math.max(0, y2 - y1);
  const perimeter = 2 * (w + h);
  if (perimeter <= 0) return [x1, y1, 0, -1];
  let d = ((distance % perimeter) + perimeter) % perimeter;
  if (d < w) return [x1 + d, y1, 0, -1];
  d -= w;
  if (d < h) return [x2, y1 + d, 1, 0];
  d -= h;
  if (d < w) return [x2 - d, y2, 0, 1];
  d -= w;
  return [x1, y2 - d, -1, 0];
};

export const resolveGradientStops = (colors?: string[]): string[] =>
  Array.isArray(colors)
    ? colors.map((c) => c.trim()).filter(Boolean)
    : [];

