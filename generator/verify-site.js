#!/usr/bin/env node
/* ============================================================
   VERIFY-SITE — the checks that run against RENDERED output

   validate-brief.js checks the input. This checks the artifact,
   which is where every miss has actually happened: "Free Quote"
   and a fake 5-star rating reached live pages from hardcoded
   generator strings, an absolute /irvine/... link 404'd on the
   GitHub Pages subpath twice, and a whole page type once bypassed
   every check because nothing knew it existed.

   Discovers pages from cities.json + blog.json, so a new city is
   covered the moment it is generated. No page list to update.

     node generator/verify-site.js            all cities
     node generator/verify-site.js anaheim    one city

   Exits non-zero on any failure — safe to gate a publish on.
   ============================================================ */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CITIES = JSON.parse(fs.readFileSync(path.join(__dirname, 'cities.json'), 'utf8'));
const BLOGP = path.join(__dirname, 'blog.json');
const BLOG = fs.existsSync(BLOGP) ? JSON.parse(fs.readFileSync(BLOGP, 'utf8')) : { pillars: [] };
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'communities.json'), 'utf8')).config;
const SERVICES = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'services.json'), 'utf8')).services || []; } catch (e) { return []; } })();

const only = process.argv[2];
let fails = 0, checks = 0;
const bad = m => { console.log('   FAIL  ' + m); fails++; };
const ok  = m => { console.log('   ok    ' + m); checks++; };

/* ---------- what exists ---------- */
const pages = [];   // { file, url, type, city }
for (const c of CITIES.cities) {
  if (only && c.slug !== only) continue;
  const add = (rel, type) => {
    const f = path.join(ROOT, rel, 'index.html');
    if (fs.existsSync(f)) pages.push({ file: f, rel, type, city: c.slug });
  };
  add(c.slug, 'city');
  for (const k of (c.child_communities || [])) {
    const slug = String(k.url || '').split('/').filter(Boolean).pop();
    if (slug) add(`${c.slug}/${slug}`, 'community');
  }
  if (c.hoa_page) add(`${c.slug}/${c.hoa_page.slug}`, 'hoa');
  for (const p of (BLOG.pillars || []).filter(p => p.city_slug === c.slug)) {
    add(`${c.slug}/${p.slug}`, 'pillar');
    for (const a of (p.cluster || [])) add(`${c.slug}/${p.slug}/${a.slug}`, 'article');
  }
}

/* Service pages are county-level: no city, so they sit outside the loop
   above. They still get every check that follows. */
for (const s of SERVICES) {
  const f = path.join(ROOT, s.slug, 'index.html');
  if (fs.existsSync(f)) pages.push({ file: f, rel: s.slug, type: 'service', city: null });
}

if (!pages.length) {
  console.log(`\nnothing generated${only ? ` for "${only}"` : ''} yet — run node generator/generate.js first\n`);
  process.exit(1);
}

const read = p => fs.readFileSync(p.file, 'utf8');
/* Rendered copy only: drop script, style and HTML comments. Comments are build
   notes, not customer-facing text, and flagging "AI crawlers" in a section
   marker is a false positive that trains people to ignore the check. */
const bodyOf = h => h
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<!--[\s\S]*?-->/g, '');

/* What a READER sees: tags removed and whitespace collapsed.
   The copy checks used to run against markup, so any claim split across
   elements was invisible to them. That is how "<div>5</div><span>★</span>
   <div>Star Reviews</div>" and "<div>1<em>yr</em></div><b>Insane Warranty</b>"
   both sat on the front page — a banned rating claim and a warranty
   contradicting every other line on the same page. Read it as prose.

   A client's own words are exempt from the voice rules — you do not edit a
   testimonial to remove "amazing" — so quotes come out before the copy checks. */
