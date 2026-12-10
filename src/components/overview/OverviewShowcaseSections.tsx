import { Suspense, useMemo, useRef, useState } from 'react';
import { Box, Download, FileText, Pause, Play, RotateCcw } from 'lucide-react';
import { LiquidButton, MetalButton } from '@/components/ui/liquid-glass-button';
import { SplitGapHero } from '@/components/ui/split-gap-hero';
import type {
  ModelViewerEnvironment,
  ModelViewerHandle,
} from '@/components/reactbits/ModelViewer';
import type {
  PaperCrumpleReleaseBehavior,
  PaperCrumpleState,
} from '@/components/reactbits/PaperCrumple';
import { RubberSegment } from '@/components/reactbits/RubberSegment';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import type { OverviewResponse } from '@/lib/api';
import {
  renderMiniMindBriefBackDataUrl,
  renderMiniMindBriefFrontDataUrl,
} from '@/lib/minimindPaperAsset';
import { useIsDark } from '@/lib/useDarkMode';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import type { NavSection } from '@/views/OverviewView';

const ModelViewer = lazyWithRetry(() => import('@/components/reactbits/ModelViewer'));
const PaperCrumple = lazyWithRetry(() => import('@/components/reactbits/PaperCrumple'));

interface OverviewShowcaseSectionsProps {
  stats?: OverviewResponse['stats'];
  onNavigate?: (section: NavSection) => void;
}

