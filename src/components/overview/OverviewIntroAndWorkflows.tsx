import {
  Activity,
  ArrowRight,
  Compass,
  Database,
  FlaskConical,
  Layers,
  SquareTerminal,
  Target,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DisplayText } from '@/components/ui/DisplayText';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { useIsDark } from '@/lib/useDarkMode';
import type { NavSection } from '@/views/OverviewView';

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
    </>
  );
}
