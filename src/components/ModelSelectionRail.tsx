import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  RotateCw,
  SquareTerminal,
} from 'lucide-react';
import { useIsDark } from '../lib/useDarkMode';
import type { ModelSpec } from '../shared/types';
import {
  clampRailOffset,
  computeCardRailPose,
  getModelDeckTheme,
  type DeckArtworkKind,
} from '../utils/modelRailPhysics';

interface ModelSelectionRailProps {
  models: ModelSpec[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  onPrimaryAction?: (model: ModelSpec) => void;
  primaryActionLabel?: string;
  onTestInPlayground?: (modelId: string) => void;
  compact?: boolean;
  eyebrow?: string;
  headline?: string;
}

function DeckArtworkSvg({
  kind,
  uid,
}: {
  kind: DeckArtworkKind;
  uid: string;
}) {
  switch (kind) {
    case 'sunset':
      return (
        <svg viewBox="0 0 100 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`sun-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F97316" />
              <stop offset="42%" stopColor="#A855F7" />
              <stop offset="68%" stopColor="#312E81" />
              <stop offset="100%" stopColor="#090D24" />
            </linearGradient>
          </defs>
          <rect width="100" height="260" fill={`url(#sun-${uid})`} />
          <circle cx="34" cy="64" r="10" fill="#FEF08A" opacity="0.95" />
          <rect x="0" y="138" width="100" height="122" fill="#0F172A" opacity="0.48" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect
              key={i}
              x={18 + i * 2}
              y={146 + i * 14}
              width={64 - i * 4}
              height="3.5"
              rx="1.75"
              fill={i < 3 ? '#FDBA74' : '#818CF8'}
              opacity={0.75 - i * 0.08}
            />
          ))}
        </svg>
      );

    case 'checker':
      return (
        <svg viewBox="0 0 100 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <rect width="100" height="260" fill="#09090B" />
          {Array.from({ length: 16 }).map((_, r) =>
            Array.from({ length: 8 }).map((__, c) => {
              const isWhite = (r + c) % 2 === 0;
              if (!isWhite) return null;
              const y = 16 + r * 14 + Math.sin(r * 0.45) * 3;
              const h = 11 - Math.abs(r - 7.5) * 0.45;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={c * 12.5}
                  y={y}
                  width={12.5}
                  height={Math.max(4, h)}
                  fill="#F4F4F5"
                  opacity={0.92 - r * 0.03}
                />
              );
            })
          )}
        </svg>
      );

    case 'koi':
      return (
        <svg viewBox="0 0 100 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`koi-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0B132B" />
              <stop offset="50%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          <rect width="100" height="260" fill={`url(#koi-${uid})`} />
          <path
            d="M-10,75 C30,55 70,115 110,85"
            fill="none"
            stroke="#60A5FA"
            strokeWidth="2"
            opacity="0.35"
          />
          <path
            d="M-10,165 C25,135 75,195 110,160"
            fill="none"
            stroke="#93C5FD"
            strokeWidth="1.8"
            opacity="0.3"
          />
          <ellipse cx="44" cy="96" rx="13" ry="26" transform="rotate(-18 44 96)" fill="#F97316" />
          <ellipse cx="48" cy="115" rx="7" ry="12" transform="rotate(14 48 115)" fill="#FFEDD5" />
          <ellipse cx="62" cy="176" rx="12" ry="24" transform="rotate(16 62 176)" fill="#FB923C" />
          <ellipse cx="58" cy="160" rx="6" ry="10" transform="rotate(-12 58 160)" fill="#FFF7ED" />
        </svg>
      );

    case 'marble':
      return (
        <svg viewBox="0 0 100 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`mrb-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#064E3B" />
              <stop offset="55%" stopColor="#0F766E" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <rect width="100" height="260" fill={`url(#mrb-${uid})`} />
          <path
            d="M-10,30 C45,65 15,120 78,150 C110,165 30,210 95,250"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="12"
            opacity="0.32"
          />
          <path
            d="M85,0 C20,55 92,105 22,165 C-5,195 65,220 15,265"
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="9"
            opacity="0.35"
          />
          <path
            d="M15,10 C60,70 5,130 68,185"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="4"
            opacity="0.5"
          />
        </svg>
      );

    case 'eyes':
      return (
        <svg viewBox="0 0 100 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <rect width="100" height="260" fill="#09090B" />
          <radialGradient id={`eye-${uid}`} cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="#27272A" />
            <stop offset="100%" stopColor="#050507" />
          </radialGradient>
          <rect width="100" height="260" fill={`url(#eye-${uid})`} />
          <path d="M22,118 Q34,110 43,121 Q33,127 22,118 Z" fill="#FACC15" />
          <ellipse cx="33" cy="119" rx="2.2" ry="5" fill="#09090B" />
          <path d="M78,118 Q66,110 57,121 Q67,127 78,118 Z" fill="#FACC15" />
          <ellipse cx="67" cy="119" rx="2.2" ry="5" fill="#09090B" />
        </svg>
      );

    case 'woodgrain':
      return (
        <svg viewBox="0 0 100 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <rect width="100" height="260" fill="#DEC19B" />
          {[0, 1, 2, 3, 4, 5, 6].map((ring) => (
            <ellipse
              key={ring}
              cx={52 + (ring % 2 === 0 ? 3 : -3)}
              cy="132"
              rx={10 + ring * 9}
              ry={32 + ring * 26}
              fill="none"
              stroke="#9A6B3B"
              strokeWidth="1.4"
              opacity={0.42 - ring * 0.04}
            />
          ))}
        </svg>
      );

    case 'flame':
      return (
        <svg viewBox="0 0 100 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`flm-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E6C291" />
              <stop offset="56%" stopColor="#C88D4B" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>
          </defs>
          <rect width="100" height="260" fill={`url(#flm-${uid})`} />
          <path
            d="M0,260 L0,165 C14,185 20,145 30,122 C36,155 46,162 52,115 C64,158 72,175 82,135 C90,170 96,178 100,155 L100,260 Z"
            fill="#DC2626"
            opacity="0.92"
          />
          <path
            d="M10,260 C20,210 34,190 42,165 C48,205 62,215 70,176 C78,208 88,225 94,260 Z"
            fill="#F97316"
            opacity="0.88"
          />
        </svg>
      );

    case 'halftone':
    default:
      return (
        <svg viewBox="0 0 100 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <rect width="100" height="260" fill="#F1F5F9" />
          {Array.from({ length: 14 }).map((_, r) =>
            Array.from({ length: 7 }).map((__, c) => {
              const dist = Math.hypot(c - 5.2, (r - 6.5) * 0.65);
              const radius = Math.max(0.8, 3.6 - dist * 0.42);
              return (
                <circle
                  key={`${r}-${c}`}
                  cx={10 + c * 13}
                  cy={24 + r * 16}
                  r={radius}
                  fill="#2563EB"
                  opacity={0.78 - Math.min(0.55, dist * 0.08)}
                />
              );
            })
          )}
        </svg>
      );
  }
}

