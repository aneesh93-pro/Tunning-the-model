/**
 * DepotOrderButton — Animated dispatch pill button with physics-synced delivery van.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Channel,
  DEPOT_CONSTANTS,
  DEPOT_EASES,
  computeShutterCutY,
  getDepotButtonAriaLabel,
  type DepotPhase,
} from '@/utils/depotAnimation';

export type { DepotPhase };

export interface DepotOrderButtonProps {
  /** The button's words before it is pressed. */
  label?: string;
  /** Optional leading icon rendered beside the idle label. */
  icon?: ReactNode;
  /** The words that land with the tick. */
  doneLabel?: string;
  /** What the live region says while the van is dispatching. */
  runningMessage?: string;
  /** What the live region says once the dispatch completes. */
  doneMessage?: string;
  /** Short wordmark printed on the side of the van. */
  brandMark?: string;
  /** Sizing preset for studio toolbars vs standalone cards. */
  size?: 'default' | 'sm';
  /** Optional explicit color mode; follows `.dark` on `<html>` automatically when omitted. */
  theme?: 'light' | 'dark';
  /** Disable interactions cleanly. */
  disabled?: boolean;
  /** Called when the button is pressed from idle. */
  onOrder?: () => void;
  className?: string;
}

const {
  OFF_LEFT,
  PARKED,
  OFF_RIGHT,
  BAY_X,
  ROAD_X,
  ROAD_Y,
  FLOOR_Y,
  PARCEL_START_Y,
  WHEEL_DEG,
  PITCH_OX,
  PITCH_OY,
  SHUTTER_TOP,
  BAY_H,
} = DEPOT_CONSTANTS;

const {
  LINEAR,
  EASE_OUT,
  BRAKE,
  LAUNCH,
  SETTLE,
  DROP,
  SHUTTER_UP,
  SHUTTER_DOWN,
  HOP_RISE,
  HOP_FALL,
} = DEPOT_EASES;

const reducedQuery = () =>
  typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

