'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type HTMLMotionProps,
  type MotionValue,
  type SpringOptions,
} from 'motion/react';
import { cn } from '@/lib/utils';
import {
  clampCursorPressScale,
  computeFollowTarget,
  isCoarsePointerDevice,
  type CursorAlign,
  type CursorAnchor,
  type CursorPoint,
} from '@/utils/cursorFollow';

type CursorContextType = {
  cursorPos: CursorPoint;
  motionX: MotionValue<number>;
  motionY: MotionValue<number>;
  isActive: boolean;
  isPressed: boolean;
  global: boolean;
  anchor: CursorAnchor;
  hideNativeCursor: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  cursorRef: React.RefObject<HTMLDivElement | null>;
};

const CursorContext = React.createContext<CursorContextType | undefined>(undefined);

const useCursor = (): CursorContextType => {
  const context = React.useContext(CursorContext);
  if (!context) {
    throw new Error('useCursor must be used within a CursorProvider');
  }
  return context;
};

type CursorProviderProps = React.ComponentProps<'div'> & {
  children: React.ReactNode;
  /** Track across the entire viewport using fixed positioning instead of scoping to parentElement. */
  global?: boolean;
  /** Anchor mode for the cursor graphic ('center' matches standard centered icons; 'tip' aligns arrow tips). */
  anchor?: CursorAnchor;
  /** Hide the native OS cursor while active. */
  hideNativeCursor?: boolean;
  /** Disable custom cursor on coarse/touch pointer devices. */
  hideOnTouch?: boolean;
};

