/* HYRIXAI cinematic site: the entry gate / intro page (INTRO).
   Silk light ribbons + starfield on a canvas, a pointer spotlight, the speaking voice orb,
   the magnetic play button and the auto-advancing journey stepper.
   Runs its own requestAnimationFrame loop ONLY while the gate is open; it stops for good
   (listeners removed, canvas released) once main.js closes the gate (#gate.is-leaving).
   main.js still owns the gate's behaviour (click delegation on [data-gate], html.gated, hiding). */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement;
  var gate = doc.getElementById('gate');
  if (!gate) return;
  var CFG = window.HYRIX || {};

  /* ---------- fonts: make sure Montserrat is requested (the head normally does this) ---------- */
  try {
    var hasFont = false, links = doc.querySelectorAll('link[rel="stylesheet"]');
    for (var li = 0; li < links.length; li++) if (/Montserrat/i.test(links[li].href)) hasFont = true;
    if (!hasFont) {
      var fl = doc.createElement('link');
      fl.rel = 'stylesheet';
      fl.href = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700&display=swap';
      doc.head.appendChild(fl);
    }
  } catch (e) { /* ignore */ }

  /* ---------- brand copy ---------- */
  try {
    var brand = CFG.brand || 'HYRIXAI';
    var tNodes = gate.querySelectorAll('[data-ig-t]');
    for (var ti = 0; ti < tNodes.length; ti++) {
      var tpl = tNodes[ti].getAttribute('data-ig-t');
      tNodes[ti].textContent = CFG.t ? CFG.t(tpl) : tpl.replace(/\{brand\}/g, brand);
    }
    var mark = gate.querySelector('[data-ig-mark]');
    if (mark) {
      var m = /^(.*?)(AI)$/.exec(brand);
      mark.textContent = m ? m[1] : brand;
      if (m) { var sp = doc.createElement('span'); sp.textContent = m[2]; mark.appendChild(sp); }
    }
  } catch (e) { /* ignore */ }

  if (root.classList.contains('no-gate') || /[?&]gate=0(&|$)/.test(location.search)) return;

  /* ---------- environment ---------- */
  var mq = function (q) { return !!(window.matchMedia && matchMedia(q).matches); };
  var reduced = mq('(prefers-reduced-motion: reduce)');
  var finePointer = mq('(hover: hover) and (pointer: fine)');
  var now0 = performance.now();

  var cv = gate.querySelector('.ig-canvas');
  var ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  var playBtn = gate.querySelector('[data-gate="play"]');
  var spot = gate.querySelector('.ig-spot');
  var orbCore = gate.querySelector('.ig-orb-core');
  var waveA = gate.querySelector('.ig-wave-a'), waveB = gate.querySelector('.ig-wave-b');
  var title = gate.querySelector('.ig-title');

  var W = 1, Hh = 1, dpr = 1, quality = 1;
  var N = 64, STRANDS = 9;
  var ribY = 0.46, ribYc = -1;
  var stars = [];
  var xs, cys, hws;

  // pointer: raw (rx, ry), smoothed (x, y); inf = how strongly the field pulls (0..1)
  var ptr = { rx: -9999, ry: -9999, x: 0, y: 0, inf: 0, infT: 0, lastTouch: 0 };
  var hover = 0, hoverT = 0, near = 0;
  var btn = { cx: -9999, cy: -9999, mx: 0, my: 0, vx: 0, vy: 0 };

  var leaving = false, leaveStart = 0, stopped = false, raf = 0, last = 0, time = 7.5;
  var slow = 0;

  /* theme: dark = additive aurora on black; light = normal compositing, soft lilac on off-white */
  var light = false;
  function readTheme() { light = root.getAttribute('data-theme') === 'light'; }
  readTheme();

  /* Ribbons. y = offset from the headline centre (× height), amp = sway (× height), w = width (× height),
     k = waves across the screen, sp = drift speed, tw/ts = twist frequency/speed, c = rgb, a = alpha. */
  var RIBS = [ // subtle: three wide, soft, slow silk bands
    { y: -0.02, amp: 0.045, w: 0.26, k: 0.55, sp:  0.10, ph: 0.0, tw: 0.30, ts:  0.06, tilt:  0.08, c: '132,148,204', a: 0.48 },
    { y:  0.06, amp: 0.055, w: 0.30, k: 0.45, sp: -0.08, ph: 1.9, tw: 0.25, ts: -0.05, tilt: -0.07, c: '110,98,255',  a: 0.50 },
    { y:  0.13, amp: 0.040, w: 0.20, k: 0.60, sp:  0.07, ph: 4.4, tw: 0.28, ts:  0.04, tilt: -0.04, c: '181,123,216', a: 0.30 }
  ];
  /* light theme ribbons: same motion, softer lilac / violet / orchid at low alpha (normal compositing) */
  var RIBS_LIGHT = ['150,140,230', '120,106,250', '178,128,214'];
  var RIBS_LIGHT_A = [0.42, 0.40, 0.26];

  /* seeded random so the starfield doesn't jump on resize */
  var seed = 7;
  var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- layout ---------- */
  function measureGradient() {
    var line = gate.querySelector('.ig-line-grad');
    if (!line) return;
    var ws = line.querySelectorAll('.ig-w'), minL = Infinity, maxR = -Infinity, i;
    for (i = 0; i < ws.length; i++) {
      minL = Math.min(minL, ws[i].offsetLeft);
      maxR = Math.max(maxR, ws[i].offsetLeft + ws[i].offsetWidth);
    }
    if (!isFinite(minL)) return;
    for (i = 0; i < ws.length; i++) {
      ws[i].style.setProperty('--gw', Math.round(maxR - minL) + 'px');
      ws[i].style.setProperty('--gx', Math.round(ws[i].offsetLeft - minL) + 'px');
    }
  }
  function measure() {
    try {
      if (title) {
        var r = title.getBoundingClientRect();
        if (r.height) ribY = clamp((r.top + r.height * 0.58) / Hh, 0.25, 0.7);
      }
      if (playBtn) {
        var b = playBtn.getBoundingClientRect();
        btn.cx = b.left + b.width / 2 - btn.mx;
        btn.cy = b.top + b.height / 2 - btn.my;
      }
      measureGradient();
    } catch (e) { /* ignore */ }
  }
  function resize() {
    W = Math.max(1, window.innerWidth); Hh = Math.max(1, window.innerHeight);
    var d = Math.min(window.devicePixelRatio || 1, 2);
    dpr = quality < 1 ? Math.min(d, 1) : d;
    var mobile = W < 760;
    N = mobile ? 40 : (quality < 1 ? 44 : 64);
    STRANDS = mobile || quality < 1 ? 5 : 7;
    xs = new Float32Array(N + 1); cys = new Float32Array(N + 1); hws = new Float32Array(N + 1);
    if (ctx) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (!ptr.inf) { ptr.x = W * 0.5; ptr.y = Hh * 0.45; }
    seed = 7; stars = [];
    var n = Math.round(clamp(W * Hh / 9500, 40, 160));
    for (var i = 0; i < n; i++) {
      var big = rnd() < 0.08;
      stars.push({
        x: rnd(), y: rnd(), r: big ? 1.6 + rnd() * 0.6 : 0.6 + rnd() * 0.8,
        a: big ? 0.75 + rnd() * 0.25 : 0.25 + rnd() * 0.5,
        s: 0.6 + rnd() * 2.2, p: rnd() * 6.283, z: 0.2 + rnd() * 0.8, big: big
      });
    }
    measure();
    if (ribYc < 0 || reduced) ribYc = ribY;
    if (reduced || !raf) draw(performance.now(), 0);
  }

  /* ---------- drawing ---------- */
  function drawStars(t, alpha, streak) {
    var px = (ptr.x / W - 0.5), py = (ptr.y / Hh - 0.5);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = light ? 'rgb(112,104,150)' : '#fff';
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = reduced ? 0.8 : 0.55 + 0.45 * Math.sin(t * s.s + s.p);
      var x = s.x * W - px * 14 * s.z * ptr.inf, y = s.y * Hh - py * 10 * s.z * ptr.inf;
      ctx.globalAlpha = s.a * tw * alpha * (light ? 0.42 : 1);
      if (light && streak <= 1) { // tiny soft grey-violet specks, no sparkle cross
        var rr = s.r * 0.6;
        ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.283); ctx.fill();
        continue;
      }
      if (streak > 1) { var len = Math.min(220, streak * s.z); ctx.fillRect(x - len, y, len, s.r * 0.8); continue; }
      ctx.fillRect(x - s.r / 2, y - s.r / 2, s.r, s.r);
      if (s.big && tw > 0.7) { ctx.globalAlpha *= 0.35; ctx.fillRect(x - s.r * 2, y - 0.3, s.r * 4, 0.6); ctx.fillRect(x - 0.3, y - s.r * 2, 0.6, s.r * 4); }
    }
  }

  function drawRibbon(r, gain, flat, t, ri) {
    var base = (ribYc + r.y) * Hh, A = r.amp * Hh * flat, HW = r.w * Hh * 0.5;
    if (W < 760) { A *= 0.8; HW *= 0.75; }
    var x0 = -0.08 * W, span = 1.16 * W, mf = 0, i, j;
    var inf = ptr.inf, sx = W * 0.2, sy = Hh * 0.26;
    for (i = 0; i <= N; i++) {
      var u = i / N, x = x0 + u * span, ang = u * Math.PI * r.k;
      var cy = base + r.tilt * Hh * (u - 0.5) * flat + A * (0.72 * Math.sin(ang + r.ph + t * r.sp) + 0.28 * Math.sin(2.3 * ang - r.ph * 1.3 - t * r.sp * 1.4));
      var tw = Math.cos(u * Math.PI * r.tw * 2 + r.ph + t * r.ts);
      var hw = HW * (0.55 + 0.45 * Math.abs(tw)) * (tw < 0 ? -1 : 1) * (0.6 + 0.4 * flat);
      if (inf > 0.002) {
        var dx = (x - ptr.x) / sx, dy = (cy - ptr.y) / sy;
        var f = Math.exp(-(dx * dx + dy * dy)) * inf;
        cy += (ptr.y - cy) * f * 0.3;
        hw *= 1 + f * 0.45;
        if (f > mf) mf = f;
      }
      xs[i] = x; cys[i] = cy; hws[i] = hw;
    }
    var alpha = Math.min(0.95, (light ? RIBS_LIGHT_A[ri] : r.a) * gain * (1 + mf * 0.8));
    if (alpha < 0.004) return;
    var c = 'rgba(' + (light ? RIBS_LIGHT[ri] : r.c) + ',', peak = 0.5 + 0.22 * Math.sin(t * 0.11 + r.ph);
    var g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, c + '0)');
    g.addColorStop(0.18, c + '.7)');
    g.addColorStop(peak, c + '1)');
    g.addColorStop(0.84, c + '.7)');
    g.addColorStop(1, c + '0)');
    ctx.strokeStyle = g;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // Aurora haze: the centre line stroked many times, wide to narrow, at low alpha. With additive blending this
    // builds a soft glow that is brightest in the middle and fades to nothing: no edges, no corners.
    var avgHW = 0;
    for (i = 0; i <= N; i++) avgHW += Math.abs(hws[i]);
    avgHW /= (N + 1);
    var LAYERS = W < 760 ? 6 : 9;
    for (j = 0; j < LAYERS; j++) {
      var k = 1 - j / LAYERS;                 // 1 -> ~0.1
      ctx.lineWidth = Math.max(1, avgHW * 2.4 * k);
      ctx.globalAlpha = alpha * 0.028;
      ctx.beginPath();
      ctx.moveTo(xs[0], cys[0]);
      for (i = 1; i <= N; i++) ctx.lineTo(xs[i], cys[i]);
      ctx.stroke();
    }

    // Silk threads: a few fine lines of light weaving through the haze (offsets breathe with the twist, never cross).
    var TH = STRANDS > 5 ? 3 : 2;
    ctx.lineWidth = 0.8;
    for (j = 0; j < TH; j++) {
      var off = (j - (TH - 1) / 2) * 0.42;     // -0.42, 0, 0.42 (× half-width)
      ctx.globalAlpha = alpha * (j === (TH - 1) / 2 ? 0.30 : 0.18) * (light ? 0.6 : 1);
      ctx.beginPath();
      for (i = 0; i <= N; i++) {
        var y = cys[i] + Math.abs(hws[i]) * off * (0.75 + 0.25 * Math.sin(i * 0.21 + t * 0.4 + r.ph + j));
        if (i === 0) ctx.moveTo(xs[i], y); else ctx.lineTo(xs[i], y);
      }
      ctx.stroke();
    }
  }

  /* ---------- smoke: a flow field of faint strands whose trails build up into drifting wisps ---------- */
  var SM = 0.5;                       // the smoke renders at half resolution: softer, and cheaper
  var sc = null, sctx = null, parts = [], smW = 0, smH = 0;
  function smokeInit() {
    smW = Math.max(1, Math.ceil(W * SM)); smH = Math.max(1, Math.ceil(Hh * SM));
    if (!sc) { sc = doc.createElement('canvas'); sctx = sc.getContext('2d'); }
    sc.width = smW; sc.height = smH;
    var n = Math.round(clamp(W * Hh / 42000, 18, 40) * (W < 760 ? 0.7 : 1));
    parts = [];
    for (var i = 0; i < n; i++) parts.push(spawn({}));
    for (var k = 0; k < (reduced ? 320 : 220); k++) smokeStep(16, k * 0.016, 1);   // pre-warm: wisps are there from the first frame
  }
  function spawn(p) { p.x = Math.random() * smW; p.y = Math.random() * smH; p.life = 160 + Math.random() * 320; return p; }
  function field(x, y, t) {
    var f = Math.sin(x * 0.0062 + t * 0.07) + Math.cos(y * 0.0074 - t * 0.055) +
            0.8 * Math.sin((x - y) * 0.0041 + t * 0.04) + 0.6 * Math.cos((x + y) * 0.0026 - t * 0.02);
    return f * 1.35 + t * 0.02;
  }
  function smokeStep(dt, t, gain) {
    if (!sctx) return;
    var k = dt / 16;
    sctx.globalCompositeOperation = 'destination-out';            // trails fade toward transparent
    sctx.fillStyle = 'rgba(0,0,0,' + (0.012 * k).toFixed(4) + ')';
    sctx.fillRect(0, 0, smW, smH);
    sctx.globalCompositeOperation = 'source-over';
    var px = ptr.x * SM, py = ptr.y * SM, inf = ptr.inf || 0, R = 120 * SM * 2;
    var seg = smokeStep.seg || (smokeStep.seg = []); seg.length = 0;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], a = field(p.x, p.y, t);
      var vx = Math.cos(a), vy = Math.sin(a);
      if (inf > 0.01) {                                              // the cursor stirs the smoke into a swirl
        var dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;
        if (d2 < R * R) { var f = (1 - Math.sqrt(d2) / R) * 2.2 * inf, d = Math.sqrt(d2) || 1; vx += (-dy / d) * f + (dx / d) * f * 0.35; vy += (dx / d) * f + (dy / d) * f * 0.35; }
      }
      var nx = p.x + vx * 0.75 * k, ny = p.y + vy * 0.75 * k;
      seg.push(p.x, p.y, nx, ny);
      p.x = nx; p.y = ny; p.life -= k;
      if (p.life <= 0 || nx < -4 || ny < -4 || nx > smW + 4 || ny > smH + 4) spawn(p);
    }
    var col = light ? '112,92,214' : '186,170,255', pass = [[7, light ? 0.006 : 0.013], [1, light ? 0.03 : 0.065]];
    sctx.lineCap = 'round';
    for (var q = 0; q < 2; q++) {
      sctx.lineWidth = pass[q][0];
      sctx.strokeStyle = 'rgba(' + col + ',' + (pass[q][1] * gain).toFixed(4) + ')';
      sctx.beginPath();
      for (var j = 0; j < seg.length; j += 4) { sctx.moveTo(seg[j], seg[j + 1]); sctx.lineTo(seg[j + 2], seg[j + 3]); }
      sctx.stroke();
    }
  }

  function draw(now, dt) {
    if (!ctx) return;
    var L = leaving ? clamp((now - leaveStart) / 900, 0, 1) : 0;
    var fadeIn = reduced ? 1 : clamp((now - now0) / 1300, 0, 1);
    fadeIn = 1 - Math.pow(1 - fadeIn, 3);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (leaving) { // motion trails while the ribbons streak away
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = (light ? 'rgba(247,246,241,' : 'rgba(0,0,0,') + (0.3 + 0.5 * L) + ')';
      ctx.fillRect(0, 0, W, Hh);
    } else if (light) {
      // opaque off-white base: faint strokes over transparent pixels lose their colour (premultiplied alpha) and read grey
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = '#F7F6F1';
      ctx.fillRect(0, 0, W, Hh);
    } else {
      ctx.clearRect(0, 0, W, Hh);
    }

    var t = reduced ? 7.5 : time;
    var exitGain = !leaving ? 1 : (L < 0.35 ? 1 + L * 4 : Math.max(0, 2.4 * (1 - (L - 0.35) / 0.4)));
    var starA = fadeIn * (leaving ? Math.max(0, 1 - L * 1.4) : 1);
    drawStars(now / 1000, starA, leaving ? 6 + 140 * L * L : 0);

    // soft violet spotlight behind the headline
    var gain = fadeIn * (1 + hover * 0.3 + near * 0.1) * (leaving ? Math.max(0, 1 - L * 1.3) : 1);
    var cy = (ribYc > 0 ? ribYc : 0.42) * Hh, rad = Math.max(W, Hh) * 0.55;
    var g = ctx.createRadialGradient(W * 0.5, cy, 0, W * 0.5, cy, rad);
    if (light) { g.addColorStop(0, 'rgba(140,124,255,.16)'); g.addColorStop(0.45, 'rgba(181,123,216,.07)'); g.addColorStop(1, 'rgba(247,246,241,0)'); }
    else { g.addColorStop(0, 'rgba(110,98,255,.30)'); g.addColorStop(0.4, 'rgba(84,62,170,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = fadeIn * (leaving ? 1 - L : 1);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    // smoke wisps
    // (smoke strands removed at the owner's request: spotlight + starfield only)
    ctx.globalAlpha = 1;
  }

  /* ---------- the voice orb ---------- */
  function wavePath(R, amp, t, k) {
    var d = '', n = 72;
    for (var i = 0; i <= n; i++) {
      var a = (i / n) * Math.PI * 2;
      var rr = R + amp * (0.55 * Math.sin(3 * a + t * 2.2 * k) + 0.3 * Math.sin(5 * a - t * 3.1 + k) + 0.15 * Math.sin(11 * a + t * 5.3 * k));
      d += (i ? 'L' : 'M') + (60 + rr * Math.cos(a)).toFixed(2) + ' ' + (60 + rr * Math.sin(a)).toFixed(2);
    }
    return d + 'Z';
  }
  function orb(now) {
    if (!waveA) return;
    var t = reduced ? 1.3 : now / 1000;
    var speak = 0.5 + 0.5 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1);
    var e = Math.min(1.3, 0.22 + near * 0.8 + hover * 0.35);
    var amp = reduced ? 2 : 1 + e * 6.5 * (0.35 + 0.65 * speak);
    waveA.setAttribute('d', wavePath(40, amp, t, 1));
    if (waveB) waveB.setAttribute('d', wavePath(46, amp * 0.6, t + 2.1, 0.8));
    if (orbCore) orbCore.style.setProperty('--ig-orb-s', (1 + (reduced ? 0 : 0.05 * speak * (0.4 + e))).toFixed(3));
  }

  /* ---------- magnetic play button ---------- */
  function magnet() {
    if (!playBtn || reduced || !finePointer) return;
    var tx = 0, ty = 0;
    if (!leaving) {
      var dx = ptr.rx - btn.cx, dy = ptr.ry - btn.cy, d = Math.sqrt(dx * dx + dy * dy), R = 160;
      if (d < R) { var f = 0.3 * (1 - d / R * 0.4); tx = clamp(dx * f, -12, 12); ty = clamp(dy * f, -9, 9); }
    }
    btn.vx = (btn.vx + (tx - btn.mx) * 0.16) * 0.72;
    btn.vy = (btn.vy + (ty - btn.my) * 0.16) * 0.72;
    btn.mx += btn.vx; btn.my += btn.vy;
    if (Math.abs(btn.mx) < 0.01 && Math.abs(btn.vx) < 0.01) btn.mx = 0;
    if (Math.abs(btn.my) < 0.01 && Math.abs(btn.vy) < 0.01) btn.my = 0;
    playBtn.style.setProperty('--mx', btn.mx.toFixed(2) + 'px');
    playBtn.style.setProperty('--my', btn.my.toFixed(2) + 'px');
  }

  /* ---------- main loop (gate only) ---------- */
  function frame(now) {
    raf = 0;
    if (stopped) return;
    var dt = last ? Math.min(64, now - last) : 16.7;
    last = now;

    // adaptive quality: sustained slow frames -> DPR 1 and fewer strands
    if (quality === 1 && now - now0 > 1500) {
      slow = dt > 24 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 40) { quality = 0.6; resize(); }
    }

    var kp = 1 - Math.exp(-dt / 110);
    ptr.x += ((ptr.rx > -9000 ? ptr.rx : W / 2) - ptr.x) * kp;
    ptr.y += ((ptr.ry > -9000 ? ptr.ry : Hh * 0.45) - ptr.y) * kp;
    if (ptr.lastTouch && now - ptr.lastTouch > 1400) { ptr.infT = 0; ptr.lastTouch = 0; }
    ptr.inf += (ptr.infT - ptr.inf) * (1 - Math.exp(-dt / 420));
    hover += (hoverT - hover) * (1 - Math.exp(-dt / 220));
    var nd = Math.sqrt(Math.pow(ptr.rx - btn.cx, 2) + Math.pow(ptr.ry - btn.cy, 2));
    var nearT = leaving ? 0 : clamp(1 - nd / 300, 0, 1);
    near += (nearT - near) * (1 - Math.exp(-dt / 200));

    ribYc += (ribY - ribYc) * (1 - Math.exp(-dt / 500));
    var L = leaving ? clamp((now - leaveStart) / 900, 0, 1) : 0;
    var speed = 1 + hover * 0.9 + (leaving ? 16 * L * L : 0);
    time += (dt / 1000) * speed;

    draw(now, dt);
    orb(now);
    magnet();
    if (spot && finePointer && ptr.rx > -9000) spot.style.transform = 'translate3d(' + ptr.x.toFixed(1) + 'px,' + ptr.y.toFixed(1) + 'px,0)';

    if (leaving && L >= 1) { teardown(); return; }
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (stopped || reduced || raf || doc.hidden) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }
  function pause() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  /* ---------- input ---------- */
  function onMove(e) {
    if (leaving) return;
    ptr.rx = e.clientX; ptr.ry = e.clientY;
    if (e.pointerType === 'touch' || e.pointerType === 'pen') { ptr.infT = 0.85; ptr.lastTouch = performance.now(); }
    else { ptr.infT = 1; if (finePointer) gate.classList.add('has-pointer'); }
  }
  function onOut(e) {
    if (!e.relatedTarget) { ptr.infT = 0; gate.classList.remove('has-pointer'); }
  }
  function onTilt(e) {
    if (leaving || e.gamma == null || ptr.lastTouch || finePointer) return;
    ptr.rx = W * (0.5 + clamp(e.gamma / 35, -1, 1) * 0.42);
    ptr.ry = Hh * (ribY + clamp((e.beta - 45) / 35, -1, 1) * 0.2);
    ptr.infT = 0.6;
  }
  function onHoverIn() { if (!leaving) { hoverT = 1; gate.classList.add('is-hot'); } }
  function onHoverOut() { hoverT = 0; gate.classList.remove('is-hot'); }
  function onKey(e) {
    if (e.key !== 'Enter' || leaving || !playBtn) return;
    var tg = e.target;
    if (tg && tg.closest && tg.closest('button, a, input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    playBtn.click();
  }
  var resizeT = 0;
  function onResize() { clearTimeout(resizeT); resizeT = setTimeout(resize, 120); }
  function onVis() { if (doc.hidden) pause(); else start(); }

  /* ---------- journey stepper ---------- */
  var stepItems = gate.querySelectorAll('.ig-step-item');
  var stepsWrap = gate.querySelector('.ig-steps');
  var cap = gate.querySelector('.ig-step-cap');
  var seq = 0, stepTimer = 0, stepHold = -1;
  function setStep(a, filled) {
    for (var i = 0; i < stepItems.length; i++) {
      stepItems[i].classList.toggle('is-active', i === a);
      stepItems[i].classList.toggle('is-done', i < filled);
      stepItems[i].classList.toggle('is-filled', i < filled);
    }
    if (cap && stepItems[a]) {
      var nm = stepItems[a].querySelector('.ig-name'), tip = stepItems[a].querySelector('.ig-tip');
      cap.innerHTML = '';
      var b = doc.createElement('b'); b.textContent = nm ? nm.textContent : '';
      cap.appendChild(b); cap.appendChild(doc.createTextNode(tip ? tip.textContent : ''));
    }
  }
  function stepTick() {
    if (stepHold >= 0 || stopped) return;
    seq = (seq + 1) % 7;                     // 0..5 = steps, 6 = hold with everything filled
    if (seq === 0 && stepsWrap) {
      stepsWrap.classList.add('is-resetting');
      setTimeout(function () { stepsWrap && stepsWrap.classList.remove('is-resetting'); }, 600);
    }
    var a = Math.min(seq, 5);
    setStep(a, seq === 6 ? 5 : a);
  }
  function stepEnter(i) {
    return function () {
      stepHold = i;
      for (var k = 0; k < stepItems.length; k++) stepItems[k].classList.toggle('is-tip', k === i);
      setStep(i, i);
    };
  }
  function stepLeave(i) {
    return function () {
      if (stepHold !== i) return;
      stepItems[i].classList.remove('is-tip');
      stepHold = -1; seq = i;
    };
  }
  var stepHandlers = [];
  for (var si = 0; si < stepItems.length; si++) {
    var en = stepEnter(si), lv = stepLeave(si);
    stepHandlers.push([stepItems[si], en, lv]);
    stepItems[si].addEventListener('mouseenter', en);
    stepItems[si].addEventListener('mouseleave', lv);
    stepItems[si].addEventListener('focusin', en);
    stepItems[si].addEventListener('focusout', lv);
  }
  setStep(0, 0);
  var stepStart = 0;
  if (!reduced) stepStart = setTimeout(function () { if (!stopped) stepTimer = setInterval(stepTick, 1400); }, 1500);

  /* ---------- close + teardown ---------- */
  var mo = null;
  function beginLeave() {
    if (leaving) return;
    leaving = true; leaveStart = performance.now();
    hoverT = 0; gate.classList.remove('is-hot', 'has-pointer');
    clearTimeout(stepStart); clearInterval(stepTimer);
    if (reduced || doc.hidden) { teardown(); return; }
    start();
  }
  function teardown() {
    if (stopped) return;
    stopped = true;
    pause();
    clearTimeout(stepStart); clearInterval(stepTimer); clearTimeout(resizeT);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onMove);
    doc.removeEventListener('pointerout', onOut);
    window.removeEventListener('deviceorientation', onTilt);
    window.removeEventListener('resize', onResize);
    doc.removeEventListener('visibilitychange', onVis);
    doc.removeEventListener('keydown', onKey);
    if (playBtn) {
      playBtn.removeEventListener('pointerenter', onHoverIn);
      playBtn.removeEventListener('pointerleave', onHoverOut);
    }
    stepHandlers.forEach(function (h) {
      h[0].removeEventListener('mouseenter', h[1]); h[0].removeEventListener('mouseleave', h[2]);
      h[0].removeEventListener('focusin', h[1]); h[0].removeEventListener('focusout', h[2]);
    });
    if (mo) mo.disconnect();
    if (themeMo) themeMo.disconnect();
    // release the canvas memory once the gate has faded out
    setTimeout(function () { if (cv) { cv.width = 1; cv.height = 1; } }, 200);
  }

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  doc.addEventListener('pointerout', onOut);
  window.addEventListener('deviceorientation', onTilt, { passive: true });
  window.addEventListener('resize', onResize);
  doc.addEventListener('visibilitychange', onVis);
  doc.addEventListener('keydown', onKey);
  if (playBtn) {
    playBtn.addEventListener('pointerenter', onHoverIn);
    playBtn.addEventListener('pointerleave', onHoverOut);
  }
  if (window.MutationObserver) {
    mo = new MutationObserver(function () {
      if (gate.classList.contains('is-leaving')) beginLeave();
      else if (gate.hidden || gate.style.display === 'none') teardown();
    });
    mo.observe(gate, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  }

  /* react live to the theme toggle (html[data-theme]): redraw, no reload */
  var themeMo = null;
  if (window.MutationObserver) {
    themeMo = new MutationObserver(function () {
      var was = light; readTheme();
      if (was !== light && !stopped && (reduced || !raf)) draw(performance.now(), 0);
    });
    themeMo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }

  resize();
  orb(performance.now());
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (!stopped) { measure(); if (reduced) draw(performance.now(), 0); } });
  window.addEventListener('load', function () { if (!stopped) measure(); });
  start();

  window.HyrixIntro = { stop: teardown };
})();
