import { Suspense } from 'react';
import { Activity, HardDrive, Play, Upload } from 'lucide-react';
import { DeferredSection } from '@/components/ui/DeferredSection';
import { DisplayText } from '@/components/ui/DisplayText';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import type { OverviewResponse } from '../lib/api';
import { useIsDark } from '../lib/useDarkMode';
import { formatNumber } from '../lib/utils';
import type { DatasetRecord } from '../shared/types';
import { formatRelativeActivityTime } from '../utils/activityHistory';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const DotGrid = lazyWithRetry(() =>
  import('../components/reactbits/DotGrid').then((m) => ({ default: m.DotGrid }))
);
const TextLoop = lazyWithRetry(() => import('../components/reactbits/TextLoop'));
const TechText = lazyWithRetry(() => import('../components/reactbits/TechText'));
const DitherVeil = lazyWithRetry(() => import('../components/reactbits/DitherVeil'));

const OverviewIntroAndWorkflows = lazyWithRetry(
  () => import('../components/overview/OverviewIntroAndWorkflows')
);
const OverviewEngineerSection = lazyWithRetry(
  () => import('../components/overview/OverviewEngineerSection')
);
const OverviewShowcaseSections = lazyWithRetry(
  () => import('../components/overview/OverviewShowcaseSections')
);
const OverviewFoldersAndDatasetSection = lazyWithRetry(
  () => import('../components/overview/OverviewFoldersAndDatasetSection')
);
const OverviewKpiAndModulesSection = lazyWithRetry(
  () => import('../components/overview/OverviewKpiAndModulesSection')
);
const OverviewChartsSection = lazyWithRetry(
  () => import('../components/overview/OverviewChartsSection')
);

export type NavSection =
  | 'overview'
  | 'datasets'
  | 'models'
  | 'studio'
  | 'monitor'
  | 'playground'
  | 'evaluation'
  | 'comparison'
  | 'registry'
  | 'history'
  | 'settings';

interface OverviewViewProps {
  data: OverviewResponse | null;
  loading: boolean;
  activeDataset?: DatasetRecord | null;
  datasets?: DatasetRecord[];
  onSelectDataset?: (datasetId: string) => void;
  onImportDataset?: (file: File) => void;
  onNavigate: (section: NavSection, experimentId?: string) => void;
  onOpenPlayground?: (modelRef: string) => void;
}

function SectionSkeleton({ heightClass }: { heightClass: string }) {
  return (
    <div
      className={`${heightClass} rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-white/60 dark:bg-[#11141C]/60 animate-pulse`}
      aria-hidden="true"
    />
  );
}

