#!/usr/bin/env node
/* ============================================================
   VIP Home Painting — community landing page generator
   Usage:  node generator/generate.js
   Reads:  generator/communities.json + generator/page.css
   Writes: irvine/<slug>/index.html  (one per community)
           sitemap.xml, robots.txt   (repo root)

   Each page shares the base sales page's design system and hero
   style, but rotates the order of its five body modules so no
   two community pages have the same sequential layout.
   ============================================================ */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, 'communities.json'), 'utf8'));
const CSS = fs.readFileSync(path.join(__dirname, 'page.css'), 'utf8');
const CFG = DATA.config;

/* ============================================================
   BUILD-TIME EXTRACTION from the base OC sales page.
   The interactive Custom Visualization section (No. 01), its CSS
   and its JS engine are lifted verbatim from
   orange-county-sales-page/index.html at every build, with asset
   paths rewritten — the OC page stays the single source of truth.
   ============================================================ */
const BASE_PAGE = fs.readFileSync(path.join(ROOT, 'orange-county-sales-page', 'index.html'), 'utf8');

function sliceBetween(src, startMarker, endMarker, label, includeEnd = false) {
  const s = src.indexOf(startMarker);
  if (s === -1) throw new Error(`extraction failed: start marker not found for ${label}`);
  const e = src.indexOf(endMarker, s + startMarker.length);
  if (e === -1) throw new Error(`extraction failed: end marker not found for ${label}`);
  return src.slice(s, includeEnd ? e + endMarker.length : e);
}

