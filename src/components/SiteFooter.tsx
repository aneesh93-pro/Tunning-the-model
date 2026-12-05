import StickerSlapFooter from '@/components/ui/sticker-slap-footer';
import type { NavSection } from '../views/OverviewView';

interface SiteFooterProps {
  onNavigate: (section: NavSection) => void;
  theme?: 'dark' | 'light';
}

const FOOTER_MAIL = 'aneeshkancharla2007@gmail.com';

export function SiteFooter({ onNavigate, theme = 'light' }: SiteFooterProps) {
  const navigateAndScroll = (section: NavSection) => {
    onNavigate(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isDark = theme === 'dark';

  return (
    <div className="w-full pt-4 border-t border-slate-200/80 dark:border-white/[0.08]">
      <StickerSlapFooter
        wordmark="minimind"
        onHomeClick={() => navigateAndScroll('overview')}
        navLabel="studio"
        onNavClick={() => navigateAndScroll('studio')}
        onChatClick={() => navigateAndScroll('playground')}
        chatLabel="test in playground"
        jobsLabel="modules"
        jobs={[
          { title: 'fine-tuning studio', onClick: () => navigateAndScroll('studio') },
          { title: 'dataset manager', onClick: () => navigateAndScroll('datasets') },
          { title: 'evaluation center', onClick: () => navigateAndScroll('evaluation') },
        ]}
        officeLabel="architecture"
        address={['CPU LoRA & NF4 QLoRA', 'SmolLM2 · Qwen2.5 · Phi-3.5']}
        mapLabel="Browse Model Hub"
        onMapClick={() => navigateAndScroll('models')}
        contactLabel="contact"
        email={FOOTER_MAIL}
        copiedLabel="copied, ready!"
        note="*boolean / choice / score verification & PEFT adapter export."
        socials={[
          {
            kind: 'dribbble',
            label: 'Model Hub',
            onClick: () => navigateAndScroll('models'),
          },
          {
            kind: 'youtube',
            label: 'Training Monitor',
            onClick: () => navigateAndScroll('monitor'),
          },
          {
            kind: 'x',
            label: 'Model Registry',
            onClick: () => navigateAndScroll('registry'),
          },
        ]}
        stickers={[
          { kind: 'burst', text: 'lora!' },
          'smiley',
          { kind: 'bubble', text: 'ai!' },
          'daisy',
          'bolt',
          'heart',
        ]}
        credits={[
          { role: 'engineered by', name: 'KANCHARLA ANEESH' },
          { role: 'platform', name: 'MiniMind AI · Custom LLM Studio' },
          { role: 'stickers', name: 'drawn in code, peel freely' },
        ]}
        height="clamp(540px, 76svh, 680px)"
        wordmarkMaxHeight="42svh"
        paper={isDark ? '#0f1522' : '#f1f5f9'}
        panel={isDark ? '#1d4ed8' : '#2563eb'}
        ink={isDark ? '#f8fafc' : '#0f172a'}
        tagInk="#0f172a"
        cream={isDark ? '#f8fafc' : '#ffffff'}
        accent="#ff6a2b"
        fontSans="var(--font-display), var(--font-sans), system-ui, sans-serif"
      />
    </div>
  );
}
