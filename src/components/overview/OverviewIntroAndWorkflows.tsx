import { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Compass,
  Database,
  FlaskConical,
  HelpCircle,
  Layers,
  SquareTerminal,
  Target,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DeferredSection } from '@/components/ui/DeferredSection';
import { DisplayText } from '@/components/ui/DisplayText';
import type { LiquidAccordionItem } from '@/components/ui/liquid-glass-accordion';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { useIsDark } from '@/lib/useDarkMode';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import type { NavSection } from '@/views/OverviewView';

const LiquidAccordion = lazyWithRetry(() => import('@/components/ui/liquid-glass-accordion'));

interface OverviewIntroAndWorkflowsProps {
  onNavigate: (section: NavSection, experimentId?: string) => void;
}

const WORKFLOW_EXAMPLES = [
  {
    step: 'Example 01 · Intent Classification (LoRA)',
    title: 'Banking Support Triage Adapter',
    description:
      'Take the included 24-row Banking Intent Classification dataset, validate & split it into Train/Val/Test in Dataset Manager, and fine-tune Qwen2.5-0.5B with LoRA (r=8).',
    sample:
      'Input: "I lost my debit card on the train." → Label: card_lost_or_stolen',
    cta: 'Open Fine-Tuning Studio',
    target: 'studio' as NavSection,
    icon: FlaskConical,
  },
  {
    step: 'Example 02 · Anti-Hallucination Audit',
    title: 'Structured Boolean / Choice / Score Verification',
    description:
      'Test any base model or fine-tuned adapter in Model Playground using deterministic boolean, choice, and score modes to catch fabricated terms (like "JEV AI") and download a full model test report.',
    sample:
      'Mode: choice + score → Validates grounded options, flags hallucinations & computes pass rate',
    cta: 'Run Test in Playground',
    target: 'playground' as NavSection,
    icon: SquareTerminal,
  },
  {
    step: 'Example 03 · 4-Bit NF4 QLoRA Chat',
    title: 'Domain Engineering Assistant on CPU/Low-VRAM',
    description:
      'Upload custom conversational JSONL/CSV data (or use SLM Engineering Chat), select 4-bit NF4 QLoRA on SmolLM2 or Phi-3.5, and monitor live step loss, grad norm, and tokens/sec.',
    sample:
      'Trains only ~0.5%–2% adapter weights while base parameters stay NF4 quantized',
    cta: 'Manage Datasets',
    target: 'datasets' as NavSection,
    icon: Database,
  },
  {
    step: 'Example 04 · Benchmark & Export',
    title: 'Compare Base vs. Adapter & Export PEFT Code',
    description:
      'Score held-out test splits in Evaluation Center (Accuracy, Macro F1, Perplexity), compare base vs. adapter side by side, and download weights + train_peft.py from Model Registry.',
    sample:
      'Outputs confusion matrix, base-vs-tuned delta chart & ready-to-run GPU training script',
    cta: 'Open Evaluation Center',
    target: 'evaluation' as NavSection,
    icon: Activity,
  },
];

