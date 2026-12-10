'use client';

import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { Building2, Flame, LayoutGrid, Sparkles, Trophy } from 'lucide-react';
import {
  type KeyboardEvent as RKeyboardEvent,
  type PointerEvent as RPointerEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useIsDark } from '@/lib/useDarkMode';
import {
  computeStreakMetrics,
  getMiniMindSkylinePalette,
  type SkylinePalette,
} from '@/utils/skylineSeries';

export type ContributionSkylineProps = {
  title?: string;
  subtitle?: string;
  /** contributions per day, oldest first, the last one being today (or endDate) */
  data?: number[];
  endDate?: Date;
  /** the colours for none, then four levels, light to deep */
  palette?: SkylinePalette;
  /** what one of them is called, and many */
  noun?: [string, string];
  /** start as the skyline instead of the flat grid */
  defaultSkyline?: boolean;
  /** smoothly rise from flat grid to 3D skyline once scrolled into view */
  animateToSkylineOnView?: boolean;
  /** explicit color mode; follows `.dark` on `<html>` automatically when omitted */
  theme?: 'light' | 'dark';
  sound?: boolean;
  /** 0 to 1 */
  volume?: number;
  autoplay?: boolean;
  emptyHint?: string;
  className?: string;
};

type Engine = { ctx: AudioContext; noise: AudioBuffer };
const ENGINE_KEY = '__uiSoundEngine';
const engine = () =>
  (globalThis as unknown as Record<string, Engine | undefined>)[ENGINE_KEY] ?? null;

function unlockAudio() {
  try {
    const g = globalThis as unknown as Record<string, Engine | undefined>;
    const e = g[ENGINE_KEY];
    if (e) {
      if (e.ctx.state === 'suspended') void e.ctx.resume().catch(() => undefined);
      return;
    }
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    g[ENGINE_KEY] = { ctx, noise };
  } catch {
    // Ignore blocked WebAudio environments
  }
}

type NoteOpts = {
  at?: number;
  dur?: number;
  gain?: number;
  type?: OscillatorType;
  glide?: number;
  bell?: number;
};

type Sound = {
  note: (freq: number, o?: NoteOpts) => void;
  whoosh: (
    from: number,
    to: number,
    o?: { at?: number; dur?: number; gain?: number }
  ) => void;
  tick: (o?: { at?: number; freq?: number; gain?: number }) => void;
};

function useSound(enabled: boolean, volume: number): Sound {
  useEffect(() => {
    if (!enabled) return;
    window.addEventListener('pointerdown', unlockAudio, true);
    window.addEventListener('keydown', unlockAudio, true);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio, true);
      window.removeEventListener('keydown', unlockAudio, true);
    };
  }, [enabled]);

  const on = useRef(enabled);
  on.current = enabled;
  const vol = useRef(volume);
  vol.current = Math.max(0, Math.min(1, volume));

  return useMemo(() => {
    const live = () => {
      const e = engine();
      return e && on.current && vol.current > 0 && e.ctx.state === 'running' ? e : null;
    };
    const env = (ctx: AudioContext, t: number, peak: number, attack: number, dur: number) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      return g;
    };
    return {
      note(freq, o = {}) {
        const e = live();
        if (!e) return;
        const { ctx } = e;
        const t = ctx.currentTime + 0.01 + (o.at ?? 0);
        const dur = o.dur ?? 0.3;
        const peak = (o.gain ?? 0.14) * vol.current;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 7000;
        lp.connect(ctx.destination);
        const g = env(ctx, t, peak, 0.006, dur);
        g.connect(lp);
        const a = ctx.createOscillator();
        a.type = o.type ?? 'sine';
        a.frequency.setValueAtTime(freq, t);
        if (o.glide) a.frequency.exponentialRampToValueAtTime(o.glide, t + dur * 0.6);
        a.connect(g);
        a.start(t);
        a.stop(t + dur + 0.05);
        const bell = o.bell ?? 0.25;
        if (bell > 0) {
          const g2 = env(ctx, t, peak * bell, 0.003, dur * 0.4);
          g2.connect(lp);
          const b = ctx.createOscillator();
          b.frequency.setValueAtTime(freq * 2.76, t);
          if (o.glide) b.frequency.exponentialRampToValueAtTime(o.glide * 2.76, t + dur * 0.6);
          b.connect(g2);
          b.start(t);
          b.stop(t + dur * 0.4 + 0.05);
        }
      },
      whoosh(from, to, o = {}) {
        const e = live();
        if (!e) return;
        const { ctx, noise } = e;
        const t = ctx.currentTime + 0.01 + (o.at ?? 0);
        const dur = Math.min(0.95, o.dur ?? 0.4);
        const src = ctx.createBufferSource();
        src.buffer = noise;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.1;
        bp.frequency.setValueAtTime(from, t);
        bp.frequency.exponentialRampToValueAtTime(to, t + dur);
        const g = ctx.createGain();
        const peak = (o.gain ?? 0.08) * vol.current;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + dur * 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(bp).connect(g).connect(ctx.destination);
        src.start(t, Math.random() * 0.3);
        src.stop(t + dur + 0.05);
      },
      tick(o = {}) {
        const e = live();
        if (!e) return;
        const { ctx, noise } = e;
        const t = ctx.currentTime + 0.005 + (o.at ?? 0);
        const src = ctx.createBufferSource();
        src.buffer = noise;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = o.freq ?? 3200;
        bp.Q.value = 4;
        const g = env(ctx, t, (o.gain ?? 0.09) * vol.current, 0.001, 0.03);
        src.connect(bp).connect(g).connect(ctx.destination);
        src.start(t, Math.random() * 0.5);
        src.stop(t + 0.05);
      },
    } satisfies Sound;
  }, []);
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY = 86400000;

