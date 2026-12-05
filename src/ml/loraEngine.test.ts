import test from 'node:test';
import assert from 'node:assert/strict';
import { preprocessAndSplitDataset } from './datasetProcessor';
import { LoRANeuralEngine, buildEngineForDataset } from './loraEngine';
import type { TrainingConfig } from '../shared/types';

const ROWS = [
  { instruction: 'Classify', input: 'freeze lost debit card now', output: 'card_lost' },
  { instruction: 'Classify', input: 'stolen visa credit card lock', output: 'card_lost' },
  { instruction: 'Classify', input: 'check savings account balance', output: 'balance' },
  { instruction: 'Classify', input: 'what is my checking balance', output: 'balance' },
  { instruction: 'Classify', input: 'transfer funds to savings', output: 'transfer' },
  { instruction: 'Classify', input: 'send money between accounts', output: 'transfer' },
];

function makeConfig(method: TrainingConfig['method']): TrainingConfig {
  return {
    experimentName: `test-${method}`,
    description: '',
    datasetId: 'ds_test',
    modelId: 'qwen2.5-0.5b-instruct',
    method,
    epochs: 4,
    batchSize: 2,
    learningRate: 0.02,
    weightDecay: 0.001,
    warmupRatio: 0.1,
    scheduler: 'cosine',
    optimizer: 'adamw',
    maxSeqLength: 128,
    gradientAccumulation: 1,
    loraR: 4,
    loraAlpha: 8,
    loraDropout: 0.0,
    targetModules: ['q_proj', 'v_proj'],
    bias: 'none',
    quantizationBits: method === 'qlora' ? 4 : 16,
    quantType: 'nf4',
    doubleQuant: true,
    computeDtype: 'bfloat16',
    gradientCheckpointing: false,
    earlyStoppingPatience: 0,
    seed: 42,
  };
}

test('LoRANeuralEngine trains and serializes/deserializes cleanly across LoRA, QLoRA, and Full methods', () => {
  const bundle = preprocessAndSplitDataset(ROWS, { seed: 42 });
  const methods: TrainingConfig['method'][] = ['lora', 'qlora', 'full'];

  for (const method of methods) {
    const cfg = makeConfig(method);
    const engine = buildEngineForDataset(bundle.examples, cfg, 'chatml');
    const initialLoss = engine.evaluateLoss(bundle.examples, true);

    for (let step = 0; step < 12; step++) {
      engine.trainBatch(bundle.examples, 0.03, 0.001, 'adamw');
    }

    const afterLoss = engine.evaluateLoss(bundle.examples, true);
    assert.ok(afterLoss < initialLoss, `Expected ${method} training loss to decrease (${initialLoss} -> ${afterLoss})`);

    const serialized = engine.serialize();
    const restored = LoRANeuralEngine.deserialize(serialized);
    const restoredLoss = restored.evaluateLoss(bundle.examples, true);
    assert.ok(Math.abs(restoredLoss - afterLoss) < 1e-4, `Expected round-trip loss match for ${method}`);
  }
});
