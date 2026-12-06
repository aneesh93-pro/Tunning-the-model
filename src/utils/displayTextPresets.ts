export type DisplayTextVariant =
  | 'hero-brand'
  | 'hero-subtitle'
  | 'section-heading'
  | 'repo-tag';

export interface DisplayTextPresetOptions {
  isDark: boolean;
  reducedMotion: boolean;
  accentColor?: string;
}

export interface BlurPresetConfig {
  primitive: 'blur';
  renderStatic: boolean;
  animateBy: 'letters' | 'words';
  effect: 'zoom' | 'blur' | 'focus' | 'tilt' | 'drift';
  direction: 'top' | 'bottom' | 'left' | 'right';
  delay: number;
  stepDuration: number;
  blur: number;
  distance: number;
  trigger: 'load' | 'view' | 'hover' | 'click';
  color: string;
}

export interface ShinyPresetConfig {
  primitive: 'shiny';
  renderStatic: boolean;
  trigger: 'loop' | 'view' | 'hover';
  disabled: boolean;
  speed: number;
  delay: number;
  color: string;
  shineColor: string;
}

export interface DecryptPresetConfig {
  primitive: 'decrypt';
  renderStatic: boolean;
  animateOn: 'hover' | 'view' | 'inViewHover' | 'click';
  maxIterations: number;
  speed: number;
  scrambleColor: string;
}

export type DisplayTextConfig =
  | BlurPresetConfig
  | ShinyPresetConfig
  | DecryptPresetConfig;

export function resolveDisplayTextConfig(
  variant: DisplayTextVariant,
  { isDark, reducedMotion, accentColor }: DisplayTextPresetOptions
): DisplayTextConfig {
  switch (variant) {
    case 'hero-brand':
      return {
        primitive: 'blur',
        renderStatic: reducedMotion,
        animateBy: 'letters',
        effect: 'zoom',
        direction: 'bottom',
        delay: 42,
        stepDuration: 0.34,
        blur: 8,
        distance: 24,
        trigger: 'load',
        color: isDark ? '#F8FAFC' : '#0F172A',
      };
    case 'hero-subtitle':
      return {
        primitive: 'shiny',
        renderStatic: reducedMotion,
        trigger: reducedMotion ? 'view' : 'loop',
        disabled: reducedMotion,
        speed: 2.8,
        delay: 0.8,
        color: isDark ? '#60A5FA' : '#1D4ED8',
        shineColor: isDark ? '#BAE6FD' : '#3B82F6',
      };
    case 'repo-tag':
      return {
        primitive: 'decrypt',
        renderStatic: reducedMotion,
        animateOn: 'hover',
        maxIterations: 8,
        speed: 28,
        scrambleColor: accentColor ?? (isDark ? '#38BDF8' : '#0284C7'),
      };
    case 'section-heading':
    default:
      return {
        primitive: 'decrypt',
        renderStatic: reducedMotion,
        animateOn: 'hover',
        maxIterations: 8,
        speed: 28,
        scrambleColor: accentColor ?? (isDark ? '#60A5FA' : '#3B82F6'),
      };
  }
}
