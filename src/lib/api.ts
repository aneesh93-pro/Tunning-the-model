import {
  ApiError,
  getRetryDelayMs,
  parseApiJsonResponse,
  shouldRetryApiRequest,
} from './apiResponse';
import type {
  ComparisonModelMeta,
  ComparisonRunRecord,
  DatasetRecord,
  EvaluationRunRecord,
  ExperimentRecord,
  HardwareTelemetry,
  ModelSpec,
  PlaygroundBatchTestResponse,
  PlaygroundMessage,
  PlaygroundTestReport,
  RegisteredModelRecord,
  TrainingConfig,
  TrainingMetricPoint,
  WorkspaceActivityItem,
} from '../shared/types';

const MAX_GET_RETRIES = 2;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const method = init?.method ?? 'GET';

  for (let attempt = 0; attempt <= MAX_GET_RETRIES; attempt++) {
    try {
      const res = await fetch(url, init);
      const text = await res.text();
      return parseApiJsonResponse<T>(
        text,
        res.status,
        res.ok,
        res.headers.get('content-type')
      );
    } catch (err) {
      if (init?.signal?.aborted) {
        throw err;
      }
      const isApiErr = err instanceof ApiError;
      const canRetry = shouldRetryApiRequest(method, attempt, MAX_GET_RETRIES, {
        status: isApiErr ? err.status : undefined,
        isHtml: isApiErr ? err.isHtml : false,
        isNetworkError: !isApiErr,
      });
      if (!canRetry) {
        throw err;
      }
      await sleep(getRetryDelayMs(attempt));
    }
  }

  throw new Error('Request failed after retries.');
}

export interface OverviewResponse {
  stats: {
    totalExperiments: number;
    activeRuns: number;
    completedRuns: number;
    failedRuns: number;
    totalDatasets: number;
    totalRegisteredModels: number;
    totalPretrainedModels: number;
    avgDurationMs: number | null;
    totalTrainableParams: number;
    latestPerformance: {
      modelName: string;
      accuracy: number | null;
      macroF1: number | null;
      perplexity: number;
      taskType: 'classification' | 'generation';
    } | null;
  };
  hardware: HardwareTelemetry;
  recentExperiments: ExperimentRecord[];
  recentModels: RegisteredModelRecord[];
  recentEvaluations: EvaluationRunRecord[];
  recentActivity?: WorkspaceActivityItem[];
  playgroundStats?: {
    totalReports: number;
    totalConversations: number;
    latestReport: {
      id: string;
      modelLabel: string;
      verdict: 'pass' | 'review' | 'fail';
      passRate: number;
      createdAt: string;
    } | null;
  };
  activityTimestamps?: string[];
}

