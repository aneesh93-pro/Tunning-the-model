'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  computeSplitGapFontSizeExpr,
  computeSplitGapPointerNorm,
  computeSplitGapThemeTokens,
  stepSplitGapTilt,
} from '@/utils/splitGapHeroMath';

export type SplitGapHeroProps = {
  brand?: string;
  links?: { label: string; href: string }[];
  eyebrow?: string;
  left?: string;
  right?: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  /** Transparent PNG/WebP/SVG cut-out of the product, tall rather than wide works best. */
  product?: string;
  productAlt?: string;
  /** Sky colours, top to horizon. */
  sky?: [string, string, string];
  field?: string;
  ink?: string;
  height?: string | number;
  className?: string;
  /** Explicit surface tone; defaults to watching the document dark class. */
  tone?: 'light' | 'dark';
  /** Show the built-in floating nav bar (disable when embedded inside an app shell). */
  showNav?: boolean;
  /** Semantic heading level so embedded sections don't duplicate page h1. */
  headingLevel?: 'h1' | 'h2';
  /** Aspect ratio (width / height) of the centerpiece cutout asset. */
  aspectRatio?: number;
  onCtaClick?: () => void;
  onLinkClick?: (href: string) => void;
};

const CLOUDS = [
  { top: '9%', left: '8%', w: '40cqw', h: '16cqh', op: 0.72, dur: '68s', delay: '-14s' },
  { top: '16%', left: '54%', w: '36cqw', h: '14cqh', op: 0.56, dur: '82s', delay: '-48s' },
  { top: '26%', left: '24%', w: '46cqw', h: '16cqh', op: 0.48, dur: '96s', delay: '-26s' },
  { top: '12%', left: '78%', w: '28cqw', h: '12cqh', op: 0.52, dur: '74s', delay: '-59s' },
];

const DEFAULT_LINKS = [
  { label: 'Datasets', href: '#datasets' },
  { label: 'Studio', href: '#studio' },
  { label: 'Evaluation', href: '#evaluation' },
];