export function ModelSelectionRail({
  models,
  selectedModelId,
  onSelectModel,
  onPrimaryAction,
  primaryActionLabel = 'Configure Fine-Tuning',
  onTestInPlayground,
  compact = false,
  eyebrow = 'MODEL WALL · CATALOG DROP',
  headline = 'A model wall you can flip through, right on the page.',
}: ModelSelectionRailProps) {
  const isDark = useIsDark();
  const stageRef = useRef<HTMLDivElement>(null);
  const trackViewportRef = useRef<HTMLDivElement>(null);

  const [pointerX, setPointerX] = useState<number | null>(null);
  const [pointerVelocityX, setPointerVelocityX] = useState(0);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(960);
  const [isDragging, setIsDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const lastPointerRef = useRef<{ x: number; t: number } | null>(null);
  const dragStateRef = useRef<{
    startX: number;
    startOffset: number;
    moved: boolean;
  } | null>(null);

  const cardWidth = compact ? 88 : 102;
  const cardGap = compact ? 16 : 22;
  const sidePadding = 28;
  const trackContentWidth =
    models.length > 0
      ? sidePadding * 2 + models.length * cardWidth + (models.length - 1) * cardGap
      : 0;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    const el = trackViewportRef.current;
    if (!el) return;
    const measure = () => setViewportWidth(el.clientWidth || 960);
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    setScrollOffset((prev) => clampRailOffset(prev, trackContentWidth, viewportWidth));
  }, [trackContentWidth, viewportWidth]);

  // Center selected model smoothly when external filter changes or initial mount
  useEffect(() => {
    const idx = models.findIndex((m) => m.id === selectedModelId);
    if (idx < 0 || trackContentWidth <= viewportWidth) return;
    const cardCenter = sidePadding + idx * (cardWidth + cardGap) + cardWidth / 2;
    const desired = clampRailOffset(
      cardCenter - viewportWidth / 2,
      trackContentWidth,
      viewportWidth
    );
    setScrollOffset(desired);
  }, [selectedModelId, models.length, viewportWidth]);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? models[0] ?? null,
    [models, selectedModelId]
  );

  const canSlideLeft = scrollOffset > 4;
  const canSlideRight = scrollOffset < Math.max(0, trackContentWidth - viewportWidth - 4);
  const trackFitsInsideViewport = trackContentWidth <= viewportWidth;

  const handleSlideBy = (delta: number) => {
    setScrollOffset((prev) => clampRailOffset(prev + delta, trackContentWidth, viewportWidth));
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = trackViewportRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (dragStateRef.current) {
      const deltaX = e.clientX - dragStateRef.current.startX;
      if (Math.abs(deltaX) > 6) {
        dragStateRef.current.moved = true;
      }
      setScrollOffset(
        clampRailOffset(
          dragStateRef.current.startOffset - deltaX,
          trackContentWidth,
          viewportWidth
        )
      );
    }

    const x = e.clientX - rect.left;
    const now = performance.now();
    let vx = 0;
    if (lastPointerRef.current) {
      const dt = Math.max(8, now - lastPointerRef.current.t);
      vx = ((x - lastPointerRef.current.x) / dt) * 16;
    }
    lastPointerRef.current = { x, t: now };
    setPointerX(x);
    setPointerVelocityX(vx);
  };

  const handleStagePointerLeave = () => {
    setPointerX(null);
    setPointerVelocityX(0);
    lastPointerRef.current = null;
    if (dragStateRef.current) {
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (trackFitsInsideViewport) return;
    dragStateRef.current = {
      startX: e.clientX,
      startOffset: scrollOffset,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleStagePointerUp = () => {
    if (!dragStateRef.current) return;
    window.setTimeout(() => {
      dragStateRef.current = null;
      setIsDragging(false);
    }, 0);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (trackFitsInsideViewport) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 1) return;
    setScrollOffset((prev) => clampRailOffset(prev + delta * 0.85, trackContentWidth, viewportWidth));
  };

  const handleDeckClick = (model: ModelSpec) => {
    if (dragStateRef.current?.moved) return;
    onSelectModel(model.id);
    setFlippedId((prev) => (prev === model.id ? null : model.id));
  };

  const wallPatternStyle: React.CSSProperties = {
    backgroundImage: isDark
      ? 'radial-gradient(rgba(148, 163, 184, 0.22) 1.25px, transparent 1.25px)'
      : 'radial-gradient(rgba(15, 23, 42, 0.14) 1.25px, transparent 1.25px)',
    backgroundSize: '22px 22px',
  };

  return (
    <section
      aria-label="Interactive Hanging Model Selection Rail"
      data-testid="model-selection-rail"
      className={`relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/[0.08] ${
        isDark ? 'bg-[#0C1018]' : 'bg-[#F8FAFC]'
      }`}
    >
      {/* Dotted wall studio background */}
      <div
        aria-hidden="true"
        style={wallPatternStyle}
        className="pointer-events-none absolute inset-0 opacity-85"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          isDark
            ? 'bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(9,11,16,0.92)_100%)]'
            : 'bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(248,250,252,0.92)_100%)]'
        }`}
      />

      {/* Editorial Heading */}
      <div className={`relative z-10 text-center px-4 ${compact ? 'pt-5 pb-3' : 'pt-7 pb-5'}`}>
        <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
          {eyebrow}
        </div>
        <h2
          className={`mt-1.5 font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance mx-auto max-w-2xl ${
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          {headline}
        </h2>
      </div>

      {/* Hanging Rail Stage */}
      <div
        ref={stageRef}
        onPointerMove={handleStagePointerMove}
        onPointerLeave={handleStagePointerLeave}
        onPointerDown={handleStagePointerDown}
        onPointerUp={handleStagePointerUp}
        onWheel={handleWheel}
        className={`relative z-10 select-none ${
          trackFitsInsideViewport
            ? 'cursor-default'
            : isDragging
              ? 'cursor-grabbing'
              : 'cursor-grab'
        }`}
      >
        {/* Horizontal Metallic Cylindrical Rail with End Brackets */}
        <div className="relative h-5 flex items-center">
          {/* Left wall mount bracket */}
          <div
            aria-hidden="true"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-3.5 h-8 rounded-r-md bg-gradient-to-b from-zinc-700 via-zinc-900 to-black border border-zinc-600/60 shadow-md flex flex-col items-center justify-around py-1.5"
          >
            <span className="w-1 h-1 rounded-full bg-zinc-400" />
            <span className="w-1 h-1 rounded-full bg-zinc-400" />
          </div>

          {/* Cylindrical steel bar */}
          <div
            aria-hidden="true"
            className="w-full h-2.5 bg-gradient-to-b from-zinc-500 via-zinc-900 to-zinc-950 shadow-[0_6px_14px_rgba(0,0,0,0.35)] border-y border-white/10"
          />

          {/* Right wall mount bracket */}
          <div
            aria-hidden="true"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-3.5 h-8 rounded-l-md bg-gradient-to-b from-zinc-700 via-zinc-900 to-black border border-zinc-600/60 shadow-md flex flex-col items-center justify-around py-1.5"
          >
            <span className="w-1 h-1 rounded-full bg-zinc-400" />
            <span className="w-1 h-1 rounded-full bg-zinc-400" />
          </div>
        </div>

        {/* Viewport & Hanging Decks Track */}
        <div
          ref={trackViewportRef}
          className={`relative overflow-hidden ${
            compact ? 'pt-5 pb-6 min-h-[282px]' : 'pt-6 pb-8 min-h-[330px]'
          }`}
        >
          {/* Slide Navigation Buttons */}
          {!trackFitsInsideViewport && (
            <>
              <button
                type="button"
                aria-label="Slide model rail left"
                disabled={!canSlideLeft}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSlideBy(-(cardWidth + cardGap) * 2.5);
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-40 h-9 w-9 rounded-full border border-slate-300/80 dark:border-white/15 bg-white/95 dark:bg-[#11141C]/95 text-slate-800 dark:text-slate-100 shadow-lg flex items-center justify-center hover:scale-105 disabled:opacity-30 disabled:pointer-events-none transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Slide model rail right"
                disabled={!canSlideRight}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSlideBy((cardWidth + cardGap) * 2.5);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-40 h-9 w-9 rounded-full border border-slate-300/80 dark:border-white/15 bg-white/95 dark:bg-[#11141C]/95 text-slate-800 dark:text-slate-100 shadow-lg flex items-center justify-center hover:scale-105 disabled:opacity-30 disabled:pointer-events-none transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
          {models.length === 0 ? (
            <div className="flex items-center justify-center h-60 text-xs text-slate-500 dark:text-slate-400">
              No models match this filter.
            </div>
          ) : (
            <div
              role="listbox"
              aria-label="Available AI models hanging on rail"
              style={{
                width: trackFitsInsideViewport ? '100%' : `${trackContentWidth}px`,
                transform: trackFitsInsideViewport
                  ? 'translate3d(0, 0, 0)'
                  : `translate3d(${-scrollOffset}px, 0, 0)`,
                transition: isDragging
                  ? 'none'
                  : 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className={`flex items-start ${
                trackFitsInsideViewport ? 'justify-center px-7' : 'px-7'
              }`}
            >
              {models.map((model, index) => {
                const isSelected = model.id === selectedModelId;
                const isFlipped = flippedId === model.id;
                const theme = getModelDeckTheme(model, index);

                const cardStartX = trackFitsInsideViewport
                  ? (viewportWidth -
                      (models.length * cardWidth + (models.length - 1) * cardGap)) /
                      2 +
                    index * (cardWidth + cardGap)
                  : sidePadding + index * (cardWidth + cardGap) - scrollOffset;
                const cardCenterX = cardStartX + cardWidth / 2;

                const pose = computeCardRailPose({
                  cardCenterX,
                  pointerX,
                  pointerVelocityX,
                  isFlipped,
                  isSelected,
                  reducedMotion,
                });

                const uid = `${model.id.replace(/[^a-zA-Z0-9_-]/g, '')}-${index}`;
                const cardHeight = compact ? 228 : 262;

                return (
                  <div
                    key={model.id}
                    style={{
                      width: `${cardWidth}px`,
                      marginRight: index === models.length - 1 ? 0 : `${cardGap}px`,
                      zIndex: pose.zIndex,
                      perspective: '1100px',
                    }}
                    className="relative shrink-0"
                  >
                    {/* Chrome J-Hook looping from the rail down into the deck grommet */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 36 52"
                      className="pointer-events-none absolute -top-[34px] left-1/2 -translate-x-1/2 w-8 h-12 z-30 drop-shadow-sm"
                    >
                      <defs>
                        <linearGradient id={`hook-${uid}`} x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#F8FAFC" />
                          <stop offset="50%" stopColor="#94A3B8" />
                          <stop offset="100%" stopColor="#475569" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M14,14 C14,4 25,4 25,14 L25,36 C25,45 14,45 14,38 C14,33 18,32 19,35"
                        fill="none"
                        stroke={`url(#hook-${uid})`}
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                    </svg>

                    {/* Swinging & Lifting Deck Container pivoted near top hook */}
                    <div
                      style={{
                        transformOrigin: '50% -14px',
                        transform: `translate3d(0, ${pose.translateY}px, 0) scale(${pose.scale}) rotateZ(${pose.rotateZ}deg)`,
                        transition:
                          pointerX !== null && !isFlipped
                            ? 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)'
                            : 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    >
                      {/* Angled White Price/Spec Tag pinned at top-right */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-4 -right-2.5 z-30 rotate-[11deg] origin-top-left"
                      >
                        <div className="mx-auto w-[1px] h-2 bg-slate-400/80 -mt-1.5" />
                        <div
                          className={`rounded-[3px] px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums shadow-[0_3px_8px_rgba(0,0,0,0.28)] border ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-400'
                              : 'bg-white text-slate-900 border-slate-200'
                          }`}
                        >
                          <span className="inline-block w-1 h-1 rounded-full bg-slate-400 mr-1 align-middle" />
                          {theme.tagText}
                        </div>
                      </div>

                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        aria-label={`${model.name} (${model.parameterCount}, ${model.aiTool ?? model.source}) — ${isFlipped ? 'Showing specs back' : 'Select and flip specs'}`}
                        onClick={() => handleDeckClick(model)}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowRight') {
                            e.preventDefault();
                            const next = models[Math.min(models.length - 1, index + 1)];
                            if (next) onSelectModel(next.id);
                          } else if (e.key === 'ArrowLeft') {
                            e.preventDefault();
                            const prev = models[Math.max(0, index - 1)];
                            if (prev) onSelectModel(prev.id);
                          }
                        }}
                        style={{ height: `${cardHeight}px` }}
                        className="relative block w-full rounded-[46px] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <div
                          style={{
                            transformStyle: 'preserve-3d',
                            transform: `rotateY(${pose.rotateY}deg)`,
                            transition:
                              pointerX !== null && !isFlipped
                                ? 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)'
                                : 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1)',
                          }}
                          className="relative h-full w-full"
                        >
                          {/* FRONT FACE: Hanging Deck Artwork */}
                          <div
                            style={{
                              backfaceVisibility: 'hidden',
                              WebkitBackfaceVisibility: 'hidden',
                              transform: 'rotateY(0deg) translateZ(1px)',
                              background: theme.gradient,
                            }}
                            className={`absolute inset-0 overflow-hidden rounded-[46px] border shadow-[0_14px_26px_-8px_rgba(0,0,0,0.45)] ${
                              isSelected
                                ? 'border-blue-500 ring-2 ring-blue-500'
                                : 'border-black/15 dark:border-white/15'
                            }`}
                          >
                            <DeckArtworkSvg kind={theme.artwork} uid={uid} />

                            {/* Top grommet hole where the J-hook threads through */}
                            <div
                              aria-hidden="true"
                              className="absolute top-3 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-zinc-900/90 border border-zinc-300/80 shadow-inner z-10"
                            />

                            {/* Subtle truck bolt holes */}
                            <div
                              aria-hidden="true"
                              className="absolute top-12 left-1/2 -translate-x-1/2 grid grid-cols-2 gap-x-2.5 gap-y-2 opacity-40"
                            >
                              <span className="w-1 h-1 rounded-full bg-slate-950/70" />
                              <span className="w-1 h-1 rounded-full bg-slate-950/70" />
                              <span className="w-1 h-1 rounded-full bg-slate-950/70" />
                              <span className="w-1 h-1 rounded-full bg-slate-950/70" />
                            </div>
                            <div
                              aria-hidden="true"
                              className="absolute bottom-14 left-1/2 -translate-x-1/2 grid grid-cols-2 gap-x-2.5 gap-y-2 opacity-40"
                            >
                              <span className="w-1 h-1 rounded-full bg-slate-950/70" />
                              <span className="w-1 h-1 rounded-full bg-slate-950/70" />
                              <span className="w-1 h-1 rounded-full bg-slate-950/70" />
                              <span className="w-1 h-1 rounded-full bg-slate-950/70" />
                            </div>

                            {/* Specular gloss edge */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-2 left-1.5 w-2 rounded-full bg-gradient-to-r from-white/25 to-transparent"
                            />

                            {/* Legible bottom model nameplate */}
                            <div
                              className={`absolute inset-x-0 bottom-0 px-2 pt-7 pb-3.5 text-center ${
                                theme.labelInk === 'dark'
                                  ? 'bg-gradient-to-t from-white/95 via-white/80 to-transparent text-slate-950'
                                  : 'bg-gradient-to-t from-black/90 via-black/65 to-transparent text-white'
                              }`}
                            >
                              <div className="text-[9px] font-mono uppercase tracking-wider opacity-85 truncate">
                                {model.aiTool ?? model.source}
                              </div>
                              <div className="text-[10.5px] font-semibold leading-[1.2] line-clamp-2 mt-0.5 break-words">
                                {model.name}
                              </div>
                            </div>
                          </div>

                          {/* BACK FACE ("Grip & Specs") */}
                          <div
                            style={{
                              backfaceVisibility: 'hidden',
                              WebkitBackfaceVisibility: 'hidden',
                              transform: 'rotateY(180deg) translateZ(1px)',
                            }}
                            className="absolute inset-0 overflow-hidden rounded-[46px] bg-[#12151E] text-slate-100 border-2 border-blue-500 shadow-[0_18px_32px_-8px_rgba(0,0,0,0.65)] p-3 flex flex-col justify-between"
                          >
                            <div className="pt-4 text-center space-y-1">
                              <div className="text-[9px] font-mono uppercase tracking-wider text-blue-400 truncate">
                                {model.provider ?? model.source}
                              </div>
                              <div className="text-[11px] font-semibold leading-tight text-white line-clamp-2">
                                {model.name}
                              </div>
                            </div>

                            <div className="space-y-1.5 text-[10px] font-mono tabular-nums border-y border-white/10 py-2">
                              <div className="flex justify-between gap-1">
                                <span className="text-slate-400">Arch</span>
                                <span className="text-slate-100 uppercase">{model.architecture}</span>
                              </div>
                              <div className="flex justify-between gap-1">
                                <span className="text-slate-400">Params</span>
                                <span className="text-slate-100">{model.parameterCount}</span>
                              </div>
                              <div className="flex justify-between gap-1">
                                <span className="text-slate-400">QLoRA</span>
                                <span className="text-emerald-400">{model.estimatedQloraMemoryGb} GB</span>
                              </div>
                              <div className="flex justify-between gap-1">
                                <span className="text-slate-400">Ctx</span>
                                <span className="text-slate-100">
                                  {Math.round(model.contextLength / 1024)}k
                                </span>
                              </div>
                            </div>

                            <div className="pb-2 text-center text-[9px] font-mono text-slate-400 flex items-center justify-center gap-1">
                              <RotateCw className="w-2.5 h-2.5" />
                              <span>Click to flip front</span>
                            </div>
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Hint + Active Model Selection Summary & Primary CTA */}
      <div className={`relative z-10 px-4 text-center ${compact ? 'pb-5' : 'pb-7'}`}>
        <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
          Brush along the rail to face a model, slide it, click to flip and inspect specs.
        </p>

        {selectedModel && (
          <div className="mt-4 flex flex-col items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                {selectedModel.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{selectedModel.aiTool ?? selectedModel.source}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{selectedModel.parameterCount}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{selectedModel.estimatedQloraMemoryGb} GB QLoRA</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Cpu className="w-3 h-3" />
                {selectedModel.trainableLocally !== false ? 'Local Trainable' : 'Inference Ready'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setFlippedId((prev) => (prev === selectedModel.id ? null : selectedModel.id))
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-white/15 bg-white/90 dark:bg-white/[0.06] px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-white/[0.12] transition-colors whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                {flippedId === selectedModel.id ? 'Show Front Artwork' : 'Flip Active Specs'}
              </button>

              {onTestInPlayground && (
                <button
                  type="button"
                  onClick={() => onTestInPlayground(selectedModel.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-white/15 bg-white/90 dark:bg-white/[0.06] px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-white/[0.12] transition-colors whitespace-nowrap"
                >
                  <SquareTerminal className="w-3.5 h-3.5" />
                  Test in Playground
                </button>
              )}

              {onPrimaryAction && (
                <button
                  type="button"
                  onClick={() => onPrimaryAction(selectedModel)}
                  className="inline-flex items-center gap-2 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 px-6 py-2.5 text-xs font-semibold shadow-md hover:scale-[1.02] active:scale-[0.98] transition-transform whitespace-nowrap"
                >
                  {primaryActionLabel}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
