/* VIP Before & After film engine.
   Draws the story in story.js as a pure function of time, so the same film
   plays live on the sales page and records frame-by-frame into the MP4s for
   posts (see record.js). Nothing here is client-specific.

   SCENES (seconds)                                         storyboard #
     0–3    hook: their house, their photo                     1
     3–6    every scheme they saw, ending on theirs            2
     6–10   the problem: choosing from a sample                3
     10–12  the options arrive around the house                4
     12–16  Step 1 · Color scheme                              5
     16–19  Step 2 · Lighting                                  6
     19–22  Step 3 · Texture & Material                        7
     22–25  Step 4 · Finishing touches                         8
     25–33  the crew: masking, spraying, installing, finishing 9
     33–37  their home: before → after                        10
     37–40  call to action                                     11 */
(function () {
  'use strict';
  var T = { grid: 3, problem: 6, options: 10, steps: [12, 16, 19, 22], crew: 25, home: 33, cta: 37, dur: 40 };
  var DUR = T.dur, STEP_AT = T.steps, STEP_END = [16, 19, 22, 25];

  // ---- timing helpers -------------------------------------------------
  function clamp(x, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, x)); }
  function ramp(t, a, b) { return clamp((t - a) / (b - a)); }
  function io(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function out(x) { return 1 - Math.pow(1 - x, 3); }
  function env(t, a, b, f) { f = f || .35; return Math.min(out(ramp(t, a, a + f)), 1 - io(ramp(t, b - f, b))); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function lerpR(r1, r2, p) { return r1.map(function (v, i) { return lerp(v, r2[i], p); }); }

  // when each step's choice lands on the house
  function landAt(i) { return i === 0 ? STEP_AT[0] + 2.2 : STEP_AT[i] + 1.0; }
  function flyAt(i) { return i === 0 ? [STEP_AT[0] + 1.8, STEP_AT[0] + 2.4] : [STEP_AT[i] + .6, STEP_AT[i] + 1.2]; }

  // ---- layouts per format --------------------------------------------
  var LAYOUT = {
    '16x9': { W: 1920, H: 1080, mode: 'frame',
      house: [330, 150, 1260, 712], full: [0, 0, 1920, 1080], caps: [390, 560, 1120, 270],
      grid: [120, 100, 1680, 880, 4],
      trays: { scheme: [330, 26, 1260, 104, 'row', 'top'], lighting: [52, 180, 250, 652, 'col', 'left'],
               texture: [1618, 180, 250, 652, 'col', 'right'], finish: [330, 884, 1260, 168, 'row', 'bottom'] } },
    '9x16': { W: 1080, H: 1920, mode: 'swap',
      house: [40, 600, 1000, 640], full: [0, 560, 1080, 1100], caps: [70, 110, 940, 400],
      grid: [40, 560, 1000, 1290, 3],
      trays: { scheme: [40, 1320, 1000, 500, 'col', 'bottom'], lighting: [40, 1320, 1000, 500, 'row', 'bottom'],
               texture: [40, 1320, 1000, 500, 'row', 'bottom'], finish: [40, 1320, 1000, 500, 'row', 'bottom'] } },
    '4x5': { W: 1080, H: 1350, mode: 'swap',
      house: [40, 290, 1000, 580], full: [0, 290, 1080, 1060], caps: [60, 40, 960, 230],
      grid: [40, 290, 1000, 1020, 3],
      trays: { scheme: [40, 910, 1000, 400, 'col', 'bottom'], lighting: [40, 910, 1000, 400, 'row', 'bottom'],
               texture: [40, 910, 1000, 400, 'row', 'bottom'], finish: [40, 910, 1000, 400, 'row', 'bottom'] } }
  };

  function el(tag, cls, parent, html) {
    var e = document.createElement(tag); if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function place(e, r) { e.style.left = r[0] + 'px'; e.style.top = r[1] + 'px'; e.style.width = r[2] + 'px'; e.style.height = r[3] + 'px'; }
  function cans(list, parent) { var w = el('div', 'vf-cans', parent); list.forEach(function (c) { el('span', 'vf-can', w).style.setProperty('--c', c); }); return w; }

  function Film(root, story, base) {
    var self = this, ratio = root.getAttribute('data-ratio') || '16x9', L = LAYOUT[ratio];
    base = base || '';
    this.root = root; this.base = base; this.L = L; this.story = story; this.t = 0;
    var stage = this.stage = el('div', 'vf-stage', root);
    stage.style.width = L.W + 'px'; stage.style.height = L.H + 'px';

    // house window + its photo layers. Each change of photo is its own layer,
    // faded in over the last one, so the house itself never moves.
    var house = this.house = el('div', 'vf-house', stage);
    var zoom = this.zoom = el('div', 'vf-zoom', house);
    var I = story.img;
    this.layers = [[0, I.before, .6], [landAt(0), I.scheme, .7], [landAt(1), I.lighting, .7],
      [landAt(2), I.texture, .7], [landAt(3), I.finish, .7], [T.home + .2, I.before, .35]
    ].map(function (d) { var e = el('div', 'vf-layer', zoom); e.style.backgroundImage = 'url(' + base + d[1] + ')'; return { at: d[0], dur: d[2], e: e }; });
    this.after = el('div', 'vf-layer', zoom); this.after.style.backgroundImage = 'url(' + base + I.finish + ')';
    this.tint = el('div', 'vf-tint', zoom);                // scene 3: the wrong color
    this.sweep = el('div', 'vf-sweep', house);
    if (ratio === '16x9') el('div', 'vf-scrim', house);
    this.wipe = el('div', 'vf-wipe', house);
    this.baL = el('div', 'vf-ba l', house, 'Before'); this.baR = el('div', 'vf-ba r', house, 'After');
    this.chip = el('div', 'vf-chip', house, 'Before');
    if (story.tag) el('div', 'vf-tag', house, esc(story.tag));
    this.sample = el('div', 'vf-sample', house); cans(['#D9A27A'], this.sample);
    el('div', 'vf-sample-label', this.sample, 'Sample');

    // scene 9: the crew. Real clips when given, labeled placeholders until then.
    var crew = this.crew = el('div', 'vf-crew', house);
    this.cuts = (story.crew ? story.crew.cuts : []).map(function (name, i) {
      var c = el('div', 'vf-cut', crew), clip = story.crew.clips && story.crew.clips[i];
      if (clip) { var v = el('video', '', c); v.src = base + clip; v.muted = true; v.playsInline = true; v.preload = 'auto'; }
      else el('div', 'vf-cut-ph', c, '<span>Footage · ' + esc(name) + '</span>');
      el('div', 'vf-cut-label', c, '<em>' + (i + 1) + '</em>' + esc(name));
      return { e: c, v: c.querySelector('video') };
    });

    // scene 2: every scheme, rendered on their house
    var g = L.grid, grid = this.grid = el('div', 'vf-grid', stage); place(grid, g);
    grid.style.gridTemplateColumns = 'repeat(' + g[4] + ', 1fr)';
    this.tiles = (story.allSchemes || []).map(function (s) {
      var t = el('div', 'vf-tile', grid);
      t.style.backgroundImage = 'url(' + base + '../viz-photos/scheme-' + s[1] + '.jpg)';
      el('span', '', t, esc(s[0])); return t;
    });
    if (story.gridLabel) el('div', 'vf-tile vf-tile-label', grid, '<b>' + esc(story.gridLabel.line) + '</b><em>' + esc(story.gridLabel.accent) + '</em>');

    // option trays
    this.trays = story.steps.map(function (step) {
      var r = L.trays[step.key], tray = el('div', 'vf-tray' + (r[4] === 'col' ? ' col' : ''), stage);
      place(tray, r);
      var cards = step.options.map(function (o) {
        var c = el('div', 'vf-card' + (o.cans ? ' scheme' : ''), tray);
        if (o.cans) cans(o.cans, c); else el('div', 'vf-thumb', c).style.backgroundImage = 'url(' + base + o.thumb + ')';
        el('div', 'vf-name', c, esc(o.name));
        var st = null; if (o.out) { st = el('div', 'vf-strike', c); el('i', '', st); el('span', '', st, esc(o.out)); }
        var ck = el('div', 'vf-check', c, '&#10003;');
        return { e: c, o: o, strike: st, check: ck };
      });
      return { step: step, e: tray, r: r, cards: cards, chosen: step.options.findIndex(function (o) { return o.chosen; }) };
    });

    // captions
    var caps = el('div', 'vf-caps', stage); place(caps, L.caps);
    function cap(a, b, eyebrow, title, accent, meta, sub, who) {
      var c = el('div', 'vf-cap', caps);
      if (who && story.client) {
        var w = el('div', 'vf-who', c);
        el('img', '', w).src = base + story.client.photo;
        el('div', '', w, '<b>' + esc(story.client.name) + '</b><span>' + esc(story.client.place) + '</span>');
      }
      if (eyebrow) el('div', 'vf-eyebrow', c, esc(eyebrow));
      el('div', 'vf-title', c, esc(title) + (accent ? '<span class="vf-accent">' + esc(accent) + '</span>' : ''));
      if (meta) el('div', 'vf-meta', c, esc(meta));
      if (sub) el('div', 'vf-sub', c, esc(sub));
      return { a: a, b: b, e: c };
    }
    var s = story.steps, ch = function (i) { return s[i].options[s[i].options.findIndex(function (o) { return o.chosen; })]; };
    this.caps = [cap(.3, T.grid - .05, null, story.hook.line, story.hook.accent, null, null, true)];
    if (ratio !== '16x9' && story.gridLabel) this.caps.push(cap(T.grid + .2, T.problem - .1, 'Every scheme, on their house', story.gridLabel.line, story.gridLabel.accent));
    if (story.problem) {
      this.caps.push(cap(T.problem + .1, T.problem + 2.0, story.problem[0].eyebrow, story.problem[0].line, story.problem[0].accent));
      this.caps.push(cap(T.problem + 2.1, T.options, story.problem[1].eyebrow, story.problem[1].line, story.problem[1].accent));
    }
    this.caps.push(cap(T.options + .1, STEP_AT[0] - .05, story.turn.eyebrow, story.turn.line, story.turn.accent));
    this.caps.push(cap(STEP_AT[0] + .1, STEP_AT[0] + 1.9, 'Step 1 · ' + s[0].name, s[0].ask, null, null, s[0].askSub));
    this.caps.push(cap(STEP_AT[0] + 2.0, STEP_END[0] - .1, 'Step 1 · ' + s[0].name, ch(0).name, null, ch(0).meta, s[0].why));
    for (var k = 1; k < 4; k++) this.caps.push(cap(STEP_AT[k] + .1, STEP_END[k] - .1, 'Step ' + s[k].n + ' · ' + s[k].name, ch(k).name, null, null, s[k].why));
    if (story.crew) this.caps.push(cap(T.crew + .2, T.home - .1, story.crew.eyebrow, story.crew.cuts.join(' · ')));
    this.caps.push(cap(T.home + .4, T.cta - .1, story.home.eyebrow, story.home.line, story.home.accent, null, null, true));

    // flyer + burst
    this.flyer = el('div', 'vf-flyer', stage);
    this.burst = el('div', 'vf-burst', stage);

    // end card
    var cta = this.cta = el('div', 'vf-cta', stage);
    el('img', '', cta).src = base + '../assets/logos/logo-header.png';
    el('div', 't', cta, esc(story.cta.line) + '<br><em>' + esc(story.cta.accent) + '</em>');
    el('div', 's', cta, esc(story.cta.sub));
    el('div', 'p', cta, esc(story.phone));
    el('div', 'w', cta, esc(story.site));
    if (story.fine) el('div', 'fine', cta, esc(story.fine));

    this.fit(); window.addEventListener('resize', function () { self.fit(); });
  }

  Film.prototype.fit = function () {
    this.scale = this.root.clientWidth / this.L.W;
    this.stage.style.transform = 'scale(' + this.scale + ')';
    this.render(this.t);
  };

  // where a point on the photo (fractions) lands on the stage right now
  Film.prototype.photoPoint = function (fx, fy, r, z) {
    var iw = 1600, ih = 893, s = Math.max(r[2] / iw, r[3] / ih);
    var x = r[0] + (r[2] - iw * s) / 2 + fx * iw * s, y = r[1] + (r[3] - ih * s) / 2 + fy * ih * s;
    var cx = r[0] + r[2] * .5, cy = r[1] + r[3] * .45;
    return [cx + (x - cx) * z, cy + (y - cy) * z];
  };
  Film.prototype.rectOf = function (e) {
    var a = e.getBoundingClientRect(), b = this.stage.getBoundingClientRect(), s = this.scale;
    return [(a.left - b.left) / s, (a.top - b.top) / s, a.width / s, a.height / s];
  };

  Film.prototype.render = function (t) {
    this.t = t; var L = this.L, self = this;

    // house: full frame for hook / problem / crew / home; steps back for the options
    var small = Math.min(io(ramp(t, T.options, T.options + .8)), 1 - io(ramp(t, T.crew, T.crew + .8)));
    var hr = lerpR(L.full, L.house, small); place(this.house, hr);
    this.house.style.borderRadius = lerp(0, 18, small) + 'px';
    var z = 1 + .06 * io(ramp(t, T.options, T.crew)) - .06 * io(ramp(t, T.crew, T.crew + .8));
    this.zoom.style.transform = 'scale(' + z + ')';
    var gridOn = env(t, T.grid, T.problem, .4);
    this.house.style.opacity = out(ramp(t, 0, .6)) * (1 - gridOn);

    this.layers.forEach(function (l, i) { l.e.style.opacity = i === 0 ? 1 : io(ramp(t, l.at, l.at + l.dur)); l.e.style.zIndex = i; });
    var H0 = T.home, wp = io(ramp(t, H0 + .6, H0 + 2.1));
    this.after.style.zIndex = 20;
    this.after.style.opacity = t > H0 + .5 ? 1 : 0;
    this.after.style.clipPath = 'inset(0 0 0 ' + ((1 - wp) * 100) + '%)';   // after enters from the right
    this.wipe.style.left = ((1 - wp) * 100) + '%';
    this.wipe.style.opacity = env(t, H0 + .5, H0 + 2.3, .2);
    var la = env(t, H0 + .4, T.cta, .3);
    this.baL.style.opacity = la * (1 - ramp(wp, .8, .97)); this.baR.style.opacity = la * out(ramp(t, H0 + 1.2, H0 + 1.6));
    this.chip.textContent = t < landAt(0) ? 'Before' : 'Visualization';
    this.chip.style.opacity = (1 - out(ramp(t, T.crew, T.crew + .4))) * (1 - env(t, T.problem, T.options, .3));

    // scene 3: a sample, then the wrong color floods the house, then clears
    var P = T.problem, smp = env(t, P + .3, P + 1.6, .3);
    this.sample.style.opacity = smp;
    this.sample.style.transform = 'translate(-50%,-50%) scale(' + (1 + .25 * out(ramp(t, P + .3, P + .9))) + ')';
    var spread = io(ramp(t, P + .9, P + 1.8));
    this.tint.style.opacity = Math.min(spread, 1 - io(ramp(t, T.options - .4, T.options))) * .62;
    this.tint.style.clipPath = 'circle(' + (spread * 120) + '% at 30% 55%)';
    this.tint.style.zIndex = 19;

    // gold light sweep each time a choice lands on the house
    var sw = 0, sx = 0;
    [0, 1, 2, 3].forEach(function (i) { var a = landAt(i), p = ramp(t, a, a + 1.1); if (p > 0 && p < 1) { sw = Math.sin(p * Math.PI) * .9; sx = p; } });
    this.sweep.style.opacity = sw; this.sweep.style.backgroundPosition = (100 - sx * 100) + '% 0';
    this.sweep.style.zIndex = 21;

    // scene 2: the scheme grid, ending on theirs
    this.grid.style.opacity = gridOn; this.grid.style.visibility = gridOn > .001 ? 'visible' : 'hidden';
    var nT = this.tiles.length, pick = out(ramp(t, T.problem - 1.2, T.problem - .8));
    this.tiles.forEach(function (tile, i) {
      var a = T.grid + .15 + i * .14, p = out(ramp(t, a, a + .45)), last = i === nT - 1;
      tile.style.opacity = p * (last ? 1 : 1 - .55 * pick);
      tile.style.transform = 'scale(' + (.86 + .14 * p + (last ? .04 * pick : 0)) + ')';
      tile.style.boxShadow = last && pick ? '0 0 0 ' + (3 * pick) + 'px #E0C078, 0 0 40px rgba(224,192,120,' + (.6 * pick) + ')' : 'none';
    });

    // scene 9: the crew cuts, one after another
    var C = T.crew, crewOn = env(t, C + .7, H0 + .1, .3), n = this.cuts.length, per = (H0 - C - .9) / Math.max(n, 1);
    this.crew.style.opacity = crewOn; this.crew.style.zIndex = 22; this.crew.style.visibility = crewOn > .001 ? 'visible' : 'hidden';
    this.cuts.forEach(function (c, i) {
      var a = C + .9 + i * per, o = t >= (i === 0 ? 0 : a) && (i === n - 1 || t < a + per) ? 1 : 0;
      c.e.style.opacity = o;
      if (c.v && o) { try { c.v.currentTime = Math.max(0, t - a); } catch (e) {} }
    });

    // option trays
    var flyer = null;
    this.trays.forEach(function (tr, i) {
      var S = STEP_AT[i], end = STEP_END[i], vis, dir = tr.r[5];
      if (L.mode === 'frame') {
        var a = T.options + .2 + i * .18;
        vis = Math.min(out(ramp(t, a, a + .7)), 1 - io(ramp(t, T.crew, T.crew + .5)));
      } else {
        vis = env(t, i === 0 ? T.options + .3 : S - .05, end + .05, .4);
      }
      var off = (1 - vis) * 90;
      var dx = dir === 'left' ? -off : dir === 'right' ? off : 0, dy = dir === 'top' ? -off : dir === 'bottom' ? off : 0;
      tr.e.style.opacity = vis; tr.e.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      tr.e.style.visibility = vis > .001 ? 'visible' : 'hidden';

      var c = tr.chosen, other = c === 0 ? 1 : 0;
      tr.cards.forEach(function (cd, j) {
        var glow = 0, struck = 0, dim = 0, check = 0;
        if (i === 0) {
          var hl = [[S + .2, S + 1.0], [S + 1.0, S + 1.6], [S + 1.6, end]][j] || [0, 0];
          glow = env(t, hl[0], hl[1], .2);
          if (cd.strike) { var sa = j === 0 ? S + .7 : S + 1.3; struck = out(ramp(t, sa, sa + .3)); }
          if (j === c) check = out(ramp(t, S + 2.3, S + 2.6));
        } else {
          if (j === other) glow = env(t, S + .15, S + .55, .15);
          if (j === c) { glow = env(t, S + .45, end, .15); check = out(ramp(t, S + 1.1, S + 1.4)); }
          if (j !== c) dim = out(ramp(t, S + .9, S + 1.3));
        }
        if (t >= end) glow = 0;
        var chosenRest = j === c && t >= (i === 0 ? S + 2.6 : S + 1.4);
        cd.e.style.boxShadow = '0 0 0 ' + (2 * glow + (chosenRest ? 1.5 : 0)) + 'px rgba(224,192,120,' + Math.max(glow, chosenRest ? .9 : 0) + '),' +
          ' 0 0 ' + (34 * glow) + 'px rgba(224,192,120,' + (.55 * glow) + ')';
        cd.e.style.transform = 'scale(' + (1 + .04 * glow) + ')';
        cd.e.style.opacity = 1 - .55 * dim * (1 - struck);
        if (cd.strike) { cd.strike.style.opacity = struck; cd.strike.firstChild.style.width = (88 * struck) + '%'; }
        cd.check.style.opacity = check;
      });

      var fly = flyAt(i), fp = ramp(t, fly[0], fly[1]);
      if (fp > 0 && fp < 1) flyer = { tr: tr, p: fp, z: z, hr: hr, i: i };
    });
    var burst = 0;
    this.trays.forEach(function (tr, i) {
      var f = flyAt(i)[1], land = ramp(t, f - .05, f + .6);
      if (land > 0 && land < 1) {
        var pt = self.photoPoint(tr.step.target[0], tr.step.target[1], hr, z);
        self.burst.style.left = pt[0] + 'px'; self.burst.style.top = pt[1] + 'px';
        self.burst.style.transform = 'scale(' + (1 + land * 5) + ')'; burst = 1 - land;
      }
    });
    this.burst.style.opacity = burst;

    var F = this.flyer;
    if (flyer) {
      var cd = flyer.tr.cards[flyer.tr.chosen], from = this.rectOf(cd.e), p = io(flyer.p);
      var pt2 = this.photoPoint(flyer.tr.step.target[0], flyer.tr.step.target[1], flyer.hr, flyer.z);
      var isScheme = !!cd.o.cans;
      if (F.dataset.k !== String(flyer.i)) {
        F.dataset.k = flyer.i; F.innerHTML = ''; F.className = 'vf-flyer' + (isScheme ? ' scheme' : '');
        if (isScheme) { cans(cd.o.cans, F); F.style.backgroundImage = 'none'; } else F.style.backgroundImage = 'url(' + this.base + cd.o.thumb + ')';
      }
      var w0 = isScheme ? 220 : from[2], h0 = isScheme ? 80 : from[3], w1 = isScheme ? 200 : 110, h1 = isScheme ? 72 : 110 * h0 / w0;
      var x0 = from[0] + from[2] / 2, y0 = from[1] + from[3] / 2, arc = Math.sin(p * Math.PI) * -60;
      var cx = lerp(x0, pt2[0], p), cy = lerp(y0, pt2[1], p) + arc, w = lerp(w0, w1, p), h = lerp(h0, h1, p);
      place(F, [cx - w / 2, cy - h / 2, w, h]);
      F.style.opacity = Math.min(out(ramp(flyer.p, 0, .15)), 1 - ramp(flyer.p, .8, 1));
    } else { F.style.opacity = 0; }

    // captions
    this.caps.forEach(function (c) {
      var o = env(t, c.a, c.b, .3); c.e.style.opacity = o; c.e.style.transform = 'translateY(' + ((1 - o) * 18) + 'px)';
    });

    // end card
    var cp = out(ramp(t, T.cta, T.cta + .6));
    this.cta.style.opacity = cp; this.cta.style.transform = 'translateY(' + ((1 - cp) * 40) + 'px)';
  };

  Film.prototype.play = function () {
    var self = this; if (this.raf) return;
    var start = performance.now() - this.t * 1000;
    function tick(now) {
      var t = (now - start) / 1000;
      if (t >= DUR) { if (self.loop) { start = now; t = 0; } else { self.render(DUR - .001); self.raf = 0; self.onend && self.onend(); return; } }
      self.render(t); self.raf = requestAnimationFrame(tick);
    }
    this.raf = requestAnimationFrame(tick);
  };
  Film.prototype.pause = function () { cancelAnimationFrame(this.raf); this.raf = 0; };

  window.VIPFilm = { Film: Film, DUR: DUR, T: T, LAYOUT: LAYOUT };
})();
