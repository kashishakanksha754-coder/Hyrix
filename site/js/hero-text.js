/* Intro headline motion. Same text, same font; letters are only wrapped. Pick a concept with ?hero=:
     particles  A: ~5k particles assemble into the headline, then hand over to the real text; under the cursor the
                   letters dissolve back into particles that scatter and re-form.
     3d         B: letters fly in from deep space and settle; the headline tilts toward the cursor, nearby letters pop.
     weight     C: a thin→heavy wave sweeps the letters on load; near the cursor letters swell bold; idle "breathing".
     basic         the earlier masked rise + ripple.
   The h1 keeps an aria-label with the full sentence. Everything stops once the intro gate closes. */
(function () {
  'use strict';
  var doc = document, gate = doc.getElementById('gate');
  var title = gate && gate.querySelector('.ig-title');
  if (!title) return;
  var root = doc.documentElement;
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hover = window.matchMedia && matchMedia('(hover: hover)').matches;
  var q = /[?&]hero=([a-z0-9]+)/.exec(location.search);
  var MODE = (q && q[1]) || 'particles';
  if (['particles', '3d', 'weight', 'basic'].indexOf(MODE) < 0) MODE = 'particles';
  if (reduced) MODE = 'basic';
  title.setAttribute('aria-label', title.textContent.replace(/\s+/g, ' ').trim());
  var alive = true, cleanups = [];
  function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); cleanups.push(function () { t.removeEventListener(ev, fn, o); }); }

  /* ---------- split into letters (outer .ig-ch for interaction, inner .ig-ci for entrance) ---------- */
  var chars = [];
  function split(lines) {
    Array.prototype.forEach.call(lines, function (line) {
      var grad = line.classList.contains('ig-line-grad');
      Array.prototype.forEach.call(line.querySelectorAll('.ig-w'), function (w) {
        var txt = w.textContent; w.textContent = '';
        for (var i = 0; i < txt.length; i++) {
          var o = doc.createElement('span'); o.className = 'ig-ch'; o.setAttribute('aria-hidden', 'true');
          var n = doc.createElement('span'); n.className = 'ig-ci'; n.textContent = txt[i];
          o.appendChild(n); w.appendChild(o);
          chars.push({ el: o, inner: n, line: line, grad: grad, serif: w.classList.contains('ig-serif'), x: 0, y: 0, idx: chars.length });
        }
      });
    });
  }
  /* each gradient letter carries its own slice of the line's gradient, so the colour runs continuously */
  function gradSlices() {
    var lines = {};
    chars.forEach(function (c) {
      if (!c.grad) return;
      var lr = c.line.getBoundingClientRect(), r = c.inner.getBoundingClientRect();
      var span = lines.w || (lines.w = lr.width);
      c.inner.style.setProperty('--gw', Math.round(span) + 'px');
      c.inner.style.setProperty('--gx', Math.round(r.left - lr.left) + 'px');
    });
  }
  function measure() {
    chars.forEach(function (c) { var r = c.el.getBoundingClientRect(); c.x = r.left + r.width / 2; c.y = r.top + r.height / 2; });
  }

  if (MODE === 'basic') { basic(); return; }

  root.classList.add('hx-split', 'hx-' + MODE);
  split(title.querySelectorAll('.ig-line'));
  var ready = (doc.fonts && doc.fonts.ready) ? doc.fonts.ready : Promise.resolve();

  ready.then(function () {
    gradSlices(); measure();
    if (MODE === '3d') mode3d();
    else if (MODE === 'weight') modeWeight();
    else modeParticles();
    on(window, 'resize', function () { gradSlices(); measure(); });
  });

  /* ======================= B · 3D depth ======================= */
  function mode3d() {
    chars.forEach(function (c, i) {
      var s = c.el.style, r = function (a) { return (Math.random() * 2 - 1) * a; };
      s.setProperty('--d', (0.25 + i * 0.035).toFixed(3) + 's');
      s.setProperty('--rx', r(80).toFixed(0) + 'deg'); s.setProperty('--ry', r(120).toFixed(0) + 'deg');
      s.setProperty('--fx', r(260).toFixed(0) + 'px'); s.setProperty('--fy', r(180).toFixed(0) + 'px');
    });
    title.classList.add('hx-go');
    if (!hover) return;
    var px = -9999, py = -9999, raf = 0;
    function apply() {
      raf = 0;
      var r = title.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var nx = Math.max(-1, Math.min(1, (px - cx) / (window.innerWidth / 2))), ny = Math.max(-1, Math.min(1, (py - cy) / (window.innerHeight / 2)));
      title.style.setProperty('--tx', (ny * -9).toFixed(2) + 'deg'); title.style.setProperty('--ty', (nx * 12).toFixed(2) + 'deg');
      for (var i = 0; i < chars.length; i++) {
        var c = chars[i], dx = c.x - px, dy = (c.y - py) * 1.4, d = Math.sqrt(dx * dx + dy * dy), v = d < 220 ? Math.pow(1 - d / 220, 2) : 0;
        c.el.style.setProperty('--z', (v * 70).toFixed(1) + 'px');
      }
    }
    on(gate, 'pointermove', function (e) { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(apply); }, { passive: true });
    on(gate, 'pointerleave', function () { px = py = -9999; title.style.setProperty('--tx', '0deg'); title.style.setProperty('--ty', '0deg'); chars.forEach(function (c) { c.el.style.setProperty('--z', '0px'); }); });
  }

  /* ======================= C · kinetic weight ======================= */
  function modeWeight() {
    var base = 600, t0 = performance.now(), px = -9999, py = -9999, lastSet = 0;
    chars.forEach(function (c) { c.wt = 100; c.inner.style.fontWeight = 100; });
    title.classList.add('hx-go');
    function wtFor(c, now) {
      var t = (now - t0) / 1000;
      // load: a wave travels left→right: thin → 900 → settles at base
      var arrive = 0.35 + (c.x / window.innerWidth) * 1.3, k = (t - arrive) / 0.9;
      var w = k <= 0 ? 100 : (k < 0.5 ? 100 + (900 - 100) * (k / 0.5) : (k < 1 ? 900 - (900 - base) * ((k - 0.5) / 0.5) : base));
      if (t > arrive + 1) w = base + 70 * Math.sin(t * 1.4 - c.x / 140);                 // idle breathing wave
      var dx = c.x - px, dy = (c.y - py) * 1.5, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 200) { var v = Math.pow(1 - d / 200, 1.6); w = w + (900 - w) * v; }            // cursor swell
      return Math.round(w / 10) * 10;
    }
    function tick(now) {
      if (!alive) return;
      if (now - lastSet > 33) {                     // ~30 updates/s; CSS eases between them
        lastSet = now;
        for (var i = 0; i < chars.length; i++) {
          var c = chars[i]; if (c.serif) continue;
          var w = wtFor(c, now);
          if (w !== c.wt) { c.wt = w; c.inner.style.fontWeight = w; }
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    if (hover) on(gate, 'pointermove', function (e) { px = e.clientX; py = e.clientY; }, { passive: true });
    on(gate, 'pointerleave', function () { px = py = -9999; });
  }

  /* ======================= A · particle assemble + dissolve ======================= */
  function modeParticles() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cv = doc.createElement('canvas'); cv.className = 'hx-pcv'; cv.setAttribute('aria-hidden', 'true');
    gate.appendChild(cv);
    var ctx = cv.getContext('2d');
    var P = [], W = 0, H = 0, ox = 0, oy = 0, phase = 'assemble', t0 = 0, px = -9999, py = -9999, lastHover = 0;
    var light = root.getAttribute('data-theme') === 'light';

    function build() {
      var r = title.getBoundingClientRect(), pad = 80;
      ox = r.left - pad; oy = r.top - pad; W = Math.ceil(r.width + pad * 2); H = Math.ceil(r.height + pad * 2);
      cv.style.left = ox + 'px'; cv.style.top = oy + 'px'; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      // rasterise each letter where the DOM put it, in its own colour, then sample the pixels
      var off = doc.createElement('canvas'); off.width = W; off.height = H;
      var o = off.getContext('2d');
      var ink = getComputedStyle(title).color;
      var gA = light ? '#5B4CF5' : '#6E62FF', gB = light ? '#9B5CC4' : '#B57BD8', gC = light ? '#E0663D' : '#F0875F';
      chars.forEach(function (c) {
        var cr = c.inner.getBoundingClientRect(), cs = getComputedStyle(c.inner);
        o.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        o.textBaseline = 'alphabetic';
        var m = o.measureText(c.inner.textContent);
        var asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.9, desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.25;
        var by = cr.top - oy + (cr.height - (asc + desc)) / 2 + asc;
        if (c.grad) {
          var lr = c.line.getBoundingClientRect(), g = o.createLinearGradient(lr.left - ox, 0, lr.right - ox, 0);
          g.addColorStop(0, gA); g.addColorStop(0.52, gB); g.addColorStop(1, gC); o.fillStyle = g;
        } else o.fillStyle = ink;
        o.fillText(c.inner.textContent, cr.left - ox, by);
      });
      var img = o.getImageData(0, 0, W, H).data, step = W > 1100 ? 3 : 2;
      P = [];
      for (var y = 0; y < H; y += step) for (var x = 0; x < W; x += step) {
        var a = (y * W + x) * 4;
        if (img[a + 3] > 140) P.push({ tx: x, ty: y, x: 0, y: 0, vx: 0, vy: 0, c: 'rgb(' + img[a] + ',' + img[a + 1] + ',' + img[a + 2] + ')',
          s: Math.random(), dl: (x / W) * 0.55 + Math.random() * 0.35 });
      }
      P.forEach(function (p) {   // start scattered across the stage, drifting in from all sides
        var ang = Math.random() * Math.PI * 2, rad = 260 + Math.random() * 520;
        p.sx = W / 2 + Math.cos(ang) * rad; p.sy = H / 2 + Math.sin(ang) * rad * 0.55; p.x = p.sx; p.y = p.sy;
      });
    }
    function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : 1 - Math.pow(1 - k, 4); }

    function frame(now) {
      if (!alive) return;
      if (!t0) t0 = now;
      var t = (now - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (phase === 'assemble') {
        var done = true;
        for (var i = 0; i < P.length; i++) {
          var p = P[i], k = ease((t - p.dl) / 1.15);
          if (k < 1) done = false;
          p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k;
          ctx.globalAlpha = 0.25 + 0.75 * k; ctx.fillStyle = p.c;
          var sz = 1.7 - 0.5 * k; ctx.fillRect(p.x, p.y, sz, sz);
        }
        if (t > 0.9) title.classList.add('hx-solid');   // real text fades in under the arriving particles
        if (done) { phase = 'rest'; P.forEach(function (p) { p.x = p.tx; p.y = p.ty; }); }
      } else if (now - lastHover < 900 || px > -9000) {
        // dissolve: particles near the cursor are pushed away, then spring home; the DOM text is masked there
        var lx = px - ox, ly = py - oy, R = 95;
        for (var j = 0; j < P.length; j++) {
          var q = P[j], dx = q.x - lx, dy = q.y - ly, d2 = dx * dx + dy * dy;
          if (d2 < R * R * 2.2) {
            var d = Math.sqrt(d2) || 1, f = Math.max(0, 1 - d / (R * 1.5)) * 5.5;
            q.vx += (dx / d) * f + (Math.random() - 0.5) * 0.6; q.vy += (dy / d) * f + (Math.random() - 0.5) * 0.6;
          }
          q.vx += (q.tx - q.x) * 0.045; q.vy += (q.ty - q.y) * 0.045;
          q.vx *= 0.82; q.vy *= 0.82; q.x += q.vx; q.y += q.vy;
          var off = Math.abs(q.x - q.tx) + Math.abs(q.y - q.ty);
          var near = (q.tx - lx) * (q.tx - lx) + (q.ty - ly) * (q.ty - ly) < (R + 26) * (R + 26);
          if (off > 0.6 || near) { ctx.globalAlpha = Math.min(1, 0.55 + off / 30); ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, 1.6, 1.6); }
        }
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }

    build();
    title.classList.add('hx-go');
    requestAnimationFrame(frame);
    if (hover) {
      on(gate, 'pointermove', function (e) {
        var r = title.getBoundingClientRect(), inside = e.clientX > r.left - 60 && e.clientX < r.right + 60 && e.clientY > r.top - 40 && e.clientY < r.bottom + 40;
        if (phase !== 'rest' || !inside) { if (px > -9000) { px = py = -9999; lastHover = performance.now(); title.classList.remove('hx-hole'); } return; }
        px = e.clientX; py = e.clientY; lastHover = performance.now();
        title.style.setProperty('--mx', (e.clientX - r.left) + 'px'); title.style.setProperty('--my', (e.clientY - r.top) + 'px');
        title.classList.add('hx-hole');
      }, { passive: true });
    }
    on(window, 'resize', function () { if (phase === 'rest') build(); });
    cleanups.push(function () { cv.remove(); });
  }

  /* ======================= basic (previous) ======================= */
  function basic() {
    var line1 = title.querySelector('.ig-line:not(.ig-line-grad)');
    if (!line1 || reduced || !hover) return;
    root.classList.add('hx-basic');
    split([line1]);
    var px = -9999, py = -9999, raf = 0, measured = false;
    function apply() {
      raf = 0; if (!measured) { measure(); measured = true; }
      chars.forEach(function (o) { var dx = o.x - px, dy = (o.y - py) * 1.6, d = Math.sqrt(dx * dx + dy * dy), v = d < 170 ? Math.pow(1 - d / 170, 2) : 0; o.el.style.setProperty('--lift', Math.round(v * 100) / 100); });
    }
    setTimeout(function () {
      on(gate, 'pointermove', function (e) { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(apply); }, { passive: true });
      on(gate, 'pointerleave', function () { px = py = -9999; if (!raf) raf = requestAnimationFrame(apply); });
    }, 1900);
    on(window, 'resize', function () { measured = false; });
  }

  /* stop everything once the gate closes */
  var mo = new MutationObserver(function () {
    if (gate.hidden || gate.style.display === 'none') { alive = false; cleanups.forEach(function (f) { f(); }); mo.disconnect(); }
  });
  mo.observe(gate, { attributes: true, attributeFilter: ['hidden', 'style'] });
})();
