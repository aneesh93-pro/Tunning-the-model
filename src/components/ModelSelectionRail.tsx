import { useMemo } from 'react';
import { CheckCircle2, Cpu, SquareTerminal } from 'lucide-react';
import { LiquidButton, MetalButton } from '@/components/ui/liquid-glass-button';
import { SkateDeckRail } from '@/components/ui/skate-deck-rail';
import type { ModelSpec } from '@/shared/types';
import { modelsToSkateDecks } from '@/utils/modelDeckCards';

interface ModelSelectionRailProps {
  models: ModelSpec[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  onPrimaryAction?: (model: ModelSpec) => void;
  primaryActionLabel?: string;
  onTestInPlayground?: (modelId: string) => void;
  compact?: boolean;
  eyebrow?: string;
  headline?: string;
}

export function ModelSelectionRail({
  models,
  selectedModelId,
  onSelectModel,
  onPrimaryAction,
  primaryActionLabel = 'Configure Fine-Tuning',
  onTestInPlayground,
  compact = false,
  eyebrow = 'MODEL WALL · CATALOG DROP',
  headline = 'A model wall you can flip through, right on the page.',
}: ModelSelectionRailProps) {
  const deckItems = useMemo(() => modelsToSkateDecks(models), [models]);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? models[0] ?? null,
    [models, selectedModelId]
  );

  return (
    <SkateDeckRail
      data-testid="model-selection-rail"
      items={deckItems}
      eyebrow={eyebrow}
      heading={headline}
      caption="Brush along the rail to face a model, slide it, click to lift and inspect specs."
      autoplay
      interval={2800}
      compact={compact}
      emptyMessage="No models match this filter."
      labels={{
        graphic: 'Model Art',
        grip: 'Back Grip',
        close: 'Close',
        open: 'Inspect',
      }}
      onOpenChange={(index) => {
        if (index !== null && models[index]) {
          onSelectModel(models[index].id);
        }
      }}
      detailAction={(_deck, index) => {
        const model = models[index];
        if (!model) return null;
        return (
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {onPrimaryAction && (
              <MetalButton
                type="button"
                variant="primary"
                onClick={() => onPrimaryAction(model)}
                className="h-8 px-3.5 whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {primaryActionLabel}
              </MetalButton>
            )}
            {onTestInPlayground && (
              <LiquidButton
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onTestInPlayground(model.id)}
                className="whitespace-nowrap shrink-0"
              >
                <SquareTerminal className="w-3.5 h-3.5" />
                Test in Playground
              </LiquidButton>
            )}
          </div>
        );
      }}
      action={
        selectedModel ? (
          <div className="flex flex-col items-center gap-2.5">
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                {selectedModel.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{selectedModel.aiTool ?? selectedModel.source}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{selectedModel.parameterCount}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{selectedModel.estimatedQloraMemoryGb} GB QLoRA</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Cpu className="w-3 h-3" />
                {selectedModel.trainableLocally !== false ? 'Local Trainable' : 'Inference Ready'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {onPrimaryAction && (
                <MetalButton
                  type="button"
                  variant="primary"
                  onClick={() => onPrimaryAction(selectedModel)}
                  className="h-8 px-3.5 whitespace-nowrap shrink-0"
                >
                  {primaryActionLabel}
                </MetalButton>
              )}

              {onTestInPlayground && (
                <LiquidButton
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onTestInPlayground(selectedModel.id)}
                  className="whitespace-nowrap shrink-0"
                >
                  <SquareTerminal className="w-3.5 h-3.5" />
                  Test in Playground
                </LiquidButton>
              )}
            </div>
          </div>
        ) : undefined
      }
    />
  );
}
