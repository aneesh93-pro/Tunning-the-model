import { Suspense, useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Cpu,
  Database,
  FlaskConical,
  GitCompare,
  History,
  Layers,
  LayoutDashboard,
  Moon,
  Plus,
  Settings,
  SquareTerminal,
  Sun,
  Upload,
} from 'lucide-react';
import { ClickSpark } from './components/reactbits/ClickSpark';
import GradientASCII from './components/reactbits/GradientASCII';
import { WelcomeIntro, shouldSkipIntroOnLoad } from './components/WelcomeIntro';
import { AiOrb, orbStateFor } from '@/components/ui/ai-orb';
import { DeferredSection } from '@/components/ui/DeferredSection';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import { LiquidGlassLogo } from '@/components/ui/liquid-glass-logo';
import { LiquidGlassTabBar } from '@/components/ui/liquid-glass-tab-bar';
import { Cursor, CursorFollow, CursorProvider } from '@/components/ui/cursor';
import { api, type OverviewResponse } from './lib/api';
import type { DatasetRecord } from './shared/types';
import { formatRelativeActivityTime } from './utils/activityHistory';
import {
  pickPreferredDatasetId,
  readStoredActiveDatasetId,
  writeStoredActiveDatasetId,
} from './utils/datasetSelection';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { OverviewView, type NavSection } from './views/OverviewView';

