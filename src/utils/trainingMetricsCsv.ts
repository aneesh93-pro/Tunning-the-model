import type { ExperimentRecord, TrainingMetricPoint } from '../shared/types';

export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTrainingResultsFilename(
  experiment: Pick<ExperimentRecord, 'id' | 'name'>
): string {
  const slug = experiment.name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = slug || experiment.id || 'experiment';
  return `${base}-training-metrics.csv`;
}

export function buildTrainingMetricsCsv(
  experiment: Pick<
    ExperimentRecord,
    'id' | 'name' | 'modelName' | 'method' | 'datasetName' | 'status'
  >,
  metrics: TrainingMetricPoint[]
): string {
  const headers = [
    'experiment_id',
    'experiment_name',
    'model_name',
    'method',
    'dataset_name',
    'status',
    'step',
    'epoch',
    'train_loss',
    'val_loss',
    'learning_rate',
    'grad_norm',
    'memory_mb',
    'tokens_per_sec',
    'timestamp',
  ];

  const sorted = [...metrics].sort((a, b) => a.step - b.step);
  const lines = [headers.join(',')];

  for (const point of sorted) {
    const row = [
      experiment.id,
      experiment.name,
      experiment.modelName,
      experiment.method,
      experiment.datasetName,
      experiment.status,
      point.step,
      point.epoch,
      point.trainLoss,
      point.valLoss ?? '',
      point.learningRate,
      point.gradNorm,
      point.memoryMb,
      point.tokensPerSec,
      point.timestamp,
    ].map(escapeCsvCell);

    lines.push(row.join(','));
  }

  return lines.join('\n');
}