export const api = {
  getOverview: () => apiFetch<OverviewResponse>('/api/overview'),
  getActivity: (limit = 150) =>
    apiFetch<{
      items: WorkspaceActivityItem[];
      timestamps: string[];
      totalCount: number;
    }>(`/api/activity?limit=${encodeURIComponent(String(limit))}`),
  recordActivity: (payload: {
    action: 'OPEN_BOOSTER_PACK' | 'SELECT_BASE_MODEL';
    resourceType: 'model_hub';
    resourceId: string;
    detail: string;
  }) =>
    apiFetch<{ recorded: boolean }>('/api/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getHardware: () => apiFetch<HardwareTelemetry>('/api/hardware'),
  getDatasets: () => apiFetch<DatasetRecord[]>('/api/datasets'),
  getDatasetDetail: (id: string) =>
    apiFetch<{
      dataset: DatasetRecord;
      previewRows: Record<string, unknown>[];
      processedPreview: {
        cleanedSample?: Record<string, unknown>[];
        trainSample: Record<string, unknown>[];
        valSample: Record<string, unknown>[];
        testSample: Record<string, unknown>[];
      } | null;
    }>(`/api/datasets/${id}`),
  uploadDatasetFile: async (file: File, name?: string) => {
    const form = new FormData();
    form.append('file', file);
    if (name) form.append('name', name);
    return apiFetch<DatasetRecord>('/api/datasets/upload', { method: 'POST', body: form });
  },
  uploadDatasetText: (payload: { name: string; fileName: string; content: string }) =>
    apiFetch<DatasetRecord>('/api/datasets/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  validateDataset: (id: string, columnMapping?: Record<string, string>) =>
    apiFetch<DatasetRecord>(`/api/datasets/${id}/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ columnMapping }),
    }),
  preprocessDataset: (
    id: string,
    payload: {
      trainRatio: number;
      valRatio: number;
      testRatio: number;
      deduplicate: boolean;
      dropMissing: boolean;
      seed: number;
      columnMapping?: Record<string, string>;
    }
  ) =>
    apiFetch<DatasetRecord>(`/api/datasets/${id}/preprocess`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteDataset: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/datasets/${id}`, { method: 'DELETE' }),

  getAvailableModels: () =>
    apiFetch<{
      models: ModelSpec[];
      hardware: HardwareTelemetry;
    }>('/api/models/available'),
  validateHfModel: (repoId: string) =>
    apiFetch<{
      valid: boolean;
      reachable: boolean;
      repoId: string;
      downloads?: number | null;
      likes?: number | null;
      pipelineTag?: string;
      architecture: string;
      recommendedModules: string[];
      note?: string;
    }>('/api/models/validate-hf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repoId }),
    }),
  getRegistryModels: () => apiFetch<RegisteredModelRecord[]>('/api/models/registry'),
  deployModel: (id: string, status: 'ready' | 'deployed') =>
    apiFetch<RegisteredModelRecord>(`/api/models/${id}/deploy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }),
  deleteRegisteredModel: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/models/${id}`, { method: 'DELETE' }),

  startTraining: (config: TrainingConfig) =>
    apiFetch<ExperimentRecord>('/api/training/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    }),
  getExperiments: () => apiFetch<ExperimentRecord[]>('/api/training'),
  getExperimentDetail: (id: string) =>
    apiFetch<{
      experiment: ExperimentRecord;
      metrics: TrainingMetricPoint[];
      checkpoints: Array<{
        id: string;
        step: number;
        epoch: number;
        trainLoss: number;
        valLoss: number | null;
        filePath: string;
        sizeBytes: number;
        createdAt: string;
      }>;
      logs: string[];
      hardware: HardwareTelemetry;
    }>(`/api/training/${id}`),
  pauseTraining: (id: string) =>
    apiFetch<{ paused: boolean }>(`/api/training/${id}/pause`, { method: 'POST' }),
  resumeTraining: (id: string) =>
    apiFetch<{ resumed: boolean }>(`/api/training/${id}/resume`, { method: 'POST' }),
  cancelTraining: (id: string) =>
    apiFetch<{ cancelled: boolean }>(`/api/training/${id}/cancel`, { method: 'POST' }),

  runEvaluation: (modelRef: string, datasetId: string) =>
    apiFetch<EvaluationRunRecord>('/api/evaluation/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelRef, datasetId }),
    }),
  getEvaluations: () => apiFetch<EvaluationRunRecord[]>('/api/evaluation'),
  runComparison: (leftModelRef: string, rightModelRef: string, datasetId: string) =>
    apiFetch<ComparisonRunRecord>('/api/comparison/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leftModelRef, rightModelRef, datasetId }),
    }),
  getComparisons: () => apiFetch<ComparisonRunRecord[]>('/api/comparison'),

  getInferenceModels: () =>
    apiFetch<{
      models: Array<{
        ref: string;
        label: string;
        method: string;
        baseModelId: string;
        datasetName?: string;
        status?: string;
        parameterCount?: string;
        provider?: string;
        aiTool?: string;
        modelTier?: string;
        trainableLocally?: boolean;
      }>;
    }>('/api/inference/models'),
  getConversations: () =>
    apiFetch<
      Array<{
        id: string;
        modelRef: string;
        modelLabel: string;
        systemPrompt: string;
        messages: PlaygroundMessage[];
        updatedAt: string;
      }>
    >('/api/inference/conversations'),
  saveConversation: (payload: {
    id?: string;
    modelRef: string;
    modelLabel: string;
    systemPrompt: string;
    messages: unknown[];
  }) =>
    apiFetch<{ id: string; saved: boolean }>('/api/inference/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteConversation: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/inference/conversations/${id}`, { method: 'DELETE' }),
  runPlaygroundTestReport: (payload: {
    modelRef: string;
    datasetId?: string;
    suiteMode?: PlaygroundTestReport['suiteMode'];
  }) =>
    apiFetch<PlaygroundTestReport>('/api/inference/test-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  runPlaygroundTestAllReports: (payload: {
    modelRefs?: string[];
    datasetId?: string;
    suiteMode?: PlaygroundTestReport['suiteMode'];
  }) =>
    apiFetch<PlaygroundBatchTestResponse>('/api/inference/test-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getPlaygroundTestReports: () =>
    apiFetch<PlaygroundTestReport[]>('/api/inference/test-reports'),
  deletePlaygroundTestReport: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/inference/test-reports/${id}`, { method: 'DELETE' }),

  getSettings: () =>
    apiFetch<{
      workspace: { id: string; name: string; description: string };
      users: Array<{ id: string; name: string; email: string; role: string }>;
      apiKeys: Array<{
        id: string;
        name: string;
        prefix: string;
        role: string;
        created_at: string;
      }>;
      auditLogs: Array<{
        id: number;
        actor: string;
        action: string;
        resource_type: string;
        resource_id: string;
        detail: string;
        created_at: string;
      }>;
      hardware: HardwareTelemetry;
      gpuWorker?: boolean;
      geminiConfigured: boolean;
    }>('/api/settings'),
  updateWorkspace: (name: string, description: string) =>
    apiFetch<{ updated: boolean }>('/api/settings/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description }),
    }),
  createApiKey: (name: string, role: string) =>
    apiFetch<{ id: string; name: string; prefix: string; role: string; secretToken: string }>(
      '/api/settings/api-keys',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, role }),
      }
    ),
  revokeApiKey: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/settings/api-keys/${id}`, { method: 'DELETE' }),
};
