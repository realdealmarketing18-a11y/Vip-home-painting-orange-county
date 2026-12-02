import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';

// ---- motion primitives (from video-shotcraft demos/_fixtures/Motion.tsx) ----
export const E = {
  linear: (t: number) => t,
  inCubic: (t: number) => t * t * t,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuint: (t: number) => 1 - Math.pow(1 - t, 5),
  outBack: (t: number, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  spring: (t: number, bounce = 0.25) => {
    const w = 8 + 8 * (1 - bounce);
    return 1 - Math.exp(-6 * t) * Math.cos(w * t * bounce * 2.2);
  },
};
export const lerp = (t: number, a: number, b: number) => a + (b - a) * t;
export const seg = (t: number, t0: number, t1: number, ease: (x: number) => number = E.linear) =>
  ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
export const bz = (a: number, b: number, c: number, d: number) => Easing.bezier(a, b, c, d);
export const mulberry32 = (a: number) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- brand ----
export const C = { navy: '#1A1F4E', deep: '#12163A', gold: '#C9A961', goldB: '#E0C078', cream: '#F5EFE2', ink: '#0C0F28' };
export const SERIF = "'VF Fraunces', Georgia, serif";
export const SANS = "'VF Inter', Inter, system-ui, sans-serif";
export const TAG = "Rendered visualization of the Gallaghers' project";
export const PHONE = '(949) 418-6461';
export const SITE = 'viphomepainting.com';
export const FINE = 'The Gallagher family, Pelican Hill, Newport Beach. Images are renderings of their project, not photographs.';
export const IMG = {
  before: staticFile('img/before.jpg'), after: staticFile('img/after.jpg'), avatar: staticFile('img/avatar.jpg'),
  can: staticFile('img/can-top.jpg'), logo: staticFile('img/logo.png'),
  lantern: staticFile('img/thumb-light-bronze-coach-pendant.jpg'), slat: staticFile('img/thumb-wood-slat.jpg'),
  cedar: staticFile('img/thumb-cedar-garage.jpg'),
};
export const SCHEMES: { id: string; name: string }[] = [
  { id: 'riviera', name: 'Riviera Tuxedo' }, { id: 'euro', name: 'Euro-Industrial Estate' },
  { id: 'obsidian', name: 'Obsidian Monolith' }, { id: 'pacificsage', name: 'Pacific Sage Estate' },
  { id: 'ibiza', name: 'Ibiza Luxury Villa' }, { id: 'admiral', name: 'Newport Admiral' },
  { id: 'marinelayer', name: 'Marine Layer' }, { id: 'pebblebeach', name: 'Pebble Beach Manor' },
  { id: 'spanish', name: 'Santa Barbara Luxe' }, { id: 'resort', name: 'Beverly Hills Resort' },
  { id: 'organic', name: 'Coastal Organic Compound' },
];
export const schemeImg = (id: string) => staticFile(`schemes/scheme-${id}.jpg`);

// fonts: block every frame until the brand fonts are loaded
const FONTS: [string, string, FontFaceDescriptors][] = [
  ['VF Fraunces', 'fonts/fraunces-latin-wght-normal.woff2', { weight: '100 900', style: 'normal' }],
  ['VF Fraunces', 'fonts/fraunces-latin-wght-italic.woff2', { weight: '100 900', style: 'italic' }],
  ['VF Inter', 'fonts/inter-latin-wght-normal.woff2', { weight: '100 900', style: 'normal' }],
];
export const FontGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [handle] = useState(() => delayRender('brand fonts'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all(FONTS.map(([fam, src, d]) => new FontFace(fam, `url(${staticFile(src)})`, d).load().then((f) => document.fonts.add(f))))
      .then(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready ? <>{children}</> : null;
};

// navy stage with the gold hairline frame
export const Stage: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg }) => (
  <AbsoluteFill style={{ background: bg ?? `radial-gradient(120% 90% at 50% 30%, #232a63 0%, ${C.navy} 45%, ${C.deep} 100%)`, color: C.cream, fontFamily: SANS, overflow: 'hidden' }}>
    {children}
    <div style={{ position: 'absolute', inset: 30, border: '1.5px solid rgba(201,169,97,.22)', borderRadius: 8, pointerEvents: 'none' }} />
  </AbsoluteFill>
);

export const ClientCard: React.FC<{ style?: React.CSSProperties; size?: number }> = ({ style, size = 96 }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 20, ...style }}>
    <Img src={IMG.avatar} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: `3px solid ${C.goldB}`, boxShadow: '0 8px 24px rgba(0,0,0,.45)' }} />
    <div>
      <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: size * 0.38, lineHeight: 1.1 }}>The Gallagher Family</div>
      <div style={{ fontSize: size * 0.2, letterSpacing: '.16em', textTransform: 'uppercase', color: C.goldB, marginTop: 6, fontWeight: 600 }}>Pelican Hill, Newport Beach</div>
    </div>
  </div>
);

