import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion';
import { BlurWords, Beat, OptinList, C, Chip, ClientCard, E, IMG, PaintCan, Photo, SCHEMES, SERIF, SfxTrack, Stage, Tag, lerp, schemeImg, seg } from './lib';

// B1 · storyboard showcase: hero frame + grid of their 11 schemes, then chip-grid-single-select-blackout
const HX = 60, HY = 470, HW = 960, HH = 520;
const GX = 60, GY = 1050, COLS = 4, GAP = 12, TW = (960 - GAP * 3) / 4, TH = 150;
const CHOSEN = 10, SEL = 120;
const Production: React.FC = () => {
  const f = useCurrentFrame();
  const t1 = seg(f, 0, 14, E.outCubic), swap = seg(f, SEL + 6, SEL + 20, E.inOutCubic);
  const dim = seg(f, SEL + 4, SEL + 16), hero = seg(f, SEL + 16, SEL + 32, E.inOutCubic);
  const pr = seg(f, SEL, SEL + 10);
  const cans = seg(f, SEL + 30, SEL + 46, E.outBack);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 60, width: 960, top: 150, textAlign: 'center' }}>
        <div style={{ position: 'relative', height: 200 }}>
          <div style={{ position: 'absolute', inset: 0, opacity: 1 - swap }}>
            <BlurWords t={f} t0={0} t1={34} text="The Gallaghers saw 11 color schemes." dy={30}
              style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 80, lineHeight: 1.08, textWrap: 'balance' } as React.CSSProperties} />
          </div>
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', opacity: swap, transform: `translateY(${(1 - swap) * 24}px)` }}>
            <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 112, color: C.goldB }}>They kept one.</div>
          </div>
        </div>
        <div style={{ marginTop: 14, fontSize: 26, fontWeight: 600, letterSpacing: '.22em', textTransform: 'uppercase', color: C.goldB, opacity: t1 }}>VIP Home Painting × The Gallaghers</div>
      </div>
      <div style={{ position: 'absolute', left: HX, top: HY, width: HW, height: HH, borderRadius: 18, overflow: 'hidden', border: `2px solid ${C.gold}`, boxShadow: '0 30px 80px rgba(0,0,0,.5)', opacity: t1 }}>
        <Photo src={IMG.before} w={HW} h={HH} zoom={lerp(f / 240, 1, 1.06)} />
        <div style={{ position: 'absolute', inset: 0, opacity: hero }}><Photo src={IMG.after} w={HW} h={HH} zoom={lerp(f / 240, 1, 1.06)} /></div>
        <div style={{ position: 'absolute', left: 30, bottom: 26, fontSize: 40, letterSpacing: '.12em', color: C.cream, textShadow: '0 2px 12px rgba(0,0,0,.6)', opacity: 1 - hero }}>BEFORE</div>
        <div style={{ position: 'absolute', left: 30, bottom: 26, fontSize: 40, letterSpacing: '.12em', color: C.goldB, textShadow: '0 2px 12px rgba(0,0,0,.6)', opacity: hero }}>AFTER</div>
        <Tag style={{ opacity: hero }} />
      </div>
      <div style={{ position: 'absolute', left: HX + HW - 150, top: HY - 70, opacity: t1 }}>
        <Img src={IMG.avatar} style={{ width: 150, height: 150, borderRadius: '50%', objectFit: 'cover', border: `4px solid ${C.goldB}`, boxShadow: '0 10px 30px rgba(0,0,0,.5)' }} />
      </div>
      {Array.from({ length: 12 }).map((_, i) => {
        const x = GX + (i % COLS) * (TW + GAP), y = GY + Math.floor(i / COLS) * (TH + GAP);
        const c = 36 + i * 4; const pin = seg(f, c, c + 10, E.outBack);
        const chosen = i === CHOSEN, count = i === 11;
        const op = Math.min(1, pin * 1.3) * (chosen || count ? 1 : lerp(dim, 1, 0.16));
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y, width: TW, height: TH, borderRadius: 10, overflow: 'hidden', opacity: op, transform: `scale(${lerp(Math.min(1, pin), 0.8, 1) * (chosen ? 1 + Math.sin(pr * Math.PI) * 0.08 : 1)})`, border: chosen && pr > 0 ? `4px solid ${C.goldB}` : '1px solid rgba(201,169,97,.4)', boxShadow: chosen && pr > 0 ? '0 0 36px rgba(224,192,120,.55)' : 'none', zIndex: chosen ? 3 : 1, background: count ? C.deep : C.ink }}>
            {count ? (
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
                <div><div style={{ fontFamily: SERIF, fontSize: 64, lineHeight: 1, color: C.goldB }}>11</div><div style={{ fontSize: 18, letterSpacing: '.2em', textTransform: 'uppercase', marginTop: 6 }}>schemes</div></div>
              </div>
            ) : <Photo src={schemeImg(SCHEMES[i].id)} w={TW} h={TH} />}
            {chosen && <div style={{ position: 'absolute', right: 8, top: 8, width: 34, height: 34, borderRadius: '50%', background: C.goldB, color: C.navy, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 20, opacity: pr > 0 ? 1 : 0 }}>✓</div>}
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: 60, width: 960, top: 1540, textAlign: 'center', fontSize: 21, color: 'rgba(245,239,226,.8)' }}>{"Rendered visualizations of the Gallaghers' project"}</div>
      <div style={{ position: 'absolute', left: 60, width: 960, top: 1610, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, opacity: Math.min(1, cans), transform: `translateY(${(1 - Math.min(1, cans)) * 20}px)` }}>
        <PaintCan color="#EDE8DC" size={96} /><PaintCan color="#54504A" size={96} />
        <div style={{ marginLeft: 10, fontSize: 30, lineHeight: 1.3 }}>Alabaster SW 7008<br />Urbane Bronze SW 7048</div>
      </div>
    </AbsoluteFill>
  );
};

