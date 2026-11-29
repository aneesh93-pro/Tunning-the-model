import type { ModelSpec } from '../shared/types';

export type DeckArtworkKind =
  | 'sunset'
  | 'checker'
  | 'koi'
  | 'marble'
  | 'eyes'
  | 'woodgrain'
  | 'flame'
  | 'halftone';

export interface ModelDeckTheme {
  artwork: DeckArtworkKind;
  gradient: string;
  accentColor: string;
  labelInk: 'light' | 'dark';
  tagText: string;
}

export interface RailPoseInput {
  cardCenterX: number;
  pointerX: number | null;
  pointerVelocityX: number;
  isFlipped: boolean;
  isSelected: boolean;
  reducedMotion?: boolean;
}

export interface RailPoseOutput {
  rotateY: number;
  rotateZ: number;
  translateY: number;
  scale: number;
  zIndex: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeCardRailPose({
  cardCenterX,
  pointerX,
  pointerVelocityX,
  isFlipped,
  isSelected,
  reducedMotion = false,
}: RailPoseInput): RailPoseOutput {
  if (reducedMotion) {
    return {
      rotateY: isFlipped ? 180 : 0,
      rotateZ: 0,
      translateY: isFlipped ? -8 : isSelected ? -4 : 0,
      scale: isFlipped ? 1.04 : isSelected ? 1.02 : 1,
      zIndex: isFlipped ? 30 : isSelected ? 15 : 1,
    };
  }

  let influence = 0;
  let dx = 0;
  if (pointerX !== null && Number.isFinite(pointerX)) {
    dx = cardCenterX - pointerX;
    influence = Math.max(0, 1 - Math.abs(dx) / 260);
  }

  if (isFlipped) {
    return {
      rotateY: 180,
      rotateZ: 0,
      translateY: -14,
      scale: 1.08,
      zIndex: 35,
    };
  }

  const hoverTiltY = pointerX !== null ? clamp(-dx * 0.085, -24, 24) * influence : 0;
  const swingZ =
    pointerX !== null ? clamp(pointerVelocityX * 0.14 * influence, -8, 8) : 0;
  const liftY = isSelected
    ? -8 - 6 * influence
    : -10 * influence;
  const scale = isSelected
    ? 1.04 + 0.04 * influence
    : 1 + 0.075 * influence;
  const zIndex = Math.round(influence * 20) + (isSelected ? 15 : 1);

  return {
    rotateY: Number(hoverTiltY.toFixed(2)),
    rotateZ: Number(swingZ.toFixed(2)),
    translateY: Number(liftY.toFixed(2)),
    scale: Number(scale.toFixed(3)),
    zIndex,
  };
}

const ARTWORK_SEQUENCE: DeckArtworkKind[] = [
  'sunset',
  'checker',
  'koi',
  'marble',
  'eyes',
  'woodgrain',
  'flame',
  'halftone',
];

const ARTWORK_STYLE_MAP: Record<
  DeckArtworkKind,
  Omit<ModelDeckTheme, 'artwork' | 'tagText'>
> = {
  sunset: {
    gradient: 'linear-gradient(180deg, #EA580C 0%, #9333EA 46%, #1E1B4B 100%)',
    accentColor: '#FDBA74',
    labelInk: 'light',
  },
  checker: {
    gradient: 'linear-gradient(180deg, #18181B 0%, #3F3F46 48%, #09090B 100%)',
    accentColor: '#F4F4F5',
    labelInk: 'light',
  },
  koi: {
    gradient: 'linear-gradient(180deg, #0F172A 0%, #1D4ED8 54%, #020617 100%)',
    accentColor: '#FB923C',
    labelInk: 'light',
  },
  marble: {
    gradient: 'linear-gradient(180deg, #064E3B 0%, #0D9488 48%, #D97706 100%)',
    accentColor: '#FDE68A',
    labelInk: 'light',
  },
  eyes: {
    gradient: 'linear-gradient(180deg, #09090B 0%, #18181B 60%, #000000 100%)',
    accentColor: '#FACC15',
    labelInk: 'light',
  },
  woodgrain: {
    gradient: 'linear-gradient(180deg, #E7D2B8 0%, #D6B58D 55%, #B98E5C 100%)',
    accentColor: '#5C3D1E',
    labelInk: 'dark',
  },
  flame: {
    gradient: 'linear-gradient(180deg, #DFB889 0%, #C89153 45%, #7F1D1D 100%)',
    accentColor: '#EF4444',
    labelInk: 'light',
  },
  halftone: {
    gradient: 'linear-gradient(180deg, #E2E8F0 0%, #DBEAFE 52%, #BFDBFE 100%)',
    accentColor: '#1D4ED8',
    labelInk: 'dark',
  },
};

export function formatModelTagText(
  model: Pick<ModelSpec, 'parameterCount' | 'trainableLocally'>
): string {
  const raw = (model.parameterCount || '').trim();
  const lower = raw.toLowerCase();
  if (!raw || lower.includes('frontier')) {
    return model.trainableLocally === false ? 'API' : 'SLM';
  }
  if (lower.includes('compact')) return 'Mini';
  if (lower.includes('reason')) return 'Reason';
  if (lower.includes('hybrid')) return 'Hybrid';
  const compact = raw.split(/\s+/)[0];
  return compact.length <= 7 ? compact : compact.slice(0, 7);
}

export function getModelDeckTheme(
  model: Pick<ModelSpec, 'id' | 'parameterCount' | 'trainableLocally'>,
  index: number
): ModelDeckTheme {
  const artwork = ARTWORK_SEQUENCE[Math.abs(index) % ARTWORK_SEQUENCE.length];
  const palette = ARTWORK_STYLE_MAP[artwork];
  return {
    artwork,
    ...palette,
    tagText: formatModelTagText(model),
  };
}

export function clampRailOffset(
  offset: number,
  contentWidth: number,
  viewportWidth: number
): number {
  const maxOffset = Math.max(0, contentWidth - viewportWidth);
  return clamp(offset, 0, maxOffset);
}