export default function OverviewIntroAndWorkflows({
  onNavigate,
}: OverviewIntroAndWorkflowsProps) {
  const isDark = useIsDark();

  const faqItems = useMemo<LiquidAccordionItem[]>(
    () => [
      {
        id: 'lora-qlora',
        question: 'How do LoRA and 4-bit NF4 QLoRA differ inside MiniMind AI?',
        answer: (
          <div className="space-y-2">
            <p>
              Standard LoRA freezes base weights in BF16/FP16 and trains compact low-rank{' '}
              <code className="font-mono text-xs">A · B</code> projection matrices (such as{' '}
              <code className="font-mono text-xs">q_proj</code> and{' '}
              <code className="font-mono text-xs">v_proj</code>). NF4 QLoRA adds 4-bit NormalFloat
              quantization with double quantization so models like Qwen2.5 and Phi-3.5 fit into
              tighter RAM and VRAM budgets without dropping adapter accuracy.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Configure LoRA / QLoRA in Studio
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        ),
      },
      {
        id: 'local-vs-cloud',
        question: 'Which models run locally vs. through cloud API endpoints?',
        answer: (
          <div className="space-y-2">
            <p>
              Compact open SLMs (SmolLM2, Qwen2.5, Phi-3.5, Gemma-2, Llama-3.2/3.3, Mistral, and
              GPT-2) train locally on CPU or GPU via the built-in LoRA engine. Frontier profiles
              for NVIDIA NIM, Z.ai GLM, ChatGPT, Claude, Gemini, and DeepSeek can also be inspected
              on the Model Wall and tested side by side.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('models')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Inspect catalog in Model Hub
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        ),
      },
      {
        id: 'hallucination-checks',
        question: 'How does structured boolean / choice / score verification catch hallucinations?',
        answer: (
          <div className="space-y-2">
            <p>
              Instead of relying on ungrounded free-text answers alone, Model Playground and
              Evaluation Center enforce calibrated boolean checks, multiple-choice option constraints,
              and rubric score assertions—flagging fabricated claims and computing deterministic pass
              rates across held-out prompts.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('playground')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Run structured test in Playground
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        ),
      },
      {
        id: 'dataset-splitting',
        question: 'How are uploaded datasets validated and split without leakage?',
        answer: (
          <div className="space-y-2">
            <p>
              Dataset Manager validates CSV, JSON, and JSONL rows, normalizes instruction/input/output
              columns, checks for empty or duplicate samples, and creates deterministic Train,
              Validation, and held-out Test splits before any experiment runs.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('datasets')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Inspect datasets in Dataset Manager
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        ),
      },
      {
        id: 'peft-export',
        question: 'What artifacts are exported when an adapter finishes training?',
        answer: (
          <div className="space-y-2">
            <p>
              Every completed run saves its trained adapter checkpoint, step-by-step loss and
              gradient telemetry, evaluation metrics, and a standalone PyTorch + Hugging Face PEFT +
              BitsAndBytes <code className="font-mono text-xs">train_peft.py</code> script for
              reproducible GPU cluster scaling.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('registry')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Open Model Registry
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        ),
      },
    ],
    [onNavigate]
  );

  return (
    <>
      {/* Animated Website Description & Main Aim Intro Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <SpotlightCard
            spotlightColor={isDark ? 'rgba(59, 130, 246, 0.18)' : 'rgba(37, 99, 235, 0.10)'}
            className="h-full p-5"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                <Compass className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                <DisplayText
                  text="About MiniMind AI & Getting Started"
                  variant="section-heading"
                  accentColor="#3B82F6"
                />
              </h2>
            </div>
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              MiniMind AI is a full-stack workspace built for experimenting with Language Models end to end. Begin by uploading, cleaning, and exporting split datasets in{' '}
              <strong className="font-medium text-slate-900 dark:text-slate-100">Dataset Manager</strong>, pick compact open SLMs (SmolLM2, Qwen2.5, Phi-3.5) or test flagship AI models (
              <strong className="font-medium text-slate-900 dark:text-slate-100">
                NVIDIA NIM, Z.ai GLM, ChatGPT, Claude, Gemini, DeepSeek
              </strong>
              ) in <strong className="font-medium text-slate-900 dark:text-slate-100">Model Hub</strong> &amp;{' '}
              <strong className="font-medium text-slate-900 dark:text-slate-100">Model Playground</strong>, and launch LoRA / 4-bit NF4 QLoRA fine-tuning in the{' '}
              <strong className="font-medium text-slate-900 dark:text-slate-100">Fine-Tuning Studio</strong>.
            </p>
          </SpotlightCard>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <SpotlightCard
            spotlightColor={isDark ? 'rgba(6, 182, 212, 0.18)' : 'rgba(14, 165, 233, 0.10)'}
            className="h-full p-5"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                <DisplayText
                  text="Main Aim of This Platform"
                  variant="section-heading"
                  accentColor="#06B6D4"
                />
              </h2>
            </div>
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Our primary aim is to make parameter-efficient LLM customization transparent, verifiable, and reliable—replacing black-box heuristics with real training telemetry, held-out test benchmarks, and structured{' '}
              <span className="font-mono text-micro sm:text-xs text-blue-600 dark:text-blue-400">
                boolean / choice / score
              </span>{' '}
              inference so engineers, students, and researchers can detect hallucinations early, compare base vs. adapter gains, and export ready-to-deploy LoRA weights.
            </p>
          </SpotlightCard>
        </motion.div>
      </div>

      {/* Practical Uses & Example Workflows */}
      <SpotlightCard
        spotlightColor={isDark ? 'rgba(59, 130, 246, 0.14)' : 'rgba(37, 99, 235, 0.08)'}
        className="p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                <DisplayText
                  text="How to Use MiniMind AI — Practical Example Workflows"
                  variant="section-heading"
                  accentColor="#3B82F6"
                />
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real end-to-end ways engineers, students, and ML teams use this studio
              </p>
            </div>
          </div>
          <LiquidButton
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onNavigate('studio')}
          >
            Launch Fine-Tuning Studio
            <ArrowRight className="w-3.5 h-3.5" />
          </LiquidButton>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WORKFLOW_EXAMPLES.map((ex) => (
            <div
              key={ex.title}
              className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/75 dark:bg-[#090B10]/70 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-micro font-mono font-medium text-blue-600 dark:text-blue-400">
                    {ex.step}
                  </span>
                  <ex.icon className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {ex.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {ex.description}
                </p>
                <div className="rounded-lg border border-slate-200/70 dark:border-white/[0.06] bg-white/80 dark:bg-[#11141C] px-3 py-2 font-mono text-micro text-slate-700 dark:text-slate-300">
                  {ex.sample}
                </div>
              </div>
              <div>
                <LiquidButton
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onNavigate(ex.target)}
                >
                  {ex.cta}
                  <ArrowRight className="w-3.5 h-3.5" />
                </LiquidButton>
              </div>
            </div>
          ))}
        </div>
      </SpotlightCard>

      {/* Fine-Tuning & Architecture FAQ (LiquidAccordion - Deferred until near viewport) */}
      <DeferredSection rootMargin="220px 0px" preloadMarginPx={220} minHeightClass="h-[440px]">
        <section
          aria-labelledby="minimind-faq-heading"
          className="rounded-2xl border border-slate-200/85 dark:border-white/[0.08] bg-gradient-to-br from-blue-50/85 via-slate-50/90 to-cyan-50/75 dark:from-[#0C1220]/90 dark:via-[#0B0F1A]/90 dark:to-[#0A1628]/85 p-5 sm:p-7"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <span className="text-xs font-mono text-blue-600 dark:text-blue-400">
                  Architecture &amp; Fine-Tuning Reference
                </span>
              </div>

              <h2
                id="minimind-faq-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
              >
                Frequently asked questions
              </h2>

              <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Explore how MiniMind AI handles low-rank adapter training, dataset splitting,
                structured hallucination audits, and standalone PyTorch PEFT exports.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <LiquidButton
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onNavigate('studio')}
                >
                  Open Fine-Tuning Studio
                  <ArrowRight className="w-3.5 h-3.5" />
                </LiquidButton>
                <LiquidButton
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onNavigate('evaluation')}
                >
                  View Evaluation Center
                </LiquidButton>
              </div>
            </div>

            <div className="lg:col-span-7">
              <LiquidAccordion
                items={faqItems}
                defaultOpen={0}
                tone={isDark ? 'dark' : 'light'}
                headingLevel={3}
              />
            </div>
          </div>
        </section>
      </DeferredSection>
    </>
  );
}
