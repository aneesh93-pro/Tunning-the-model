import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRETRAINED_MODELS,
  estimateTrainingMemory,
  getModelById,
} from './modelCatalog';

test('catalog covers required open-weights and AI tool model families', () => {
  const tokens = new Set<string>();
  for (const m of PRETRAINED_MODELS) {
    if (m.family) tokens.add(m.family);
    if (m.aiTool) tokens.add(m.aiTool);
  }
  for (const required of [
    'Llama',
    'Qwen',
    'Mistral',
    'Gemma',
    'Phi',
    'SmolLM',
    'DeepSeek',
    'GPT-2',
    'OpenAI',
    'Anthropic',
    'Gemini',
    'NVIDIA NIM',
    'Z.ai',
  ]) {
    assert.equal(tokens.has(required), true, `Missing required family/tool: ${required}`);
  }
});

test('getModelById resolves by model id or Hugging Face repoId', () => {
  const byId = getModelById('qwen2.5-0.5b-instruct');
  assert.equal(byId?.name, 'Qwen2.5-0.5B-Instruct');

  const byRepo = getModelById('HuggingFaceTB/SmolLM2-360M-Instruct');
  assert.equal(byRepo?.id, 'smollm2-360m-instruct');
});

test('estimateTrainingMemory computes ordered footprints across QLoRA, LoRA, and Full methods', () => {
  const model = getModelById('qwen2.5-0.5b-instruct')!;
  const mods = model.targetModules.slice(0, 2);
  const qlora = estimateTrainingMemory(model, 'qlora', 8, mods, 4, 512, true, 16);
  const lora = estimateTrainingMemory(model, 'lora', 8, mods, 4, 512, true, 16);
  const full = estimateTrainingMemory(model, 'full', 8, mods, 4, 512, true, 16);

  assert.ok(qlora.totalEstimatedGb < lora.totalEstimatedGb);
  assert.ok(lora.totalEstimatedGb < full.totalEstimatedGb);
  assert.ok(qlora.trainableParams < full.trainableParams);
});
