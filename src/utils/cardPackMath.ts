import { getModelById } from '@/ml/modelCatalog';
import type { ModelSpec } from '@/shared/types';

export type PackCard = {
  src: string;
  alt: string;
  name: string;
  no: string;
  rare?: boolean;
  tone?: string;
  modelId?: string;
  subtitle?: string;
};

export type Pack = {
  name: string;
  color: string;
  cards: PackCard[];
};

export const CARD_PACK_SLICES = 40;
export const CARD_PACK_STRIP_SHARE = 0.15;
export const CARD_PACK_BODY_SHARE = 0.13;

export interface RagPoint {
  x: number;
  y: number;
}

export interface SliceCylinderPose {
  active: boolean;
  x: number;
  y: number;
  z: number;
  leanK: number;
  theta: number;
  frontShadeOpacity: number;
  backShadeOpacity: number;
}

export interface CardDealSpot {
  x: number;
  y: number;
  r: number;
}

export interface CardWaveGoal {
  lift: number;
  tx: number;
  ty: number;
}

function deterministicNoise(i: number): number {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function generateRagPoints(steps = 80): RagPoint[] {
  const safeSteps = Math.max(8, Math.floor(steps));
  return Array.from({ length: safeSteps + 1 }, (_, i) => {
    const t = i / safeSteps;
    const y = 0.925 + Math.sin(t * 9.3 + 1.2) * 0.025 + (deterministicNoise(i) - 0.5) * 0.06;
    return {
      x: t * 100,
      y: Math.min(0.985, Math.max(0.875, y)),
    };
  });
}

function pct(n: number): string {
  return `${n.toFixed(3)}%`;
}

export function buildStripClipPolygon(rag: RagPoint[] = generateRagPoints()): string {
  const pts: string[] = [];
  for (let i = 0; i <= 28; i++) {
    pts.push(`${pct((i / 28) * 100)} ${i % 2 ? '20%' : '0%'}`);
  }
  for (let i = rag.length - 1; i >= 0; i--) {
    pts.push(`${pct(rag[i].x)} ${pct(rag[i].y * 100)}`);
  }
  return `polygon(${pts.join(',')})`;
}

export function buildBodyClipPolygon(
  rag: RagPoint[] = generateRagPoints(),
  stripShare = CARD_PACK_STRIP_SHARE,
  bodyShare = CARD_PACK_BODY_SHARE
): string {
  const pts = rag.map(
    (p) => `${pct(p.x)} ${pct(((p.y * stripShare - bodyShare) / (1 - bodyShare)) * 100)}`
  );
  for (let i = 28; i >= 0; i--) {
    pts.push(`${pct((i / 28) * 100)} ${i % 2 ? '96.3%' : '100%'}`);
  }
  return `polygon(${pts.join(',')})`;
}

export function buildRagLinePoints(rag: RagPoint[] = generateRagPoints()): string {
  return rag.map((p) => `${p.x.toFixed(2)},${(p.y * 100).toFixed(2)}`).join(' ');
}

export function computeSliceCylinderTransform(
  midX: number,
  frontX: number,
  radiusPx: number,
  liftPx: number,
  leanRad: number
): SliceCylinderPose {
  const s = frontX - midX;
  if (s <= 0 || radiusPx <= 0) {
    return {
      active: false,
      x: midX,
      y: 0,
      z: 0,
      leanK: 0,
      theta: 0,
      frontShadeOpacity: 0,
      backShadeOpacity: 0,
    };
  }
  const theta = Math.min(Math.PI, s / radiusPx);
  const leanK = theta / Math.PI;
  let x: number;
  let y: number;
  let z: number;

  if (s < Math.PI * radiusPx) {
    x = frontX - radiusPx * Math.sin(theta);
    y = -liftPx * leanK;
    z = radiusPx * (1 - Math.cos(theta));
  } else {
    const d = s - Math.PI * radiusPx;
    x = frontX + d * Math.cos(leanRad);
    y = -liftPx - d * Math.sin(leanRad);
    z = 2 * radiusPx;
  }

  return {
    active: true,
    x,
    y,
    z,
    leanK,
    theta,
    frontShadeOpacity: 0.5 * Math.sin(theta / 2) ** 2,
    backShadeOpacity: 0.45 * Math.cos(theta / 2) ** 2,
  };
}

export function doesCardRowFit(count: number, stageWidth: number, cardWidth: number): boolean {
  if (count <= 1) return true;
  const gap = Math.min(24, stageWidth * 0.018);
  return count * cardWidth + (count - 1) * gap <= stageWidth * 0.92;
}

export function computeCardDealSpot(
  index: number,
  total: number,
  stageWidth: number,
  cardWidth: number,
  asRow: boolean
): CardDealSpot {
  const mid = (total - 1) / 2;
  if (asRow) {
    const gap = Math.min(24, stageWidth * 0.018);
    return {
      x: (index - mid) * (cardWidth + gap),
      y: 8,
      r: (index - mid) * 1.2,
    };
  }
  const step = Math.min(
    cardWidth * 0.62,
    Math.max(cardWidth * 0.28, (stageWidth * 0.88 - cardWidth) / Math.max(1, total - 1))
  );
  return {
    x: (index - mid) * step,
    y: Math.abs(index - mid) ** 2 * 6 + 6,
    r: (index - mid) * 5.5,
  };
}

export function computeCardWaveGoal(
  pointerX: number,
  pointerY: number,
  rect: { left: number; top: number; width: number; height: number },
  cardWidth: number,
  isHit: boolean,
  isNear: boolean,
  reducedMotion: boolean
): CardWaveGoal {
  const w = Math.max(1, cardWidth);
  const rw = Math.max(1, rect.width);
  const rh = Math.max(1, rect.height);
  const d = (pointerX - (rect.left + rw / 2)) / (w * 0.85);
  return {
    lift: isNear && !reducedMotion ? 16 * Math.exp(-d * d) : isNear && isHit ? 10 : 0,
    tx: (isHit && !reducedMotion ? ((pointerY - rect.top) / rh - 0.5) * -12 : 0) || 0,
    ty: (isHit && !reducedMotion ? ((pointerX - rect.left) / rw - 0.5) * 14 : 0) || 0,
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildModelCardArtDataUrl(
  spec: Pick<
    ModelSpec,
    'id' | 'name' | 'architecture' | 'parameterCount' | 'numLayers' | 'hiddenSize' | 'aiTool'
  >,
  accentHex: string,
  secondaryHex: string,
  rare = false
): string {
  const rings = Math.min(6, Math.max(3, Math.round((spec.numLayers || 24) / 16)));
  const archLabel = escapeXml((spec.architecture || 'transformer').toUpperCase());
  const paramLabel = escapeXml((spec.parameterCount || 'SLM').replace(/\s*\([^)]*\)/, ''));
  const toolLabel = escapeXml(spec.aiTool || 'Open SLM');

  const circleMarkup = Array.from({ length: rings }, (_, idx) => {
    const r = 34 + idx * 17;
    const dash = idx % 2 === 0 ? '4 5' : 'none';
    const op = (0.72 - idx * 0.09).toFixed(2);
    return `<circle cx="180" cy="170" r="${r}" fill="none" stroke="${
      idx % 2 === 0 ? accentHex : secondaryHex
    }" stroke-width="${idx === 0 ? 2.2 : 1.3}" stroke-dasharray="${dash}" opacity="${op}"/>`;
  }).join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 380" width="360" height="380">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0B1120"/>
      <stop offset="55%" stop-color="#111C35"/>
      <stop offset="100%" stop-color="#070B14"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="${accentHex}" stop-opacity="${rare ? '0.62' : '0.42'}"/>
      <stop offset="55%" stop-color="${secondaryHex}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#0B1120" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="core" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="50%" stop-color="${accentHex}"/>
      <stop offset="100%" stop-color="${secondaryHex}"/>
    </linearGradient>
  </defs>
  <rect width="360" height="380" rx="16" fill="url(#bg)"/>
  <g opacity="0.16" stroke="#94A3B8" stroke-width="0.7">
    <path d="M0 64H360M0 128H360M0 192H360M0 256H360M0 320H360M60 0V380M120 0V380M180 0V380M240 0V380M300 0V380"/>
  </g>
  <rect width="360" height="380" rx="16" fill="url(#glow)"/>
  ${circleMarkup}
  <polygon points="180,118 225,144 225,196 180,222 135,196 135,144" fill="none" stroke="url(#core)" stroke-width="2.4"/>
  <polygon points="180,136 209,153 209,187 180,204 151,187 151,153" fill="url(#core)" fill-opacity="0.22" stroke="#E2E8F0" stroke-width="1.2"/>
  <circle cx="180" cy="170" r="11" fill="#F8FAFC"/>
  <circle cx="180" cy="170" r="5" fill="${accentHex}"/>
  <g fill="#E2E8F0" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13">
    <rect x="22" y="22" width="124" height="24" rx="6" fill="rgba(15,23,42,0.72)" stroke="${accentHex}" stroke-opacity="0.55"/>
    <text x="34" y="38" fill="#F8FAFC" font-weight="700">${archLabel}</text>
    <text x="338" y="38" text-anchor="end" fill="#93C5FD" font-weight="600">${toolLabel}</text>
  </g>
  <g font-family="ui-monospace, SFMono-Regular, Menlo, monospace">
    <rect x="22" y="294" width="316" height="62" rx="10" fill="rgba(15,23,42,0.78)" stroke="rgba(148,163,184,0.28)"/>
    <text x="38" y="320" fill="#94A3B8" font-size="11">PARAMETERS · LAYERS</text>
    <text x="38" y="343" fill="#F8FAFC" font-size="16" font-weight="700">${paramLabel} · ${spec.numLayers}L</text>
    <text x="322" y="343" text-anchor="end" fill="${rare ? '#FDE047' : '#93C5FD'}" font-size="13" font-weight="700">${
      rare ? 'RARE HOLO' : `d=${spec.hiddenSize}`
    }</text>
  </g>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

interface CuratedCardBlueprint {
  modelId: string;
  displayName: string;
  no: string;
  tone: string;
  accent: string;
  secondary: string;
  rare?: boolean;
}

function makePackCard(bp: CuratedCardBlueprint): PackCard {
  const spec = getModelById(bp.modelId) ?? {
    id: bp.modelId,
    name: bp.displayName,
    architecture: 'qwen2' as const,
    parameterCount: 'SLM',
    numLayers: 24,
    hiddenSize: 1024,
    aiTool: 'Open SLM' as const,
  };
  return {
    modelId: spec.id,
    name: bp.displayName,
    no: bp.no,
    tone: bp.tone,
    rare: bp.rare,
    alt: `${spec.name} — ${spec.parameterCount} ${spec.architecture} architecture card`,
    subtitle: `${spec.parameterCount} · ${spec.architecture}`,
    src: buildModelCardArtDataUrl(spec, bp.accent, bp.secondary, Boolean(bp.rare)),
  };
}

export function buildCuratedModelPacks(): Pack[] {
  return [
    {
      name: 'Edge SLM',
      color: 'linear-gradient(160deg, #60a5fa, #2563eb 55%, #1e3a8a)',
      cards: [
        makePackCard({
          modelId: 'smollm2-360m-instruct',
          displayName: 'SmolLM2',
          no: '360M',
          tone: '#e8f1ff',
          accent: '#3b82f6',
          secondary: '#38bdf8',
        }),
        makePackCard({
          modelId: 'qwen2.5-0.5b-instruct',
          displayName: 'Qwen2.5',
          no: '0.5B',
          tone: '#eef2ff',
          accent: '#6366f1',
          secondary: '#60a5fa',
        }),
        makePackCard({
          modelId: 'llama-3.2-1b-instruct',
          displayName: 'Llama 3.2',
          no: '1.2B',
          tone: '#ecfeff',
          accent: '#06b6d4',
          secondary: '#3b82f6',
        }),
        makePackCard({
          modelId: 'gemma-2-2b-it',
          displayName: 'Gemma 2',
          no: '2.6B',
          tone: '#f0f9ff',
          accent: '#0ea5e9',
          secondary: '#818cf8',
        }),
        makePackCard({
          modelId: 'phi-3.5-mini-instruct',
          displayName: 'Phi-3.5 Mini',
          no: '3.8B',
          tone: '#f3e8ff',
          accent: '#a855f7',
          secondary: '#38bdf8',
          rare: true,
        }),
      ],
    },
    {
      name: 'Frontier AI',
      color: 'linear-gradient(160deg, #a78bfa, #6366f1 55%, #312e81)',
      cards: [
        makePackCard({
          modelId: 'gpt-4o-mini',
          displayName: 'GPT-4o mini',
          no: '128K',
          tone: '#ecfdf5',
          accent: '#10b981',
          secondary: '#38bdf8',
        }),
        makePackCard({
          modelId: 'gemini-2.5-flash',
          displayName: 'Gemini 2.5',
          no: '1M ctx',
          tone: '#eff6ff',
          accent: '#3b82f6',
          secondary: '#8b5cf6',
        }),
        makePackCard({
          modelId: 'claude-3.5-sonnet',
          displayName: 'Claude 3.5',
          no: '200K',
          tone: '#fff7ed',
          accent: '#f97316',
          secondary: '#ec4899',
        }),
        makePackCard({
          modelId: 'mistral-7b-instruct-v0.3',
          displayName: 'Mistral 7B',
          no: '7.2B',
          tone: '#f0fdfa',
          accent: '#14b8a6',
          secondary: '#6366f1',
        }),
        makePackCard({
          modelId: 'deepseek-v3',
          displayName: 'DeepSeek-V3',
          no: 'MoE',
          tone: '#fae8ff',
          accent: '#ec4899',
          secondary: '#8b5cf6',
          rare: true,
        }),
      ],
    },
  ];
}
