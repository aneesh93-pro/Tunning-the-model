import { Suspense, useMemo } from 'react';
import { Activity, FlaskConical } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import type { OverviewResponse } from '@/lib/api';
import { useIsDark } from '@/lib/useDarkMode';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import { buildDailyActivitySeries } from '@/utils/skylineSeries';
import type { NavSection } from '@/views/OverviewView';

const ContributionSkyline = lazyWithRetry(
  () => import('@/components/ui/contribution-skyline')
);

interface OverviewChartsSectionProps {
  recentExperiments: OverviewResponse['recentExperiments'];
  recentEvaluations: OverviewResponse['recentEvaluations'];
  activityTimestamps?: string[];
  onNavigate: (section: NavSection, experimentId?: string) => void;
}

export default function OverviewChartsSection({
  recentExperiments,
  recentEvaluations,
  activityTimestamps = [],
  onNavigate,
}: OverviewChartsSectionProps) {
  const isDark = useIsDark();

  const skylineEndDate = useMemo(() => new Date(), [activityTimestamps]);

  const workspaceActivitySeries = useMemo(() => {
    const mergedTimestamps = [
      ...activityTimestamps,
      ...recentExperiments.map((e) => e.createdAt),
      ...recentEvaluations.map((ev) => ev.createdAt),
    ];
    const dedupedOrRaw =
      activityTimestamps.length > 0 ? activityTimestamps : mergedTimestamps;
    return buildDailyActivitySeries(dedupedOrRaw, skylineEndDate);
  }, [activityTimestamps, recentExperiments, recentEvaluations, skylineEndDate]);

  const evalChartData = recentEvaluations
    .slice(0, 6)
    .reverse()
    .map((ev) => ({
      name: ev.modelName.slice(0, 18),
      score:
        ev.accuracy !== null
          ? Number((ev.accuracy * 100).toFixed(1))
          : ev.tokenF1 !== null
            ? Number((ev.tokenF1 * 100).toFixed(1))
            : 0,
      perplexity: ev.perplexity,
    }));

  const expActivityMap = new Map<
    string,
    { date: string; completed: number; failed: number; other: number }
  >();
  for (const exp of recentExperiments) {
    const day = exp.createdAt.slice(0, 10);
    const cur = expActivityMap.get(day) ?? {
      date: day,
      completed: 0,
      failed: 0,
      other: 0,
    };
    if (exp.status === 'completed') cur.completed++;
    else if (exp.status === 'failed') cur.failed++;
    else cur.other++;
    expActivityMap.set(day, cur);
  }
  const activityData = [...expActivityMap.values()];

  return (
    <>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="liquid-glass-surface rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#11141C]/88 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Training Activity
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily completed (blue) vs. failed (red) training runs — tracks workspace reliability over time.
            </p>
          </div>
        </div>
        {activityData.length === 0 ? (
          <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-white/[0.08] rounded-lg p-6">
            <FlaskConical className="w-6 h-6 text-slate-400 mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No training runs recorded yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
              Launch a LoRA or QLoRA experiment in Fine-Tuning Studio to track real runs over time.
            </p>
            <LiquidButton
              type="button"
              size="sm"
              variant="default"
              onClick={() => onNavigate('studio')}
              className="mt-3"
            >
              New Experiment
            </LiquidButton>
          </div>
        ) : (
          <div className="h-56 w-full min-w-0">
            <ResponsiveContainer
              width="100%"
              height={224}
              minWidth={0}
              minHeight={224}
              initialDimension={{ width: 480, height: 224 }}
            >
              <BarChart data={activityData} margin={{ top: 8, right: 12, left: 0, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis allowDecimals={false} width={36} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as {
                      date: string;
                      completed: number;
                      failed: number;
                    };
                    return (
                      <div
                        className={`rounded-lg border px-3 py-2 text-xs shadow-lg backdrop-blur-md space-y-0.5 ${
                          isDark
                            ? 'border-white/15 bg-[#11141C]/95 text-slate-100'
                            : 'border-slate-200 bg-white/95 text-slate-900'
                        }`}
                      >
                        <div className="font-semibold">Date: {label}</div>
                        <div className="font-mono text-blue-600 dark:text-blue-300">
                          Completed runs: {row.completed}
                        </div>
                        <div className="font-mono text-rose-600 dark:text-rose-400">
                          Failed runs: {row.failed}
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar
                  dataKey="completed"
                  name="Completed Runs"
                  fill="#3B82F6"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="failed"
                  name="Failed Runs"
                  fill="#DC2626"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="liquid-glass-surface rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#11141C]/88 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Model Performance
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Held-out test accuracy / token F1 (%) — higher bars mean better predictions; 80% is strong quality.
            </p>
          </div>
        </div>
        {evalChartData.length === 0 ? (
          <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-white/[0.08] rounded-lg p-6">
            <Activity className="w-6 h-6 text-slate-400 mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No evaluation benchmarks yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
              Evaluate a base model or trained adapter against a test split to plot real metrics.
            </p>
            <LiquidButton
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onNavigate('evaluation')}
              className="mt-3"
            >
              Open Evaluation Center
            </LiquidButton>
          </div>
        ) : (
          <div className="h-56 w-full min-w-0">
            <ResponsiveContainer
              width="100%"
              height={224}
              minWidth={0}
              minHeight={224}
              initialDimension={{ width: 480, height: 224 }}
            >
              <BarChart data={evalChartData} margin={{ top: 8, right: 12, left: 0, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis
                  domain={[0, 100]}
                  width={42}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as {
                      name: string;
                      score: number;
                      perplexity: number;
                    };
                    return (
                      <div
                        className={`rounded-lg border px-3 py-2 text-xs shadow-lg backdrop-blur-md space-y-0.5 ${
                          isDark
                            ? 'border-white/15 bg-[#11141C]/95 text-slate-100'
                            : 'border-slate-200 bg-white/95 text-slate-900'
                        }`}
                      >
                        <div className="font-semibold text-blue-600 dark:text-cyan-300">
                          {row.name}
                        </div>
                        <div className="font-mono">Accuracy / F1 Score: {row.score}%</div>
                        <div className="font-mono text-micro text-slate-500 dark:text-slate-300">
                          Perplexity: {row.perplexity} (lower = more confident)
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <ReferenceLine
                  y={80}
                  stroke="#10B981"
                  strokeDasharray="4 4"
                  label={{
                    value: '80% Target',
                    position: 'insideTopRight',
                    fill: '#10B981',
                    fontSize: 10,
                  }}
                />
                <Bar
                  dataKey="score"
                  name="Accuracy / Token F1 (%)"
                  fill="#0EA5E9"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>

    <Suspense
      fallback={
        <div
          className="h-[310px] rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-white/60 dark:bg-[#11141C]/60 animate-pulse"
          aria-hidden="true"
        />
      }
    >
      <ContributionSkyline
        title="Workspace Activity Skyline"
        subtitle="Datasets, training runs, evaluations, comparisons & playground tests"
        data={workspaceActivitySeries}
        endDate={skylineEndDate}
        noun={['studio event', 'studio events']}
        animateToSkylineOnView
        emptyHint="Run training, evaluations, or playground tests to grow towers"
      />
    </Suspense>
    </>
  );
}