function rewriteAssetPaths(text) {
  return text
    .replace(/url\('assets\//g, `url('${CFG.assetBase}/assets/`)
    /* <img src> too, not just CSS url(). An extracted block can carry real
       <img> tags -- the brush between the visualiser steps does -- and
       without this they resolve against the city page and 404 on Pages
       while looking perfect locally. verify-site.js caught exactly that. */
    .replace(/src="assets\//g, `src="${CFG.assetBase}/assets/`)
    .replace(/url\('video\//g, `url('${CFG.assetBase}/video/`)
    .replace(/url\('viz-photos\//g, `url('${CFG.assetBase}/viz-photos/`)
    /* Step Five's "what you get back" pair is real <img> tags (2026-10-24) —
       the same 404 the brush had, one folder over. */
    .replace(/src="viz-photos\//g, `src="${CFG.assetBase}/viz-photos/`)
    .replace(/const DIR = 'viz-photos\/';/, `const DIR = '${CFG.assetBase}/viz-photos/';`)
    .replace(/bImg\.src = 'viz-photos\//, `bImg.src = '${CFG.assetBase}/viz-photos/`);
}

/* Main design-system + viz CSS (2nd <style> block of the base page) */
const firstStyleClose = BASE_PAGE.indexOf('</style>');
const BASE_CSS = rewriteAssetPaths(
  sliceBetween(BASE_PAGE.slice(firstStyleClose), '<style>', '</style>', 'base main CSS')
    .replace('<style>', '')
);
/* FAQ + service-area CSS (3rd <style> block, inside <body>) */
const FAQ_CSS = rewriteAssetPaths(
  sliceBetween(BASE_PAGE, '    .areas-head {', '  </style>', 'FAQ CSS')
);
/* The interactive viz section markup */
const VIZ_HTML = rewriteAssetPaths(
  /* Matches the opening tag without its attribute list: the section carries
     `data-story` for verify-site.js check 12, and an exact-string marker
     breaks the moment anyone adds an attribute. */
  sliceBetween(BASE_PAGE, '<section class="viz" id="viz"', '</section>', 'viz section HTML', true)
);
/* The full page script (viz engine + sliders; hero-video code is
   internally guarded and no-ops on pages without #heroVideo) */
const VIZ_JS = (() => {
  const anchor = BASE_PAGE.indexOf('/* ============ B/A SLIDER ============ */');
  if (anchor === -1) throw new Error('extraction failed: viz JS anchor not found');
  const s = BASE_PAGE.lastIndexOf('<script>', anchor);
  const e = BASE_PAGE.indexOf('</script>', anchor);
  if (s === -1 || e === -1) throw new Error('extraction failed: viz JS script tags not found');
  return rewriteAssetPaths(BASE_PAGE.slice(s, e + '</script>'.length));
})();


/* The hero reel + Step Five script. Lifted separately from VIZ_JS because
   HOA, service and article pages carry the hero reel but no visualizer —
   and reel markup without its script renders as an empty navy box. */
const REEL_JS = rewriteAssetPaths(
  sliceBetween(BASE_PAGE, '<!-- REEL:START', '<!-- REEL:END -->', 'reel script', true)
    .replace(/^[\s\S]*?-->\s*/, '')
);

/* Staging builds must not be indexed — see communities.json config.staging.
   Crawlable but noindex on purpose: blocking in robots.txt would stop Google
   reading the noindex, and a URL linked from elsewhere could still land in
   the index. */
const ROBOTS_META = CFG.staging
  ? 'noindex, nofollow'
  : 'index, follow, max-snippet:-1, max-image-preview:large';

const MODULE_KEYS = ['portfolio', 'specs', 'colorGuide', 'process', 'problemSolution'];

/* Core Sherwin-Williams palette shown on every page (swatch hexes are
   on-screen approximations of the official colors). */
const CORE_COLORS = [
  { name: 'Alabaster', code: 'SW 7008', hex: '#EDEAE0',
    note: 'The definitive luxury white — soft, warm, and the most-requested estate body color across Orange County.' },
  { name: 'Chatura Gray', code: 'SW 9169', hex: '#8A857D',
    note: 'A grounded warm gray for bodies and garage doors that holds its color in bright Southern California light.' },
  { name: 'Iron Ore', code: 'SW 7069', hex: '#434341',
    note: 'The modern deep charcoal — front doors, shutters, ironwork, and full accent volumes.' }
];

/* Portfolio imagery — same royalty-free set the base sales page uses. */
const PORTFOLIO_IMGS = [
  'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600&auto=format&fit=crop&q=80'
];

const SVG_PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
const SVG_STAR = '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
/* Warranty mark. Replaces assets/badges/badge-warranty.png, whose pixels read
   "OUR INSANE 1-YEAR WARRANTY" — wrong length (config.warranty is 2 years) and a
   hype word. The label beside it reads config.warranty. verify-site check 11. */
const SVG_SHIELD = '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>';
const SVG_CLOCK = '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';

const MODULE_META = {
  portfolio:       { id: 'portfolio', nav: 'Portfolio' },
  specs:           { id: 'specs', nav: 'Specifications' },
  colorGuide:      { id: 'colors', nav: 'Color Guide' },
  process:         { id: 'process', nav: 'Process' },
  problemSolution: { id: 'fit', nav: 'Why VIP' }
};

/* Section background per position (1-based), so alternation stays
   editorial regardless of which module lands where. The capsule above
   is cream; the quote section below is white; footer is deep navy. */
const POSITION_BG = ['cream-deep', '', 'cream', '', 'navy'];

/* The published rate, as structured data.

   The pages have stated "starts at $4.75 per square foot of paintable surface"
   in copy since launch, and it appeared nowhere in the schema -- so the one
   number a buyer actually searches for was invisible to the engines that answer
   "exterior painting cost per square foot", which 00-SUMMARY.md Finding 5 lists
   as a live commercial-investigation query. Competitors on page one publish no
   number at all; publishing one and then hiding it from machines was the worst
   of both.

   minPrice, never price: it is a FLOOR, not a rate card. Writing it as `price`
   would assert a fixed cost per square foot and break the same rule the copy
   follows -- "starts at", never "averages" (CLAUDE.md). unitCode FTK is the
   UN/CEFACT code for square foot; unitText carries the qualifier that matters
   locally, since the denominator is PAINTABLE surface and not home square
   footage, and conflating those two is how a quote comes in wrong. */
const rateOffer = () => ({
  '@type': 'Offer',
  priceCurrency: CFG.startingRateCurrency,
  availability: 'https://schema.org/InStock',
  priceSpecification: {
    '@type': 'UnitPriceSpecification',
    minPrice: CFG.startingRate,
    priceCurrency: CFG.startingRateCurrency,
    unitText: CFG.startingRateUnit,
    unitCode: 'FTK',
    referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'FTK' }
  }
});


/* A community belongs to whichever city its record names. This used to be
   the literal string 'Irvine' in a dozen places, which is how four Anaheim
   pages ended up claiming they were in Irvine — in the visible copy, the
   geo meta, the schema areaServed and the breadcrumb. */
/* "a Irvine Project" / "a Altair Project" read as typos. */
const AN = (s) => (/^[aeiou]/i.test(String(s)) ? 'an ' : 'a ') + s;

const cityOf = (c) => {
  const slug = c.city || CFG.outputDir;
  const rec = (CITIES.cities || []).find(x => x.slug === slug) || {};
  return { slug, name: rec.name || slug.replace(/\b\w/g, s => s.toUpperCase()) };
};

function ctaButton(label, sub) {
  return `<a href="${CFG.phoneHref}" class="btn-gold"><span class="col-2"><span>${label}</span><span class="sub">${sub}</span></span></a>`;
}

/* The selection reel that sits in the middle of every hero, where the play
   button used to be. The commercial's job was to prove the deliberation —
   that the client saw the house in every color and only then chose — and a
   two-state before/after cannot carry that. This dissolves through four
   candidate palettes and wipes to the fifth.

   The palettes, their names and their Sherwin-Williams pairings are the same
   five the county page shows, kept in one place so the hero and the county
   band can never drift apart. Paths take the page's asset base, so articles
   three levels deep resolve correctly. */
/* [id, name, SW citation, body, trim, accent, chosen]
   Colours are cited "Name SW 0000" per context/BRAND-VOICE.md, and every
   scheme carries three hexes because a colour is shown as paint cans, never
   as a flat chip. verify-site.js check 11 enforces both. */
const REEL_PALETTES = [
  ['riviera', 'Riviera Tuxedo',           'Snowbound SW 7004 &middot; Black Magic SW 6991',    '#EDEAE4', '#2A2A2C', '#3B3B3E', 0],
  ['euro',    'Euro-Industrial Estate',   'Peppercorn SW 7674 &middot; Cityscape SW 7067',     '#5E5A57', '#9A9C98', '#7E8285', 0],
  ['admiral', 'Newport Admiral',          'Repose Gray SW 7015 &middot; Pure White SW 7005',   '#C9C6C0', '#F0EFE9', '#2F2F30', 0],
  ['organic', 'Coastal Organic Compound', 'Alabaster SW 7008 &middot; Urbane Bronze SW 7048',  '#EDE8DC', '#54504A', '#9C7B53', 1]
];
/* The four Fabian picked for the hero, and they end on the one the
   Gallaghers actually chose — Coastal Organic Compound. The reel walks the
   candidates and lands on the decision, so beat 2 ("they loved it") fires
   exactly as the chosen scheme arrives, and the plate rests on the house as
   it was masked and painted.

   NOTE: the repo previously flagged Santa Barbara Luxe as the chosen
   direction. Fabian corrected that — this is the one that went on the
   house. Changed on his word as the owner, not inferred. */

function heroReel(A) {
  const layers = REEL_PALETTES.map(([id, nm, co, sw, trim, accent, chosen]) =>
    `          <div class="hr-cand${chosen ? ' final' : ''}" data-nm="${nm}" data-co="${co}" data-sw="${sw}" data-trim="${trim}" data-accent="${accent}"${chosen ? ' data-chosen="1"' : ''} style="background-image:url('${A}/viz-photos/scheme-${id}.jpg')"></div>`
  ).join('\n');
  return `
      <figure class="hr-inset">
        <div class="hr-plate" id="hrPlate" data-hold="1100" data-dur="2600">
          <div class="hr-before" id="hrBefore" style="background-image:url('${A}/viz-photos/base.webp')"></div>
${layers}
          <div class="hr-grab" id="hrGrab"></div>
          <div class="hr-seam" id="hrSeam">
            <span class="hr-knob">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
                   stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6"/>
                <polyline points="9 18 15 12 9 6" transform="translate(12 0)"/>
              </svg>
            </span>
          </div>
          <span class="hr-side hr-side-b">Before</span>
          <span class="hr-side hr-side-a">After</span>
          <span class="hr-stamp">The direction they chose</span>
          <div class="hr-nameplate">
            <span class="paint-cans" id="hrSw"></span>
            <span class="txt"><span class="nm" id="hrNm"></span><span class="co" id="hrCo"></span></span>
          </div>
          <span class="hr-counter" id="hrCt"></span>
        </div>
        <div class="hr-tray">
          <span class="hr-tray-label">They saw</span>
          <span class="hr-thumbs" id="hrThumbs"></span>
          <button class="hr-tray-cta" type="button" id="hrReplay">Discover</button>
        </div>
      </figure>`;
}

/* ---------------- STORY HERO ----------------
   The cinematic hero from the OC page: film background, storytelling
   headline, avatar pill, play gate. Renders only when a story AND a
   YouTube id both exist — otherwise the page falls back to the static
   poster hero. Drop in the Irvine film and this activates itself.

   Uses the YouTube facade rather than a raw iframe: the poster shows
   instantly, the player only loads on click, so an unwatched film costs
   nothing in page weight. */

function heroStory(story, name, A) {
  /* The STORY is what makes this hero — the film is an upgrade, not a
     requirement. Renders on a headline alone; the play gate appears later
     when a youtube_id is added. */
  if (!story || !story.headline) return null;
  const poster = story.thumbnail_url
    || (story.youtube_id ? `https://i.ytimg.com/vi/${story.youtube_id}/maxresdefault.jpg` : `${A}/video/hero-poster.jpg`);
  const avatar = story.avatar_photo
    ? `<img src="${A}/${story.avatar_photo}" alt="${esc(story.client_name || '')}"/>`
    : esc(story.initials || '');
  return `
  <section class="hero hero-cinema hero-story" id="hero">
    <div class="hero-photo" style="background-image:url('${poster}');"></div>
    <div class="hero-scrim"></div>
    <div class="hero-goldframe" aria-hidden="true"></div>

    <div class="hero-stack">
      <div class="hero-fleuron" aria-hidden="true">&#10087;</div>
      <div class="eyebrow eyebrow-ruled">${esc(story.eyebrow || `${name} Luxury Home Painting`)}</div>
      <h1 class="ttl-hero">${story.headline}</h1>
      <div class="hero-kicker eyebrow-ruled">${esc(story.kicker || 'With Custom Color Consultation')}</div>

      ${story.client_name ? `<div class="pill-wrap">
        <div class="avatar-pill"><div class="ph">${avatar}</div>
          <div><div class="name">${esc(story.client_name)}</div>
          <div class="sub-line">${esc(story.client_location || '')}</div></div></div>
      </div>` : ''}

${heroReel(A)}

      <div class="hero-cta-wrap">
        ${ctaButton('Claim Complimentary Color Consultation', 'Irresistible Painting Estimates Included')}
        ${story.note ? `<p class="hero-note">${esc(story.note)}</p>` : ''}
      </div>
    </div>

    <div class="hero-strip">
      <div class="cell">
        <img class="strip-badge" src="${A}/assets/badges/badge-color-schemes.png" alt="Custom Color Schemes badge"/>
        <div class="lb">Custom Visualization</div><div class="sb">See it before we paint</div></div>
      <div class="cell">
        ${SVG_SHIELD}
        <div class="lb">${CFG.warranty}</div><div class="sb">No questions asked</div></div>
      <div class="cell">${SVG_STAR}<div class="lb">Licensed &amp; Insured</div><div class="sb">Bonded in California</div></div>
      <div class="cell">${SVG_CLOCK}<div class="lb">${esc(story.days ? `${story.days}-Day Transformations` : '5-Day Transformations')}</div>
        <div class="sb">Concierge scheduling</div></div>
    </div>
  </section>`;
}

/* ---------------- MODULES ---------------- */

/* CASE STUDY — the OC page's storytelling shape: avatar pill, tag,
   headline, before/after slider, drop-cap story, Reason/Strategy/Mood.
   Renders only when a real story exists. Never invent one. */
function modCaseStudy(c, no, bg) {
  const cs = (c.case_studies || []).filter(s => s && s.headline && s.story);
  if (!cs.length) return '';
  const cards = cs.map(s => `
      <article class="case-card">
        ${s.client_name ? `<div class="pill-wrap"><div class="avatar-pill"><div class="ph">${esc(s.initials || '')}</div>
          <div><div class="name">${esc(s.client_name)}</div><div class="sub-line">${esc(s.client_location || '')}</div></div></div></div>` : ''}
        <div style="text-align:center;"><div class="case-tag">${esc(s.tag || 'Home Exterior Painting')}</div></div>
        <h3 class="case-head">${esc(s.headline)}</h3>
        <div class="ba-frame" role="img" aria-label="Before and after photos: ${esc(s.caption || s.headline)}">
          ${s.caption ? `<div class="ba-cap">${esc(s.caption)}</div>` : ''}
          <div class="ba-img before" style="background-image: url('${s.before_photo}')"></div>
          <div class="ba-img after"  style="background-image: url('${s.after_photo}')"></div>
          <div class="ba-rail"><div class="ba-handle"><span class="pin top"></span><span class="pin bot"></span>
            <div class="knob"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/><polyline points="9 18 15 12 9 6" transform="translate(12 0)"/></svg></div></div></div>
          <div class="ba-label l">Before</div>
          <div class="ba-label r">After</div>
        </div>
        <p class="drop">${esc(s.story)}</p>
        ${(s.reason || s.strategy || s.mood) ? `<ul class="case-detail-list">
          ${s.reason ? `<li><div class="lbl">Reason</div><div class="val">${esc(s.reason)}</div></li>` : ''}
          ${s.strategy ? `<li><div class="lbl">Strategy</div><div class="val">${esc(s.strategy)}</div></li>` : ''}
          ${s.mood ? `<li><div class="lbl">Mood</div><div class="val">${esc(s.mood)}</div></li>` : ''}
        </ul>` : ''}
        ${s.is_representative ? '<p class="sp-note">Representative project.</p>' : ''}
        ${ctaButton('Claim Complimentary Color Consultation', 'Irresistible Estimates Included')}
      </article>`).join('');
  return `
  <section class="navy" id="work">
    <div class="sec-head">
      <div class="eyebrow">${esc(c.name)} Home Painting Projects</div>
      <h2 class="ttl">Transforming ${esc(c.name)} Homes With <span class="accent">Precision &amp; Care</span></h2>
    </div>
    <div class="cases-grid">${cards}
    </div>
  </section>`;
}


function modPortfolio(c, no, bg) {
  /* Irvine records carry {eyebrow, title, body}; Anaheim carries {intro}.
     Rendering the missing keys printed the literal word "undefined" on all
     four Anaheim community pages — including as an <h2>. */
  const p = c.portfolio || {};
  const imgs = PORTFOLIO_IMGS.map(u => `<div style="background-image:url('${u}')"></div>`).join('\n          ');
  return `
  <section class="${bg}" id="portfolio">
    <div class="split-grid">
      <div>
        ${p.eyebrow ? `<div class="eyebrow">${p.eyebrow}</div>` : ''}
        <h2 class="ttl">${p.title || `Our Work in <span class="accent">${c.name}</span>`}</h2>
        ${p.body || p.intro ? `<p class="body">${p.body || p.intro}</p>` : ''}
        <ul class="checks-row">
          <li>Graco &amp; Titan professional airless spray application</li>
          <li>Sherwin-Williams Emerald &amp; Duration coating systems</li>
          <li>${c.cabinetLine}</li>
          <li>${CFG.warranty} · Licensed, Bonded &amp; Insured</li>
        </ul>
        ${ctaButton('Claim Complimentary Color Consultation', `${c.name} estimates, itemized line by line`)}
      </div>
      <div class="photo-grid">
          ${imgs}
      </div>
    </div>
  </section>`;
}

function modSpecs(c, no, bg) {
  return `
  <section class="${bg}" id="specs">
    <div class="sec-head">
      <div class="eyebrow">Materials &amp; Method</div>
      <h2 class="ttl">The ${c.name} <span class="accent">Specification</span></h2>
      <p class="lead">No mystery products, no shortcuts. This is the exact system we bring to every ${c.name} project — in writing, on every itemized estimate.</p>
    </div>
    <div class="spec-table">
      <div class="st-head"><span class="t">Estate Painting Specification</span><span class="n">Prepared for ${c.name}, ${cityOf(c).name}</span></div>
      <div class="st-row"><span class="st-k">Surface Preparation</span><span class="st-v">Pressure wash, scrape and sand failing edges, <b>stucco crack and patch repair floated to match the existing texture</b>, and spot-priming with bonding primer — the finish is only as good as what's under it.</span></div>
      <div class="st-row"><span class="st-k">Coating System</span><span class="st-v"><b>Sherwin-Williams Emerald and Duration</b> exterior acrylics for bodies and fascias; Emerald urethane trim enamel for doors, trim, and cabinetry. Two coats at the full thickness the manufacturer specifies, never over-thinned.</span></div>
      <div class="st-row"><span class="st-k">Application</span><span class="st-v"><b>Graco and Titan professional airless spray rigs</b>, back-rolled on stucco to drive coating into the texture, with hand-cut lines at every color transition.</span></div>
      <div class="st-row"><span class="st-k">Site Protection</span><span class="st-v">Full masking and containment for ${c.context.settingNote || c.name} — landscaping wrapped, hardscape covered, wind-checked spray scheduling, clean site every evening.</span></div>
      <div class="st-row"><span class="st-k">Transparency</span><span class="st-v">Every proposal is <b>itemized line by line</b> — prep, primer, coating, trim, and accents priced separately. No lump sums, no hidden charges.</span></div>
      <div class="st-row"><span class="st-k">Warranty</span><span class="st-v"><b>${CFG.warranty} on labor and materials</b>, no questions asked. Licensed, Bonded &amp; Insured in the State of California.</span></div>
    </div>
  </section>`;
}

function modColorGuide(c, no, bg) {
  const cards = [...CORE_COLORS, ...c.extraColors].map(col => `
      <div class="swatch-card">
        <div class="swatch-chip" style="background:${col.hex};"></div>
        <div class="swatch-body">
          <div class="swatch-name">${col.name}</div>
          <div class="swatch-code">Sherwin-Williams · ${col.code}</div>
          <p class="swatch-note">${col.note}</p>
        </div>
      </div>`).join('');
  return `
  <section class="${bg}" id="colors">
    <div class="sec-head">
      <div class="eyebrow">The Designer Color Guide</div>
      <h2 class="ttl">A Palette Built For <span class="accent">${c.name}</span></h2>
      ${c.context.archNote ? `<p class="lead">${c.context.archNote}</p>` : ''}
    </div>
    <div class="swatch-grid">${cards}
    </div>
    <div class="sec-head" style="margin:44px auto 0;">
      <p class="lead" style="font-family:var(--font-serif); font-style:italic; font-size:16.5px;">Every palette is test-rendered on <b>your own home</b> through our complimentary Custom Visualization Service — you approve a color you've already seen, not a paper swatch.</p>
    </div>
  </section>`;
}

function modProcess(c, no, bg) {
  const steps = [
    ['Private Color Consultation', 'A 30-minute in-home consultation, then our design team renders your ' + c.name + ' home in each candidate palette through our complimentary <em>Custom Visualization Service</em> — before anything is scheduled.'],
    ['Design Review, Handled', 'We prepare the complete color submission package for ' + c.context.hoaNote + ' — swatches, product data sheets, and a callout for each side of the house — so approval never stalls your project.'],
    ['Estate-Grade Preparation', 'Pressure wash, stucco repair floated to match texture, sanding, and bonding primer. Landscaping and hardscape are masked and wrapped before a single gallon is opened.'],
    ['Precision Spray Application', 'Sherwin-Williams Emerald applied with Graco and Titan airless equipment at the full thickness the manufacturer specifies, back-rolled on stucco, with hand-cut lines at every transition.'],
    ['Founder’s Walkthrough &amp; Warranty', `Raking-light inspection of every side of the house, touch-ups before you ask, and a signed walkthrough — backed by our ${CFG.warranty}, no questions asked.`]
  ];
  const rows = steps.map((s, i) => `
      <div class="glove-step">
        <div class="glove-num">${i + 1}</div>
        <div>
          <h3 class="glove-title">${s[0]}</h3>
          <p class="glove-desc">${s[1]}</p>
        </div>
      </div>`).join('');
  return `
  <section class="${bg}" id="process">
    <div class="sec-head">
      <div class="eyebrow">The White-Glove Process</div>
      <h2 class="ttl">How ${AN(c.name)} Project <span class="accent">Actually Runs</span></h2>
    </div>
    <div class="glove-steps">${rows}
    </div>
  </section>`;
}

function modProblemSolution(c, no, bg) {
  /* Two data shapes reached production: Irvine records use {p, s} and Anaheim
     records use {problem, solution}. Reading only {p, s} printed the literal
     word "undefined" into six cards on every Anaheim community page. Accept
     both, and drop any pair that is missing a half rather than render it. */
  const cards = (c.problems || [])
    .map(ps => ({ p: ps.p || ps.problem, s: ps.s || ps.solution }))
    .filter(ps => ps.p && ps.s)
    .map(ps => `
      <div class="ps-card">
        <div class="ps-lbl problem">The Problem</div>
        <p class="ps-p">${ps.p}</p>
        <div class="ps-divider"></div>
        <div class="ps-lbl solution">The VIP Solution</div>
        <p class="ps-s">${ps.s}</p>
      </div>`).join('');
  return `
  <section class="${bg}" id="fit">
    <div class="sec-head">
      <div class="eyebrow">Made For ${c.name}</div>
      <h2 class="ttl">${(c.master && c.master.problemSolution && c.master.problemSolution.h2) || 'What Goes Wrong — And How <span class="accent">We Solve It</span>'}</h2>
    </div>
    <div class="ps-grid">${cards}
    </div>
  </section>`;
}

/* ---------------- FIXED SECTIONS (every page) ---------------- */

/* Interactive Custom Visualization — the highlight, lifted from the OC
   page and localized: same copy, community name in the headline. */
function vizSection(c) {
  /* Must track the OC page verbatim. If the copy there changes, the throw below
     fires rather than letting city pages silently lose their localized lede. */
  const BASE_SUB = 'The Gallaghers made four decisions, not one &mdash; color, lighting, texture and the garage door. Each one changed how the last one looked. Make all four on their house, before you make them on yours.';
  /* The localization hook is the question's own middle, not a trailing
     clause -- the city belongs inside the query a homeowner types. */
  const BASE_H2 = 'an Exterior Paint Color Without Guessing?';
  if (!VIZ_HTML.includes(BASE_H2)) throw new Error(`${c.slug}: viz headline marker not found — did the OC page copy change?`);
  let html = VIZ_HTML.replace(
    BASE_H2,
    `an Exterior Paint Color in ${c.name} Without Guessing?`
  );
  /* Unique localized lede above the shared tool, so even the boilerplate
     component sits inside text no other page has. */
  if (!html.includes(BASE_SUB)) throw new Error(`${c.slug}: viz sub-headline marker not found — did the OC page copy change?`);
  html = html.replace(BASE_SUB, `${c.vizIntro}</p>\n      <p class="viz-lede-cta">${BASE_SUB}`);
  return html;
}

/* Google Maps / local-pack section: embedded community map + NAP block
   + links to the Google Business Profile. */
function mapSection(c, no) {
  const q = encodeURIComponent(`${c.name}, ${cityOf(c).name}, CA`);
  const allNames = DATA.communities.map(o => o.name).join(' · ');
  return `
  <section id="map">
    <div class="sec-head">
      <div class="eyebrow">Service Area · Find Us On Google</div>
      <h2 class="ttl">Proudly Serving <span class="accent">${c.name}</span>, ${cityOf(c).name}</h2>
      <p class="lead">VIP Home Painting is a service-area painting company covering every village of ${cityOf(c).name}. Save our Google profile, read our reviews, and see recent project photos before your consultation.</p>
    </div>
    <div class="map-grid">
      <div class="map-embed">
        <iframe title="Map of ${c.name}, ${cityOf(c).name}, CA — VIP Home Painting service area" src="https://www.google.com/maps?q=${q}&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
      </div>
      <div class="nap-card">
        <div class="nap-name">VIP Home Painting</div>
        <div class="nap-line" style="font-family:var(--font-serif); font-style:italic; color:var(--gold-deep);">Luxury Residential Painting · ${c.name}, ${cityOf(c).name}, CA</div>
        <div class="nap-line"><b>Phone:</b> <a href="${CFG.phoneHref}">${CFG.phone}</a></div>
        <div class="nap-line"><b>Email:</b> <a href="mailto:${CFG.email}">${CFG.email}</a></div>
        <div class="nap-line"><b>Hours:</b> Mon–Fri 8am–6pm · Sat 9am–3pm</div>
        <div class="nap-line"><b>Service Area:</b> ${allNames} &amp; all ${cityOf(c).name} villages</div>
        <div class="nap-btns">
          <a class="btn-gold" href="${CFG.gbpUrl}" target="_blank" rel="noopener">See Us On Google</a>
          <a class="nap-ghost" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(`VIP Home Painting ${cityOf(c).name} CA`)}" target="_blank" rel="noopener">Open Google Maps</a>
        </div>
      </div>
    </div>
  </section>`;
}

/* Community FAQ — visible content matches the FAQPage JSON-LD exactly. */
function faqSection(c, no) {
  const items = c.faqs.map((f, i) => `
      <details class="faq-item"${i === 0 ? ' open' : ''}>
        <summary class="faq-q">${f.q}<span class="pm">+</span></summary>
        <div class="faq-a">${f.a.replace('(949) 418-6461', `<a href="${CFG.phoneHref}">(949) 418-6461</a>`)}</div>
      </details>`).join('');
  return `
  <section class="cream" id="faq">
    <div class="faq-head">
      <div class="eyebrow sec-head-eyebrow">Frequently Asked Questions</div>
      <h2 class="ttl">${c.name} Home Painting — <span class="accent">Your Questions Answered</span></h2>
    </div>
    <div class="faq-list">${items}
    </div>
  </section>`;
}

const MODULE_BUILDERS = {
  caseStudy: modCaseStudy,
  portfolio: modPortfolio,
  specs: modSpecs,
  colorGuide: modColorGuide,
  process: modProcess,
  problemSolution: modProblemSolution
};

/* ---------------- STRUCTURED DATA ---------------- */

function jsonLd(c, url, masterRendered) {
  const business = {
    '@type': 'HousePainter',
    '@id': `${CFG.siteBase}/#business`,
    name: CFG.businessName,
    alternateName: 'VIP Premier Painting',
    description: `VIP Home Painting is the luxury residential painting company serving ${c.name} and the villages of ${cityOf(c).name}, CA — exterior painting, interior painting, and factory-finish kitchen cabinet refinishing using Sherwin-Williams coating systems and professional Graco and Titan airless spray application, backed by a ${CFG.warranty}.`,
    url: `${CFG.siteBase}/`,
    telephone: CFG.phoneE164,
    email: CFG.email,
    priceRange: '$$$',
    /* Service-area business. `address` must be the city VIP actually operates
       from — never the city being marketed to. Claiming an address in a city
       you don't operate from is a fabricated location: a GBP suspension risk
       and a trust problem. The marketed area belongs in `areaServed`.
       Google requires an address on LocalBusiness even for SABs, so we publish
       the real base locality with no street address. */
    address: { '@type': 'PostalAddress', addressLocality: 'Anaheim', addressRegion: 'CA', addressCountry: 'US' },
    hasMap: CFG.gbpUrl,
    /* GeoCircle is the schema.org-sanctioned way to express a service radius
       for a business without a storefront in the area it serves. */
    serviceArea: {
      '@type': 'GeoCircle',
      geoMidpoint: { '@type': 'GeoCoordinates', latitude: c.geo.lat, longitude: c.geo.lng },
      geoRadius: 16000
    },
    areaServed: [
      {
        '@type': 'Place',
        name: `${c.name}, ${cityOf(c).name}, CA`,
        geo: { '@type': 'GeoCoordinates', latitude: c.geo.lat, longitude: c.geo.lng },
        containedInPlace: { '@type': 'City', name: cityOf(c).name, sameAs: `https://en.wikipedia.org/wiki/${cityOf(c).name.replace(/ /g, '_')},_California` }
      },
      { '@type': 'City', name: cityOf(c).name, sameAs: `https://en.wikipedia.org/wiki/${cityOf(c).name.replace(/ /g, '_')},_California` }
    ],
    serviceType: ['Exterior House Painting', 'Interior House Painting', 'Luxury Home Painting', 'Kitchen Cabinet Painting', 'Custom Color Consultation'],
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '18:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '09:00', closes: '15:00' }
    ],
    sameAs: ['https://www.facebook.com/viphomepainting', 'https://www.instagram.com/viphomepainting', 'https://g.page/viphomepainting']
  };
  const service = {
    '@type': 'Service',
    '@id': `${url}#service`,
    name: `Luxury House Painting in ${c.name}, ${cityOf(c).name} CA`,
    serviceType: 'Residential Painting',
    description: c.metaDescription,
    provider: { '@id': `${CFG.siteBase}/#business` },
    areaServed: { '@type': 'Place', name: `${c.name}, ${cityOf(c).name}, CA` },
    offers: rateOffer()
  };
  const webPage = {
    '@type': 'WebPage',
    '@id': url,
    name: c.title,
    url,
    inLanguage: 'en-US',
    about: { '@id': `${CFG.siteBase}/#business` },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.capsule-text'] }
  };
  const faqPage = {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: c.faqs.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    }))
  };
  const breadcrumbs = {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumbs`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'VIP Home Painting — Orange County', item: `${CFG.siteBase}/orange-county-sales-page/` },
      { '@type': 'ListItem', position: 2, name: cityOf(c).name, item: `${CFG.siteBase}/${cityOf(c).slug}/` },
      { '@type': 'ListItem', position: 3, name: c.name, item: url }
    ]
  };
  /* Master-process pages: one Service per trade (exterior carries the
     published floor as an Offer), ImageObjects for the family's before and
     after, a HowTo for the painted-it steps, and speakable reaching the FAQ —
     the passages Copilot and Google AI Mode actually lift (M-06). */
  if (masterRendered) {
    webPage.speakable = { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.capsule-text', '.faq-q', '.faq-a'] };
    webPage.primaryImageOfPage = { '@id': `${url}#after` };
    return JSON.stringify({ '@context': 'https://schema.org', '@graph': [business, ...MASTER.jsonLdExtras(c, url, masterRendered, rateOffer), faqPage, webPage, breadcrumbs] }, null, 2);
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [business, service, faqPage, webPage, breadcrumbs] }, null, 2);
}

