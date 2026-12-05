import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ART_PRESETS,
  createArtJob,
  fanSlot,
  hashString,
  hexToRgb,
  rng,
} from '../components/ui/glass-folder-cards';

test('hexToRgb parses 3-digit, 6-digit, and fallback hex strings', () => {
  assert.deepEqual(hexToRgb('#2563EB'), [37, 99, 235]);
  assert.deepEqual(hexToRgb('#f0a'), [255, 0, 170]);
  assert.deepEqual(hexToRgb('invalid'), [128, 128, 128]);
});

test('rng and hashString produce deterministic outputs', () => {
  const a = rng(42);
  const b = rng(42);
  assert.equal(a(), b());
  assert.equal(a(), b());
  assert.equal(hashString('train_split.jsonl'), hashString('train_split.jsonl'));
  assert.notEqual(hashString('train_split.jsonl'), hashString('val_split.jsonl'));
});

test('fanSlot centers single item and spreads multiple items in [-1, 1]', () => {
  assert.equal(fanSlot(0, 1), 0);
  assert.equal(fanSlot(0, 4), -1);
  assert.equal(fanSlot(3, 4), 1);
  assert.ok(Math.abs(fanSlot(1, 3) - 0) < 1e-9);
});

test('createArtJob paints RGBA liquid surface pixels to completion', () => {
  const job = createArtJob(24, 18, ART_PRESETS.aurora, 3);
  assert.equal(job.pixels.length, 24 * 18 * 4);
  let done = false;
  let steps = 0;
  while (!done && steps < 20) {
    done = job.step(4);
    steps++;
  }
  assert.equal(done, true);
  assert.equal(job.pixels[3], 255);
});

import {
  buildAdapterBundleDocs,
  buildDatasetBundleDocs,
  mapAdapterBundleForGlass,
  mapDatasetBundleForGlass,
  MINIMIND_FOLDER_ART,
} from './folderBundles';

test('mapDatasetBundleForGlass keeps max 4 primary artifacts with matching rows metadata', () => {
  const docs = buildDatasetBundleDocs(
    {
      id: 'ds-1',
      name: 'Banking Intent',
      fileName: 'banking.jsonl',
      fileType: 'jsonl',
      format: 'instruction',
      status: 'training_ready',
      rowCount: 100,
      columnCount: 3,
      missingCount: 0,
      duplicateCount: 0,
      sizeBytes: 4096,
      createdAt: '2026-01-01T00:00:00Z',
      splits: {
        trainCount: 70,
        valCount: 15,
        testCount: 15,
        trainRatio: 0.7,
        valRatio: 0.15,
        testRatio: 0.15,
        leakageFree: true,
      },
    } as never,
    'jsonl'
  );
  const mapped = mapDatasetBundleForGlass(docs);
  assert.equal(mapped.length, 4);
  assert.deepEqual(
    mapped.map((m) => m.item.id),
    ['train', 'val', 'test', 'zip']
  );
  assert.equal(mapped[0].file.meta, '70 rows');
});

test('mapAdapterBundleForGlass keeps 4 core adapter artifacts and valid art recipes', () => {
  const docs = buildAdapterBundleDocs({
    id: 'reg-1',
    name: 'smol-lora',
    version: 'v1.0.0',
    baseModelId: 'smollm2-135m',
    baseModelName: 'SmolLM2 135M',
    datasetId: 'ds-1',
    datasetName: 'Banking Intent',
    method: 'lora',
    trainableParams: 450000,
    adapterSizeBytes: 1800000,
    status: 'ready',
    latestAccuracy: 0.91,
    latestMacroF1: 0.89,
    latestPerplexity: 4.2,
    createdAt: '2026-01-01T00:00:00Z',
    trainingConfig: {
      loraR: 8,
      loraAlpha: 16,
      loraDropout: 0.05,
      targetModules: ['q_proj', 'v_proj'],
      bias: 'none',
      quantizationBits: 16,
      quantType: 'fp16',
      computeDtype: 'float16',
      optimizer: 'adamw',
      scheduler: 'cosine',
      epochs: 3,
      learningRate: 0.0002,
    },
  } as never);
  const mapped = mapAdapterBundleForGlass(docs);
  assert.equal(mapped.length, 4);
  assert.deepEqual(
    mapped.map((m) => m.item.id),
    ['config', 'weights', 'script', 'eval']
  );
  assert.ok(MINIMIND_FOLDER_ART.datasets.colors.length >= 2);
});