type Cell = { w: number; d: number; v: number; date: Date; lvl: number };
type Pt = [number, number];

const shade = (hex: string, k: number) => {
  const clean = hex.startsWith('#') ? hex.slice(1) : '64748B';
  const n = parseInt(clean, 16);
  const f = (c: number) =>
    Math.max(0, Math.min(255, Math.round(k >= 1 ? c + (255 - c) * (k - 1) : c * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

const mix = (a: string, b: string, t: number) => {
  if (t <= 0.001) return a;
  const x = parseInt((a.startsWith('#') ? a.slice(1) : '64748B'), 16);
  const y = parseInt((b.startsWith('#') ? b.slice(1) : '1E293B'), 16);
  const ch = (s: number) =>
    Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
};

const inPoly = (x: number, y: number, p: Pt[]) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (
      p[i][1] > y !== p[j][1] > y &&
      x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
    ) {
      c = !c;
    }
  }
  return c;
};

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const longDate = (d: Date) => `${WD[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;

/**
 * Interactive activity heatmap that rises in a wave into a 3D isometric skyline.
 * Styled to synchronize with MiniMind AI's Light & Dark themes and blue accent palette.
 */
export default function ContributionSkyline({
  title = 'Workspace Activity Skyline',
  subtitle,
  data,
  endDate,
  palette,
  noun = ['studio event', 'studio events'],
  defaultSkyline = false,
  animateToSkylineOnView = true,
  theme,
  sound = true,
  volume = 0.65,
  autoplay = false,
  emptyHint,
  className = '',
}: ContributionSkylineProps) {
  const detectedDark = useIsDark();
  const isDark = theme ? theme === 'dark' : detectedDark;
  const resolvedPalette = useMemo(
    () => palette ?? getMiniMindSkylinePalette(isDark),
    [palette, isDark]
  );

  const reduce = !!useReducedMotion();
  const sfx = useSound(sound, volume);
  const uid = useId().replace(/:/g, '');
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(rootRef, { margin: '100px' });
  const seen = useInView(rootRef, { once: true, amount: 0.25 });
  const touched = useRef(false);
  const [defaultEnd] = useState(() => new Date());
  const end = endDate ?? defaultEnd;
  const series = useMemo(() => data ?? [], [data]);
  const [sky, setSky] = useState(defaultSkyline || (reduce && animateToSkylineOnView));
  const [w, setW] = useState(960);
  const [hover, setHover] = useState<number | null>(null);
  const [pinnedStreak, setPinnedStreak] = useState<'long' | 'now' | 'best' | null>(null);
  const [hoverStreak, setHoverStreak] = useState<'long' | 'now' | 'best' | null>(null);
  const streak = hoverStreak ?? pinnedStreak;
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.getBoundingClientRect().width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const narrow = w < 600;
  const tiny = w < 420;
  const WEEKS = narrow ? 26 : 53;

  const { cells, total, longest, current, best, max } = useMemo(() => {
    const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    const lastRow = endDay.getDay();
    const count = (WEEKS - 1) * 7 + lastRow + 1;
    const start = new Date(endDay.getTime() - (count - 1) * DAY);
    const vals = series.slice(-count);
    while (vals.length < count) vals.unshift(0);

    const sorted = vals.filter((v) => v > 0).sort((a, b) => a - b);
    const q = (f: number) =>
      sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * f))] ?? 1;
    const cut = [q(0.25), q(0.5), q(0.75)];

    const cells: Cell[] = vals.map((v, i) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const lvl = v <= 0 ? 0 : v <= cut[0] ? 1 : v <= cut[1] ? 2 : v <= cut[2] ? 3 : 4;
      return { w: Math.floor(i / 7), d: i % 7, v, date, lvl };
    });

    const metrics = computeStreakMetrics(vals);
    return {
      cells,
      total: metrics.total,
      longest: metrics.longest,
      current: metrics.current,
      best: metrics.bestIndex,
      max: metrics.max,
    };
  }, [series, end, WEEKS]);

  const inStreak = (i: number) =>
    streak === 'long'
      ? i >= longest.from && i <= longest.to
      : streak === 'now'
        ? i >= current.from && i <= current.to
        : streak === 'best'
          ? i === best
          : true;

  const P = useMotionValue(defaultSkyline || (reduce && animateToSkylineOnView) ? 1 : 0);
  const yaw = useMotionValue(0);

  const flatH = useMemo(() => {
    const left = narrow ? 26 : 32;
    const pitch = Math.max(8, (Math.min(w, 1280) - (narrow ? 32 : 48) - left) / WEEKS);
    return Math.min(230, Math.round(pitch * 7 + 30));
  }, [w, narrow, WEEKS]);

  const skyH = narrow ? Math.round(Math.min(270, (w - 32) * 0.56 + 34)) : 310;
  const H = useMotionValue(
    defaultSkyline || (reduce && animateToSkylineOnView) ? skyH : flatH
  );

  useEffect(() => {
    const update = () => H.set(flatH + (skyH - flatH) * ease(Math.min(1, P.get() * 1.4)));
    update();
    return P.on('change', update);
  }, [P, H, flatH, skyH]);

  const toggle = (to: boolean) => {
    if (to === sky) return;
    setSky(to);
    setHover(null);
    setTip(null);
    if (reduce) {
      P.set(to ? 1 : 0);
      return;
    }
    animate(P, to ? 1 : 0, {
      duration: to ? 1.85 : 1.05,
      ease: to ? [0.33, 0, 0.2, 1] : [0.5, 0, 0.3, 1],
    });
    if (!to) animate(yaw, 0, { duration: 1.05, ease: [0.5, 0, 0.3, 1] });
    if (to) {
      sfx.whoosh(300, 1400, { dur: 0.9, gain: 0.045 });
      [523, 659, 784, 1047].forEach((f, i) =>
        sfx.note(f, { at: 0.22 + i * 0.14, dur: 0.48, gain: 0.04, bell: 0.4 })
      );
    } else {
      sfx.whoosh(1400, 300, { dur: 0.55, gain: 0.035 });
    }
  };

  const toggleRef = useRef(toggle);
  toggleRef.current = toggle;

  useEffect(() => {
    if (!animateToSkylineOnView || defaultSkyline || reduce || !seen) return;
    const timer = window.setTimeout(() => {
      if (!touched.current) {
        toggleRef.current(true);
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [animateToSkylineOnView, defaultSkyline, reduce, seen]);

  const geom = useRef<{ tops: Pt[][]; sides: Pt[][][]; order: number[] }>({
    tops: [],
    sides: [],
    order: [],
  });

  const state = useRef({
    hover,
    streakOn: streak != null,
    inStreak,
    cells,
    max,
    palette: resolvedPalette,
    WEEKS,
    narrow,
    isDark,
  });
  state.current = {
    hover,
    streakOn: streak != null,
    inStreak,
    cells,
    max,
    palette: resolvedPalette,
    WEEKS,
    narrow,
    isDark,
  };

  const glow = useRef<number[]>([]);
  const lift = useRef<number[]>([]);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv || !inView) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0;
    let last = performance.now();
    const t0 = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = state.current;
      const cw = cv.clientWidth;
      const ch = cv.clientHeight;
      if (cw <= 0 || ch <= 0) {
        raf = requestAnimationFrame(draw);
        return;
      }

      if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
        cv.width = Math.round(cw * dpr);
        cv.height = Math.round(ch * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const p = P.get();
      const e = ease(p);
      const a = ((-14 * e + yaw.get() * e) * Math.PI) / 180;
      const b = (52 * e * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const cb = Math.cos(b);
      const sb = Math.sin(b);

      const Wk = st.WEEKS;
      const gx = Wk / 2;
      const gy = 3.5;

      const proj = (x: number, y: number, z: number): Pt => {
        const X = x - gx;
        const Y = y - gy;
        const xr = X * ca - Y * sa;
        const yr = X * sa + Y * ca;
        return [xr, yr * cb - z * sb];
      };
      const depth = (x: number, y: number) => (x - gx) * sa + (y - gy) * ca;

      const zMax = 4.9 * e;
      const corners = [
        proj(0, 0, 0),
        proj(Wk, 0, 0),
        proj(0, 7, 0),
        proj(Wk, 7, 0),
        proj(0, 0, zMax),
        proj(Wk, 0, zMax),
        proj(0, 7, zMax),
        proj(Wk, 7, zMax),
      ];

      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const [x, y] of corners) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }

      const padL = st.narrow ? 26 : 32;
      const padB = 22;
      const S = Math.min((cw - padL - 4) / (x1 - x0), (ch - padB - 6) / (y1 - y0));
      const ox = padL + (cw - padL - 4 - (x1 - x0) * S) / 2 - x0 * S;
      const oy = 4 + (ch - padB - 6 - (y1 - y0) * S) / 2 - y0 * S;

      const scr = (x: number, y: number, z: number): Pt => {
        const [u, v] = proj(x, y, z);
        return [ox + u * S, oy + v * S];
      };

      if (e > 0.02) {
        const g = [
          scr(-0.4, -0.4, 0),
          scr(Wk + 0.4, -0.4, 0),
          scr(Wk + 0.4, 7.4, 0),
          scr(-0.4, 7.4, 0),
        ];
        ctx.save();
        ctx.globalAlpha = (st.isDark ? 0.45 : 0.6) * e;
        ctx.fillStyle = st.isDark ? '#0B0E14' : '#F1F5F9';
        ctx.shadowColor = st.isDark ? 'rgba(0,0,0,0.65)' : 'rgba(15,23,42,0.16)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;
        ctx.beginPath();
        g.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const cells = st.cells;
      const n = cells.length;
      if (glow.current.length !== n) glow.current = cells.map(() => 1);
      if (lift.current.length !== n) lift.current = cells.map(() => 0);

      const order = cells
        .map((_, i) => i)
        .sort(
          (i, j) =>
            depth(cells[i].w + 0.5, cells[i].d + 0.5) -
            depth(cells[j].w + 0.5, cells[j].d + 0.5)
        );

      const tops: Pt[][] = new Array(n);
      const sides: Pt[][][] = new Array(n);
      const gap = 0.16 + 0.04 * e;
      const appear = reduce ? 1 : Math.min(1, (now - t0) / 700);
      const dimTarget = st.isDark ? '#161B26' : '#E2E8F0';

      const faces: [number, number, number][] = [
        [1, 0, 0.74],
        [-1, 0, 0.9],
        [0, 1, 0.62],
        [0, -1, 0.95],
      ];

      for (const i of order) {
        const c = cells[i];
        const want = st.streakOn
          ? st.inStreak(i)
            ? 1
            : 0.12
          : st.hover != null
            ? i === st.hover
              ? 1
              : 0.82
            : 1;
        glow.current[i] += (want - glow.current[i]) * Math.min(1, dt * 10);
        lift.current[i] += ((i === st.hover ? 1 : 0) - lift.current[i]) * Math.min(1, dt * 12);

        const wave = ease((p * 1.45 - (c.w / Wk) * 0.45) / 1);
        const hgt =
          (c.v > 0 ? 0.3 + (c.v / st.max) * 4.6 : 0.06) * wave +
          lift.current[i] * 0.35 * e;

        const xa = c.w + gap / 2;
        const xb = c.w + 1 - gap / 2;
        const ya = c.d + gap / 2;
        const yb = c.d + 1 - gap / 2;

        const top: Pt[] = [
          scr(xa, ya, hgt),
          scr(xb, ya, hgt),
          scr(xb, yb, hgt),
          scr(xa, yb, hgt),
        ];
        tops[i] = top;

        const gl = glow.current[i] * appear;
        const base = mix(st.palette[c.lvl], dimTarget, 1 - gl);
        sides[i] = [];
        ctx.globalAlpha = appear;

        if (hgt > 0.02 && e > 0.01) {
          for (const [nx, ny, k] of faces) {
            if (nx * sa + ny * ca <= 0.001) continue;
            const q: Pt[] =
              nx === 1
                ? [scr(xb, ya, hgt), scr(xb, yb, hgt), scr(xb, yb, 0), scr(xb, ya, 0)]
                : nx === -1
                  ? [scr(xa, yb, hgt), scr(xa, ya, hgt), scr(xa, ya, 0), scr(xa, yb, 0)]
                  : ny === 1
                    ? [scr(xb, yb, hgt), scr(xa, yb, hgt), scr(xa, yb, 0), scr(xb, yb, 0)]
                    : [scr(xa, ya, hgt), scr(xb, ya, hgt), scr(xb, ya, 0), scr(xa, ya, 0)];
            sides[i].push(q);

            const grad = ctx.createLinearGradient(q[0][0], q[0][1], q[3][0], q[3][1]);
            grad.addColorStop(0, shade(base, k));
            grad.addColorStop(1, shade(base, k * 0.78));
            ctx.fillStyle = grad;
            ctx.beginPath();
            q.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.closePath();
            ctx.fill();
          }
        }

        const r = (2.6 * (1 - e) + 0.6) * Math.min(1, S / 14);
        const cx = (top[0][0] + top[2][0]) / 2;
        const cy = (top[0][1] + top[2][1]) / 2;
        ctx.fillStyle = shade(base, 1 + 0.08 * e);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineJoin = 'round';
        ctx.lineWidth = r * 2;
        const span = Math.max(1, Math.hypot(top[2][0] - top[0][0], top[2][1] - top[0][1]));
        const ins = Math.min(0.45, (2.83 * r) / span);
        ctx.beginPath();
        top.forEach(([x, y], j) => {
          const px = x + (cx - x) * ins;
          const py = y + (cy - y) * ins;
          if (j) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (e > 0.2 && c.v > 0) {
          ctx.globalAlpha = gl * (st.isDark ? 0.35 : 0.55) * e;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(top[3][0], top[3][1]);
          ctx.lineTo(top[0][0], top[0][1]);
          ctx.lineTo(top[1][0], top[1][1]);
          ctx.stroke();
        }

        if (i === st.hover) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = st.isDark ? '#F8FAFC' : '#0F172A';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          top.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.closePath();
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      geom.current = { tops, sides, order };

      ctx.fillStyle = st.isDark ? '#94A3B8' : '#64748B';
      ctx.font = `${st.narrow ? 10 : 11}px 'DM Sans', system-ui, -apple-system, sans-serif`;
      ctx.textBaseline = 'middle';
      let lastMonth = -1;
      for (const c of cells) {
        if (c.d !== 0 && !(c.w === 0 && c.d === cells[0].d)) continue;
        const m = c.date.getMonth();
        if (m === lastMonth) continue;
        lastMonth = m;
        if (c.w > Wk - 2) continue;
        const [x, y] = scr(c.w + 0.1, 7.75 + 0.25 * e, 0);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1 - 0.25 * e;
        ctx.fillText(MON[m], x, y);
      }

      ctx.textAlign = 'right';
      for (const d of [1, 3, 5]) {
        const [x, y] = scr(-0.35, d + 0.5, 0);
        ctx.globalAlpha = 1 - 0.6 * e;
        ctx.fillText(WD[d], x - 2, y);
      }
      ctx.globalAlpha = 1;

      const hv = st.hover;
      if (hv != null && tops[hv]) {
        const tp = tops[hv];
        const tx = (tp[0][0] + tp[1][0] + tp[2][0] + tp[3][0]) / 4;
        const ty = Math.min(tp[0][1], tp[1][1], tp[2][1], tp[3][1]);
        tipPos.current = { x: tx, y: ty };
        tipEl.current?.style.setProperty(
          'transform',
          `translate(${tx}px, ${ty - 8}px) translate(-50%, -100%)`
        );
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [inView, P, yaw, reduce]);

  const tipEl = useRef<HTMLDivElement>(null);
  const tipPos = useRef({ x: 0, y: 0 });

  const pickAt = (x: number, y: number) => {
    const { tops, sides, order } = geom.current;
    for (let k = order.length - 1; k >= 0; k--) {
      const i = order[k];
      if (tops[i] && inPoly(x, y, tops[i])) return i;
      for (const q of sides[i] ?? []) if (inPoly(x, y, q)) return i;
    }
    return null;
  };

  const drag = useRef<{
    x: number;
    yaw: number;
    id: number;
    moved: boolean;
    t: number;
    v: number;
  } | null>(null);

  const setHoverCell = (i: number | null) => {
    setHover((h) => {
      if (i != null && i !== h) sfx.tick({ freq: 2200 + cells[i].lvl * 300, gain: 0.025 });
      return i;
    });
    setTip(i == null ? null : { x: 0, y: 0 });
  };

  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return;
    const dg = drag.current;
    if (dg && dg.id === e.pointerId && sky) {
      const dx = e.clientX - dg.x;
      if (Math.abs(dx) > 3) dg.moved = true;
      if (dg.moved) {
        const now = performance.now();
        const ny = Math.max(-40, Math.min(40, dg.yaw + dx * 0.32));
        dg.v = ((ny - yaw.get()) / Math.max(1, now - dg.t)) * 1000;
        dg.t = now;
        yaw.set(ny);
        setHoverCell(null);
        return;
      }
    }
    if (e.pointerType === 'mouse' || !sky) {
      setHoverCell(pickAt(e.clientX - r.left, e.clientY - r.top));
    }
  };

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    touched.current = true;
    if (!sky) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = {
      x: e.clientX,
      yaw: yaw.get(),
      id: e.pointerId,
      moved: false,
      t: performance.now(),
      v: 0,
    };
  };

  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const dg = drag.current;
    drag.current = null;
    if (!dg || dg.id !== e.pointerId) return;
    if (dg.moved) {
      const to = Math.max(-40, Math.min(40, yaw.get() + dg.v * 0.18));
      animate(yaw, to, {
        type: 'spring',
        velocity: dg.v,
        stiffness: 90,
        damping: 20,
      });
    } else {
      const r = boxRef.current?.getBoundingClientRect();
      if (r) setHoverCell(pickAt(e.clientX - r.left, e.clientY - r.top));
    }
  };

  const onKey = (e: RKeyboardEvent<HTMLDivElement>) => {
    const n = cells.length;
    let i = hover ?? n - 1;
    if (e.key === 'ArrowLeft') i -= 7;
    else if (e.key === 'ArrowRight') i += 7;
    else if (e.key === 'ArrowUp') i -= 1;
    else if (e.key === 'ArrowDown') i += 1;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = n - 1;
    else if (e.key === 'Escape') return setHoverCell(null);
    else return;
    e.preventDefault();
    touched.current = true;
    setHoverCell(Math.max(0, Math.min(n - 1, i)));
  };

  const ap = useRef({ toggle, setStreak: setHoverStreak, setHoverCell });
  ap.current = { toggle, setStreak: setHoverStreak, setHoverCell };

  useEffect(() => {
    if (!autoplay || !inView || reduce) return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let sway: { stop: () => void } | null = null;
    const at = (ms: number, f: () => void) =>
      timers.push(setTimeout(() => alive && !touched.current && f(), ms));
    const loop = () => {
      at(1600, () => ap.current.toggle(true));
      at(
        3800,
        () =>
          (sway = animate(yaw, [0, 22, -18, 0], {
            duration: 7,
            ease: 'easeInOut',
          }))
      );
      at(5600, () => ap.current.setStreak('now'));
      at(8000, () => ap.current.setStreak(null));
      at(11400, () => ap.current.toggle(false));
      at(13400, () => ap.current.setStreak('long'));
      at(15400, () => ap.current.setStreak(null));
      at(16400, loop);
    };
    loop();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      sway?.stop();
    };
  }, [autoplay, inView, reduce, yaw]);

  const hc = hover != null ? cells[hover] : null;
  const days = (a: { from: number; to: number }) => Math.max(0, a.to - a.from + 1);
  const busiestCell = cells[best];
  const busiestLabel =
    total === 0
      ? 'None yet'
      : `${busiestCell?.v ?? 0} on ${MON[busiestCell?.date.getMonth() ?? 0]} ${busiestCell?.date.getDate() ?? 0}`;

  const chips: {
    id: 'long' | 'now' | 'best';
    icon: typeof Flame;
    iconClass: string;
    label: string;
    value: string;
  }[] = [
    {
      id: 'now',
      icon: Flame,
      iconClass: 'text-amber-500 dark:text-amber-400',
      label: 'Current streak',
      value: `${days(current)} ${days(current) === 1 ? 'day' : 'days'}`,
    },
    {
      id: 'long',
      icon: Trophy,
      iconClass: 'text-blue-600 dark:text-blue-400',
      label: 'Longest streak',
      value: `${days(longest)} ${days(longest) === 1 ? 'day' : 'days'}`,
    },
    {
      id: 'best',
      icon: Sparkles,
      iconClass: 'text-cyan-600 dark:text-cyan-400',
      label: 'Busiest day',
      value: busiestLabel,
    },
  ];

  return (
    <section
      ref={rootRef}
      data-testid="contribution-skyline"
      data-skyline-mode={sky ? 'skyline' : 'grid'}
      className={`liquid-glass-surface scroll-mt-20 relative w-full overflow-hidden rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#11141C]/88 text-slate-900 dark:text-slate-100 ${
        narrow ? 'p-4' : 'p-5 sm:p-6'
      } ${className}`}
      onPointerDownCapture={() => {
        touched.current = true;
      }}
      onKeyDownCapture={() => {
        touched.current = true;
      }}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <h2 className="font-display truncate text-sm sm:text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            <strong className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {total.toLocaleString('en-US')}
            </strong>{' '}
            {narrow
              ? `${total === 1 ? noun[0] : noun[1]} in the last six months`
              : `${total === 1 ? noun[0] : noun[1]} in the last year`}
            {subtitle ? ` · ${subtitle}` : ''}
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Activity skyline view mode"
          className="relative flex shrink-0 rounded-lg border border-slate-200/90 dark:border-white/[0.08] bg-slate-100/90 dark:bg-[#090B10]/80 p-0.5"
        >
          {[
            { on: false, label: 'Grid', Icon: LayoutGrid },
            { on: true, label: 'Skyline', Icon: Building2 },
          ].map((o) => {
            const active = o.on === sky;
            return (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                onClick={() => toggle(o.on)}
                onKeyDown={(e) => {
                  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                    e.preventDefault();
                    toggle(!sky);
                    const sib =
                      (e.currentTarget.parentElement?.children[sky ? 0 : 1] as
                        | HTMLElement
                        | undefined) ?? null;
                    sib?.focus();
                  }
                }}
                className={`relative z-0 flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
                  active
                    ? 'text-slate-900 dark:text-slate-50'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`${uid}-seg`}
                    className="absolute inset-0 -z-10 rounded-md bg-white dark:bg-[#1A202E] shadow-sm border border-slate-200/70 dark:border-white/[0.08]"
                    transition={
                      reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }
                    }
                  />
                )}
                <o.Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {!tiny && <span>{o.label}</span>}
                {tiny && <span className="sr-only">{o.label}</span>}
              </button>
            );
          })}
        </div>
      </header>

      <motion.div
        ref={boxRef}
        tabIndex={0}
        role="img"
        aria-label={`${title}: ${total} ${noun[1]}. Use the arrow keys to inspect each day.`}
        className={`relative mt-4 select-none rounded-lg border border-slate-200/70 dark:border-white/[0.06] bg-slate-50/70 dark:bg-[#090B10]/70 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
          sky ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
        } touch-pan-y`}
        style={{ height: H }}
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={seen ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        onPointerMove={onMove}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse' && !drag.current) setHoverCell(null);
        }}
        onKeyDown={onKey}
        onBlur={() => setHoverCell(null)}
      >
        <canvas
          ref={cvRef}
          data-testid="contribution-skyline-canvas"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        />

        {sky && (
          <div className="pointer-events-none absolute bottom-2 right-2.5 rounded-md bg-slate-900/70 dark:bg-black/60 px-2 py-0.5 text-nano font-mono text-slate-100 backdrop-blur-sm">
            Drag horizontally to orbit · Hover day to inspect
          </div>
        )}

        <div
          ref={tipEl}
          className="pointer-events-none absolute left-0 top-0 z-10"
          style={{
            transform: `translate(${tipPos.current.x}px, ${tipPos.current.y - 8}px) translate(-50%, -100%)`,
          }}
        >
          <AnimatePresence>
            {hc && tip && (
              <motion.div
                key="tip"
                className="whitespace-nowrap rounded-lg border border-slate-200/80 dark:border-white/15 bg-slate-900/95 dark:bg-[#0C1018]/95 px-2.5 py-1.5 text-white shadow-lg backdrop-blur-md"
                initial={{ opacity: 0, y: 4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ duration: 0.14 }}
              >
                <span className="block font-mono text-xs font-semibold tabular-nums">
                  {hc.v === 0 ? 'No activity' : `${hc.v} ${hc.v === 1 ? noun[0] : noun[1]}`}
                </span>
                <span className="block text-micro text-slate-300">{longDate(hc.date)}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <div className={`mt-4 flex flex-wrap items-center gap-2 ${narrow ? '' : 'justify-between'}`}>
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => {
            const pinned = pinnedStreak === c.id;
            const active = streak === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={pinned}
                aria-label={`${c.label}: ${c.value}`}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setHoverStreak(c.id);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setHoverStreak((h) => (h === c.id ? null : h));
                }}
                onFocus={() => setHoverStreak(c.id)}
                onBlur={() => setHoverStreak((h) => (h === c.id ? null : h))}
                onClick={() => {
                  if (pinnedStreak === c.id) {
                    setPinnedStreak(null);
                    setHoverStreak(null);
                  } else {
                    setPinnedStreak(c.id);
                  }
                }}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs outline-none transition-colors whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
                  active
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-slate-200 dark:border-white/[0.08] bg-slate-50/90 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
                }`}
              >
                <c.icon
                  className={`w-3.5 h-3.5 ${active ? 'text-white' : c.iconClass}`}
                  aria-hidden="true"
                />
                {!tiny && (
                  <span className={active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}>
                    {c.label}
                  </span>
                )}
                <span className="font-mono font-semibold tabular-nums">
                  {tiny ? `${c.label.split(' ')[0]} ${c.value}` : c.value}
                </span>
              </button>
            );
          })}
        </div>

        {!narrow && (
          <div className="flex items-center gap-2">
            {total === 0 && emptyHint && (
              <span className="text-micro text-slate-500 dark:text-slate-400 mr-2">
                {emptyHint}
              </span>
            )}
            <div
              className="flex items-center gap-1.5 text-micro text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            >
              <span>Less</span>
              {resolvedPalette.map((c) => (
                <span
                  key={c}
                  className="h-2.5 w-2.5 rounded-[3px] border border-slate-300/40 dark:border-white/[0.08]"
                  style={{ background: c }}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