const SiteFooter = lazyWithRetry(() =>
  import('./components/SiteFooter').then((m) => ({ default: m.SiteFooter }))
);
const DatasetManagerView = lazyWithRetry(() =>
  import('./views/DatasetManagerView').then((m) => ({ default: m.DatasetManagerView }))
);
const EvaluationCenterView = lazyWithRetry(() =>
  import('./views/EvaluationCenterView').then((m) => ({ default: m.EvaluationCenterView }))
);
const ExperimentHistoryView = lazyWithRetry(() =>
  import('./views/ExperimentHistoryView').then((m) => ({ default: m.ExperimentHistoryView }))
);
const FineTuningStudioView = lazyWithRetry(() =>
  import('./views/FineTuningStudioView').then((m) => ({ default: m.FineTuningStudioView }))
);
const ModelComparisonView = lazyWithRetry(() =>
  import('./views/ModelComparisonView').then((m) => ({ default: m.ModelComparisonView }))
);
const ModelHubView = lazyWithRetry(() =>
  import('./views/ModelHubView').then((m) => ({ default: m.ModelHubView }))
);
const ModelPlaygroundView = lazyWithRetry(() =>
  import('./views/ModelPlaygroundView').then((m) => ({ default: m.ModelPlaygroundView }))
);
const ModelRegistryView = lazyWithRetry(() =>
  import('./views/ModelRegistryView').then((m) => ({ default: m.ModelRegistryView }))
);
const SettingsView = lazyWithRetry(() =>
  import('./views/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const TrainingMonitorView = lazyWithRetry(() =>
  import('./views/TrainingMonitorView').then((m) => ({ default: m.TrainingMonitorView }))
);

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
  { id: 'datasets', label: 'Dataset Manager', shortLabel: 'Datasets', icon: Database },
  { id: 'models', label: 'Model Hub', shortLabel: 'Models', icon: Cpu },
  { id: 'studio', label: 'Fine-Tuning Studio', shortLabel: 'Studio', icon: FlaskConical },
  { id: 'monitor', label: 'Training Monitor', shortLabel: 'Monitor', icon: Activity },
  { id: 'playground', label: 'Model Playground', shortLabel: 'Playground', icon: SquareTerminal },
  { id: 'evaluation', label: 'Evaluation Center', shortLabel: 'Evaluate', icon: BarChart3 },
  { id: 'comparison', label: 'Model Comparison', shortLabel: 'Compare', icon: GitCompare },
  { id: 'registry', label: 'Model Registry', shortLabel: 'Registry', icon: Layers },
  { id: 'history', label: 'Experiment History', shortLabel: 'History', icon: History },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export default function App() {
  const [section, setSection] = useState<NavSection>('overview');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      return window.localStorage.getItem('minimind_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [workspaceName, setWorkspaceName] = useState('Core SLM Research Lab');

  const [datasets, setDatasets] = useState<DatasetRecord[]>([]);
  const [selectedDatasetId, setSelectedDatasetIdState] = useState<string | null>(() =>
    readStoredActiveDatasetId()
  );
  const [selectedModelId, setSelectedModelId] = useState<string>('qwen2.5-0.5b-instruct');
  const [activeExperimentId, setActiveExperimentId] = useState<string | null>(null);
  const [playgroundModelRef, setPlaygroundModelRef] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [importingDataset, setImportingDataset] = useState(false);
  const [introActive, setIntroActive] = useState<boolean>(() => !shouldSkipIntroOnLoad());
  const notificationsRef = useRef<HTMLDivElement>(null);
  const headerFileInputRef = useRef<HTMLInputElement | null>(null);

  const selectActiveDataset = (id: string | null) => {
    const clean = id && id.trim() ? id.trim() : null;
    setSelectedDatasetIdState(clean);
    writeStoredActiveDatasetId(clean);
  };

  const loadWorkspaceData = async (preferredDatasetId?: string | null, silent = false) => {
    if (!overview && !silent) {
      setOverviewLoading(true);
    }
    try {
      const shouldFetchSettings = !overview || section === 'settings';
      const [ov, dsList, settings] = await Promise.all([
        api.getOverview(),
        api.getDatasets(),
        shouldFetchSettings ? api.getSettings() : Promise.resolve(null),
      ]);
      setOverview(ov);
      if (settings) {
        setWorkspaceName(settings.workspace.name);
      }
      setDatasets(dsList);
      setSelectedDatasetIdState((prev) => {
        const resolved = pickPreferredDatasetId(dsList, preferredDatasetId ?? prev);
        const nextId = resolved || null;
        writeStoredActiveDatasetId(nextId);
        return nextId;
      });
      setOverviewError(null);
    } catch (err) {
      setOverviewError((err as Error).message);
    } finally {
      setOverviewLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspaceData();
  }, [section]);

  const handleGlobalFileImport = async (file: File) => {
    setImportingDataset(true);
    setOverviewError(null);
    try {
      const created = await api.uploadDatasetFile(file);
      selectActiveDataset(created.id);
      await loadWorkspaceData(created.id);
    } catch (err) {
      setOverviewError((err as Error).message);
    } finally {
      setImportingDataset(false);
    }
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      api
        .getHardware()
        .then((hw) => {
          setOverview((prev) => (prev ? { ...prev, hardware: hw } : prev));
        })
        .catch(() => undefined);
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!showNotifications) return undefined;
    const handleOutside = (e: PointerEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [showNotifications]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('minimind_theme', theme);
    } catch {
      // ignore storage failures
    }
  }, [theme]);

  const handleNavigate = (target: NavSection, expId?: string) => {
    if (expId) setActiveExperimentId(expId);
    setSection(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === section)?.label ?? 'Overview';
  const activeDataset =
    datasets.find((d) => d.id === selectedDatasetId) ?? datasets[0] ?? null;
  const recentActivities = overview?.recentActivity ?? [];
  const notifications = overview?.recentExperiments.slice(0, 4) ?? [];
  const runningJobsCount =
    overview?.recentExperiments.filter((exp) => exp.status === 'running').length ?? 0;
  const runtimeOrbState = orbStateFor({
    error: Boolean(overviewError),
    thinking: runningJobsCount > 0 || importingDataset,
  });

  return (
    <ClickSpark
      sparkColor={['#3B82F6', '#06B6D4', '#8B5CF6']}
      sparkSize={8}
      sparkRadius={16}
      sparkCount={8}
      duration={340}
      className="min-h-screen"
    >
    <CursorProvider global anchor="tip">
      <Cursor>
        <svg
          className="size-6 text-black drop-shadow-[0_2px_8px_rgba(255,255,255,0.28)]"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 40 40"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinejoin="round"
            paintOrder="stroke"
            d="M1.8 4.4 7 36.2c.3 1.8 2.6 2.3 3.6.8l3.9-5.7c1.7-2.5 4.5-4.1 7.5-4.3l6.9-.5c1.8-.1 2.5-2.4 1.1-3.5L5 2.5c-1.4-1.1-3.5 0-3.3 1.9Z"
          />
        </svg>
      </Cursor>
      <CursorFollow
        align="bottom-right"
        sideOffset={14}
        transition={{ stiffness: 520, damping: 34, mass: 0.45 }}
      >
        <div className="bg-black text-white border border-white/25 px-2.5 py-1 rounded-lg text-xs font-medium shadow-lg whitespace-nowrap flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-white/85" aria-hidden="true" />
          <span>Aneesh · {activeNavLabel}</span>
        </div>
      </CursorFollow>
    </CursorProvider>
    <WelcomeIntro theme={theme} onComplete={() => setIntroActive(false)} />
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#090B10] text-slate-900 dark:text-slate-100 relative overflow-x-clip">
      {/* Global Interactive GradientASCII Horizon Background */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
      >
        <GradientASCII
          colors={
            theme === 'dark'
              ? ['#1e3fd8', '#38bdf8', '#8b5cf6', '#a5d8ff']
              : ['#1d4ed8', '#0284c7', '#7c3aed', '#38bdf8']
          }
          shape="horizon"
          characters=" =+xX0S8#@"
          cellSize={18}
          density={0.78}
          glyphOpacity={theme === 'dark' ? 0.62 : 0.38}
          gradientOpacity={theme === 'dark' ? 0.72 : 0.36}
          glow={theme === 'dark' ? 0.14 : 0.05}
          flicker={0.18}
          softness={0.55}
          flow={0.48}
          speed={0.85}
          grain={0.06}
          mouseInteraction
          scrambleRadius={0.1}
          clickEffect="wave"
          intro
          lightMode={theme === 'light'}
          dpr={0.75}
          maxFps={30}
          paused={introActive}
          className="opacity-45 dark:opacity-50"
        />
        <div className="absolute inset-x-0 top-0 h-60 bg-gradient-to-b from-[#F8FAFC]/95 via-[#F8FAFC]/70 to-transparent dark:from-[#090B10]/95 dark:via-[#090B10]/70 dark:to-transparent" />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10 pb-24 sm:pb-28">
        {/* Sticky Top Utility Bar */}
        <header className="border-b border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#0C0F16]/82 backdrop-blur-xl sticky top-0 z-30">
          <div className="max-w-[1440px] w-full mx-auto h-14 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                aria-label="MiniMind AI Home"
                title={`MiniMind AI · ${workspaceName}`}
                onClick={() => handleNavigate('overview')}
                className="rounded-xl flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
              >
                <LiquidGlassLogo size="sm" variant="tile" theme={theme} interactive />
              </button>
              <div className="flex items-center gap-2 text-xs min-w-0">
                <span className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 hidden sm:inline">
                  MiniMind AI
                </span>
                <span className="text-slate-400 hidden sm:inline">/</span>
                <span className="text-slate-500 dark:text-slate-400 hidden lg:inline truncate">
                  {workspaceName}
                </span>
                <span className="text-slate-400 hidden lg:inline">/</span>
                <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                  {activeNavLabel}
                </span>
              </div>
            </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {datasets.length > 0 && (
              <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] bg-slate-50/90 dark:bg-[#11141C]/90 px-2.5 py-1">
                <Database className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <select
                  aria-label="Active workspace dataset"
                  value={activeDataset?.id ?? ''}
                  onChange={(e) => selectActiveDataset(e.target.value)}
                  className="max-w-[160px] truncate bg-transparent text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none"
                >
                  {datasets.map((ds) => (
                    <option key={ds.id} value={ds.id} className="bg-white dark:bg-[#11141C]">
                      {ds.name} ({ds.rowCount})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  title="Import dataset to use across all modules"
                  aria-label="Quick import dataset"
                  disabled={importingDataset}
                  onClick={() => headerFileInputRef.current?.click()}
                  className="p-1 rounded-md text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-white dark:hover:bg-white/[0.06] transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
                <input
                  ref={headerFileInputRef}
                  type="file"
                  accept=".csv,.tsv,.json,.jsonl,.ndjson,.txt,text/csv,text/tab-separated-values,application/json,text/plain"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleGlobalFileImport(f);
                    e.target.value = '';
                  }}
                  className="sr-only"
                  aria-label="Quick import dataset file"
                />
              </div>
            )}

            <div
              title={
                overviewError
                  ? 'Runtime attention required'
                  : runningJobsCount > 0
                    ? `${runningJobsCount} active fine-tuning run(s)`
                    : 'Model runtime idle and ready'
              }
              className="inline-flex items-center gap-2"
            >
              <AiOrb state={runtimeOrbState} size="sm" decorative />
              <span className="hidden lg:inline text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {overview?.hardware.gpuAvailable
                  ? `GPU: ${overview.hardware.gpuName}`
                  : 'Runtime: CPU LoRA Engine'}
              </span>
            </div>

            <div ref={notificationsRef} className="relative">
              <button
                type="button"
                aria-label="Toggle notifications"
                aria-expanded={showNotifications}
                onClick={() => setShowNotifications((s) => !s)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
              >
                <Bell className="w-4 h-4" />
              </button>
              {showNotifications && (
                <div
                  data-testid="header-activity-popover"
                  className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#11141C] p-3 shadow-lg z-40"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold">Recent Workspace Activity</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifications(false);
                        handleNavigate('history');
                      }}
                      className="text-nano font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {recentActivities.length > 0 ? (
                    <ul className="divide-y divide-slate-200 dark:divide-white/[0.06] text-xs max-h-80 overflow-y-auto">
                      {recentActivities.slice(0, 6).map((act) => (
                        <li key={act.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setShowNotifications(false);
                              handleNavigate(
                                act.targetSection,
                                act.resourceType === 'experiment' ? act.resourceId : undefined
                              );
                            }}
                            className="w-full text-left py-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium truncate">{act.label}</span>
                              <span className="text-nano font-mono text-slate-400 shrink-0">
                                {formatRelativeActivityTime(act.createdAt)}
                              </span>
                            </div>
                            <div className="text-micro text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {act.detail}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : notifications.length === 0 ? (
                    <p className="text-xs text-slate-500">No workspace or training activity yet.</p>
                  ) : (
                    <ul className="divide-y divide-slate-200 dark:divide-white/[0.06] text-xs">
                      {notifications.map((exp) => (
                        <li key={exp.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setShowNotifications(false);
                              handleNavigate('monitor', exp.id);
                            }}
                            className="w-full text-left py-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                          >
                            <div className="font-medium truncate">{exp.name}</div>
                            <div className="text-micro font-mono text-slate-500">
                              {exp.status} · {exp.modelName}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label="Toggle color theme"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <LiquidButton
              type="button"
              variant="default"
              size="sm"
              onClick={() => handleNavigate('studio')}
              className="shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Experiment</span>
              <span className="sm:hidden">New</span>
            </LiquidButton>
            </div>
          </div>
        </header>

        {/* Active Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {overviewError && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-400">
              <span>{overviewError}</span>
              <button
                type="button"
                onClick={() => setOverviewError(null)}
                className="font-medium hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}
          <ErrorBoundary
            resetKey={section}
            title={`${activeNavLabel} encountered an error`}
            onReset={() => {
              void loadWorkspaceData(selectedDatasetId);
            }}
          >
            <Suspense
              fallback={
                <div className="h-96 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white/80 dark:bg-[#11141C]/80 animate-pulse" />
              }
            >
              {section === 'overview' && (
                <OverviewView
                  data={overview}
                  loading={overviewLoading}
                  activeDataset={activeDataset}
                  datasets={datasets}
                  onSelectDataset={(id) => selectActiveDataset(id)}
                  onImportDataset={handleGlobalFileImport}
                  onNavigate={handleNavigate}
                  onOpenPlayground={(ref) => {
                    setPlaygroundModelRef(ref);
                    handleNavigate('playground');
                  }}
                />
              )}
              {section === 'datasets' && (
                <DatasetManagerView
                  selectedDatasetId={selectedDatasetId}
                  onSelectForTraining={(id) => selectActiveDataset(id || null)}
                  onDatasetsChanged={(preferredId) => void loadWorkspaceData(preferredId, true)}
                  onActivityRecorded={() => void loadWorkspaceData(undefined, true)}
                  onNavigate={handleNavigate}
                />
              )}
              {section === 'models' && (
                <ModelHubView
                  selectedModelId={selectedModelId}
                  activeDataset={activeDataset}
                  onSelectModel={(id) => setSelectedModelId(id)}
                  onTestInPlayground={(modelId) => {
                    setPlaygroundModelRef(`base:${modelId}`);
                    handleNavigate('playground');
                  }}
                  onActivityRecorded={() => void loadWorkspaceData(undefined, true)}
                  onNavigate={handleNavigate}
                />
              )}
              {section === 'studio' && (
                <FineTuningStudioView
                  initialDatasetId={selectedDatasetId}
                  onSelectDataset={(id) => selectActiveDataset(id || null)}
                  onDatasetImported={(ds) => {
                    selectActiveDataset(ds.id);
                    void loadWorkspaceData(ds.id, true);
                  }}
                  initialModelId={selectedModelId}
                  onSelectModel={(id) => setSelectedModelId(id)}
                  onTrainingStarted={(expId) => {
                    void loadWorkspaceData(undefined, true);
                    handleNavigate('monitor', expId);
                  }}
                  onNavigate={handleNavigate}
                />
              )}
              {section === 'monitor' && (
                <TrainingMonitorView
                  activeExperimentId={activeExperimentId}
                  activeDataset={activeDataset}
                  onSelectExperiment={(id) => setActiveExperimentId(id)}
                  onNavigate={handleNavigate}
                />
              )}
              {section === 'playground' && (
                <ModelPlaygroundView
                  initialModelRef={playgroundModelRef}
                  initialDatasetId={selectedDatasetId}
                  onSelectDataset={(id) => selectActiveDataset(id || null)}
                  onActivityRecorded={() => void loadWorkspaceData(undefined, true)}
                />
              )}
              {section === 'evaluation' && (
                <EvaluationCenterView
                  initialDatasetId={selectedDatasetId}
                  onSelectDataset={(id) => selectActiveDataset(id || null)}
                  onDatasetImported={(ds) => {
                    selectActiveDataset(ds.id);
                    void loadWorkspaceData(ds.id, true);
                  }}
                  onActivityRecorded={() => void loadWorkspaceData(undefined, true)}
                  onNavigate={handleNavigate}
                />
              )}
              {section === 'comparison' && (
                <ModelComparisonView
                  initialDatasetId={selectedDatasetId}
                  onSelectDataset={(id) => selectActiveDataset(id || null)}
                  onActivityRecorded={() => void loadWorkspaceData(undefined, true)}
                />
              )}
              {section === 'registry' && (
                <ModelRegistryView
                  activeDataset={activeDataset}
                  onOpenPlayground={(ref) => {
                    setPlaygroundModelRef(ref);
                    handleNavigate('playground');
                  }}
                  onActivityRecorded={() => void loadWorkspaceData(undefined, true)}
                  onNavigate={handleNavigate}
                />
              )}
              {section === 'history' && (
                <ExperimentHistoryView
                  activeDataset={activeDataset}
                  onOpenMonitor={(id) => handleNavigate('monitor', id)}
                  onNavigate={handleNavigate}
                />
              )}
              {section === 'settings' && (
                <SettingsView
                  theme={theme}
                  onToggleTheme={setTheme}
                  onWorkspaceUpdated={() => void loadWorkspaceData(undefined, true)}
                />
              )}
            </Suspense>
          </ErrorBoundary>
        </main>

        {section === 'overview' && (
          <DeferredSection rootMargin="350px 0px" preloadMarginPx={350} minHeightClass="h-[540px]">
            <SiteFooter onNavigate={handleNavigate} theme={theme} />
          </DeferredSection>
        )}

        {/* Floating Bottom Horizontal Liquid Glass Navigation Bar */}
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-2 sm:bottom-3 inset-x-0 z-40 pointer-events-none flex justify-center px-2 sm:px-6"
        >
          <div className="pointer-events-auto w-full max-w-[1320px]">
            <LiquidGlassTabBar
              variant="navbar"
              theme={theme}
              activeId={section}
              onSelect={(id) => handleNavigate(id as NavSection)}
              items={NAV_ITEMS.map((item) => ({
                id: item.id,
                label: item.label,
                shortLabel: item.shortLabel,
                icon: <item.icon className="w-[17px] h-[17px]" />,
                badge: item.id === 'monitor' && runningJobsCount > 0 ? runningJobsCount : undefined,
              }))}
            />
          </div>
        </nav>
      </div>
    </div>
    </ClickSpark>
  );
}
