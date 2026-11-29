'use client';

import * as React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export type LiquidGlassLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type LiquidGlassLogoVariant = 'tile' | 'on-sheet' | 'bare';

export interface LiquidGlassLogoProps {
  size?: LiquidGlassLogoSize;
  variant?: LiquidGlassLogoVariant;
  theme?: 'dark' | 'light';
  interactive?: boolean;
  revealDelay?: number;
  className?: string;
}

const SIZE_MAP: Record<LiquidGlassLogoSize, { box: string; radius: string; icon: string }> = {
  xs: { box: 'w-7 h-7', radius: 'rounded-lg', icon: 'w-4 h-4' },
  sm: { box: 'w-10 h-10', radius: 'rounded-xl', icon: 'w-6 h-6' },
  md: { box: 'w-12 h-12', radius: 'rounded-2xl', icon: 'w-7 h-7' },
  lg: { box: 'w-14 h-14', radius: 'rounded-2xl', icon: 'w-8 h-8' },
  xl: { box: 'w-18 h-18 sm:w-20 sm:h-20', radius: 'rounded-[22px]', icon: 'w-11 h-11 sm:w-12 sm:h-12' },
};

/**
 * LiquidGlassLogo — MiniMind AI neural emblem framed in an animated
 * refractive liquid-glass capsule with stroke-draw reveal & specular sheen sweep.
 */