const STYLES = `
.dp-root{
  --dp-brand:#3b82f6;
  --dp-cream:#f8fafc;
  --dp-lamp:#93c5fd;
  --dp-asphalt-1:#1e293b;
  --dp-asphalt-2:#0f172a;
  --dp-border:rgba(15,23,42,0.16);
  --dp-shell:#f8fafc;
  --dp-shell-lit:#ffffff;
  --dp-glass:#1e293b;
  --dp-tyre:#0f172a;
  --dp-slat-a:#cbd5e1;
  --dp-slat-b:#94a3b8;
  --dp-kraft:#d97706;
  --dp-mint:#5be9a8;
  --dp-forest-1:#047857;
  --dp-forest-2:#064e3b;
  --dp-ease-out:cubic-bezier(.22,1,.36,1);
  --dp-font:var(--font-sans, "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, sans-serif);
  position:relative;
  width:100%;
  max-width:340px;
  font-family:var(--dp-font);
}
.dark .dp-root:not([data-theme="light"]),
.dp-root[data-theme="dark"]{
  --dp-brand:#60a5fa;
  --dp-asphalt-1:#1e3a8a;
  --dp-asphalt-2:#0f172a;
  --dp-border:rgba(96,165,250,0.34);
  --dp-forest-1:#059669;
  --dp-forest-2:#064e3b;
}
.dp-root[data-size="sm"]{
  max-width:304px;
}
.dp-cta{
  position:relative;
  display:grid;
  place-items:center;
  width:100%;
  height:56px;
  padding:0 18px;
  border:1px solid var(--dp-border);
  border-radius:999px;
  overflow:hidden;
  isolation:isolate;
  font:inherit;
  color:var(--dp-cream);
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
  box-shadow:0 8px 20px -10px rgba(15,23,42,0.45);
  transition:transform 220ms var(--dp-ease-out), box-shadow 220ms var(--dp-ease-out);
}
.dp-root[data-size="sm"] .dp-cta{
  height:48px;
  padding:0 14px;
}
.dp-cta::before,.dp-cta::after{
  content:"";
  position:absolute;
  inset:0;
  z-index:0;
  border-radius:inherit;
}
.dp-cta::before{
  background:
    linear-gradient(180deg,rgb(255 255 255 / .14),rgb(255 255 255 / 0) 44%),
    linear-gradient(180deg,var(--dp-asphalt-1),var(--dp-asphalt-2));
}
.dp-cta::after{
  background:
    linear-gradient(180deg,rgb(255 255 255 / .12),rgb(255 255 255 / 0) 44%),
    linear-gradient(180deg,var(--dp-forest-1),var(--dp-forest-2));
  opacity:0;
  transition:opacity 320ms var(--dp-ease-out);
}
@media (hover:hover){
  .dp-cta:not(:disabled):hover{
    transform:translateY(-1px);
    box-shadow:0 12px 24px -10px rgba(37,99,235,0.45);
  }
}
.dp-cta:not(:disabled):active{
  transform:translateY(0) scale(.988);
}
.dp-cta:focus-visible{
  outline:2px solid var(--dp-brand);
  outline-offset:3px;
}
.dp-cta:disabled{
  opacity:.55;
  cursor:not-allowed;
  transform:none;
}
.dp-cta[aria-disabled="true"]{ cursor:default; }
.dp-cta[aria-disabled="true"]:hover,.dp-cta[aria-disabled="true"]:active{ transform:none; }

.dp-labels{
  position:relative;
  z-index:3;
  display:grid;
  grid-template-areas:"l";
  place-items:center;
}
.dp-label{
  grid-area:l;
  display:flex;
  align-items:center;
  gap:8px;
  font-size:13px;
  font-weight:600;
  letter-spacing:-.005em;
  white-space:nowrap;
  transition:opacity 180ms linear, transform 320ms var(--dp-ease-out), visibility 180ms linear;
}
.dp-root[data-size="sm"] .dp-label{
  font-size:12.5px;
  gap:7px;
}
.dp-label--go{ opacity:1; visibility:visible; transform:none; }
.dp-label--done{ opacity:0; visibility:hidden; transform:translateY(9px); }
.dp-tick{
  width:18px;
  height:18px;
  flex:none;
  fill:none;
  stroke:var(--dp-mint);
  stroke-width:2.6;
  stroke-linecap:round;
  stroke-linejoin:round;
  stroke-dasharray:1;
  stroke-dashoffset:1;
  transition:stroke-dashoffset 420ms var(--dp-ease-out);
}

.dp-scene{
  position:absolute;
  inset:0;
  z-index:1;
  opacity:0;
  background:linear-gradient(180deg,#1e293b,#090d16);
  transition:opacity 240ms linear;
}
.dp-scene svg{ display:block; width:100%; height:100%; }

.dp-road-edge{ stroke:rgb(255 255 255 / .2); stroke-width:1; }
.dp-road-ticks{ stroke:rgb(255 255 255 / .12); stroke-width:1.6; stroke-linecap:round; }
.dp-pool-near{ stop-color:var(--dp-lamp); stop-opacity:.2; }
.dp-pool-far{ stop-color:var(--dp-lamp); stop-opacity:0; }

.dp-tyre{ fill:var(--dp-tyre); }
.dp-rim{ fill:var(--dp-shell); }
.dp-spokes{ stroke:var(--dp-tyre); stroke-width:1.1; stroke-linecap:round; fill:none; }
.dp-shell{ fill:var(--dp-shell); }
.dp-roof{ fill:var(--dp-shell-lit); }
.dp-stripe{ fill:var(--dp-brand); }
.dp-shade{ fill:rgb(15 23 42 / .12); }
.dp-glass{ fill:var(--dp-glass); }
.dp-seam{ stroke:rgb(15 23 42 / .24); stroke-width:.8; }
.dp-handle{ stroke:rgb(15 23 42 / .36); stroke-width:1.1; stroke-linecap:round; }
.dp-mirror{ stroke:var(--dp-glass); stroke-width:1.4; stroke-linecap:round; }
.dp-mark{ fill:#1e293b; font-family:var(--dp-font); font-size:4.6px; font-weight:800; letter-spacing:.45px; }
.dp-bay{ fill:#090d16; }
.dp-bay-floor{ fill:#334155; }
.dp-bay-frame{ fill:none; stroke:rgb(15 23 42 / .3); stroke-width:1; }
.dp-slat{ fill:var(--dp-slat-a); }
.dp-slat-line,.dp-rail{ fill:var(--dp-slat-b); }

.dp-lamp{ fill:var(--dp-lamp); opacity:.38; transition:opacity 160ms linear; }
.dp-lamp--head{ opacity:.55; }
.dp-lamp--tail{ fill:#f87171; }
.dp-beam{ opacity:0; transition:opacity 260ms linear; }
.dp-beam-near{ stop-color:var(--dp-lamp); stop-opacity:.52; }
.dp-beam-far{ stop-color:var(--dp-lamp); stop-opacity:0; }
.dp-van.is-driving .dp-beam,.dp-van.is-driving .dp-lamp--head{ opacity:1; }
.dp-van.is-braking .dp-lamp--tail{ opacity:1; }

.dp-speed{ stroke:var(--dp-cream); stroke-width:1.4; stroke-linecap:round; opacity:0; transition:opacity 140ms linear; }
.dp-van.is-launching .dp-speed{ opacity:.55; transition-delay:90ms; }
.dp-dust{ fill:var(--dp-cream); opacity:0; }
.dp-van.is-launching .dp-dust{ animation:dp-dust 620ms var(--dp-ease-out) 40ms 1; }
@keyframes dp-dust{
  0%{ opacity:0; transform:translate(0,0) scale(.4); }
  22%{ opacity:.22; transform:translate(-3px,-1px) scale(.85); }
  100%{ opacity:0; transform:translate(-18px,-5px) scale(1.6); }
}

.dp-parcel-box{ fill:var(--dp-kraft); }
.dp-parcel-tape{ stroke:#fef3c7; stroke-width:1.5; }
.dp-parcel-label{ fill:var(--dp-shell); }

.dp-root[data-phase="running"] .dp-scene{ opacity:1; }
.dp-root[data-phase="running"] .dp-label--go,
.dp-root[data-phase="done"] .dp-label--go{ opacity:0; visibility:hidden; transform:translateY(-9px); }
.dp-root[data-phase="done"] .dp-cta::after{ opacity:1; }
.dp-root[data-phase="done"] .dp-label--done{ opacity:1; visibility:visible; transform:none; }
.dp-root[data-phase="done"] .dp-tick{ stroke-dashoffset:0; transition-delay:120ms; }

.dp-sr{
  position:absolute;
  width:1px;
  height:1px;
  padding:0;
  margin:-1px;
  overflow:hidden;
  clip-path:inset(50%);
  white-space:nowrap;
  border:0;
}

@media (max-width:420px){
  .dp-cta{ height:52px; }
  .dp-root[data-size="sm"] .dp-cta{ height:46px; }
  .dp-label{ font-size:13px; }
}
@media (forced-colors:active){
  .dp-cta{ border:1px solid ButtonText; }
}
@media (prefers-reduced-motion:reduce){
  .dp-scene{ display:none; }
  .dp-cta,.dp-cta:hover,.dp-cta:active{ transform:none; transition:none; }
  .dp-label,.dp-root[data-phase] .dp-label--go,.dp-root[data-phase] .dp-label--done{
    transform:none;
    transition:opacity 300ms linear, visibility 300ms linear;
  }
  .dp-tick{ stroke-dashoffset:0; transition:none; }
}
`;