// B3 · data/before-after-slider-scrub
const sliderAt = (f: number) => {
  if (f < 14) return 8;
  if (f < 26) return lerp(seg(f, 14, 26, E.outCubic), 8, 76);
  if (f < 38) return lerp(seg(f, 26, 38, E.inOutCubic), 76, 70);
  if (f < 56) return 70;
  return lerp(seg(f, 56, 100, E.inOutCubic), 70, 90);
};
const Slider: React.FC = () => {
  const f = useCurrentFrame();
  const x = sliderAt(f); const v = x - sliderAt(f - 1);
  const sq = 1 + Math.min(0.4, Math.abs(v) * 0.05);
  const W = 960, H = 820;
  return (
    <AbsoluteFill>
      <BlurWords t={f} t0={2} t1={44} text="Pelican Hill, transformed." dy={30}
        style={{ position: 'absolute', left: 90, top: 260, width: 920, fontFamily: SERIF, fontWeight: 500, fontSize: 92, lineHeight: 1.08 }}
        wordStyle={(i) => (i >= 2 ? { color: C.goldB, fontStyle: 'italic' } : {})} />
      <div style={{ position: 'absolute', left: 60, top: 560, width: W, height: H, borderRadius: 18, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)', boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}>
        <Photo src={IMG.before} w={W} h={H} />
        <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${100 - x}% 0 0)` }}><Photo src={IMG.after} w={W} h={H} /></div>
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${x}%`, width: 5, marginLeft: -2.5, background: C.goldB, boxShadow: '0 0 24px 4px rgba(224,192,120,.7)' }} />
        <div style={{ position: 'absolute', top: H / 2 - 36, left: `${x}%`, width: 72, height: 72, marginLeft: -36, borderRadius: '50%', background: C.goldB, color: C.navy, display: 'grid', placeItems: 'center', fontSize: 30, fontWeight: 800, transform: `scale(${sq}, ${1 / sq})`, boxShadow: '0 6px 20px rgba(0,0,0,.45)' }}>‹ ›</div>
        <Chip gold style={{ left: 22, top: 22, opacity: seg(f, 22, 32) }}>After</Chip>
        <Chip style={{ right: 22, top: 22 }}>Before</Chip>
        <Tag />
      </div>
    </AbsoluteFill>
  );
};

// B4 · ui-entrance/list-reveal (opt-in page: subheadline + fascination bullets)
const BULLETS = [
  'The $1,000 color mistake, avoided',
  '11 schemes on their own house',
  'Decided in 30 minutes',
];
const LIST_DUR = 180;
const List: React.FC = () => (
  <OptinList dur={LIST_DUR} bullets={BULLETS}
    head={<>From overwhelm to <span style={{ fontStyle: 'italic', color: C.goldB }}>“WOW.”</span></>}
    rest="In one complimentary consultation."
    cta="Comment “VIP”" />
);
export const AD1_DUR = 330 + LIST_DUR;

export const Ad1Scroll: React.FC = () => (
  <Stage>
    <Beat from={0} dur={240} fadeIn={0}><Production /></Beat>
    <Beat from={240} dur={90}><Slider /></Beat>
    <Beat from={330} dur={LIST_DUR}><List /></Beat>
    <SfxTrack list={[
      { from: 2, src: 'transition-soft', volume: 0.3, dur: 40 },
      { from: 36, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 52, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 68, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 120, src: 'switch-click-quick', volume: 0.55, dur: 30 },
      { from: 136, src: 'transition-soft', volume: 0.3, dur: 40 },
      { from: 152, src: 'sparkle-touch', volume: 0.3, dur: 50 },
      { from: 240, src: 'whoosh-fast', volume: 0.35, dur: 40 },
      { from: 254, src: 'swoosh-quick', volume: 0.45, dur: 25 },
      { from: 330, src: 'sweep-fast', volume: 0.3, dur: 40 },
      { from: 360, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 372, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 384, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 410, src: 'sparkle-touch', volume: 0.28, dur: 39 },
    ]} />
  </Stage>
);
