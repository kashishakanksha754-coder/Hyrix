/* HYRIXAI cover (#gate), "The Call". Three pieces, all scoped to #gate .cv and stopped once the gate closes:
     1. the live AI pre-screen call on the right (speakers, waveform, word-by-word transcript, knock-out checks, result);
     2. the ledger under the CTAs, lit by the call's knock-out checks;
     3. the headline particles (assemble on load, dissolve under the cursor), ported from js/hero-text.js mode A.
   Gate open/close is still owned by main.js ([data-gate], #gate.is-leaving, hidden). */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, gate = doc.getElementById('gate');
  var cv = gate && gate.querySelector('.cv');
  if (!cv) return;
  if (root.classList.contains('no-gate') || /[?&]gate=0(&|$)/.test(location.search)) return;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOVER = window.matchMedia && matchMedia('(hover: hover)').matches;
  var alive = true, cleanups = [];
  function $(id) { return doc.getElementById(id); }
  function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); cleanups.push(function () { t.removeEventListener(ev, fn, o); }); }
  var fontsReady = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();
  function isLight() { return root.getAttribute('data-theme') === 'light'; }

  /* ======================= 1 · the call ======================= */
  var SEG = [
    { s: 'ai', t0: 0.5, t1: 3.1, at: 4, txt: "Hi Aanya, I'm HYRIXAI, calling about the Senior Backend Engineer role." },
    { s: 'ai', t0: 3.4, t1: 5.3, at: 52, txt: 'The role is 3 days a week in Bengaluru. Does that work?' },
    { s: 'c', t0: 5.6, t1: 6.5, at: 58, txt: 'Yes, that works.', ko: 2 },
    { s: 'ai', t0: 6.8, t1: 8.0, at: 134, txt: 'Are you able to work in India without sponsorship?' },
    { s: 'c', t0: 8.2, t1: 9.9, at: 139, txt: "Yes, I'm a citizen. And six years on backend, mostly Go.", ko: [0, 1] },
    { s: 'ai', t0: 10.2, t1: 11.0, at: 262, txt: 'And your notice period?' },
    { s: 'c', t0: 11.2, t1: 12.3, at: 265, txt: 'Thirty days, and the range works for me.', noted: true }
  ];
  var END = 12.9, LOOP = 17.5;
  var mm = function (n) { return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0'); };
  var txl = $('cv-txl'), tx = $('cv-tx'), stage = $('cv-stage'), wrap = stage.parentElement;
  var lines = SEG.map(function (seg) {
    var el = doc.createElement('div');
    el.className = 'cv-ln cv-ln-' + seg.s;
    el.innerHTML = '<div class="cv-lh"><b>' + (seg.s === 'ai' ? 'HYRIXAI' : 'Aanya') + '</b><span>' + mm(seg.at) + '</span></div><p>' +
      seg.txt.split(' ').map(function (w) { return '<span class="cv-wd">' + w + '</span>'; }).join(' ') + '</p>';
    txl.appendChild(el);
    return { el: el, words: Array.prototype.slice.call(el.querySelectorAll('.cv-wd')), shown: -1, vis: false };
  });

  var bottoms = [];
  function measure() { bottoms = lines.map(function (l) { return l.el.offsetTop + l.el.offsetHeight; }); }
  function fit() {
    var mobile = innerWidth <= 760, W = mobile ? 448 : 690, H = mobile ? 900 : 590;
    var top = gate.querySelector('.ig-top'), foot = gate.querySelector('.cv-foot');
    var availH = mobile ? 9999 : innerHeight - (top ? top.offsetHeight : 80) - (foot && !mobile ? foot.offsetHeight : 0) - 56;
    var s = Math.min(wrap.clientWidth / W, availH / H, 1.12);
    stage.style.transform = 'scale(' + s + ')';
    wrap.style.height = (H * s) + 'px';
    stage.style.margin = ((H * s - H) / 2) + 'px ' + ((W * s - W) / 2) + 'px';
    sizeCanvas(); measure();
  }

  var wc = $('cv-wave'), cx = wc.getContext('2d'), cw = 0, chh = 0, dpr = 1;
  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2) * 1.2;
    cw = wc.offsetWidth; chh = wc.offsetHeight;
    wc.width = Math.round(cw * dpr); wc.height = Math.round(chh * dpr);
  }
  var N = 68, STEP = 0.052, hist = [], acc = 0, lastLevel = 0, seed = 7;
  for (var hi = 0; hi < N + 2; hi++) hist.push({ v: 0, s: '' });
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function speechLevel(t) {
    for (var i = 0; i < SEG.length; i++) {
      var g = SEG[i];
      if (t >= g.t0 && t <= g.t1) {
        var env = Math.min(1, (t - g.t0) / 0.12) * Math.min(1, (g.t1 - t) / 0.18);
        var syl = 0.55 + 0.45 * Math.sin(t * 31.4 + g.t0 * 3);
        var word = 0.45 + 0.55 * Math.pow(Math.abs(Math.sin(t * 7.1 + g.t0)), 0.6);
        return { v: env * (g.s === 'ai' ? 0.78 : 0.9) * syl * word * (0.7 + 0.3 * rnd()), s: g.s };
      }
    }
    return { v: 0, s: '' };
  }
  function drawWave(frac) {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, cw, chh);
    var LT = isLight(), INK = LT ? '14,12,26' : '247,246,241';
    var mid = chh / 2 - 6, gap = cw / N, bw = Math.max(2, gap * 0.46);
    cx.fillStyle = 'rgba(' + INK + ',' + (LT ? 0.1 : 0.08) + ')';
    cx.fillRect(0, mid - 0.5, cw, 1);
    for (var i = 0; i < N + 1; i++) {
      var h = hist[i], x = (i - frac) * gap + (gap - bw) / 2;
      if (x < -gap) continue;
      var a = 0.18 + 0.82 * Math.pow(i / N, 1.6), amp = h.v * (mid - 4);
      if (amp < 1.2) {
        cx.fillStyle = 'rgba(' + INK + ',' + ((LT ? 0.22 : 0.14) * a) + ')';
        cx.beginPath(); cx.arc(x + bw / 2, mid, 1.1, 0, 7); cx.fill();
        continue;
      }
      cx.fillStyle = h.s === 'ai' ? (LT ? 'rgba(91,76,245,' + a + ')' : 'rgba(140,124,255,' + a + ')') : (LT ? 'rgba(224,102,61,' + a + ')' : 'rgba(240,135,95,' + a + ')');
      cx.beginPath();
      if (cx.roundRect) cx.roundRect(x, mid - amp, bw, amp * 2, bw / 2); else cx.rect(x, mid - amp, bw, amp * 2);
      cx.fill();
    }
  }

  var pAI = $('cv-pAI'), pC = $('cv-pC'), timerEl = $('cv-timer'), call = $('cv-call');
  var ko = [$('cv-k0'), $('cv-k1'), $('cv-k2')], koN = $('cv-koN'), noted = $('cv-noted'), notedTxt = $('cv-notedTxt'), res = $('cv-res'), liveTxt = $('cv-liveTxt');
  var cache = {};
  function set(k, v, fn) { if (cache[k] !== v) { cache[k] = v; fn(v); } }
  function apply(t, lvl) {
    var cur = null, last = SEG[0], i;
    for (i = 0; i < SEG.length; i++) { var g = SEG[i]; if (t >= g.t0) last = g; if (t >= g.t0 && t <= g.t1 + 0.15) cur = g; }
    set('spk', cur ? cur.s : '', function (s) { pAI.classList.toggle('cv-on', s === 'ai'); pC.classList.toggle('cv-on', s === 'c'); });
    (cur && cur.s === 'c' ? pC : pAI).style.setProperty('--lv', lvl.toFixed(2));
    var nextAt = (SEG[SEG.indexOf(last) + 1] || { at: 408 }).at - 1;
    var clock = t < SEG[0].t0 ? SEG[0].at - 1 : Math.min(last.at + (t - last.t0), nextAt);
    if (t >= END) clock = 408;
    set('clk', mm(clock), function (v) { timerEl.textContent = v; });
    set('ended', t >= END, function (e) { call.classList.toggle('cv-ended', e); liveTxt.textContent = e ? 'Ended' : 'Live'; });
    var newest = -1;
    SEG.forEach(function (g, j) {
      var L = lines[j], vis = t >= g.t0 - 0.05;
      if (vis !== L.vis) { L.vis = vis; L.el.classList.toggle('cv-v', vis); }
      if (vis) newest = j;
      var n = vis ? Math.min(L.words.length, Math.ceil(((t - g.t0) / (g.t1 - g.t0)) * L.words.length + 0.2)) : 0;
      if (n !== L.shown) { L.words.forEach(function (w, k) { w.classList.toggle('cv-v', k < n); }); L.shown = n; }
    });
    set('scroll', newest, function (n) {
      var H = tx.clientHeight - 14, off = n < 0 ? 0 : Math.max(0, bottoms[n] - H);
      txl.style.transform = 'translateY(' + (-off) + 'px)';
    });
    var done = [false, false, false];
    SEG.forEach(function (g) { if (g.ko !== undefined && t >= g.t1 - 0.1) [].concat(g.ko).forEach(function (k) { done[k] = true; }); });
    if (done[0] && done[1] && t < SEG[4].t1 + 0.35) done[1] = false;
    var cnt = done.filter(Boolean).length;
    set('ko', done.join(), function () { ko.forEach(function (el, k) { el.classList.toggle('cv-ok', done[k]); }); });
    set('koN', cnt, function (c) { koN.textContent = c + '/3'; koN.classList.toggle('cv-done', c === 3); });
    set('noted', t >= SEG[6].t1 - 0.05, function (v) {
      noted.classList.toggle('cv-v', v);
      notedTxt.innerHTML = v ? 'Notice <em>30 days</em> · salary <em>within budget</em>' : '<span class="cv-ph">Listening for notice and salary…</span>';
    });
    set('res', t >= END + 0.35, function (v) { res.classList.toggle('cv-v', v); });
    ledger(cnt);
  }

  /* ======================= 2 · ledger ======================= */
  var LG = cv.querySelectorAll('.cv-ledger li'), lgT0 = 0, lgLast = -1;
  function lset(li, isOn, isDone, p) { li.classList.toggle('cv-on', isOn); li.classList.toggle('cv-done', isDone); li.style.setProperty('--p', p); }
  function ledger(n) {
    if (!LG.length) return;
    var now = performance.now();
    if (n !== lgLast) { if (n === 0) lgT0 = now; lgLast = n; }
    lset(LG[0], n === 0, n > 0, n > 0 ? 1 : Math.min(1, (now - lgT0) / 9000).toFixed(3));
    lset(LG[1], n > 0 && n < 3, n === 3, (n / 3).toFixed(3));
    lset(LG[2], n === 3, false, n === 3 ? 1 : 0);
  }

  /* loop with a pausable clock (hover the mic to pause) */
  var vt = 0, prev = 0, paused = false, mute = $('cv-mute'), hint = $('cv-hint');
  function setPause(p) { paused = p; mute.classList.toggle('cv-p', p); hint.textContent = p ? 'Paused · move away to resume' : 'Hover the mic to pause'; }
  on(mute, 'mouseenter', function () { setPause(true); });
  on(mute, 'mouseleave', function () { setPause(false); });
  on(mute, 'focus', function () { setPause(true); });
  on(mute, 'blur', function () { setPause(false); });
  on(mute, 'click', function (e) { e.stopPropagation(); setPause(!paused); });
  function frame(now) {
    if (!alive) return;
    var dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (!paused && !doc.hidden) {
      vt += dt;
      var t = vt % LOOP;
      if (t < dt + 1e-6) hist.forEach(function (h) { h.v = 0; h.s = ''; });
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        var l = speechLevel(t - acc); lastLevel = l.v;
        hist.shift(); hist.push({ v: Math.min(1, l.v), s: l.s });
      }
      apply(t, lastLevel);
    }
    drawWave(acc / STEP);
    requestAnimationFrame(frame);
  }
  function staticFrame() {
    for (var i = 0; i < hist.length; i++) {
      var tt = SEG[6].t0 - 0.3 + i * ((SEG[6].t1 - SEG[6].t0 + 0.6) / hist.length);
      var l = speechLevel(tt); hist[i] = { v: l.v, s: l.s };
    }
    apply(END + 1, 0); drawWave(0);
  }

  /* ======================= 3 · headline particles ======================= */
  var title = $('gate-title'), chars = [], P = [], pcv = null, pctx = null, PW = 0, PH = 0, ox = 0, oy = 0, phase = 'assemble', pt0 = 0, px = -9999, py = -9999, lastHover = 0, pdpr = 1;
  function splitTitle() {
    Array.prototype.forEach.call(title.querySelectorAll('.cv-tl'), function (line) {
      var grad = line.classList.contains('cv-grad');
      Array.prototype.forEach.call(line.querySelectorAll('.cv-tw'), function (w) {
        var t = w.textContent; w.textContent = '';
        for (var i = 0; i < t.length; i++) {
          var o = doc.createElement('span'); o.className = 'cv-tch'; o.setAttribute('aria-hidden', 'true');
          var n = doc.createElement('span'); n.className = 'cv-tci'; n.textContent = t[i];
          o.appendChild(n); w.appendChild(o); chars.push({ inner: n, line: line, grad: grad });
        }
      });
    });
  }
  function slices() {
    chars.forEach(function (c) {
      if (!c.grad) return;
      var lr = c.line.getBoundingClientRect(), r = c.inner.getBoundingClientRect();
      c.inner.style.setProperty('--gw', Math.round(lr.width) + 'px');
      c.inner.style.setProperty('--gx', Math.round(r.left - lr.left) + 'px');
    });
  }
  function build(scatter) {
    var host = title.parentElement, hr = host.getBoundingClientRect(), r = title.getBoundingClientRect(), pad = 80;
    ox = r.left - pad; oy = r.top - pad; PW = Math.ceil(r.width + pad * 2); PH = Math.ceil(r.height + pad * 2);
    pcv.style.left = (ox - hr.left) + 'px'; pcv.style.top = (oy - hr.top) + 'px';
    pcv.style.width = PW + 'px'; pcv.style.height = PH + 'px';
    pcv.width = Math.round(PW * pdpr); pcv.height = Math.round(PH * pdpr);
    var off = doc.createElement('canvas'); off.width = PW; off.height = PH;
    var o = off.getContext('2d'), cs0 = getComputedStyle(cv), ink = getComputedStyle(title).color;
    var gA = cs0.getPropertyValue('--gA').trim(), gB = cs0.getPropertyValue('--gB').trim(), gC = cs0.getPropertyValue('--gC').trim();
    chars.forEach(function (c) {
      var cr = c.inner.getBoundingClientRect(), cs = getComputedStyle(c.inner);
      o.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; o.textBaseline = 'alphabetic';
      var m = o.measureText(c.inner.textContent);
      var asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.9, desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.25;
      var pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0, h = cr.height - pt - pb;
      var by = cr.top + pt - oy + (h - (asc + desc)) / 2 + asc;
      if (c.grad) {
        var lr = c.line.getBoundingClientRect(), g = o.createLinearGradient(lr.left - ox, 0, lr.right - ox, 0);
        g.addColorStop(0, gA); g.addColorStop(0.52, gB); g.addColorStop(1, gC); o.fillStyle = g;
      } else o.fillStyle = ink;
      o.fillText(c.inner.textContent, cr.left - ox, by);
    });
    var img = o.getImageData(0, 0, PW, PH).data, step = PW > 1100 ? 3 : 2;
    P = [];
    for (var y = 0; y < PH; y += step) for (var x = 0; x < PW; x += step) {
      var a = (y * PW + x) * 4;
      if (img[a + 3] > 140) P.push({ tx: x, ty: y, x: x, y: y, vx: 0, vy: 0, c: 'rgb(' + img[a] + ',' + img[a + 1] + ',' + img[a + 2] + ')', dl: (x / PW) * 0.55 + Math.random() * 0.35 });
    }
    if (scatter) P.forEach(function (p) {
      var ang = Math.random() * Math.PI * 2, rad = 260 + Math.random() * 520;
      p.sx = PW / 2 + Math.cos(ang) * rad; p.sy = PH / 2 + Math.sin(ang) * rad * 0.55; p.x = p.sx; p.y = p.sy;
    });
  }
  function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : 1 - Math.pow(1 - k, 4); }
  function pframe(now) {
    if (!alive) return;
    if (!pt0) pt0 = now;
    var t = (now - pt0) / 1000;
    pctx.setTransform(pdpr, 0, 0, pdpr, 0, 0); pctx.clearRect(0, 0, PW, PH);
    if (phase === 'assemble') {
      var done = true;
      for (var i = 0; i < P.length; i++) {
        var p = P[i], k = ease((t - p.dl) / 1.15);
        if (k < 1) done = false;
        p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k;
        pctx.globalAlpha = 0.25 + 0.75 * k; pctx.fillStyle = p.c;
        var sz = 1.7 - 0.5 * k; pctx.fillRect(p.x, p.y, sz, sz);
      }
      if (t > 0.9) title.classList.add('cv-solid');
      if (done) { phase = 'rest'; P.forEach(function (q) { q.x = q.tx; q.y = q.ty; }); }
    } else if (now - lastHover < 900 || px > -9000) {
      var lx = px - ox, ly = py - oy, R = 95;
      for (var j = 0; j < P.length; j++) {
        var q = P[j], dx = q.x - lx, dy = q.y - ly, d2 = dx * dx + dy * dy;
        if (d2 < R * R * 2.2) {
          var d = Math.sqrt(d2) || 1, f = Math.max(0, 1 - d / (R * 1.5)) * 5.5;
          q.vx += (dx / d) * f + (Math.random() - 0.5) * 0.6; q.vy += (dy / d) * f + (Math.random() - 0.5) * 0.6;
        }
        q.vx += (q.tx - q.x) * 0.045; q.vy += (q.ty - q.y) * 0.045; q.vx *= 0.82; q.vy *= 0.82; q.x += q.vx; q.y += q.vy;
        var offd = Math.abs(q.x - q.tx) + Math.abs(q.y - q.ty);
        var near = (q.tx - lx) * (q.tx - lx) + (q.ty - ly) * (q.ty - ly) < (R + 26) * (R + 26);
        if (offd > 0.6 || near) { pctx.globalAlpha = Math.min(1, 0.55 + offd / 30); pctx.fillStyle = q.c; pctx.fillRect(q.x, q.y, 1.6, 1.6); }
      }
    }
    pctx.globalAlpha = 1;
    requestAnimationFrame(pframe);
  }
  function startParticles() {
    if (!title) return;
    splitTitle();
    if (RM) { slices(); return; }
    root.classList.add('cv-px');
    pdpr = Math.min(window.devicePixelRatio || 1, 2);
    pcv = doc.createElement('canvas'); pcv.className = 'cv-pcv'; pcv.setAttribute('aria-hidden', 'true');
    title.parentElement.appendChild(pcv); pctx = pcv.getContext('2d');
    cleanups.push(function () { pcv.remove(); root.classList.remove('cv-px'); });
    slices(); build(true); requestAnimationFrame(pframe);
    if (HOVER) on(gate, 'pointermove', function (e) {
      var r = title.getBoundingClientRect();
      var inside = e.clientX > r.left - 60 && e.clientX < r.right + 60 && e.clientY > r.top - 40 && e.clientY < r.bottom + 40;
      if (phase !== 'rest' || !inside) { if (px > -9000) { px = py = -9999; lastHover = performance.now(); title.classList.remove('cv-hole'); } return; }
      ox = r.left - 80; oy = r.top - 80;
      px = e.clientX; py = e.clientY; lastHover = performance.now();
      title.style.setProperty('--mx', (e.clientX - r.left) + 'px'); title.style.setProperty('--my', (e.clientY - r.top) + 'px');
      title.classList.add('cv-hole');
    }, { passive: true });
  }

  /* ======================= 4 · the same particle dissolve on everything else on the cover ======================= */
  // Each zone's visible ink (text, logo, avatars, waveform, small chips) is rasterized to particles on first approach.
  // Under the cursor the DOM gets a radial hole and the particles are pushed out and spring back, exactly like the headline.
  var ZONES = [
    ['.ig-top .ig-mark', 0], ['.cv-eyebrow', 0], ['.cv-sub', 0], ['.cv-ledger', 1], ['.cv-foot', 1],
    ['.cv-ch', 1], ['.cv-role', 0], ['.cv-people', 1], ['.cv-wave', 1], ['.cv-txl', 1, '.cv-tx'], ['.cv-ctrl', 1],
    ['.cv-ko-t', 1], ['.cv-chk', 1], ['.cv-noted', 1], ['.cv-res > *', 1]
  ];
  var DZ = [], hcv = null, hctx = null, FW = 0, FH = 0, fdpr = 1, fx = -9999, fy = -9999, fLast = 0, fRaf = 0, DR = 95, DSTEP = 2;
  function zoneScale(el, r) { return el.offsetWidth ? r.width / el.offsetWidth : 1; }
  function zoneRect(z) {
    var r = z.el.getBoundingClientRect();
    if (z.clip) { var c = z.clip.getBoundingClientRect(); return { left: Math.max(r.left, c.left), top: Math.max(r.top, c.top), right: Math.min(r.right, c.right), bottom: Math.min(r.bottom, c.bottom), s: zoneScale(z.el, r) }; }
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, s: zoneScale(z.el, r) };
  }
  function alphaOf(el, memo) {
    if (memo.has(el)) return memo.get(el);
    var a = 1, e = el;
    while (e && e !== cv) {
      var cs = getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none') { a = 0; break; }
      a *= parseFloat(cs.opacity); e = e.parentElement;
    }
    memo.set(el, a); return a;
  }
  function buildZone(z) {
    var R = zoneRect(z), s = R.s;
    var ox = Math.floor(R.left / DSTEP) * DSTEP, oy = Math.floor(R.top / DSTEP) * DSTEP;   // grid stays aligned between rebuilds
    var W = Math.ceil(R.right - ox) + 2, H = Math.ceil(R.bottom - oy) + 2;
    var old = z.P, keep = null;
    z.t = performance.now(); z.P = [];
    if (W < 3 || H < 3) return;
    var off = doc.createElement('canvas'); off.width = W; off.height = H;
    var o = off.getContext('2d', { willReadFrequently: true }), memo = new Map(), violet = getComputedStyle(cv).getPropertyValue('--cv-violet').trim() || '#8C7CFF';
    // small solid shapes (live dot, round call buttons, check boxes, score bar)
    Array.prototype.forEach.call(z.el.querySelectorAll('*'), function (el) {
      if (el.tagName === 'IMG' || el.tagName === 'CANVAS') {
        var a = alphaOf(el, memo); if (a < 0.05) return;
        var r = el.getBoundingClientRect(); if (r.width < 1) return;
        o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = a;
        o.save(); if (el.tagName === 'IMG') { var rad = parseFloat(getComputedStyle(el).borderRadius) * s || 0; if (rad) { o.beginPath(); o.roundRect(r.left - ox, r.top - oy, r.width, r.height, Math.min(rad, r.width / 2)); o.clip(); } }
        try { o.drawImage(el, r.left - ox, r.top - oy, r.width, r.height); } catch (err) {}
        o.restore(); return;
      }
      var cs = getComputedStyle(el), bg = cs.backgroundColor;
      if (!bg || bg === 'transparent' || /,\s*0\)$/.test(bg)) return;
      var rr = el.getBoundingClientRect(); if (rr.width < 1 || rr.width > 90 || rr.height > 90) return;
      var aa = alphaOf(el, memo); if (aa < 0.05) return;
      o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = aa; o.fillStyle = bg;
      o.beginPath(); o.roundRect(rr.left - ox, rr.top - oy, rr.width, rr.height, Math.min((parseFloat(cs.borderTopLeftRadius) || 0) * s, rr.width / 2, rr.height / 2)); o.fill();
    });
    // text, word by word, at the exact place the browser laid it out
    var tw = doc.createTreeWalker(z.el, NodeFilter.SHOW_TEXT), n, rg = doc.createRange();
    while ((n = tw.nextNode())) {
      var t = n.nodeValue; if (!/\S/.test(t)) continue;
      var pe = n.parentElement, a = alphaOf(pe, memo); if (a < 0.05) continue;
      var cs = getComputedStyle(pe), fs = parseFloat(cs.fontSize);
      o.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      if ('letterSpacing' in o) o.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      var fill = cs.webkitTextFillColor || cs.color;
      o.fillStyle = (fill === 'transparent' || /,\s*0\)$/.test(fill)) ? violet : fill; o.globalAlpha = a;
      var re = /\S+/g, m;
      while ((m = re.exec(t))) {
        rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        var rs = rg.getClientRects(); if (!rs.length) continue;
        var r0 = rs[0], word = cs.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0];
        var mt = o.measureText(word), asc = mt.fontBoundingBoxAscent || fs * 0.9, desc = mt.fontBoundingBoxDescent || fs * 0.25;
        o.setTransform(s, 0, 0, s, r0.left - ox, r0.top - oy);
        o.fillText(word, 0, (r0.height / s - (asc + desc)) / 2 + asc);
      }
    }
    if (old && old.length) { keep = new Map(); old.forEach(function (p) { if (p.x !== p.tx || p.y !== p.ty) keep.set(p.tx * 65536 + p.ty, p); }); }
    var img = o.getImageData(0, 0, W, H).data, x0 = Math.max(0, Math.ceil(R.left - ox)), y0 = Math.max(0, Math.ceil(R.top - oy));
    x0 += (DSTEP - x0 % DSTEP) % DSTEP; y0 += (DSTEP - y0 % DSTEP) % DSTEP;
    for (var y = y0; y < H; y += DSTEP) for (var x = x0; x < W; x += DSTEP) {
      var i = (y * W + x) * 4;
      if (img[i + 3] > 70) {
        var tx = x + ox, ty = y + oy, k = keep && keep.get(tx * 65536 + ty);
        z.P.push({ tx: tx, ty: ty, x: k ? k.x : tx, y: k ? k.y : ty, vx: k ? k.vx : 0, vy: k ? k.vy : 0,
          c: 'rgb(' + img[i] + ',' + img[i + 1] + ',' + img[i + 2] + ')', a: img[i + 3] / 255 });
      }
    }
    z.R = R;
  }
  function holeOff(z) { if (z.hole) { z.hole = false; z.el.classList.remove('cv-hole'); } }
  function zonesTrack() {
    for (var i = 0; i < DZ.length; i++) {
      var z = DZ[i], R = zoneRect(z), pad = DR + 20;
      var near = fx > R.left - pad && fx < R.right + pad && fy > R.top - pad && fy < R.bottom + pad && R.right - R.left > 2;
      z.near = near;
      if (!near) { holeOff(z); continue; }
      if (!z.P) buildZone(z);
      var r = z.el.getBoundingClientRect(), s = R.s || 1;
      z.el.style.setProperty('--mx', ((fx - r.left) / s).toFixed(1) + 'px'); z.el.style.setProperty('--my', ((fy - r.top) / s).toFixed(1) + 'px');
      z.el.style.setProperty('--h0', (60 / s).toFixed(1) + 'px'); z.el.style.setProperty('--h1', (98 / s).toFixed(1) + 'px');
      if (!z.hole) { z.hole = true; z.el.classList.add('cv-hole'); }
    }
  }
  function dzStep() {
    fRaf = 0;
    if (!alive) return;
    var now = performance.now(), active = fx > -9000 && now - fLast < 1500, busy = active;
    hctx.setTransform(fdpr, 0, 0, fdpr, 0, 0); hctx.clearRect(0, 0, FW, FH);
    if (active) zonesTrack();
    for (var zi = 0; zi < DZ.length; zi++) {
      var z = DZ[zi]; if (!z.P) continue;
      var near = active && z.near;
      if (near && z.live && now - z.t > 450) buildZone(z);
      if (!near && !z.mv) continue;
      z.mv = false;
      var P = z.P, R2 = DR * DR * 2.2, R15 = DR * 1.5, NR = (DR - 30) * (DR - 30);
      for (var j = 0; j < P.length; j++) {
        var q = P[j];
        if (near) {
          var dx = q.x - fx, dy = q.y - fy, d2 = dx * dx + dy * dy;
          if (d2 < R2) { var d = Math.sqrt(d2) || 1, f = Math.max(0, 1 - d / R15) * 5.5; q.vx += (dx / d) * f + (Math.random() - 0.5) * 0.6; q.vy += (dy / d) * f + (Math.random() - 0.5) * 0.6; }
        } else if (q.x === q.tx && q.y === q.ty) continue;
        q.vx += (q.tx - q.x) * 0.045; q.vy += (q.ty - q.y) * 0.045; q.vx *= 0.82; q.vy *= 0.82; q.x += q.vx; q.y += q.vy;
        var offd = Math.abs(q.x - q.tx) + Math.abs(q.y - q.ty);
        if (offd < 0.25 && Math.abs(q.vx) + Math.abs(q.vy) < 0.05) { q.x = q.tx; q.y = q.ty; q.vx = q.vy = 0; } else z.mv = true;
        var hx = q.tx - fx, hy = q.ty - fy;
        if (offd > 0.6 || (near && hx * hx + hy * hy < NR + 9000)) {
          hctx.globalAlpha = Math.min(1, (0.55 + offd / 30) * q.a); hctx.fillStyle = q.c; hctx.fillRect(q.x, q.y, 1.5, 1.5);
        }
      }
      if (z.mv) busy = true;
    }
    hctx.globalAlpha = 1;
    if (!active) DZ.forEach(holeOff);
    if (busy) fRaf = requestAnimationFrame(dzStep);
  }
  function dzKick() { if (!fRaf) fRaf = requestAnimationFrame(dzStep); }
  function dzSize() { FW = innerWidth; FH = innerHeight; fdpr = Math.min(window.devicePixelRatio || 1, 2); hcv.width = Math.round(FW * fdpr); hcv.height = Math.round(FH * fdpr); }
  function dzReset() { DZ.forEach(function (z) { z.P = null; holeOff(z); }); if (hcv) { dzSize(); dzKick(); } }
  function startField() {
    if (RM || !HOVER) return;
    ZONES.forEach(function (d) {
      Array.prototype.forEach.call(cv.querySelectorAll(d[0]), function (el) {
        el.classList.add('cv-dz');
        DZ.push({ el: el, live: !!d[1], clip: d[2] ? cv.querySelector(d[2]) : null, P: null, hole: false, near: false, mv: false, t: 0 });
      });
    });
    hcv = doc.createElement('canvas'); hcv.className = 'cv-field'; hcv.setAttribute('aria-hidden', 'true');
    cv.appendChild(hcv); hctx = hcv.getContext('2d');
    cleanups.push(function () { if (fRaf) cancelAnimationFrame(fRaf); hcv.remove(); DZ.forEach(holeOff); });
    dzSize();
    on(gate, 'pointermove', function (e) { fx = e.clientX; fy = e.clientY; fLast = performance.now(); dzKick(); }, { passive: true });
    on(gate, 'pointerleave', function () { fx = fy = -9999; dzKick(); });
  }

  /* ---------- start, resize, theme, stop ---------- */
  var rt = 0;
  function onResize() {
    clearTimeout(rt);
    rt = setTimeout(function () {
      fit(); cache.scroll = undefined; if (RM) staticFrame();
      dzReset();
      if (chars.length) { slices(); if (pcv && phase === 'rest') build(false); }
    }, 120);
  }
  fontsReady.then(function () {
    if (!alive) return;
    fit();
    if (RM) staticFrame(); else requestAnimationFrame(function (t) { prev = t; frame(t); });
    startField();
    startParticles();
    on(window, 'resize', onResize);
    var tmo = new MutationObserver(function () { setTimeout(function () { if (alive) { drawWave(acc / STEP); onResize(); } }, 60); });
    tmo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    cleanups.push(function () { tmo.disconnect(); });
  });

  var mo = new MutationObserver(function () {
    if (gate.hidden || gate.style.display === 'none') { alive = false; cleanups.forEach(function (f) { f(); }); mo.disconnect(); }
  });
  mo.observe(gate, { attributes: true, attributeFilter: ['hidden', 'style'] });
})();