function CursorProvider({
  ref,
  children,
  global = false,
  anchor = global ? 'tip' : 'center',
  hideNativeCursor = true,
  hideOnTouch = true,
  className,
  ...props
}: CursorProviderProps) {
  const [isActive, setIsActive] = React.useState(false);
  const isActiveRef = React.useRef(false);
  const [isPressed, setIsPressed] = React.useState(false);
  const [isCoarse, setIsCoarse] = React.useState(false);
  const cursorPosRef = React.useRef<CursorPoint>({ x: -200, y: -200 });
  const motionX = useMotionValue(-200);
  const motionY = useMotionValue(-200);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const cursorRef = React.useRef<HTMLDivElement>(null);

  const activateCursor = React.useCallback(() => {
    if (!isActiveRef.current) {
      isActiveRef.current = true;
      setIsActive(true);
    }
  }, []);

  const deactivateCursor = React.useCallback(() => {
    if (isActiveRef.current) {
      isActiveRef.current = false;
      setIsActive(false);
    }
  }, []);

  React.useImperativeHandle(ref, () => containerRef.current as HTMLDivElement);

  React.useEffect(() => {
    setIsCoarse(isCoarsePointerDevice());
  }, []);

  React.useEffect(() => {
    if (hideOnTouch && isCoarse) {
      deactivateCursor();
      return undefined;
    }

    if (global) {
      const updateViewportPos = (clientX: number, clientY: number) => {
        cursorPosRef.current = { x: clientX, y: clientY };
        motionX.set(clientX);
        motionY.set(clientY);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (hideOnTouch && e.pointerType === 'touch') return;
        updateViewportPos(e.clientX, e.clientY);
        activateCursor();
      };

      const onPointerDown = (e: PointerEvent) => {
        if (hideOnTouch && e.pointerType === 'touch') return;
        updateViewportPos(e.clientX, e.clientY);
        activateCursor();
        setIsPressed(true);
      };

      const onPointerUp = () => setIsPressed(false);

      const onMouseLeave = () => {
        setIsPressed(false);
        deactivateCursor();
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      window.addEventListener('pointercancel', onPointerUp, { passive: true });
      document.addEventListener('mouseleave', onMouseLeave);

      return () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        document.removeEventListener('mouseleave', onMouseLeave);
      };
    }

    if (!containerRef.current) return undefined;
    const parent = containerRef.current.parentElement;
    if (!parent) return undefined;

    if (getComputedStyle(parent).position === 'static') {
      parent.style.position = 'relative';
    }

    const updateParentPos = (clientX: number, clientY: number) => {
      const rect = parent.getBoundingClientRect();
      const next = { x: clientX - rect.left, y: clientY - rect.top };
      cursorPosRef.current = next;
      motionX.set(next.x);
      motionY.set(next.y);
    };

    const handleMouseMove = (e: MouseEvent) => {
      updateParentPos(e.clientX, e.clientY);
      activateCursor();
    };
    const handleMouseDown = (e: MouseEvent) => {
      updateParentPos(e.clientX, e.clientY);
      activateCursor();
      setIsPressed(true);
    };
    const handleMouseUp = () => setIsPressed(false);
    const handleMouseLeave = () => {
      setIsPressed(false);
      deactivateCursor();
    };

    parent.addEventListener('mousemove', handleMouseMove);
    parent.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    parent.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      parent.removeEventListener('mousemove', handleMouseMove);
      parent.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      parent.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [activateCursor, deactivateCursor, global, hideOnTouch, isCoarse, motionX, motionY]);

  return (
    <CursorContext.Provider
      value={{
        cursorPos: cursorPosRef.current,
        motionX,
        motionY,
        isActive,
        isPressed,
        global,
        anchor,
        hideNativeCursor,
        containerRef,
        cursorRef,
      }}
    >
      <div
        ref={containerRef}
        data-slot="cursor-provider"
        className={cn(global ? 'contents' : undefined, className)}
        {...props}
      >
        {children}
      </div>
    </CursorContext.Provider>
  );
}

type CursorProps = HTMLMotionProps<'div'> & {
  children: React.ReactNode;
  pressScale?: number;
};

function Cursor({
  ref,
  children,
  className,
  style,
  pressScale = 0.9,
  ...props
}: CursorProps) {
  const {
    motionX,
    motionY,
    isActive,
    isPressed,
    global,
    anchor,
    hideNativeCursor,
    containerRef,
    cursorRef,
  } = useCursor();
  React.useImperativeHandle(ref, () => cursorRef.current as HTMLDivElement);

  const x = useMotionValue(motionX.get());
  const y = useMotionValue(motionY.get());

  React.useEffect(() => {
    if (!hideNativeCursor) return undefined;

    if (global && typeof document !== 'undefined') {
      if (isActive) {
        document.documentElement.classList.add('custom-cursor-hide-native');
      } else {
        document.documentElement.classList.remove('custom-cursor-hide-native');
      }
      return () => {
        document.documentElement.classList.remove('custom-cursor-hide-native');
      };
    }

    const parentElement = containerRef.current?.parentElement;
    if (parentElement && isActive) {
      parentElement.style.cursor = 'none';
    }
    return () => {
      if (parentElement) {
        parentElement.style.cursor = 'default';
      }
    };
  }, [containerRef, global, hideNativeCursor, isActive]);

  React.useEffect(() => {
    x.set(motionX.get());
    y.set(motionY.get());
    const unsubX = motionX.on('change', (val) => x.set(val));
    const unsubY = motionY.on('change', (val) => y.set(val));
    return () => {
      unsubX();
      unsubY();
    };
  }, [motionX, motionY, x, y]);

  const activeScale = clampCursorPressScale(isPressed, pressScale);

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          ref={cursorRef}
          data-slot="cursor"
          data-testid="custom-cursor"
          data-pressed={isPressed ? 'true' : 'false'}
          aria-hidden="true"
          className={cn(
            global ? 'fixed top-0 left-0' : 'absolute top-0 left-0',
            'pointer-events-none z-[9999] select-none will-change-transform',
            className,
          )}
          style={{ x, y, ...style }}
          initial={{ scale: 0.75, opacity: 0 }}
          animate={{ scale: activeScale, opacity: 1 }}
          exit={{ scale: 0.75, opacity: 0 }}
          transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
          {...props}
        >
          <span
            className={cn(
              'block',
              anchor === 'tip'
                ? '-translate-x-[2px] -translate-y-[2px]'
                : '-translate-x-1/2 -translate-y-1/2',
            )}
          >
            {children}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

type Align = CursorAlign;

type CursorFollowProps = HTMLMotionProps<'div'> & {
  sideOffset?: number;
  align?: Align;
  transition?: SpringOptions;
  children: React.ReactNode;
};

function CursorFollowContent({
  innerRef,
  sideOffset = 15,
  align = 'bottom-right',
  children,
  className,
  style,
  transition = { stiffness: 500, damping: 50, bounce: 0 },
  ...props
}: CursorFollowProps & {
  innerRef: React.Ref<HTMLDivElement>;
}) {
  const { motionX, motionY, global, anchor, cursorRef } = useCursor();
  const prefersReducedMotion = useReducedMotion();
  const cursorFollowRef = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(innerRef, () => cursorFollowRef.current as HTMLDivElement);

  const initialTarget = computeFollowTarget(
    { x: motionX.get(), y: motionY.get() },
    {
      width: cursorRef.current?.offsetWidth ?? 24,
      height: cursorRef.current?.offsetHeight ?? 24,
    },
    { width: 0, height: 0 },
    align,
    sideOffset,
    anchor,
  );

  const x = useMotionValue(initialTarget.x);
  const y = useMotionValue(initialTarget.y);

  const springConfig = prefersReducedMotion
    ? { stiffness: 2000, damping: 120, mass: 0.1 }
    : transition;
  const springX = useSpring(x, springConfig);
  const springY = useSpring(y, springConfig);

  const computeTarget = React.useCallback(() => {
    const followEl = cursorFollowRef.current;
    const cursorEl = cursorRef.current;

    return computeFollowTarget(
      { x: motionX.get(), y: motionY.get() },
      {
        width: cursorEl?.offsetWidth ?? 24,
        height: cursorEl?.offsetHeight ?? 24,
      },
      {
        width: followEl?.offsetWidth ?? 0,
        height: followEl?.offsetHeight ?? 0,
      },
      align,
      sideOffset,
      anchor,
    );
  }, [align, anchor, cursorRef, motionX, motionY, sideOffset]);

  React.useLayoutEffect(() => {
    const target = computeTarget();
    x.jump(target.x);
    y.jump(target.y);
    springX.jump(target.x);
    springY.jump(target.y);
  }, [computeTarget, springX, springY, x, y, children]);

  React.useEffect(() => {
    const sync = () => {
      const target = computeTarget();
      x.set(target.x);
      y.set(target.y);
    };
    const unsubX = motionX.on('change', sync);
    const unsubY = motionY.on('change', sync);
    return () => {
      unsubX();
      unsubY();
    };
  }, [computeTarget, motionX, motionY, x, y]);

  return (
    <motion.div
      ref={cursorFollowRef}
      data-slot="cursor-follow"
      data-testid="custom-cursor-follow"
      aria-hidden="true"
      className={cn(
        global ? 'fixed top-0 left-0' : 'absolute top-0 left-0',
        'pointer-events-none z-[9998] select-none will-change-transform',
        className,
      )}
      style={{ x: springX, y: springY, ...style }}
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.85, opacity: 0 }}
      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

function CursorFollow({ ref, ...props }: CursorFollowProps) {
  const { isActive } = useCursor();
  return (
    <AnimatePresence>
      {isActive && <CursorFollowContent innerRef={ref ?? null} {...props} />}
    </AnimatePresence>
  );
}

export {
  CursorProvider,
  Cursor,
  CursorFollow,
  useCursor,
  type Align,
  type CursorContextType,
  type CursorProviderProps,
  type CursorProps,
  type CursorFollowProps,
};
