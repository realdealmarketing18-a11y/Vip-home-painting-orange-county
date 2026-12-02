import React, { useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Img, continueRender, delayRender, useCurrentFrame } from 'remotion';
import { BlurWords, Beat, C, Chip, ClientCard, E, Eyebrow, FINE, IMG, PHONE, PaintCan, Photo, SERIF, SITE, SfxTrack, Stage, Tag, bz, lerp, seg } from './lib';

export type CtaProps = { variant: 'A' | 'B' };
const COPY = {
  A: { head: 'Avoid the #1 color mistake.', sub: 'Get total confidence with a complimentary Custom Color Scheme Visualization.', subSerif: false },
  B: { head: "See your home's true potential in 30\u00a0minutes or less.", sub: 'No guessing. No regret.', subSerif: true },
};

// B0 · typography/blur-slide over a slow push-in (Paint It: what they picked)
const PICKED = ['Bronze geometric lanterns', 'Wood-slat entry', 'Cedar garage + limestone pillars'];
const Picked: React.FC = () => {
  const f = useCurrentFrame();
  const pi = seg(f, 0, 14, E.outCubic);
  const cans = seg(f, 30, 44, E.outBack);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 90, top: 150 }}><ClientCard size={84} /></div>
      <div style={{ position: 'absolute', left: 90, top: 330, width: 900 }}>
        <BlurWords t={f} t0={0} t1={22} text="Here's what the Gallaghers picked" dy={28} style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 74, lineHeight: 1.08 }} />
        <BlurWords t={f} t0={10} t1={30} text="& why it works." dy={28} style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 74, lineHeight: 1.08, color: C.goldB }} />
      </div>
      <div style={{ position: 'absolute', left: 60, top: 620, width: 960, height: 620, borderRadius: 18, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)', boxShadow: '0 30px 80px rgba(0,0,0,.5)', opacity: pi, transform: `scale(${lerp(pi, 0.96, 1)})` }}>
        <Photo src={IMG.after} w={960} h={620} zoom={lerp(f / 90, 1.0, 1.08)} />
        <Chip gold style={{ left: 22, top: 22 }}>After</Chip>
        <Tag />
      </div>
      <div style={{ position: 'absolute', left: 60, width: 960, top: 1280, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        <PaintCan color="#EDE8DC" size={86} style={{ transform: `scale(${cans})`, opacity: Math.min(1, cans) }} />
        <PaintCan color="#54504A" size={86} style={{ transform: `scale(${seg(f, 34, 48, E.outBack)})`, opacity: Math.min(1, seg(f, 34, 48, E.outBack)) }} />
        <div style={{ marginLeft: 8, fontSize: 30, lineHeight: 1.3, color: C.cream, opacity: seg(f, 40, 52) }}>Alabaster SW 7008<br />Urbane Bronze SW 7048</div>
      </div>
      <div style={{ position: 'absolute', left: 60, width: 960, top: 1410, textAlign: 'center', fontSize: 28, color: C.goldB, opacity: seg(f, 50, 62), textWrap: 'balance' } as React.CSSProperties}>{PICKED.join(' · ')}</div>
    </AbsoluteFill>
  );
};

// B1 · typography/lead-word-zoom-assemble
const ZOOM = bz(0.5, 0, 0.05, 1);
const LeadZoom: React.FC<CtaProps> = ({ variant }) => {
  const f = useCurrentFrame();
  const cp = COPY[variant];
  const words = cp.head.split(' ');
  const lead = useRef<HTMLSpanElement>(null);
  const [m, setM] = useState<{ x: number; y: number } | null>(null);
  const [h] = useState(() => delayRender('measure lead word'));
  useLayoutEffect(() => {
    const el = lead.current!;
    setM({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight * 0.78 });
    continueRender(h);
  }, [h]);
  const L = 90, T = 360;
  const intro = seg(f, 0, 6, E.outCubic), hold = seg(f, 6, 18), rec = ZOOM(seg(f, 18, 30));
  const s0 = lerp(intro, 2.6, 2.3) * (1 + 0.06 * hold);
  const s = lerp(rec, s0, 1);
  const dx = m ? lerp(rec, 540 - (L + m.x), 0) : 0, dy = m ? lerp(rec, 900 - (T + m.y), 0) : 0;
  const lastEnd = 24 + (words.length - 2) * 4 + 12;
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 60, top: variant === 'A' ? 860 : 1000, width: 960, height: variant === 'A' ? 680 : 540, borderRadius: 18, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)', opacity: seg(f, 30, 46) }}>
        <Photo src={IMG.after} w={960} h={variant === 'A' ? 680 : 540} zoom={lerp(f / 120, 1.02, 1.08)} />
        <Tag />
      </div>
      <div style={{ position: 'absolute', left: 90, top: 180, opacity: 1 }}><ClientCard size={84} /></div>
      <div style={{ position: 'absolute', left: L, top: T, width: 900, fontFamily: SERIF, fontWeight: 500, fontSize: 92, lineHeight: 1.06, letterSpacing: '-.015em', transformOrigin: m ? `${m.x}px ${m.y}px` : '0 0', transform: `translate(${dx}px, ${dy}px) scale(${s})` }}>
        {words.map((w, i) => {
          if (i === 0) return <span key={i} ref={lead} style={{ display: 'inline-block', marginRight: '0.24em', color: C.goldB, fontStyle: 'italic' }}>{w}</span>;
          const st = 24 + (i - 1) * 4;
          const q = seg(f, st, st + 12, E.outCubic);
          return <span key={i} style={{ display: 'inline-block', marginRight: '0.24em', opacity: seg(f, st, st + 2), transform: `translateY(${(1 - q) * 0.5}em)` }}>{w}</span>;
        })}
        {cp.subSerif
          ? <BlurWords t={f} t0={lastEnd - 4} t1={lastEnd + 18} text={cp.sub} dy={26} style={{ marginTop: 26, fontStyle: 'italic', color: C.goldB, fontSize: 70 }} />
          : <BlurWords t={f} t0={lastEnd - 4} t1={lastEnd + 26} text={cp.sub} dy={22} blur={8} style={{ marginTop: 30, fontFamily: "'VF Inter', Inter, sans-serif", fontSize: 42, lineHeight: 1.3, letterSpacing: 0, color: 'rgba(245,239,226,.92)' }} />}
      </div>
    </AbsoluteFill>
  );
};