export const Tag: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <div style={{ position: 'absolute', left: 18, bottom: 18, padding: '9px 14px', borderRadius: 6, background: 'rgba(12,15,40,.72)', color: 'rgba(245,239,226,.92)', fontSize: 21, letterSpacing: '.03em', ...style }}>{TAG}</div>
);

export const Chip: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; gold?: boolean }> = ({ children, style, gold }) => (
  <div style={{ position: 'absolute', padding: '10px 20px', borderRadius: 999, background: 'rgba(18,22,58,.8)', border: `1.5px solid ${gold ? C.goldB : 'rgba(201,169,97,.6)'}`, color: gold ? C.goldB : C.cream, fontSize: 22, fontWeight: 700, letterSpacing: '.24em', textTransform: 'uppercase', ...style }}>{children}</div>
);

export const Eyebrow: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '.26em', textTransform: 'uppercase', color: C.goldB, ...style }}>{children}</div>
);

// paint can seen from above, tinted with the real color
export const PaintCan: React.FC<{ color: string; size: number; style?: React.CSSProperties }> = ({ color, size, style }) => (
  <div style={{ position: 'relative', width: size, height: size, flex: 'none', borderRadius: '50%', boxShadow: '0 6px 18px rgba(0,0,0,.45)', ...style }}>
    <Img src={IMG.can} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
    <div style={{ position: 'absolute', left: '9.5%', right: '10.5%', top: '10%', bottom: '9%', borderRadius: '50%', background: color, mixBlendMode: 'multiply', opacity: 0.92 }} />
    <div style={{ position: 'absolute', left: '9.5%', right: '10.5%', top: '10%', bottom: '9%', borderRadius: '50%', background: color, mixBlendMode: 'soft-light', opacity: 0.55 }} />
  </div>
);

// cover-fit photo with a horizontal pan (pan 0..1 = left..right edge of the crop)
export const Photo: React.FC<{ src: string; w: number; h: number; pan?: number; zoom?: number; style?: React.CSSProperties }> = ({ src, w, h, pan = 0.5, zoom = 1, style }) => {
  const ar = 1600 / 893;
  const ih = Math.max(h, w / ar) * zoom; const iw = ih * ar;
  const x = -(iw - w) * pan; const y = -(ih - h) / 2;
  return <Img src={src} style={{ position: 'absolute', left: x, top: y, width: iw, height: ih, maxWidth: 'none', ...style }} />;
};

export type Sfx = { from: number; src: string; volume?: number; dur?: number };
export const SfxTrack: React.FC<{ list: Sfx[] }> = ({ list }) => (
  <>
    {list.map((s, i) => (
      <Sequence key={i} from={s.from} durationInFrames={s.dur ?? 150} layout="none">
        <Audio src={staticFile(`audio/${s.src}.mp3`)} volume={(f) => {
          const v = s.volume ?? 0.5; const d = s.dur ?? 150;
          return f > d - 10 ? v * Math.max(0, (d - f) / 10) : v;
        }} />
      </Sequence>
    ))}
  </>
);

// beat wrapper: quick crossfade in
export const Beat: React.FC<{ from: number; dur: number; children: React.ReactNode; fadeIn?: number }> = ({ from, dur, children, fadeIn = 0 }) => (
  <Sequence from={from} durationInFrames={dur}><FadeIn n={fadeIn}>{children}</FadeIn></Sequence>
);
const FadeIn: React.FC<{ n: number; children: React.ReactNode }> = ({ n, children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: n ? seg(f, 0, n) : 1 }}>{children}</AbsoluteFill>;
};

