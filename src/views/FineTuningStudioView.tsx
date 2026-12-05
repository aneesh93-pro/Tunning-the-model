import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import FolderFloat from '../components/reactbits/FolderFloat';
import { ModelSelectionRail } from '../components/ModelSelectionRail';
import { AiOrb } from '@/components/ui/ai-orb';
import { LiquidButton, MetalButton } from '@/components/ui/liquid-glass-button';
import { api } from '../lib/api';
import { useIsDark } from '../lib/useDarkMode';
import {
  buildExperimentDefaultsFromDataset,
  pickPreferredDatasetId,
} from '../utils/datasetSelection';
import { resolveTrainingRecipe, TRAINING_RECIPES } from '../utils/trainingRecipes';
import { estimateTrainingMemory, getModelById, PRETRAINED_MODELS } from '../ml/modelCatalog';
import { formatDuration, formatNumber } from '../lib/utils';
import type {
  DatasetRecord,
  HardwareTelemetry,
  ModelSpec,
  TrainingConfig,
  TrainingMethod,
} from '../shared/types';
import type { NavSection } from './OverviewView';

const ALL_TRAINING_METHODS: Array<{ id: TrainingMethod; label: string; hint: string }> = [
  { id: 'lora', label: 'LoRA', hint: 'Low-Rank Adaptation' },
  { id: 'qlora', label: 'QLoRA', hint: '4-bit NF4/FP4 Quantized LoRA' },
  { id: 'full', label: 'Full', hint: 'Full-Weight Fine-Tuning' },
];

