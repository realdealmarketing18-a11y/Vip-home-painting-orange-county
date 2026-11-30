/* VIP Before & After film engine.
   Draws the 30-second story in story.js as a pure function of time, so the
   same film plays live on the sales page and records frame-by-frame into
   the MP4s for posts (see record.js). Nothing here is client-specific. */
(function () {
  'use strict';
  var DUR = 30;

  // ---- timing helpers -------------------------------------------------
  function clamp(x, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, x)); }
  function ramp(t, a, b) { return clamp((t - a) / (b - a)); }
  function io(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function out(x) { return 1 - Math.pow(1 - x, 3); }
  function env(t, a, b, f) { f = f || .35; return Math.min(out(ramp(t, a, a + f)), 1 - io(ramp(t, b - f, b))); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function lerpR(r1, r2, p) { return r1.map(function (v, i) { return lerp(v, r2[i], p); }); }

  // ---- the schedule (seconds) ----------------------------------------
  var STEP_AT = [6.0, 11.5, 15.2, 18.9];      // Color scheme, Lighting, Texture & Material, Finishing touches
  var HOME_AT = 22.6, CTA_AT = 26.9;

  // ---- layouts per format --------------------------------------------
  // rect = [x, y, w, h] in video pixels. "frame": all option trays wrap the
  // house at once. "swap": one tray at a time under the house (vertical).
  var LAYOUT = {
    '16x9': { W: 1920, H: 1080, mode: 'frame',
      house: [330, 150, 1260, 712], full: [0, 0, 1920, 1080], caps: [390, 560, 1120, 270],
      trays: { scheme: [330, 26, 1260, 104, 'row', 'top'], lighting: [52, 180, 250, 652, 'col', 'left'],
               texture: [1618, 180, 250, 652, 'col', 'right'], finish: [330, 884, 1260, 168, 'row', 'bottom'] } },
    '9x16': { W: 1080, H: 1920, mode: 'swap',
      house: [40, 600, 1000, 640], full: [0, 560, 1080, 1100], caps: [70, 110, 940, 400],
      trays: { scheme: [40, 1320, 1000, 500, 'col', 'bottom'], lighting: [40, 1320, 1000, 500, 'row', 'bottom'],
               texture: [40, 1320, 1000, 500, 'row', 'bottom'], finish: [40, 1320, 1000, 500, 'row', 'bottom'] } },
    '4x5': { W: 1080, H: 1350, mode: 'swap',
      house: [40, 290, 1000, 580], full: [0, 290, 1080, 1060], caps: [60, 40, 960, 230],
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
    var I = story.img, s = story.steps;
    this.layers = [
      [0, I.before, .6],
      [STEP_AT[0] + 3.2, I.scheme, .7], [STEP_AT[1] + 1.15, I.lighting, .7],
      [STEP_AT[2] + 1.15, I.texture, .7], [STEP_AT[3] + 1.15, I.finish, .7],
      [HOME_AT + 1.1, I.before, .35]
    ].map(function (d) { var e = el('div', 'vf-layer', zoom); e.style.backgroundImage = 'url(' + base + d[1] + ')'; return { at: d[0], dur: d[2], e: e }; });
    this.after = el('div', 'vf-layer', zoom); this.after.style.backgroundImage = 'url(' + base + I.finish + ')';
    this.sweep = el('div', 'vf-sweep', house);
    if (ratio === '16x9') el('div', 'vf-scrim', house);
    this.wipe = el('div', 'vf-wipe', house);
    this.baL = el('div', 'vf-ba l', house, 'Before'); this.baR = el('div', 'vf-ba r', house, 'After');
    this.chip = el('div', 'vf-chip', house, 'Before');
    if (story.tag) el('div', 'vf-tag', house, esc(story.tag));

    // option trays
    this.trays = s.map(function (step, i) {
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
    var ch = function (i) { return s[i].options[s[i].options.findIndex(function (o) { return o.chosen; })]; };
    this.caps = [
      cap(.3, 3.15, null, story.hook.line, story.hook.accent, null, null, true),
      cap(3.35, 5.95, story.turn.eyebrow, story.turn.line, story.turn.accent),
      cap(6.1, 8.75, 'Step 1 · ' + s[0].name, s[0].ask, null, null, s[0].askSub),
      cap(8.95, 11.35, 'Step 1 · ' + s[0].name, ch(0).name, null, ch(0).meta, s[0].why)
    ];
    for (var k = 1; k < 4; k++) this.caps.push(cap(STEP_AT[k] + .1, (STEP_AT[k + 1] || HOME_AT) - .15, 'Step ' + s[k].n + ' · ' + s[k].name, ch(k).name, null, null, s[k].why));
    this.caps.push(cap(HOME_AT + 1.3, CTA_AT - .1, story.home.eyebrow, story.home.line, story.home.accent, null, null, true));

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

    // house: slow push-in, then opens to full frame for "Their home"
    // opens full-frame on the hook, steps back when the options arrive,
    // then opens to full frame again for "Their home"
    var pre = 1 - io(ramp(t, 3.15, 3.95)), hp = io(ramp(t, HOME_AT + .2, HOME_AT + 1.0)), big = Math.max(pre, hp);
    var hr = lerpR(L.house, L.full, big); place(this.house, hr);
    this.house.style.borderRadius = lerp(18, 0, big) + 'px';
    var z = 1 + .06 * io(ramp(t, 0, HOME_AT)) - .06 * hp;
    this.zoom.style.transform = 'scale(' + z + ')';
    this.house.style.opacity = out(ramp(t, 0, .6));

    this.layers.forEach(function (l, i) { l.e.style.opacity = i === 0 ? 1 : io(ramp(t, l.at, l.at + l.dur)); l.e.style.zIndex = i; });
    var wp = io(ramp(t, HOME_AT + 1.6, HOME_AT + 3.1));
    this.after.style.zIndex = 20;
    this.after.style.opacity = t > HOME_AT + 1.5 ? 1 : 0;
    // after slides in from the right, so Before stays on the left
    this.after.style.clipPath = 'inset(0 0 0 ' + ((1 - wp) * 100) + '%)';
    this.wipe.style.left = ((1 - wp) * 100) + '%';
    this.wipe.style.opacity = env(t, HOME_AT + 1.5, HOME_AT + 3.3, .2);
    var la = env(t, HOME_AT + 1.4, CTA_AT, .3);
    this.baL.style.opacity = la * (1 - ramp(wp, .8, .97)); this.baR.style.opacity = la * out(ramp(t, HOME_AT + 2.2, HOME_AT + 2.6));
    this.chip.textContent = t < STEP_AT[0] + 3.2 ? 'Before' : 'Visualization';
    this.chip.style.opacity = 1 - out(ramp(t, HOME_AT, HOME_AT + .4));

    // gold light sweep each time a choice lands on the house
    var sw = 0, sx = 0;
    [STEP_AT[0] + 3.2, STEP_AT[1] + 1.15, STEP_AT[2] + 1.15, STEP_AT[3] + 1.15].forEach(function (a) {
      var p = ramp(t, a, a + 1.1); if (p > 0 && p < 1) { sw = Math.sin(p * Math.PI) * .9; sx = p; }
    });
    this.sweep.style.opacity = sw; this.sweep.style.backgroundPosition = (100 - sx * 100) + '% 0';
    this.sweep.style.zIndex = 21;

    // option trays
    var flyer = null;
    this.trays.forEach(function (tr, i) {
      var S = STEP_AT[i], end = i < 3 ? STEP_AT[i + 1] : HOME_AT, vis, off = 0, dir = tr.r[5];
      if (L.mode === 'frame') {
        var a = 3.4 + i * .18;
        vis = Math.min(out(ramp(t, a, a + .7)), 1 - io(ramp(t, HOME_AT, HOME_AT + .5)));
      } else {
        var a2 = i === 0 ? 3.6 : S - .05, b2 = end + .05;
        vis = env(t, a2, b2, .4);
      }
      off = (1 - vis) * 90;
      var dx = dir === 'left' ? -off : dir === 'right' ? off : 0, dy = dir === 'top' ? -off : dir === 'bottom' ? off : 0;
      tr.e.style.opacity = vis; tr.e.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      tr.e.style.visibility = vis > .001 ? 'visible' : 'hidden';

      // which card is being considered, ruled out, chosen
      var c = tr.chosen, other = c === 0 ? 1 : 0, fly, land;
      var active = L.mode === 'frame' ? (t >= S - .2 && t < end + .2) : true;
      tr.cards.forEach(function (cd, j) {
        var glow = 0, struck = 0, dim = 0, check = 0;
        if (i === 0) {
          var hl = [[6.25, 7.7], [7.8, 8.6], [8.6, 99]][j];
          glow = env(t, hl[0], hl[1], .25);
          if (cd.strike) struck = out(ramp(t, j === 0 ? 7.3 : 8.25, (j === 0 ? 7.3 : 8.25) + .35));
          if (j === c) check = out(ramp(t, 9.3, 9.6));
        } else {
          if (j === other) glow = env(t, S + .25, S + .75, .2);
          if (j === c) { glow = env(t, S + .6, end, .2); check = out(ramp(t, S + 1.25, S + 1.55)); }
          if (j !== c) dim = out(ramp(t, S + 1.0, S + 1.4));
        }
        if (L.mode === 'frame' && !active && i < 4) glow *= 0;
        if (L.mode === 'frame' && t >= end) { glow = 0; }
        var chosenRest = j === c && t >= (i === 0 ? 9.6 : S + 1.55);
        cd.e.style.boxShadow = '0 0 0 ' + (2 * glow + (chosenRest ? 1.5 : 0)) + 'px rgba(224,192,120,' + Math.max(glow, chosenRest ? .9 : 0) + '),' +
          ' 0 0 ' + (34 * glow) + 'px rgba(224,192,120,' + (.55 * glow) + ')';
        cd.e.style.transform = 'scale(' + (1 + .04 * glow) + ')';
        cd.e.style.opacity = 1 - .55 * dim * (1 - struck);
        if (cd.strike) { cd.strike.style.opacity = struck; cd.strike.firstChild.style.width = (88 * struck) + '%'; }
        cd.check.style.opacity = check;
      });

      // the chosen option flies into the house
      fly = i === 0 ? [8.8, 9.4] : [S + .7, S + 1.3];
      var fp = ramp(t, fly[0], fly[1]);
      if (fp > 0 && fp < 1) flyer = { tr: tr, p: fp, z: z, hr: hr, i: i };
      land = ramp(t, fly[1] - .05, fly[1] + .6);
      if (land > 0 && land < 1) {
        var pt = self.photoPoint(tr.step.target[0], tr.step.target[1], hr, z);
        self.burst.style.left = pt[0] + 'px'; self.burst.style.top = pt[1] + 'px';
        self.burst.style.opacity = 1 - land; self.burst.style.transform = 'scale(' + (1 + land * 5) + ')';
      }
    });
    if (!flyer && !this.trays.some(function (tr, i) { var f = i === 0 ? 9.4 : STEP_AT[i] + 1.3, l = ramp(t, f - .05, f + .6); return l > 0 && l < 1; })) this.burst.style.opacity = 0;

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
      var x0 = from[0] + from[2] / 2, y0 = from[1] + from[3] / 2;
      var arc = Math.sin(p * Math.PI) * -60;
      var cx = lerp(x0, pt2[0], p), cy = lerp(y0, pt2[1], p) + arc, w = lerp(w0, w1, p), h = lerp(h0, h1, p);
      place(F, [cx - w / 2, cy - h / 2, w, h]);
      F.style.opacity = Math.min(out(ramp(flyer.p, 0, .15)), 1 - ramp(flyer.p, .8, 1));
    } else { F.style.opacity = 0; }

    // captions
    this.caps.forEach(function (c) {
      var o = env(t, c.a, c.b, .35); c.e.style.opacity = o; c.e.style.transform = 'translateY(' + ((1 - o) * 18) + 'px)';
    });

    // end card
    var cp = out(ramp(t, CTA_AT, CTA_AT + .6));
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

  window.VIPFilm = { Film: Film, DUR: DUR, LAYOUT: LAYOUT };
})();
