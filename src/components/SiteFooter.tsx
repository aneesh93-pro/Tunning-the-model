import {
  BookOpen,
  Compass,
  Layers,
  ListChecks,
  Target,
} from 'lucide-react';
import PushpinTearFooter from '@/components/ui/pushpin-tear-footer';
import { LiquidGlassLogo } from '@/components/ui/liquid-glass-logo';
import type { NavSection } from '../views/OverviewView';

interface SiteFooterProps {
  onNavigate: (section: NavSection) => void;
  theme?: 'dark' | 'light';
}

const FOOTER_MAIL = 'mayurianeesh@gmail.com';

export function SiteFooter({ onNavigate, theme = 'dark' }: SiteFooterProps) {
  const navigateAndScroll = (section: NavSection) => {
    onNavigate(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="w-full pt-4 space-y-6">
      {/* Above Footer: Website Information, Uses, How to Use, and Main Aim */}
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <section
          aria-label="About MiniMind AI, Uses, How to Use, and Main Aim"
          className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/95 dark:bg-[#11141C]/95 backdrop-blur-sm p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  About MiniMind AI — Guide, Uses &amp; Mission
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Everything you need to know about what this platform does, how to use it, and its core objective
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              End-to-End LLM &amp; SLM Engineering Studio
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* 1. About the Website */}
            <article className="rounded-lg border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/80 dark:bg-[#090B10]/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <h3>About the Website</h3>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <strong className="font-medium text-slate-900 dark:text-slate-100">MiniMind AI</strong> is a full-stack LLM &amp; Small Language Model Fine-Tuning Studio. It unifies dataset cleaning, multi-model testing across ChatGPT, Claude, Gemini, DeepSeek, and open-weight SLMs, CPU-native LoRA / 4-bit NF4 QLoRA training, and adapter export in one workspace.
              </p>
            </article>

            {/* 2. Uses of the Website */}
            <article className="rounded-lg border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/80 dark:bg-[#090B10]/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Layers className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                <h3>Use of This Website</h3>
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 list-disc pl-4">
                <li>Clean, deduplicate, and export Train / Val / Test dataset splits back as JSONL, CSV, JSON, or ZIP.</li>
                <li>Fine-tune compact SLMs (SmolLM2, Qwen2.5, Phi-3.5) with LoRA or QLoRA adapters.</li>
                <li>Benchmark and test ChatGPT, Claude, Gemini, DeepSeek, and custom adapters side by side.</li>
                <li>Audit hallucination rates with structured <span className="font-mono text-[11px]">boolean / choice / score</span> test reports.</li>
              </ul>
            </article>

            {/* 3. How to Use It */}
            <article className="rounded-lg border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/80 dark:bg-[#090B10]/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <ListChecks className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <h3>How to Use It</h3>
              </div>
              <ol className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 list-decimal pl-4">
                <li>
                  Open{' '}
                  <button
                    type="button"
                    onClick={() => navigateAndScroll('datasets')}
                    className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Dataset Manager
                  </button>{' '}
                  to upload, validate, split, and export processed data.
                </li>
                <li>
                  Browse{' '}
                  <button
                    type="button"
                    onClick={() => navigateAndScroll('models')}
                    className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Model Hub
                  </button>{' '}
                  and pick a model or test it directly in Playground.
                </li>
                <li>
                  Train an adapter in{' '}
                  <button
                    type="button"
                    onClick={() => navigateAndScroll('studio')}
                    className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Fine-Tuning Studio
                  </button>{' '}
                  and watch live loss curves.
                </li>
                <li>
                  Verify results in{' '}
                  <button
                    type="button"
                    onClick={() => navigateAndScroll('evaluation')}
                    className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Evaluation Center
                  </button>{' '}
                  &amp; download PEFT weights.
                </li>
              </ol>
            </article>

            {/* 4. Main Aim of the Website */}
            <article className="rounded-lg border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/80 dark:bg-[#090B10]/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h3>Main Aim of the Website</h3>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                The main aim of MiniMind AI is to make custom language model fine-tuning, dataset engineering, and AI model evaluation <strong className="font-medium text-slate-900 dark:text-slate-100">transparent, leakage-free, and reproducible</strong>—giving engineers, students, and researchers verifiable metrics instead of black-box guesswork.
              </p>
            </article>
          </div>
        </section>
      </div>

      {/* Pushpin Tear Footer */}
      <div className="w-full border-t border-slate-200/80 dark:border-white/[0.08]">
        <PushpinTearFooter
          brand="minimind."
          name="MiniMind AI · Custom LLM Studio"
          logo={<LiquidGlassLogo size="sm" variant="on-sheet" theme={theme} interactive />}
          logoHref="#"
          onLogoClick={() => navigateAndScroll('overview')}
          socials={[
            {
              icon: 'globe',
              label: 'Overview',
              onClick: () => navigateAndScroll('overview'),
            },
            {
              icon: 'link',
              label: 'Model Hub',
              onClick: () => navigateAndScroll('models'),
            },
          ]}
          email={FOOTER_MAIL}
          newsletter={{
            label: 'new model drops & studio updates',
            placeholder: 'you@domain.com',
          }}
          status={{
            label: 'CPU LoRA & Eval Studio ready',
            href: '#',
            onClick: () => navigateAndScroll('studio'),
          }}
          mark="MM / 2026"
          timeZone="Asia/Kolkata"
          timeLabel="IST"
          columns={[
            {
              title: 'workspace',
              links: [
                { label: 'Overview', onClick: () => navigateAndScroll('overview') },
                { label: 'Dataset Manager', onClick: () => navigateAndScroll('datasets') },
                { label: 'Model Hub', onClick: () => navigateAndScroll('models') },
              ],
              cta: { label: 'studio.', onClick: () => navigateAndScroll('studio') },
            },
            {
              title: 'pipeline',
              links: [
                { label: 'Fine-Tuning Studio', onClick: () => navigateAndScroll('studio') },
                { label: 'Evaluation Center', onClick: () => navigateAndScroll('evaluation') },
                { label: 'Model Playground', onClick: () => navigateAndScroll('playground') },
              ],
              cta: {
                label: 'talk.',
                href: `mailto:${FOOTER_MAIL}?subject=MiniMind%20AI%20Studio`,
              },
            },
          ]}
          sideLinks={[
            {
              icon: 'shield',
              label: 'evaluation',
              onClick: () => navigateAndScroll('evaluation'),
            },
            {
              icon: 'doc',
              label: 'history',
              onClick: () => navigateAndScroll('history'),
            },
          ]}
          chat={{
            label: 'playground',
            href: '#',
            onClick: () => navigateAndScroll('playground'),
          }}
          copyright="© 2026 MiniMind AI"
          credit="Engineered by KANCHARLA ANEESH"
          handle={{
            label: '@minimind.ai',
            onClick: () => navigateAndScroll('overview'),
          }}
          sheet={theme === 'dark' ? '#186ee0' : '#1a7ff0'}
          paper={theme === 'dark' ? '#eef2f7' : '#f3f3f1'}
          sheetInk="#ffffff"
          paperInk={theme === 'dark' ? '#114299' : '#1458c4'}
          seed={7}
          height="clamp(640px, 84svh, 760px)"
          fontSans="var(--font-display), var(--font-sans), system-ui, sans-serif"
        />
      </div>
    </div>
  );
}
