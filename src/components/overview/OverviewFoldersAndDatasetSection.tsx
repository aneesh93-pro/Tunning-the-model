import { useRef } from 'react';
import { Activity, Database, FlaskConical, SquareTerminal, Upload } from 'lucide-react';
import GlassFolder from '@/components/ui/glass-folder-cards';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import type { OverviewResponse } from '@/lib/api';
import { useIsDark } from '@/lib/useDarkMode';
import type { DatasetRecord } from '@/shared/types';
import { MINIMIND_FOLDER_ART } from '@/utils/folderBundles';
import type { NavSection } from '@/views/OverviewView';

interface OverviewFoldersAndDatasetSectionProps {
  stats?: OverviewResponse['stats'];
  recentExperiments: OverviewResponse['recentExperiments'];
  recentModels: OverviewResponse['recentModels'];
  activeDataset?: DatasetRecord | null;
  datasets: DatasetRecord[];
  onSelectDataset?: (datasetId: string) => void;
  onImportDataset?: (file: File) => void;
  onNavigate: (section: NavSection, experimentId?: string) => void;
  onOpenPlayground?: (modelRef: string) => void;
}

export default function OverviewFoldersAndDatasetSection({
  stats,
  recentExperiments,
  recentModels,
  activeDataset,
  datasets,
  onSelectDataset,
  onImportDataset,
  onNavigate,
  onOpenPlayground,
}: OverviewFoldersAndDatasetSectionProps) {
  const isDark = useIsDark();
  const overviewImportInputRef = useRef<HTMLInputElement>(null);

  const datasetFiles =
    datasets.length > 0
      ? datasets.slice(0, 4).map((ds, idx) => ({
          name: ds.name,
          meta: `${ds.rowCount} rows · ${ds.fileType.toUpperCase()}`,
          art: idx === 0 ? ('glacier' as const) : undefined,
        }))
      : [{ name: 'No datasets yet', meta: 'Use ··· to import' }];

  const adapterFiles =
    recentModels.length > 0
      ? recentModels.slice(0, 4).map((m, idx) => ({
          name: m.name,
          meta: `${m.method.toUpperCase()} · ${m.version}`,
          art: idx === 0 ? ('dusk' as const) : undefined,
        }))
      : [{ name: 'No adapters saved', meta: 'Train in Studio' }];

  const experimentFiles =
    recentExperiments.length > 0
      ? recentExperiments.slice(0, 4).map((exp, idx) => ({
          name: exp.name,
          meta: `${exp.method.toUpperCase()} · ${exp.status}`,
          art: idx === 0 ? ('aurora' as const) : undefined,
        }))
      : [{ name: 'No training runs', meta: 'Launch run' }];

  return (
    <>
      {/* Active Workspace Dataset Sync Strip */}
      <SpotlightCard
        spotlightColor={isDark ? 'rgba(37, 99, 235, 0.16)' : 'rgba(37, 99, 235, 0.08)'}
        className="p-4 sm:p-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-micro font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Active Workspace Dataset
                </span>
                {activeDataset && (
                  <span className="rounded px-1.5 py-0.5 text-nano font-mono uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    {activeDataset.status.replace('_', ' ')}
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeDataset ? activeDataset.name : 'No dataset imported yet'}
              </div>
              <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                {activeDataset
                  ? `${activeDataset.format.toUpperCase()} · ${activeDataset.rowCount} rows · ${activeDataset.columnCount} attributes${
                      activeDataset.splits
                        ? ` · train ${activeDataset.splits.trainCount} / val ${activeDataset.splits.valCount} / test ${activeDataset.splits.testCount}`
                        : ''
                    }`
                  : 'Import a CSV, JSON, JSONL, or TXT dataset to populate Studio, Playground, and Evaluation'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {datasets.length > 0 && onSelectDataset && (
              <select
                aria-label="Overview active dataset"
                value={activeDataset?.id ?? ''}
                onChange={(e) => onSelectDataset(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] max-w-[220px]"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.rowCount} rows)
                  </option>
                ))}
              </select>
            )}
            {onImportDataset && (
              <>
                <input
                  ref={overviewImportInputRef}
                  type="file"
                  accept=".csv,.tsv,.json,.jsonl,.ndjson,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportDataset(file);
                    e.target.value = '';
                  }}
                />
                <LiquidButton
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => overviewImportInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import Dataset
                </LiquidButton>
              </>
            )}
            <LiquidButton
              type="button"
              size="sm"
              variant="default"
              onClick={() => onNavigate('studio')}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              Fine-Tune in Studio
            </LiquidButton>
            <LiquidButton
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onNavigate('playground')}
            >
              <SquareTerminal className="w-3.5 h-3.5" />
              Playground
            </LiquidButton>
            <LiquidButton
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onNavigate('evaluation')}
            >
              <Activity className="w-3.5 h-3.5" />
              Evaluate
            </LiquidButton>
          </div>
        </div>
      </SpotlightCard>

      {/* Interactive Glass Folder Collections (Datasets, Registered Adapters, Experiment Runs) */}
      <SpotlightCard
        spotlightColor={isDark ? 'rgba(59, 130, 246, 0.14)' : 'rgba(37, 99, 235, 0.08)'}
        className="relative overflow-hidden p-5 sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 text-slate-900 dark:text-slate-100 opacity-[0.06] dark:opacity-[0.08]"
          style={{
            backgroundImage: 'radial-gradient(currentColor 1.1px, transparent 1.4px)',
            backgroundSize: '22px 22px',
          }}
        />
        <div className="relative space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Workspace Artifact Folders
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hover a frosted folder to peek inside, click to fan out live datasets, trained LoRA adapters, or experiment runs, and open quick actions via the menu key.
              </p>
            </div>
            <span className="text-micro font-mono uppercase tracking-[0.14em] text-blue-600 dark:text-blue-400 shrink-0">
              Hover to lean · Click to open
            </span>
          </div>

          <div
            data-testid="overview-glass-folders"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 items-end justify-items-center gap-x-8 gap-y-12 pt-10 sm:pt-12 pb-2"
          >
            <GlassFolder
              key={`ds-${datasets.map((d) => d.id).slice(0, 4).join('-')}-${isDark ? 'd' : 'l'}`}
              label="Datasets"
              meta={activeDataset ? activeDataset.name : `${datasets.length} corpora`}
              tone={isDark ? 'dark' : 'light'}
              art={MINIMIND_FOLDER_ART.datasets}
              seed={3}
              width={284}
              appearDelay={0}
              action="more"
              labelPlacement="bottom-left"
              files={datasetFiles}
              onFileSelect={(_file, idx) => {
                const ds = datasets[idx];
                if (ds) onSelectDataset?.(ds.id);
                onNavigate('datasets');
              }}
              menu={[
                ...(onImportDataset
                  ? [
                      {
                        label: 'Import Dataset File…',
                        onSelect: () => overviewImportInputRef.current?.click(),
                      },
                    ]
                  : []),
                {
                  label: 'Open Dataset Manager',
                  onSelect: () => onNavigate('datasets'),
                },
                {
                  label: 'Start Fine-Tuning',
                  onSelect: () => onNavigate('studio'),
                },
              ]}
            />

            <GlassFolder
              key={`mod-${recentModels.map((m) => m.id).slice(0, 4).join('-')}-${isDark ? 'd' : 'l'}`}
              label="Adapters"
              meta={`${stats?.totalRegisteredModels ?? recentModels.length} registered`}
              tone={isDark ? 'dark' : 'light'}
              art={MINIMIND_FOLDER_ART.adapters}
              seed={7}
              width={284}
              appearDelay={140}
              action="more"
              labelPlacement="top-left"
              files={adapterFiles}
              onFileSelect={(_file, idx) => {
                const model = recentModels[idx];
                if (model && onOpenPlayground) {
                  onOpenPlayground(`reg:${model.id}`);
                } else {
                  onNavigate('registry');
                }
              }}
              menu={[
                {
                  label: 'Open Model Registry',
                  onSelect: () => onNavigate('registry'),
                },
                {
                  label: 'Test in Playground',
                  onSelect: () => onNavigate('playground'),
                },
                {
                  label: 'Train New Adapter',
                  onSelect: () => onNavigate('studio'),
                },
              ]}
            />

            <GlassFolder
              key={`exp-${recentExperiments.map((e) => e.id).slice(0, 4).join('-')}-${isDark ? 'd' : 'l'}`}
              label="Experiments"
              meta={`${stats?.totalExperiments ?? recentExperiments.length} runs`}
              tone={isDark ? 'dark' : 'light'}
              art={MINIMIND_FOLDER_ART.experiments}
              seed={11}
              width={284}
              appearDelay={280}
              action="none"
              labelPlacement="top-right"
              files={experimentFiles}
              onFileSelect={(_file, idx) => {
                const exp = recentExperiments[idx];
                if (exp) onNavigate('monitor', exp.id);
                else onNavigate('history');
              }}
            />
          </div>
        </div>
      </SpotlightCard>
    </>
  );
}