/* ---------------- PAGE ---------------- */

function buildPage(c) {
  /* The structured data is built from the record as stored: a layout's
     per-page placeholder scheme never reaches the schema. */
  const schemaRec = MASTER.resolve(c);
  /* Story-layout pages: turn the story block's scheme + additions into the
     chosen scheme and photos the master modules read. */
  if (STORY.isLayout(c)) c = STORY.expand(c);
  /* Master-process pages: fill {tokens} in title, meta, capsule, FAQ etc. */
  c = MASTER.resolve(c);
  /* a community belongs to exactly one city — see communities.json city field */
  const cityDir = c.city || CFG.outputDir;
  const url = `${CFG.siteBase}/${cityDir}/${c.slug}/`;
  const A = CFG.assetBase;

  /* One nav for every page type — four categories, built in site-nav.js. */
  const navLinks = topNav(navCtx(`/${cityDir}/${c.slug}/`, cityDir, A));

  /* A page with a `master` block runs the OC page's story-led process
     (master-modules.js). Every other page renders exactly as before. */
  const master = MASTER.isMaster(c);
  /* A story-layout page (storyLayout B–F) renders its sections in the
     layout's order, visualizer included; see story-layouts.js. */
  const layout = STORY.isLayout(c);
  const rendered = [];
  const modules = layout
    ? STORY.render(c, { CFG, ctaButton, esc, link: linker(`/${cityDir}/${c.slug}/`) }).html
    : c.moduleOrder
    .map((k, i) => {
      const html = MODULE_BUILDERS[k](c, i + 2, POSITION_BG[i % POSITION_BG.length]);
      if (html) rendered.push(k);
      return html;
    })
    .join('\n');

  const otherCommunities = DATA.communities
    .filter(o => o.slug !== c.slug)
    .map(o => `<li><a href="../${o.slug}/">${o.name} Home Painting</a></li>`)
    .join('\n            ');

  const capsuleText = c.capsule.replace(
    'Call (949) 418-6461.',
    `Call <a href="${CFG.phoneHref}" style="color:var(--gold-deep); font-weight:700; text-decoration:none;">${CFG.phone}</a>.`
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600&family=Inter:wght@300;400;500;600;700;800&display=swap">

<!-- ============ PRIMARY SEO META — ${c.name}, ${cityOf(c).name} ============ -->
<title>${c.title}</title>
<meta name="description" content="${c.metaDescription}">
<link rel="canonical" href="${url}">

<!-- Open Graph / answer-engine crawlers -->
<meta property="og:type" content="website">
<meta property="og:title" content="${c.title}">
<meta property="og:description" content="${c.metaDescription}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="VIP Home Painting">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${c.title}">
<meta name="twitter:description" content="${c.metaDescription}">

<!-- Geo / Local -->
<meta name="geo.region" content="US-CA">
<meta name="geo.placename" content="${c.name}, ${cityOf(c).name}, California">
<meta name="robots" content="${ROBOTS_META}">

<!-- ============ STRUCTURED DATA — LocalBusiness + Service + WebPage ============ -->
<script type="application/ld+json">
${jsonLd(layout ? schemaRec : c, url, layout ? schemaBasis(c) : (master ? rendered : null))}
</script>

<style>
/* === Base design system + visualization engine (extracted from the OC page) === */
${BASE_CSS}
/* === FAQ styles (extracted from the OC page) === */
${FAQ_CSS}
/* === Community-page overrides + modules (generator/page.css) === */
${CSS}
${FILM_CSS}${layout ? '\n' + LAYOUT_CSS : ''}
</style>
</head>
<body>
<div class="page">
<a class="skip-link" href="#hero">Skip to content</a>

  <!-- ============ TOP BAR ============ -->
  <header class="topbar">
    <a class="top-logo" href="#hero">
      <img class="logo-brush" src="${A}/assets/logos/logo-brush-navy.png" alt="" width="128" height="294" fetchpriority="high"/>
      <span class="wm">
        <span class="vip"><span>VIP</span> <span>HOME PAINTING</span></span>
        <span class="tag">Visualize it. <b>Love it.</b> Paint it.</span>
      </span>
    </a>
    <nav class="top-nav">
      ${navLinks}
    </nav>
    <a href="${CFG.phoneHref}" class="top-phone">
      ${SVG_PHONE}
      ${CFG.phone}
    </a>
  </header>

  <!-- ============ HERO — unified cinematic style, static image ============ -->
  ${layout ? STORY.hero(c, MASTER.hero(c)) : master ? MASTER.hero(c) : heroStory(c.hero_story, c.name, A) || `<section class="hero hero-cinema" id="hero">
    <div class="hero-photo" style="background-image:url('${A}/video/hero-poster.jpg');"></div>
    <div class="hero-scrim"></div>
    <div class="hero-goldframe" aria-hidden="true"></div>

    <div class="hero-stack">
      <div class="hero-fleuron" aria-hidden="true">&#10087;</div>
      <div class="eyebrow-ruled">${c.heroEyebrow}</div>
      <h1 class="ttl-hero">${c.h1}</h1>
      <div class="hero-kicker eyebrow-ruled">${c.heroKicker}</div>
${heroReel(A)}

      <div class="hero-cta-wrap">
        ${ctaButton('Claim Complimentary Color Consultation', 'Irresistible Painting Estimates Included')}
        <p class="hero-note">See your ${c.name} home in its new palette before a single brushstroke.</p>
      </div>
    </div>

    <div class="hero-strip">
      <div class="cell">
        <img class="strip-badge" src="${A}/assets/badges/badge-color-schemes.png" alt="Custom Color Schemes badge"/>
        <div class="lb">Custom Visualization</div>
        <div class="sb">See it before we paint</div></div>
      <div class="cell">
        ${SVG_SHIELD}
        <div class="lb">${CFG.warranty}</div>
        <div class="sb">No questions asked</div></div>
      <div class="cell">
        ${SVG_STAR}
        <div class="lb">Licensed &amp; Insured</div>
        <div class="sb">Bonded in California</div></div>
      <div class="cell">
        ${SVG_CLOCK}
        <div class="lb">5-Day Transformations</div>
        <div class="sb">Concierge scheduling</div></div>
    </div>
  </section>`}

  <!-- ============ ANSWER CAPSULE — the short answer, up top ============ -->
  <section class="capsule" id="capsule">
    <div class="capsule-card">
      <div class="capsule-kicker">The Short Answer · ${c.name} Home Painting</div>
      <p class="capsule-text">${capsuleText}</p>
    </div>
  </section>

  <!-- ============ No. 01 — INTERACTIVE CUSTOM VISUALIZATION (the highlight) ============ -->
  ${layout ? '' : master ? MASTER.vizAdjust(vizSection(c)) : vizSection(c)}
${modules}
${master ? '' : mapSection(c, c.moduleOrder.length + 2)}
${layout ? STORY.faq(c, faqSection(c, 0)) : faqSection(c, c.moduleOrder.length + 3)}

  <!-- ============ BYLINE + FINAL CTA ============ -->
  ${layout ? STORY.close(c, MASTER.close(c)) : master ? MASTER.close(c) : `<section id="quote">
    <div class="byline">
      <img class="byline-ph" src="${A}/assets/fabian.jpg" alt="Fabian — Founder, VIP Home Painting"/>
      <div class="byline-txt">
        <div class="byline-kicker">From the Desk of the Founder</div>
        <p class="byline-quote">"Every estate deserves to be seen before a single brushstroke. That's my promise to every ${c.name} homeowner we serve."</p>
        <div class="byline-sig">Fabian</div>
        <div class="byline-role">Founder · VIP Home Painting</div>
      </div>
    </div>

    <div class="final-cta">
      <div class="ck">Ready To Transform Your ${c.name} Home?</div>
      <h2 class="ttl">Let's Make Your Home the <em>Envy of ${c.name}</em></h2>
      ${ctaButton('Get My Complimentary Quote Now', 'No Pressure · No Obligation · Always Complimentary')}
    </div>
  </section>`}

  <!-- ============ FOOTER ============ -->
${buildFooter(navCtx(`/${cityDir}/${c.slug}/`, cityDir, A))}

</div>
${NAV_SCRIPT}
${VIZ_JS}
<script>
/* "Watch the Film" — opens a lightbox over the page. Nothing loads until
   the button is clicked, so an unwatched film costs nothing. Handles both a
   YouTube id (once the city commercials exist) and a local mp4 (today). */
(function () {
  var btns = document.querySelectorAll(".film-play, .yt-facade, .yt-short");
  if (!btns.length) return;
  var modal, stage;
  function build() {
    modal = document.createElement("div");
    modal.className = "film-modal";
    modal.innerHTML = '<div class="film-stage"><button class="film-close" aria-label="Close film">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">' +
      '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>Close</button></div>';
    document.body.appendChild(modal);
    stage = modal.querySelector(".film-stage");
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.closest(".film-close")) close();
    });
  }
  function close() {
    modal.classList.remove("open");
    document.body.style.overflow = "";
    var m = stage.querySelector("video, iframe");
    if (m) m.remove();
  }
  function open(el) {
    if (!modal) build();
    var yt = el.getAttribute("data-yt");
    var film = el.getAttribute("data-film");
    var media;
    if (yt) {
      media = document.createElement("iframe");
      media.src = "https://www.youtube-nocookie.com/embed/" + yt + "?autoplay=1&rel=0";
      media.title = "VIP Home Painting film";
      media.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture";
      media.allowFullscreen = true;
    } else if (film) {
      media = document.createElement("video");
      media.src = film;
      media.controls = true; media.autoplay = true; media.playsInline = true;
    } else { return; }
    stage.appendChild(media);
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); open(b); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal && modal.classList.contains("open")) close();
  });
})();
</script>
${master ? MASTER.reelJs(REEL_JS, c) : REEL_JS}
</body>
</html>
`;
}

/* ============================================================
   CITY PAGES — the hub. Different job, different modules.
   ============================================================ */

const BLOG_MODULES = require('./blog-modules.js');
const ARTICLE_MODULES = require('./article-modules.js');
/* The editorial retelling of the visualizer. Its scheme, style and option
   data is read back out of the sales page so the two cannot drift apart. */
const { extractVizData, vizJourney } = require('./viz-journey.js');
const { linker, liveCities, topNav, buildFooter, buildCountyFooter, NAV_SCRIPT } = require('./site-nav.js');
const VIZ_DATA = extractVizData(BASE_PAGE);
const BLOG_CSS = fs.readFileSync(path.join(__dirname, 'blog-page.css'), 'utf8');
const BLOG_PATH = path.join(__dirname, 'blog.json');
const BLOG = fs.existsSync(BLOG_PATH) ? JSON.parse(fs.readFileSync(BLOG_PATH, 'utf8')) : { pillars: [] };

const CITY_MODULES = require('./city-modules.js');
const CITY_CSS = fs.readFileSync(path.join(__dirname, 'city-page.css'), 'utf8');
const FILM_CSS = fs.readFileSync(path.join(__dirname, 'film-player.css'), 'utf8');
const CITIES_PATH = path.join(__dirname, 'cities.json');
const CITIES = fs.existsSync(CITIES_PATH) ? JSON.parse(fs.readFileSync(CITIES_PATH, 'utf8')) : { cities: [] };

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* A city page sits one level deep (/irvine/), a community page two
   (/irvine/orchard-hills/). The extracted OC assets are path-rewritten
   for the two-level case, so shift them up one for the city. */
const cityAssets = (html) => html.split('../../orange-county-sales-page').join('../orange-county-sales-page');

function cityJsonLd(c, url, masterRendered) {
  const base = CFG.siteBase;
  const business = {
    '@type': 'HousePainter',
    '@id': `${base}/#business`,
    name: CFG.businessName,
    description: `VIP Home Painting is the luxury residential painting company serving ${c.name}, CA — exterior painting, interior painting, and factory-finish kitchen cabinet refinishing, backed by a ${CFG.warranty}.`,
    url: `${base}/`,
    telephone: CFG.phoneE164,
    email: CFG.email,
    priceRange: '$$$',
    address: { '@type': 'PostalAddress', addressLocality: 'Anaheim', addressRegion: 'CA', addressCountry: 'US' },
    hasMap: CFG.gbpUrl,
    serviceArea: { '@type': 'GeoCircle',
      geoMidpoint: { '@type': 'GeoCoordinates', latitude: c.geo.lat, longitude: c.geo.lng },
      geoRadius: 20000 },
    areaServed: [{ '@type': 'City', name: c.name, sameAs: c.wikipedia || undefined }],
    serviceType: ['Exterior House Painting', 'Interior House Painting', 'Kitchen Cabinet Painting', 'Custom Color Consultation'],
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday'], opens: '08:00', closes: '18:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '09:00', closes: '15:00' }
    ]
  };
  const graph = [business, {
    '@type': 'Service',
    '@id': `${url}#service`,
    name: `Luxury House Painting in ${c.name}, CA`,
    serviceType: 'Residential Painting',
    description: c.seo.meta_desc,
    provider: { '@id': `${base}/#business` },
    areaServed: { '@type': 'City', name: c.name },
    offers: rateOffer()
  }];

  /* ItemList — tells Google this hub owns the villages below it */
  if ((c.child_communities || []).length) {
    graph.push({
      '@type': 'ItemList',
      '@id': `${url}#communities`,
      name: `${c.name} communities served by VIP Home Painting`,
      itemListElement: c.child_communities.map((x, i) => ({
        '@type': 'ListItem', position: i + 1, name: x.name, url: `${base}${x.url}`
      }))
    });
  }
  /* VideoObject — without this a YouTube embed earns no rich result */
  const v = (c.media && c.media.hero_video) || {};
  if (v.youtube_id && v.title && v.description && v.upload_date) {
    graph.push({
      '@type': 'VideoObject',
      '@id': `${url}#video`,
      name: v.title,
      description: v.description,
      thumbnailUrl: v.thumbnail_url || `https://i.ytimg.com/vi/${v.youtube_id}/maxresdefault.jpg`,
      uploadDate: v.upload_date,
      duration: v.duration_iso || undefined,
      embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtube_id}`,
      contentUrl: `https://www.youtube.com/watch?v=${v.youtube_id}`
    });
  }
  if ((c.faqs || []).length) {
    graph.push({
      '@type': 'FAQPage', '@id': `${url}#faq`,
      mainEntity: c.faqs.filter(f => f.q && f.a).map(f => ({
        '@type': 'Question', name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a }
      }))
    });
  }
  graph.push({
    '@type': 'WebPage', '@id': url, name: c.seo.meta_title, url, inLanguage: 'en-US',
    about: { '@id': `${base}/#business` },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.capsule-text'] }
  }, {
    '@type': 'BreadcrumbList', '@id': `${url}#breadcrumbs`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'VIP Home Painting — Orange County', item: `${base}/orange-county-sales-page/` },
      { '@type': 'ListItem', position: 2, name: c.name, item: url }
    ]
  });
  /* Master-process city hub: same extras as a community page. The generic
     Service node is replaced by one per trade, not duplicated. */
  if (masterRendered) {
    const wp = graph.find(n => n['@type'] === 'WebPage');
    wp.speakable = { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.capsule-text', '.faq-q', '.faq-a'] };
    wp.primaryImageOfPage = { '@id': `${url}#after` };
    const at = graph.findIndex(n => n['@type'] === 'Service');
    graph.splice(at, at < 0 ? 0 : 1, ...MASTER.jsonLdExtras(c, url, masterRendered, rateOffer));
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

function buildCityPage(c) {
  if (STORY.isLayout(c)) c = STORY.expand(c);
  const url = `${CFG.siteBase}/${c.slug}/`;
  const A = '../orange-county-sales-page';
  /* link() turns the absolute paths stored in cities.json into correct relative
     links — cities.json carries "/irvine/hoa-painting/", which 404s on the
     GitHub Pages subpath if emitted raw. */
  const H = { CFG, ctaButton, esc, link: linker(`/${c.slug}/`) };

  /* Child URLs are stored absolute (/irvine/orchard-hills/) but GitHub Pages
     serves this site from a repo subpath, where a leading slash resolves to
     the domain root and 404s. From the city page every child is one level
     down, so use a plain relative path. */
  const rel = (u) => String(u).replace(/^\/[^/]+\//, '');
  const kids = (c.child_communities || []).map(x => ({ ...x, href: rel(x.url) }));
  const cWithRel = { ...c, child_communities: kids };

  const order = (c.layout && c.layout.module_order) || [];
  /* Same switch as the community pages: a `master` block turns on the OC
     page's story hero, P.S. close and master modules for this city hub. */
  const cityMaster = MASTER.isMaster(c);
  const layout = STORY.isLayout(c);
  const rendered = [];
  const modules = layout ? STORY.render(c, H, cWithRel).html : order.map((key, i) => {
    const fn = CITY_MODULES[key] || MODULE_BUILDERS[key];
    if (!fn) throw new Error(`city ${c.slug}: no builder for module "${key}"`);
    const html = fn(cWithRel, i + 3, POSITION_BG[i % POSITION_BG.length], H);
    if (html) rendered.push(key);
    return html;
  }).filter(Boolean).join('\n');

  /* Only link to sections that actually rendered — a nav anchor pointing at
     a module whose copy isn't written yet is a dead link. */
  const NAV = { pricing: 'Pricing', communities: 'Communities', color_guide: 'Colors',
                process: 'Process', hoa: 'HOA', video: 'Video', spotlight: 'Projects' };
  const NAV_ID = { color_guide: 'colors' };
  const hasFaqs = (c.faqs || []).filter(f => f.q && f.a).length > 0;
  /* Link out to the pillar guide if one exists for this city — it needs the
     link for discovery, and the city page is its strongest referrer. */
  const pillar = (BLOG.pillars || []).find(x => x.city_slug === c.slug);
  const navLinks = topNav(navCtx(`/${c.slug}/`, c.slug, A));

  const footerCommunities = kids
    .map(x => `<li><a href="${x.href}">${x.name} Home Painting</a></li>`).join('\n            ');

  const capsule = (c.seo.answer_capsule || '').replace(
    CFG.phone, `<a href="${CFG.phoneHref}" style="color:var(--gold-deep); font-weight:700; text-decoration:none;">${CFG.phone}</a>`);

  const faqSec = (c.faqs || []).filter(f => f.q && f.a).length ? `
  <section class="cream" id="faq">
    <div class="faq-head">
      <div class="eyebrow">Frequently Asked Questions</div>
      <h2 class="ttl">${c.name} Painting — <span class="accent">Your Questions Answered</span></h2>
    </div>
    <div class="faq-list">${c.faqs.filter(f => f.q && f.a).map((f, i) => `
      <details class="faq-item"${i === 0 ? ' open' : ''}>
        <summary class="faq-q">${f.q}<span class="pm">+</span></summary>
        <div class="faq-a">${f.a.replace(CFG.phone, `<a href="${CFG.phoneHref}">${CFG.phone}</a>`)}</div>
      </details>`).join('')}
    </div>
  </section>` : '';

  const heroMedia = (c.layout && c.layout.hero_variant) === 'youtube' && c.media
    && c.media.hero_video && c.media.hero_video.youtube_id
    ? `<div class="hero-photo" style="background-image:url('https://i.ytimg.com/vi/${c.media.hero_video.youtube_id}/maxresdefault.jpg');"></div>`
    : `<div class="hero-photo" style="background-image:url('${A}/video/hero-poster.jpg');"></div>`;

  return cityAssets(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600&family=Inter:wght@300;400;500;600;700;800&display=swap">

<title>${esc(c.seo.meta_title)}</title>
<meta name="description" content="${esc(c.seo.meta_desc)}">
<link rel="canonical" href="${url}">

<!-- Open Graph / answer-engine crawlers -->
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(c.seo.meta_title)}">
<meta property="og:description" content="${esc(c.seo.meta_desc)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="VIP Home Painting">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">

<meta name="geo.region" content="US-CA">
<meta name="geo.placename" content="${esc(c.name)}, California">
<meta name="robots" content="${ROBOTS_META}">

<script type="application/ld+json">
${cityJsonLd(c, url, layout ? schemaBasis(c) : (cityMaster ? rendered : null))}
</script>

<style>
${BASE_CSS}
${FAQ_CSS}
${CSS}
${CITY_CSS}
${FILM_CSS}${layout ? '\n' + LAYOUT_CSS : ''}
</style>
</head>
<body>
<div class="page">
<a class="skip-link" href="#hero">Skip to content</a>

  <header class="topbar">
    <a class="top-logo" href="#hero">
      <img class="logo-brush" src="${A}/assets/logos/logo-brush-navy.png" alt="" width="128" height="294" fetchpriority="high"/>
      <span class="wm">
        <span class="vip"><span>VIP</span> <span>HOME PAINTING</span></span>
        <span class="tag">Visualize it. <b>Love it.</b> Paint it.</span>
      </span>
    </a>
    <nav class="top-nav">
      ${navLinks}
    </nav>
    <a href="${CFG.phoneHref}" class="top-phone">
      ${SVG_PHONE}
      ${CFG.phone}
    </a>
  </header>

  ${layout ? STORY.hero(c, MASTER.hero(c)) : cityMaster ? MASTER.hero(c) : heroStory(c.hero_story, c.name, A) || `<section class="hero hero-cinema" id="hero">
    ${heroMedia}
    <div class="hero-scrim"></div>
    <div class="hero-goldframe" aria-hidden="true"></div>
    <div class="hero-stack">
      <div class="hero-fleuron" aria-hidden="true">&#10087;</div>
      <div class="eyebrow-ruled">${esc(c.seo.hero_eyebrow || `${c.name} Luxury Home Painting`)}</div>
      <h1 class="ttl-hero">${c.seo.h1}</h1>
      <div class="hero-kicker eyebrow-ruled">Complimentary Custom Color Visualization Included</div>
${heroReel(A)}
      <div class="hero-cta-wrap">
        ${ctaButton('Claim Complimentary Color Consultation', 'Irresistible Painting Estimates Included')}
        <p class="hero-note">See your ${esc(c.name)} home in its new palette before a single brushstroke.</p>
      </div>
    </div>
    <div class="hero-strip">
      <div class="cell"><img class="strip-badge" src="${A}/assets/badges/badge-color-schemes.png" alt="Custom Color Schemes badge"/>
        <div class="lb">Custom Visualization</div><div class="sb">See it before we paint</div></div>
      <div class="cell">${SVG_SHIELD}
        <div class="lb">${CFG.warranty}</div><div class="sb">No questions asked</div></div>
      <div class="cell">${SVG_STAR}<div class="lb">Licensed &amp; Insured</div><div class="sb">Bonded in California</div></div>
      <div class="cell">${SVG_CLOCK}<div class="lb">5-Day Transformations</div><div class="sb">Concierge scheduling</div></div>
    </div>
  </section>`}

  <section class="capsule" id="capsule">
    <div class="capsule-card">
      <div class="capsule-kicker">The Short Answer · ${esc(c.name)} Home Painting</div>
      <p class="capsule-text">${capsule}</p>
    </div>
  </section>

  ${layout ? '' : cityMaster ? MASTER.vizAdjust(vizSection({ name: c.name, vizIntro: c.seo.viz_intro })) : vizSection({ name: c.name, vizIntro: c.seo.viz_intro })}
${modules}
${layout ? STORY.faq(c, faqSec) : faqSec}

  ${layout ? STORY.close(c, MASTER.close(c)) : cityMaster ? MASTER.close(c) : `<section id="quote">
    <div class="byline">
      <img class="byline-ph" src="${A}/assets/fabian.jpg" alt="Fabian — Founder, VIP Home Painting"/>
      <div class="byline-txt">
        <div class="byline-kicker">From the Desk of the Founder</div>
        <p class="byline-quote">"Every home deserves to be seen before a single brushstroke. That's my promise to every ${esc(c.name)} homeowner we serve."</p>
        <div class="byline-sig">Fabian</div>
        <div class="byline-role">Founder · VIP Home Painting</div>
      </div>
    </div>
    <div class="final-cta">
      <div class="ck">Ready To Transform Your ${esc(c.name)} Home?</div>
      <h2 class="ttl">Let's Make Your Home the <em>Envy of ${esc(c.name)}</em></h2>
      ${ctaButton('Get My Complimentary Quote Now', 'No Pressure · No Obligation · Always Complimentary')}
    </div>
  </section>`}

${buildFooter(navCtx(`/${c.slug}/`, c.slug, A))}

</div>
${NAV_SCRIPT}
${VIZ_JS}
<script>
/* "Watch the Film" — opens a lightbox over the page. Nothing loads until
   the button is clicked, so an unwatched film costs nothing. Handles both a
   YouTube id (once the city commercials exist) and a local mp4 (today). */
(function () {
  var btns = document.querySelectorAll(".film-play, .yt-facade, .yt-short");
  if (!btns.length) return;
  var modal, stage;
  function build() {
    modal = document.createElement("div");
    modal.className = "film-modal";
    modal.innerHTML = '<div class="film-stage"><button class="film-close" aria-label="Close film">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">' +
      '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>Close</button></div>';
    document.body.appendChild(modal);
    stage = modal.querySelector(".film-stage");
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.closest(".film-close")) close();
    });
  }
  function close() {
    modal.classList.remove("open");
    document.body.style.overflow = "";
    var m = stage.querySelector("video, iframe");
    if (m) m.remove();
  }
  function open(el) {
    if (!modal) build();
    var yt = el.getAttribute("data-yt");
    var film = el.getAttribute("data-film");
    var media;
    if (yt) {
      media = document.createElement("iframe");
      media.src = "https://www.youtube-nocookie.com/embed/" + yt + "?autoplay=1&rel=0";
      media.title = "VIP Home Painting film";
      media.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture";
      media.allowFullscreen = true;
    } else if (film) {
      media = document.createElement("video");
      media.src = film;
      media.controls = true; media.autoplay = true; media.playsInline = true;
    } else { return; }
    stage.appendChild(media);
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); open(b); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal && modal.classList.contains("open")) close();
  });
})();
</script>
${MASTER.isMaster(c) ? MASTER.reelJs(REEL_JS, c) : REEL_JS}
</body>
</html>
`);
}

/* ============================================================
   HOA PAGE — the B2B page. Boards and property managers.
   Lives at /{city}/hoa-painting/, so it shares the community
   pages' two-level asset depth.
   ============================================================ */

const HOA_MODULES = require('./hoa-modules.js');
const SERVICE_MODULES = require('./service-modules.js');
const SERVICES = JSON.parse(fs.readFileSync(path.join(__dirname, 'services.json'), 'utf8')).services;

/* The OC page's story-led sales process as reusable modules — extracted
   from the master at build time. Registered into MODULE_BUILDERS so any
   community (moduleOrder) or city (layout.module_order) can use them. */
const MASTER = require('./master-modules.js')({
  BASE_PAGE, sliceBetween, rewriteAssetPaths, CFG, ctaButton, esc,
  ROOT, DATA, CITIES, BLOG, SERVICES, linker, cityOf
});
Object.assign(MODULE_BUILDERS, MASTER.MODULES);

/* The five story layouts (B–F). A page opts in with `storyLayout` in its
   data record; pages without it render exactly as before. See
   generator/story-layouts.js and generator/LAYOUTS.md. */
const STORY = require('./story-layouts.js')({
  CFG, esc, MASTER, MODULE_BUILDERS, CITY_MODULES, CITIES, cityOf,
  vizSection, ctaButton, CORE_COLORS, BASE_PAGE
});
const LAYOUT_CSS = fs.readFileSync(path.join(__dirname, 'layout-page.css'), 'utf8');
/* What the schema is built from on a layout page. The layout changes the
   section ORDER, never the structured data: a page that ran the master
   process keeps the extras it had (read from its original moduleOrder);
   a page marked "schema": "legacy" keeps the plain graph it had. */
const schemaBasis = (c) => (c.schema === 'legacy' ? null : (c.moduleOrder || []));
const effectiveOrder = (c) => (STORY.isLayout(c) ? STORY.resolveOrder(c) : c.moduleOrder);
const SERVICE_CSS = fs.readFileSync(path.join(__dirname, 'service-page.css'), 'utf8');
const HOA_CSS = fs.readFileSync(path.join(__dirname, 'hoa-page.css'), 'utf8');

function hoaJsonLd(h, city, url) {
  const base = CFG.siteBase;
  const graph = [{
    '@type': 'HousePainter',
    '@id': `${base}/#business`,
    name: CFG.businessName,
    description: `VIP Home Painting provides common-area painting for homeowners associations and property managers in ${city.name}, CA — clubhouses, pool buildings, perimeter walls, monuments and guard structures.`,
    url: `${base}/`,
    telephone: CFG.phoneE164,
    email: CFG.email,
    priceRange: '$$$',
    address: { '@type': 'PostalAddress', addressLocality: 'Anaheim', addressRegion: 'CA', addressCountry: 'US' },
    hasMap: CFG.gbpUrl,
    areaServed: [{ '@type': 'City', name: city.name }]
  }, {
    '@type': 'Service',
    '@id': `${url}#service`,
    name: `HOA & Common-Area Painting in ${city.name}, CA`,
    serviceType: 'Commercial and Common-Area Painting',
    description: h.seo.meta_desc,
    provider: { '@id': `${base}/#business` },
    areaServed: { '@type': 'City', name: city.name },
    /* The buyer is an organization, not a household — say so. */
    audience: { '@type': 'Audience', audienceType: 'Homeowners associations and property management companies' }
  }];
  if ((h.faqs || []).filter(f => f.q && f.a).length) {
    graph.push({ '@type': 'FAQPage', '@id': `${url}#faq`,
      mainEntity: h.faqs.filter(f => f.q && f.a).map(f => ({
        '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  }
  graph.push({
    '@type': 'WebPage', '@id': url, name: h.seo.meta_title, url, inLanguage: 'en-US',
    about: { '@id': `${base}/#business` },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.capsule-text'] }
  }, {
    '@type': 'BreadcrumbList', '@id': `${url}#breadcrumbs`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'VIP Home Painting — Orange County', item: `${base}/orange-county-sales-page/` },
      { '@type': 'ListItem', position: 2, name: city.name, item: `${base}/${city.slug}/` },
      { '@type': 'ListItem', position: 3, name: 'HOA & Common-Area Painting', item: url }
    ]
  });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

function buildHoaPage(h, city) {
  const url = `${CFG.siteBase}/${city.slug}/${h.slug}/`;
  const A = CFG.assetBase;
  const H = { CFG, ctaButton, esc };
  const ctx = { ...h, city_name: city.name };

  const order = (h.layout && h.layout.module_order) || [];
  const rendered = [];
  const modules = order.map((key, i) => {
    const fn = HOA_MODULES[key];
    if (!fn) throw new Error(`hoa ${h.slug}: no builder for module "${key}"`);
    const out = fn(ctx, i + 3, POSITION_BG[i % POSITION_BG.length], H);
    if (out) rendered.push(key);
    return out;
  }).filter(Boolean).join('\n');

  const NAV = { scope: 'Scope', process: 'Process', compliance: 'Documentation',
                spec: 'Specification', references: 'Communities', bid_cta: 'Request a Bid' };
  const hasFaqs = (h.faqs || []).filter(f => f.q && f.a).length > 0;
  const navLinks = topNav(navCtx(`/${city.slug}/${h.slug}/`, city.slug, A));

  const capsule = (h.seo.answer_capsule || '').replace(
    CFG.phone, `<a href="${CFG.phoneHref}" style="color:var(--gold-deep); font-weight:700; text-decoration:none;">${CFG.phone}</a>`);

  const faqSec = hasFaqs ? `
  <section class="cream" id="faq">
    <div class="faq-head">
      <div class="eyebrow">Board &amp; Manager Questions</div>
      <h2 class="ttl">HOA Painting — <span class="accent">Answered</span></h2>
    </div>
    <div class="faq-list">${h.faqs.filter(f => f.q && f.a).map((f, i) => `
      <details class="faq-item"${i === 0 ? ' open' : ''}>
        <summary class="faq-q">${f.q}<span class="pm">+</span></summary>
        <div class="faq-a">${f.a.replace(CFG.phone, `<a href="${CFG.phoneHref}">${CFG.phone}</a>`)}</div>
      </details>`).join('')}
    </div>
  </section>` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600&family=Inter:wght@300;400;500;600;700;800&display=swap">

<title>${esc(h.seo.meta_title)}</title>
<meta name="description" content="${esc(h.seo.meta_desc)}">
<link rel="canonical" href="${url}">

<!-- Open Graph / answer-engine crawlers -->
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(h.seo.meta_title)}">
<meta property="og:description" content="${esc(h.seo.meta_desc)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="VIP Home Painting">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">

<meta name="geo.region" content="US-CA">
<meta name="geo.placename" content="${esc(city.name)}, California">
<meta name="robots" content="${ROBOTS_META}">

<script type="application/ld+json">
${hoaJsonLd(h, city, url)}
</script>

<style>
${BASE_CSS}
${FAQ_CSS}
${CSS}
${CITY_CSS}
${HOA_CSS}
${FILM_CSS}
</style>
</head>
<body>
<div class="page">
<a class="skip-link" href="#hero">Skip to content</a>

  <header class="topbar">
    <a class="top-logo" href="#hero">
      <img class="logo-brush" src="${A}/assets/logos/logo-brush-navy.png" alt="" width="128" height="294" fetchpriority="high"/>
      <span class="wm">
        <span class="vip"><span>VIP</span> <span>HOME PAINTING</span></span>
        <span class="tag">Visualize it. <b>Love it.</b> Paint it.</span>
      </span>
    </a>
    <nav class="top-nav">
      ${navLinks}
    </nav>
    <a href="${CFG.phoneHref}" class="top-phone">
      ${SVG_PHONE}
      ${CFG.phone}
    </a>
  </header>

  <section class="hero hero-cinema" id="hero">
    <div class="hero-photo" style="background-image:url('${A}/video/hero-poster.jpg');"></div>
    <div class="hero-scrim"></div>
    <div class="hero-goldframe" aria-hidden="true"></div>
    <div class="hero-stack">
      <div class="hero-fleuron" aria-hidden="true">&#10087;</div>
      <div class="eyebrow-ruled">${esc(city.name)} · HOA &amp; Common-Area Painting</div>
      <h1 class="ttl-hero">${h.seo.h1}</h1>
      <div class="hero-kicker eyebrow-ruled">Itemized Bids · Certificates On File · ${CFG.warranty}</div>
${heroReel(A)}
      <div class="hero-cta-wrap">
        <a href="${CFG.phoneHref}" class="btn-gold">
          <span class="col-2"><span>Request a Bid</span><span class="sub">Itemized by structure · no obligation</span></span>
        </a>
        <p class="hero-note">We can walk the property and return an itemized bid without a meeting.</p>
      </div>
    </div>
    <div class="hero-strip">
      <div class="cell">${SVG_STAR}<div class="lb">Licensed &amp; Insured</div><div class="sb">COI naming your association</div></div>
      <div class="cell">${SVG_SHIELD}
        <div class="lb">${CFG.warranty}</div><div class="sb">Labor &amp; materials</div></div>
      <div class="cell"><img class="strip-badge" src="${A}/assets/badges/badge-color-schemes.png" alt="Color rendering badge"/>
        <div class="lb">Rendered Before the Vote</div><div class="sb">Residents see it first</div></div>
      <div class="cell">${SVG_CLOCK}<div class="lb">Phased Scheduling</div><div class="sb">Amenities stay open</div></div>
    </div>
  </section>

  <section class="capsule" id="capsule">
    <div class="capsule-card">
      <div class="capsule-kicker">The Short Answer · ${esc(city.name)} HOA Painting</div>
      <p class="capsule-text">${capsule}</p>
    </div>
  </section>
${modules}
${faqSec}

${buildFooter(navCtx(`/${city.slug}/${h.slug}/`, city.slug, A, `Serving association boards across ${city.name}, CA`))}

</div>
<script>
/* "Watch the Film" — opens a lightbox over the page. Nothing loads until
   the button is clicked, so an unwatched film costs nothing. Handles both a
   YouTube id (once the city commercials exist) and a local mp4 (today). */
(function () {
  var btns = document.querySelectorAll(".film-play, .yt-facade, .yt-short");
  if (!btns.length) return;
  var modal, stage;
  function build() {
    modal = document.createElement("div");
    modal.className = "film-modal";
    modal.innerHTML = '<div class="film-stage"><button class="film-close" aria-label="Close film">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">' +
      '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>Close</button></div>';
    document.body.appendChild(modal);
    stage = modal.querySelector(".film-stage");
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.closest(".film-close")) close();
    });
  }
  function close() {
    modal.classList.remove("open");
    document.body.style.overflow = "";
    var m = stage.querySelector("video, iframe");
    if (m) m.remove();
  }
  function open(el) {
    if (!modal) build();
    var yt = el.getAttribute("data-yt");
    var film = el.getAttribute("data-film");
    var media;
    if (yt) {
      media = document.createElement("iframe");
      media.src = "https://www.youtube-nocookie.com/embed/" + yt + "?autoplay=1&rel=0";
      media.title = "VIP Home Painting film";
      media.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture";
      media.allowFullscreen = true;
    } else if (film) {
      media = document.createElement("video");
      media.src = film;
      media.controls = true; media.autoplay = true; media.playsInline = true;
    } else { return; }
    stage.appendChild(media);
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); open(b); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal && modal.classList.contains("open")) close();
  });
})();
</script>
${REEL_JS}
</body>
</html>
`;
}

/* ============================================================
   PILLAR PAGE — the city guide at /{city}/guide/

   Editorial, not a sales page. Its job is humans and internal
   linking; the cluster articles are what earn AI citations (M-06).
   Lives two levels deep, so it shares the community asset base.
   ============================================================ */


function pillarJsonLd(p, url) {
  const base = CFG.siteBase;
  const graph = [{
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: p.title_plain || p.title,
    description: p.seo.meta_desc,
    inLanguage: 'en-US',
    author: { '@type': 'Organization', name: CFG.businessName, url: `${base}/` },
    publisher: { '@id': `${base}/#business` },
    datePublished: p.published || undefined,
    dateModified: p.updated || p.published || undefined,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    about: (p.villages || []).map(v => ({ '@type': 'Place', name: `${v.name}, ${p.city_name}, CA` }))
  }, {
    '@type': 'HousePainter',
    '@id': `${base}/#business`,
    name: CFG.businessName,
    url: `${base}/`,
    telephone: CFG.phoneE164,
    address: { '@type': 'PostalAddress', addressLocality: 'Anaheim', addressRegion: 'CA', addressCountry: 'US' }
  }];
  /* ItemList — the pillar owns the cluster */
  const arts = (p.articles || []).filter(a => a.title && a.url);
  if (arts.length) {
    graph.push({
      '@type': 'ItemList', '@id': `${url}#cluster`,
      itemListElement: arts.map((a, i) => ({
        '@type': 'ListItem', position: i + 1, name: a.title, url: `${base}${a.url}` }))
    });
  }
  graph.push({
    '@type': 'BreadcrumbList', '@id': `${url}#breadcrumbs`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: p.city_name, item: `${base}/${p.city_slug}/` },
      { '@type': 'ListItem', position: 2, name: 'Guide', item: url }
    ]
  });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

