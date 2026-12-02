import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion';
import { BlurWords, Beat, C, Chip, ClientCard, E, Eyebrow, IMG, PaintCan, Photo, SCHEMES, SERIF, SfxTrack, Stage, Tag, lerp, schemeImg, seg } from './lib';

// B1 · camera/depth-layer-moves (multiplane) + typography/blur-slide
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const d = seg(f, 6, 118, E.inOutCubic);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', inset: -120, transform: `translateX(${-80 * d}px)` }}>
        <Photo src={IMG.before} w={1320} h={2160} pan={0.5} style={{ filter: 'blur(30px) brightness(.38) saturate(.8)' }} />
      </div>
      <AbsoluteFill style={{ background: 'linear-gradient(to bottom, rgba(18,22,58,.92) 0%, rgba(18,22,58,.55) 40%, rgba(18,22,58,.2) 100%)' }} />
      <div style={{ position: 'absolute', left: 60, top: 760, width: 960, height: 860, borderRadius: 18, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)', boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}>
        <Photo src={IMG.before} w={960} h={860} pan={lerp(d, 0.18, 0.58)} />
        <Chip style={{ left: 22, top: 22 }}>Before</Chip>
        <Tag />
      </div>
      <div style={{ position: 'absolute', left: 90, top: 190, opacity: seg(f, 0, 14), transform: `translateX(${(1 - seg(f, 0, 40, E.outCubic)) * 220}px)` }}>
        <ClientCard />
      </div>
      <BlurWords t={f} t0={8} t1={62} text="The Gallaghers saw their house in 11 color schemes."
        style={{ position: 'absolute', left: 90, top: 340, width: 920, fontFamily: SERIF, fontWeight: 500, fontSize: 76, lineHeight: 1.1, letterSpacing: '-.01em' }} />
      <BlurWords t={f} t0={54} t1={90} text="They eliminated ten."
        style={{ position: 'absolute', left: 90, top: 600, width: 920, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 82, color: C.goldB }} />
    </AbsoluteFill>
  );
};

// B2 · interaction/chip-grid-single-select-blackout
const GX = 60, GY = 470, GW = 960, TW = (960 - 32) / 3, TH = 220, GAP = 16;
const tileRect = (i: number) => {
  const r = Math.floor(i / 3), c = i % 3;
  if (r === 3) { const x0 = GX + (GW - (2 * TW + GAP)) / 2; return { x: x0 + c * (TW + GAP), y: GY + r * (TH + GAP) }; }
  return { x: GX + c * (TW + GAP), y: GY + r * (TH + GAP) };
};
const CHOSEN = 10;
const Grid: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 150;
  const FS = 0.38;
  const dim = seg(t, FS + 0.008, FS + 0.04);
  const gone = seg(t, FS + 0.24, FS + 0.28);
  const lift = seg(t, FS + 0.24, FS + 0.36, E.inOutCubic);
  const pr = seg(t, FS, FS + 0.06);
  const flash = f === Math.round(FS * 150) ? 1 : 0;
  const after = seg(f, 112, 126, E.outCubic);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 90, top: 160, width: 920, opacity: 1 - gone * 0.0 }}>
        <Eyebrow style={{ opacity: seg(f, 0, 14) }}>Every scheme, on their house</Eyebrow>
        <BlurWords t={f} t0={4} t1={40} text="11 schemes. One house. Theirs." dy={34}
          style={{ marginTop: 18, fontFamily: SERIF, fontWeight: 500, fontSize: 74, lineHeight: 1.08 }}
          wordStyle={(i) => (i === 4 ? { fontStyle: 'italic', color: C.goldB } : {})} />
      </div>
      {SCHEMES.map((s, i) => {
        const { x, y } = tileRect(i);
        const pin = seg(t, 0.04 + i * 0.022, 0.12 + i * 0.022, E.outCubic);
        if (i !== CHOSEN) {
          const op = pin * lerp(dim, 1, 0.18) * (1 - gone);
          return (
            <div key={s.id} style={{ position: 'absolute', left: x, top: y, width: TW, height: TH, borderRadius: 12, overflow: 'hidden', opacity: op, transform: `scale(${lerp(pin, 0.92, 1)})`, border: '1px solid rgba(201,169,97,.45)' }}>
              <Photo src={schemeImg(s.id)} w={TW} h={TH} />
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '22px 12px 8px', fontSize: 19, fontWeight: 600, background: 'linear-gradient(to top, rgba(12,15,40,.92), rgba(12,15,40,0))' }}>{s.name}</div>
            </div>
          );
        }
        const bx = lerp(lift, x, 60), by = lerp(lift, y, 470), bw = lerp(lift, TW, 960), bh = lerp(lift, TH, 540);
        const sc = 1 + Math.sin(pr * Math.PI) * 0.04;
        return (
          <div key={s.id} style={{ position: 'absolute', left: bx, top: by, width: bw, height: bh, borderRadius: lerp(lift, 12, 18), overflow: 'hidden', opacity: pin, transform: `scale(${sc})`, border: `${pr > 0 ? 4 : 1}px solid ${pr > 0 ? C.goldB : 'rgba(201,169,97,.45)'}`, boxShadow: pr > 0 ? '0 0 40px rgba(224,192,120,.45)' : 'none' }}>
            <Photo src={schemeImg(s.id)} w={bw} h={bh} />
            <div style={{ position: 'absolute', inset: 0, background: '#9a9a9a', opacity: flash * 0.6 }} />
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '22px 12px 8px', fontSize: 19, fontWeight: 600, opacity: 1 - lift, background: 'linear-gradient(to top, rgba(12,15,40,.92), rgba(12,15,40,0))' }}>{s.name}</div>
            <div style={{ position: 'absolute', right: 12, top: 12, width: lerp(lift, 40, 56), height: lerp(lift, 40, 56), borderRadius: '50%', background: C.goldB, color: C.navy, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: lerp(lift, 22, 30), opacity: pr > 0 ? 1 : 0 }}>✓</div>
            <Tag style={{ opacity: lift }} />
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: 60, width: 960, top: 1412, textAlign: 'center', fontSize: 21, color: 'rgba(245,239,226,.8)', opacity: seg(t, 0.3, 0.4) * (1 - gone) }}>{"Rendered visualizations of the Gallaghers' project"}</div>
      <div style={{ position: 'absolute', left: 60, top: 1040, width: 960, opacity: after, transform: `translateY(${(1 - after) * 30}px)` }}>
        <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 58 }}>Coastal Organic Compound</div>
        <div style={{ display: 'flex', gap: 48, marginTop: 34 }}>
          {[['#EDE8DC', 'Alabaster', 'SW 7008'], ['#54504A', 'Urbane Bronze', 'SW 7048']].map(([c, n, code], k) => {
            const pc = seg(f, 114 + k * 6, 128 + k * 6, E.outBack);
            return (
              <div key={code} style={{ display: 'flex', alignItems: 'center', gap: 22, transform: `scale(${lerp(pc, 0.6, 1)})`, opacity: pc, transformOrigin: '20% 50%' }}>
                <PaintCan color={c} size={140} />
                <div><div style={{ fontSize: 32, fontWeight: 600 }}>{n}</div><div style={{ fontSize: 26, color: C.goldB, letterSpacing: '.08em', marginTop: 4 }}>{code}</div></div>
              </div>
            );
          })}
        </div>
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
      <BlurWords t={f} t0={2} t1={44} text="Discover how VIP Home Painting transformed the Gallaghers' Pelican Hill home." dy={30}
        style={{ position: 'absolute', left: 90, top: 170, width: 920, fontFamily: SERIF, fontWeight: 500, fontSize: 62, lineHeight: 1.12 }}
        wordStyle={(i) => (i >= 8 ? { color: C.goldB, fontStyle: 'italic' } : {})} />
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

