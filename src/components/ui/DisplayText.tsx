import { Suspense, useEffect, useState } from 'react';
import { useIsDark } from '@/lib/useDarkMode';
import {
  resolveDisplayTextConfig,
  type DisplayTextVariant,
} from '@/utils/displayTextPresets';
import { lazyWithRetry } from '@/utils/lazyWithRetry';

const LazyBlurText = lazyWithRetry(() => import('../reactbits/BlurText'));
const LazyShinyText = lazyWithRetry(() => import('../reactbits/ShinyText'));
const LazyDecryptedText = lazyWithRetry(() => import('../reactbits/DecryptedText'));

export interface DisplayTextProps {
  text: string;
  variant?: DisplayTextVariant;
  theme?: 'dark' | 'light';
  accentColor?: string;
  className?: string;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function DisplayText({
  text,
  variant = 'section-heading',
  theme,
  accentColor,
  className = '',
}: DisplayTextProps) {
  const systemIsDark = useIsDark();
  const isDark = theme ? theme === 'dark' : systemIsDark;
  const reducedMotion = usePrefersReducedMotion();

  const config = resolveDisplayTextConfig(variant, {
    isDark,
    reducedMotion,
    accentColor,
  });

  const fallbackColor =
    config.primitive === 'blur' || config.primitive === 'shiny'
      ? config.color
      : undefined;

  const fallbackNode = (
    <span
      className={className}
      style={fallbackColor ? { color: fallbackColor } : undefined}
    >
      {text}
    </span>
  );

  if (config.renderStatic) {
    return fallbackNode;
  }

  if (config.primitive === 'blur') {
    return (
      <Suspense fallback={fallbackNode}>
        <LazyBlurText
          text={text}
          animateBy={config.animateBy}
          effect={config.effect}
          direction={config.direction}
          delay={config.delay}
          stepDuration={config.stepDuration}
          blur={config.blur}
          distance={config.distance}
          trigger={config.trigger}
          color={config.color}
          className={className}
        />
      </Suspense>
    );
  }

  if (config.primitive === 'shiny') {
    return (
      <Suspense fallback={fallbackNode}>
        <LazyShinyText
          text={text}
          trigger={config.trigger}
          disabled={config.disabled}
          speed={config.speed}
          delay={config.delay}
          color={config.color}
          shineColor={config.shineColor}
          className={className}
        />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={fallbackNode}>
      <LazyDecryptedText
        text={text}
        animateOn={config.animateOn}
        maxIterations={config.maxIterations}
        speed={config.speed}
        scrambleColor={config.scrambleColor}
        className={className}
      />
    </Suspense>
  );
}

export default DisplayText;