export function LiquidGlassLogo({
  size = 'sm',
  variant = 'tile',
  theme,
  interactive = true,
  revealDelay = 0,
  className,
}: LiquidGlassLogoProps) {
  const rawId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const filterId = `lg-logo-refract-${rawId}`;
  const gradCoreId = `lg-logo-core-${rawId}`;
  const gradRingAId = `lg-logo-ringA-${rawId}`;
  const gradRingBId = `lg-logo-ringB-${rawId}`;

  const [hovered, setHovered] = React.useState(false);
  const [replayCount, setReplayCount] = React.useState(0);
  const dims = SIZE_MAP[size];

  const isOnSheet = variant === 'on-sheet';
  const isBare = variant === 'bare';
  const isDark = theme === 'dark';

  const containerSurface = isBare
    ? ''
    : isOnSheet
    ? 'border border-white/60 bg-gradient-to-br from-[#091C47]/78 via-[#102E6B]/62 to-[#061233]/85 shadow-[0_10px_26px_rgba(6,24,68,0.42),inset_0_1px_1.5px_rgba(255,255,255,0.85),inset_0_-2px_6px_rgba(56,189,248,0.28)]'
    : cn(
        'border shadow-[0_8px_22px_rgba(15,23,42,0.14),inset_0_1px_1.5px_rgba(255,255,255,0.92),inset_0_-2px_6px_rgba(37,99,235,0.20)]',
        isDark === true
          ? 'border-white/25 bg-gradient-to-br from-white/[0.18] via-blue-500/[0.14] to-slate-950/80'
          : isDark === false
          ? 'border-blue-500/25 bg-gradient-to-br from-white/95 via-blue-50/85 to-slate-100/90'
          : 'border-blue-500/25 dark:border-white/25 bg-gradient-to-br from-white/95 via-blue-50/85 to-slate-100/90 dark:from-white/[0.18] dark:via-blue-500/[0.14] dark:to-slate-950/80'
      );

  const strokePrimary = isOnSheet ? '#60A5FA' : '#3B82F6';
  const strokeSecondary = isOnSheet ? '#38BDF8' : '#06B6D4';
  const strokeHalo = isOnSheet
    ? '#F8FAFC'
    : isDark === true
    ? '#E2E8F0'
    : isDark === false
    ? '#1E293B'
    : 'currentColor';

  const handleMouseEnter = () => {
    if (!interactive) return;
    setHovered(true);
    setReplayCount((c) => c + 1);
  };

  const handleMouseLeave = () => {
    if (!interactive) return;
    setHovered(false);
  };

  return (
    <motion.span
      data-testid="liquid-glass-logo"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, scale: 0.84 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.55, delay: revealDelay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={interactive ? { scale: 1.05 } : undefined}
      whileTap={interactive ? { scale: 0.96 } : undefined}
      className={cn(
        'group relative inline-flex items-center justify-center overflow-hidden select-none isolate',
        dims.box,
        dims.radius,
        containerSurface,
        className
      )}
    >
      {/* Hidden SVG refraction filter & emblem gradients */}
      <svg className="hidden" aria-hidden="true">
        <defs>
          <filter
            id={filterId}
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.065 0.065"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation="1.6" result="softNoise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="softNoise"
              scale="18"
              xChannelSelector="R"
              yChannelSelector="B"
              result="displaced"
            />
            <feGaussianBlur in="displaced" stdDeviation="0.8" />
          </filter>
        </defs>
      </svg>

      {/* Refractive backdrop layer */}
      {!isBare && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
            style={{ backdropFilter: `url("#${filterId}") blur(12px) saturate(1.45)` }}
          />
          {/* Top meniscus caustic glass highlight */}
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-1 top-0.5 h-[40%] rounded-t-[inherit] rounded-b-full',
              isOnSheet
                ? 'bg-gradient-to-b from-white/35 via-white/10 to-transparent'
                : 'bg-gradient-to-b from-white/75 via-white/20 to-transparent dark:from-white/30 dark:via-white/8'
            )}
          />
          {/* Ambient radial caustic glow behind neural core */}
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-500',
              isOnSheet
                ? 'bg-[radial-gradient(circle_at_50%_58%,rgba(56,189,248,0.28),transparent_70%)]'
                : 'bg-[radial-gradient(circle_at_50%_58%,rgba(59,130,246,0.26),rgba(6,182,212,0.12)_48%,transparent_72%)]',
              hovered ? 'opacity-100' : 'opacity-80'
            )}
          />
          {/* Liquid Glass Specular Sheen Sweep Reveal */}
          <motion.span
            key={`sheen-${replayCount}`}
            aria-hidden="true"
            initial={{ x: '-140%', opacity: 0 }}
            animate={{ x: '210%', opacity: [0, 0.78, 0.55, 0] }}
            transition={{
              duration: 1.05,
              delay: replayCount === 0 ? revealDelay + 0.18 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="pointer-events-none absolute -inset-y-2 left-0 w-[55%] -skew-x-20 bg-gradient-to-r from-transparent via-white/75 to-transparent mix-blend-overlay"
          />
        </>
      )}

      {/* Animated MiniMind Neural Emblem */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={cn(
          'relative z-10 overflow-visible',
          dims.icon,
          !isOnSheet && isDark === undefined && 'text-slate-800 dark:text-slate-100'
        )}
      >
        <defs>
          <linearGradient id={gradCoreId} x1="22" y1="18" x2="42" y2="39" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isOnSheet ? '#93C5FD' : '#60A5FA'} />
            <stop offset="55%" stopColor={isOnSheet ? '#6366F1' : '#6366F1'} />
            <stop offset="100%" stopColor={isOnSheet ? '#22D3EE' : '#06B6D4'} />
          </linearGradient>
          <linearGradient id={gradRingAId} x1="12" y1="22" x2="52" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={strokePrimary} />
            <stop offset="100%" stopColor={strokeSecondary} />
          </linearGradient>
          <linearGradient id={gradRingBId} x1="50" y1="22" x2="14" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={strokeSecondary} />
            <stop offset="100%" stopColor={isOnSheet ? '#E0F2FE' : '#818CF8'} />
          </linearGradient>
        </defs>

        {/* Frozen base W0 pedestal */}
        <motion.rect
          x="14"
          y="46"
          width="36"
          height="7"
          rx="3"
          fill={isOnSheet ? 'rgba(15,23,42,0.72)' : isDark ? 'rgba(30,41,59,0.78)' : 'rgba(226,232,240,0.9)'}
          stroke={strokePrimary}
          strokeWidth="2.1"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: revealDelay + 0.1 }}
        />

        {/* LoRA Adapter Ring A — draws along ellipse path */}
        <motion.ellipse
          cx="32"
          cy="30"
          rx="20.5"
          ry="9"
          transform="rotate(-24 32 30)"
          stroke={`url(#${gradRingAId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.72, delay: revealDelay + 0.08, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* LoRA Adapter Ring B */}
        <motion.ellipse
          cx="32"
          cy="30"
          rx="17.5"
          ry="8"
          transform="rotate(24 32 30)"
          stroke={`url(#${gradRingBId})`}
          strokeWidth="2.8"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.72, delay: revealDelay + 0.16, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Verification Halo Crown */}
        <motion.ellipse
          cx="32"
          cy="13.5"
          rx="11"
          ry="3.4"
          stroke={strokeHalo}
          strokeOpacity="0.88"
          strokeWidth="2"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.92 }}
          transition={{ duration: 0.55, delay: revealDelay + 0.26, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* NF4 Central Neural Core */}
        <motion.polygon
          points="32,19 40.5,25.5 37.3,36 26.7,36 23.5,25.5"
          fill={`url(#${gradCoreId})`}
          stroke={isOnSheet ? '#FFFFFF' : '#DBEAFE'}
          strokeWidth="1.6"
          initial={{ scale: 0.35, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18, delay: revealDelay + 0.2 }}
          style={{ transformOrigin: '32px 29px' }}
        />

        {/* Satellite Pipeline Nodes */}
        <motion.circle
          cx="14.5"
          cy="24"
          r="2.8"
          fill={isOnSheet ? '#FFFFFF' : '#38BDF8'}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 16, delay: revealDelay + 0.32 }}
          style={{ transformOrigin: '14.5px 24px' }}
        />
        <motion.circle
          cx="49.5"
          cy="24"
          r="2.8"
          fill={isOnSheet ? '#BAE6FD' : '#10B981'}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 16, delay: revealDelay + 0.38 }}
          style={{ transformOrigin: '49.5px 24px' }}
        />
        <motion.circle
          cx="32"
          cy="41"
          r="2.6"
          fill={isOnSheet ? '#FFFFFF' : '#A78BFA'}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 16, delay: revealDelay + 0.44 }}
          style={{ transformOrigin: '32px 41px' }}
        />
      </svg>
    </motion.span>
  );
}
