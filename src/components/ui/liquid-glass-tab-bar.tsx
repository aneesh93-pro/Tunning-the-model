import * as React from "react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  computeActiveScrollLeft,
  computeHorizontalTabLayout,
  computeHoverSpotlight,
  computeScrollNavState,
  dampedSpringProgress,
} from "@/utils/liquidGlassTabBar";

export interface LiquidGlassNavItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  badge?: number;
}

export interface LiquidGlassTabBarProps {
  /** Labels for the three tabs (Home, Analytics, Account) in stage mode. */
  labels?: [string, string, string];
  /** Tab selected on mount (0-2) in stage mode. */
  defaultIndex?: number;
  /** Called when a tab is clicked in stage mode. */
  onChange?: (index: number) => void;
  /** Multi-tab horizontal navigation items for navbar mode. */
  items?: LiquidGlassNavItem[];
  /** Currently active item ID (used with `items`). */
  activeId?: string;
  /** Called with item ID when a tab is clicked (used with `items`). */
  onSelect?: (id: string) => void;
  /** Render as full-bleed showcase (`stage`) or horizontal page navbar (`navbar`). */
  variant?: "stage" | "navbar";
  /** Theme surface context for navbar rim/shadow balance. */
  theme?: "light" | "dark";
  className?: string;
}

const W = 1920;
const H = 1080;

