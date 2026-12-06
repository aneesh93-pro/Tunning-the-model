import {
  Activity,
  Cpu,
  Database,
  FlaskConical,
  Layers,
  SquareTerminal,
  Target,
} from 'lucide-react';
import { CountUp } from '@/components/reactbits/CountUp';
import GlassIcons, { type GlassIconsItem } from '@/components/reactbits/GlassIcons';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import type { OverviewResponse } from '@/lib/api';
import { useIsDark } from '@/lib/useDarkMode';
import { formatDuration } from '@/lib/utils';
import type { NavSection } from '@/views/OverviewView';

interface OverviewKpiAndModulesSectionProps {
  stats?: OverviewResponse['stats'];
  onNavigate: (section: NavSection, experimentId?: string) => void;
}

export default function OverviewKpiAndModulesSection({
  stats,
  onNavigate,
}: OverviewKpiAndModulesSectionProps) {
  const isDark = useIsDark();
  const latest = stats?.latestPerformance;

  return (
    <>
      {/* Primary KPI Grid (real backend metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active &amp; Total Runs
            </span>
            <FlaskConical className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
              <CountUp to={stats?.activeRuns ?? 0} trigger="load" duration={0.6} separator="," />
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              active · <CountUp to={stats?.totalExperiments ?? 0} trigger="load" duration={0.75} separator="," /> total
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {stats?.completedRuns ?? 0} completed · {stats?.failedRuns ?? 0} failed
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Datasets &amp; Models
            </span>
            <Layers className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
              <CountUp to={stats?.totalDatasets ?? 0} trigger="load" duration={0.75} separator="," />
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              datasets · {stats?.totalRegisteredModels ?? 0} adapters
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {stats?.totalPretrainedModels ?? 25} catalog models ready
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Latest Performance
            </span>
            <Target className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3 text-2xl font-semibold text-slate-900 dark:text-slate-50 font-mono tabular-nums">
            {latest
              ? latest.accuracy !== null
                ? `${(latest.accuracy * 100).toFixed(1)}%`
                : `PPL ${latest.perplexity}`
              : 'No runs yet'}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate">
            {latest
              ? `${latest.modelName} · PPL ${latest.perplexity}`
              : 'Run evaluation after training'}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Trainable Parameters
            </span>
            <Activity className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-3 text-2xl font-semibold text-slate-900 dark:text-slate-50 font-mono tabular-nums">
            <CountUp to={stats?.totalTrainableParams ?? 0} trigger="load" duration={0.85} separator="," />
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Avg duration: {formatDuration(stats?.avgDurationMs)}
          </p>
        </SpotlightCard>
      </div>

      {/* Quick Studio Modules — ReactBits GlassIcons */}
      <SpotlightCard
        spotlightColor={isDark ? 'rgba(59, 130, 246, 0.12)' : 'rgba(37, 99, 235, 0.07)'}
        className="p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Interactive Studio Modules
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select a workspace module — preprocess &amp; download datasets, test NVIDIA NIM / Z.ai / ChatGPT / Claude / Gemini / DeepSeek, or train LoRA adapters
            </p>
          </div>
          <span className="text-micro font-mono text-slate-500 dark:text-slate-400">
            {stats?.totalPretrainedModels ?? 25} models · {stats?.totalDatasets ?? 0} datasets
          </span>
        </div>

        <div className="py-2 pb-6">
          <GlassIcons
            size={68}
            gap={52}
            columns={6}
            roundness={0.55}
            refraction={0.75}
            bevel={0.55}
            frost={0.22}
            shine={0.85}
            tint={isDark ? '#dfdfdf' : '#ffffff'}
            tintOpacity={isDark ? 0.18 : 0.28}
            plate="tilt"
            tilt={26}
            hover="lift"
            labels="always"
            intro={false}
            theme={isDark ? 'dark' : 'light'}
            items={[
              {
                id: 'datasets',
                icon: <Database />,
                color: 'blue',
                label: 'Dataset Manager',
                onClick: () => onNavigate('datasets'),
              },
              {
                id: 'models',
                icon: <Cpu />,
                color: 'purple',
                label: 'AI Model Hub',
                onClick: () => onNavigate('models'),
              },
              {
                id: 'studio',
                icon: <FlaskConical />,
                color: 'indigo',
                label: 'LoRA Studio',
                onClick: () => onNavigate('studio'),
              },
              {
                id: 'playground',
                icon: <SquareTerminal />,
                color: 'teal',
                label: 'Playground',
                onClick: () => onNavigate('playground'),
              },
              {
                id: 'evaluation',
                icon: <Activity />,
                color: 'orange',
                label: 'Evaluation',
                onClick: () => onNavigate('evaluation'),
              },
              {
                id: 'registry',
                icon: <Layers />,
                color: 'green',
                label: 'Model Registry',
                onClick: () => onNavigate('registry'),
              },
            ] satisfies GlassIconsItem[]}
          />
        </div>
      </SpotlightCard>
    </>
  );
}
