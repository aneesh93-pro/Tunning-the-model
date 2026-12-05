export interface HorizontalTabLayout {
  lensX: number;
  x: number[];
}

/**
 * Damped under-damped spring matching LiquidGlassTabBar physics:
 * ~14% overshoot peaking around t = 0.33s, settling by t = 1.2s.
 */
export function dampedSpringProgress(t: number): number {
  if (!Number.isFinite(t) || t <= 0) return 0;
  if (t > 1.2) return 1;
  const z = 0.53;
  const wn = 11.1;
  const wd = wn * Math.sqrt(1 - z * z);
  const k = z / Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * wn * t) * (Math.cos(wd * t) + k * Math.sin(wd * t));
}

/**
 * Computes horizontal center positions (px) for N tabs and the sliding
 * Liquid Glass lens inside a rounded pill track of width `trackWidth`.
 */
export function computeHorizontalTabLayout(
  count: number,
  activeIndex: number,
  trackWidth: number,
  lensWidth: number,
): HorizontalTabLayout {
  const n = Math.max(0, Math.floor(count));
  if (n === 0 || trackWidth <= 0) {
    return { lensX: 0, x: [] };
  }
  const active = Math.max(0, Math.min(n - 1, Math.floor(activeIndex)));
  const edgePad = Math.max(16, Math.min(32, trackWidth * 0.025));
  const usable = Math.max(1, trackWidth - edgePad * 2);
  const slot = usable / n;

  // Base centers
  const base = Array.from({ length: n }, (_, j) => edgePad + (j + 0.5) * slot);

  // Subtle outward nudge for immediate neighbors when lens is wider than slot
  const nudge = Math.max(0, (lensWidth - slot) * 0.24);
  const x = base.map((bx, j) => {
    const dist = j - active;
    if (dist === 0 || nudge <= 0) return Math.round(bx * 100) / 100;
    const sign = dist > 0 ? 1 : -1;
    const decay = Math.exp(-Math.abs(dist) * 0.85);
    const shifted = bx + sign * nudge * decay;
    const minX = edgePad + 24;
    const maxX = Math.max(minX, trackWidth - edgePad - 24);
    return Math.round(Math.min(maxX, Math.max(minX, shifted)) * 100) / 100;
  });

  // Guarantee strict left-to-right ordering with minimum spacing
  for (let j = 1; j < n; j++) {
    if (x[j] < x[j - 1] + 24) {
      x[j] = Math.round((x[j - 1] + 24) * 100) / 100;
    }
  }

  return {
    lensX: x[active],
    x,
  };
}

/**
 * Computes scrollLeft for an overflowing horizontal nav viewport so the active
 * tab lens stays comfortably centered without jumping past edges.
 */
export function computeActiveScrollLeft(
  lensX: number,
  viewportWidth: number,
  trackWidth: number,
): number {
  if (trackWidth <= viewportWidth || viewportWidth <= 0) return 0;
  const maxScroll = trackWidth - viewportWidth;
  return Math.round(Math.min(maxScroll, Math.max(0, lensX - viewportWidth / 2)));
}

export interface HoverSpotlight {
  visible: boolean;
  left: number;
  width: number;
}

/**
 * Computes left/width for the gliding hover pill behind a hovered tab.
 */
export function computeHoverSpotlight(
  hoveredIndex: number | null,
  activeIndex: number,
  centers: number[],
  slotWidth: number,
): HoverSpotlight {
  if (
    hoveredIndex === null ||
    hoveredIndex < 0 ||
    hoveredIndex >= centers.length ||
    hoveredIndex === activeIndex
  ) {
    return { visible: false, left: 0, width: 0 };
  }
  const width = Math.max(52, Math.round(slotWidth - 8));
  const left = Math.round((centers[hoveredIndex] - width / 2) * 100) / 100;
  return { visible: true, left, width };
}

export interface ScrollNavState {
  canScrollLeft: boolean;
  canScrollRight: boolean;
}

/**
 * Determines whether left/right horizontal scroll affordances should appear
 * when the horizontal navbar overflows narrow viewports.
 */
export function computeScrollNavState(
  scrollLeft: number,
  clientWidth: number,
  scrollWidth: number,
): ScrollNavState {
  if (clientWidth <= 0 || scrollWidth <= clientWidth + 2) {
    return { canScrollLeft: false, canScrollRight: false };
  }
  const canScrollLeft = scrollLeft > 4;
  const canScrollRight = scrollLeft + clientWidth < scrollWidth - 4;
  return { canScrollLeft, canScrollRight };
}