interface FineTuningStudioViewProps {
  initialDatasetId: string | null;
  onSelectDataset?: (datasetId: string) => void;
  onDatasetImported?: (dataset: DatasetRecord) => void;
  initialModelId: string;
  onSelectModel?: (modelId: string) => void;
  onTrainingStarted: (experimentId: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function FineTuningStudioView({
  initialDatasetId,
  onSelectDataset,
  onDatasetImported,
  initialModelId,
  onSelectModel,
  onTrainingStarted,
}: FineTuningStudioViewProps) {
  const isDark = useIsDark();
  const [datasets, setDatasets] = useState<DatasetRecord[]>([]);
  const [availableModels, setAvailableModels] = useState<ModelSpec[]>(PRETRAINED_MODELS);
  const [hardware, setHardware] = useState<HardwareTelemetry | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showModelWall, setShowModelWall] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [importingFile, setImportingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appliedRecipeNotice, setAppliedRecipeNotice] = useState<{
    label: string;
    summary: string;
  } | null>(null);

  const [experimentName, setExperimentName] = useState('Custom Dataset LoRA v1');
  const [description, setDescription] = useState(
    'Supervised fine-tuning with low-rank adaptation on held-out split.'
  );
  const userEditedNameRef = useRef(false);
  const userEditedDescRef = useRef(false);
  const studioFileInputRef = useRef<HTMLInputElement | null>(null);
  const [datasetId, setDatasetId] = useState(initialDatasetId || '');
  const [modelId, setModelId] = useState(initialModelId || PRETRAINED_MODELS[1].id);
  const [method, setMethod] = useState<TrainingMethod>('lora');

  // LoRA defaults
  const [loraR, setLoraR] = useState(8);
  const [loraAlpha, setLoraAlpha] = useState(16);
  const [loraDropout, setLoraDropout] = useState(0.05);
  const [bias, setBias] = useState<'none' | 'all' | 'lora_only'>('none');
  const [targetModules, setTargetModules] = useState<string[]>(['q_proj', 'v_proj']);

  // QLoRA defaults
  const [quantType, setQuantType] = useState<'nf4' | 'fp4'>('nf4');
  const [doubleQuant, setDoubleQuant] = useState(true);
  const [computeDtype, setComputeDtype] = useState<'bfloat16' | 'float16' | 'float32'>('bfloat16');
  const [gradientCheckpointing, setGradientCheckpointing] = useState(true);

  // Optimization defaults
  const [learningRate, setLearningRate] = useState(0.035);
  const [epochs, setEpochs] = useState(14);
  const [batchSize, setBatchSize] = useState(4);
  const [gradientAccumulation, setGradientAccumulation] = useState(1);
  const [maxSeqLength, setMaxSeqLength] = useState(256);
  const [weightDecay, setWeightDecay] = useState(0.005);
  const [warmupRatio, setWarmupRatio] = useState(0.1);
  const [optimizer, setOptimizer] = useState<'adamw' | 'sgd'>('adamw');
  const [scheduler, setScheduler] = useState<'cosine' | 'linear' | 'constant'>('cosine');
  const [earlyStoppingPatience, setEarlyStoppingPatience] = useState(4);
  const [seed, setSeed] = useState(42);

  useEffect(() => {
    Promise.all([api.getDatasets(), api.getAvailableModels()])
      .then(([ds, avail]) => {
        setDatasets(ds);
        if (avail.models?.length) {
          setAvailableModels(avail.models);
        }
        setHardware(avail.hardware);
        const preferred = pickPreferredDatasetId(ds, initialDatasetId || datasetId);
        if (preferred) setDatasetId(preferred);
      })
      .catch((err) => {
        setError((err as Error).message);
      });

    const hwInterval = window.setInterval(() => {
      api
        .getHardware()
        .then(setHardware)
        .catch(() => undefined);
    }, 5000);
    return () => window.clearInterval(hwInterval);
  }, []);

  useEffect(() => {
    if (!initialDatasetId) return;
    setDatasetId(initialDatasetId);
    if (!datasets.some((d) => d.id === initialDatasetId)) {
      api
        .getDatasets()
        .then((ds) => setDatasets(ds))
        .catch(() => undefined);
    }
  }, [initialDatasetId]);

  useEffect(() => {
    if (initialModelId) setModelId(initialModelId);
  }, [initialModelId]);

  const modelSpec = useMemo(
    () =>
      availableModels.find((m) => m.id === modelId) ||
      getModelById(modelId) ||
      availableModels[0] ||
      PRETRAINED_MODELS[0],
    [availableModels, modelId]
  );

  const isMethodSupported = modelSpec.supportedMethods.includes(method);

  // Synchronize architecture-specific target modules & compatible default method whenever base model changes
  useEffect(() => {
    const valid = targetModules.filter((m) => modelSpec.targetModules.includes(m));
    if (valid.length === 0) {
      setTargetModules(modelSpec.targetModules.slice(0, 2));
    } else if (valid.length !== targetModules.length) {
      setTargetModules(valid);
    }
    if (modelSpec.supportedMethods.length > 0 && !modelSpec.supportedMethods.includes(method)) {
      setMethod(modelSpec.supportedMethods.includes('lora') ? 'lora' : modelSpec.supportedMethods[0]);
    }
  }, [modelSpec.id]);

  const memoryEstimate = useMemo(
    () =>
      estimateTrainingMemory(
        modelSpec,
        method,
        loraR,
        targetModules,
        batchSize,
        maxSeqLength,
        gradientCheckpointing,
        hardware?.totalMemoryGb ?? 12
      ),
    [
      modelSpec,
      method,
      loraR,
      targetModules,
      batchSize,
      maxSeqLength,
      gradientCheckpointing,
      hardware,
    ]
  );

  const selectedDataset = datasets.find((d) => d.id === datasetId);

  useEffect(() => {
    if (!selectedDataset) return;
    const defaults = buildExperimentDefaultsFromDataset(selectedDataset, method);
    if (!userEditedNameRef.current) {
      setExperimentName(defaults.experimentName);
    }
    if (!userEditedDescRef.current) {
      setDescription(defaults.description);
    }
  }, [selectedDataset?.id, method]);

  const handleStudioFileImport = async (file: File) => {
    setImportingFile(true);
    setError(null);
    try {
      const created = await api.uploadDatasetFile(file);
      const updatedList = await api.getDatasets();
      setDatasets(updatedList);
      setDatasetId(created.id);
      onSelectDataset?.(created.id);
      onDatasetImported?.(created);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setImportingFile(false);
    }
  };

  const scheduleEstimate = useMemo(() => {
    const trainRows = selectedDataset?.splits?.trainCount ?? selectedDataset?.rowCount ?? 12;
    const effectiveBatch = Math.max(1, batchSize * Math.max(1, gradientAccumulation));
    const stepsPerEpoch = Math.max(1, Math.ceil(trainRows / effectiveBatch));
    const totalSteps = stepsPerEpoch * Math.max(1, epochs);
    const msPerStep =
      (method === 'qlora' ? 210 : method === 'full' ? 285 : 165) *
      Math.max(1, Math.log2(modelSpec.parameterBillions + 1.5) * 0.55);
    const estimatedRuntimeMs = Math.round(totalSteps * msPerStep);
    return { trainRows, stepsPerEpoch, totalSteps, estimatedRuntimeMs };
  }, [selectedDataset, batchSize, gradientAccumulation, epochs, method, modelSpec.parameterBillions]);

  const toggleModule = (mod: string) => {
    setTargetModules((prev) =>
      prev.includes(mod) ? (prev.length > 1 ? prev.filter((x) => x !== mod) : prev) : [...prev, mod]
    );
  };

  const handleApplyRecipe = (recipeId: string) => {
    const applied = resolveTrainingRecipe(recipeId, modelSpec);
    if (!applied) return;
    const { recipe, method: resolvedMethod, methodAdjusted } = applied;
    setMethod(resolvedMethod);
    setLoraR(recipe.loraR);
    setLoraAlpha(recipe.loraAlpha);
    setLoraDropout(recipe.loraDropout);
    setQuantType(recipe.quantType);
    setDoubleQuant(recipe.doubleQuant);
    setComputeDtype(recipe.computeDtype);
    setGradientCheckpointing(recipe.gradientCheckpointing);
    setLearningRate(recipe.learningRate);
    setEpochs(recipe.epochs);
    setBatchSize(recipe.batchSize);
    setGradientAccumulation(recipe.gradientAccumulation);
    setMaxSeqLength(recipe.maxSeqLength);
    setWeightDecay(recipe.weightDecay);
    setWarmupRatio(recipe.warmupRatio);
    setOptimizer(recipe.optimizer);
    setScheduler(recipe.scheduler);
    setEarlyStoppingPatience(recipe.earlyStoppingPatience);
    setError(null);
    setAppliedRecipeNotice({
      label: recipe.label,
      summary: methodAdjusted
        ? `${recipe.summary} (Method adapted to ${resolvedMethod.toUpperCase()} for ${modelSpec.name}.)`
        : recipe.summary,
    });
  };

  const handleLaunch = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const cfg: TrainingConfig = {
        experimentName: experimentName.trim(),
        description: description.trim(),
        datasetId,
        modelId: modelSpec.id,
        method,
        loraR,
        loraAlpha,
        loraDropout,
        targetModules,
        bias,
        quantizationBits: method === 'qlora' ? 4 : 16,
        quantType,
        doubleQuant,
        computeDtype,
        gradientCheckpointing,
        learningRate,
        epochs,
        batchSize,
        gradientAccumulation,
        maxSeqLength,
        weightDecay,
        warmupRatio,
        optimizer,
        scheduler,
        earlyStoppingPatience,
        seed,
      };
      const exp = await api.startTraining(cfg);
      setShowConfirm(false);
      onTrainingStarted(exp.id);
    } catch (err) {
      setError((err as Error).message);
      setShowConfirm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
            Fine-Tuning Studio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Configure LoRA, 4-bit NF4 QLoRA, optimizer schedules, and hardware memory constraints before launching training.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <AiOrb
            state={submitting ? 'tool-call' : error ? 'error' : showConfirm ? 'waiting-approval' : 'idle'}
            size="sm"
            showLabel
            label={
              submitting
                ? 'Starting job'
                : error
                  ? 'Config invalid'
                  : showConfirm
                    ? 'Awaiting launch'
                    : 'Config ready'
            }
          />
          <LiquidButton
            type="button"
            variant="default"
            size="lg"
            disabled={!isMethodSupported}
            onClick={() => {
              if (!isMethodSupported) {
                setError(
                  `${modelSpec.name} does not support ${method.toUpperCase()}. Supported methods: ${modelSpec.supportedMethods.map((m) => m.toUpperCase()).join(', ')}.`
                );
                return;
              }
              if (!datasetId) {
                setError('Select a preprocessed dataset first.');
                return;
              }
              if (!experimentName.trim()) {
                setError('Experiment name is required.');
                return;
              }
              const needsLora = method === 'lora' || method === 'qlora';
              if (
                (needsLora && (!Number.isFinite(loraR) || loraR < 1 || !Number.isFinite(loraAlpha) || loraAlpha < 1)) ||
                !Number.isFinite(learningRate) ||
                learningRate <= 0 ||
                !Number.isFinite(epochs) ||
                epochs < 1 ||
                !Number.isFinite(batchSize) ||
                batchSize < 1 ||
                !Number.isFinite(maxSeqLength) ||
                maxSeqLength < 64
              ) {
                setError('Enter valid positive numeric hyperparameters (Rank, Alpha, LR, Epochs, Batch Size, Seq Length).');
                return;
              }
              setError(null);
              setShowConfirm(true);
            }}
            className="shrink-0 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Start Training
          </LiquidButton>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Config Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Experiment, Dataset & Model */}
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              1. Experiment Target &amp; Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Experiment Name
                </label>
                <input
                  type="text"
                  value={experimentName}
                  onChange={(e) => {
                    userEditedNameRef.current = true;
                    setExperimentName(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Training Dataset
                  </label>
                  <button
                    type="button"
                    disabled={importingFile}
                    onClick={() => studioFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50"
                  >
                    <Upload className="w-3 h-3" />
                    {importingFile ? 'Importing...' : 'Import Dataset'}
                  </button>
                  <input
                    ref={studioFileInputRef}
                    type="file"
                    accept=".csv,.tsv,.json,.jsonl,.ndjson,.txt,text/csv,text/tab-separated-values,application/json,text/plain"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleStudioFileImport(f);
                      e.target.value = '';
                    }}
                    className="sr-only"
                    aria-label="Import training dataset file"
                  />
                </div>
                <select
                  aria-label="Training Dataset"
                  value={datasetId}
                  onChange={(e) => {
                    setDatasetId(e.target.value);
                    onSelectDataset?.(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10]"
                >
                  {datasets.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.status === 'training_ready' ? 'ready' : `${d.rowCount} rows · auto-split`})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Pretrained Base Model
                  </label>
                  <button
                    type="button"
                    aria-expanded={showModelWall}
                    onClick={() => setShowModelWall((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <Layers className="w-3 h-3" />
                    {showModelWall ? 'Hide Model Wall' : 'Browse Model Wall'}
                  </button>
                </div>
                <select
                  aria-label="Pretrained Base Model"
                  value={modelId}
                  onChange={(e) => {
                    setModelId(e.target.value);
                    onSelectModel?.(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10]"
                >
                  <optgroup label="Open SLMs &amp; Local Weights">
                    {availableModels
                      .filter(
                        (m) =>
                          m.trainableLocally !== false &&
                          m.aiTool !== 'NVIDIA NIM' &&
                          m.aiTool !== 'Z.ai'
                      )
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.parameterCount})
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="NVIDIA NIM &amp; Z.ai Models">
                    {availableModels
                      .filter((m) => m.aiTool === 'NVIDIA NIM' || m.aiTool === 'Z.ai')
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          [{m.aiTool}] {m.name} ({m.parameterCount})
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Cloud &amp; Frontier Models (Evaluation &amp; QLoRA Profile)">
                    {availableModels
                      .filter(
                        (m) =>
                          m.trainableLocally === false &&
                          m.aiTool !== 'NVIDIA NIM' &&
                          m.aiTool !== 'Z.ai'
                      )
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          [{m.aiTool ?? m.source}] {m.name} ({m.parameterCount})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Fine-Tuning Method
                </label>
                <div
                  role="radiogroup"
                  aria-label="Fine-Tuning Method"
                  className="grid grid-cols-3 gap-1.5"
                >
                  {ALL_TRAINING_METHODS.map((item) => {
                    const supported = modelSpec.supportedMethods.includes(item.id);
                    const active = method === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={!supported}
                        title={
                          supported
                            ? item.hint
                            : `${item.label} is not supported on ${modelSpec.name}`
                        }
                        onClick={() => setMethod(item.id)}
                        className={`px-2 py-1.5 rounded-lg border text-xs font-mono font-medium transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : supported
                              ? 'border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] text-slate-700 dark:text-slate-200 hover:border-blue-500/40'
                              : 'border-slate-200/70 dark:border-white/[0.05] bg-slate-100/60 dark:bg-white/[0.02] text-slate-400 dark:text-slate-600 cursor-not-allowed line-through'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {ALL_TRAINING_METHODS.find((m) => m.id === method)?.hint} ·{' '}
                  {modelSpec.trainableLocally !== false
                    ? 'Local CPU/GPU PEFT & weight training'
                    : 'Frontier / Cloud reference profile'}
                </p>
              </div>
            </div>
            {showModelWall && (
              <div className="pt-2">
                <ModelSelectionRail
                  compact
                  models={availableModels}
                  selectedModelId={modelId}
                  onSelectModel={(id) => {
                    setModelId(id);
                    onSelectModel?.(id);
                  }}
                  primaryActionLabel="Use This Model"
                  onPrimaryAction={(m) => {
                    setModelId(m.id);
                    onSelectModel?.(m.id);
                    setShowModelWall(false);
                  }}
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Experiment Hypothesis / Notes
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => {
                  userEditedDescRef.current = true;
                  setDescription(e.target.value);
                }}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10]"
              />
            </div>
          </div>

          {/* LoRA & QLoRA Hyperparameters */}
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              2. {method === 'full' ? 'Full-Weight' : 'LoRA & Quantization'} Configuration
            </h2>
            {(method === 'lora' || method === 'qlora') && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Rank (r)
                    </label>
                    <input
                      type="number"
                      min="2"
                      max="64"
                      value={loraR}
                      onChange={(e) => setLoraR(Number(e.target.value))}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Alpha
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="128"
                      value={loraAlpha}
                      onChange={(e) => setLoraAlpha(Number(e.target.value))}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Dropout
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="0.5"
                      value={loraDropout}
                      onChange={(e) => setLoraDropout(Number(e.target.value))}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Bias
                    </label>
                    <select
                      value={bias}
                      onChange={(e) => setBias(e.target.value as 'none' | 'all' | 'lora_only')}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono"
                    >
                      <option value="none">none</option>
                      <option value="lora_only">lora_only</option>
                      <option value="all">all</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Architecture-Verified Target Modules ({modelSpec.architecture})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {modelSpec.targetModules.map((mod) => {
                      const active = targetModules.includes(mod);
                      return (
                        <button
                          key={mod}
                          type="button"
                          onClick={() => toggleModule(mod)}
                          className={`px-2.5 py-1.5 text-xs font-mono rounded-md border transition-colors ${
                            active
                              ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-400'
                              : 'border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {mod}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {method === 'full' && (
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Full-Weight Fine-Tuning updates 100% of model parameters in FP16/BF16 precision. Recommended only for compact SLMs (&le;1.5B params).
              </div>
            )}

            {method === 'qlora' && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.06] grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    4-Bit Quantization Type
                  </label>
                  <select
                    value={quantType}
                    onChange={(e) => setQuantType(e.target.value as 'nf4' | 'fp4')}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono"
                  >
                    <option value="nf4">NF4 (NormalFloat4)</option>
                    <option value="fp4">FP4 (Float4)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Compute Dtype
                  </label>
                  <select
                    value={computeDtype}
                    onChange={(e) =>
                      setComputeDtype(e.target.value as 'bfloat16' | 'float16' | 'float32')
                    }
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono"
                  >
                    <option value="bfloat16">bfloat16</option>
                    <option value="float16">float16</option>
                    <option value="float32">float32</option>
                  </select>
                </div>
                <div className="flex flex-col justify-end gap-1.5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doubleQuant}
                      onChange={(e) => setDoubleQuant(e.target.checked)}
                    />
                    Double Quantization (8-bit scales)
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={gradientCheckpointing}
                      onChange={(e) => setGradientCheckpointing(e.target.checked)}
                    />
                    Gradient Checkpointing
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Optimization Schedule */}
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              3. Optimizer, Schedule &amp; Reproducibility
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Learning Rate
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0.0001"
                  max="0.2"
                  value={learningRate}
                  onChange={(e) => setLearningRate(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Epochs
                </label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={epochs}
                  onChange={(e) => setEpochs(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Batch Size
                </label>
                <input
                  type="number"
                  min="1"
                  max="32"
                  value={batchSize}
                  onChange={(e) => setBatchSize(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Grad Accumulation
                </label>
                <input
                  type="number"
                  min="1"
                  max="16"
                  value={gradientAccumulation}
                  onChange={(e) => setGradientAccumulation(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Max Seq Length
                </label>
                <input
                  type="number"
                  step="64"
                  min="64"
                  max="2048"
                  value={maxSeqLength}
                  onChange={(e) => setMaxSeqLength(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Weight Decay
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  max="0.2"
                  value={weightDecay}
                  onChange={(e) => setWeightDecay(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Warmup Ratio
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="0.4"
                  value={warmupRatio}
                  onChange={(e) => setWarmupRatio(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Random Seed
                </label>
                <input
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Optimizer
                </label>
                <select
                  value={optimizer}
                  onChange={(e) => setOptimizer(e.target.value as 'adamw' | 'sgd')}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono"
                >
                  <option value="adamw">AdamW</option>
                  <option value="sgd">SGD</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  LR Scheduler
                </label>
                <select
                  value={scheduler}
                  onChange={(e) =>
                    setScheduler(e.target.value as 'cosine' | 'linear' | 'constant')
                  }
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono"
                >
                  <option value="cosine">Cosine Decay</option>
                  <option value="linear">Linear Decay</option>
                  <option value="constant">Constant</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Early Stopping Patience
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={earlyStoppingPatience}
                  onChange={(e) => setEarlyStoppingPatience(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-[#090B10] font-mono tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Summary & Hardware Check Column */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Hardware Compatibility &amp; Memory
              </h2>
              <Cpu className="w-4 h-4 text-blue-500" />
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Reference Base Weights</dt>
                <dd className="font-mono tabular-nums">{memoryEstimate.weightsGb} GB</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Adapter + Gradients</dt>
                <dd className="font-mono tabular-nums">{memoryEstimate.adapterAndGradsGb} GB</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Optimizer States</dt>
                <dd className="font-mono tabular-nums">{memoryEstimate.optimizerStatesGb} GB</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Activations</dt>
                <dd className="font-mono tabular-nums">{memoryEstimate.activationsGb} GB</dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-white/[0.06] font-semibold">
                <dt>Estimated GPU Footprint</dt>
                <dd className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  {memoryEstimate.totalEstimatedGb} GB
                </dd>
              </div>
            </dl>

            <div className="pt-2 border-t border-slate-200 dark:border-white/[0.06] space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Reference Trainable Params</span>
                <span className="font-mono tabular-nums">
                  {formatNumber(memoryEstimate.trainableParams)} ({memoryEstimate.trainablePct}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Host Environment</span>
                <span className="font-mono">
                  {hardware?.gpuAvailable ? hardware.gpuName : `${hardware?.cpuCores ?? 4} CPU / ${hardware?.totalMemoryGb ?? 12} GB RAM`}
                </span>
              </div>
            </div>

            {memoryEstimate.warnings.length > 0 && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 space-y-1.5 text-xs text-amber-700 dark:text-amber-300">
                <div className="flex items-center gap-1.5 font-medium">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  Hardware Compatibility Notes
                </div>
                {memoryEstimate.warnings.map((w, i) => (
                  <p key={i} className="leading-relaxed">
                    {w}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Pre-Launch Training Summary
              </h2>
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Dataset</dt>
                <dd className="font-medium truncate max-w-[180px]">{selectedDataset?.name ?? 'None'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Splits (Train/Val/Test)</dt>
                <dd className="font-mono tabular-nums">
                  {selectedDataset?.splits
                    ? `${selectedDataset.splits.trainCount}/${selectedDataset.splits.valCount}/${selectedDataset.splits.testCount}`
                    : 'Not split'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Base Model</dt>
                <dd className="font-mono">{modelSpec.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Method</dt>
                <dd className="font-mono uppercase">{method}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">
                  {method === 'full' ? 'Parameter Scope' : `${method.toUpperCase()} (r / alpha)`}
                </dt>
                <dd className="font-mono tabular-nums">
                  {method === 'full' ? '100% weights' : `${loraR} / ${loraAlpha}`}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Estimated Steps</dt>
                <dd className="font-mono tabular-nums">
                  {scheduleEstimate.totalSteps} steps ({scheduleEstimate.stepsPerEpoch}/epoch)
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Estimated Runtime</dt>
                <dd className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  ~{formatDuration(scheduleEstimate.estimatedRuntimeMs)}
                </dd>
              </div>
              {hardware && (
                <div className="flex justify-between">
                  <dt className="text-slate-500">Live Free RAM / RSS</dt>
                  <dd className="font-mono tabular-nums">
                    {hardware.freeMemoryGb} GB free · {hardware.processMemoryMb} MB
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11141C] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-500" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Training Recipes
                </h2>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Hover or click
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Open the folder to toss floating LoRA &amp; QLoRA presets, or click any pill to populate hyperparameters immediately.
            </p>
            <div
              data-testid="training-recipes-stage"
              className="relative flex items-center justify-center rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-gradient-to-b from-slate-50/90 to-slate-100/80 dark:from-[#0C1018]/90 dark:to-[#080A0F]/95 pt-32 pb-5 px-4"
            >
              <FolderFloat
                items={TRAINING_RECIPES.map((r) => ({ label: r.label, value: r.id }))}
                label="Training Recipes"
                sublabel={`${TRAINING_RECIPES.length} presets`}
                trigger="hover"
                closeOnSelect
                physics
                drift={0.45}
                onSelect={(value) => handleApplyRecipe(value)}
                folderColor={isDark ? '#1E3A8A' : '#1D4ED8'}
                frontColor={isDark ? '#2563EB' : '#3B82F6'}
                paperColor={isDark ? '#E2E8F0' : '#FFFFFF'}
                itemColor={isDark ? '#1E293B' : '#FFFFFF'}
                itemTextColor={isDark ? '#F8FAFC' : '#0F172A'}
                labelColor="#FFFFFF"
                width={188}
                height={138}
                radius={14}
                spread={136}
                lift={24}
                tilt={7}
                flapAngle={34}
                restAngle={16}
                openDuration={520}
                stagger={45}
                bounce={0.3}
              />
            </div>
            {appliedRecipeNotice && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <div>
                  <span className="font-semibold">Applied {appliedRecipeNotice.label}:</span>{' '}
                  <span>{appliedRecipeNotice.summary}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm training launch"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#11141C] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Launch Fine-Tuning Job?
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              This will initialize <span className="font-mono">{modelSpec.name}</span> with{' '}
              <span className="font-mono uppercase">{method}</span>
              {method === 'lora' || method === 'qlora' ? ` (r=${loraR}, alpha=${loraAlpha})` : ''}
              , save step checkpoints and final adapter artifacts under{' '}
              <span className="font-mono">artifacts/</span>, and stream live loss telemetry.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <LiquidButton
                type="button"
                size="sm"
                variant="outline"
                disabled={submitting}
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </LiquidButton>
              <MetalButton
                type="button"
                variant="primary"
                disabled={submitting}
                onClick={handleLaunch}
              >
                {submitting ? 'Launching...' : 'Confirm & Start Training'}
              </MetalButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
