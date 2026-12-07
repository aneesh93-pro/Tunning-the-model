import test from 'node:test';
import assert from 'node:assert/strict';
import type { ModelSpec } from '../shared/types';
import {
  buildModelDeckSvgDataUri,
  DECK_SILHOUETTE_PATH,
  modelsToSkateDecks,
  modelToSkateDeck,
  splitDeckTitle,
} from './modelDeckCards';

const SAMPLE_MODEL: ModelSpec = {
  id: 'qwen2.5-0.5b-instruct',
  name: 'Qwen2.5-0.5B & <Instruct>',
  repoId: 'Qwen/Qwen2.5-0.5B-Instruct',
  family: 'Qwen',
  provider: 'Hugging Face · Qwen',
  aiTool: 'Open SLM',
  modelTier: 'Edge SLM',
  trainableLocally: true,
  architecture: 'qwen2',
  parameterCount: '494M',
  parameterBillions: 0.494,
  contextLength: 32768,
  defaultPrecision: 'bf16',
  license: 'Apache 2.0',
  source: 'Hugging Face',
  description: 'Compact Qwen model for structured JSON compliance.',
  supportedMethods: ['full', 'lora', 'qlora'],
  targetModules: ['q_proj', 'v_proj'],
  hiddenSize: 896,
  numLayers: 24,
  vocabSize: 151936,
  estimatedFp16MemoryGb: 2.4,
  estimatedQloraMemoryGb: 0.95,
  chatTemplate: 'chatml',
};

test('buildModelDeckSvgDataUri creates valid 238x1000 SVG data URI with escaped text', () => {
  const uri = buildModelDeckSvgDataUri(SAMPLE_MODEL, 0);
  assert.ok(uri.startsWith('data:image/svg+xml;utf8,'));
  const decoded = decodeURIComponent(uri.slice('data:image/svg+xml;utf8,'.length));
  assert.ok(decoded.includes('viewBox="0 0 238 1000"'));
  assert.ok(decoded.includes(DECK_SILHOUETTE_PATH));
  assert.ok(decoded.includes('&amp;'));
  assert.ok(!decoded.includes('<Instruct>'));
});

test('modelToSkateDeck maps ModelSpec fields into SkateDeck structure accurately', () => {
  const deck = modelToSkateDeck(SAMPLE_MODEL, 1);
  assert.equal(deck.id, SAMPLE_MODEL.id);
  assert.equal(deck.name, SAMPLE_MODEL.name);
  assert.equal(deck.series, 'Open SLM');
  assert.equal(deck.width, 'QWEN2 · 32k ctx');
  assert.equal(deck.tag, '494M');
  assert.ok(deck.details?.includes('2.4 GB FP16'));
  assert.ok(deck.details?.includes('0.95 GB QLoRA'));
  assert.ok(deck.details?.includes('Local PEFT Ready'));
});

test('modelsToSkateDecks maps empty and multi-item model arrays cleanly', () => {
  assert.deepEqual(modelsToSkateDecks([]), []);
  const frontier: ModelSpec = {
    ...SAMPLE_MODEL,
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    aiTool: 'Gemini',
    modelTier: 'Reasoning',
    trainableLocally: false,
    architecture: 'gemini',
    parameterCount: '2M-Ctx Pro',
    contextLength: 2_000_000,
    supportedMethods: ['lora', 'qlora'],
  };
  const decks = modelsToSkateDecks([SAMPLE_MODEL, frontier]);
  assert.equal(decks.length, 2);
  assert.equal(decks[1].width, 'GEMINI · 2M ctx');
  assert.ok(decks[1].details?.includes('Cloud Profile'));
});

test('splitDeckTitle splits longer model names across two balanced lines without mid-word truncation', () => {
  assert.deepEqual(splitDeckTitle('Claude 3 Opus', 16), ['Claude 3 Opus']);
  assert.deepEqual(splitDeckTitle('Claude 3.5 Sonnet', 16), ['Claude 3.5', 'Sonnet']);
  assert.deepEqual(splitDeckTitle('SmolLM2-360M-Instruct', 16), ['SmolLM2-360M-', 'Instruct']);
});
