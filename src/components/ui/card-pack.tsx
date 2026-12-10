'use client';

import { useEffect, useRef, useState } from 'react';
import {
  buildBodyClipPolygon,
  buildRagLinePoints,
  buildStripClipPolygon,
  CARD_PACK_BODY_SHARE,
  CARD_PACK_SLICES,
  CARD_PACK_STRIP_SHARE,
  computeCardDealSpot,
  computeCardWaveGoal,
  computeSliceCylinderTransform,
  doesCardRowFit,
  generateRagPoints,
  type Pack,
  type PackCard,
} from '@/utils/cardPackMath';

export type { Pack, PackCard };

type CardPackProps = {
  /** The packs, opened one after another. Put the rare card last in each. */
  packs: Pack[];
  className?: string;
  selectedModelId?: string;
  onCardSelect?: (card: PackCard) => void;
  onPackOpened?: (pack: Pack) => void;
};

const SCENE = 'cubic-bezier(0.76, 0, 0.24, 1)';
const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const CONFETTI = ['#ff4fa3', '#ffd23f', '#3dd68c', '#3c8bff', '#a066ff', '#ff7a3d', '#ffffff'];

const RAG = generateRagPoints(80);
const STRIP_CLIP = buildStripClipPolygon(RAG);
const BODY_CLIP = buildBodyClipPolygon(RAG, CARD_PACK_STRIP_SHARE, CARD_PACK_BODY_SHARE);
const RAG_LINE = buildRagLinePoints(RAG);
const SILVER =
  'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.5) 18%, rgba(255,255,255,0) 31%, rgba(0,0,0,0.06) 47%, rgba(255,255,255,0.35) 63%, rgba(255,255,255,0) 78%, rgba(0,0,0,0.05) 92%), linear-gradient(180deg, #f1f2f4, #cfd3d9 40%, #eceef1 58%, #b4bac2)';

/**
 * Interactive foil booster pack. Tear along the perforated strip or click to burst confetti,
 * lift the 5-card hand, deal into a row or fanned hand, and flip one by one ending on the rare foil card.
 */