const STAGE_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@500&display=swap');
.lgt{position:relative;width:100%;height:100vh;min-height:360px;overflow:hidden;
  --gv:linear-gradient(90deg,rgba(28,36,44,.05) 0 2px,transparent 2px);
  --gh:linear-gradient(rgba(28,36,44,.05) 0 2px,transparent 2px);
  --wash:linear-gradient(107deg,#c1cacc 33.333%,#99a1a5 50%,#71787f 66.667%);
  --sides:linear-gradient(90deg,#000 0 120px,transparent 175px calc(100% - 175px),#000 calc(100% - 120px));
  background:#99a1a5;font-family:Inter,-apple-system,"SF Pro Text",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.lgt *{box-sizing:border-box;margin:0;padding:0}
.lgt-stage{position:absolute;left:50%;top:50%;width:${W}px;height:${H}px;transform-origin:0 0}
.lgt-bg,.lgt .see{background:var(--top,linear-gradient(transparent,transparent)),
  var(--gv) calc(213px - var(--x,0px)) calc(0px - var(--y,0px))/290px ${H}px,
  var(--gh) calc(0px - var(--x,0px)) calc(138px - var(--y,0px))/${W}px 255px,
  var(--wash) calc(-${W}px - var(--x,0px)) calc(-${H}px - var(--y,0px))/${W * 3}px ${H * 3}px no-repeat}
.lgt-bg{position:absolute;left:-${W}px;top:-${H}px;width:${W * 3}px;height:${H * 3}px;--x:-${W}px;--y:-${H}px}
.lgt .pill{position:absolute;left:330px;top:395px;width:1267px;height:292px;border-radius:146px;background:#0a0a0a;z-index:1;
  box-shadow:0 40px 120px 4px rgba(28,34,42,.27),0 8px 24px -8px rgba(0,0,0,.16)}
.lgt .lens{position:absolute;top:338px;left:275px;width:490px;height:410px;border-radius:150px;z-index:2;
  box-shadow:0 18px 34px -16px rgba(10,14,20,.28)}
.lgt .clip{position:absolute;inset:0;border-radius:150px;overflow:hidden;box-shadow:inset 0 0 16px 1px rgba(0,0,0,.07)}
.lgt .glass{position:absolute;inset:0;--x:var(--L);--y:338px;
  --top:linear-gradient(rgba(0,0,0,.16) 0,rgba(0,0,0,.1) 57px,rgba(0,0,0,.1) 349px,rgba(255,255,255,.15) 410px)}
.lgt .refr{position:absolute;top:0;left:55px;width:1267px;height:410px;border-radius:146px/205px;overflow:hidden}
.lgt .wing{position:absolute;left:146px;right:146px;background:#0a0a0a}
.lgt .wing.t{top:0;height:60px}
.lgt .wing.b{top:346px;bottom:0}
.lgt .body{position:absolute;left:0;right:0;top:57px;height:292px;border-radius:146px;background:#0a0a0a}
.lgt .band{position:absolute;left:87px;right:87px}
.lgt .band.t{top:0;height:57px;border-radius:46px 46px 30px 30px/31px 31px 26px 26px;
  --x:calc(var(--L) + 87px);--y:338px;--top:linear-gradient(rgba(0,0,0,.16),rgba(0,0,0,.1))}
.lgt .band.b{left:78px;right:78px;top:349px;height:61px;border-radius:26px 26px 0 0/22px 22px 0 0;
  --x:calc(var(--L) + 78px);--y:687px;--top:linear-gradient(rgba(0,0,0,.1),rgba(255,255,255,.15))}
.lgt .lc{position:absolute;top:0;left:-55px;width:490px;height:410px}
.lgt .fr{position:absolute;left:87px;right:87px;
  box-shadow:inset 3px 0 2px -1px rgba(70,120,255,.9),inset -3px 0 2px -1px rgba(70,120,255,.9);
  -webkit-mask:linear-gradient(90deg,#000 0 34px,transparent 56px calc(100% - 56px),#000 calc(100% - 34px));
  mask:linear-gradient(90deg,#000 0 34px,transparent 56px calc(100% - 56px),#000 calc(100% - 34px))}
.lgt .fr.t{top:0;height:57px;border-radius:46px 46px 30px 30px/31px 31px 26px 26px}
.lgt .fr.b{left:78px;right:78px;top:349px;height:61px;border-radius:26px 26px 0 0/22px 22px 0 0}
.lgt .glow{position:absolute;inset:0;border-radius:150px;box-shadow:inset 0 0 40px 10px rgba(165,170,175,.85);
  -webkit-mask:var(--sides);mask:var(--sides)}
.lgt .rim{position:absolute;top:338px;left:275px;width:490px;height:410px;border-radius:150px;z-index:4;pointer-events:none;
  box-shadow:inset 0 0 0 1.5px rgba(236,240,242,.6),inset 0 2px 1px -1px rgba(255,255,255,.95),inset 0 -2px 1px -1px rgba(255,255,255,.7)}
.lgt .item{all:unset;cursor:pointer;-webkit-tap-highlight-color:transparent;position:absolute;top:504px;width:240px;margin-left:-120px;z-index:3;display:flex;flex-direction:column;align-items:center;
  transition:transform .32s cubic-bezier(.2,.8,.2,1)}
.lgt .ic{height:72px;display:block;color:#4f4f4f;transition:color .24s ease,filter .24s ease}
.lgt .lbl{margin-top:33px;font-size:35px;line-height:34px;font-weight:500;letter-spacing:-.01em;color:#fff;white-space:nowrap;opacity:0;transition:opacity .24s ease}
.lgt .item:focus-visible .ic{outline:3px solid rgba(70,120,255,.9);outline-offset:10px;border-radius:12px}
.lgt .item.on{transform:translateY(-34px)}
.lgt .item.on .ic{color:#fff;filter:drop-shadow(0 0 3px rgba(255,255,255,.9)) drop-shadow(0 0 10px rgba(255,255,255,.45))}
.lgt .item.on .lbl{opacity:1}
`;

const NAVBAR_CSS = `
.lgn-shell{position:relative;width:100%;max-width:1280px;margin-inline:auto}
.lgn-scroll{position:relative;width:100%;overflow-x:auto;overflow-y:visible;scrollbar-width:none;-ms-overflow-style:none;padding:12px 8px 14px}
.lgn-scroll::-webkit-scrollbar{display:none}
.lgn-nav-arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:12;width:28px;height:28px;border-radius:999px;border:1px solid rgba(15,23,42,.12);background:rgba(255,255,255,.92);color:#0f172a;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 12px rgba(15,23,42,.18);backdrop-filter:blur(10px);transition:opacity .18s ease,transform .18s ease,background-color .18s ease}
.lgn-nav-arrow:hover{background:#ffffff;transform:translateY(-50%) scale(1.06)}
.lgn-nav-arrow.left{left:6px}
.lgn-nav-arrow.right{right:6px}
.lgn-shell.is-dark .lgn-nav-arrow{border-color:rgba(255,255,255,.22);background:rgba(15,23,42,.92);color:#f8fafc;box-shadow:0 4px 14px rgba(0,0,0,.55)}
.lgn-shell.is-dark .lgn-nav-arrow:hover{background:rgba(30,41,59,.96)}
.lgn{position:relative;height:68px;margin-inline:auto;flex-shrink:0;
  --lgn-sides:linear-gradient(90deg,#000 0 28px,transparent 46px calc(100% - 46px),#000 calc(100% - 28px));
  --lgn-gv:linear-gradient(90deg,rgba(37,99,235,.07) 0 1px,transparent 1px);
  --lgn-gh:linear-gradient(rgba(37,99,235,.07) 0 1px,transparent 1px);
  --lgn-wash:linear-gradient(107deg,rgba(255,255,255,.90) 12%,rgba(239,246,255,.88) 52%,rgba(224,231,255,.88) 92%);
  --lgn-surface:rgba(255,255,255,.84);
  --lgn-refr-bg:rgba(255,255,255,.92);
  --lgn-fr-color:rgba(37,99,235,.78);
  --lgn-glow-color:rgba(191,219,254,.68);
  --lgn-rim-shadow:inset 0 0 0 1.25px rgba(255,255,255,.96),inset 0 1.5px 1.5px rgba(255,255,255,1),inset 0 -1.5px 1px rgba(148,163,184,.28),0 10px 24px -8px rgba(37,99,235,.22);
  --lgn-ic:#475569;
  --lgn-ic-hover:#1d4ed8;
  --lgn-lbl:#475569;
  --lgn-lbl-hover:#0f172a;
  --lgn-active-ic:#1d4ed8;
  --lgn-active-lbl:#0f172a;
  --lgn-active-ic-glow:drop-shadow(0 0 6px rgba(37,99,235,.26));
  --lgn-active-lbl-glow:0 1px 0 rgba(255,255,255,.85);
  --lgn-hover-bg:rgba(37,99,235,.10);
  --lgn-hover-border:rgba(37,99,235,.24);
  font-family:var(--font-sans),Inter,-apple-system,"SF Pro Text",system-ui,sans-serif;-webkit-font-smoothing:antialiased;user-select:none;
  transition:transform .34s cubic-bezier(.22,1,.36,1)}
.lgn:hover{transform:translateY(-2px)}
.lgn.is-dark{
  --lgn-gv:linear-gradient(90deg,rgba(148,163,184,.08) 0 1px,transparent 1px);
  --lgn-gh:linear-gradient(rgba(148,163,184,.08) 0 1px,transparent 1px);
  --lgn-wash:linear-gradient(107deg,rgba(30,41,59,.84) 20%,rgba(15,23,42,.86) 55%,rgba(30,58,138,.52) 90%);
  --lgn-surface:rgba(10,14,22,.88);
  --lgn-refr-bg:rgba(12,16,26,.94);
  --lgn-fr-color:rgba(70,120,255,.95);
  --lgn-glow-color:rgba(175,185,200,.52);
  --lgn-rim-shadow:inset 0 0 0 1.25px rgba(236,240,242,.62),inset 0 1.5px 1px -0.5px rgba(255,255,255,.95),inset 0 -1.5px 1px -0.5px rgba(255,255,255,.7);
  --lgn-ic:#94a3b8;
  --lgn-ic-hover:#f8fafc;
  --lgn-lbl:#94a3b8;
  --lgn-lbl-hover:#ffffff;
  --lgn-active-ic:#ffffff;
  --lgn-active-lbl:#ffffff;
  --lgn-active-ic-glow:drop-shadow(0 0 2px rgba(255,255,255,.9)) drop-shadow(0 0 8px rgba(255,255,255,.45));
  --lgn-active-lbl-glow:0 0 10px rgba(255,255,255,.45);
  --lgn-hover-bg:rgba(255,255,255,.11);
  --lgn-hover-border:rgba(255,255,255,.22)}
.lgn-pill{position:absolute;left:0;top:8px;width:100%;height:52px;border-radius:26px;background:var(--lgn-surface);z-index:1;
  -webkit-backdrop-filter:blur(22px) saturate(1.75);backdrop-filter:blur(22px) saturate(1.75);
  box-shadow:0 20px 44px -10px rgba(15,23,42,.20),0 8px 18px -6px rgba(37,99,235,.12),inset 0 1px 0 rgba(255,255,255,.95),inset 0 0 0 1px rgba(15,23,42,.08);
  transition:box-shadow .32s ease,background-color .28s ease}
.lgn:hover .lgn-pill{box-shadow:0 26px 54px -10px rgba(15,23,42,.25),0 12px 24px -6px rgba(37,99,235,.18),inset 0 1px 0 rgba(255,255,255,1),inset 0 0 0 1px rgba(37,99,235,.16)}
.lgn.is-dark .lgn-pill{box-shadow:0 22px 50px -10px rgba(0,0,0,.85),0 0 0 1px rgba(255,255,255,.14),inset 0 1px 0 rgba(255,255,255,.18)}
.lgn.is-dark:hover .lgn-pill{box-shadow:0 28px 60px -10px rgba(0,0,0,.92),0 0 0 1px rgba(96,165,250,.28),inset 0 1px 0 rgba(255,255,255,.26)}
.lgn-hover{position:absolute;top:12px;height:44px;border-radius:22px;z-index:2;pointer-events:none;
  background:var(--lgn-hover-bg);box-shadow:inset 0 0 0 1px var(--lgn-hover-border);
  -webkit-backdrop-filter:blur(10px) saturate(1.4);backdrop-filter:blur(10px) saturate(1.4);
  transition:left .24s cubic-bezier(.22,1,.36,1),width .24s cubic-bezier(.22,1,.36,1),opacity .18s ease,transform .22s ease}
.lgn-lens{position:absolute;top:0;height:68px;border-radius:34px;z-index:2;pointer-events:none;
  box-shadow:0 12px 26px -10px rgba(15,23,42,.24)}
.lgn.is-dark .lgn-lens{box-shadow:0 12px 28px -10px rgba(0,0,0,.55)}
.lgn-clip{position:absolute;inset:0;border-radius:34px;overflow:hidden;box-shadow:inset 0 0 10px 1px rgba(15,23,42,.08)}
.lgn-see{background:var(--lgn-top,linear-gradient(transparent,transparent)),
  var(--lgn-gv) calc(40px - var(--x,0px)) calc(0px - var(--y,0px))/68px 68px,
  var(--lgn-gh) calc(0px - var(--x,0px)) calc(18px - var(--y,0px))/100% 42px,
  var(--lgn-wash)}
.lgn-glass{position:absolute;inset:0;-webkit-backdrop-filter:blur(10px) saturate(1.5);backdrop-filter:blur(10px) saturate(1.5);
  --x:var(--L,0px);--y:0px;
  --lgn-top:linear-gradient(rgba(255,255,255,.35) 0,rgba(255,255,255,.08) 10px,rgba(37,99,235,.05) 58px,rgba(255,255,255,.38) 68px)}
.lgn.is-dark .lgn-glass{--lgn-top:linear-gradient(rgba(255,255,255,.22) 0,rgba(0,0,0,.1) 9px,rgba(0,0,0,.08) 58px,rgba(255,255,255,.24) 68px)}
.lgn-refr{position:absolute;top:0;height:68px;border-radius:26px/34px;overflow:hidden}
.lgn-wing{position:absolute;left:26px;right:26px;background:var(--lgn-refr-bg)}
.lgn-wing.t{top:0;height:9px}
.lgn-wing.b{top:59px;bottom:0}
.lgn-body{position:absolute;left:0;right:0;top:8px;height:52px;border-radius:26px;background:var(--lgn-refr-bg)}
.lgn-band{position:absolute;left:18px;right:18px;-webkit-backdrop-filter:blur(8px) saturate(1.4);backdrop-filter:blur(8px) saturate(1.4)}
.lgn-band.t{top:0;height:9px;border-radius:16px 16px 10px 10px/10px 10px 7px 7px;
  --x:calc(var(--L,0px) + 18px);--y:0px;--lgn-top:linear-gradient(rgba(255,255,255,.42),rgba(255,255,255,.08))}
.lgn-band.b{left:16px;right:16px;top:59px;height:9px;border-radius:10px 10px 0 0/7px 7px 0 0;
  --x:calc(var(--L,0px) + 16px);--y:59px;--lgn-top:linear-gradient(rgba(255,255,255,.08),rgba(255,255,255,.42))}
.lgn.is-dark .lgn-band.t{--lgn-top:linear-gradient(rgba(255,255,255,.24),rgba(0,0,0,.06))}
.lgn.is-dark .lgn-band.b{--lgn-top:linear-gradient(rgba(0,0,0,.06),rgba(255,255,255,.24))}
.lgn-lc{position:absolute;top:0;height:68px}
.lgn-fr{position:absolute;left:18px;right:18px;
  box-shadow:inset 2px 0 2px -1px var(--lgn-fr-color),inset -2px 0 2px -1px var(--lgn-fr-color);
  -webkit-mask:linear-gradient(90deg,#000 0 12px,transparent 20px calc(100% - 20px),#000 calc(100% - 12px));
  mask:linear-gradient(90deg,#000 0 12px,transparent 20px calc(100% - 20px),#000 calc(100% - 12px))}
.lgn-fr.t{top:0;height:9px;border-radius:16px 16px 10px 10px/10px 10px 7px 7px}
.lgn-fr.b{left:16px;right:16px;top:59px;height:9px;border-radius:10px 10px 0 0/7px 7px 0 0}
.lgn-glow{position:absolute;inset:0;border-radius:34px;box-shadow:inset 0 0 18px 4px var(--lgn-glow-color);
  -webkit-mask:var(--lgn-sides);mask:var(--lgn-sides)}
.lgn-rim{position:absolute;top:0;height:68px;border-radius:34px;z-index:4;pointer-events:none;
  box-shadow:var(--lgn-rim-shadow)}
.lgn-item{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;position:absolute;top:8px;height:52px;z-index:3;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
  transition:transform .28s cubic-bezier(.2,.8,.2,1),color .22s ease}
.lgn-item:focus-visible{outline:2px solid rgba(37,99,235,.9);outline-offset:2px;border-radius:18px}
.lgn-ic{position:relative;display:inline-flex;align-items:center;justify-content:center;color:var(--lgn-ic);transition:color .22s ease,filter .22s ease,transform .26s cubic-bezier(.22,1,.36,1)}
.lgn-lbl{font-size:10px;line-height:11px;font-weight:500;letter-spacing:-.01em;color:var(--lgn-lbl);white-space:nowrap;transition:color .22s ease,transform .22s ease}
.lgn-item:hover:not(.on){transform:translateY(-4px) scale(1.05)}
.lgn-item:hover:not(.on) .lgn-ic{color:var(--lgn-ic-hover);transform:scale(1.1)}
.lgn-item:hover:not(.on) .lgn-lbl{color:var(--lgn-lbl-hover);font-weight:600}
.lgn-item.on{transform:translateY(-2px)}
.lgn-item.on:hover{transform:translateY(-4px) scale(1.04)}
.lgn-item.on .lgn-ic{color:var(--lgn-active-ic);transform:scale(1.1);filter:var(--lgn-active-ic-glow)}
.lgn-item.on .lgn-lbl{color:var(--lgn-active-lbl);font-weight:600;text-shadow:var(--lgn-active-lbl-glow)}
.lgn-badge{position:absolute;top:-5px;right:-8px;min-width:15px;height:15px;padding:0 4px;border-radius:999px;background:#2563eb;color:#fff;font-size:9px;font-weight:700;line-height:15px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.35)}
@media (prefers-reduced-motion: reduce){
  .lgn,.lgn-hover,.lgn-item,.lgn-ic,.lgn-lbl{transition:none}
}
`;

// lens centre and each tab's x per active tab (stage px)
const S = [
  { lens: 520, x: [538, 977, 1404] },
  { lens: 958, x: [492, 960, 1431] },
  { lens: 1399, x: [505, 925, 1392] },
];
const PL = 330;

function LiquidGlassStageBar({
  labels = ["Home", "Analytics", "Account"],
  defaultIndex = 0,
  onChange,
  className = "",
}: LiquidGlassTabBarProps) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const rim = useRef<HTMLDivElement>(null);
  const refr = useRef<HTMLDivElement>(null);
  const refr2 = useRef<HTMLDivElement>(null);
  const lc = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const go = useRef<(n: number) => void>(() => {});
  const select = (n: number) => {
    go.current(n);
    onChange?.(n);
  };

  useEffect(() => {
    const r = root.current!,
      st = stage.current!;
    const fit = () => {
      const s = Math.min(r.clientWidth / W, r.clientHeight / H);
      st.style.transform = `scale(${s}) translate(-50%,-50%)`;
    };
    const ro = new ResizeObserver(fit);
    ro.observe(r);
    fit();

    const start = S[Math.max(0, Math.min(2, defaultIndex))];
    let cur = { lens: start.lens, x: [...start.x] };
    const paint = () => {
      const L = cur.lens - 245;
      lens.current!.style.left = rim.current!.style.left = L + "px";
      lens.current!.style.setProperty("--L", L + "px");
      refr.current!.style.left = refr2.current!.style.left = PL - L + "px";
      lc.current!.style.left = L - PL + "px";
      items.current.forEach((el, j) => {
        if (el) el.style.left = cur.x[j] + "px";
      });
    };
    paint();

    let raf = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    go.current = (n: number) => {
      items.current.forEach((el, j) => el?.classList.toggle("on", j === n));
      const from = { lens: cur.lens, x: [...cur.x] },
        to = S[n];
      cancelAnimationFrame(raf);
      if (reduce) {
        cur = { lens: to.lens, x: [...to.x] };
        paint();
        return;
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = (now - t0) / 1000,
          p = dampedSpringProgress(t);
        cur = {
          lens: from.lens + (to.lens - from.lens) * p,
          x: from.x.map((v, j) => v + (to.x[j] - v) * p),
        };
        paint();
        if (p !== 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [defaultIndex]);

  return (
    <div ref={root} className={`lgt ${className}`}>
      <style>{STAGE_CSS}</style>
      <div ref={stage} className="lgt-stage">
        <div className="lgt-bg" />
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
          <defs>
            <mask id="lgt-mA" maskUnits="userSpaceOnUse" x="0" y="0" width="72" height="72">
              <rect width="72" height="72" fill="#fff" />
              <circle cx="61" cy="11" r="14" fill="#000" />
              <polyline
                points="19,46 30,35 39,43 53,29"
                fill="none"
                stroke="#000"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </mask>
            <mask id="lgt-mB" maskUnits="userSpaceOnUse" x="0" y="0" width="80" height="72">
              <rect width="80" height="72" fill="#fff" />
              <circle cx="30" cy="19" r="22" fill="#000" />
              <rect x="-1" y="42" width="64" height="33" rx="16.5" fill="#000" />
            </mask>
          </defs>
        </svg>

        <div className="pill" />

        <div ref={lens} className="lens">
          <div className="clip">
            <div className="glass see" />
            <div ref={refr} className="refr">
              <div className="wing t" />
              <div className="body" />
              <div className="wing b" />
            </div>
            <div className="band t see" />
            <div className="band b see" />
            <div ref={refr2} className="refr">
              <div ref={lc} className="lc">
                <div className="fr t" />
                <div className="fr b" />
                <div className="glow" />
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          ref={(el) => {
            items.current[0] = el;
          }}
          className={`item${defaultIndex === 0 ? " on" : ""}`}
          aria-label={labels[0]}
          style={{ left: S[defaultIndex]?.x[0] ?? S[0].x[0] }}
          onClick={() => select(0)}
        >
          <svg className="ic" viewBox="0 0 68 72" width="68" aria-hidden="true">
            <path
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="10"
              strokeLinejoin="round"
              d="M34 6 63 29V67H50V58a11 11 0 0 0-11-11H29a11 11 0 0 0-11 11v9H5V29Z"
            />
          </svg>
          <span className="lbl">{labels[0]}</span>
        </button>
        <button
          type="button"
          ref={(el) => {
            items.current[1] = el;
          }}
          className={`item${defaultIndex === 1 ? " on" : ""}`}
          aria-label={labels[1]}
          style={{ left: S[defaultIndex]?.x[1] ?? S[0].x[1] }}
          onClick={() => select(1)}
        >
          <svg className="ic" viewBox="0 0 72 72" width="72" aria-hidden="true">
            <rect x="3" y="9" width="60" height="60" rx="22" fill="currentColor" mask="url(#lgt-mA)" />
            <circle cx="61" cy="11" r="8.5" fill="currentColor" />
          </svg>
          <span className="lbl">{labels[1]}</span>
        </button>
        <button
          type="button"
          ref={(el) => {
            items.current[2] = el;
          }}
          className={`item${defaultIndex === 2 ? " on" : ""}`}
          aria-label={labels[2]}
          style={{ left: S[defaultIndex]?.x[2] ?? S[0].x[2] }}
          onClick={() => select(2)}
        >
          <svg className="ic" viewBox="0 0 80 72" width="80" aria-hidden="true">
            <g mask="url(#lgt-mB)" fill="currentColor">
              <circle cx="55" cy="18" r="14" />
              <ellipse cx="62" cy="57" rx="16" ry="10.5" />
            </g>
            <circle cx="30" cy="19" r="17" fill="currentColor" />
            <rect x="4" y="47" width="54" height="23" rx="11.5" fill="currentColor" />
          </svg>
          <span className="lbl">{labels[2]}</span>
        </button>

        <div ref={rim} className="rim" />
      </div>
    </div>
  );
}

const LENS_W = 114;

function LiquidGlassHorizontalNavbar({
  items,
  activeId,
  onSelect,
  theme = "light",
  className = "",
}: {
  items: LiquidGlassNavItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  theme?: "light" | "dark";
  className?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const rimRef = useRef<HTMLDivElement>(null);
  const refrRef = useRef<HTMLDivElement>(null);
  const refr2Ref = useRef<HTMLDivElement>(null);
  const lcRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const minTrackW = Math.max(420, items.length * 88);
  const [containerW, setContainerW] = useState(1180);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [scrollNav, setScrollNav] = useState({ canScrollLeft: false, canScrollRight: false });
  const trackW = Math.min(1260, Math.max(minTrackW, containerW - 16));

  const resolvedIndex = Math.max(
    0,
    items.findIndex((it) => it.id === activeId),
  );
  const slotW = items.length > 0 ? Math.max(66, Math.round((trackW - 40) / items.length)) : 88;

  const targetLayout = computeHorizontalTabLayout(items.length, resolvedIndex, trackW, LENS_W);
  const curRef = useRef(targetLayout);
  const rafRef = useRef<number>(0);

  const hoverSpot = computeHoverSpotlight(hoveredIdx, resolvedIndex, targetLayout.x, slotW);

  const syncScrollState = useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const next = computeScrollNavState(
      scroller.scrollLeft,
      scroller.clientWidth,
      scroller.scrollWidth,
    );
    setScrollNav((prev) =>
      prev.canScrollLeft === next.canScrollLeft && prev.canScrollRight === next.canScrollRight
        ? prev
        : next,
    );
  }, []);

  const paint = (state: { lensX: number; x: number[] }) => {
    const L = state.lensX - LENS_W / 2;
    if (lensRef.current) {
      lensRef.current.style.left = `${L}px`;
      lensRef.current.style.setProperty("--L", `${L}px`);
    }
    if (rimRef.current) {
      rimRef.current.style.left = `${L}px`;
    }
    if (refrRef.current) {
      refrRef.current.style.left = `${-L}px`;
    }
    if (refr2Ref.current) {
      refr2Ref.current.style.left = `${-L}px`;
    }
    if (lcRef.current) {
      lcRef.current.style.left = `${L}px`;
    }
    btnRefs.current.forEach((el, j) => {
      if (el && state.x[j] !== undefined) {
        el.style.left = `${state.x[j]}px`;
      }
    });
  };

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const measure = () => {
      if (scroller.clientWidth > 0) {
        setContainerW(scroller.clientWidth);
      }
      syncScrollState();
    };
    measure();
    scroller.addEventListener("scroll", syncScrollState, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(scroller);
    return () => {
      scroller.removeEventListener("scroll", syncScrollState);
      ro.disconnect();
    };
  }, [syncScrollState]);

  useLayoutEffect(() => {
    const to = computeHorizontalTabLayout(items.length, resolvedIndex, trackW, LENS_W);
    const from =
      curRef.current.x.length === to.x.length ? curRef.current : to;
    cancelAnimationFrame(rafRef.current);

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduce || from === to) {
      curRef.current = to;
      paint(to);
    } else {
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = (now - t0) / 1000;
        const p = dampedSpringProgress(t);
        const next = {
          lensX: from.lensX + (to.lensX - from.lensX) * p,
          x: from.x.map((v, j) => v + (to.x[j] - v) * p),
        };
        curRef.current = next;
        paint(next);
        if (p !== 1) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    }

    const scroller = scrollRef.current;
    if (scroller && trackW > scroller.clientWidth) {
      const targetScroll = computeActiveScrollLeft(to.lensX, scroller.clientWidth, trackW);
      scroller.scrollTo({
        left: targetScroll,
        behavior: reduce ? "auto" : "smooth",
      });
    }
    const scrollCheckTimer = window.setTimeout(syncScrollState, 160);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.clearTimeout(scrollCheckTimer);
    };
  }, [items.length, resolvedIndex, trackW, syncScrollState]);

  const scrollByStep = (direction: -1 | 1) => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const step = Math.max(180, Math.round(scroller.clientWidth * 0.6));
    scroller.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <div className={`lgn-shell${theme === "dark" ? " is-dark" : ""} ${className}`}>
      <style>{NAVBAR_CSS}</style>
      {scrollNav.canScrollLeft && (
        <button
          type="button"
          aria-label="Scroll navigation left"
          onClick={() => scrollByStep(-1)}
          className="lgn-nav-arrow left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}
      {scrollNav.canScrollRight && (
        <button
          type="button"
          aria-label="Scroll navigation right"
          onClick={() => scrollByStep(1)}
          className="lgn-nav-arrow right"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
      <div ref={scrollRef} className="lgn-scroll">
        <div
          className={`lgn${theme === "dark" ? " is-dark" : ""}`}
          style={{ width: `${trackW}px` }}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <div className="lgn-pill" />

          <div
            className="lgn-hover"
            aria-hidden="true"
            style={{
              opacity: hoverSpot.visible ? 1 : 0,
              left: `${hoverSpot.left}px`,
              width: `${hoverSpot.width}px`,
              transform: hoverSpot.visible ? "scale(1)" : "scale(0.92)",
            }}
          />

          <div ref={lensRef} className="lgn-lens" style={{ width: `${LENS_W}px` }}>
            <div className="lgn-clip">
              <div className="lgn-glass lgn-see" />
              <div ref={refrRef} className="lgn-refr" style={{ width: `${trackW}px` }}>
                <div className="lgn-wing t" />
                <div className="lgn-body" />
                <div className="lgn-wing b" />
              </div>
              <div className="lgn-band t lgn-see" />
              <div className="lgn-band b lgn-see" />
              <div ref={refr2Ref} className="lgn-refr" style={{ width: `${trackW}px` }}>
                <div ref={lcRef} className="lgn-lc" style={{ width: `${LENS_W}px` }}>
                  <div className="lgn-fr t" />
                  <div className="lgn-fr b" />
                  <div className="lgn-glow" />
                </div>
              </div>
            </div>
          </div>

          {items.map((item, idx) => {
            const isActive = idx === resolvedIndex;
            const initialX = targetLayout.x[idx] ?? 0;
            return (
              <button
                key={item.id}
                type="button"
                ref={(el) => {
                  btnRefs.current[idx] = el;
                }}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                title={item.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                onClick={() => onSelect?.(item.id)}
                className={`lgn-item${isActive ? " on" : ""}`}
                style={{
                  width: `${slotW}px`,
                  marginLeft: `${-slotW / 2}px`,
                  left: `${initialX}px`,
                }}
              >
                <span className="lgn-ic" aria-hidden="true">
                  {item.icon}
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <span className="lgn-badge">{item.badge}</span>
                  )}
                </span>
                <span className="lgn-lbl">{item.shortLabel ?? item.label}</span>
              </button>
            );
          })}

          <div ref={rimRef} className="lgn-rim" style={{ width: `${LENS_W}px` }} />
        </div>
      </div>
    </div>
  );
}

export function LiquidGlassTabBar(props: LiquidGlassTabBarProps) {
  if (props.variant === "navbar" || props.items) {
    return (
      <LiquidGlassHorizontalNavbar
        items={props.items ?? []}
        activeId={props.activeId}
        onSelect={props.onSelect}
        theme={props.theme}
        className={props.className}
      />
    );
  }
  return <LiquidGlassStageBar {...props} />;
}

export default LiquidGlassTabBar;
