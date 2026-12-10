import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  FolderOpen,
  Layers,
  Rocket,
  Trash2,
} from 'lucide-react';
import { DepotOrderButton } from '@/components/ui/depot-order-button';
import GlassFolder from '@/components/ui/glass-folder-cards';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import { api } from '../lib/api';
import { useIsDark } from '../lib/useDarkMode';
import { formatBytes, formatNumber } from '../lib/utils';
import {
  buildAdapterBundleDocs,
  mapAdapterBundleForGlass,
  MINIMIND_FOLDER_ART,
  type AdapterBundleDocId,
} from '../utils/folderBundles';
import type { DatasetRecord, RegisteredModelRecord } from '../shared/types';
import type { NavSection } from './OverviewView';

interface ModelRegistryViewProps {
  activeDataset?: DatasetRecord | null;
  onOpenPlayground: (modelRef: string) => void;
  onActivityRecorded?: () => void;
  onNavigate: (section: NavSection) => void;
}

export function ModelRegistryView({
  activeDataset,
  onOpenPlayground,
  onActivityRecorded,
  onNavigate,
}: ModelRegistryViewProps) {
  const isDark = useIsDark();
  const [models, setModels] = useState<RegisteredModelRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [bundleOpen, setBundleOpen] = useState(true);
  const [selectedDocId, setSelectedDocId] = useState<AdapterBundleDocId>('config');
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedCard, setSelectedCard] = useState<RegisteredModelRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<RegisteredModelRecord | null>(null);
  const [deployModal, setDeployModal] = useState<RegisteredModelRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRegistry = async () => {
    setLoading(true);
    try {
      const list = await api.getRegistryModels();
      setModels(list);
      setInspectedId((prev) => (prev && list.some((m) => m.id === prev) ? prev : list[0]?.id ?? null));
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRegistry();
  }, []);

  const inspectedModel = models.find((m) => m.id === inspectedId) ?? models[0] ?? null;

  const handleCopySnippet = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleToggleDeploy = async (m: RegisteredModelRecord) => {
    const next = m.status === 'deployed' ? 'ready' : 'deployed';
    try {
      const updated = await api.deployModel(m.id, next);
      setModels((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
      setError(null);
      if (next === 'deployed') setDeployModal(updated);
      onActivityRecorded?.();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.deleteRegisteredModel(confirmDelete.id);
      setConfirmDelete(null);
      await loadRegistry();
      onActivityRecorded?.();
    } catch (err) {
      setError((err as Error).message);
      setConfirmDelete(null);
    }
  };

  const handleExportModelCard = (m: RegisteredModelRecord) => {
    const md = `# ${m.name} (${m.version})

## Model Details
- **Base Model**: ${m.baseModelName} (\`${m.baseModelId}\`)
- **Method**: ${m.method.toUpperCase()}
- **Dataset**: ${m.datasetName}
- **Trainable Parameters**: ${formatNumber(m.trainableParams)}
- **Adapter Size**: ${formatBytes(m.adapterSizeBytes)}
- **Created**: ${m.createdAt}

## Evaluation Metrics
- **Accuracy / Exact Match**: ${m.latestAccuracy !== null ? `${(m.latestAccuracy * 100).toFixed(2)}%` : 'Not evaluated'}
- **Macro F1 / Token F1**: ${m.latestMacroF1 !== null ? `${(m.latestMacroF1 * 100).toFixed(2)}%` : 'Not evaluated'}
- **Perplexity**: ${m.latestPerplexity ?? 'Not evaluated'}

## Training Configuration
\`\`\`json
${JSON.stringify(m.trainingConfig, null, 2)}
\`\`\`
`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${m.name}-model-card.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const triggerAdapterDownload = async (m: RegisteredModelRecord) => {
    setError(null);
    try {
      const res = await fetch(`/api/models/${m.id}/download`);
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok) {
        const errText = await res.text();
        let message = `Adapter download failed (HTTP ${res.status}).`;
        try {
          const parsed = JSON.parse(errText) as { error?: string };
          if (typeof parsed?.error === 'string' && parsed.error.trim()) {
            message = parsed.error;
          }
        } catch {
          // keep clean HTTP fallback
        }
        throw new Error(message);
      }
      if (contentType.toLowerCase().includes('text/html')) {
        throw new Error('Adapter download returned HTML instead of an archive. Please retry.');
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') ?? '';
      const match = disposition.match(/filename="([^"]+)"/i);
      const fileName = match?.[1] || `${m.name}-${m.version}.zip`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      onActivityRecorded?.();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
            Model Registry
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage trained LoRA &amp; QLoRA adapters, download reproducible artifact bundles, export model cards, or deploy inference endpoints.
          </p>
        </div>
        <LiquidButton
          type="button"
          variant="default"
          onClick={() => onNavigate('studio')}
          className="shrink-0"
        >
          Train New Adapter
        </LiquidButton>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {activeDataset && (() => {
        const matchingCount = models.filter((m) => m.datasetId === activeDataset.id).length;
        return (
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/[0.06] px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Database className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-slate-700 dark:text-slate-200 truncate">
                Active Dataset:{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeDataset.name}
                </strong>{' '}
                — {matchingCount} registered {matchingCount === 1 ? 'adapter' : 'adapters'} trained on this dataset.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-medium hover:underline shrink-0 self-start sm:self-auto"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              Train Adapter on {activeDataset.name}
            </button>
          </div>
        );
      })()}

      {loading ? (
        <div className="p-8 text-xs text-slate-500">Loading registered models...</div>
      ) : models.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] p-12 text-center">
          <Layers className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No saved adapters in Model Registry
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Completed training runs automatically register versioned adapters here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {inspectedModel && (() => {
            const bundleDocs = buildAdapterBundleDocs(inspectedModel);
            const mappedGlassDocs = mapAdapterBundleForGlass(bundleDocs);
            const activeDoc =
              bundleDocs.find((d) => d.id === selectedDocId) ?? bundleDocs[0];
            return (
              <section
                aria-label="Adapter Artifact Bundle Inspector"
                className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/95 dark:bg-[#11141C]/95 p-5 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Adapter Artifact Bundle — {inspectedModel.name} ({inspectedModel.version})
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Flip open the frosted PEFT folder, click any artifact sheet to inspect its config or weights, or trigger quick actions via the menu key.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setBundleOpen((prev) => !prev)}
                      className="px-2.5 py-1 text-micro font-medium rounded-lg border border-slate-200 dark:border-white/[0.12] bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:border-indigo-500/50 transition-colors"
                    >
                      {bundleOpen ? 'Close Folder' : 'Open Folder'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div
                    data-testid="registry-folder-stage"
                    className="lg:col-span-6 relative flex items-center justify-center rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-gradient-to-br from-slate-50/90 to-slate-100/80 dark:from-[#0C1018]/95 dark:to-[#080A0F]/95 py-10 px-4 min-h-[340px]"
                  >
                    <GlassFolder
                      key={`${inspectedModel.id}-${isDark ? 'd' : 'l'}`}
                      label={`${inspectedModel.method.toUpperCase()} Bundle`}
                      meta={`${inspectedModel.version} · ${formatBytes(inspectedModel.adapterSizeBytes)}`}
                      tone={isDark ? 'dark' : 'light'}
                      art={MINIMIND_FOLDER_ART.adapters}
                      seed={9}
                      width={300}
                      appear={false}
                      open={bundleOpen}
                      onOpenChange={setBundleOpen}
                      action="more"
                      files={mappedGlassDocs.map((g) => g.file)}
                      onFileSelect={(_file, index) => {
                        const doc = mappedGlassDocs[index]?.item;
                        if (!doc) return;
                        setSelectedDocId(doc.id);
                      }}
                      menu={[
                        {
                          label: 'Test in Playground',
                          onSelect: () => onOpenPlayground(`reg:${inspectedModel.id}`),
                        },
                        {
                          label: 'Export Model Card',
                          onSelect: () => handleExportModelCard(inspectedModel),
                        },
                        {
                          label: 'Delete Adapter',
                          danger: true,
                          onSelect: () => setConfirmDelete(inspectedModel),
                        },
                      ]}
                    />
                  </div>

                  <div className="lg:col-span-6 space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {bundleDocs.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setSelectedDocId(doc.id)}
                          className={`px-2.5 py-1 text-micro font-mono rounded-md border transition-colors ${
                            activeDoc.id === doc.id
                              ? 'border-indigo-500 bg-indigo-600 text-white'
                              : 'border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          {doc.fileName}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#090B10] overflow-hidden">
                      <div className="px-3.5 py-2 border-b border-slate-200 dark:border-white/[0.06] flex items-center justify-between gap-2">
                        <span className="font-mono text-micro font-medium text-slate-700 dark:text-slate-200 truncate">
                          {activeDoc.fileName} — {activeDoc.subtitle}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopySnippet(activeDoc.previewCode)}
                          className="inline-flex items-center gap-1 text-micro text-slate-500 hover:text-indigo-500 shrink-0"
                        >
                          {copiedCode ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-500" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="p-3.5 text-micro font-mono text-slate-800 dark:text-slate-200 overflow-x-auto max-h-48">
                        {activeDoc.previewCode}
                      </pre>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <LiquidButton
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedCard(inspectedModel)}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Open Full Model Card
                      </LiquidButton>
                      <LiquidButton
                        type="button"
                        size="sm"
                        variant="default"
                        onClick={() => onOpenPlayground(`reg:${inspectedModel.id}`)}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Launch Playground
                      </LiquidButton>
                      <DepotOrderButton
                        key={inspectedModel.id}
                        size="sm"
                        theme={isDark ? 'dark' : 'light'}
                        brandMark="MINIMIND"
                        icon={<Download className="w-3.5 h-3.5" />}
                        label={`Export Adapter .zip (${formatBytes(inspectedModel.adapterSizeBytes)})`}
                        doneLabel="Adapter Packaged"
                        runningMessage={`Packaging ${inspectedModel.name} adapter bundle…`}
                        doneMessage={`${inspectedModel.name} adapter archive packaged and download started.`}
                        onOrder={() => void triggerAdapterDownload(inspectedModel)}
                      />
                    </div>
                  </div>
                </div>
              </section>
            );
          })()}

          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/[0.08] text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-medium">Adapter Name</th>
                  <th className="py-3 px-4 font-medium">Base Model</th>
                  <th className="py-3 px-4 font-medium">Method</th>
                  <th className="py-3 px-4 font-medium">Dataset</th>
                  <th className="py-3 px-4 font-medium text-right">Size</th>
                  <th className="py-3 px-4 font-medium text-right">Latest Metric</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                {models.map((m) => {
                  const isInspected = m.id === inspectedModel?.id;
                  return (
                    <tr
                      key={m.id}
                      className={
                        isInspected
                          ? 'bg-indigo-500/[0.06] dark:bg-indigo-500/[0.09]'
                          : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                      }
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedId(m.id);
                            setBundleOpen(true);
                          }}
                          className="text-left group"
                        >
                          <div className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-500 transition-colors">
                            {m.name}
                          </div>
                          <div className="font-mono text-micro text-slate-500">
                            {m.version} · {formatNumber(m.trainableParams)} params
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{m.baseModelName}</td>
                      <td className="py-3 px-4 font-mono uppercase">{m.method}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <span>{m.datasetName}</span>
                          {activeDataset && m.datasetId === activeDataset.id && (
                            <span className="rounded px-1.5 py-0.5 text-nano font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400">
                              active
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatBytes(m.adapterSizeBytes)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {m.latestAccuracy !== null
                          ? `${(m.latestAccuracy * 100).toFixed(1)}%`
                          : m.latestPerplexity !== null
                            ? `PPL ${m.latestPerplexity}`
                            : 'Not evaluated'}
                      </td>
                      <td className="py-3 px-4 font-mono capitalize">
                        <span
                          className={
                            m.status === 'deployed'
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedId(m.id);
                              setBundleOpen(true);
                            }}
                            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                          >
                            <FolderOpen className="w-3 h-3" />
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenPlayground(`reg:${m.id}`)}
                            className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Playground
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleDeploy(m)}
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-blue-500 whitespace-nowrap"
                          >
                            <Rocket className="w-3 h-3" />
                            {m.status === 'deployed' ? 'Undeploy' : 'Deploy'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCard(m)}
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-blue-500 whitespace-nowrap"
                          >
                            <FileText className="w-3 h-3" />
                            Card
                          </button>
                          <a
                            href={`/api/models/${m.id}/download`}
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-blue-500 whitespace-nowrap"
                          >
                            <Download className="w-3 h-3" />
                            .zip
                          </a>
                          <button
                            type="button"
                            aria-label={`Delete ${m.name}`}
                            onClick={() => setConfirmDelete(m)}
                            className="text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Model Card Modal */}
      {selectedCard && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#11141C] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">{selectedCard.name} — Model Card</h2>
              <span className="font-mono text-xs text-slate-500">{selectedCard.version}</span>
            </div>
            <pre className="p-3 rounded-lg bg-slate-100 dark:bg-[#090B10] text-micro font-mono overflow-x-auto max-h-72">
              {JSON.stringify(selectedCard.trainingConfig, null, 2)}
            </pre>
            <div className="flex justify-end gap-2">
              <LiquidButton
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleExportModelCard(selectedCard)}
              >
                Export README.md
              </LiquidButton>
              <LiquidButton
                type="button"
                size="sm"
                variant="default"
                onClick={() => setSelectedCard(null)}
              >
                Close
              </LiquidButton>
            </div>
          </div>
        </div>
      )}

      {/* Inference API Snippet Modal */}
      {deployModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#11141C] p-6 space-y-4">
            <h2 className="text-base font-semibold">
              Inference Endpoint Active: {deployModal.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Send streaming inference requests directly against this registered adapter via POST /api/inference/chat:
            </p>
            <pre className="p-3 rounded-lg bg-[#090B10] text-slate-200 text-micro font-mono overflow-x-auto">
{`curl -N -X POST ${window.location.origin}/api/inference/chat \\
  -H "Content-Type: application/json" \\
  -d '{"modelRef":"reg:${deployModal.id}","prompt":"I lost my debit card"}'`}
            </pre>
            <div className="flex justify-end">
              <LiquidButton
                type="button"
                size="sm"
                variant="default"
                onClick={() => setDeployModal(null)}
              >
                Done
              </LiquidButton>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#11141C] p-6 space-y-4">
            <h2 className="text-base font-semibold">Delete Registered Adapter?</h2>
            <p className="text-xs text-slate-500">
              Remove <span className="font-mono">{confirmDelete.name}</span> from the Model Registry?
            </p>
            <div className="flex justify-end gap-2">
              <LiquidButton
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </LiquidButton>
              <button
                type="button"
                onClick={handleDelete}
                className="px-3.5 py-2 text-xs rounded-lg bg-red-600 text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