/* ============================================================
   SERVICE PAGES — the "what we do" branch of the silo.

   Dedicated service pages are the #1 local organic factor and the
   #2 AI-visibility factor. Until these existed, the Services menu
   and three "Learn More" links on the front page pointed at nothing.

   A service page is county-level: it never claims a city, and it
   links DOWN to the city hubs instead of competing with them.
   ============================================================ */

function serviceJsonLd(s, url) {
  const base = CFG.siteBase;
  const graph = [{
    '@type': 'HousePainter',
    '@id': `${base}/#business`,
    name: CFG.businessName,
    url: `${base}/`,
    telephone: CFG.phoneE164,
    email: CFG.email,
    priceRange: '$$$',
    address: { '@type': 'PostalAddress', addressLocality: 'Anaheim', addressRegion: 'CA', addressCountry: 'US' },
    areaServed: (CITIES.cities || []).map(c => ({
      '@type': 'City', name: c.name,
      sameAs: `https://en.wikipedia.org/wiki/${c.name.replace(/ /g, '_')},_California`
    })).concat([{ '@type': 'AdministrativeArea', name: 'Orange County, California' }])
  }, {
    /* The Service node is what makes this read as a service page to a
       parser rather than as one more landing page. */
    '@type': 'Service',
    '@id': `${url}#service`,
    name: s.name,
    serviceType: s.name,
    description: s.seo.meta_desc,
    provider: { '@id': `${base}/#business` },
    areaServed: { '@type': 'AdministrativeArea', name: 'Orange County, California' },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `${s.name} — scope`,
      itemListElement: (s.scope || []).map(x => ({
        '@type': 'Offer', itemOffered: { '@type': 'Service', name: x }
      }))
    },
    /* The published rate is EXTERIOR work only -- the copy says so in every
       instance: "VIP exterior work starts at $4.75 per square foot of paintable
       surface." Interior is not quoted per paintable square foot and cabinets
       are not quoted by area at all, so attaching this Offer to those two pages
       would be asserting a price for work it was never measured against. No
       verified rate exists for either, and inventing one to fill a schema field
       is the same failure as inventing a review. Exterior only, until a real
       number exists for the others. */
    ...(s.slug === 'exterior-painting' ? { offers: rateOffer() } : {})
  }, {
    '@type': 'WebPage',
    '@id': url,
    name: s.seo.meta_title,
    url,
    inLanguage: 'en-US',
    about: { '@id': `${base}/#business` },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.capsule-text'] }
  }, {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'VIP Home Painting — Orange County', item: `${base}/orange-county-sales-page/` },
      { '@type': 'ListItem', position: 2, name: s.name, item: url }
    ]
  }];

  const faqs = (s.faqs || []).filter(f => f.q && f.a);
  if (faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: faqs.map(f => ({
        '@type': 'Question', name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a }
      }))
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