// B4 · ui-entrance/list-reveal
const BULLETS = ['The one decision before a single brushstroke', 'How 11 schemes on their own house made it clear', 'Clarity in 30 minutes, without buying 10 samples'];
const List: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 105;
  const drift = lerp(t, 26, -26);
  const ti = seg(t, 0, 0.16, E.outCubic);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 60, top: 150, width: 960, height: 500, borderRadius: 18, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)' }}>
        <Photo src={IMG.after} w={960} h={500} zoom={lerp(t, 1.04, 1.1)} />
        <Chip gold style={{ left: 22, top: 22 }}>After</Chip>
        <Tag />
      </div>
      <div style={{ position: 'absolute', left: 60, top: 720, width: 960, transform: `translateY(${drift}px)` }}>
        <div style={{ opacity: ti, transform: `translateY(${(1 - ti) * 24}px)`, paddingLeft: 30 }}>
          <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 74, lineHeight: 1.08 }}>From overwhelm to <span style={{ fontStyle: 'italic', color: C.goldB }}>“WOW”</span></div>
          <div style={{ fontSize: 34, color: 'rgba(245,239,226,.88)', marginTop: 12 }}>In one complimentary consultation:</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 36 }}>
          {BULLETS.map((b, i) => {
            const p = seg(t, 0.14 + i * 0.09, 0.38 + i * 0.09, E.outBack);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '26px 30px', borderRadius: 16, background: 'rgba(18,22,58,.92)', border: '1.5px solid rgba(201,169,97,.45)', fontSize: 35, lineHeight: 1.22, opacity: Math.min(1, p), transform: `translateY(${(1 - p) * 30}px) scale(${0.78 + Math.min(1.05, p) * 0.22})`, transformOrigin: '50% 50%' }}>
                <div style={{ flex: 'none', width: 54, height: 54, borderRadius: '50%', background: C.goldB, color: C.navy, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 26 }}>{i + 1}</div>
                <div>{b}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1520, textAlign: 'center', fontSize: 30, letterSpacing: '.06em', color: C.goldB, opacity: seg(f, 66, 80) }}>VIP Home Painting · (949) 418-6461</div>
    </AbsoluteFill>
  );
};

export const Ad1Scroll: React.FC = () => (
  <Stage>
    <Beat from={0} dur={120} fadeIn={0}><Hook /></Beat>
    <Beat from={120} dur={150}><Grid /></Beat>
    <Beat from={270} dur={105}><Slider /></Beat>
    <Beat from={375} dur={105}><List /></Beat>
    <SfxTrack list={[
      { from: 2, src: 'transition-soft', volume: 0.3, dur: 40 },
      { from: 120, src: 'swoosh-quick', volume: 0.4, dur: 25 },
      { from: 177, src: 'switch-click-quick', volume: 0.55, dur: 30 },
      { from: 213, src: 'transition-soft', volume: 0.3, dur: 40 },
      { from: 232, src: 'sparkle-touch', volume: 0.3, dur: 50 },
      { from: 270, src: 'whoosh-fast', volume: 0.35, dur: 40 },
      { from: 284, src: 'swoosh-quick', volume: 0.45, dur: 25 },
      { from: 375, src: 'sweep-fast', volume: 0.3, dur: 40 },
      { from: 390, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 400, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 409, src: 'paper-slice-quick', volume: 0.3, dur: 12 },
      { from: 441, src: 'sparkle-touch', volume: 0.28, dur: 39 },
    ]} />
  </Stage>
);
