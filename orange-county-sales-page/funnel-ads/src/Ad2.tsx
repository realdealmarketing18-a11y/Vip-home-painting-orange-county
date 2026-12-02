import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { BlurWords, Beat, OptinList, C, Chip, ClientCard, E, Eyebrow, IMG, PaintCan, Photo, SERIF, SfxTrack, Stage, Tag, bz, lerp, mulberry32, schemeImg, seg } from './lib';

// marker stroke: variable-width wobbly band, rising left-low to right-high
const strokePath = (seed: number) => {
  const r = mulberry32(seed); const N = 24; const top: string[] = []; const bot: string[] = [];
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * 1000; const k = i / N;
    const yc = lerp(k, 42, 24) + (r() - 0.5) * 4;
    const th = 11 + Math.sin(k * Math.PI) * 7 + (r() - 0.5) * 3;
    top.push(`${x.toFixed(1)},${(yc - th / 2).toFixed(1)}`); bot.unshift(`${x.toFixed(1)},${(yc + th / 2).toFixed(1)}`);
  }
  return `M${top.join(' L')} L${bot.join(' L')} Z`;
};
const STROKE = strokePath(7);

// B1 · typography/marker-underline-title
const TITLE = ['See', 'why', 'the', 'Gallaghers', 'skipped', 'the', 'guesswork', 'and', 'got', 'visual', 'clarity', 'in\u00a0minutes.'];
const Underline: React.FC = () => {
  const f = useCurrentFrame();
  const p = seg(f, 32, 46, E.outCubic);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 60, top: 820, width: 960, height: 700, borderRadius: 18, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)', boxShadow: '0 30px 80px rgba(0,0,0,.5)', opacity: seg(f, 0, 12) }}>
        <Photo src={IMG.after} w={960} h={700} zoom={lerp(f / 120, 1.0, 1.07)} />
        <Chip gold style={{ left: 22, top: 22 }}>After</Chip>
        <Tag />
      </div>
      <div style={{ position: 'absolute', left: 90, top: 180, opacity: seg(f, 0, 12) }}><ClientCard /></div>
      <div style={{ position: 'absolute', left: 90, top: 340, width: 920, fontFamily: SERIF, fontWeight: 500, fontSize: 80, lineHeight: 1.12, letterSpacing: '-.01em', textWrap: 'balance' } as React.CSSProperties}>
        {TITLE.map((w, i) => {
          const q = seg(f, i * 1.2, i * 1.2 + 10, E.outCubic);
          const isKey = w === 'guesswork';
          return (
            <span key={i} style={{ display: 'inline-block', position: 'relative', marginRight: '0.24em', opacity: q, transform: `translateY(${(1 - q) * 28}px)`, color: isKey ? C.goldB : C.cream, fontStyle: isKey ? 'italic' : 'normal' }}>
              {isKey && (
                <svg viewBox="0 0 1000 60" preserveAspectRatio="none" style={{ position: 'absolute', left: '-3%', width: '106%', bottom: -22, height: 40, overflow: 'visible' }}>
                  <defs><clipPath id="mk"><rect x={0} y={-20} width={1000 * p} height={100} /></clipPath></defs>
                  <path d={STROKE} fill={C.goldB} clipPath="url(#mk)" />
                </svg>
              )}
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// B2 · ui-entrance/deck-deal-flyin (Love It: the before photo, then 4 of the 11 schemes dealt into a grid, one picked)
const PICKS = [
  { id: 'riviera', name: 'Riviera Tuxedo' },
  { id: 'admiral', name: 'Newport Admiral' },
  { id: 'pacificsage', name: 'Pacific Sage Estate' },
  { id: 'organic', name: 'Coastal Organic Compound', chosen: true },
];
const DIVE = bz(0.3, 0, 0.2, 1), SETTLE = bz(0.3, 0, 0.25, 1.15);
const CUES = [14, 22, 30, 38], STRIKE = [66, 72, 78], PICK = 88;
const cardPose = (f: number, cue: number) => {
  // anticipation: pull back 30px over 8f, dive 8f, settle 4f
  if (f < cue) { const a = seg(f, cue - 8, cue, E.outCubic); return { y: 1250 + 30 * a, rot: -9, s: 0.92, vis: 0 }; }
  if (f < cue + 8) { const d = DIVE(seg(f, cue, cue + 8)); return { y: lerp(d, 1280, 30), rot: lerp(d, -9, -1), s: 1 + Math.sin(d * Math.PI) * 0.06, vis: 1 }; }
  const s = SETTLE(seg(f, cue + 8, cue + 12)); return { y: lerp(s, 30, 0), rot: lerp(s, -1, 0), s: 1, vis: 1 };
};
const TW = 468, TH = 290;
const SLOTS = [[60, 760], [552, 760], [60, 1070], [552, 1070]];
const SchemeTile: React.FC<{ k: number; f: number }> = ({ k, f }) => {
  const c = PICKS[k];
  const strike = c.chosen ? 0 : seg(f, STRIKE[k], STRIKE[k] + 10, E.outCubic);
  const pick = c.chosen ? seg(f, PICK, PICK + 10, E.outBack) : 0;
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: 14, overflow: 'hidden', background: C.ink, border: `${pick > 0 ? 4 : 1.5}px solid ${pick > 0 ? C.goldB : 'rgba(201,169,97,.45)'}`, boxShadow: pick > 0 ? '0 0 46px rgba(224,192,120,.45)' : '0 18px 40px rgba(0,0,0,.4)' }}>
      <Photo src={schemeImg(c.id)} w={TW} h={TH} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '40px 18px 14px', background: 'linear-gradient(rgba(12,15,40,0), rgba(12,15,40,.9))', fontFamily: SERIF, fontWeight: 500, fontSize: 30, lineHeight: 1.1 }}>{c.name}</div>
      {!c.chosen && <div style={{ position: 'absolute', inset: 0, background: 'rgba(12,15,40,.72)', opacity: strike, display: 'grid', placeItems: 'center' }}>
        <div style={{ padding: '6px 14px', fontSize: 24, fontWeight: 600, background: 'rgba(18,22,58,.96)', borderRadius: 8 }}>Not the one</div>
      </div>}
      {c.chosen && <div style={{ position: 'absolute', right: 16, top: 16, width: 56, height: 56, borderRadius: '50%', background: C.goldB, color: C.navy, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 30, opacity: Math.min(1, pick), transform: `scale(${pick})` }}>✓</div>}
    </div>
  );
};
const Deal: React.FC = () => {
  const f = useCurrentFrame();
  const bi = seg(f, 0, 12, E.outCubic);
  const ci = seg(f, PICK + 6, PICK + 18, E.outCubic);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 90, top: 150, width: 920 }}>
        <Eyebrow>Before, then 4 of their 11 schemes</Eyebrow>
        <BlurWords t={f} t0={0} t1={28} text="The one out of 11 that ended the debate" dy={30}
          style={{ marginTop: 14, fontFamily: SERIF, fontWeight: 500, fontSize: 64, lineHeight: 1.1 }} />
      </div>
      <div style={{ position: 'absolute', left: 60, top: 390, width: 960, height: 340, borderRadius: 16, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)', opacity: bi, transform: `translateY(${(1 - bi) * 24}px)` }}>
        <Photo src={IMG.before} w={960} h={340} zoom={lerp(f / 135, 1, 1.05)} />
        <Chip style={{ left: 20, top: 20 }}>Before</Chip>
      </div>
      {PICKS.map((_, k) => {
        const [x, y0] = SLOTS[k];
        const pose = cardPose(f, CUES[k]);
        const ghosts = f >= CUES[k] && f < CUES[k] + 8 ? [2, 4] : [];
        return (
          <React.Fragment key={k}>
            {ghosts.map((g, gi) => { const gp = cardPose(f - g, CUES[k]); return (
              <div key={gi} style={{ position: 'absolute', left: x, top: y0, width: TW, height: TH, opacity: gi ? 0.1 : 0.2, filter: 'blur(8px)', transform: `translateY(${gp.y}px) rotate(${gp.rot}deg)` }}><SchemeTile k={k} f={f} /></div>); })}
            <div style={{ position: 'absolute', left: x, top: y0, width: TW, height: TH, opacity: pose.vis, transform: `translateY(${pose.y}px) rotate(${pose.rot}deg) scale(${pose.s * (PICKS[k].chosen ? 1 + seg(f, PICK, PICK + 10) * 0.03 : 1)})`, zIndex: PICKS[k].chosen ? 5 : 4 - k }}>
              <SchemeTile k={k} f={f} />
            </div>
          </React.Fragment>
        );
      })}
      <div style={{ position: 'absolute', left: 60, width: 960, top: 1390, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, opacity: ci, transform: `translateY(${(1 - ci) * 16}px)` }}>
        <PaintCan color="#EDE8DC" size={70} /><PaintCan color="#54504A" size={70} />
        <div style={{ fontSize: 28, color: C.goldB, marginLeft: 6 }}>Alabaster SW 7008 · Urbane Bronze SW 7048</div>
      </div>
      <div style={{ position: 'absolute', left: 60, width: 960, top: 1490, textAlign: 'center', fontSize: 21, color: 'rgba(245,239,226,.8)' }}>{"Rendered visualizations of the Gallaghers' project"}</div>
    </AbsoluteFill>
  );
};