function buildServicePage(s) {
  const url = `${CFG.siteBase}/${s.slug}/`;
  const A = CFG.assetBase;
  const cityLinks = (CITIES.cities || []).map(c => ({ name: c.name, url: `../${c.slug}/` }));
  const H = { CFG, ctaButton, esc, A, cityLinks };

  const order = (s.layout && s.layout.module_order) || [];
  const modules = order.map((key, i) => {
    const fn = SERVICE_MODULES[key];
    if (!fn) throw new Error(`service ${s.slug}: no builder for module "${key}"`);
    return fn(s, i + 3, POSITION_BG[i % POSITION_BG.length], H);
  }).filter(Boolean).join('\n');

  const faqs = (s.faqs || []).filter(f => f.q && f.a);
  const faqSec = faqs.length ? `
  <section class="cream" id="faq">
    <div class="faq-head">
      <div class="eyebrow">Common Questions</div>
      <h2 class="ttl">${esc(s.name)} — <span class="accent">Answered</span></h2>
    </div>
    <div class="faq-list">${faqs.map((f, i) => `
      <details class="faq-item"${i === 0 ? ' open' : ''}>
        <summary class="faq-q">${esc(f.q)}<span class="pm">+</span></summary>
        <div class="faq-a">${esc(f.a).split(CFG.phone).join(`<a href="${CFG.phoneHref}">${CFG.phone}</a>`)}</div>
      </details>`).join('')}
    </div>
  </section>` : '';

  const capsule = esc(s.seo.answer_capsule || '')
    .split(CFG.phone)
    .join(`<a href="${CFG.phoneHref}" style="color:var(--gold-deep); font-weight:700; text-decoration:none;">${CFG.phone}</a>`);

  /* County-level nav and footer. Handing a service page a city context made it
     list that city's villages and guide in both — a silo crossing, and the gate
     caught it. A service page belongs to the county, not to Irvine. */
  const L = linker(`/${s.slug}/`);
  const nav = {
    isCounty: true,
    esc, CITIES, CFG, A,
    link: L,
    countyLink: L,
    anchorBase: `${A}/`,          // #viz / #work live on the county page
    quoteHref: CFG.phoneHref,     // a service page has no #quote section
    cityName: (CITIES.cities[0] || {}).name || '',
    citySlug: (CITIES.cities[0] || {}).slug || '',
    countyGuides: [],
    countyHoa: (CITIES.cities || []).filter(c => c.hoa_page).map(c => ({
      label: `${c.name} HOA & Common-Area Painting`,
      url: L(`/${c.slug}/${c.hoa_page.slug}/`), strong: true
    })),
    standalone: true,
    bottomLine: 'Serving every city in Orange County, CA'
  };

  const scopeSec = (s.scope || []).length ? `
  <section id="scope">
    <div class="sec-head">
      <div class="eyebrow">What's Included</div>
      <h2 class="ttl">${esc(s.name)} — <span class="accent">The Scope</span></h2>
      ${s.intro ? `<p class="lead">${esc(s.intro)}</p>` : ''}
    </div>
    <ul class="scope-list">${s.scope.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  </section>` : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600&family=Inter:wght@300;400;500;600;700;800&display=swap">
<title>${esc(s.seo.meta_title)}</title>
<meta name="description" content="${esc(s.seo.meta_desc)}">
<link rel="canonical" href="${url}">

<meta property="og:type" content="website">
<meta property="og:title" content="${esc(s.seo.meta_title)}">
<meta property="og:description" content="${esc(s.seo.meta_desc)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="VIP Home Painting">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">

<meta name="geo.region" content="US-CA">
<meta name="geo.placename" content="Orange County, California">
<meta name="robots" content="${ROBOTS_META}">

<script type="application/ld+json">
${serviceJsonLd(s, url)}
</script>

<style>
${BASE_CSS}
${FAQ_CSS}
${CSS}
${CITY_CSS}
${HOA_CSS}
${SERVICE_CSS}
</style>
</head>
<body>
<div class="page">
<a class="skip-link" href="#hero">Skip to content</a>

  <header class="topbar">
    <a class="top-logo" href="#hero">
      <img class="logo-brush" src="${A}/assets/logos/logo-brush-navy.png" alt="" width="128" height="294" fetchpriority="high"/>
      <span class="wm">
        <span class="vip"><span>VIP</span> <span>HOME PAINTING</span></span>
        <span class="tag">Visualize it. <b>Love it.</b> Paint it.</span>
      </span>
    </a>
    <nav class="top-nav">
      ${topNav(nav)}
    </nav>
    <a href="${CFG.phoneHref}" class="top-phone">
      ${SVG_PHONE}
      ${CFG.phone}
    </a>
  </header>

  <section class="hero hero-cinema" id="hero">
    <div class="hero-photo" style="background-image:url('${A}/video/hero-poster.jpg');"></div>
    <div class="hero-scrim"></div>
    <div class="hero-goldframe" aria-hidden="true"></div>
    <div class="hero-stack">
      <div class="hero-fleuron" aria-hidden="true">&#10087;</div>
      <div class="eyebrow-ruled">Orange County · ${esc(s.name)}</div>
      <h1 class="ttl-hero">${s.h1}</h1>
      <div class="hero-kicker eyebrow-ruled">${esc(s.hero_kicker)}</div>
${heroReel(A)}
      <div class="hero-cta-wrap">
        <a href="${CFG.phoneHref}" class="btn-gold">
          <span class="col-2"><span>Claim Complimentary Color Consultation</span><span class="sub">Itemized estimate included</span></span>
        </a>
        <p class="hero-note">${esc(s.sub)}</p>
      </div>
    </div>
    <div class="hero-strip">
      <div class="cell"><img class="strip-badge" src="${A}/assets/badges/badge-color-schemes.png" alt="Custom visualization badge" loading="lazy" width="447" height="410"/>
        <div class="lb">Custom Visualization</div><div class="sb">See it before we paint</div></div>
      <div class="cell">${SVG_SHIELD}
        <div class="lb">${CFG.warranty}</div><div class="sb">Labor &amp; materials</div></div>
      <div class="cell">${SVG_STAR}<div class="lb">Licensed &amp; Insured</div><div class="sb">Every crew, every job</div></div>
      <div class="cell">${SVG_CLOCK}<div class="lb">Itemized Estimates</div><div class="sb">Never one lump sum</div></div>
    </div>
  </section>

  <section class="capsule" id="capsule">
    <div class="capsule-card">
      <div class="capsule-kicker">The Short Answer · ${esc(s.name)}</div>
      <p class="capsule-text">${capsule}</p>
    </div>
  </section>
${scopeSec}
${modules}
${faqSec}

${buildCountyFooter(nav)}

</div>
${REEL_JS}
</body>
</html>`;
  return cityAssets(html);
}

function buildPillarPage(p) {
  const url = `${CFG.siteBase}/${p.city_slug}/${p.slug}/`;
  const A = CFG.assetBase;
  const H = { CFG, ctaButton, esc, A };

  /* URLs are stored absolute (/irvine/orchard-hills/) but GitHub Pages serves
     from a repo subpath, where a leading slash resolves to the domain root and
     404s. From /{city}/guide/ a sibling community is one level up; a cluster
     article is a sibling folder. */
  const relSib = (u) => '../' + String(u).replace(new RegExp(`^/${p.city_slug}/`), '');   // community
  const relArt = (u) => String(u).replace(new RegExp(`^/${p.city_slug}/${p.slug}/`), ''); // article
  const pRel = {
    ...p,
    villages: (p.villages || []).map(v => ({ ...v, url: v.url ? relSib(v.url) : '' })),
    articles: (p.articles || []).map(a => ({ ...a, url: a.url ? relArt(a.url) : '' })),
    cost: p.cost ? { ...p.cost, article_url: p.cost.article_url ? relArt(p.cost.article_url) : '' } : p.cost
  };

  const order = (p.layout && p.layout.module_order) || [];
  const body = order.map(k => {
    if (k === 'visualizer') {
      return `\n  <div class="pl-viz">${vizJourney(p, { CFG, ctaButton, esc, A }, VIZ_DATA)}</div>`;
    }
    const fn = BLOG_MODULES[k];
    if (!fn) throw new Error(`pillar ${p.slug}: no builder for module "${k}"`);
    return fn(pRel, H);
  }).filter(Boolean).join('\n');

  const toc = BLOG_MODULES.toc(p, H);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600&family=Inter:wght@300;400;500;600;700;800&display=swap">

<title>${esc(p.seo.meta_title)}</title>
<meta name="description" content="${esc(p.seo.meta_desc)}">
<link rel="canonical" href="${url}">

<!-- Open Graph / answer-engine crawlers -->
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(p.seo.meta_title)}">
<meta property="og:description" content="${esc(p.seo.meta_desc)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="VIP Home Painting">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="${ROBOTS_META}">

<script type="application/ld+json">
${pillarJsonLd(p, url)}
</script>

<style>
${BASE_CSS}
${FAQ_CSS}
${CSS}
${BLOG_CSS}
${FILM_CSS}
</style>
</head>
<body>
<div class="page">
<a class="skip-link" href="#intro">Skip to content</a>

  <header class="topbar">
    <a class="top-logo" href="../">
      <img class="logo-brush" src="${A}/assets/logos/logo-brush-navy.png" alt="" width="128" height="294" fetchpriority="high"/>
      <span class="wm">
        <span class="vip"><span>VIP</span> <span>HOME PAINTING</span></span>
        <span class="tag">Visualize it. <b>Love it.</b> Paint it.</span>
      </span>
    </a>
    <nav class="top-nav">${topNav(navCtx(`/${p.city_slug}/${p.slug}/`, p.city_slug, A))}
    </nav>
    <a href="${CFG.phoneHref}" class="top-phone">
      ${SVG_PHONE}
      ${CFG.phone}
    </a>
  </header>

  <div class="pl-wrap">
    <header class="pl-masthead">
      <div class="pl-kicker">${esc(p.kicker || `${p.city_name} Guide`)}</div>
      <h1 class="pl-title">${p.title}</h1>
      <p class="pl-sub">${esc(p.subtitle || '')}</p>
      <div class="pl-byline">
        <img src="${A}/assets/fabian.jpg" alt="Fabian — Founder, VIP Home Painting"/>
        <div class="pl-byline-txt"><b>Fabian</b>Founder, VIP Home Painting${p.updated ? ` · Updated ${esc(p.updated)}` : ''}</div>
      </div>
    </header>

    <div class="pl-body">
      ${toc}
      <div class="pl-article">
${body}
      </div>
    </div>
  </div>

${buildFooter(navCtx(`/${p.city_slug}/${p.slug}/`, p.city_slug, A))}

</div>
${NAV_SCRIPT}
${REEL_JS}
</body>
</html>
`;
}

