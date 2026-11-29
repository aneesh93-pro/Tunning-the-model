import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTrainingMetricsCsv,
  buildTrainingResultsFilename,
  escapeCsvCell,
} from './trainingMetricsCsv';
import type { ExperimentRecord, TrainingMetricPoint } from '../shared/types';

const SAMPLE_EXPERIMENT: Pick<
  ExperimentRecord,
  'id' | 'name' | 'modelName' | 'method' | 'datasetName' | 'status'
> = {
  id: 'exp_123',
  name: 'Banking Intent, "QLoRA" v2',
  modelName: 'Qwen2.5-0.5B-Instruct',
  method: 'qlora',
  datasetName: 'Banking Intent Classification (24)',
  status: 'completed',
};

const SAMPLE_METRICS: TrainingMetricPoint[] = [
  {
    step: 10,
    epoch: 2,
    trainLoss: 0.4123,
    valLoss: 0.4501,
    learningRate: 0.00012,
    gradNorm: 0.34,
    memoryMb: 512,
    tokensPerSec: 185,
    timestamp: '2026-11-28T10:05:00.000Z',
  },
  {
    step: 5,
    epoch: 1,
    trainLoss: 0.921,
    valLoss: null,
    learningRate: 0.0002,
    gradNorm: 0.88,
    memoryMb: 498,
    tokensPerSec: 174,
    timestamp: '2026-11-28T10:02:00.000Z',
  },
];

test('escapeCsvCell handles commas, quotes, newlines, and nullish values', () => {
  assert.equal(escapeCsvCell(null), '');
  assert.equal(escapeCsvCell(undefined), '');
  assert.equal(escapeCsvCell('plain'), 'plain');
  assert.equal(escapeCsvCell('a, b'), '"a, b"');
  assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');
  assert.equal(escapeCsvCell('line1\nline2'), '"line1\nline2"');
});

test('buildTrainingResultsFilename slugifies experiment name cleanly', () => {
  assert.equal(
    buildTrainingResultsFilename(SAMPLE_EXPERIMENT),
    'banking-intent-qlora-v2-training-metrics.csv'
  );
  assert.equal(
    buildTrainingResultsFilename({ id: 'exp_fallback', name: '   ' }),
    'exp_fallback-training-metrics.csv'
  );
});

test('buildTrainingMetricsCsv outputs sorted rows with escaped metadata and null valLoss', () => {
  const csv = buildTrainingMetricsCsv(SAMPLE_EXPERIMENT, SAMPLE_METRICS);
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.equal(
    lines[0],
    'experiment_id,experiment_name,model_name,method,dataset_name,status,step,epoch,train_loss,val_loss,learning_rate,grad_norm,memory_mb,tokens_per_sec,timestamp'
  );
  assert.equal(
    lines[1],
    'exp_123,"Banking Intent, ""QLoRA"" v2",Qwen2.5-0.5B-Instruct,qlora,Banking Intent Classification (24),completed,5,1,0.921,,0.0002,0.88,498,174,2026-11-28T10:02:00.000Z'
  );
  assert.equal(
    lines[2],
    'exp_123,"Banking Intent, ""QLoRA"" v2",Qwen2.5-0.5B-Instruct,qlora,Banking Intent Classification (24),completed,10,2,0.4123,0.4501,0.00012,0.34,512,185,2026-11-28T10:05:00.000Z'
  );
});

test('buildTrainingMetricsCsv returns header-only CSV when metrics array is empty', () => {
  const csv = buildTrainingMetricsCsv(SAMPLE_EXPERIMENT, []);
  const lines = csv.split('\n');
  assert.equal(lines.length, 1);
  assert.ok(lines[0].startsWith('experiment_id,experiment_name,'));
});
