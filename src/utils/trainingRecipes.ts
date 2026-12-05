import type { ModelSpec, TrainingMethod } from '../shared/types';

export interface TrainingRecipeSpec {
  id: 'fast-lora' | 'qlora-nf4' | 'high-rank-lora' | 'cosine-stabilized';
  label: string;
  summary: string;
  preferredMethod: TrainingMethod;
  loraR: number;
  loraAlpha: number;
  loraDropout: number;
  quantType: 'nf4' | 'fp4';
  doubleQuant: boolean;
  computeDtype: 'bfloat16' | 'float16' | 'float32';
  gradientCheckpointing: boolean;
  learningRate: number;
  epochs: number;
  batchSize: number;
  gradientAccumulation: number;
  maxSeqLength: number;
  weightDecay: number;
  warmupRatio: number;
  optimizer: 'adamw' | 'sgd';
  scheduler: 'cosine' | 'linear' | 'constant';
  earlyStoppingPatience: number;
}

export const TRAINING_RECIPES: readonly TrainingRecipeSpec[] = [
  {
    id: 'fast-lora',
    label: 'Fast LoRA r=8',
    summary: 'Quick low-rank adaptation for rapid iteration on CPU or single GPU.',
    preferredMethod: 'lora',
    loraR: 8,
    loraAlpha: 16,
    loraDropout: 0.05,
    quantType: 'nf4',
    doubleQuant: true,
    computeDtype: 'bfloat16',
    gradientCheckpointing: false,
    learningRate: 0.0003,
    epochs: 4,
    batchSize: 4,
    gradientAccumulation: 2,
    maxSeqLength: 512,
    weightDecay: 0.01,
    warmupRatio: 0.05,
    optimizer: 'adamw',
    scheduler: 'cosine',
    earlyStoppingPatience: 2,
  },
  {
    id: 'qlora-nf4',
    label: 'QLoRA 4-Bit NF4',
    summary: 'Minimum memory footprint using 4-bit NF4 double quantization.',
    preferredMethod: 'qlora',
    loraR: 8,
    loraAlpha: 16,
    loraDropout: 0.05,
    quantType: 'nf4',
    doubleQuant: true,
    computeDtype: 'bfloat16',
    gradientCheckpointing: true,
    learningRate: 0.0002,
    epochs: 5,
    batchSize: 4,
    gradientAccumulation: 4,
    maxSeqLength: 512,
    weightDecay: 0.01,
    warmupRatio: 0.08,
    optimizer: 'adamw',
    scheduler: 'cosine',
    earlyStoppingPatience: 3,
  },
  {
    id: 'high-rank-lora',
    label: 'High-Rank r=32',
    summary: 'Higher adapter capacity for multi-intent classification and structured outputs.',
    preferredMethod: 'lora',
    loraR: 32,
    loraAlpha: 64,
    loraDropout: 0.08,
    quantType: 'nf4',
    doubleQuant: true,
    computeDtype: 'bfloat16',
    gradientCheckpointing: true,
    learningRate: 0.00018,
    epochs: 8,
    batchSize: 2,
    gradientAccumulation: 4,
    maxSeqLength: 768,
    weightDecay: 0.02,
    warmupRatio: 0.1,
    optimizer: 'adamw',
    scheduler: 'cosine',
    earlyStoppingPatience: 3,
  },
  {
    id: 'cosine-stabilized',
    label: 'Cosine Warmup',
    summary: 'Gentle learning rate with longer warmup for smooth validation convergence.',
    preferredMethod: 'qlora',
    loraR: 16,
    loraAlpha: 32,
    loraDropout: 0.1,
    quantType: 'nf4',
    doubleQuant: true,
    computeDtype: 'bfloat16',
    gradientCheckpointing: true,
    learningRate: 0.00012,
    epochs: 6,
    batchSize: 4,
    gradientAccumulation: 2,
    maxSeqLength: 512,
    weightDecay: 0.02,
    warmupRatio: 0.12,
    optimizer: 'adamw',
    scheduler: 'cosine',
    earlyStoppingPatience: 4,
  },
] as const;

export interface AppliedTrainingRecipe {
  recipe: TrainingRecipeSpec;
  method: TrainingMethod;
  methodAdjusted: boolean;
}

export function resolveTrainingRecipe(
  recipeId: string,
  modelSpec: Pick<ModelSpec, 'supportedMethods'>
): AppliedTrainingRecipe | null {
  const recipe = TRAINING_RECIPES.find((item) => item.id === recipeId);
  if (!recipe) return null;

  const supported = modelSpec.supportedMethods;
  const method = supported.includes(recipe.preferredMethod)
    ? recipe.preferredMethod
    : supported.includes('lora')
      ? 'lora'
      : supported[0] ?? 'qlora';

  return {
    recipe,
    method,
    methodAdjusted: method !== recipe.preferredMethod,
  };
}
