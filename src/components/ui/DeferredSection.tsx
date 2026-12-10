import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { isWithinViewportMargin, shouldActivateOnMount } from '@/utils/deferredSection';

interface DeferredSectionProps {
  children: ReactNode;
  fallback?: ReactNode;
  rootMargin?: string;
  preloadMarginPx?: number;
  eager?: boolean;
  minHeightClass?: string;
}

function DefaultSkeleton({ minHeightClass }: { minHeightClass: string }) {
  return (
    <div
      className={`${minHeightClass} rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-white/60 dark:bg-[#11141C]/60 animate-pulse`}
      aria-hidden="true"
    />
  );
}

export function DeferredSection({
  children,
  fallback,
  rootMargin = '320px 0px',
  preloadMarginPx = 320,
  eager = false,
  minHeightClass = 'h-72',
}: DeferredSectionProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [activated, setActivated] = useState<boolean>(() =>
    shouldActivateOnMount(typeof IntersectionObserver !== 'undefined', eager)
  );

  useEffect(() => {
    if (activated) return undefined;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setActivated(true);
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight || 900;
    if (isWithinViewportMargin(rect.top, rect.bottom, vh, preloadMarginPx)) {
      setActivated(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActivated(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.01 }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, [activated, preloadMarginPx, rootMargin]);

  const placeholder = fallback ?? <DefaultSkeleton minHeightClass={minHeightClass} />;

  if (!activated) {
    return (
      <div ref={hostRef} className="w-full">
        {placeholder}
      </div>
    );
  }

  return <Suspense fallback={placeholder}>{children}</Suspense>;
}
