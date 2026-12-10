'use client';

/**
 * Displays an airplane loader moving along a runway timeline.
 * Progress advances through staged labels before the sequence restarts or settles in controlled mode.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  computeExhaustWidth,
  computeRunwayEaseProgress,
  computeRunwayPlanePct,
  resolveRunwayPhase,
  resolveRunwayStatusLabel,
  RUNWAY_WALL_PCT,
  type RunwayPhase,
} from '@/utils/runwayLoaderTimeline';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function Airplane({ isDark, compact }: { isDark: boolean; compact?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const bodyTop = isDark ? '#ececec' : '#c8c8c8';
  const bodyMid = isDark ? '#ffffff' : '#dedede';
  const bodyBot = isDark ? '#d0d0d0' : '#b4b4b4';
  const wingLight = isDark ? '#f8f8f8' : '#d8d8d8';
  const wingDark = isDark ? '#bababa' : '#909090';
  const tail = isDark ? '#c8c8c8' : '#a8a8a8';
  const nose = isDark ? '#f4f4f4' : '#d8d8d8';

  const bodyGradId = `${uid}-body`;
  const wingTopGradId = `${uid}-wing-t`;
  const wingBotGradId = `${uid}-wing-b`;

  return (
    <svg
      className={`${compact ? 'w-[42px] sm:w-[54px]' : 'w-[52px] sm:w-[72px]'} h-auto ${
        isDark ? 'rl-plane-svg-dark' : 'rl-plane-svg'
      }`}
      viewBox="0 0 72 46"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bodyTop} />
          <stop offset="40%" stopColor={bodyMid} />
          <stop offset="100%" stopColor={bodyBot} />
        </linearGradient>
        <linearGradient id={wingTopGradId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor={wingLight} />
          <stop offset="100%" stopColor={wingDark} />
        </linearGradient>
        <linearGradient id={wingBotGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={wingLight} />
          <stop offset="100%" stopColor={wingDark} />
        </linearGradient>
      </defs>

      <path d="M44,21 L28,21 L8,2 L18,0 Z" fill={`url(#${wingTopGradId})`} />
      <path d="M44,25 L28,25 L8,44 L18,46 Z" fill={`url(#${wingBotGradId})`} />

      <path d="M8,21 L2,14 L6,14 L12,21 Z" fill={tail} />
      <path d="M8,25 L2,32 L6,32 L12,25 Z" fill={tail} />

      <ellipse cx="34" cy="23" rx="29" ry="7" fill={`url(#${bodyGradId})`} />

      <path
        d="M61,19.5 C66,21.5 67.5,23 67,23 C67.5,23 66,24.5 61,26.5 L58,23 Z"
        fill={nose}
      />

      <ellipse cx="57" cy="23" rx="4" ry="3" fill="#7ec8e8" opacity="0.9" />
    </svg>
  );
}

export interface RunwayLoaderProps {
  /** Blend transparently inside host cards instead of rendering the standalone cream/espresso canvas. */
  embedded?: boolean;
  /** Compact geometry for telemetry cards and splash screens. */
  compact?: boolean;
  /** Optional externally driven progress percentage (0-100). When omitted, runs autonomous loop. */
  progress?: number;
  /** Pause autonomous progression (e.g. paused training run). */
  paused?: boolean;
  /** Duration of one autonomous taxi-to-takeoff cycle in milliseconds (default 5500). */
  durationMs?: number;
  /** Repeat autonomous cycles continuously (default true). */
  loop?: boolean;
  /** Custom label during taxiing stage (default "Preparing for takeoff"). */
  statusText?: string;
  /** Custom label during takeoff stage (default "Taking off!"). */
  takeoffText?: string;
  /** Optional className override. */
  className?: string;
}

