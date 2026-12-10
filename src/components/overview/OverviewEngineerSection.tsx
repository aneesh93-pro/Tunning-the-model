import { useEffect, useState } from 'react';
import { Check, Copy, Mail, SquareTerminal, UserCheck, X } from 'lucide-react';
import { DisplayText } from '@/components/ui/DisplayText';
import { LiquidButton } from '@/components/ui/liquid-glass-button';
import ProfileCard from '@/components/reactbits/ProfileCard';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { useIsDark } from '@/lib/useDarkMode';
import type { NavSection } from '@/views/OverviewView';

interface OverviewEngineerSectionProps {
  onNavigate: (section: NavSection, experimentId?: string) => void;
}

const ENGINEER_EMAIL = 'aneeshkancharla2007@gmail.com';
const ENGINEER_PHOTO =
  '/assets/aistudio/BF87E7A0-2FE4-4B72-87E7-0BF358535B01__1__4fc2fed6.jpg';

export default function OverviewEngineerSection({
  onNavigate,
}: OverviewEngineerSectionProps) {
  const isDark = useIsDark();
  const [contactOpen, setContactOpen] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  useEffect(() => {
    if (!contactOpen) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContactOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contactOpen]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(ENGINEER_EMAIL);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2200);
    } catch {
      setEmailCopied(false);
    }
  };

  return (
    <>
      <SpotlightCard
        spotlightColor={isDark ? 'rgba(59, 130, 246, 0.16)' : 'rgba(37, 99, 235, 0.09)'}
        className="p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <ProfileCard
              name="KANCHARLA ANEESH"
              title="AI ENGINEER"
              handle="kancharla.aneesh"
              status="Online"
              statusColor="#22c55e"
              contactText="Contact"
              avatarUrl={ENGINEER_PHOTO}
              miniAvatarUrl={ENGINEER_PHOTO}
              photoPosition="center 12%"
              holo={0.55}
              glare={0.4}
              tiltStrength={12}
              parallax={8}
              radius={16}
              enableTilt
              intro
              showUserInfo
              enableMobileTilt
              theme={isDark ? 'dark' : 'light'}
              onContactClick={() => setContactOpen(true)}
            />
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <DisplayText
                    text="AI Engineer Profile & Workspace Architect"
                    variant="section-heading"
                    accentColor="#3B82F6"
                  />
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  KANCHARLA ANEESH · AI ENGINEER · Custom SLM Fine-Tuning &amp; Evaluation
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Focused on designing parameter-efficient Small Language Model pipelines, deterministic LoRA &amp; 4-bit NF4 QLoRA training workflows, and hallucination-resistant evaluation harnesses with structured{' '}
              <span className="font-mono text-micro sm:text-xs text-blue-600 dark:text-blue-400">
                boolean / choice / score
              </span>{' '}
              model reporting.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-slate-200/80 dark:border-white/[0.06] text-xs">
              <div className="rounded-lg border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-[#090B10]/60 p-3.5">
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  Core Engineering Stack
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                  LoRA / QLoRA NF4 quantization, causal SLM training, token-level evaluation, and PEFT export automation.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-[#090B10]/60 p-3.5">
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  Verification &amp; Reliability
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                  Structured inference testing across SmolLM2, Qwen2.5, and Phi-3.5 adapters with downloadable model reports.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <LiquidButton
                type="button"
                variant="default"
                onClick={() => setContactOpen(true)}
              >
                <Mail className="w-3.5 h-3.5" />
                Contact AI Engineer
              </LiquidButton>
              <LiquidButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onNavigate('playground')}
              >
                <SquareTerminal className="w-3.5 h-3.5" />
                Test Models in Playground
              </LiquidButton>
            </div>
          </div>
        </div>
      </SpotlightCard>

      {contactOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="engineer-contact-title"
          onClick={() => setContactOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#11141C] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={ENGINEER_PHOTO}
                  alt="KANCHARLA ANEESH"
                  loading="lazy"
                  decoding="async"
                  className="w-12 h-12 rounded-full object-cover object-[center_12%] border border-slate-200 dark:border-white/[0.12] shrink-0"
                />
                <div className="min-w-0">
                  <h3
                    id="engineer-contact-title"
                    className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate"
                  >
                    KANCHARLA ANEESH
                  </h3>
                  <p className="text-xs font-mono text-blue-600 dark:text-blue-400">
                    AI ENGINEER
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close contact dialog"
                onClick={() => setContactOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#090B10] p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Role</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  AI ENGINEER
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Handle</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  @kancharla.aneesh
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Email</span>
                <span className="font-mono text-slate-900 dark:text-slate-100 truncate">
                  {ENGINEER_EMAIL}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <LiquidButton
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCopyEmail}
              >
                {emailCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    Copied Email
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Email
                  </>
                )}
              </LiquidButton>
              <a
                href={`mailto:${ENGINEER_EMAIL}?subject=MiniMind%20AI%20Studio`}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border border-white/95 bg-white/85 hover:bg-white text-slate-900 dark:border-white/90 dark:bg-white/[0.86] dark:hover:bg-white dark:text-slate-950 backdrop-blur-xl shadow-[0_4px_18px_rgba(255,255,255,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all"
              >
                <Mail className="w-3.5 h-3.5" />
                Send Email
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
