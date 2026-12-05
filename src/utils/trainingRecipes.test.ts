import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTrainingRecipe, TRAINING_RECIPES } from './trainingRecipes';

test('TRAINING_RECIPES defines unique preset IDs and valid hyperparameter bounds', () => {
  const ids = new Set(TRAINING_RECIPES.map((r) => r.id));
  assert.equal(ids.size, TRAINING_RECIPES.length);
  assert.ok(TRAINING_RECIPES.length >= 4);

  for (const recipe of TRAINING_RECIPES) {
    assert.ok(recipe.label.trim().length > 0);
    assert.ok(recipe.summary.trim().length > 0);
    assert.ok(recipe.loraR >= 1);
    assert.ok(recipe.loraAlpha >= recipe.loraR);
    assert.ok(recipe.learningRate > 0);
    assert.ok(recipe.epochs >= 1);
    assert.ok(recipe.batchSize >= 1);
    assert.ok(recipe.maxSeqLength >= 64);
  }
});

test('resolveTrainingRecipe preserves preferred method when supported by model', () => {
  const res = resolveTrainingRecipe('qlora-nf4', {
    supportedMethods: ['lora', 'qlora', 'full'],
  });
  assert.ok(res);
  assert.equal(res.method, 'qlora');
  assert.equal(res.methodAdjusted, false);
  assert.equal(res.recipe.gradientCheckpointing, true);
});

test('resolveTrainingRecipe falls back cleanly when preferred method is unsupported', () => {
  const res = resolveTrainingRecipe('fast-lora', {
    supportedMethods: ['qlora'],
  });
  assert.ok(res);
  assert.equal(res.method, 'qlora');
  assert.equal(res.methodAdjusted, true);
});

test('resolveTrainingRecipe returns null for unknown recipe IDs', () => {
  const res = resolveTrainingRecipe('does-not-exist', {
    supportedMethods: ['lora', 'qlora'],
  });
  assert.equal(res, null);
});