export default function OverviewShowcaseSections({
  stats,
  onNavigate,
}: OverviewShowcaseSectionsProps) {
  const isDark = useIsDark();
  const [releaseBehavior, setReleaseBehavior] =
    useState<PaperCrumpleReleaseBehavior>('creased');
  const [paperState, setPaperState] = useState<PaperCrumpleState>('flat');
  const [paperResetKey, setPaperResetKey] = useState(0);

  const modelViewerRef = useRef<ModelViewerHandle>(null);
  const [iconEnvironment, setIconEnvironment] =
    useState<ModelViewerEnvironment>('studio');
  const [iconAutoRotate, setIconAutoRotate] = useState(true);
  const [iconLoaded, setIconLoaded] = useState(false);

  const handleCaptureIcon = () => {
    const dataUrl = modelViewerRef.current?.capture('image/png');
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'minimind-ai-icon.png';
    link.click();
  };

  const briefFrontUrl = useMemo(
    () => renderMiniMindBriefFrontDataUrl(stats),
    [stats?.totalExperiments, stats?.totalDatasets, stats?.totalPretrainedModels]
  );
  const briefBackUrl = useMemo(() => renderMiniMindBriefBackDataUrl(), []);

  return (
    <>
      {/* Split-Gap Horizon Showcase (Interactive Compute Blade & Split Headline) */}
      <div className="rounded-2xl overflow-hidden border border-slate-200/90 dark:border-white/[0.08] shadow-sm">
        <SplitGapHero
          showNav={false}
          headingLevel="h2"
          tone={isDark ? 'dark' : 'light'}
          height="clamp(540px, 66svh, 620px)"
          eyebrow="LoRA · 4-Bit NF4 QLoRA Studio"
          left="Train compact."
          right="Verify outputs."
          body="Customize SmolLM2, Qwen2.5, and Phi-3.5 adapters on CPU or GPU, audit outputs with structured verification, and export standalone PEFT weights."
          ctaLabel="Launch Fine-Tuning Studio"
          onCtaClick={() => onNavigate?.('studio')}
          product="/minimind-slm-blade.svg"
          productAlt="MiniMind AI SLM LoRA Compute Blade"
        />
      </div>

      {/* 3D MiniMind AI Emblem Showcase (ReactBits ModelViewer) */}
      <SpotlightCard
        spotlightColor={isDark ? 'rgba(59, 130, 246, 0.16)' : 'rgba(37, 99, 235, 0.09)'}
        className="p-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 relative rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/70 dark:bg-[#090B10]/85 overflow-hidden">
            <Suspense
              fallback={
                <div className="h-[390px] w-full flex items-center justify-center text-xs font-mono text-slate-500">
                  Loading 3D Emblem...
                </div>
              }
            >
              <ModelViewer
                ref={modelViewerRef}
                url="/minimind-icon.glb"
                width="100%"
                height={390}
                environment={iconEnvironment}
                environmentIntensity={isDark ? 1.15 : 1.0}
                exposure={isDark ? 1.05 : 1.0}
                intro="rise"
                autoRotate={iconAutoRotate}
                autoRotateSpeed={0.55}
                autoRotateDelay={1.2}
                dragRotate
                hoverTilt={0.18}
                float={0.28}
                shadow
                shadowOpacity={isDark ? 0.55 : 0.28}
                fit={0.8}
                startAngle={-28}
                tilt={12}
                onModelLoaded={() => setIconLoaded(true)}
              />
            </Suspense>
            <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-md bg-black/55 px-2.5 py-1 text-nano font-mono text-slate-200 backdrop-blur-sm">
              {iconLoaded ? '3D Emblem · Drag to orbit · Double-click to reset' : 'Loading 3D Emblem...'}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                <Box className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  MiniMind AI 3D Website Icon
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sculpted LoRA &amp; NF4 neural core emblem representing the platform
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3.5 text-xs pt-3 border-t border-slate-200/80 dark:border-white/[0.06]">
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  Frozen Base Slab (W₀)
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                  Anodized foundation plate representing frozen pretrained SLM weights across SmolLM2, Qwen2.5, and Phi-3.5.
                </p>
              </div>
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  Dual LoRA Matrix Rings (A · B)
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                  Interlocking cobalt and cyan orbital rings embodying trainable low-rank adaptation &amp; 4-bit QLoRA deltas.
                </p>
              </div>
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  NF4 Core &amp; 4 Workflow Nodes
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                  Faceted violet center linked to Datasets, Training, Playground, and Evaluation stages.
                </p>
              </div>
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  Grounded Verification Halo
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                  Titanium crown above the core symbolizing boolean/choice/score hallucination checks.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <RubberSegment
                aria-label="3D icon lighting environment"
                value={iconEnvironment}
                onChange={(val) => setIconEnvironment(val as ModelViewerEnvironment)}
                size="sm"
                trackColor={isDark ? '#171B26' : '#E2E8F0'}
                thumbColor="#2563EB"
                textColor={isDark ? '#94A3B8' : '#475569'}
                activeTextColor="#FFFFFF"
                items={[
                  { value: 'studio', label: 'Studio' },
                  { value: 'night', label: 'Night' },
                  { value: 'city', label: 'City' },
                  { value: 'sunset', label: 'Sunset' },
                ]}
              />

              <div className="flex flex-wrap items-center gap-2">
                <LiquidButton
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIconAutoRotate((r) => !r)}
                >
                  {iconAutoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {iconAutoRotate ? 'Pause Spin' : 'Auto Spin'}
                </LiquidButton>
                <MetalButton
                  type="button"
                  variant="primary"
                  onClick={handleCaptureIcon}
                  disabled={!iconLoaded}
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Icon PNG
                </MetalButton>
              </div>
            </div>
          </div>
        </div>
      </SpotlightCard>

      {/* Interactive Platform Brief Sheet (ReactBits PaperCrumple) */}
      <SpotlightCard
        spotlightColor={isDark ? 'rgba(59, 130, 246, 0.14)' : 'rgba(37, 99, 235, 0.08)'}
        className="p-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Interactive Platform Field Brief
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  MiniMind AI architecture &amp; workflow specification card
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              This printed specification sheet summarizes the end-to-end MiniMind AI fine-tuning architecture—from leak-free dataset splitting and 4-bit NF4 QLoRA adaptation to anti-hallucination playground scoring and adapter export. Press and hold or drag the sheet to crumple it in 3D, or use keyboard controls (
              <span className="font-mono text-micro">Space</span> / <span className="font-mono text-micro">Esc</span>).
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Release Behavior
                </span>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Sheet state: <span className="text-blue-600 dark:text-blue-400">{paperState}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <RubberSegment
                  aria-label="Paper release behavior"
                  value={releaseBehavior}
                  onChange={(val) => setReleaseBehavior(val as PaperCrumpleReleaseBehavior)}
                  size="sm"
                  trackColor={isDark ? '#171B26' : '#E2E8F0'}
                  thumbColor="#2563EB"
                  textColor={isDark ? '#94A3B8' : '#475569'}
                  activeTextColor="#FFFFFF"
                  items={[
                    { value: 'creased', label: 'Creased' },
                    { value: 'restore', label: 'Restore' },
                    { value: 'stay', label: 'Stay' },
                  ]}
                />

                <button
                  type="button"
                  onClick={() => setPaperResetKey((k) => k + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.03] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Sheet
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/70 dark:bg-[#090B10]/80 overflow-hidden">
            {briefFrontUrl && (
              <Suspense
                fallback={
                  <div className="h-[430px] w-full flex items-center justify-center text-xs font-mono text-slate-500">
                    Loading Interactive Brief Sheet...
                  </div>
                }
              >
                <PaperCrumple
                  src={briefFrontUrl}
                  backSrc={briefBackUrl}
                  alt="MiniMind AI Platform Architecture and Workflow Brief Sheet"
                  width={310}
                  height={392}
                  sceneHeight={430}
                  imageFit="cover"
                  releaseBehavior={releaseBehavior}
                  crumpleAmount={0.85}
                  crumpleDuration={0.55}
                  releaseDuration={0.4}
                  foldCount={6}
                  foldSharpness={0.6}
                  wrinkleDepth={0.65}
                  creaseStrength={0.22}
                  paperColor={isDark ? '#1e2433' : '#f4f0e8'}
                  paperTexture={0.08}
                  lightIntensity={1.8}
                  shadowOpacity={0.1}
                  draggable
                  returnToOrigin
                  detail={48}
                  resetKey={paperResetKey}
                  onStateChange={setPaperState}
                />
              </Suspense>
            )}
            <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-md bg-black/55 px-2.5 py-1 text-nano font-mono text-slate-200 backdrop-blur-sm">
              Hold &amp; drag sheet · 3D Paper Physics
            </div>
          </div>
        </div>
      </SpotlightCard>
    </>
  );
}