export function RunwayLoader({
  embedded = false,
  compact = false,
  progress: controlledProgress,
  paused = false,
  durationMs = 5500,
  loop = true,
  statusText = 'Preparing for takeoff',
  takeoffText = 'Taking off!',
  className,
}: RunwayLoaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDark, setIsDark] = useState(() =>
    typeof window !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useIsomorphicLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const check = () => {
      const card = el.closest('[data-card-theme]');
      setIsDark(
        card
          ? card.classList.contains('dark')
          : document.documentElement.classList.contains('dark')
      );
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    const cardWrapper = el.closest('[data-card-theme]');
    if (cardWrapper) {
      observer.observe(cardWrapper, {
        attributes: true,
        attributeFilter: ['class'],
      });
    }
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMqChange = () => setReducedMotion(!!mq?.matches);
    mq?.addEventListener?.('change', onMqChange);

    return () => {
      observer.disconnect();
      mq?.removeEventListener?.('change', onMqChange);
    };
  }, []);

  const isControlled = controlledProgress !== undefined;
  const [autoProgress, setAutoProgress] = useState(0);
  const [phase, setPhase] = useState<RunwayPhase>('taxiing');
  const [cycle, setCycle] = useState(0);

  const rafRef = useRef<number>(0);
  const t1Ref = useRef<number | null>(null);
  const t2Ref = useRef<number | null>(null);
  const startRef = useRef<number | undefined>(undefined);
  const aliveRef = useRef(true);
  const disappearedRef = useRef(false);

  // Sync controlled mode directly with external telemetry progress
  useEffect(() => {
    if (!isControlled) return;
    const safePct = Number.isFinite(controlledProgress)
      ? Math.max(0, Math.min(controlledProgress, 100))
      : 0;
    setPhase((prev) => {
      if (safePct < RUNWAY_WALL_PCT) return 'taxiing';
      return resolveRunwayPhase(safePct, prev === 'resetting' ? 'taxiing' : prev, RUNWAY_WALL_PCT);
    });
  }, [controlledProgress, isControlled]);

  // Autonomous taxiing loop when progress prop is omitted
  useEffect(() => {
    if (isControlled || paused) return;

    if (reducedMotion) {
      setAutoProgress(68);
      setPhase('taxiing');
      return;
    }

    aliveRef.current = true;
    disappearedRef.current = false;
    startRef.current = undefined;

    function tick(ts: number) {
      if (!aliveRef.current) return;
      if (startRef.current === undefined) startRef.current = ts;
      const elapsed = ts - startRef.current;
      const p = computeRunwayEaseProgress(elapsed, durationMs);
      setAutoProgress(p);

      if (p >= RUNWAY_WALL_PCT && !disappearedRef.current) {
        disappearedRef.current = true;
        setPhase('takeoff');
      }

      if (p < 100) {
        rafRef.current = requestAnimationFrame(tick);
      } else if (loop) {
        t1Ref.current = window.setTimeout(() => {
          if (!aliveRef.current) return;
          setPhase('resetting');
          t2Ref.current = window.setTimeout(() => {
            if (!aliveRef.current) return;
            disappearedRef.current = false;
            startRef.current = undefined;
            setAutoProgress(0);
            setPhase('taxiing');
            setCycle((c) => c + 1);
            rafRef.current = requestAnimationFrame(tick);
          }, 400);
        }, 600);
      }
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      aliveRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (t1Ref.current !== null) window.clearTimeout(t1Ref.current);
      if (t2Ref.current !== null) window.clearTimeout(t2Ref.current);
    };
  }, [durationMs, isControlled, loop, paused, reducedMotion]);

  const progress = isControlled
    ? Math.max(0, Math.min(controlledProgress ?? 0, 100))
    : autoProgress;
  const planePct = computeRunwayPlanePct(progress, RUNWAY_WALL_PCT);
  const exhaustWidth = computeExhaustWidth(progress, phase);
  const label = resolveRunwayStatusLabel(phase, statusText, takeoffText);

  return (
    <div
      ref={containerRef}
      data-slot="runway-loader"
      data-phase={phase}
      data-tone={isDark ? 'dark' : 'light'}
      className={[
        'flex w-full items-center justify-center',
        embedded
          ? 'rl-stage-embedded py-1'
          : `h-full rl-stage-standalone ${isDark ? 'rl-dark' : ''}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className={`flex w-full flex-col items-center ${
          compact ? 'max-w-[400px] gap-2.5 px-2 sm:gap-3' : 'max-w-[440px] gap-4 px-4 sm:gap-6 sm:px-6'
        }`}
      >
        {/* Runway track */}
        <div
          className={`relative w-full overflow-visible rounded-full ${
            compact ? 'h-9 sm:h-11' : 'h-11 sm:h-14'
          } ${isDark ? 'rl-track-dark' : 'rl-track'}`}
        >
          {/* Dashed runway centerline */}
          <div className="pointer-events-none absolute top-1/2 -translate-y-px rl-dashes" />

          {/* Progress fill bar */}
          <div
            className={`absolute inset-y-0 left-0 rounded-full rl-fill ${
              isControlled ? 'transition-[width] duration-200 ease-out' : ''
            }`}
            style={{ width: `${progress}%` }}
          />

          {/* Engine exhaust glow */}
          {exhaustWidth > 0 && !reducedMotion && !paused && (
            <motion.div
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full rl-exhaust"
              style={{
                right: `calc(${100 - planePct}% + 24px)`,
                width: exhaustWidth,
              }}
              animate={{ opacity: [0.3, 0.75, 0.2, 0.65, 0.3] }}
              transition={{ duration: 0.2, repeat: Infinity }}
            />
          )}

          {/* Aircraft */}
          <AnimatePresence>
            {phase !== 'resetting' && (
              <div
                key={`plane-${cycle}`}
                className={`pointer-events-none absolute top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 ${
                  isControlled ? 'transition-[left] duration-200 ease-out' : ''
                }`}
                style={{ left: `${planePct}%` }}
              >
                {phase === 'taxiing' ? (
                  <Airplane isDark={isDark} compact={compact} />
                ) : (
                  <motion.div
                    initial={{ opacity: 1, x: 0, scale: 1 }}
                    animate={
                      reducedMotion
                        ? { opacity: 0.35, x: 24, scale: 1 }
                        : { opacity: 0, x: 110, scale: 1.7 }
                    }
                    transition={{ duration: reducedMotion ? 0.2 : 0.7, ease: 'easeIn' }}
                  >
                    <Airplane isDark={isDark} compact={compact} />
                  </motion.div>
                )}
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Readout & Phase Label */}
        <div
          className={`flex ${
            compact
              ? 'w-full items-center justify-between gap-3'
              : 'flex-col items-center gap-1'
          }`}
        >
          <span
            className={`font-semibold uppercase tracking-widest ${
              compact ? 'text-[10px] sm:text-[11px] truncate' : 'text-[10px] sm:text-[11px]'
            } ${isDark ? 'rl-status-label rl-status-label-dark' : 'rl-status-label'}`}
          >
            {label}
          </span>
          <div className="flex items-baseline gap-0.5 shrink-0">
            <span
              className={`font-bold tabular-nums ${
                compact ? 'text-base sm:text-lg' : 'text-2xl sm:text-[28px]'
              } ${isDark ? 'rl-pct-value rl-pct-value-dark' : 'rl-pct-value'}`}
            >
              {Math.round(progress)}
            </span>
            <span
              className={`font-semibold rl-pct-symbol ${
                compact ? 'text-xs' : 'text-sm sm:text-base'
              }`}
            >
              %
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RunwayLoader;