export function SplitGapHero({
  brand = 'MiniMind AI',
  links = DEFAULT_LINKS,
  eyebrow = 'LoRA · 4-Bit NF4 QLoRA Studio',
  left = 'Train compact.',
  right = 'Verify outputs.',
  body = 'Customize SmolLM2, Qwen2.5, and Phi-3.5 adapters on CPU or GPU, audit outputs with structured verification, and export standalone PEFT weights.',
  ctaLabel = 'Launch Studio',
  ctaHref = '#studio',
  product = '/minimind-slm-blade.svg',
  productAlt = 'MiniMind AI SLM LoRA Compute Blade',
  sky,
  field,
  ink,
  height = '100svh',
  className = '',
  tone,
  showNav = true,
  headingLevel = 'h1',
  aspectRatio = 0.634,
  onCtaClick,
  onLinkClick,
}: SplitGapHeroProps) {
  const rootRef = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  const [observedDark, setObservedDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  useEffect(() => {
    if (tone !== undefined || typeof document === 'undefined') return;
    const sync = () => setObservedDark(document.documentElement.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, [tone]);

  const isDark = tone ? tone === 'dark' : observedDark;
  const resolvedTone = isDark ? 'dark' : 'light';

  const tokens = useMemo(
    () => computeSplitGapThemeTokens(isDark, sky, field, ink),
    [isDark, sky, field, ink]
  );

  const fontSizeExpr = useMemo(
    () => computeSplitGapFontSizeExpr(left, right, aspectRatio),
    [left, right, aspectRatio]
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      setShown(true);
    } else {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 0;
      const visibleHeight = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
      if (rect.height > 0 && visibleHeight / rect.height >= 0.05) {
        setShown(true);
      } else {
        const io = new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              setShown(true);
              io.disconnect();
            }
          },
          { threshold: 0.05 }
        );
        io.observe(el);
        if (reduceMotion) io.disconnect();
      }
    }

    if (reduceMotion) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;

    const tick = () => {
      const next = stepSplitGapTilt(cx, cy, tx, ty, 0.07);
      cx = next.x;
      cy = next.y;
      el.style.setProperty('--sgh-px', cx.toFixed(4));
      el.style.setProperty('--sgh-py', cy.toFixed(4));
      if (!next.settled) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const norm = computeSplitGapPointerNorm(e.clientX, e.clientY, r);
      tx = norm.tx;
      ty = norm.ty;
      kick();
    };

    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const delay = (d: string) => ({ '--d': d }) as CSSProperties;

  const style = {
    height: typeof height === 'number' ? `${height}px` : height,
    '--sgh-field': tokens.field,
    '--sgh-ink': tokens.ink,
    '--sgh-eyebrow': isDark ? 'rgba(226, 232, 240, 0.88)' : 'rgba(15, 23, 42, 0.82)',
    '--sgh-muted': isDark ? 'rgba(203, 213, 225, 0.82)' : 'rgba(15, 23, 42, 0.72)',
    '--sgh-s1': tokens.sky[0],
    '--sgh-s2': tokens.sky[1],
    '--sgh-s3': tokens.sky[2],
    '--sgh-ph': 'min(42cqh, 34cqw)',
    '--sgh-ar': String(aspectRatio),
    '--sgh-gap': 'clamp(14px, 2.4cqw, 40px)',
    '--sgh-fs': fontSizeExpr,
    '--sgh-px': '0',
    '--sgh-py': '0',
  } as CSSProperties;

  const inCls = shown ? 'sgh-in' : '';
  const dropCls = shown ? 'sgh-drop' : '';
  const fadeCls = shown ? 'sgh-fade' : '';
  const HeadingTag = headingLevel;

  return (
    <section
      ref={rootRef}
      data-slot="split-gap-hero"
      data-tone={resolvedTone}
      data-shown={shown ? 'true' : 'false'}
      className={`sgh-root ${className}`.trim()}
      style={style}
      aria-label={`${left} ${right}`}
    >
      <div className="sgh-sky" aria-hidden="true">
        {CLOUDS.map((c, i) => (
          <div
            key={i}
            className="sgh-cloud"
            style={{
              top: c.top,
              left: c.left,
              width: c.w,
              height: c.h,
              opacity: c.op,
              animationDuration: c.dur,
              animationDelay: c.delay,
            }}
          />
        ))}
      </div>

      <div className="sgh-field" aria-hidden="true" />

      {showNav && (
        <nav className={`sgh-nav ${fadeCls}`} style={delay('0.1s')} aria-label="Showcase links">
          <a
            className="sgh-brand"
            href="#top"
            onClick={
              onLinkClick
                ? (e) => {
                    e.preventDefault();
                    onLinkClick('#top');
                  }
                : undefined
            }
          >
            {brand}
          </a>
          <div className="sgh-links">
            {links.map((l) =>
              onLinkClick ? (
                <button key={l.label} type="button" onClick={() => onLinkClick(l.href)}>
                  {l.label}
                </button>
              ) : (
                <a key={l.label} href={l.href}>
                  {l.label}
                </a>
              )
            )}
          </div>
        </nav>
      )}

      {eyebrow && (
        <p className={`sgh-eyebrow ${inCls}`} style={delay('0.55s')}>
          {eyebrow}
        </p>
      )}

      <HeadingTag className="sgh-row">
        <span className="sgh-half sgh-l">
          <span className={inCls} style={delay('0.7s')}>
            {left}
          </span>
        </span>

        <span className="sgh-prod">
          <span className={dropCls} style={delay('0.3s')}>
            <span className="sgh-shadow" aria-hidden="true" />
            <span className="sgh-float">
              <span className="sgh-tilt">
                <img src={product} alt={productAlt} />
                <span
                  className="sgh-glint"
                  aria-hidden="true"
                  style={{
                    WebkitMaskImage: `url(${product})`,
                    maskImage: `url(${product})`,
                  }}
                />
              </span>
            </span>
          </span>
        </span>

        <span className="sgh-half sgh-r">
          <span className={inCls} style={delay('0.85s')}>
            {right}
          </span>
        </span>
      </HeadingTag>

      <div className="sgh-copy">
        <p className={inCls} style={delay('1.05s')}>
          {body}
        </p>
        {onCtaClick ? (
          <button
            type="button"
            className={`sgh-cta ${inCls}`}
            style={delay('1.22s')}
            onClick={onCtaClick}
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        ) : (
          <a className={`sgh-cta ${inCls}`} style={delay('1.22s')} href={ctaHref}>
            <span>{ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}

export default SplitGapHero;