export function CardPack({
  packs,
  className = '',
  selectedModelId,
  onCardSelect,
  onPackOpened,
}: CardPackProps) {
  const stage = useRef<HTMLDivElement>(null);
  const packEl = useRef<HTMLButtonElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const slit = useRef<HTMLDivElement>(null);
  const mouth = useRef<HTMLSpanElement>(null);
  const fibres = useRef<HTMLDivElement>(null);
  const slices = useRef<(HTMLDivElement | null)[]>([]);
  const geo = useRef({ w: 0, h: 0 });
  const pull = useRef(0);
  const rays = useRef<HTMLDivElement>(null);
  const confetti = useRef<HTMLCanvasElement>(null);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);
  const [which, setWhich] = useState(0);
  const [phase, setPhase] = useState<'sealed' | 'opening' | 'dealt'>('sealed');
  const [said, setSaid] = useState('');
  const [fan, setFan] = useState(false);
  const tear = useRef(0);
  const busy = useRef(false);
  const pack = packs[which % packs.length];

  const pieces = useRef<
    {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      vr: number;
      w: number;
      h: number;
      c: string;
      life: number;
    }[]
  >([]);
  const fling = useRef(() => {});

  const burst = (x: number, y: number, count: number, spread = 1) => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6 * spread;
      const s = 380 + Math.random() * 620;
      pieces.current.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: Math.random() * 6,
        vr: (Math.random() - 0.5) * 14,
        w: 5 + Math.random() * 7,
        h: 3 + Math.random() * 5,
        c: CONFETTI[i % CONFETTI.length],
        life: 1,
      });
    }
    fling.current();
  };

  useEffect(() => {
    const cv = confetti.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let then = performance.now();
    let running = false;

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!pieces.current.length) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
        running = false;
        return;
      }
      raf = requestAnimationFrame(frame);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      pieces.current = pieces.current.filter((p) => p.life > 0 && p.y < cv.clientHeight + 40);
      for (const p of pieces.current) {
        p.vy += 900 * dt;
        p.vx *= Math.exp(-dt * 1.6);
        p.vy *= Math.exp(-dt * 1.2);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        p.life -= dt * 0.3;
        ctx.setTransform(
          dpr * Math.cos(p.r),
          dpr * Math.sin(p.r),
          -dpr * Math.sin(p.r) * Math.cos(p.r * 2),
          dpr * Math.cos(p.r) * Math.cos(p.r * 2),
          p.x * dpr,
          p.y * dpr
        );
        ctx.globalAlpha = Math.min(1, p.life * 2);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
    };

    fling.current = () => {
      if (running) return;
      running = true;
      then = performance.now();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(cv.clientWidth * dpr);
      cv.height = Math.round(cv.clientHeight * dpr);
      raf = requestAnimationFrame(frame);
    };

    return () => {
      cancelAnimationFrame(raf);
      fling.current = () => {};
    };
  }, []);

  // Sealed foil pack subtly leans toward pointer
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const look = { x: 0, y: 0, sx: 0, sy: 0 };
    let raf = 0;
    let then = performance.now();
    let running = false;

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const k = 1 - Math.exp(-dt * 5);
      look.sx += (look.x - look.sx) * k;
      look.sy += (look.y - look.sy) * k;
      if (Math.abs(look.x - look.sx) + Math.abs(look.y - look.sy) < 0.002) {
        look.sx = look.x;
        look.sy = look.y;
        running = false;
      } else {
        raf = requestAnimationFrame(frame);
      }
      const p = packEl.current;
      if (p) {
        p.style.setProperty('--ry', `${(look.sx * 14).toFixed(2)}deg`);
        p.style.setProperty('--rx', `${(-look.sy * 10).toFixed(2)}deg`);
        p.style.setProperty('--mx', `${(50 + look.sx * 40).toFixed(1)}%`);
        p.style.setProperty('--my', `${(50 + look.sy * 40).toFixed(1)}%`);
      }
    };

    const wake = () => {
      if (running) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) return;
      look.x = ((e.clientX - b.left) / b.width) * 2 - 1;
      look.y = ((e.clientY - b.top) / b.height) * 2 - 1;
      wake();
    };

    el.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
    };
  }, []);

  const measure = () => {
    if (strip.current) {
      geo.current = { w: strip.current.offsetWidth, h: strip.current.offsetHeight };
    }
  };

  const setTear = (p: number, up = 0) => {
    tear.current = p;
    pull.current = up;
    if (!geo.current.w) measure();
    const { w, h } = geo.current;
    if (!w) return;
    const sw = w / CARD_PACK_SLICES;
    const front = p * (w + sw);
    const r = w * 0.055;
    const lift = up * 0.8 + p * h * 0.3;
    const lean = Math.min(0.6, p * 0.18 + up / Math.max(1, h * 14));

    for (let i = 0; i < CARD_PACK_SLICES; i++) {
      const sl = slices.current[i];
      if (!sl) continue;
      const mid = (i + 0.5) * sw;
      const pose = computeSliceCylinderTransform(mid, front, r, lift, lean);
      const shades = sl.querySelectorAll<HTMLElement>('[data-shade]');
      if (!pose.active) {
        if (sl.style.transform) {
          sl.style.transform = '';
          shades.forEach((x) => {
            x.style.opacity = '0';
          });
        }
        continue;
      }
      sl.style.transform = `translate3d(${(pose.x - mid).toFixed(2)}px, ${pose.y.toFixed(
        2
      )}px, ${pose.z.toFixed(2)}px) rotateZ(${(-lean * pose.leanK).toFixed(
        4
      )}rad) rotateY(${pose.theta.toFixed(4)}rad)`;
      if (shades[0]) shades[0].style.opacity = pose.frontShadeOpacity.toFixed(3);
      if (shades[1]) shades[1].style.opacity = pose.backShadeOpacity.toFixed(3);
    }

    const openRatio = Math.min(1, front / w);
    const hide = `inset(0 ${((1 - openRatio) * 100).toFixed(2)}% 0 0)`;
    if (mouth.current) mouth.current.style.clipPath = hide;
    if (fibres.current) fibres.current.style.clipPath = hide;
    if (slit.current) {
      slit.current.style.opacity = String(Math.min(1, p * 1.6));
      slit.current.style.transform = `scaleX(${openRatio.toFixed(3)})`;
    }
    if (rays.current) rays.current.style.opacity = String(p * 0.35);
  };

  const open = async () => {
    if (busy.current || phase !== 'sealed') return;
    const st = stage.current;
    const pk = packEl.current;
    if (!st || !pk) return;
    busy.current = true;
    setPhase('opening');

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const d = (ms: number) => (reduced ? 1 : ms);
    const pb = pk.getBoundingClientRect();
    const sb = st.getBoundingClientRect();

    measure();
    const from = tear.current;
    const lifted = pull.current;
    const goal = Math.max(lifted, geo.current.h * 1.4);

    await new Promise<void>((done) => {
      const t0 = performance.now();
      const run = (now: number) => {
        const t = Math.min(1, (now - t0) / d(640 * (1 - from) + 1));
        const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        setTear(from + (1 - from) * e, lifted + (goal - lifted) * e);
        if (t < 1) requestAnimationFrame(run);
        else done();
      };
      requestAnimationFrame(run);
    });

    strip.current?.animate(
      [
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
        { transform: 'translate(90px, -240px) rotate(32deg)', opacity: 0, offset: 1 },
      ],
      { duration: d(760), easing: OUT, fill: 'forwards' }
    );

    burst(pb.left - sb.left + pb.width / 2, pb.top - sb.top + pb.height * 0.1, 120);
    rays.current?.animate(
      [
        { opacity: 0.35, scale: 0.6 },
        { opacity: 0.9, scale: 1.15, offset: 0.3 },
        { opacity: 0, scale: 1.4 },
      ],
      { duration: d(1800), easing: 'ease-out', fill: 'forwards' }
    );

    const n = pack.cards.length;
    const rise = cardEls.current.slice(0, n).map(
      (c, i) =>
        c!.animate(
          [
            { transform: 'translate(-50%, -50%) scale(0.82)' },
            {
              transform: `translate(-50%, calc(-50% - ${pb.height * 0.6}px)) scale(0.86) rotate(${
                (i - (n - 1) / 2) * 3
              }deg)`,
            },
          ],
          {
            duration: d(650),
            delay: d(i * 90),
            easing: OUT,
            fill: 'forwards',
          }
        ).finished
    );

    await new Promise((r) => setTimeout(r, d(420)));
    pk.animate(
      [
        { translate: '-50% -50%', rotate: '0deg' },
        { translate: `-50% calc(-50% + ${sb.height}px)`, rotate: '9deg' },
      ],
      { duration: d(900), easing: SCENE, fill: 'forwards' }
    );
    await Promise.all(rise);

    const cardWidth = cardEls.current[0]?.offsetWidth || 160;
    const row = doesCardRowFit(n, st.clientWidth, cardWidth);
    setFan(!row);

    const dealt = Promise.all(
      cardEls.current.slice(0, n).map((c, i) => {
        const s = computeCardDealSpot(i, n, st.clientWidth, c?.offsetWidth || cardWidth, row);
        const nowTransform = getComputedStyle(c!).transform;
        return c!.animate(
          [
            { transform: nowTransform },
            {
              transform: `translate(calc(-50% + ${s.x}px), calc(-50% + ${s.y}px)) rotate(${s.r}deg)`,
            },
          ],
          { duration: d(800), easing: SCENE, fill: 'forwards' }
        ).finished;
      })
    );

    await new Promise((r) => setTimeout(r, d(620)));

    await Promise.all(
      cardEls.current.slice(0, n).map((c, i) => {
        const inner = c!.firstElementChild as HTMLElement;
        const rare = Boolean(pack.cards[i].rare);
        const delayMs = d(i * 120);
        if (rare) {
          setTimeout(() => {
            const cb = c!.getBoundingClientRect();
            burst(cb.left - sb.left + cb.width / 2, cb.top - sb.top + cb.height * 0.4, 90, 2.2);
          }, delayMs + d(460));
        }
        return inner.animate(
          [
            { transform: 'rotateY(180deg)' },
            { transform: rare ? 'rotateY(0deg) scale(1.08)' : 'rotateY(0deg)', offset: 0.75 },
            { transform: 'rotateY(0deg)' },
          ],
          { duration: d(720), delay: delayMs, easing: SCENE, fill: 'forwards' }
        ).finished;
      })
    );

    await dealt;
    setSaid(`Opened ${pack.name} pack: ${pack.cards.map((c) => c.name).join(', ')}.`);
    setPhase('dealt');
    onPackOpened?.(pack);
    busy.current = false;
  };

  // Dealt cards ripple cleanly under pointer
  useEffect(() => {
    if (phase !== 'dealt') return;
    const st = stage.current;
    if (!st) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cards = cardEls.current.slice(0, pack.cards.length).map((el) => ({
      el: el!,
      face: el!.firstElementChild!.firstElementChild as HTMLElement,
      lift: 0,
      tx: 0,
      ty: 0,
      goal: { lift: 0, tx: 0, ty: 0 },
    }));
    let boxes: DOMRect[] | null = null;
    let raf = 0;
    let then = performance.now();
    let running = false;

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const k = reduced ? 1 : 1 - Math.exp(-dt * 11);
      let moving = false;
      for (const c of cards) {
        c.lift += (c.goal.lift - c.lift) * k;
        c.tx += (c.goal.tx - c.tx) * k;
        c.ty += (c.goal.ty - c.ty) * k;
        if (
          Math.abs(c.goal.lift - c.lift) + Math.abs(c.goal.tx - c.tx) + Math.abs(c.goal.ty - c.ty) >
          0.02
        ) {
          moving = true;
        } else {
          Object.assign(c, c.goal);
        }
        c.face.style.transform = `translate3d(0, ${(-c.lift).toFixed(2)}px, 0) rotateX(${c.tx.toFixed(
          2
        )}deg) rotateY(${c.ty.toFixed(2)}deg)`;
      }
      if (moving) raf = requestAnimationFrame(frame);
      else running = false;
    };

    const wake = () => {
      if (running) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (!boxes) boxes = cards.map((c) => c.el.getBoundingClientRect());
      const bx = boxes;
      if (!bx.length) return;
      const w = bx[0].width;
      const top = Math.min(...bx.map((b) => b.top));
      const bottom = Math.max(...bx.map((b) => b.bottom));
      const near =
        e.clientY > top - 60 &&
        e.clientY < bottom + 60 &&
        e.clientX > bx[0].left - w * 0.6 &&
        e.clientX < bx[bx.length - 1].right + w * 0.6;
      let hit = -1;
      bx.forEach((b, i) => {
        if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) {
          hit = i;
        }
      });
      cards.forEach((c, i) => {
        c.goal = computeCardWaveGoal(e.clientX, e.clientY, bx[i], w, i === hit, near, reduced);
      });
      wake();
    };

    const onLeave = () => {
      cards.forEach((c) => {
        c.goal = { lift: 0, tx: 0, ty: 0 };
      });
      wake();
    };

    const onResize = () => {
      boxes = null;
    };

    st.addEventListener('pointermove', onMove);
    st.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      st.removeEventListener('pointermove', onMove);
      st.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
    };
  }, [phase, pack.cards.length]);

  const again = async () => {
    if (busy.current) return;
    const st = stage.current;
    if (!st) return;
    busy.current = true;
    setPhase('opening');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const h = st.clientHeight;

    await Promise.all(
      cardEls.current.slice(0, pack.cards.length).map((c, i) => {
        const nowTransform = getComputedStyle(c!).transform;
        return c!.animate(
          [
            { transform: nowTransform, opacity: 1 },
            { transform: `translate(-50%, ${h}px) rotate(${(i - 2) * 9}deg)`, opacity: 1 },
          ],
          { duration: reduced ? 1 : 700, delay: reduced ? 0 : i * 50, easing: SCENE, fill: 'forwards' }
        ).finished;
      })
    );

    packEl.current?.getAnimations().forEach((a) => a.cancel());
    strip.current?.getAnimations().forEach((a) => a.cancel());
    rays.current?.getAnimations().forEach((a) => a.cancel());
    setTear(0, 0);
    setSaid('');
    setWhich((w) => w + 1);
    setPhase('sealed');
    packEl.current?.animate(
      [
        { translate: `-50% calc(-50% + ${h * 0.7}px)`, opacity: 0 },
        { translate: '-50% -50%', opacity: 1 },
      ],
      { duration: reduced ? 1 : 900, easing: OUT }
    );
    busy.current = false;
  };

  const drag = useRef<{ x: number; y: number; w: number; moved: boolean } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if (phase !== 'sealed' || busy.current || !packEl.current) return;
    const b = packEl.current.getBoundingClientRect();
    if (e.clientY > b.top + b.height * 0.24) return;
    packEl.current.setPointerCapture(e.pointerId);
    measure();
    drag.current = { x: e.clientX, y: e.clientY, w: b.width, moved: false };
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const p = Math.max(0, Math.min(1, (e.clientX - drag.current.x) / (drag.current.w * 0.8)));
    if (p > 0.02) drag.current.moved = true;
    setTear(
      p,
      Math.max(0, Math.min(geo.current.h * 4, drag.current.y - e.clientY)) * Math.min(1, p * 6)
    );
    if (p >= 1) {
      drag.current = null;
      void open();
    }
  };

  const onUp = () => {
    const dr = drag.current;
    drag.current = null;
    if (!dr) return;
    if (tear.current > 0.55) {
      void open();
    } else if (dr.moved) {
      const from = tear.current;
      const up = pull.current;
      const t0 = performance.now();
      const run = (now: number) => {
        const t = Math.min(1, (now - t0) / 380);
        setTear(from * (1 - t) ** 2, up * (1 - t) ** 2);
        if (t < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }
  };

  const foil = (color: string) => ({
    background: `radial-gradient(70% 50% at var(--mx,50%) var(--my,40%), rgba(255,255,255,0.45), rgba(255,255,255,0) 60%), repeating-linear-gradient(118deg, rgba(255,255,255,0) 0 9px, rgba(255,255,255,0.07) 10px 11px, rgba(0,0,0,0.05) 12px 14px), linear-gradient(90deg, rgba(0,0,0,0.28), rgba(0,0,0,0) 14%, rgba(0,0,0,0) 86%, rgba(0,0,0,0.3)), ${color}`,
  });

  return (
    <div
      ref={stage}
      data-slot="card-pack"
      data-phase={phase}
      className={`relative size-full overflow-hidden touch-pan-y select-none [perspective:90rem] ${className}`}
    >
      {/* Conic holo rays behind the pack when torn */}
      <div
        ref={rays}
        aria-hidden="true"
        className="pack-rays-spin pointer-events-none absolute top-[var(--pack-y,42%)] left-1/2 size-[min(120vmin,56rem)] -translate-1/2 rounded-full opacity-0 [background:repeating-conic-gradient(from_0deg,rgba(59,130,246,0.48)_0_8deg,rgba(99,102,241,0.45)_8deg_16deg,rgba(6,182,212,0.48)_16deg_24deg,rgba(168,85,247,0.45)_24deg_32deg,rgba(255,210,63,0.42)_32deg_40deg)] [mask-image:radial-gradient(closest-side,#000,transparent)]"
      />

      {/* Dealt cards */}
      {pack.cards.map((c, i) => {
        const isCardSelected = Boolean(selectedModelId && c.modelId === selectedModelId);
        return (
          <div
            key={`${which}-${i}`}
            ref={(node) => {
              cardEls.current[i] = node;
            }}
            className={`group absolute top-[var(--pack-y,42%)] left-1/2 z-10 w-[var(--card,min(10.5rem,30vw))] [transform:translate(-50%,-50%)_scale(0.82)] [perspective:60rem] ${
              phase === 'sealed' ? 'invisible' : ''
            }`}
            onPointerMove={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              if (!b.width || !b.height) return;
              e.currentTarget.style.setProperty(
                '--cx',
                `${(((e.clientX - b.left) / b.width) * 100).toFixed(1)}%`
              );
              e.currentTarget.style.setProperty(
                '--cy',
                `${(((e.clientY - b.top) / b.height) * 100).toFixed(1)}%`
              );
            }}
          >
            <div className="relative aspect-[5/7] [transform:rotateY(180deg)] [transform-style:preserve-3d]">
              <div
                className={`absolute inset-0 overflow-hidden rounded-[7%/5%] shadow-[0_20px_40px_-18px_rgba(0,0,0,0.45)] [backface-visibility:hidden] ${
                  isCardSelected ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-[#090B10]' : ''
                }`}
                style={{ background: c.tone ?? '#f4f1ec' }}
              >
                <div className="flex size-full flex-col p-[6.5%] text-slate-950">
                  <div className="flex items-baseline justify-between gap-1 text-[clamp(10px,1vw,12.5px)] font-semibold">
                    <span className="truncate">{c.name}</span>
                    <span className="font-mono tabular-nums text-slate-800 shrink-0">{c.no}</span>
                  </div>
                  <img
                    src={c.src}
                    alt={c.alt}
                    draggable={false}
                    className="mt-[5%] min-h-0 w-full flex-1 rounded-[4%/3%] object-cover"
                  />
                  <div className="mt-[5%] flex items-center justify-between gap-1 text-[clamp(9px,0.85vw,11px)] font-semibold text-slate-800">
                    <span className="truncate">{c.rare ? 'Rare · Holo' : c.subtitle ?? 'Common'}</span>
                    {isCardSelected && (
                      <span className="font-bold text-blue-700 shrink-0">Active</span>
                    )}
                  </div>
                </div>

                {phase === 'dealt' && onCardSelect && (
                  <button
                    type="button"
                    aria-label={`Select ${c.name} (${c.no})`}
                    onClick={() => onCardSelect(c)}
                    className="absolute inset-0 z-10 rounded-[7%/5%] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
                  />
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 mix-blend-color-dodge transition-opacity duration-500 group-hover:opacity-95"
                  style={{
                    opacity: c.rare ? 0.58 : 0.22,
                    backgroundImage:
                      'linear-gradient(115deg, transparent 15%, #ff4fd0 28%, #ffcf4a 38%, #3dffa0 48%, #3dc8ff 58%, #a070ff 70%, transparent 85%)',
                    backgroundSize: '260% 260%',
                    backgroundPosition: 'calc(100% - var(--cx, 30%)) calc(100% - var(--cy, 30%))',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 mix-blend-soft-light [background:radial-gradient(60%_45%_at_var(--cx,30%)_var(--cy,25%),rgba(255,255,255,0.8),transparent_70%)]"
                />
              </div>

              {/* Card back */}
              <div
                aria-hidden="true"
                className="absolute inset-0 overflow-hidden rounded-[7%/5%] bg-[#f7f5f1] p-[6%] shadow-[0_20px_40px_-18px_rgba(0,0,0,0.45)] [backface-visibility:hidden] [transform:rotateY(180deg)]"
              >
                <div className="relative size-full overflow-hidden rounded-[5%/3.5%]" style={{ background: pack.color }}>
                  <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_center,#fff_1.4px,transparent_1.6px)] [background-size:14px_14px]" />
                  <svg viewBox="0 0 100 100" className="absolute top-1/2 left-1/2 w-[38%] -translate-1/2 opacity-90">
                    <path
                      d="M50 4 C56 34 66 44 96 50 C66 56 56 66 50 96 C44 66 34 56 4 50 C34 44 44 34 50 4 Z"
                      fill="none"
                      stroke="#fff"
                      strokeWidth="3"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Sealed foil booster pack */}
      <button
        ref={packEl}
        type="button"
        aria-label={`Open the ${pack.name} pack`}
        disabled={phase !== 'sealed'}
        onClick={() => !drag.current?.moved && tear.current < 0.02 && void open()}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="absolute top-[var(--pack-y,42%)] left-1/2 z-20 aspect-[0.68] w-[var(--pack,min(13.5rem,46vw))] -translate-1/2 cursor-pointer touch-none [transform-style:preserve-3d] focus-visible:outline-none disabled:cursor-default [&:focus-visible_.pack-body]:outline-2 [&:focus-visible_.pack-body]:outline-offset-4 [&:focus-visible_.pack-body]:outline-blue-400"
        style={{ transform: 'rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))' }}
      >
        <span className="pack-float absolute inset-0 block [transform-style:preserve-3d]">
          <span
            className="pack-body absolute inset-x-0 top-[13%] bottom-0 block drop-shadow-[0_30px_30px_rgba(0,0,0,0.3)]"
            style={{ clipPath: BODY_CLIP, ...foil(pack.color) }}
          >
            <span
              ref={mouth}
              className="absolute inset-x-0 top-0 block h-[4.5%] [background:linear-gradient(to_bottom,rgba(15,23,42,0.55),rgba(15,23,42,0.18)_55%,transparent)]"
              style={{ clipPath: 'inset(0 100% 0 0)' }}
            />
            <span className="absolute inset-x-[10%] top-[9%] flex items-baseline justify-between gap-2 text-white">
              <span className="text-[clamp(1.25rem,2.6vw,1.9rem)] leading-none font-bold tracking-[-0.04em]">
                {pack.name}
              </span>
              <span className="text-[11px] font-medium opacity-80 shrink-0">
                {pack.cards.length} cards
              </span>
            </span>

            <svg
              viewBox="0 0 100 100"
              aria-hidden="true"
              className="absolute top-[34%] left-1/2 w-[46%] -translate-x-1/2 drop-shadow-[0_8px_10px_rgba(0,0,0,0.25)]"
            >
              <defs>
                <linearGradient id={`metal-${which}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ffffff" />
                  <stop offset="0.35" stopColor="#c9d2ff" />
                  <stop offset="0.55" stopColor="#dbeafe" />
                  <stop offset="0.8" stopColor="#93c5fd" />
                  <stop offset="1" stopColor="#ffffff" />
                </linearGradient>
              </defs>
              <path
                d="M50 4 C56 34 66 44 96 50 C66 56 56 66 50 96 C44 66 34 56 4 50 C34 44 44 34 50 4 Z"
                fill={`url(#metal-${which})`}
              />
            </svg>
            <span className="absolute inset-x-[10%] bottom-[9%] text-[11px] font-medium text-white/85">
              Tear along the top or click
            </span>
          </span>

          <div
            ref={slit}
            aria-hidden="true"
            className="absolute inset-x-[2%] top-[13.6%] h-[1.2%] origin-left scale-x-0 rounded-full bg-white opacity-0 shadow-[0_0_18px_6px_rgba(255,255,255,0.7)]"
          />

          <div
            ref={fibres}
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[15%]"
            style={{ clipPath: 'inset(0 100% 0 0)' }}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              <polyline
                points={RAG_LINE}
                fill="none"
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="bevel"
              />
              <polyline
                points={RAG_LINE}
                fill="none"
                stroke="#fff"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="bevel"
              />
            </svg>
          </div>

          <div
            ref={strip}
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[15%] origin-[30%_100%] [transform-style:preserve-3d]"
          >
            {Array.from({ length: CARD_PACK_SLICES }, (_, i) => (
              <div
                key={i}
                ref={(node) => {
                  slices.current[i] = node;
                }}
                className="absolute inset-y-0 [transform-style:preserve-3d]"
                style={{ left: `${(i / CARD_PACK_SLICES) * 100}%`, width: `${100 / CARD_PACK_SLICES}%` }}
              >
                <div className="absolute inset-0 [backface-visibility:hidden]" style={{ clipPath: 'inset(0 -0.5px)' }}>
                  <div
                    className="absolute inset-y-0"
                    style={{
                      left: `${-i * 100}%`,
                      width: `${CARD_PACK_SLICES * 100}%`,
                      clipPath: STRIP_CLIP,
                      ...foil(pack.color),
                    }}
                  >
                    <span className="absolute inset-x-[4%] top-[83%] border-b border-dashed border-white/55" />
                    <span data-shade className="absolute inset-0 bg-black opacity-0" />
                  </div>
                </div>
                <div
                  className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)_scaleX(-1)]"
                  style={{ clipPath: 'inset(0 -0.5px)' }}
                >
                  <div
                    className="absolute inset-y-0"
                    style={{
                      left: `${-i * 100}%`,
                      width: `${CARD_PACK_SLICES * 100}%`,
                      clipPath: STRIP_CLIP,
                      background: SILVER,
                    }}
                  >
                    <span data-shade className="absolute inset-0 bg-black opacity-0" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </span>
      </button>

      <canvas ref={confetti} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 size-full" />

      <div
        className={`absolute inset-x-0 ${
          fan
            ? 'top-[calc(var(--pack-y,42%)+var(--card,min(10.5rem,30vw))*0.7+4.2rem)]'
            : 'top-[calc(var(--pack-y,42%)+var(--card,min(10.5rem,30vw))*0.7+2.5rem)]'
        } z-30 flex justify-center transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          phase === 'dealt' ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-10 opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={() => void again()}
          tabIndex={phase === 'dealt' ? 0 : -1}
          className="rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-5 py-2.5 text-xs sm:text-sm font-medium shadow-lg transition-[scale,background-color] duration-300 hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 active:scale-95"
        >
          Open Another Pack
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

export default CardPack;