const proseOf = h => bodyOf(h)
  .replace(/<(blockquote|p|div)[^>]*class="[^"]*testi-quote[^"]*"[\s\S]*?<\/\1>/g, ' ')
  .replace(/<blockquote[\s\S]*?<\/blockquote>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#\d+;/g, ' ')
  .replace(/\s+/g, ' ');

console.log(`\nVERIFY SITE — ${pages.length} page(s)${only ? `, city "${only}"` : ''}\n`);

/* ---------- 1. links resolve, and none are absolute ---------- */
console.log('1. internal links');
let deadTotal = 0, absTotal = 0;
for (const p of pages) {
  const html = read(p);
  const dir = path.dirname(p.file);
  const hrefs = [...new Set((html.match(/(?:href|src)="([^"]+)"/g) || [])
    .map(s => s.replace(/^(?:href|src)="/, '').replace(/"$/, ''))
    .filter(h => !/^(https?:|tel:|sms:|mailto:|data:|#)/.test(h)))];

  const abs = hrefs.filter(h => h.startsWith('/'));
  if (abs.length) { bad(`${p.rel}: ABSOLUTE link(s) — these 404 on the GitHub Pages subpath: ${abs.join(', ')}`); absTotal += abs.length; }

  const dead = hrefs.filter(h => {
    const t = path.resolve(dir, h.split('#')[0].split('?')[0]);
    return !fs.existsSync(t) && !fs.existsSync(path.join(t, 'index.html'));
  });
  if (dead.length) { bad(`${p.rel}: dead -> ${dead.slice(0, 4).join(', ')}`); deadTotal += dead.length; }
}
if (!deadTotal) ok(`no dead links across ${pages.length} pages`);
if (!absTotal) ok('no absolute links');

/* ---------- 2. banned copy, in rendered body text ----------
   Extracted so the county page gets the identical test. It did not for a
   long time, and "5-Star Rated" sat in the front-page hero badge strip the
   whole while — the exact claim CLAUDE.md bans, on the most visible page on
   the site. A rule that only runs on generated pages is not a rule. */
function copyProblems(body) {
  const hit = (re) => (body.match(re) || []).length;
  const probs = [];
  if (hit(/\bfree\b/gi)) probs.push('"free" (use complimentary)');
  if (hit(/\bAI\b/g)) probs.push('"AI" (use "our design team")');
  if (hit(/\bcolour/gi)) probs.push('British "colour"');
  /* BRAND-VOICE rule 3: never a word the homeowner would not use about her own
     house. "elevation" was caught by Fabian once and removed from ten places,
     then crept back into 122 strings across the briefs, communities, services
     and both module files by 2026-09-29 -- reaching the reader on all 21 pages.
     It came back because the rule lived only in a document, and a rule that
     lives only in a document is advice. This is the gate.
     Say: the front of the house, a side of the house, or a wall. */
  if (hit(/\belevations?\b/gi)) probs.push('"elevation" (BRAND-VOICE rule 3 — say "the front of the house", "a side of the house" or "a wall")');
  /* The rest of BRAND-VOICE rule 3's list. Each has a plain-English equivalent
     that is a STRONGER claim, not a softer one: "the full thickness the
     manufacturer specifies" is checkable, "full wet-mil" is only impressive.
     57 of these were in customer copy on 2026-09-29.

     fascia is deliberately absent from this gate. Fabian's call: it stays in
     estimate language, because she meets the word on her own estimate and a
     line item that names the surface being priced is honest. It was swept out
     of scene-setting prose only, where it was buying nothing. If that ever
     needs enforcing, it cannot be a flat word match -- it has to tell a line
     item from a sentence, which no regex here can do. */
  if (hit(/\bsubstrates?\b/gi)) probs.push('"substrate" (BRAND-VOICE rule 3 — say "the surface")');
  if (hit(/\bwet-?mils?\b/gi)) probs.push('"wet-mil" (BRAND-VOICE rule 3 — say "the full thickness the manufacturer specifies")');
  if (hit(/\bmil\s+thickness\b/gi)) probs.push('"mil thickness" (BRAND-VOICE rule 3 — say "thickness")');
  if (hit(/\bpunch\s+lists?\b/gi)) probs.push('"punch list" (BRAND-VOICE rule 3 — say "the final list")');
  /* VIP has 9 reviews and the rating is unconfirmed, so no star claim of any
     kind ships. The old pattern wanted the digit touching the word; the front
     page wrote it as "5" then "★" then "Star Reviews" in three sibling divs,
     which reads as a 5-star claim and matched nothing. Allow the symbol, the
     separator, and the word order the page actually used. */
  if (/aggregateRating|5-Star Rated|\b\d+(\.\d+)?\s*[★⭐]?\s*stars?\b|[★⭐]\s*stars?\b/i.test(body)) probs.push('rating/review claim');
  /* Registry items 5 and 7 in context/ABOUT-VIP.md: the true project count and
     the real rating are both unknown. "120+ Projects Done" and "100% Clients
     Satisfied" were sitting on the front page as hard numbers anyway. */
  if (/\b\d+\+?\s*Projects\s+(Done|Completed)\b/i.test(body)) probs.push('unverified project-count claim (ABOUT-VIP item 7)');
  if (/\b100%\s*Clients?\s*Satisf/i.test(body)) probs.push('unverifiable "100% satisfied" claim');
  if (/\baverages?\b[^.]{0,40}\$/i.test(body)) probs.push('market-average price claim');
  /* BRAND-VOICE "ALSO AVOID": hype adjectives. Six sat on the front page —
     "Insane 2-Year Warranty", "jaw-dropping masterpiece" — which is the wrong
     register entirely for a five-figure repaint sold to a regret-averse buyer.
     Nothing was checking, because this list was advice rather than a gate. */
  const hype = [...new Set((body.match(/\b(amazing|incredible|stunning|jaw-dropping|insane|unbeatable|world-class|cutting-edge|revolutionary|game-chang\w+)\b/gi) || [])
    .map(w => w.toLowerCase()))];
  if (hype.length) probs.push(`hype adjective(s) BRAND-VOICE bans: ${hype.join(', ')}`);
  /* Compare digits, not spelling. The Step Five block writes the number as
     "(909)&nbsp;312&#8209;5400" so it never wraps; proseOf turns those entities
     into spaces, and a plain-hyphen pattern let the old number sit on 20 pages
     after the phone changed (2026-10-21). */
  const cfgDigits = CFG.phone.replace(/\D/g, '');
  for (const ph of [...new Set(body.match(/\(\d{3}\)[\s ]*\d{3}[\s \-‑]+\d{4}/g) || [])]) {
    if (ph.replace(/\D/g, '') !== cfgDigits) probs.push(`wrong phone "${ph}"`);
  }
  /* The warranty length was hardcoded in generator source in 14 places and went
     stale the moment Fabian changed it. It lives in config now; this asserts the
     pages actually agree, and that no ${CFG...} placeholder leaked out unrendered.

     Matching only "N-Year Warranty" was too literal: the front page's stat card
     said "1" then "yr" then "Insane Warranty", contradicting the 2-Year promise
     made four times elsewhere on the same page. Read the number and the unit
     wherever they sit within a few words of "Warranty". */
  const cfgYears = parseInt(CFG.warranty, 10);
  const wrongWarranty = [...body.matchAll(/\b(\d+)\s*-?\s*(?:year|yr)s?\b[^.<]{0,24}?warranty\b/gi)]
    .filter(m => parseInt(m[1], 10) !== cfgYears)
    .map(m => m[0].trim());
  if (wrongWarranty.length) probs.push(`warranty says "${[...new Set(wrongWarranty)].join('", "')}" but config says "${CFG.warranty}"`);
  if (/\$\{[A-Za-z.]+\}/.test(body)) probs.push('an unrendered ${...} placeholder is visible on the page');
  /* A missing template field renders as the literal word "undefined". Six of
     them shipped onto every Anaheim community page — one as an <h2> — because
     the two clusters use different key names for the same data ({p,s} versus
     {problem,solution}) and nothing was checking the rendered output. */
  if (/\bundefined\b/.test(body)) probs.push('the literal word "undefined" is on the page — a template field is missing');
  return probs;
}

console.log('\n2. copy rules (rendered text, not source)');
let copyBad = 0;
for (const p of pages) {
  const probs = copyProblems(proseOf(read(p)));
  if (probs.length) { bad(`${p.rel}: ${probs.join(' · ')}`); copyBad++; }
}
if (!copyBad) ok(`no banned copy; warranty reads "${CFG.warranty}" on every page`);

/* ---------- 3. schema parses; FAQ matches what is visible ---------- */
console.log('\n3. structured data');
let schemaBad = 0;
for (const p of pages) {
  const html = read(p);
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!m) { bad(`${p.rel}: no JSON-LD`); schemaBad++; continue; }
  let graph;
  try { graph = JSON.parse(m[1])['@graph'] || []; }
  catch (e) { bad(`${p.rel}: JSON-LD does not parse — ${e.message}`); schemaBad++; continue; }

  const faqNode = graph.find(x => x['@type'] === 'FAQPage');
  const visible = (html.match(/<details class="faq-item"/g) || []).length;
  if (faqNode && faqNode.mainEntity.length !== visible) {
    bad(`${p.rel}: FAQ schema has ${faqNode.mainEntity.length} but ${visible} are visible — they must match`);
    schemaBad++;
  }
  if (faqNode && faqNode.mainEntity.some(q => /<[a-z/]/i.test(q.acceptedAnswer.text))) {
    bad(`${p.rel}: HTML tags left inside FAQ schema text`); schemaBad++;
  }
  if (JSON.stringify(graph).includes('aggregateRating')) { bad(`${p.rel}: aggregateRating in schema`); schemaBad++; }

  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!canon || !canon.endsWith(`/${p.rel}/`)) { bad(`${p.rel}: canonical is "${canon}"`); schemaBad++; }
}
if (!schemaBad) ok('schema parses, FAQs match, canonicals self-reference');

/* ---------- 4. the silo rule ---------- */
console.log('\n4. silo rule');
const citySlugs = CITIES.cities.map(c => c.slug);
let siloBad = 0;
for (const p of pages) {
  const html = read(p);
  /* County-level pages (services) sit ABOVE the cities and link down to all
     of them by design — same as the front page. The silo rule is about one
     city's page reaching into another city's children, which needs a city. */
  if (!p.city) continue;
  for (const other of citySlugs.filter(s => s !== p.city)) {
    const child = new RegExp(`href="[^"]*${other}/[a-z0-9-]+/`, 'g');
    const hits = (html.match(child) || []).filter(h => !/(guide|hoa-painting)\/"?$/.test(h));
    if (hits.length) { bad(`${p.rel} links into ${other}'s child pages — silos must not cross`); siloBad++; break; }
  }
}
if (!siloBad) ok('no page links into another city\'s child pages');

/* ---------- 5. nav + footer are the shared build ---------- */
console.log('\n5. navigation');
/* Cities, Neighborhoods and Services exist for every city. Guides only exists
   once that city has a pillar — a city without a guide should not fail, and
   faking the menu to satisfy a checker would be worse than missing it. */
const ALWAYS = ['Cities', 'Neighborhoods', 'Services'];
let navBad = 0;
for (const p of pages) {
  const html = read(p);
  const nav = (html.match(/<nav class="top-nav">([\s\S]*?)<\/nav>/) || [])[1] || '';
  const cats = (nav.match(/<summary>([^<]*)<\/summary>/g) || []).map(s => s.replace(/<[^>]*>/g, ''));
  const hasPillar = (BLOG.pillars || []).some(x => x.city_slug === p.city);
  /* A service page belongs to the county, not a city, so 'Neighborhoods' —
     which means THIS city's neighbourhoods — has no meaning on it. Same
     reasoning as the front page. */
  const want = !p.city ? ['Cities', 'Services']
    : hasPillar ? ['Cities', 'Neighborhoods', 'Guides', 'Services'] : ALWAYS;
  if (JSON.stringify(cats) !== JSON.stringify(want)) {
    bad(`${p.rel}: nav is ${JSON.stringify(cats)}, expected ${JSON.stringify(want)}`);
    navBad++;
  }
  if (!/<div class="f-col-label">/.test(html)) { bad(`${p.rel}: no footer columns`); navBad++; }
}
if (!navBad) {
  const withGuide = [...new Set(pages.filter(p => (BLOG.pillars || []).some(x => x.city_slug === p.city)).map(p => p.city))];
  ok(`all ${pages.length} pages carry the shared nav and footer`);
  ok(`Guides menu present only where a pillar exists (${withGuide.join(', ') || 'none'})`);
}

/* ---------- 6. every pillar card has a real article ---------- */
console.log('\n6. pillar → cluster');
let clusterBad = 0;
for (const p of (BLOG.pillars || [])) {
  if (only && p.city_slug !== only) continue;
  const built = new Set((p.cluster || []).map(a => a.slug));
  for (const card of (p.articles || [])) {
    const mm = String(card.url || '').match(new RegExp(`^/${p.city_slug}/${p.slug}/([^/]+)/$`));
    if (mm && !built.has(mm[1])) { bad(`${p.city_slug}/${p.slug}: card "${mm[1]}" has no article — it would 404`); clusterBad++; }
  }
}
if (!clusterBad) ok('every pillar card points at a real article');

/* ---------- 7. module_order uniqueness ---------- */
/* ---------- 7. indexation posture matches the config ---------- */
console.log('\n7. indexation posture');
const wantNoindex = !!CFG.staging;
let postureBad = 0;
for (const p of pages) {
  const html = read(p);
  const tag = (html.match(/<meta name="robots" content="([^"]*)">/) || [])[1] || '';
  const isNoindex = /noindex/i.test(tag);
  if (wantNoindex && !isNoindex) { bad(`${p.rel}: config.staging is true but this page says "${tag}"`); postureBad++; }
  if (!wantNoindex && isNoindex) { bad(`${p.rel}: LIVE build but this page is noindex — it will not rank`); postureBad++; }
}
if (!postureBad) {
  ok(wantNoindex
    ? `staging build — all ${pages.length} pages noindex, nothing will be indexed`
    : `live build — all ${pages.length} pages indexable`);
}
/* the county page is hand-maintained and was the one that drifted */
const ocFile = path.join(ROOT, 'orange-county-sales-page', 'index.html');
if (fs.existsSync(ocFile)) {
  const octag = (fs.readFileSync(ocFile, 'utf8').match(/<meta name="robots" content="([^"]*)">/) || [])[1] || '';
  /* This file is the staging twin, so it tracks config.staging like every other
     page. config.countyIndexable applies only to the WordPress copy and is
     applied by publish-wp.js, never here — a staging twin that invites indexing
     is the thing we are avoiding. */
  /noindex/i.test(octag) === wantNoindex
    ? ok(`county page matches (${octag})`)
    : bad(`county page says "${octag}" but config.staging is ${CFG.staging}`);
  if (CFG.countyIndexable) {
    ok('countyIndexable on — the WordPress front page will publish index,follow');
  }
}

/* ---------------------------------------------------------------
   The county page is the front page and the top of the silo, but it
   is hand-maintained, so none of the checks above see it. Everything
   here is something that was actually wrong on it: a badge <img> with
   both the wrong path and the wrong filename, a canonical still
   pointing at the build site, and a "Where We Work" section of dead
   divs that linked to none of the pages below it.
   --------------------------------------------------------------- */
/* ---------------------------------------------------------------
   Local-SEO invariants. Dedicated service pages are the #1 local
   organic factor and the #2 AI-visibility factor, and the specific
   schema subtype plus a readable NAP are what make a service-area
   business parse as one business across Google, Bing and the answer
   engines. All three are easy to lose in a refactor and invisible
   when you do.
   --------------------------------------------------------------- */
console.log('\n8. local SEO');
let seoBad = 0;
for (const p of pages) {
  const h = read(p);
  const probs = [];

  /* HousePainter is the schema.org subtype for a painting business.
     HomeAndConstructionBusiness is its generic parent — valid, but it tells
     Google less about what the business actually does. */
  if (/"@type":\s*"HomeAndConstructionBusiness"/.test(h)) probs.push('generic HomeAndConstructionBusiness instead of HousePainter');
  if (!/"@type":\s*"HousePainter"/.test(h)) probs.push('no HousePainter schema');

  /* Name, locality and phone have to be readable on the page, not only
     inside JSON-LD — crawlers and answer engines read the rendered text. */
  const visible = h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  if (!/Anaheim, CA/.test(visible)) probs.push('base locality not visible in page text (NAP)');

  /* A community page must name ITS OWN city, not another one. Every Anaheim
     community page used to say Irvine 25 times — in the visible copy, the geo
     meta, the schema containedInPlace and areaServed, and a breadcrumb that
     linked to /irvine/. Nothing caught it because nothing was looking. */
  if (p.city) {
    const cityRec = (CITIES.cities || []).find(x => x.slug === p.city) || {};
    const mine = cityRec.name;
    const others = (CITIES.cities || []).filter(x => x.slug !== p.city).map(x => x.name);

    const geo = (h.match(/name="geo\.placename" content="([^"]*)"/) || [])[1] || '';
    if (mine && geo && !geo.includes(mine)) {
      probs.push(`geo.placename says "${geo}" on a ${mine} page`);
    }

    /* Schema is the most machine-readable way to tell Google the wrong thing,
       so it is checked separately from the visible copy. Nav and footer links
       to other cities are correct — cities link across — so only the JSON-LD
       block is inspected here. */
    const ld = (h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1] || '';
    for (const other of others) {
      if (new RegExp(`"name":\\s*"(?:[^"]*,\\s*)?${other}(?:,\\s*CA)?"`).test(ld)) {
        probs.push(`schema names ${other} on a ${mine} page`);
      }
    }
  }
  if (!new RegExp(CFG.phone.replace(/[()]/g, '\\$&')).test(visible)) probs.push('phone not visible in page text (NAP)');

  /* An address in a city VIP does not operate from is a fabricated location:
     a GBP suspension risk, and the reason this check exists at all. */
  const badLocality = (h.match(/"addressLocality":\s*"([^"]+)"/g) || [])
    .filter(m => !/Anaheim/.test(m));
  if (badLocality.length) probs.push(`addressLocality is not Anaheim: ${badLocality.join(', ')}`);

  if (probs.length) { bad(`${p.rel}: ${probs.join(' · ')}`); seoBad++; }
}
if (!seoBad) ok(`HousePainter schema, visible NAP and Anaheim-only address on all ${pages.length} pages`);

console.log('\n9. county page (front page, hand-maintained)');
if (!fs.existsSync(ocFile)) {
  bad('orange-county-sales-page/index.html is missing');
} else {
  const oc = fs.readFileSync(ocFile, 'utf8');
  const ocDir = path.dirname(ocFile);

  // every local asset it references must exist on disk
  const missing = [];
  for (const m of oc.matchAll(/(?:src|href)="((?!https?:|tel:|sms:|mailto:|#|data:)[^"]+)"/g)) {
    const ref = m[1].split(/[?#]/)[0];
    if (!ref || ref.endsWith('/')) continue;              // directory links handled below
    if (!fs.existsSync(path.resolve(ocDir, ref))) missing.push(ref);
  }
  missing.length
    ? missing.forEach(r => bad(`county page references a file that does not exist: ${r}`))
    : ok('every asset the county page references exists on disk');

  // it must link DOWN to each city hub, or the silo has no top
  const noLink = CITIES.cities.filter(c => !oc.includes(`../${c.slug}/`));
  noLink.length
    ? noLink.forEach(c => bad(`county page never links down to /${c.slug}/`))
    : ok(`links down to all ${CITIES.cities.length} city hubs (${CITIES.cities.map(c => c.slug).join(', ')})`);

  // and every city link it does carry has to resolve
  const dead = [];
  for (const m of oc.matchAll(/href="(\.\.\/[^"]+\/)"/g)) {
    if (!fs.existsSync(path.resolve(ocDir, m[1], 'index.html'))) dead.push(m[1]);
  }
  dead.length
    ? [...new Set(dead)].forEach(d => bad(`county page links to a page that does not exist: ${d}`))
    : ok('no dead internal links');

  /* Absolute "/foo/" links are the specific shape that rotted: 18 of them, every
     one pointing at a page that was never built. On the build site they 404 on
     the subpath too. Allow only paths that exist. */
  const absDead = [...new Set([...oc.matchAll(/href="(\/[^"#][^"]*)"/g)].map(m => m[1]))]
    .filter(u => !fs.existsSync(path.join(ROOT, u, 'index.html')));
  absDead.length
    ? absDead.forEach(u => bad(`county page has an absolute link to a page that does not exist: ${u}`))
    : ok('no absolute links to missing pages');

  /* href="#" is a link that looks clickable and does nothing. There were eight
     on this page, including the final "Get My Complimentary Quote Now" button —
     the last thing a visitor sees, going nowhere. Nothing above catches it:
     it is not dead (it resolves to the page) and not absolute. */
  const hashOnly = (oc.match(/href="#"/g) || []).length;
  hashOnly
    ? bad(`county page has ${hashOnly} link(s) with href="#" — clickable, does nothing`)
    : ok('no href="#" dead links');

  /* A skip link is the first thing a keyboard user hits; if its target does not
     exist it is worse than absent, because focus goes nowhere. */
  const skip = (oc.match(/<a class="skip-link" href="#([^"]+)"/) || [])[1];
  if (!skip) bad('county page has no skip link');
  else new RegExp(`id="${skip}"`).test(oc)
    ? ok(`skip link resolves to #${skip}`)
    : bad(`skip link points at #${skip}, which does not exist on the page`);

  /* the same copy rules the 18 generated pages get */
  const ocProbs = copyProblems(proseOf(oc));
  ocProbs.length
    ? ocProbs.forEach(p => bad(`county page: ${p}`))
    : ok('no banned copy on the county page');

  // canonical must name the real domain, never the build host
  const canon = (oc.match(/<link rel="canonical" href="([^"]*)"/) || [])[1] || '';
  /github\.io/.test(canon)
    ? bad(`county canonical still points at the build site: ${canon}`)
    : ok(`canonical is ${canon || 'MISSING'}`);
}

console.log('\n10. doorway-page guard');
const seen = new Map();
let dupe = 0;
for (const c of CITIES.cities) {
  for (const p of (BLOG.pillars || []).filter(x => x.city_slug === c.slug)) {
    for (const a of (p.cluster || [])) {
      const key = c.slug + ':' + (a.layout && a.layout.module_order || []).join('>');
      if (seen.has(key)) { bad(`${a.slug} shares a section order with ${seen.get(key)}`); dupe++; }
      seen.set(key, a.slug);
    }
  }
}
if (!dupe) ok('no two pages in a city share a section order');

console.log('\n11. paint-can rule');
/* A scheme colour is never a flat chip. Every surface that shows one -- the
   hero nameplate, the visualiser grid and its Now Showing stamp, the band
   cards, the lightbox -- renders `.paint-can`: a real can-top photograph with
   the colour blended onto the paint surface. Rule: context/BRAND-VOICE.md.
   This is an OUTPUT check because the flat chips it replaced were invisible
   to anything that only reads the brief (D-04). */
{
  const FLAT = [
    ['.swatch-mini',    'class="swatch-mini"'],
    ['.cand-card .sw',  'class="sw" style="background'],
    ['.hr-nameplate .sw', 'class="sw" id="hrSw"'],
  ];
  let flat = 0, missing = 0;
  for (const pg of pages.concat([{ file: ocFile, rel: '/' }])) {
    const html = fs.readFileSync(pg.file, 'utf8');
    /* Keyed to MARKUP, not to the stylesheet: the articles carry the hero
       CSS without the hero itself, and matching rule text called that a
       failure. `data-sw=` only ever appears on a real scheme element. */
    const showsScheme = /data-sw="/.test(html);
    const hasCans = /class="[^"]*\bpaint-cans?\b/.test(html);
    if (showsScheme && !hasCans) {
      bad(`${pg.rel} shows scheme colours but renders no .paint-can`);
      missing++;
    }
    for (const [label, needle] of FLAT) {
      if (html.includes(needle)) { bad(`${pg.rel} still renders a flat colour chip (${label})`); flat++; }
    }
  }
  if (!flat && !missing) ok('every scheme colour renders as a paint can, no flat chips');
  /* the can photo itself must resolve, at whatever depth the page sits */
  let broken = 0;
  for (const pg of pages.concat([{ file: ocFile, rel: '/' }])) {
    const html = fs.readFileSync(pg.file, 'utf8');
    const m = html.match(/url\('([^']*can-top\.jpg)'\)/);
    if (!m) continue;
    const abs = path.resolve(path.dirname(pg.file), m[1]);
    if (!fs.existsSync(abs)) { bad(`${pg.rel} can-top.jpg does not resolve: ${m[1]}`); broken++; }
  }
  if (!broken) ok('can-top.jpg resolves from every page that uses it');
  /* The master's warranty seal images say "OUR INSANE 1-YEAR WARRANTY" in
     their pixels: wrong length, hype word. Generated pages draw the seal in
     type from config.warranty instead (master-modules.js, warrantySeal). */
  const SEALS = /vip-warranty-laurel-web\.png|badge-warranty\.png/;
  let seals = 0;
  for (const pg of pages) {
    if (SEALS.test(fs.readFileSync(pg.file, 'utf8'))) { bad(`${pg.rel} uses a warranty seal image that says "1-YEAR"`); seals++; }
  }
  if (!seals) ok('no generated page shows the "1-YEAR" warranty seal image');
  if (SEALS.test(fs.readFileSync(ocFile, 'utf8'))) console.log('   note  county page still shows the seal image that reads "OUR INSANE 1-YEAR WARRANTY" (hand-maintained; needs a 2-year image)');
}

console.log('\n12. headline contract');
/* HEADLINE-FORMULAS.md Part 0. Scoped to sections marked `data-story` --
   headlines whose job is to be READ. Signposts (FAQ, testimonials, service
   areas) are deliberately out of scope: several earn their keep as keyword
   and AI-citation surfaces, and a formula there costs more in search than it
   gains in persuasion.
   Only the provable half is enforced. Whether a headline forces the read or
   opens real intrigue is the writer's job -- no gate can score that. */
{
  const ALLOWED_NUMS = ['30', '2', '11', '3', '5', '47', '60/30/10', '8', '15', '4.75']; // 47 = homes, Fabian 2026-12-02
  const HYPE = ['amazing', 'incredible', 'stunning', 'jaw-dropping', 'exceptional', 'irresistible'];
  let bad12 = 0, withNum = 0, total = 0;
  const longOnes = [];
  const perPageCount = [];
  for (const pg of pages.concat([{ file: ocFile, rel: '/' }])) {
    const html = fs.readFileSync(pg.file, 'utf8');
    let pgTotal = 0, pgNum = 0;
    const secs = html.match(/<section[^>]*data-story[^>]*>[\s\S]*?<\/section>/g) || [];
    for (const sec of secs) {
      const hs = sec.match(/<h[12][^>]*>[\s\S]*?<\/h[12]>/g) || [];
      for (const raw of hs) {
        const t = raw.replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ')
                     .replace(/\s+/g, ' ').trim();
        if (!t) continue;
        total++;
        const nums = t.match(/\d+(?:\.\d+)?/g) || [];
        if (nums.length) withNum++;
        pgTotal++; if (nums.length) pgNum++;
        for (const n of nums) {
          if (!ALLOWED_NUMS.includes(n)) {
            bad12++; bad(`${pg.rel}: headline uses an unapproved number "${n}" -- ${t.slice(0, 54)}`);
          }
        }
        if (/^(we|our)\b/i.test(t)) {
          bad12++; bad(`${pg.rel}: story headline opens with We/Our, not about her -- ${t.slice(0, 54)}`);
        }
        const hit = HYPE.find(w => new RegExp('\\b' + w + '\\b', 'i').test(t));
        if (hit) {
          bad12++; bad(`${pg.rel}: hype adjective "${hit}" in a headline -- ${t.slice(0, 54)}`);
        }
        /* NO WORD-COUNT FAIL. A previous pass invented a 15-word ceiling as a
           proxy for Rule 3 and then used it to overwrite Fabian's own H1 --
           which was long, and simple, and correct. "Keep it simple" is one
           idea in plain words; length is a bad proxy for it and this gate has
           no business scoring it. Same class as intrigue and forces-the-read:
           the writer owns it. Reported, never failed. */
        if (t.split(' ').length > 20) longOnes.push(`${pg.rel}: ${t.split(' ').length}w`);
      }
    }
    if (pgTotal) perPageCount.push({ rel: pg.rel, total: pgTotal, num: pgNum });
  }
  if (!bad12) ok(`${total} story headlines: approved numbers only, none open We/Our, no hype`);
  if (longOnes.length) console.log(`   note  ${longOnes.length} headline(s) over 20 words — a length note, not a failure: ${longOnes.slice(0,3).join(', ')}`);
  /* Essential 2 -- numbers are structural. Measured PER PAGE, and only where
     the sample can carry a ratio: the syndicated pages hold a single story
     headline each, and "a third of one headline" means nothing. Site-wide
     averaging just let 12 copies of one shared headline outvote the page
     where the story copy actually lives. */
  let thin = 0;
  for (const r of perPageCount) {
    if (r.total < 3) continue;
    if (r.num * 3 < r.total) {
      thin++; bad(`${r.rel}: only ${r.num} of ${r.total} story headlines carry a number (Essential 2 wants a third)`);
    }
  }
  const graded = perPageCount.filter(r => r.total >= 3).length;
  if (!thin) ok(`Essential 2 holds on all ${graded} page(s) with enough story headlines to grade`);
}

/* ---------- 13. one phone number, in every form it is written ---------- */
/* The copy check reads prose only, so it cannot see a number inside a script
   string ("text it to (909) 312-5400" in the Step Five fallback) or a tel:
   link. When the phone changed on 2026-10-21 both kinds survived. This reads
   the raw HTML of every page, the county page included, entities and all. */
console.log('\n13. phone number');
{
  const want = CFG.phone.replace(/\D/g, '');
  const sep = '(?:&nbsp;|&#160;|&#8209;|&#8211;|[\\s\\u00a0\\u2011.\\-])*';
  const shown = new RegExp(`\\(\\d{3}\\)${sep}\\d{3}${sep}\\d{4}`, 'g');
  let phoneBad = 0;
  const all = [...pages.map(p => ({ rel: path.relative(ROOT, p.file), html: read(p) })),
    { rel: 'orange-county-sales-page/index.html', html: fs.readFileSync(ocFile, 'utf8') }];
  for (const { rel, html } of all) {
    const found = new Set();
    for (const m of html.match(shown) || []) if (m.replace(/&#\d+;|&nbsp;/g, '').replace(/\D/g, '') !== want) found.add(m);
    for (const m of html.match(/tel:\+?\d{10,11}/g) || []) if (m.replace(/\D/g, '').slice(-10) !== want) found.add(m);
    if (found.size) { phoneBad++; bad(`${rel}: other phone number(s) ${[...found].join(', ')} — config.phone is ${CFG.phone}`); }
  }
  if (!phoneBad) ok(`only ${CFG.phone} appears — text, tel: links and scripts — on all ${all.length} pages`);
}

console.log('');
if (fails) {
  console.log(`✗ FAILED — ${fails} problem(s). Do not publish until these are clear.\n`);
  process.exit(1);
}
console.log(`✓ PASSED — ${checks} checks clean across ${pages.length} pages\n`);
process.exit(0);