/* ============================================================
   CLUSTER ARTICLE PAGE  —  /{city}/{pillar}/{topic}/

   The pages built to be cited (M-06). Three levels deep, which is
   one deeper than every other page type, so the shared CSS and the
   viz script need their asset paths pushed out a level — see
   deepen() below. Everything else mirrors the pillar.
   ============================================================ */

/* CFG.assetBase is written for a two-deep page ('../../orange-county-sales-page').
   The CSS blocks are rewritten once at module load, so an article three levels
   deep would resolve every background image one directory too high. One helper,
   one place, rather than a second set of rewritten constants. */
const ASSET_BASE_DEEP = '../' + CFG.assetBase;
const deepen = (s) => String(s).split(CFG.assetBase).join(ASSET_BASE_DEEP);

function articleJsonLd(a, url) {
  const base = CFG.siteBase;
  const graph = [{
    '@type': 'Article',
    '@id': url + '#article',
    headline: a.title_plain || a.title,
    description: a.seo.meta_desc,
    inLanguage: 'en-US',
    author: { '@type': 'Organization', name: CFG.businessName, url: base + '/' },
    publisher: { '@id': base + '/#business' },
    datePublished: a.published || undefined,
    dateModified: a.updated || a.published || undefined,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    isPartOf: { '@id': base + '/' + a.city_slug + '/' + a.pillar_slug + '/#article' },
    about: { '@type': 'Place', name: a.city_name + ', CA' },
    /* speakable points at the answer block — the chunk built to be quoted */
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.ar-answer', '.pl-lead'] }
  }, {
    '@type': 'HousePainter',
    '@id': base + '/#business',
    name: CFG.businessName,
    url: base + '/',
    telephone: CFG.phoneE164,
    address: { '@type': 'PostalAddress', addressLocality: 'Anaheim', addressRegion: 'CA', addressCountry: 'US' }
  }];

  /* FAQPage — built from the same array the visible FAQ renders from,
     so the two can never drift apart. */
  const faq = (a.faq || []).filter(f => f.q && f.a);
  if (faq.length) {
    graph.push({
      '@type': 'FAQPage', '@id': url + '#faq',
      mainEntity: faq.map(f => ({
        '@type': 'Question', name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/<[^>]+>/g, '') }
      }))
    });
  }

  graph.push({
    '@type': 'BreadcrumbList', '@id': url + '#breadcrumbs',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: a.city_name, item: base + '/' + a.city_slug + '/' },
      { '@type': 'ListItem', position: 2, name: 'Guide', item: base + '/' + a.city_slug + '/' + a.pillar_slug + '/' },
      { '@type': 'ListItem', position: 3, name: a.title_plain || a.title, item: url }
    ]
  });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