export function OverviewView({
  data,
  loading,
  activeDataset,
  datasets = [],
  onSelectDataset,
  onImportDataset,
  onNavigate,
  onOpenPlayground,
}: OverviewViewProps) {
  const isDark = useIsDark();

  const isInitialLoading = loading && !data;

  const stats = data?.stats;
  const hw = data?.hardware;
  const recentExperiments = data?.recentExperiments ?? [];
  const recentModels = data?.recentModels ?? [];
  const recentEvaluations = data?.recentEvaluations ?? [];
  const recentActivity = data?.recentActivity ?? [];
  const playgroundStats = data?.playgroundStats;

  const ramUsedGb = hw
    ? Math.max(0, Number((hw.totalMemoryGb - hw.freeMemoryGb).toFixed(2)))
    : 0;
  const ramPct =
    hw && hw.totalMemoryGb > 0
      ? Math.min(100, Math.round((ramUsedGb / hw.totalMemoryGb) * 100))
      : 0;
  const gpuPct =
    hw?.gpuAvailable && hw.gpuUtilizationPct !== null
      ? Math.min(100, Math.round(hw.gpuUtilizationPct))
      : 0;
  const vramPct =
    hw?.gpuAvailable && hw.gpuMemoryTotalGb && hw.gpuMemoryUsedGb !== null
      ? Math.min(100, Math.round((hw.gpuMemoryUsedGb / hw.gpuMemoryTotalGb) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Hero Showcase: Section-Level Lazy Canvas & Animation Primitives with Immediate Text Fallback */}
      <div className="liquid-glass-surface liquid-glass-hero relative overflow-hidden rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#11141C]/88">
        <Suspense fallback={null}>
          <DotGrid />
        </Suspense>
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#090B10]/80 overflow-hidden h-16 sm:h-20">
                <Suspense
                  fallback={
                    <div className="h-full flex items-center justify-center font-display text-xl sm:text-2xl font-extrabold tracking-widest uppercase text-blue-700 dark:text-blue-400">
                      MiniMind AI
                    </div>
                  }
                >
                  <TextLoop
                    text="MiniMind AI"
                    shape="wave"
                    viewBox="0 165 1200 190"
                    speed={85}
                    direction="forward"
                    separator="✦"
                    curviness={34}
                    tilt={0}
                    fontSize={42}
                    fontWeight={800}
                    letterSpacing={3}
                    uppercase
                    ribbon
                    ribbonColor={isDark ? '#2563EB' : '#1D4ED8'}
                    ribbonWidth={72}
                    edgeFade={12}
                    pauseOnHover
                    className="h-full"
                  />
                </Suspense>
              </div>

              <div className="pt-1 space-y-2">
                <p className="text-xs font-medium">
                  <DisplayText
                    text="Custom Small Language Model Studio"
                    variant="hero-subtitle"
                  />
                </p>
                <div className="relative h-[88px] sm:h-[112px] -mx-3 sm:-mx-4">
                  <Suspense
                    fallback={
                      <h1 className="h-full flex items-center px-3 sm:px-4 font-display text-4xl sm:text-6xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                        MINIMIND AI
                      </h1>
                    }
                  >
                    <TechText
                      text="MINIMIND AI"
                      fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                      fontWeight={700}
                      fontSize={68}
                      letterSpacing={-0.03}
                      align="left"
                      color={isDark ? '#60A5FA' : '#1D4ED8'}
                      gradientColors={
                        isDark
                          ? ['#F8FAFC', '#DBEAFE', '#93C5FD', '#60A5FA']
                          : ['#0F172A', '#1E40AF', '#2563EB', '#3B82F6']
                      }
                      accentColor={isDark ? '#60A5FA' : '#2563EB'}
                      reveal="letter"
                      dashLength={4}
                      dashGap={2}
                      specks={15}
                      intro="metrics"
                      introDuration={1.8}
                      clickKick
                      guides={false}
                    />
                  </Suspense>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
                  Fine-Tuning Console — preprocess instruction datasets, train LoRA &amp; 4-bit NF4 QLoRA adapters, run structured boolean/choice/score inference, and benchmark fine-tuned models on held-out test splits.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <LiquidButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onNavigate('datasets')}
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Dataset
              </LiquidButton>
              <LiquidButton
                type="button"
                variant="default"
                size="lg"
                onClick={() => onNavigate('studio')}
              >
                <Play className="w-3.5 h-3.5" />
                Start Fine-Tuning
              </LiquidButton>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-[240px] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-[#090B10]">
            <Suspense
              fallback={
                <div className="h-full min-h-[200px] lg:min-h-[240px] w-full flex items-center justify-center text-micro font-mono text-slate-500 dark:text-slate-400">
                  Loading Neural Tensor Field...
                </div>
              }
            >
              <DitherVeil
                src="/minimind-neural-matrix.png"
                fit="cover"
                pattern="floyd"
                pixelSize={2}
                levels={2}
                palette="duotone"
                inkColor={isDark ? '#090B10' : '#0F172A'}
                paperColor={isDark ? '#DBEAFE' : '#EFF6FF'}
                rimColor="#3B82F6"
                rim={0.08}
                contrast={1.2}
                revealRadius={165}
                softness={0.6}
                linger={1}
                wander={false}
                clickBurst
              />
            </Suspense>
            <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-md bg-black/55 px-2.5 py-1 text-nano font-mono text-slate-200 backdrop-blur-sm">
              LoRA Tensor Field · Hover or click to reveal
            </div>
          </div>
        </div>
      </div>

      {/* Viewport-Deferred Below-the-Fold Animation, 3D, Folder, KPI, and Chart Sections */}
      <DeferredSection
        rootMargin="300px 0px"
        preloadMarginPx={300}
        minHeightClass="h-96"
        fallback={<SectionSkeleton heightClass="h-96" />}
      >
        <OverviewIntroAndWorkflows onNavigate={onNavigate} />
      </DeferredSection>

      <DeferredSection
        rootMargin="300px 0px"
        preloadMarginPx={300}
        minHeightClass="h-[460px]"
        fallback={<SectionSkeleton heightClass="h-[460px]" />}
      >
        <OverviewEngineerSection onNavigate={onNavigate} />
      </DeferredSection>

      <DeferredSection
        rootMargin="300px 0px"
        preloadMarginPx={300}
        minHeightClass="h-[440px]"
        fallback={<SectionSkeleton heightClass="h-[440px]" />}
      >
        <OverviewShowcaseSections stats={stats} onNavigate={onNavigate} />
      </DeferredSection>

      <DeferredSection
        rootMargin="300px 0px"
        preloadMarginPx={300}
        minHeightClass="h-80"
        fallback={<SectionSkeleton heightClass="h-80" />}
      >
        <OverviewFoldersAndDatasetSection
          stats={stats}
          recentExperiments={recentExperiments}
          recentModels={recentModels}
          activeDataset={activeDataset}
          datasets={datasets}
          onSelectDataset={onSelectDataset}
          onImportDataset={onImportDataset}
          onNavigate={onNavigate}
          onOpenPlayground={onOpenPlayground}
        />
      </DeferredSection>

      <DeferredSection
        rootMargin="300px 0px"
        preloadMarginPx={300}
        minHeightClass="h-72"
        fallback={<SectionSkeleton heightClass="h-72" />}
      >
        <OverviewKpiAndModulesSection stats={stats} onNavigate={onNavigate} />
      </DeferredSection>

      <DeferredSection
        rootMargin="300px 0px"
        preloadMarginPx={300}
        minHeightClass="h-72"
        fallback={<SectionSkeleton heightClass="h-72" />}
      >
        <OverviewChartsSection
          recentExperiments={recentExperiments}
          recentEvaluations={recentEvaluations}
          activityTimestamps={data?.activityTimestamps ?? []}
          onNavigate={onNavigate}
        />
      </DeferredSection>

      {/* Bottom Grid: Recent Experiments & Workspace Activity + Hardware & Saved Adapters */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Experiments
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                View all
              </button>
            </div>
            {isInitialLoading ? (
              <div className="p-6 space-y-2.5 animate-pulse" aria-hidden="true">
                <div className="h-8 rounded bg-slate-100 dark:bg-white/[0.04]" />
                <div className="h-8 rounded bg-slate-100 dark:bg-white/[0.04]" />
                <div className="h-8 rounded bg-slate-100 dark:bg-white/[0.04]" />
              </div>
            ) : recentExperiments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No experiments have been launched yet. Configure a run in Fine-Tuning Studio.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-white/[0.06] text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Experiment</th>
                      <th className="py-2.5 px-4 font-medium">Model</th>
                      <th className="py-2.5 px-4 font-medium">Method</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                      <th className="py-2.5 px-4 font-medium text-right">Loss</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                    {recentExperiments.map((exp) => (
                      <tr
                        key={exp.id}
                        onClick={() => onNavigate('monitor', exp.id)}
                        className="hover:bg-slate-50 dark:hover:bg-white/[0.02] cursor-pointer"
                      >
                        <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {exp.name}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                          {exp.modelName}
                        </td>
                        <td className="py-2.5 px-4 font-mono uppercase text-slate-600 dark:text-slate-300">
                          {exp.method}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={
                              exp.status === 'completed'
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : exp.status === 'failed'
                                  ? 'text-red-600 dark:text-red-400 font-medium'
                                  : 'text-blue-600 dark:text-blue-400 font-medium'
                            }
                          >
                            {exp.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {exp.trainLoss !== null ? exp.trainLoss.toFixed(4) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div
            data-testid="overview-recent-activity"
            className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-500" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Recent Workspace &amp; Testing Activity
                </h2>
              </div>
              <div className="flex items-center gap-3 text-xs">
                {playgroundStats && (
                  <span className="font-mono text-micro text-slate-500 dark:text-slate-400">
                    {playgroundStats.totalReports} reports · {playgroundStats.totalConversations} chats
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Full timeline
                </button>
              </div>
            </div>
            {recentActivity.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No workspace actions logged yet. Run a Playground chat test, evaluation, or training job to populate history.
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                {recentActivity.slice(0, 8).map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(
                          item.targetSection,
                          item.resourceType === 'experiment' ? item.resourceId : undefined
                        )
                      }
                      className="w-full px-5 py-3 text-left flex items-start justify-between gap-3 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded px-1.5 py-0.5 text-nano font-mono uppercase bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                            {item.category}
                          </span>
                          <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            {item.label}
                          </span>
                        </div>
                        <p className="mt-1 text-micro text-slate-500 dark:text-slate-400 truncate">
                          {item.detail}
                        </p>
                      </div>
                      <span className="text-micro font-mono tabular-nums text-slate-400 shrink-0">
                        {formatRelativeActivityTime(item.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Host Hardware Telemetry
              </h2>
              <HardDrive className="w-4 h-4 text-slate-400" />
            </div>
            <dl className="space-y-2.5 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <dt className="text-slate-500 dark:text-slate-400">System RAM Usage</dt>
                  <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {hw ? `${ramUsedGb} / ${hw.totalMemoryGb} GB (${ramPct}%)` : '—'}
                  </dd>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${ramPct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <dt className="text-slate-500 dark:text-slate-400">CUDA GPU / VRAM</dt>
                  <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {hw?.gpuAvailable
                      ? `${gpuPct}% · ${hw.gpuMemoryUsedGb ?? 0}/${hw.gpuMemoryTotalGb ?? 0} GB`
                      : 'CPU Mode'}
                  </dd>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-cyan-500 transition-all"
                    style={{ width: `${hw?.gpuAvailable ? Math.max(gpuPct, vramPct) : 12}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Host CPU Cores</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {hw ? `${hw.cpuCores} vCPU` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Trainer Process RSS</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {hw ? `${hw.processMemoryMb} MB` : '—'}
                </dd>
              </div>
            </dl>
            <p className="mt-3 pt-3 border-t border-slate-200 dark:border-white/[0.06] text-micro text-slate-500 dark:text-slate-400 leading-relaxed">
              {hw?.note}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Saved Adapters
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('registry')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Registry
              </button>
            </div>
            {recentModels.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed training runs automatically register adapters here.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                {recentModels.map((m) => (
                  <li key={m.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {m.name}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 font-mono truncate">
                        {m.method.toUpperCase()} · {formatNumber(m.trainableParams)} params
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPlayground
                          ? onOpenPlayground(`reg:${m.id}`)
                          : onNavigate('playground')
                      }
                      className="text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                    >
                      Test
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
