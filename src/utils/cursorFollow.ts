export type CursorAlign =
  | 'top'
  | 'top-left'
  | 'top-right'
  | 'bottom'
  | 'bottom-left'
  | 'bottom-right'
  | 'left'
  | 'right'
  | 'center';

export type CursorAnchor = 'center' | 'tip';

export interface CursorPoint {
  x: number;
  y: number;
}

export interface CursorSize {
  width: number;
  height: number;
}

/**
 * Checks whether the current device primarily uses a coarse (touch) pointer.
 */
export function isCoarsePointerDevice(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: coarse)').matches;
}

/**
 * Computes the offset from the cursor reference corner for a top-left positioned
 * CursorFollow element across all 9 alignment modes.
 */
export function computeFollowOffset(
  align: CursorAlign,
  width: number,
  height: number,
  sideOffset = 15,
): CursorPoint {
  switch (align) {
    case 'center':
      return { x: width / 2, y: height / 2 };
    case 'top':
      return { x: width / 2, y: height + sideOffset };
    case 'top-left':
      return { x: width + sideOffset, y: height + sideOffset };
    case 'top-right':
      return { x: -sideOffset, y: height + sideOffset };
    case 'bottom':
      return { x: width / 2, y: -sideOffset };
    case 'bottom-left':
      return { x: width + sideOffset, y: -sideOffset };
    case 'bottom-right':
      return { x: -sideOffset, y: -sideOffset };
    case 'left':
      return { x: width + sideOffset, y: height / 2 };
    case 'right':
      return { x: -sideOffset, y: height / 2 };
    default:
      return { x: 0, y: 0 };
  }
}

/**
 * Computes the target (left, top) coordinates in px for CursorFollow
 * given cursor coordinates, cursor dimensions, follower dimensions, and anchor mode.
 */
export function computeFollowTarget(
  cursorPos: CursorPoint,
  cursorSize: CursorSize,
  followSize: CursorSize,
  align: CursorAlign,
  sideOffset = 15,
  anchor: CursorAnchor = 'center',
): CursorPoint {
  const offset = computeFollowOffset(align, followSize.width, followSize.height, sideOffset);
  const halfW = (cursorSize.width > 0 ? cursorSize.width : 24) / 2;
  const halfH = (cursorSize.height > 0 ? cursorSize.height : 24) / 2;

  if (anchor === 'tip') {
    // Cursor arrow tip sits at cursorPos; its body extends down-right by cursorSize.
    const centerX = cursorPos.x + halfW - 2;
    const centerY = cursorPos.y + halfH - 2;
    return {
      x: centerX - offset.x,
      y: centerY - offset.y,
    };
  }

  return {
    x: cursorPos.x - offset.x + halfW,
    y: cursorPos.y - offset.y + halfH,
  };
}

/**
 * Clamps press-scale factor to safe visual bounds while pressed.
 */
export function clampCursorPressScale(isPressed: boolean, pressScale = 0.92): number {
  if (!isPressed) return 1;
  return Math.max(0.7, Math.min(1, pressScale));
}