function buildArticlePage(a, pillar) {
  const url = CFG.siteBase + '/' + a.city_slug + '/' + a.pillar_slug + '/' + a.slug + '/';
  const A = ASSET_BASE_DEEP;
  const H = { CFG, ctaButton, esc, A };

  /* From /{city}/{pillar}/{slug}/ :
       the pillar   is '../'
       a sibling    is '../{slug}/'
       the city hub is '../../'
       a village    is '../../{slug}/'                                    */
  const relSelf = (u) => '../' + String(u).replace(new RegExp('^/' + a.city_slug + '/' + a.pillar_slug + '/'), '');
  const relCity = (u) => '../../' + String(u).replace(new RegExp('^/' + a.city_slug + '/'), '');
  const aRel = {
    ...a,
    pillar_url: '../',
    related: (a.related || []).map(r => ({
      ...r,
      url: r.url ? (r.village ? relCity(r.url) : relSelf(r.url)) : ''
    }))
  };

  const order = (a.layout && a.layout.module_order) || [];
  const body = order.map(k => {
    if (k === 'visualizer') {
      return '\n  <div class="pl-viz">' + vizJourney(a, H, VIZ_DATA) + '</div>';
    }
    const fn = ARTICLE_MODULES[k];
    if (!fn) throw new Error('article ' + a.slug + ': no builder for module "' + k + '"');
    return fn(aRel, H);
  }).filter(Boolean).join('\n');

  const toc = ARTICLE_MODULES.toc(a, H);
  const villages = (pillar && pillar.villages || []).filter(v => v.url && v.name);

  return '<!DOCTYPE html>\n' +
'<html lang="en">\n' +
'<head>\n' +
'<meta charset="UTF-8">\n' +
'<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
'<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
'<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600&family=Inter:wght@300;400;500;600;700;800&display=swap">\n' +
'\n' +
'<title>' + esc(a.seo.meta_title) + '</title>\n' +
'<meta name="description" content="' + esc(a.seo.meta_desc) + '">\n' +
'<link rel="canonical" href="' + url + '">\n' +
'\n' +
'<!-- Open Graph / answer-engine crawlers -->\n' +
'<meta property="og:type" content="article">\n' +
'<meta property="og:title" content="' + esc(a.seo.meta_title) + '">\n' +
'<meta property="og:description" content="' + esc(a.seo.meta_desc) + '">\n' +
'<meta property="og:url" content="' + url + '">\n' +
'<meta property="og:site_name" content="VIP Home Painting">\n' +
'<meta name="twitter:card" content="summary_large_image">\n' +
'<meta name="robots" content="' + ROBOTS_META + '">\n' +
'\n' +
'<script type="application/ld+json">\n' +
articleJsonLd(a, url) + '\n' +
'</script>\n' +
'\n' +
'<style>\n' +
deepen(BASE_CSS) + '\n' +
deepen(FAQ_CSS) + '\n' +
deepen(CSS) + '\n' +
BLOG_CSS + '\n' +
FILM_CSS + '\n' +
'</style>\n' +
'</head>\n' +
'<body>\n' +
'<div class="page">\n' +
'<a class="skip-link" href="#intro">Skip to content</a>\n' +
'\n' +
'  <header class="topbar">\n' +
'    <a class="top-logo" href="../../">\n' +
'      <img class="logo-brush" src="' + A + '/assets/logos/logo-brush-navy.png" alt="" width="128" height="294" fetchpriority="high"/>\n' +
'      <span class="wm">\n' +
'        <span class="vip"><span>VIP</span> <span>HOME PAINTING</span></span>\n' +
'        <span class="tag">Visualize it. <b>Love it.</b> Paint it.</span>\n' +
'      </span>\n' +
'    </a>\n' +
'    <nav class="top-nav">\n' +
topNav(navCtx(`/${a.city_slug}/${a.pillar_slug}/${a.slug}/`, a.city_slug, A)) + '\n' +
'    </nav>\n' +
'    <a href="' + CFG.phoneHref + '" class="top-phone">\n' +
'      ' + SVG_PHONE + '\n' +
'      ' + CFG.phone + '\n' +
'    </a>\n' +
'  </header>\n' +
'\n' +
'  <div class="pl-wrap">\n' +
'    <header class="pl-masthead">\n' +
'      <div class="pl-kicker"><a href="../" style="color:inherit;text-decoration:none;">' + esc(a.kicker || (a.city_name + ' Guide')) + '</a></div>\n' +
'      <h1 class="pl-title">' + a.title + '</h1>\n' +
'      <p class="pl-sub">' + esc(a.subtitle || '') + '</p>\n' +
'      <div class="pl-byline">\n' +
'        <img src="' + A + '/assets/fabian.jpg" alt="Fabian — Founder, VIP Home Painting"/>\n' +
'        <div class="pl-byline-txt"><b>Fabian</b>Founder, VIP Home Painting' + (a.updated ? ' · Updated ' + esc(a.updated) : '') + '</div>\n' +
'      </div>\n' +
'    </header>\n' +
'\n' +
'    <div class="pl-body">\n' +
'      ' + toc + '\n' +
'      <div class="pl-article">\n' +
body + '\n' +
'      </div>\n' +
'    </div>\n' +
'  </div>\n' +
'\n' +
buildFooter(navCtx(`/${a.city_slug}/${a.pillar_slug}/${a.slug}/`, a.city_slug, A)) + '\n' +
'\n' +
'</div>\n' +
NAV_SCRIPT + '\n' +
'</body>\n' +
'</html>\n';
}