const BODY = 'M4 34 L4 9 Q4 4 9 4 L80 4 L80 12 L97 12 L107 22 L112 22 Q117 22 117 28 L117 34 Z';
const TICK_XS = [6, 46, 86, 126, 166, 206, 246, 286];

function Wheel({ x, wheelRef }: { x: number; wheelRef: RefObject<SVGGElement | null> }) {
  return (
    <g transform={`translate(${x} 36.5)`}>
      <g ref={wheelRef}>
        <circle className="dp-tyre" r="7.5" />
        <circle className="dp-rim" r="4.2" />
        <path className="dp-spokes" d="M0 -4.2 L0 4.2 M-3.64 -2.1 L3.64 2.1 M-3.64 2.1 L3.64 -2.1" />
        <circle className="dp-tyre" r="1.5" />
      </g>
    </g>
  );
}

export function DepotOrderButton({
  label = 'Order Now',
  icon,
  doneLabel = 'Order Placed',
  runningMessage = 'Packaging bundle…',
  doneMessage = 'Bundle packaged and ready.',
  brandMark = 'MINIMIND',
  size = 'default',
  theme,
  disabled = false,
  onOrder,
  className = '',
}: DepotOrderButtonProps) {
  const [phase, setPhase] = useState<DepotPhase>('idle');
  const [said, setSaid] = useState('');

  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (s: string) => `dp${uid}-${s}`;

  const vanRef = useRef<SVGGElement>(null);
  const liftRef = useRef<SVGGElement>(null);
  const pitchRef = useRef<SVGGElement>(null);
  const curtainRef = useRef<SVGRectElement>(null);
  const railRef = useRef<SVGRectElement>(null);
  const wheelARef = useRef<SVGGElement>(null);
  const wheelBRef = useRef<SVGGElement>(null);
  const parcelRef = useRef<SVGGElement>(null);
  const cutRef = useRef<SVGRectElement>(null);

  const opts = useRef({ runningMessage, doneMessage, onOrder, disabled });
  opts.current = { runningMessage, doneMessage, onOrder, disabled };

  const api = useRef<{ press: () => void } | null>(null);

  useEffect(() => {
    const vx = new Channel(OFF_LEFT);
    const shutter = new Channel(1);
    const pitch = new Channel(0);
    const bob = new Channel(0);
    const px = new Channel(ROAD_X);
    const py = new Channel(PARCEL_START_Y);
    const all = [vx, shutter, pitch, bob, px, py];

    let state: DepotPhase = 'idle';
    let aboard = false;
    let raf = 0;
    let last = 0;
    let alive = true;
    let timers: number[] = [];

    const draw = () => {
      const x = vx.v;
      vanRef.current?.setAttribute('transform', `translate(${x.toFixed(2)} 3.5)`);
      const spin = `rotate(${(x * WHEEL_DEG).toFixed(2)})`;
      wheelARef.current?.setAttribute('transform', spin);
      wheelBRef.current?.setAttribute('transform', spin);
      liftRef.current?.setAttribute('transform', `translate(0 ${bob.v.toFixed(3)})`);
      pitchRef.current?.setAttribute(
        'transform',
        `rotate(${pitch.v.toFixed(3)} ${PITCH_OX} ${PITCH_OY})`
      );
      const s = shutter.v;
      curtainRef.current?.setAttribute(
        'transform',
        `translate(0 ${SHUTTER_TOP}) scale(1 ${s.toFixed(4)}) translate(0 ${-SHUTTER_TOP})`
      );
      railRef.current?.setAttribute('transform', `translate(0 ${((s - 1) * BAY_H).toFixed(3)})`);
      parcelRef.current?.setAttribute(
        'transform',
        `translate(${(px.v - x).toFixed(2)} ${py.v.toFixed(2)})`
      );
      cutRef.current?.setAttribute('y', computeShutterCutY(s, aboard).toFixed(3));
    };

    const loop = (t: number) => {
      const dt = last ? Math.min(64, t - last) : 16.7;
      last = t;
      let moving = false;
      for (const c of all) moving = c.tick(dt) || moving;
      draw();
      if (moving) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
        last = 0;
      }
    };

    const kick = () => {
      if (!raf && alive) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    };

    const van = (add: string[], remove: string[] = []) => {
      const el = vanRef.current;
      if (!el) return;
      el.classList.remove(...remove);
      el.classList.add(...add);
    };

    const go = (next: DepotPhase) => {
      state = next;
      setPhase(next);
    };

    const clear = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };

    const reset = () => {
      van([], ['is-driving', 'is-braking', 'is-launching']);
      aboard = false;
      vx.set(OFF_LEFT);
      shutter.set(1);
      pitch.set(0);
      bob.set(0);
      px.set(ROAD_X);
      py.set(PARCEL_START_Y);
      draw();
    };

    const SCORE: [number, () => void][] = [
      [80, () => py.to(ROAD_Y, 300, DROP)],
      [
        260,
        () => {
          van(['is-driving']);
          vx.to(PARKED, 880, BRAKE);
        },
      ],
      [940, () => van(['is-braking'])],
      [1140, () => pitch.to(1.8, 150, EASE_OUT)],
      [
        1300,
        () => {
          van([], ['is-driving', 'is-braking']);
          pitch.to(0, 360, SETTLE);
        },
      ],
      [1380, () => shutter.to(0, 300, SHUTTER_UP)],
      [
        1810,
        () => {
          px.to(93, 210, LINEAR);
          py.to(17.5, 210, HOP_RISE);
        },
      ],
      [
        2020,
        () => {
          px.to(BAY_X, 160, LINEAR);
          py.to(FLOOR_Y, 160, HOP_FALL);
        },
      ],
      [
        2180,
        () => {
          aboard = true;
          bob.to(1.5, 90, EASE_OUT);
        },
      ],
      [2270, () => bob.to(0, 320, SETTLE)],
      [2420, () => shutter.to(1, 280, SHUTTER_DOWN)],
      [2760, () => pitch.to(-2, 160, EASE_OUT)],
      [
        2920,
        () => {
          van(['is-driving', 'is-launching']);
          vx.to(OFF_RIGHT, 760, LAUNCH);
          pitch.to(0.5, 340, SETTLE);
        },
      ],
      [3260, () => pitch.to(0, 300, EASE_OUT)],
      [
        3700,
        () => {
          van([], ['is-driving', 'is-launching']);
          go('done');
          setSaid(opts.current.doneMessage);
        },
      ],
    ];

    const runStill = () => {
      clear();
      reset();
      go('done');
      setSaid(opts.current.doneMessage);
    };

    const run = () => {
      reset();
      go('running');
      setSaid(opts.current.runningMessage);
      timers = SCORE.map(([at, beat]) =>
        window.setTimeout(() => {
          if (alive) {
            beat();
            kick();
          }
        }, at)
      );
    };

    const press = () => {
      if (opts.current.disabled) return;
      if (state === 'running') return;
      if (state === 'done') {
        clear();
        reset();
        go('idle');
        setSaid('');
        return;
      }
      opts.current.onOrder?.();
      if (reducedQuery()?.matches) runStill();
      else run();
    };

    const mq = reducedQuery();
    const onMotion = (e: MediaQueryListEvent) => {
      if (e.matches && state === 'running') runStill();
    };
    mq?.addEventListener('change', onMotion);

    api.current = { press };
    reset();

    return () => {
      alive = false;
      clear();
      cancelAnimationFrame(raf);
      mq?.removeEventListener('change', onMotion);
      api.current = null;
    };
  }, []);

  const onClick = useCallback(() => api.current?.press(), []);
  const running = phase === 'running';
  const name = getDepotButtonAriaLabel(phase, runningMessage, doneLabel);

  return (
    <div
      className={`dp-root ${className}`}
      data-phase={phase}
      data-size={size}
      data-theme={theme}
    >
      <style>{STYLES}</style>
      <button
        type="button"
        className="dp-cta"
        disabled={disabled}
        aria-label={name}
        aria-disabled={running || disabled || undefined}
        aria-busy={running || undefined}
        onClick={onClick}
      >
        <span className="dp-scene" aria-hidden="true">
          <svg viewBox="0 0 332 62" preserveAspectRatio="xMidYMid slice" focusable="false">
            <defs>
              <clipPath id={id('body')} clipPathUnits="userSpaceOnUse">
                <path d={BODY} />
              </clipPath>
              <pattern id={id('slats')} width="4" height="3.4" patternUnits="userSpaceOnUse">
                <rect className="dp-slat" width="4" height="3.4" />
                <rect className="dp-slat-line" width="4" height="1.1" y="2.3" />
              </pattern>
              <linearGradient id={id('beam')} x1="0" y1="0" x2="1" y2="0">
                <stop className="dp-beam-near" offset="0" />
                <stop className="dp-beam-far" offset="1" />
              </linearGradient>
              <radialGradient id={id('pool')} cx=".5" cy="1" r=".72">
                <stop className="dp-pool-near" offset="0" />
                <stop className="dp-pool-far" offset="1" />
              </radialGradient>
              <clipPath id={id('cut')} clipPathUnits="userSpaceOnUse">
                <rect ref={cutRef} x="-20" y="-47.5" width="40" height="60" />
              </clipPath>
            </defs>

            <g>
              <ellipse cx="128" cy="47.5" rx="86" ry="15" fill={`url(#${id('pool')})`} />
              <line className="dp-road-edge" x1="-20" y1="47.5" x2="352" y2="47.5" />
              <g className="dp-road-ticks">
                {TICK_XS.map((x) => (
                  <line key={x} x1={x} y1="53" x2={x + 18} y2="53" />
                ))}
              </g>
            </g>

            <g ref={vanRef} className="dp-van" transform={`translate(${OFF_LEFT} 3.5)`}>
              <g className="dp-speed">
                <line x1="-24" y1="12" x2="-6" y2="12" />
                <line x1="-30" y1="21" x2="-8" y2="21" />
                <line x1="-22" y1="30" x2="-5" y2="30" />
              </g>
              <g className="dp-dust">
                <circle cx="10" cy="41" r="3.4" />
                <circle cx="1" cy="38" r="2.6" />
                <circle cx="-6" cy="42" r="2" />
              </g>

              <g ref={liftRef}>
                <g ref={pitchRef}>
                  <path className="dp-shell" d={BODY} />
                  <g clipPath={`url(#${id('body')})`}>
                    <rect className="dp-stripe" x="0" y="26.5" width="122" height="4" />
                    <rect className="dp-shade" x="0" y="30.5" width="122" height="4" />
                    <rect className="dp-roof" x="0" y="4" width="82" height="2.6" />
                  </g>

                  <rect className="dp-bay" x="30" y="8" width="32" height="24" rx="1.2" />
                  <rect className="dp-bay-floor" x="30" y="30.6" width="32" height="1.4" />
                  <rect
                    ref={curtainRef}
                    x="30"
                    y="8"
                    width="32"
                    height="24"
                    fill={`url(#${id('slats')})`}
                  />
                  <rect
                    ref={railRef}
                    className="dp-rail"
                    x="29.4"
                    y="30"
                    width="33.2"
                    height="2.2"
                    rx="1.1"
                  />
                  <rect
                    className="dp-bay-frame"
                    x="29.4"
                    y="7.4"
                    width="33.2"
                    height="25.2"
                    rx="1.6"
                  />

                  <path className="dp-glass" d="M82.5 14 L89.4 14 L89.4 21 L82.5 21 Z" />
                  <path className="dp-glass" d="M91 14 L96 14 L103.6 21 L91 21 Z" />
                  <line className="dp-seam" x1="80.8" y1="12.4" x2="80.8" y2="33" />
                  <line className="dp-handle" x1="83.6" y1="24.4" x2="87.4" y2="24.4" />
                  <path className="dp-mirror" d="M96.6 12.6 L100.4 10.4" />

                  <text className="dp-mark" x="7" y="19.4">
                    {brandMark}
                  </text>

                  <rect
                    className="dp-lamp dp-lamp--tail"
                    x="4.4"
                    y="24"
                    width="2.6"
                    height="4.4"
                    rx="1.2"
                  />
                  <rect
                    className="dp-lamp dp-lamp--head"
                    x="113.6"
                    y="23.8"
                    width="3.4"
                    height="3.6"
                    rx="1.4"
                  />
                  <path
                    className="dp-beam"
                    d="M116 24 L155 16 L155 34 L116 29 Z"
                    fill={`url(#${id('beam')})`}
                  />
                </g>
              </g>

              <Wheel x={22} wheelRef={wheelARef} />
              <Wheel x={99} wheelRef={wheelBRef} />

              <g ref={parcelRef} transform={`translate(${ROAD_X - OFF_LEFT} ${PARCEL_START_Y})`}>
                <g clipPath={`url(#${id('cut')})`}>
                  <rect className="dp-parcel-box" x="-7.5" y="-7.5" width="15" height="15" rx="1.4" />
                  <path className="dp-parcel-tape" d="M-7.5 -1.4 L7.5 -1.4 M1.2 -7.5 L1.2 7.5" />
                  <rect className="dp-parcel-label" x="-5.4" y="-6" width="5.2" height="3.6" rx=".8" />
                </g>
              </g>
            </g>
          </svg>
        </span>

        <span className="dp-labels">
          <span className="dp-label dp-label--go">
            {icon}
            <span>{label}</span>
          </span>
          <span className="dp-label dp-label--done">
            <svg className="dp-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M4.6 12.7 L9.6 17.6 L19.4 7.2" pathLength={1} />
            </svg>
            {doneLabel}
          </span>
        </span>
      </button>
      <p className="dp-sr" role="status" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

export default DepotOrderButton;
