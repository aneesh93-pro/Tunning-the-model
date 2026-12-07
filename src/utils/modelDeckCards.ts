import type { SkateDeck } from '@/components/ui/skate-deck-rail';
import type { ModelSpec } from '@/shared/types';
import {
  formatModelTagText,
  getModelDeckTheme,
  type DeckArtworkKind,
} from './modelRailPhysics';

export const DECK_SILHOUETTE_PATH =
  'M3,150 C3,46 53,4 119,4 C185,4 235,46 235,150 L235,850 C235,954 185,996 119,996 C53,996 3,954 3,850 Z';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateLabel(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

export function splitDeckTitle(name: string, maxLineLen = 15): [string] | [string, string] {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (clean.length <= maxLineLen) {
    return [clean];
  }

  // Prefer breaking at space or hyphen near the middle so model names stay legible.
  const mid = Math.ceil(clean.length / 2);
  let bestSplit = -1;
  let bestDist = Infinity;

  for (let i = 3; i < clean.length - 2; i++) {
    const ch = clean[i];
    if (ch !== ' ' && ch !== '-') continue;
    const line1Len = ch === '-' ? i + 1 : i;
    const line2Len = clean.length - (i + 1);
    if (line1Len <= maxLineLen && line2Len <= maxLineLen) {
      const dist = Math.abs(i - mid);
      if (dist < bestDist) {
        bestDist = dist;
        bestSplit = i;
      }
    }
  }

  if (bestSplit > 0) {
    const ch = clean[bestSplit];
    const line1 = (ch === '-' ? clean.slice(0, bestSplit + 1) : clean.slice(0, bestSplit)).trim();
    const line2 = clean.slice(bestSplit + 1).trim();
    if (line1 && line2) {
      return [line1, line2];
    }
  }

  const first = clean.slice(0, maxLineLen).trimEnd();
  const rest = truncateLabel(clean.slice(maxLineLen).trimStart(), maxLineLen);
  return rest ? [first, rest] : [truncateLabel(clean, maxLineLen)];
}

function renderArtworkLayers(kind: DeckArtworkKind, uid: string): string {
  switch (kind) {
    case 'sunset':
      return `
        <defs>
          <linearGradient id="bg-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#F97316"/>
            <stop offset="40%" stop-color="#A855F7"/>
            <stop offset="70%" stop-color="#1E1B4B"/>
            <stop offset="100%" stop-color="#090D24"/>
          </linearGradient>
        </defs>
        <rect width="238" height="1000" fill="url(#bg-${uid})"/>
        <circle cx="88" cy="235" r="24" fill="#FEF08A" opacity="0.95"/>
        <rect x="0" y="510" width="238" height="490" fill="#0F172A" opacity="0.45"/>
        <rect x="42" y="535" width="154" height="10" rx="5" fill="#FDBA74" opacity="0.78"/>
        <rect x="48" y="575" width="142" height="9" rx="4.5" fill="#FDBA74" opacity="0.62"/>
        <rect x="56" y="615" width="126" height="8" rx="4" fill="#818CF8" opacity="0.55"/>
        <rect x="64" y="655" width="110" height="7" rx="3.5" fill="#818CF8" opacity="0.45"/>
      `;

    case 'checker': {
      const cells: string[] = ['<rect width="238" height="1000" fill="#09090B"/>'];
      for (let r = 0; r < 22; r++) {
        for (let c = 0; c < 8; c++) {
          if ((r + c) % 2 !== 0) continue;
          const y = 70 + r * 40 + Math.sin(r * 0.45) * 8;
          const h = Math.max(10, 34 - Math.abs(r - 10) * 1.3);
          const opacity = Math.max(0.18, 0.94 - r * 0.032).toFixed(2);
          cells.push(
            `<rect x="${(c * 29.75).toFixed(1)}" y="${y.toFixed(1)}" width="29.75" height="${h.toFixed(1)}" fill="#F4F4F5" opacity="${opacity}"/>`
          );
        }
      }
      return cells.join('');
    }

    case 'koi':
      return `
        <defs>
          <linearGradient id="bg-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0B132B"/>
            <stop offset="52%" stop-color="#1D4ED8"/>
            <stop offset="100%" stop-color="#020617"/>
          </linearGradient>
        </defs>
        <rect width="238" height="1000" fill="url(#bg-${uid})"/>
        <path d="M-20,280 C70,210 165,370 258,295" fill="none" stroke="#60A5FA" stroke-width="5" opacity="0.35"/>
        <path d="M-20,560 C60,475 180,660 258,555" fill="none" stroke="#93C5FD" stroke-width="4" opacity="0.3"/>
        <ellipse cx="102" cy="355" rx="30" ry="64" transform="rotate(-18 102 355)" fill="#F97316"/>
        <ellipse cx="114" cy="405" rx="16" ry="28" transform="rotate(14 114 405)" fill="#FFEDD5"/>
        <ellipse cx="144" cy="595" rx="28" ry="58" transform="rotate(16 144 595)" fill="#FB923C"/>
        <ellipse cx="134" cy="552" rx="14" ry="24" transform="rotate(-12 134 552)" fill="#FFF7ED"/>
      `;

    case 'marble':
      return `
        <defs>
          <linearGradient id="bg-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#064E3B"/>
            <stop offset="54%" stop-color="#0F766E"/>
            <stop offset="100%" stop-color="#B45309"/>
          </linearGradient>
        </defs>
        <rect width="238" height="1000" fill="url(#bg-${uid})"/>
        <path d="M-20,120 C110,240 35,450 190,560 C255,610 75,780 225,940" fill="none" stroke="#FDE68A" stroke-width="26" opacity="0.34"/>
        <path d="M210,10 C45,210 218,390 52,610 C-15,720 155,820 35,990" fill="none" stroke="#2DD4BF" stroke-width="20" opacity="0.36"/>
        <path d="M36,40 C145,260 12,480 162,690" fill="none" stroke="#F59E0B" stroke-width="9" opacity="0.52"/>
      `;

    case 'eyes':
      return `
        <defs>
          <radialGradient id="bg-${uid}" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stop-color="#27272A"/>
            <stop offset="100%" stop-color="#050507"/>
          </radialGradient>
        </defs>
        <rect width="238" height="1000" fill="url(#bg-${uid})"/>
        <path d="M52,435 Q82,408 104,444 Q80,464 52,435 Z" fill="#FACC15"/>
        <ellipse cx="78" cy="438" rx="5.5" ry="13" fill="#09090B"/>
        <path d="M186,435 Q156,408 134,444 Q158,464 186,435 Z" fill="#FACC15"/>
        <ellipse cx="160" cy="438" rx="5.5" ry="13" fill="#09090B"/>
      `;

    case 'woodgrain': {
      const rings: string[] = ['<rect width="238" height="1000" fill="#DEC19B"/>'];
      for (let r = 0; r < 8; r++) {
        rings.push(
          `<ellipse cx="${122 + (r % 2 === 0 ? 7 : -7)}" cy="495" rx="${22 + r * 21}" ry="${88 + r * 72}" fill="none" stroke="#9A6B3B" stroke-width="3.2" opacity="${(0.45 - r * 0.04).toFixed(2)}"/>`
        );
      }
      return rings.join('');
    }

    case 'flame':
      return `
        <defs>
          <linearGradient id="bg-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E6C291"/>
            <stop offset="56%" stop-color="#C88D4B"/>
            <stop offset="100%" stop-color="#7C2D12"/>
          </linearGradient>
        </defs>
        <rect width="238" height="1000" fill="url(#bg-${uid})"/>
        <path d="M0,1000 L0,635 C34,710 48,555 72,468 C86,595 110,620 124,442 C152,608 172,670 196,518 C214,650 228,682 238,595 L238,1000 Z" fill="#DC2626" opacity="0.92"/>
        <path d="M24,1000 C48,805 82,730 100,632 C114,785 148,825 166,674 C186,798 210,865 224,1000 Z" fill="#F97316" opacity="0.88"/>
      `;

    case 'halftone':
    default: {
      const dots: string[] = ['<rect width="238" height="1000" fill="#F1F5F9"/>'];
      for (let r = 0; r < 18; r++) {
        for (let c = 0; c < 7; c++) {
          const dist = Math.hypot(c - 5.2, (r - 8) * 0.55);
          const radius = Math.max(2, 9.2 - dist * 1.05);
          const opacity = Math.max(0.2, 0.82 - Math.min(0.55, dist * 0.08));
          dots.push(
            `<circle cx="${24 + c * 31}" cy="${82 + r * 50}" r="${radius.toFixed(1)}" fill="#2563EB" opacity="${opacity.toFixed(2)}"/>`
          );
        }
      }
      return dots.join('');
    }
  }
}

export function buildModelDeckSvgDataUri(model: ModelSpec, index: number): string {
  const theme = getModelDeckTheme(model, index);
  const uid = `${model.id.replace(/[^a-zA-Z0-9_-]/g, '')}-${index}`;
  const isDarkInk = theme.labelInk === 'dark';
  const badgeBg = isDarkInk ? 'rgba(255,255,255,0.88)' : 'rgba(9,11,16,0.82)';
  const badgeStroke = isDarkInk ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.18)';
  const badgeText = isDarkInk ? '#0F172A' : '#F8FAFC';
  const subText = isDarkInk ? '#334155' : '#93C5FD';

  const providerLabel = escapeXml(truncateLabel((model.aiTool ?? model.source).toUpperCase(), 15));
  const titleLines = splitDeckTitle(model.name, 16);
  const paramLabel = escapeXml(truncateLabel(formatModelTagText(model), 12));
  const titleMarkup =
    titleLines.length === 2
      ? `<text x="119" y="656" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="${badgeText}">${escapeXml(titleLines[0])}</text>
         <text x="119" y="676" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="${badgeText}">${escapeXml(titleLines[1])}</text>`
      : `<text x="119" y="669" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="18.5" font-weight="700" fill="${badgeText}">${escapeXml(titleLines[0])}</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 238 1000" width="238" height="1000">
    <defs>
      <clipPath id="deck-${uid}">
        <path d="${DECK_SILHOUETTE_PATH}"/>
      </clipPath>
      <linearGradient id="concave-${uid}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#000000" stop-opacity="0.34"/>
        <stop offset="16%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.14"/>
        <stop offset="84%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.34"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#deck-${uid})">
      ${renderArtworkLayers(theme.artwork, uid)}
      <rect x="0" y="0" width="238" height="1000" fill="url(#concave-${uid})"/>
      <g opacity="0.45" fill="#090B10">
        <circle cx="96" cy="174" r="3.5"/><circle cx="142" cy="174" r="3.5"/>
        <circle cx="96" cy="229" r="3.5"/><circle cx="142" cy="229" r="3.5"/>
        <circle cx="96" cy="748" r="3.5"/><circle cx="142" cy="748" r="3.5"/>
        <circle cx="96" cy="804" r="3.5"/><circle cx="142" cy="804" r="3.5"/>
      </g>
      <rect x="16" y="598" width="206" height="124" rx="14" fill="${badgeBg}" stroke="${badgeStroke}" stroke-width="1.5"/>
      <text x="119" y="626" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="700" letter-spacing="1.5" fill="${subText}">${providerLabel}</text>
      ${titleMarkup}
      <text x="119" y="704" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="14.5" font-weight="600" fill="${subText}">${paramLabel}</text>
    </g>
    <path d="${DECK_SILHOUETTE_PATH}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function modelToSkateDeck(model: ModelSpec, index: number): SkateDeck {
  const ctxK =
    model.contextLength >= 1_000_000
      ? `${(model.contextLength / 1_000_000).toFixed(1).replace(/\.0$/, '')}M ctx`
      : `${Math.round(model.contextLength / 1024)}k ctx`;

  return {
    id: model.id,
    name: model.name,
    series: model.aiTool ?? model.provider ?? model.source,
    width: `${model.architecture.toUpperCase()} · ${ctxK}`,
    tag: formatModelTagText(model),
    description: model.description,
    image: buildModelDeckSvgDataUri(model, index),
    details: [
      model.modelTier ?? 'SLM',
      `${model.estimatedFp16MemoryGb} GB FP16`,
      `${model.estimatedQloraMemoryGb} GB QLoRA`,
      model.supportedMethods.map((m) => m.toUpperCase()).join(' / '),
      model.trainableLocally !== false ? 'Local PEFT Ready' : 'Cloud Profile',
    ],
  };
}

export function modelsToSkateDecks(models: ModelSpec[]): SkateDeck[] {
  return models.map((model, index) => modelToSkateDeck(model, index));
}