// B3 · ui-entrance/card-stack
const DETAILS = [
  { src: IMG.lantern, name: 'Bronze geometric lanterns' },
  { src: IMG.slat, name: 'Wood-slat entry' },
  { src: IMG.cedar, name: 'Cedar garage + limestone pillars' },
];
const Stack: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 120;
  const fan = seg(t, 0.07, 0.3, E.inOutCubic);
  const order = [0, 2, 1];
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 90, top: 170, width: 920 }}>
        <Eyebrow>Then the finishing choices</Eyebrow>
        <BlurWords t={f} t0={2} t1={30} text="Every detail," dy={30} style={{ marginTop: 16, fontFamily: SERIF, fontWeight: 500, fontSize: 74, lineHeight: 1.1 }} />
        <BlurWords t={f} t0={16} t1={46} text="seen on their own house first." dy={30} style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 74, lineHeight: 1.1, color: C.goldB }} />
      </div>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, perspective: 900 }}>
        {order.map((i) => {
          const k = i - 1;
          const inT = seg(t, i * 0.02, 0.16 + i * 0.02);
          const y = lerp(E.spring(inT, 0.3), 360, 0);
          return (
            <div key={i} style={{ position: 'absolute', left: 540 - 200, top: 700, width: 400, height: 300, borderRadius: 16, overflow: 'hidden', border: '2px solid rgba(224,192,120,.7)', boxShadow: '0 24px 60px rgba(0,0,0,.55)', opacity: Math.min(1, inT * 4), transformOrigin: '50% 130%', transform: `translate3d(${k * 268 * fan}px, ${y}px, ${-10 * Math.abs(k) * fan}px) rotate(${k * 6 * fan}deg)` }}>
              <Photo src={d(i).src} w={400} h={300} />
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 90, top: 1170, width: 900, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {DETAILS.map((x, i) => {
          const q = seg(f, 50 + i * 6, 62 + i * 6, E.outCubic);
          return <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 36, opacity: q, transform: `translateX(${(1 - q) * -30}px)` }}><span style={{ width: 14, height: 14, borderRadius: '50%', background: C.goldB, flex: 'none' }} />{x.name}</div>;
        })}
      </div>
      <div style={{ position: 'absolute', left: 60, width: 960, top: 1420, textAlign: 'center', fontSize: 21, color: 'rgba(245,239,226,.8)', opacity: 1 }}>{"Rendered visualizations of the Gallaghers' project"}</div>
    </AbsoluteFill>
  );
};
const d = (i: number) => DETAILS[i];