// B2 · ui-entrance/list-stack-press
const ITEMS = ['The #1 mistake homeowners make when picking exterior colors', 'Why swatches and sample jars are a trap (and what pros use instead)', 'The simple 3-step system that eliminates color regret forever', 'No painting required. No samples. No guessing. Just clarity.', "An estimate you'll find hard to turn down"];
const PRESS_DUR = 225;
const FLY = bz(0.45, 0.05, 0.25, 1.12);
const CUES = [40, 54, 68, 82, 96];
const Press: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 60, top: 110, width: 960, height: 400, borderRadius: 18, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)' }}>
        <Photo src={IMG.after} w={960} h={400} zoom={lerp(f / PRESS_DUR, 1.05, 1.1)} pan={0.5} />
        <Tag />
      </div>
      <div style={{ position: 'absolute', left: 84, top: 548, width: 912 }}>
        <Eyebrow style={{ fontSize: 23, opacity: seg(f, 0, 12) }}>Complimentary · Sherwin-Williams colors</Eyebrow>
        <BlurWords t={f} t0={2} t1={30} text="Get a complimentary custom visualization in Sherwin-Williams colors –" dy={22} style={{ marginTop: 12, fontFamily: SERIF, fontWeight: 500, fontSize: 48, lineHeight: 1.14 }} />
        <BlurWords t={f} t0={14} t1={38} text="see your home in multiple styles before committing." dy={22} style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 48, lineHeight: 1.14, color: C.goldB }} />
      </div>
      <div style={{ position: 'absolute', left: 60, top: 860, width: 960, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {ITEMS.map((it, i) => {
          const c = CUES[i];
          const p = FLY(seg(f, c, c + 22));
          const press = Math.sin(seg(f, c + 22, c + 30) * Math.PI) * 6;
          const glaze = seg(f, 126 + i * 3, 142 + i * 3);
          return (
            <div key={i} style={{ position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: 22, padding: '20px 26px', borderRadius: 14, background: 'rgba(18,22,58,.94)', border: '1.5px solid rgba(201,169,97,.5)', fontSize: 33, lineHeight: 1.24, opacity: seg(f, c, c + 4), transform: `translateY(${lerp(p, 600, 0) + press}px) rotate(${lerp(p, i % 2 ? 2 : -2, 0)}deg) scale(${lerp(p, 1.06, 1)})`, boxShadow: '0 16px 40px rgba(0,0,0,.35)' }}>
              <div style={{ flex: 'none', width: 46, height: 46, borderRadius: '50%', background: C.goldB, color: C.navy, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 24 }}>✓</div>
              <div>{it}</div>
              <div style={{ position: 'absolute', top: 0, bottom: 0, width: 220, left: `${lerp(glaze, -30, 120)}%`, background: 'linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(245,239,226,.18) 50%, rgba(255,255,255,0) 100%)', opacity: glaze > 0 && glaze < 1 ? 1 : 0 }} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// B3 · rhythm/beat-step-list-theme-cycle
const STEPS = [['Step 1', 'Visualize', 'See your home in your colors'], ['Step 2', 'Estimate', 'Get a clear price'], ['Step 3', 'Transformation', 'We paint your home']];
const THEMES = [
  { bg: C.navy, pill: C.goldB, pillInk: C.navy, ink: C.cream },
  { bg: C.deep, pill: C.cream, pillInk: C.navy, ink: C.cream },
  { bg: C.cream, pill: C.navy, pillInk: C.cream, ink: C.navy },
];
const BEATS = [30, 54];
const mix = (a: string, b: string, p: number) => {
  const h = (s: string) => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16));
  const x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(lerp(p, v, y[i]))).join(',')})`;
};
const Steps: React.FC = () => {
  const f = useCurrentFrame();
  const snaps = BEATS.map((b) => seg(f, b, b + 6, E.outCubic));
  const pos = snaps[0] + snaps[1];
  const ai = f >= BEATS[1] ? 2 : f >= BEATS[0] ? 1 : 0;
  const lb = ai === 0 ? 0 : BEATS[ai - 1];
  const pk = ai === 0 ? 1 : seg(f, lb, lb + 6);
  const prev = THEMES[Math.max(0, ai - 1)], cur = THEMES[ai];
  const bg = mix(prev.bg, cur.bg, pk), pill = pk < 0.5 ? prev.pill : cur.pill, ink = mix(prev.ink, cur.ink, pk);
  const pop = ai === 0 ? 1 : f < lb + 3 ? lerp(seg(f, lb, lb + 3), 1, 1.12) : f < lb + 6 ? lerp(seg(f, lb + 3, lb + 6), 1.12, 0.97) : lerp(seg(f, lb + 6, lb + 9), 0.97, 1);
  const ROW = 230, CY = 960;
  const inP = seg(f, 0, 14, E.outCubic);
  return (
    <AbsoluteFill style={{ background: bg }}>
      <div style={{ position: 'absolute', left: 90, top: 260, color: ink }}>
        <Eyebrow style={{ color: ai === 2 ? C.navy : C.goldB, opacity: inP }}>How it works</Eyebrow>
      </div>
      <div style={{ position: 'absolute', left: 60, top: CY - ROW / 2, width: 960, height: ROW, borderRadius: 26, background: pill, border: `3px solid ${C.gold}`, boxSizing: 'border-box', transform: `scale(${pop})`, boxShadow: '0 20px 50px rgba(0,0,0,.3)', opacity: inP }} />
      {STEPS.map(([a, b, c], i) => {
        const y = CY - ROW / 2 + (i - pos) * ROW;
        const act = i === ai;
        const col = act ? cur.pillInk : ink;
        return (
          <div key={i} style={{ position: 'absolute', left: 110, top: y, height: ROW, width: 860, display: 'flex', flexDirection: 'column', justifyContent: 'center', color: col, opacity: (act ? 1 : 0.4) * inP, transform: `translateY(${(1 - inP) * 40}px) scale(${act ? pop : 1})`, transformOrigin: '0 50%' }}>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '.24em', textTransform: 'uppercase' }}>{a}</div>
            <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 84, lineHeight: 1.05 }}>{b}</div>
            <div style={{ fontSize: 32, marginTop: 4 }}>{c}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// B4 · outro/logo-shrink-wordmark-lockup
const Lockup: React.FC = () => {
  const f = useCurrentFrame();
  const sc = lerp(seg(f, 0, 14, E.inOutCubic), 1.6, 1) * (1 + Math.sin(seg(f, 12, 22) * Math.PI) * 0.05);
  const lift = seg(f, 10, 22, E.inOutCubic);
  const ring = seg(f, 0, 14, E.inOutCubic);
  const rise = (a: number, b: number) => { const q = seg(f, a, b, E.outCubic); return { opacity: q, transform: `translateY(${(1 - q) * 26}px)` }; };
  const line2 = 'Custom Color Scheme Visualization'.split(' ');
  return (
    <AbsoluteFill style={{ background: C.cream, color: C.navy }}>
      <div style={{ position: 'absolute', left: 540, top: lerp(lift, 860, 420), width: 0, height: 0 }}>
        <div style={{ position: 'absolute', left: -380, top: -380, width: 760, height: 760, borderRadius: '50%', border: `3px solid ${C.gold}`, opacity: (1 - ring) * 0.9, transform: `scale(${lerp(ring, 2.6, 0.55)})` }} />
        <Img src={IMG.logo} style={{ position: 'absolute', left: -310, top: -172, width: 620, mixBlendMode: 'multiply', opacity: seg(f, 0, 6), transform: `scale(${sc})` }} />
      </div>
      <div style={{ position: 'absolute', left: 70, width: 940, top: 680, textAlign: 'center' }}>
        <div style={{ fontSize: 40, ...rise(16, 28) }}>Tap to get your complimentary</div>
        <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 66, lineHeight: 1.08, marginTop: 10 }}>
          {line2.map((w, i) => { const q = seg(f, 20 + i * 3, 32 + i * 3, E.outCubic); return <span key={i} style={{ display: 'inline-block', marginRight: '0.24em', opacity: q, transform: `translateY(${(1 - q) * 30}px)` }}>{w}</span>; })}
        </div>
        <div style={{ fontSize: 26, letterSpacing: '.02em', color: 'rgba(26,31,78,.75)', marginTop: 30, ...rise(30, 42) }}>Step 1: Visualize | Step 2: Estimate | Step 3: Transformation</div>
        <div style={{ display: 'inline-block', marginTop: 44, padding: '20px 46px', borderRadius: 999, background: C.navy, color: C.goldB, fontSize: 58, fontWeight: 700, letterSpacing: '.02em', ...rise(36, 50) }}>{PHONE}</div>
        <div style={{ fontSize: 34, marginTop: 26, fontWeight: 600, ...rise(42, 54) }}>{SITE}</div>
        <div style={{ fontSize: 30, marginTop: 22, fontStyle: 'italic', color: 'rgba(26,31,78,.85)', ...rise(46, 58) }}>We take a limited number of estates each month.</div>
      </div>
      <div style={{ position: 'absolute', left: 100, width: 880, top: 1420, display: 'flex', alignItems: 'center', gap: 22, ...rise(48, 60) }}>
        <Img src={IMG.avatar} style={{ width: 84, height: 84, borderRadius: '50%', objectFit: 'cover', border: `3px solid ${C.gold}`, flex: 'none' }} />
        <div style={{ fontSize: 27, lineHeight: 1.35, color: 'rgba(26,31,78,.9)' }}>{FINE}</div>
      </div>
      <div style={{ position: 'absolute', inset: 30, border: '1.5px solid rgba(201,169,97,.45)', borderRadius: 8 }} />
    </AbsoluteFill>
  );
};

export const AD3_DUR = 660;
export const Ad3Cta: React.FC<CtaProps> = ({ variant }) => (
  <Stage>
    <Beat from={0} dur={90} fadeIn={0}><Picked /></Beat>
    <Beat from={90} dur={120}><LeadZoom variant={variant} /></Beat>
    <Beat from={210} dur={PRESS_DUR}><Press /></Beat>
    <Beat from={435} dur={105}><Steps /></Beat>
    <Beat from={540} dur={120}><Lockup /></Beat>
    <SfxTrack list={[
      { from: 0, src: 'swoosh-quick', volume: 0.35, dur: 25 },
      { from: 32, src: 'sparkle-touch', volume: 0.28, dur: 39 },
      { from: 90, src: 'transition-snap', volume: 0.35, dur: 18 },
      { from: 112, src: 'swoosh-quick', volume: 0.35, dur: 25 },
      { from: 210, src: 'swoosh-quick', volume: 0.35, dur: 25 },
      { from: 272, src: 'hit-weak', volume: 0.4, dur: 18 },
      { from: 286, src: 'hit-weak', volume: 0.4, dur: 18 },
      { from: 300, src: 'hit-weak', volume: 0.4, dur: 18 },
      { from: 314, src: 'hit-weak', volume: 0.4, dur: 18 },
      { from: 328, src: 'hit-weak', volume: 0.4, dur: 18 },
      { from: 336, src: 'shimmer-sparkle-sweep', volume: 0.22, dur: 45 },
      { from: 435, src: 'whoosh-fast', volume: 0.3, dur: 35 },
      { from: 465, src: 'switch-tap', volume: 0.5, dur: 24 },
      { from: 489, src: 'switch-tap', volume: 0.5, dur: 24 },
      { from: 531, src: 'riser-cine', volume: 0.35, dur: 40 },
      { from: 558, src: 'impact-deep-whoosh', volume: 0.45, dur: 70 },
      { from: 592, src: 'sparkle', volume: 0.28, dur: 69 },
    ]} />
  </Stage>
);