/* Assemble what the shared footer needs for one page. Everything is keyed
   off the city slug, which is what keeps a silo a silo: an Anaheim page can
   only ever be handed Anaheim's villages, guide and cluster. */
function navCtx(fromPath, citySlug, assetBase, bottomLine) {
  const city = (CITIES.cities || []).find(c => c.slug === citySlug);
  const pillar = (BLOG.pillars || []).find(p => p.city_slug === citySlug);
  return {
    from: fromPath,
    link: linker(fromPath),
    citySlug,
    cityName: city ? city.name : citySlug.replace(/\b\w/g, s => s.toUpperCase()),
    communities: (city && city.child_communities) || [],
    hoaUrl: city && city.hoa_page ? `/${citySlug}/${city.hoa_page.slug}/` : '',
    guideUrl: pillar ? `/${citySlug}/${pillar.slug}/` : '',
    articles: pillar ? (pillar.cluster || []).map(a => ({
      title: a.nav_title || a.title_plain || a.slug,
      url: `/${citySlug}/${pillar.slug}/${a.slug}/`
    })) : [],
    bottomLine,
    CITIES, CFG, esc, A: assetBase
  };
}

/* ---------------- SITEMAP + ROBOTS ---------------- */

function buildSitemap() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    /* On the real domain the Orange County page IS the front page (WordPress
       serves it at "/"), so /orange-county-sales-page/ only exists on the
       build site. Listing it on a live build would advertise a 404. */
    ...(CFG.staging
      ? [{ loc: `${CFG.siteBase}/`, priority: '0.8' },
         { loc: `${CFG.siteBase}/orange-county-sales-page/`, priority: '1.0' }]
      : [{ loc: `${CFG.siteBase}/`, priority: '1.0' }]),
    ...SERVICES.map(s => ({ loc: `${CFG.siteBase}/${s.slug}/`, priority: '0.9' })),
    ...CITIES.cities.map(c => ({ loc: `${CFG.siteBase}/${c.slug}/`, priority: '0.95' })),
    ...CITIES.cities.flatMap(c => c.hoa_page ? [{ loc: `${CFG.siteBase}/${c.slug}/${c.hoa_page.slug}/`, priority: '0.85' }] : []),
    ...BLOG.pillars.map(p => ({ loc: `${CFG.siteBase}/${p.city_slug}/${p.slug}/`, priority: '0.8' })),
    ...BLOG.pillars.flatMap(p => (p.cluster || []).map(a => ({ loc: `${CFG.siteBase}/${a.city_slug}/${a.pillar_slug}/${a.slug}/`, priority: '0.7' }))),
    ...DATA.communities.map(c => ({ loc: `${CFG.siteBase}/${c.city || CFG.outputDir}/${c.slug}/`, priority: '0.9' }))
  ];
  const entries = urls.map(u => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function buildRobots() {
  /* A staging build advertises nothing. The noindex tag on every page does the
     real work; withholding the sitemap just avoids inviting a crawl we do not
     want. Flip config.staging to false at launch. */
  if (CFG.staging) {
    return `# STAGING BUILD — not the live site.
# The real site launches on WordPress at viphomepainting.com.
# Every page carries <meta name="robots" content="noindex, nofollow">.
# Flip config.staging to false in communities.json at launch.
User-agent: *
Allow: /
`;
  }
  return `User-agent: *
Allow: /

Sitemap: ${CFG.siteBase}/sitemap.xml
`;
}

/* ---------------- OUTPUT AUDIT ----------------
   The brief validator checks the brief. It cannot see strings hardcoded in
   this generator — which is exactly how "Free Quote" reached a live page.
   This scans the RENDERED output, which is the only thing customers read. */

function auditOutput(html, label) {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const problems = [];
  const hits = (re) => (body.match(re) || []).length;
  if (hits(/\bfree\b/gi)) problems.push('"free" — use "complimentary"');
  if (hits(/\bAI\b/g)) problems.push('"AI" — use "our design team"');
  if (hits(/\bcolour/gi)) problems.push('British "colour" — US spelling');
  if (hits(/aggregateRating|5-Star Rated/gi)) problems.push('review/rating claim — VIP has 9 reviews, unconfirmed');
  if (/\b(averages?)\b[^.]{0,40}\$/i.test(body)) problems.push('market-average price claim');
  const phones = [...new Set(body.match(/\(\d{3}\) \d{3}-\d{4}/g) || [])];
  for (const p of phones) if (p !== CFG.phone) problems.push(`wrong phone "${p}"`);
  if (problems.length) throw new Error(`${label} failed the output audit:\n     - ${problems.join('\n     - ')}`);
}

/* ---------------- VALIDATE + RUN ---------------- */

function validate() {
  const seen = new Set();
  for (const c of DATA.communities) {
    /* A story-layout page is judged on the section order it actually
       renders — the layout's sequence plus its add-ins — not on the
       moduleOrder it carries for its schema. */
    const order = effectiveOrder(c);
    const known = Object.keys(MODULE_BUILDERS);
    /* layout modules are checked by story-layouts.js when they render */
    const unknown = STORY.isLayout(c) ? [] : order.filter(k => !known.includes(k));
    if (unknown.length) {
      throw new Error(`${c.slug}: unknown module(s) [${unknown.join(', ')}] — known: ${known.join(', ')}`);
    }
    if (new Set(order).size !== order.length) {
      throw new Error(`${c.slug}: moduleOrder repeats a module`);
    }
    const key = order.join('>');
    if (seen.has(key)) {
      throw new Error(`${c.slug}: section order duplicates another community's layout (${key}) — every page must have a unique sequential order${STORY.isLayout(c) ? `. Pages sharing story layout ${c.storyLayout} must differ in layoutOptions` : ''}`);
    }
    seen.add(key);
  }
}

function main() {
  validate();
  for (const c of DATA.communities) {
    const dir = path.join(ROOT, c.city || CFG.outputDir, c.slug);
    fs.mkdirSync(dir, { recursive: true });
    const html = buildPage(c);
    auditOutput(html, `irvine/${c.slug}`);
    if (MASTER.isMaster(c)) MASTER.assertAssets(html, `${c.city || CFG.outputDir}/${c.slug}`);
    fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
    console.log(`  ✓ ${c.city || CFG.outputDir}/${c.slug}/index.html  [${STORY.isLayout(c) ? `LAYOUT ${c.storyLayout}: ` : ''}${effectiveOrder(c).join(' → ')}]`);
  }
  for (const city of CITIES.cities) {
    const dir = path.join(ROOT, city.slug);
    fs.mkdirSync(dir, { recursive: true });
    const chtml = buildCityPage(city);
    auditOutput(chtml, `${city.slug} (city)`);
    if (MASTER.isMaster(city)) MASTER.assertAssets(chtml.split('../orange-county-sales-page').join(CFG.assetBase), `${city.slug} (city)`);
    fs.writeFileSync(path.join(dir, 'index.html'), chtml, 'utf8');
    console.log(`  ✓ ${city.slug}/index.html  [CITY: ${STORY.isLayout(city) ? `LAYOUT ${city.storyLayout}: ${STORY.resolveOrder(city).join(' → ')}` : `${(city.layout.module_order||[]).length} modules`}]`);
    if (city.hoa_page) {
      const hdir = path.join(ROOT, city.slug, city.hoa_page.slug);
      fs.mkdirSync(hdir, { recursive: true });
      const hhtml = buildHoaPage(city.hoa_page, city);
      auditOutput(hhtml, `${city.slug}/${city.hoa_page.slug} (hoa)`);
      fs.writeFileSync(path.join(hdir, 'index.html'), hhtml, 'utf8');
      console.log(`  ✓ ${city.slug}/${city.hoa_page.slug}/index.html  [HOA: ${(city.hoa_page.layout.module_order||[]).length} modules]`);
    }
  }
  /* Service pages sit at the root, beside the cities rather than inside one:
     VIP does exterior work across the whole county, not "exterior work in
     Irvine". They link DOWN to the city hubs from their Where We Work module. */
  for (const svc of SERVICES) {
    const sdir = path.join(ROOT, svc.slug);
    fs.mkdirSync(sdir, { recursive: true });
    const shtml = buildServicePage(svc);
    auditOutput(shtml, `${svc.slug} (service)`);
    fs.writeFileSync(path.join(sdir, 'index.html'), shtml, 'utf8');
    console.log(`  ✓ ${svc.slug}/index.html  [SERVICE: ${(svc.layout.module_order || []).length} modules]`);
  }

  for (const pillar of BLOG.pillars) {
    const pdir = path.join(ROOT, pillar.city_slug, pillar.slug);
    fs.mkdirSync(pdir, { recursive: true });
    const phtml = buildPillarPage(pillar);
    auditOutput(phtml, `${pillar.city_slug}/${pillar.slug} (pillar)`);
    fs.writeFileSync(path.join(pdir, 'index.html'), phtml, 'utf8');
    console.log(`  ✓ ${pillar.city_slug}/${pillar.slug}/index.html  [PILLAR: ${(pillar.layout.module_order||[]).length} sections]`);
    for (const art of (pillar.cluster || [])) {
      const adir = path.join(ROOT, art.city_slug, art.pillar_slug, art.slug);
      fs.mkdirSync(adir, { recursive: true });
      const ahtml = buildArticlePage(art, pillar);
      auditOutput(ahtml, `${art.city_slug}/${art.pillar_slug}/${art.slug} (article)`);
      fs.writeFileSync(path.join(adir, 'index.html'), ahtml, 'utf8');
      const words = ahtml.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
      console.log(`  ✓ ${art.city_slug}/${art.pillar_slug}/${art.slug}/index.html  [ARTICLE: ~${words} words]`);
    }
  }
  /* The county page is hand-maintained, which is exactly how its nav drifted:
     it still carried the old flat links after every generated page had moved
     on. Its nav is now written from site-nav.js like everyone else's. */
  {
    const ocPath = path.join(ROOT, 'orange-county-sales-page', 'index.html');
    const START = '<!-- NAV:START', END = '<!-- NAV:END -->';
    let oc = fs.readFileSync(ocPath, 'utf8');
    const s = oc.indexOf(START), e = oc.indexOf(END);
    if (s < 0 || e < 0) throw new Error('county page: NAV:START/NAV:END markers missing — nav cannot be kept in sync');
    const pillar = (BLOG.pillars || [])[0];
    const guides = pillar ? [{ label: `The ${pillar.city_name} Color Guide`, url: `../${pillar.city_slug}/${pillar.slug}/`, strong: true }]
      .concat((pillar.cluster || []).map(a => ({
        label: a.nav_title || a.title_plain || a.slug,
        url: `../${a.city_slug}/${a.pillar_slug}/${a.slug}/`
      }))) : [];
    const nav = topNav({
      isCounty: true, esc, CITIES, CFG, A: '.',
      cityName: (CITIES.cities[0] || {}).name || '', citySlug: (CITIES.cities[0] || {}).slug || '',
      countyLink: (u) => '..' + u,
      countyGuides: guides,
      /* every city's HOA page — real pages, so they lead the Services list */
      countyHoa: (CITIES.cities || []).filter(c => c.hoa_page).map(c => ({
        label: `${c.name} HOA & Common-Area Painting`,
        url: `../${c.slug}/${c.hoa_page.slug}/`,
        strong: true
      })),
      link: (u) => '..' + u
    });
    const head = oc.slice(0, s);
    const marker = oc.slice(s, oc.indexOf('-->', s) + 3);
    let next = head + marker + '\n' + nav + '\n      ' + oc.slice(e);

    /* Same treatment for the footer, and for the same reason. Hand-written, it
       had accumulated 18 links to pages that were never built — including two
       cities outside Orange County entirely. */
    const FS = '<!-- FOOTER:START', FE = '<!-- FOOTER:END -->';
    const fs0 = next.indexOf(FS), fe0 = next.indexOf(FE);
    if (fs0 < 0 || fe0 < 0) throw new Error('county page: FOOTER:START/FOOTER:END markers missing — footer cannot be kept in sync');
    const footer = buildCountyFooter({
      CFG, esc, CITIES,
      link: (u) => '..' + u
    });
    const fMarker = next.slice(fs0, next.indexOf('-->', fs0) + 3);
    next = next.slice(0, fs0) + fMarker + footer + '\n      ' + next.slice(fe0);

    /* Its robots meta is hand-written too, and was the one page still saying
       "index, follow" after the whole generated site went noindex. Sync it.

       Note this file stays noindex even when config.countyIndexable is on. This
       copy is the github.io staging twin, and a twin that invites indexing is
       the exact thing we are avoiding. Only the WordPress copy goes live —
       publish-wp.js applies countyIndexable when it writes rank_math_robots. */
    next = next.replace(
      /<meta name="robots" content="[^"]*">/,
      `<meta name="robots" content="${ROBOTS_META}">`
    );
    if (next !== oc) { fs.writeFileSync(ocPath, next, 'utf8'); }
    console.log(`  ✓ orange-county-sales-page/index.html  [NAV synced: ${(nav.match(/<summary>/g) || []).length} categories]`);
  }

  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), buildSitemap(), 'utf8');
  console.log('  ✓ sitemap.xml');
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), buildRobots(), 'utf8');
  console.log('  ✓ robots.txt');
  console.log(`\nGenerated ${DATA.communities.length} community pages. Preview: node orange-county-sales-page/serve-oc.js then open http://localhost:5460/../irvine/<slug>/ or open the files directly.`);
}

main();