// B4 · transition/wipe-transitions (blinds-slice)
const Blinds: React.FC = () => {
  const f = useCurrentFrame();
  const W = 960, H = 820, N = 8, SW = W / N, START = 22;
  const ease = (x: number) => x * x * x;
  const done = f >= START + (N - 1) * 2 + 10;
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 90, top: 170, width: 920 }}>
        <BlurWords t={f} t0={0} t1={26} text="What a paint chip can't show you," dy={30} style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 68, lineHeight: 1.12 }} />
        <BlurWords t={f} t0={12} t1={34} text="their own house did." dy={30} style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 68, lineHeight: 1.12, color: C.goldB }} />
      </div>
      <div style={{ position: 'absolute', left: 60, top: 560, width: W, height: H, borderRadius: 18, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)', boxShadow: '0 30px 80px rgba(0,0,0,.5)', background: C.ink }}>
        {done ? <Photo src={IMG.after} w={W} h={H} zoom={lerp(seg(f, 40, 105), 1, 1.04)} /> : Array.from({ length: N }).map((_, i) => {
          const p = ease(seg(f, START + i * 2, START + i * 2 + 10));
          return (
            <div key={i} style={{ position: 'absolute', left: i * SW, top: 0, width: SW, height: H, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 50%', transform: `scaleX(${1 - p})`, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: -i * SW, top: 0, width: W, height: H }}><Photo src={IMG.before} w={W} h={H} /></div>
              </div>
              <div style={{ position: 'absolute', inset: 0, transformOrigin: '100% 50%', transform: `scaleX(${p})`, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: -i * SW, top: 0, width: W, height: H }}><Photo src={IMG.after} w={W} h={H} /></div>
              </div>
              {p > 0 && p < 1 && <div style={{ position: 'absolute', top: 0, bottom: 0, left: (1 - p) * SW - 1, width: 2, background: C.goldB, opacity: 0.85 }} />}
            </div>
          );
        })}
        <Chip style={{ left: 22, top: 22, opacity: 1 - seg(f, 24, 32) }}>Before</Chip>
        <Chip gold style={{ left: 22, top: 22, opacity: seg(f, 40, 48) }}>After</Chip>
        <Tag />
      </div>
      <div style={{ position: 'absolute', left: 90, top: 1410, fontSize: 30, color: 'rgba(245,239,226,.9)', opacity: seg(f, 52, 64) }}>Alabaster SW 7008 · Urbane Bronze SW 7048</div>
    </AbsoluteFill>
  );
};

// B5 · ui-entrance/list-reveal (opt-in page: subheadline + fascination bullets)
const BULLETS = [
  'The one image that gave them total color confidence — and ended the debate: Coastal Organic Compound',
  "What a paint chip can't show you, but their own house did",
  'How they picked from 11 without second-guessing',
  'Before, after and the exact combo: Alabaster SW 7008 + Urbane Bronze SW 7048, with bronze geometric lanterns, a wood-slat entry, a cedar garage door and limestone pillars',
];
const LIST_DUR = 240;
const List: React.FC = () => (
  <OptinList dur={LIST_DUR} bullets={BULLETS} marker="check"
    head="Our Complimentary Custom Color Scheme Visualization took the guesswork out."
    rest="Here's what it revealed – and the one they chose."
    cta="Get your complimentary Custom Color Scheme Visualization" />
);
export const AD2_DUR = 480 + LIST_DUR;

export const Ad2Curiosity: React.FC = () => (
  <Stage>
    <Beat from={0} dur={120} fadeIn={0}><Underline /></Beat>
    <Beat from={120} dur={135}><Deal /></Beat>
    <Beat from={255} dur={120}><Stack /></Beat>
    <Beat from={375} dur={105}><Blinds /></Beat>
    <Beat from={480} dur={LIST_DUR}><List /></Beat>
    <SfxTrack list={[
      { from: 31, src: 'marker-pen-line', volume: 0.5, dur: 24 },
      { from: 120, src: 'swoosh-quick', volume: 0.4, dur: 25 },
      { from: 134, src: 'paper-slice-quick', volume: 0.45, dur: 12 },
      { from: 142, src: 'paper-slice-quick', volume: 0.45, dur: 12 },
      { from: 150, src: 'paper-slice-quick', volume: 0.45, dur: 12 },
      { from: 158, src: 'paper-slice-quick', volume: 0.45, dur: 12 },
      { from: 186, src: 'paper-move-quick', volume: 0.3, dur: 20 },
      { from: 198, src: 'paper-move-quick', volume: 0.3, dur: 20 },
      { from: 208, src: 'switch-click-quick', volume: 0.55, dur: 30 },
      { from: 255, src: 'whoosh-fast', volume: 0.35, dur: 40 },
      { from: 274, src: 'paper-slide', volume: 0.35, dur: 30 },
      { from: 397, src: 'sweep-fast', volume: 0.4, dur: 40 },
      { from: 441, src: 'sparkle-touch', volume: 0.28, dur: 39 },
      { from: 480, src: 'sweep-fast', volume: 0.3, dur: 40 },
      { from: 514, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 530, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 546, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 562, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 596, src: 'sparkle-touch', volume: 0.28, dur: 39 },
    ]} />
  </Stage>
);