// blur-slide words (typography/blur-slide)
export const BlurWords: React.FC<{ text: string; t: number; t0: number; t1: number; dy?: number; blur?: number; style?: React.CSSProperties; wordStyle?: (i: number) => React.CSSProperties }> =
  ({ text, t, t0, t1, dy = 46, blur = 12, style, wordStyle }) => {
    const words = text.split(' ');
    const tl = seg(t, t0, t1);
    const gap = words.length > 1 ? (1 - 0.32) / (words.length - 1) : 0;
    return (
      <div style={style}>
        {words.map((w, i) => {
          const p = seg(tl, i * gap, i * gap + 0.32, E.outCubic);
          return (
            <span key={i} style={{ display: 'inline-block', opacity: p, transform: `translateY(${lerp(p, dy, 0)}px)`, filter: `blur(${(1 - p) * blur}px)`, marginRight: '0.26em', ...(wordStyle?.(i) ?? {}) }}>{w}</span>
          );
        })}
      </div>
    );
  };

// ui-entrance/list-reveal, laid out like the opt-in page: subheadline over fascination bullets, then the offer
export const OptinList: React.FC<{ dur: number; head: React.ReactNode; rest: string; bullets: string[]; marker?: 'num' | 'check'; cta?: string; eyebrow?: string }> = ({ dur, head, rest, bullets, marker = 'num', cta, eyebrow }) => {
  const f = useCurrentFrame(); const t = f / dur;
  const hi = seg(f, 0, 16, E.outCubic);
  const ri = seg(f, 10, 28, E.outCubic);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 60, top: 110, width: 960, height: 400, borderRadius: 18, overflow: 'hidden', border: '1.5px solid rgba(201,169,97,.5)' }}>
        <Photo src={IMG.after} w={960} h={400} zoom={lerp(t, 1.04, 1.1)} />
        <Chip gold style={{ left: 22, top: 22 }}>After</Chip>
        <Tag />
      </div>
      <div style={{ position: 'absolute', left: 60, top: 548, width: 960, display: 'flex', flexDirection: 'column' }}>
        <div style={{ paddingLeft: 24, paddingRight: 24, opacity: hi, transform: `translateY(${(1 - hi) * 22}px)` }}>
          {eyebrow && <Eyebrow style={{ marginBottom: 12, fontSize: 23 }}>{eyebrow}</Eyebrow>}
          <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 60, lineHeight: 1.1, textWrap: 'balance' } as React.CSSProperties}>{head}</div>
        </div>
        <div style={{ paddingLeft: 24, paddingRight: 24, marginTop: 14, fontSize: 34, lineHeight: 1.3, color: 'rgba(245,239,226,.9)', opacity: ri, transform: `translateY(${(1 - ri) * 18}px)`, textWrap: 'pretty' } as React.CSSProperties}>{rest}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 30 }}>
          {bullets.map((b, i) => {
            const c = 34 + i * 16;
            const p = seg(f, c, c + 16, E.outBack);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '18px 26px', borderRadius: 14, background: 'rgba(18,22,58,.92)', border: '1.5px solid rgba(201,169,97,.45)', fontSize: 33, lineHeight: 1.24, opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 26}px) scale(${0.84 + Math.min(1.04, p) * 0.16})`, transformOrigin: '50% 50%' }}>
                <div style={{ flex: 'none', width: 46, height: 46, borderRadius: '50%', background: C.goldB, color: C.navy, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 23 }}>{marker === 'num' ? i + 1 : '✓'}</div>
                <div style={{ textWrap: 'pretty' } as React.CSSProperties}>{b}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 90, width: 900, top: 1468, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
        {cta && <div style={{ fontSize: 31, lineHeight: 1.25, color: C.cream, opacity: seg(f, 110, 124), textWrap: 'balance' } as React.CSSProperties}>{cta}</div>}
        <div style={{ fontSize: 30, letterSpacing: '.06em', color: C.goldB, opacity: seg(f, 116, 130) }}>VIP Home Painting · {PHONE}</div>
      </div>
    </AbsoluteFill>
  );
};
