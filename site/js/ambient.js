/* ambient.js: the canvas layer under the overlay UI.
   (a) the interactive "1,000 résumés → shortlist" funnel during beat "read" (both modes)
   (b) with no film, a full cinematic fallback scene for the whole story, morphing continuously with scroll.
   No own rAF loop: main.js calls Ambient.update(state) every frame. Plain script, exposes window.Ambient. */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- utils */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, v) { var t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); }
  function bump(v, a, b, c, d) { return sstep(a, b, v) * (1 - sstep(c, d, v)); }
  function easeIO(t) { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')'; }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gaussian(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }
  function rrPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* palette */
  var C = {
    bg: [7, 6, 13], violet: [124, 92, 255], lilac: [167, 139, 250], pale: [214, 204, 255], white: [250, 248, 255],
    coral: [255, 122, 89], peach: [255, 177, 153], amber: [245, 181, 68], gold: [255, 214, 150],
    coolLil: [168, 190, 255], coolBlue: [98, 124, 255]
  };

  var WEIGHTS = { skills: 40, title: 20, experience: 15, location: 10, education: 10, recency: 5 };
  var KEYS = ['skills', 'title', 'experience', 'location', 'education', 'recency'];
  var SPREAD = [1, 0.72, 0.5, 0.36, 0.26, 0.17];   // vertical spread of the stream after each gate
  var HOLD = 0.1;                                   // pause length (x units) for human review at the Assessment gate

  /* ------------------------------------------------------------- sprites */
  function glowSprite(rgb, size) {
    var c = mk(size, size), x = c.getContext('2d'), r = size / 2;
    var g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, rgba(mix(rgb, C.white, 0.8), 1));
    g.addColorStop(0.09, rgba(mix(rgb, C.white, 0.4), 0.9));
    g.addColorStop(0.22, rgba(rgb, 0.42));
    g.addColorStop(0.5, rgba(rgb, 0.1));
    g.addColorStop(1, rgba(rgb, 0));
    x.fillStyle = g; x.fillRect(0, 0, size, size);
    return c;
  }
  function softSprite(rgb, size) {
    var c = mk(size, size), x = c.getContext('2d'), r = size / 2;
    var g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, rgba(rgb, 1)); g.addColorStop(0.2, rgba(rgb, 0.72)); g.addColorStop(0.45, rgba(rgb, 0.32));
    g.addColorStop(0.7, rgba(rgb, 0.09)); g.addColorStop(1, rgba(rgb, 0));
    x.fillStyle = g; x.fillRect(0, 0, size, size);
    return c;
  }
  function bokehSprite(rgb, size) {
    var c = mk(size, size), x = c.getContext('2d'), r = size / 2;
    var g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, rgba(rgb, 0.42)); g.addColorStop(0.68, rgba(rgb, 0.5)); g.addColorStop(0.85, rgba(rgb, 0.68));
    g.addColorStop(0.93, rgba(rgb, 0.3)); g.addColorStop(1, rgba(rgb, 0));
    x.fillStyle = g; x.fillRect(0, 0, size, size);
    return c;
  }
  /* blur a white mask into dst using the shadow trick (works everywhere, unlike ctx.filter) */
  function blurInto(dst, src, blur, color, op) {
    var x = dst.getContext('2d'); x.save();
    if (op) x.globalCompositeOperation = op;
    var off = src.width + 200;
    x.shadowColor = color; x.shadowBlur = blur; x.shadowOffsetX = off;
    x.drawImage(src, -off, (dst.height - src.height) / 2 + 0, src.width, src.height);
    x.restore();
  }

  var S = {};   // sprite cache
  function buildSprites() {
    S.dot = { violet: glowSprite(C.violet, 48), lilac: glowSprite(C.lilac, 48), pale: glowSprite(C.pale, 48),
      coral: glowSprite(C.coral, 48), amber: glowSprite(C.amber, 48), gold: glowSprite(C.gold, 48), cool: glowSprite(C.coolLil, 48) };
    S.soft = { violet: softSprite(C.violet, 128), lilac: softSprite(C.lilac, 128), coral: softSprite(C.coral, 128),
      peach: softSprite(C.peach, 128), amber: softSprite(C.amber, 128), gold: softSprite(C.gold, 128), white: softSprite(C.white, 128) };
    S.bokeh = { violet: bokehSprite(C.lilac, 96), amber: bokehSprite(C.amber, 96), coral: bokehSprite(C.coral, 96),
      blue: bokehSprite([120, 140, 255], 96), white: bokehSprite([235, 228, 255], 96) };

    // monitor glow: rounded rect, three blurred layers. content rect = 400 x 240 in a 760 x 560 sprite
    var src = mk(760, 560), sx = src.getContext('2d');
    sx.fillStyle = '#fff'; rrPath(sx, 180, 160, 400, 240, 14); sx.fill();
    var src2 = mk(760, 560), sx2 = src2.getContext('2d');
    sx2.fillStyle = '#fff'; rrPath(sx2, 214, 188, 332, 184, 10); sx2.fill();
    var mon = mk(760, 560);
    blurInto(mon, src, 110, 'rgba(100,70,240,0.7)', 'lighter');
    blurInto(mon, src, 46, 'rgba(124,96,255,0.62)', 'lighter');
    blurInto(mon, src2, 34, 'rgba(170,150,255,0.42)', 'lighter');
    blurInto(mon, src2, 80, 'rgba(220,210,255,0.22)', 'lighter');
    S.monitor = mon;

    // skyline silhouette mask (deterministic)
    var r = mulberry32(77), SW = 1600, SH = 420;
    var sk = mk(SW, SH), kx = sk.getContext('2d'), wins = [];
    kx.fillStyle = '#fff';
    var x = -10;
    while (x < SW + 10) {
      var bw = 12 + r() * 38, bh = SH * (0.12 + Math.pow(r(), 1.8) * 0.62);
      if (Math.abs(x - SW * 0.5) < SW * 0.08) bh *= 0.55;          // a gap where the sun rises
      kx.fillRect(x, SH - bh, bw, bh);
      if (r() < 0.25) kx.fillRect(x + bw * 0.4, SH - bh - 14 - r() * 30, 3, 40);
      for (var wy = SH - bh + 10; wy < SH - 6; wy += 9 + r() * 6) {
        for (var wx = x + 5; wx < x + bw - 5; wx += 8 + r() * 7) if (r() < 0.16) wins.push([wx, wy, r()]);
      }
      x += bw + (r() < 0.3 ? 4 + r() * 20 : 0);
    }
    var night = mk(SW, SH + 60);
    blurInto(night, sk, 22, 'rgb(6,5,16)');
    var nx = night.getContext('2d'); nx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < wins.length; i++) {
      var w = wins[i], spr = w[2] < 0.55 ? S.dot.amber : w[2] < 0.8 ? S.dot.pale : S.dot.coral, sz = 10 + w[2] * 10;
      nx.globalAlpha = 0.18 + w[2] * 0.4;
      nx.drawImage(spr, w[0] - sz / 2, w[1] + 30 - sz / 2, sz, sz);
    }
    S.skyNight = night;
    var day = mk(SW, SH + 60);
    blurInto(day, sk, 28, 'rgb(104,56,84)');
    S.skyDay = day;

    // soft god rays (upper half), blurred once
    var rs = mk(512, 512), rx = rs.getContext('2d'), rr2 = mulberry32(31);
    for (var ri = 0; ri < 11; ri++) {
      var a0 = -Math.PI + (ri + 0.3 + rr2() * 0.4) / 11 * Math.PI, wd = 0.03 + rr2() * 0.05, ln = 180 + rr2() * 76;
      var rgd = rx.createRadialGradient(256, 256, 0, 256, 256, ln);
      rgd.addColorStop(0, 'rgba(255,255,255,1)'); rgd.addColorStop(0.5, 'rgba(255,255,255,' + (0.35 + rr2() * 0.4).toFixed(2) + ')'); rgd.addColorStop(1, 'rgba(255,255,255,0)');
      rx.fillStyle = rgd; rx.beginPath(); rx.moveTo(256, 256);
      rx.lineTo(256 + Math.cos(a0 - wd) * ln, 256 + Math.sin(a0 - wd) * ln); rx.lineTo(256 + Math.cos(a0 + wd) * ln, 256 + Math.sin(a0 + wd) * ln);
      rx.closePath(); rx.fill();
    }
    var rays = mk(512, 512);
    blurInto(rays, rs, 14, 'rgba(255,226,186,1)');
    S.rays = rays;

    // gate line: soft column + bright core, alpha tapering at both ends
    var gc = mk(40, 512), gx = gc.getContext('2d');
    var vg = gx.createLinearGradient(0, 0, 0, 512);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.25, 'rgba(0,0,0,1)'); vg.addColorStop(0.75, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
    var hg = gx.createLinearGradient(0, 0, 40, 0);
    hg.addColorStop(0, rgba(C.violet, 0)); hg.addColorStop(0.42, rgba(C.lilac, 0.16)); hg.addColorStop(0.49, rgba(C.pale, 0.9));
    hg.addColorStop(0.51, rgba(C.pale, 0.9)); hg.addColorStop(0.58, rgba(C.lilac, 0.16)); hg.addColorStop(1, rgba(C.violet, 0));
    gx.fillStyle = hg; gx.fillRect(0, 0, 40, 512);
    gx.globalCompositeOperation = 'destination-in'; gx.fillStyle = vg; gx.fillRect(0, 0, 40, 512);
    S.gate = gc;

    // dither tile: ±3/255 luminance noise, breaks gradient banding
    var dt = mk(128, 128), dx = dt.getContext('2d'), id = dx.createImageData(128, 128), d = id.data, rr = mulberry32(5);
    for (var k = 0; k < d.length; k += 4) {
      var v = rr(); var on = v > 0.5;
      d[k] = d[k + 1] = d[k + 2] = on ? 255 : 0;
      d[k + 3] = Math.round(Math.abs(v - 0.5) * 2 * 7);
    }
    dx.putImageData(id, 0, 0);
    S.dither = dt;
  }

  /* --------------------------------------------------------------- module state */
  var canvas = null, ctx = null, W = 0, H = 0, DPR = 1, MD = 0, mD = 0;
  var time = 0, ambMix = -1, ditherPat = null, first = true;
  var isMobile = false, built = false;
  var F = null;                 // funnel data
  var motes = [], rain = [], cityBokeh = [], roomBokeh = [];
  var interactive = false, hover = -1, selected = -1, lastFa = 0;
  var lastState = null;

  /* --------------------------------------------------------------- funnel data */
  function buildFunnel(mobile) {
    var cfg = (window.HYRIX && window.HYRIX.funnel) || { total: 1000, gates: [] };
    var gates = cfg.gates, total = cfg.total || 1000;
    var n = mobile ? 600 : total;
    var r = mulberry32(20260427);
    var counts = gates.map(function (g, j) {
      if (j === gates.length - 1) return g.survivors;
      return g.survivors >= total ? n : Math.max(gates[gates.length - 1].survivors, Math.round(g.survivors * n / total));
    });
    var f = {
      n: n, gates: gates, gx: gates.map(function (g) { return g.x; }), counts: counts,
      id: [], score: new Float32Array(n), sub: [], g: new Int8Array(n), lag: new Float32Array(n), spd: new Float32Array(n),
      y0: new Float32Array(n), held: new Uint8Array(n), ph: new Float32Array(n), col: new Uint8Array(n),
      jit: new Float32Array(n), drop: new Float32Array(n), sx: new Float32Array(n), sy: new Float32Array(n), sj: new Int8Array(n),
      px: new Float32Array(n), py: new Float32Array(n), pa: new Float32Array(n), ps: new Float32Array(n),
      pc: new Float32Array(n), pm: new Float32Array(n), pstop: new Uint8Array(n), ppause: new Uint8Array(n), pgate: new Int8Array(n),
      short: []
    };
    var keys = new Float32Array(n), order = [];
    for (var i = 0; i < n; i++) {
      var q = 0.5 + 0.15 * gaussian(r), sub = {}, sc = 0;
      for (var k = 0; k < KEYS.length; k++) {
        var v = Math.round(clamp01(q + 0.12 * gaussian(r) + (KEYS[k] === 'recency' ? 0.1 : 0)) * 100);
        sub[KEYS[k]] = v; sc += v * WEIGHTS[KEYS[k]] / 100;
      }
      f.sub.push(sub); f.score[i] = Math.round(sc);
      keys[i] = sc + 3.5 * gaussian(r);          // later stages are not résumé-only: slight reordering
      var num = 1 + Math.floor(r() * 9998);
      f.id.push('#' + ('000' + num).slice(-4));
      var yy; do { yy = gaussian(r) * 0.12; } while (Math.abs(yy) > 0.275);   // middle ~55% band, denser in the centre
      f.y0[i] = 0.5 + yy;
      f.ph[i] = r() * Math.PI * 2;
      f.col[i] = r() < 0.45 ? 0 : r() < 0.75 ? 1 : 2;
      f.jit[i] = r(); f.drop[i] = r();
      // scatter positions for the fallback "glow dissolves into particles"
      f.sx[i] = 0.5 + gaussian(r) * 0.22; f.sy[i] = 0.5 + gaussian(r) * 0.2;
      order.push(i);
    }
    order.sort(function (a, b) { return keys[b] - keys[a]; });
    for (var rank = 0; rank < n; rank++) {
      var p = order[rank], g = 0;
      for (var j = 0; j < counts.length; j++) if (rank < counts[j]) g = j;
      f.g[p] = g;
      if (g === gates.length - 1) { f.sj[p] = f.short.length; f.short.push(p); f.lag[p] = r() * 0.06; f.spd[p] = 0.985 + r() * 0.03; }
      else { f.sj[p] = -1; f.lag[p] = Math.pow(r(), 0.8) * 0.24; f.spd[p] = 0.92 + r() * 0.1; }
    }
    // ~12 borderline candidates at the Assessment gate go to a person; about half continue
    var hr = Math.max(4, Math.round(12 * n / total)), c3 = counts[3];
    for (var h = 0; h < hr; h++) {
      var rk = c3 - Math.ceil(hr / 2) + h, pi = order[rk];
      if (pi == null) continue;
      f.held[pi] = 1; f.lag[pi] = 0.01 + r() * 0.04; f.spd[pi] = 0.99 + r() * 0.02;
    }
    // shortlisted: order them top to bottom by their entry height so the paths do not cross much
    f.short.sort(function (a, b) { return f.y0[a] - f.y0[b]; });
    for (var s = 0; s < f.short.length; s++) f.sj[f.short[s]] = s;
    return f;
  }

  function buildField(mobile) {
    var r = mulberry32(9);
    motes = []; rain = []; cityBokeh = []; roomBokeh = [];
    var nm = mobile ? 34 : 70;
    for (var i = 0; i < nm; i++) {
      var big = r() < 0.12;
      motes.push({ x: r(), y: r(), z: big ? 14 + r() * 26 : 1.5 + r() * 5, a: big ? 0.035 + r() * 0.04 : 0.08 + r() * 0.22,
        vx: (r() - 0.5) * 0.006, vy: -0.002 - r() * 0.006, ph: r() * 6.28, c: r(), big: big });
    }
    var nr = mobile ? 80 : 150;
    for (i = 0; i < nr; i++) rain.push({ x: r() * 1.3, y: r(), len: 0.03 + r() * 0.07, sp: 0.1 + r() * 0.16, near: r() < 0.3 });
    var nb = mobile ? 16 : 30;
    for (i = 0; i < nb; i++) {
      var cr = r();
      cityBokeh.push({ x: r(), y: 0.45 + r() * 0.5, z: 18 + Math.pow(r(), 2) * 70, a: 0.05 + r() * 0.14, ph: r() * 6.28,
        c: cr < 0.4 ? 'amber' : cr < 0.62 ? 'violet' : cr < 0.8 ? 'blue' : cr < 0.92 ? 'coral' : 'white' });
    }
    for (i = 0; i < (mobile ? 9 : 16); i++) {
      roomBokeh.push({ x: 0.55 + r() * 0.5, y: r() * 0.7, z: 24 + r() * 80, a: 0.025 + r() * 0.05, ph: r() * 6.28, c: r() < 0.6 ? 'amber' : 'coral' });
    }
  }

  /* --------------------------------------------------------------- sizing */
  function resize() {
    if (!canvas) return;
    var cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
    var cap = (cw < 760) ? 1.5 : 2;
    var dpr = Math.min(window.devicePixelRatio || 1, cap);
    if (cw === W && ch === H && dpr === DPR && canvas.width === Math.round(cw * dpr)) return;
    W = cw; H = ch; DPR = dpr; MD = Math.max(W, H); mD = Math.min(W, H);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ditherPat = ctx.createPattern(S.dither, 'repeat');
  }

  /* --------------------------------------------------------------- background palette over the story */
  // story position s: 0..6 (sum of beat progresses). [s, top, mid, bottom]
  var BG = [
    [0.0, [16, 13, 44], [10, 9, 30], [7, 6, 18]],
    [0.85, [18, 14, 50], [12, 10, 34], [8, 7, 20]],
    [1.25, [7, 6, 16], [7, 6, 15], [5, 4, 10]],
    [1.92, [8, 6, 18], [8, 6, 16], [6, 5, 11]],
    [2.38, [20, 14, 48], [50, 26, 66], [92, 44, 40]],
    [2.9, [19, 14, 46], [48, 25, 64], [88, 42, 40]],
    [3.3, [10, 12, 32], [16, 20, 46], [18, 20, 42]],
    [3.9, [10, 12, 33], [16, 21, 48], [19, 21, 44]],
    [4.3, [20, 13, 42], [46, 22, 54], [84, 38, 38]],
    [4.95, [22, 14, 44], [50, 24, 56], [88, 40, 40]],
    [5.35, [92, 74, 170], [190, 140, 200], [255, 190, 170]],
    [5.65, [70, 58, 132], [212, 128, 118], [255, 182, 120]],
    [6.0, [82, 68, 142], [226, 146, 122], [255, 198, 136]]
  ];
  var AMB = [[17, 13, 38], [11, 9, 25], [7, 6, 13]];
  function bgAt(s) {
    if (s <= BG[0][0]) return BG[0].slice(1);
    for (var i = 0; i < BG.length - 1; i++) {
      var a = BG[i], b = BG[i + 1];
      if (s <= b[0]) { var t = sstep(a[0], b[0], s); return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)]; }
    }
    return BG[BG.length - 1].slice(1);
  }

  /* --------------------------------------------------------------- drawing helpers */
  function radial(x, y, r, stops, op) {
    if (r <= 0) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    ctx.globalCompositeOperation = op || 'lighter';
    ctx.fillStyle = g;
    ctx.fillRect(Math.max(0, x - r), Math.max(0, y - r), Math.min(W, x + r) - Math.max(0, x - r), Math.min(H, y + r) - Math.max(0, y - r));
  }
  function sprite(img, x, y, w, h, a) {
    if (a <= 0.003) return;
    ctx.globalAlpha = a > 1 ? 1 : a;
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  }

  function drawMotes(alpha, warm) {
    if (alpha <= 0) return;
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      var x = ((m.x + time * m.vx + 0.012 * Math.sin(time * 0.21 + m.ph)) % 1 + 1) % 1;
      var y = ((m.y + time * m.vy) % 1 + 1) % 1;
      var tw = 0.75 + 0.25 * Math.sin(time * 0.8 + m.ph * 3);
      var spr = m.big ? (m.c < warm ? S.soft.peach : S.soft.lilac) : (m.c < warm ? S.dot.gold : (m.c < 0.6 ? S.dot.lilac : S.dot.pale));
      var z = m.big ? m.z * 2 : m.z * 3.2;
      sprite(spr, x * W, y * H, z, z, m.a * alpha * tw);
    }
    ctx.globalAlpha = 1;
  }

  /* --------------------------------------------------------------- funnel layout + draw */
  // T = local progress of beat "read"; fallback: dissolve from the glow and swirl into the orb (s = story position)
  function layoutFunnel(T, fallback, s, orb) {
    var f = F, n = f.n, gx = f.gx, last = gx.length - 1;
    var u = clamp01((T - 0.2) / 0.64), front = 0.13 + 1.0 * lerp(u, easeIO(u), 0.55);
    var dis = fallback ? easeIO(sstep(0.02, 0.27, T)) : 1;
    var coralK = sstep(0.74, 0.85, T);
    var swirl = fallback ? sstep(1.88, 2.3, s) : 0;
    var dimFade = fallback ? 1 - sstep(1.86, 2.02, s) : 1;
    var reduced = lastState && lastState.reduced;
    var wob = reduced ? 0 : 1;
    var slSpacing = isMobile ? 0.026 : 0.03;
    for (var i = 0; i < n; i++) {
      var g = f.g[i];
      var raw = front * f.spd[i] - f.lag[i], xr = raw, amber = 0, paused = 0;
      if (f.held[i]) {
        var g2 = gx[2];
        amber = sstep(g2 - 0.025, g2, raw);
        if (raw > g2) { if (raw < g2 + HOLD) { xr = g2; paused = 1; } else xr = raw - HOLD; }
        if (g > 2) amber *= 1 - sstep(g2 + HOLD, g2 + HOLD + 0.05, raw);
      }
      var stopX = g < last ? gx[g] + 0.004 + f.jit[i] * (g === 0 ? 0.035 : 0.018) : 0.905 + 0.006 * Math.sin(f.sj[i] * 2.1);
      var x = Math.min(xr, stopX), d = xr - stopX;
      if (f.held[i] && g === 2) { d = raw - (gx[2] + HOLD); if (d < 0) paused = raw > gx[2] ? 1 : 0; }
      // narrowing toward the centre line at each gate
      var sp = 1;
      for (var j = 1; j <= last; j++) sp = lerp(sp, SPREAD[j], sstep(gx[j] - 0.05, gx[j] + 0.005, x));
      var y = 0.5 + (f.y0[i] - 0.5) * sp;
      var passed = 0;
      for (j = 0; j <= last; j++) if (x >= gx[j] - 0.001) passed = j + 1;
      var alpha = 0.52 + 0.08 * passed, size = 15 + 2 * passed;
      var stopped = 0;
      if (g < last && d > 0) {
        stopped = 1;
        var dk = sstep(0, 0.16, d);
        y += dk * (0.05 + 0.15 * f.drop[i] * f.drop[i]) * (f.held[i] ? 0.4 : 1);
        x += dk * 0.012 * (f.drop[i] - 0.3);
        alpha = lerp(alpha, f.held[i] ? 0.34 : 0.15, dk);
        size = lerp(size, 13, dk);
      }
      var c = 0;
      if (g === last) {
        var yk = sstep(0.78, 0.905, x);
        y = lerp(y, 0.5 + (f.sj[i] - (f.short.length - 1) / 2) * slSpacing, yk);
        c = coralK * sstep(0.84, 0.9, x);
        alpha = lerp(alpha, 1, c); size = lerp(size, 26, c);
      }
      x += wob * 0.0022 * Math.sin(time * 0.53 + f.ph[i] * 1.7);
      y += wob * 0.0035 * Math.sin(time * 0.7 + f.ph[i]);

      var X = x * W, Y = y * H;
      if (dis < 1) {   // fallback: particles condense out of the monitor glow
        X = lerp(f.sx[i] * W, X, dis); Y = lerp(f.sy[i] * H, Y, dis);
        alpha *= sstep(0.0, 0.08, T); size *= lerp(1.3, 1, dis);
      }
      if (fallback) {
        if (g >= 2) {
          if (swirl > 0) {
            var dx = X - orb.x, dy = Y - orb.y, rad = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx);
            ang += swirl * swirl * 5.5 * (1 + 0.3 * f.jit[i]);
            rad *= Math.pow(1 - swirl, 1.4);
            X = orb.x + Math.cos(ang) * rad; Y = orb.y + Math.sin(ang) * rad * 0.86;
            alpha *= 1 - sstep(0.7, 1, swirl);
            alpha = Math.max(alpha, 0) * (stopped ? lerp(1, 3.5, swirl) : 1);
            c *= 1 - swirl;
          }
        } else alpha *= dimFade;
      }
      f.px[i] = X; f.py[i] = Y; f.pa[i] = alpha; f.ps[i] = size; f.pc[i] = c; f.pm[i] = amber;
      f.pstop[i] = stopped; f.ppause[i] = paused; f.pgate[i] = passed - 1;
    }
    return front;
  }

  function drawFunnel(fa, front, gateFade) {
    var f = F, n = f.n, gx = f.gx;
    ctx.globalCompositeOperation = 'lighter';
    // gates
    for (var j = 0; j < gx.length; j++) {
      var ga = fa * gateFade * sstep(gx[j] - 0.12, gx[j] - 0.01, front);
      if (ga <= 0.01) continue;
      var gh = H * 0.66 * (0.34 + 0.66 * SPREAD[j]);
      sprite(S.gate, gx[j] * W, H * 0.5, 36, gh, ga * 0.42);
      sprite(S.soft.violet, gx[j] * W, H * 0.5, 90, gh * 0.9, ga * 0.06);
    }
    // particles
    var dv = [S.dot.violet, S.dot.lilac, S.dot.pale];
    for (var i = 0; i < n; i++) {
      var a = f.pa[i] * fa;
      if (a <= 0.01) continue;
      var x = f.px[i], y = f.py[i], s = f.ps[i], c = f.pc[i], m = f.pm[i];
      var base = 1 - Math.max(c, m);
      if (base > 0) sprite(dv[f.col[i]], x, y, s, s, a * base);
      if (m > 0) sprite(S.dot.amber, x, y, s * 1.1, s * 1.1, a * m);
      if (c > 0) {
        sprite(S.dot.coral, x, y, s, s, a * c);
        sprite(S.soft.coral, x, y, 58, 58, 0.26 * fa * c);
      }
    }
    // hover + selection rings
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    [selected, hover].forEach(function (k, idx) {
      if (k < 0 || k >= n) return;
      var a2 = fa * (idx ? 0.9 : 0.75);
      ctx.strokeStyle = idx ? rgba(C.white, a2) : rgba(C.peach, a2);
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(f.px[k], f.py[k], idx ? 9 : 12, 0, Math.PI * 2); ctx.stroke();
    });
  }

  /* --------------------------------------------------------------- orb */
  function drawOrb(cx, cy, R, o) {
    var a = o.alpha;
    if (a <= 0.005 || R <= 0.5) return;
    var cA = mix(C.lilac, C.coolLil, o.cool), cB = mix(C.violet, C.coolBlue, o.cool), cW = mix(C.white, [236, 242, 255], o.cool);
    radial(cx, cy, R * 5.2, [[0, rgba(cB, 0.26 * a)], [0.25, rgba(cB, 0.11 * a)], [0.6, rgba(cB, 0.03 * a)], [1, rgba(cB, 0)]]);
    radial(cx, cy, R * 2.3, [[0, rgba(cA, 0.5 * a)], [0.45, rgba(cB, 0.18 * a)], [1, rgba(cB, 0)]]);
    var env = o.env;
    var g = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.32, 0, cx, cy, R * 1.04);
    g.addColorStop(0, rgba(cW, 0.95 * a));
    g.addColorStop(0.32, rgba(mix(cA, cW, 0.35), (0.82 + 0.1 * env) * a));
    g.addColorStop(0.78, rgba(cB, 0.52 * a));
    g.addColorStop(1, rgba(cB, 0));
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.04, 0, Math.PI * 2); ctx.fill();
    // rim: noise-modulated as if speaking
    var sp = o.speak * env, N = 120;
    for (var pass = 0; pass < 3; pass++) {
      var k = pass === 0 ? 1.0 : pass === 1 ? 1.07 : 1.0;
      ctx.beginPath();
      for (var i = 0; i <= N; i++) {
        var th = i / N * Math.PI * 2, tt = time + pass * 0.7;
        var nn = Math.sin(3 * th + 5.1 * tt) * 0.5 + Math.sin(5 * th - 3.7 * tt + 1.3) * 0.3 + Math.sin(9 * th + 7.3 * tt) * 0.2;
        var rr = R * k * (0.985 + sp * 0.034 * nn * (pass === 1 ? 1.5 : 1));
        var px = cx + Math.cos(th) * rr, py = cy + Math.sin(th) * rr;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.lineWidth = pass === 2 ? 9 : pass === 1 ? 1 : 1.4;
      ctx.strokeStyle = rgba(mix(cA, cW, 0.5), (pass === 2 ? 0.06 : pass === 1 ? 0.14 * (0.2 + sp) : 0.34) * a * o.rim);
      ctx.stroke();
    }
    // warm rim light (interview)
    if (o.warm > 0.01) {
      radial(cx + R * 0.8, cy - R * 0.12, R * 1.6, [[0, rgba(C.coral, 0.42 * o.warm * a)], [0.5, rgba(C.coral, 0.12 * o.warm * a)], [1, rgba(C.coral, 0)]]);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (var w = 0; w < 3; w++) {
        ctx.lineWidth = [7, 3, 1.4][w];
        ctx.strokeStyle = rgba(w === 2 ? C.gold : C.coral, [0.08, 0.22, 0.75][w] * o.warm * a);
        ctx.beginPath(); ctx.arc(cx, cy, R * 1.0, -1.15, 0.95); ctx.stroke();
      }
    }
  }

  function drawRing(cx, cy, R, w) {
    if (w <= 0.01) return;
    var col = C.coolLil, rr = R * 2.15, rot = time * 0.35;
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.94);
    ctx.lineWidth = 1; ctx.strokeStyle = rgba(col, 0.2 * w);
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = rgba(C.violet, 0.05 * w);
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
    // three travelling highlights with soft tails
    for (var k = 0; k < 3; k++) {
      var h0 = rot + k * Math.PI * 2 / 3;
      for (var s = 0; s < 10; s++) {
        ctx.lineWidth = 1.6; ctx.strokeStyle = rgba(C.pale, 0.065 * (s + 1) * w);
        ctx.beginPath(); ctx.arc(0, 0, rr, h0 + s * 0.05, h0 + s * 0.05 + 0.055); ctx.stroke();
      }
    }
    // slow scanning arc on an outer radius
    var sr = R * 2.85, head = -time * 0.75 + 1.2;
    for (s = 0; s < 24; s++) {
      var f = (s + 1) / 24;
      ctx.lineWidth = 2; ctx.strokeStyle = rgba(col, 0.42 * f * f * w);
      ctx.beginPath(); ctx.arc(0, 0, sr, head + (24 - s) * 0.05, head + (24 - s) * 0.05 + 0.055); ctx.stroke();
    }
    ctx.restore();
    sprite(S.dot.cool, cx + Math.cos(head) * sr, cy + Math.sin(head) * sr * 0.94, 26, 26, 0.9 * w);
    ctx.globalAlpha = 1;
  }

  function drawRipples(cx, cy, R, w) {
    if (w <= 0.01) return;
    ctx.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 4; k++) {
      var ph = ((time * 0.22 + k / 4) % 1 + 1) % 1;
      var rr = R * (1.25 + ph * 3.6), a = Math.pow(1 - ph, 2) * sstep(0, 0.12, ph) * 0.42 * w;
      ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(mix(C.lilac, C.peach, 0.35), a);
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 7; ctx.strokeStyle = rgba(C.violet, a * 0.12);
      ctx.stroke();
    }
  }

  /* --------------------------------------------------------------- fallback scene */
  function drawFallback(st, s, T) {
    var sceneA = 1 - ambMix;
    var bg = bgAt(s);
    var top = mix(bg[0], AMB[0], ambMix), mid = mix(bg[1], AMB[1], ambMix), bot = mix(bg[2], AMB[2], ambMix);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    var lg = ctx.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, rgba(top, 1)); lg.addColorStop(0.55, rgba(mid, 1)); lg.addColorStop(1, rgba(bot, 1));
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);

    var tp = st.beatsT ? st.beatsT[0] || 0 : 0;
    var probW = (1 - sstep(0.93, 1.06, s)) * sceneA;
    var sunK = sstep(5.25, 5.72, s) * sceneA;

    // nebula: particle space and the ambient before/after the film
    var nebW = Math.max(bump(s, 1.0, 1.3, 1.95, 2.35) * sceneA, ambMix);
    if (nebW > 0.01) {
      var ox = Math.sin(time * 0.05) * 0.04, oy = Math.cos(time * 0.043) * 0.03;
      radial(W * (0.3 + ox), H * (0.42 + oy), MD * 0.62, [[0, rgba(C.violet, 0.15 * nebW)], [0.5, rgba(C.violet, 0.05 * nebW)], [1, rgba(C.violet, 0)]]);
      radial(W * (0.76 - ox), H * (0.68 - oy), MD * 0.5, [[0, rgba([86, 56, 200], 0.13 * nebW)], [1, rgba([86, 56, 200], 0)]]);
      radial(W * (0.82 + oy), H * (0.2 + ox), MD * 0.32, [[0, rgba(C.coral, 0.045 * nebW)], [1, rgba(C.coral, 0)]]);
    }

    // problem: night city through a rainy window
    var nightA = probW * (1 - 0.85 * sstep(0.15, 0.85, Math.pow(easeIO(tp), 2)));
    if (nightA > 0.01) {
      radial(W * 0.5, H * 0.78, MD * 0.7, [[0, rgba([120, 70, 150], 0.16 * nightA)], [0.6, rgba([70, 40, 120], 0.05 * nightA)], [1, rgba(C.bg, 0)]]);
      drawSkyline(S.skyNight, nightA * 0.95, 0.56, 1 + 0.06 * tp);
      ctx.globalCompositeOperation = 'lighter';
      for (var b = 0; b < cityBokeh.length; b++) {
        var bk = cityBokeh[b], br = 0.75 + 0.25 * Math.sin(time * 0.4 + bk.ph);
        var z = bk.z * (1 + tp * 0.5) * (isMobile ? 0.75 : 1);
        sprite(S.bokeh[bk.c], (bk.x - 0.5) * (1 + tp * 0.35) * W + W * 0.5 + Math.sin(time * 0.07 + bk.ph) * 6, bk.y * H, z, z, bk.a * br * nightA);
      }
      ctx.globalAlpha = 1;
      drawRain(nightA);
    }

    // monitor glow: grows and brightens until it fills the screen, then dissolves into particles
    var glowW = (1 - sstep(1.02, 1.25, s)) * sceneA;
    if (glowW > 0.01 && s < 1.3) {
      var gk = Math.pow(easeIO(tp), 2.0);
      var w0 = isMobile ? W * 0.62 : W * 0.24;
      var mw = lerp(w0, MD * 1.6, gk), mh = lerp(w0 * 0.6, MD * 1.15, gk);
      var cy = H * lerp(0.47, 0.5, gk), bright = lerp(0.62, 1, sstep(0, 0.6, tp)) * (1 - 0.6 * sstep(0.45, 1, tp));
      radial(W * 0.5, cy, mw * 1.1 + MD * 0.25, [[0, rgba(C.violet, 0.16 * bright * glowW)], [0.5, rgba(C.violet, 0.07 * bright * glowW)], [1, rgba(C.violet, 0)]]);
      ctx.globalCompositeOperation = 'lighter';
      var sc = mw / 400;
      sprite(S.monitor, W * 0.5, cy, 760 * sc, 560 * sc * (mh / mw) / 0.6, bright * glowW * lerp(1, 0.5, gk));
      var fill = sstep(0.72, 1.0, tp) * glowW;
      if (fill > 0.01) {
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.6 * fill; ctx.fillStyle = rgba([22, 14, 60], 1); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
        radial(W * 0.5, H * 0.5, MD * 0.62, [[0, rgba([150, 124, 255], 0.75 * fill)], [0.3, rgba([112, 80, 238], 0.5 * fill)], [0.7, rgba([70, 44, 190], 0.25 * fill)], [1, rgba([60, 36, 160], 0)]]);
      }
      ctx.globalAlpha = 1;
      // the recruiter's shoulder: a dark out-of-focus shape that slides out as we push in
      var shA = probW * (1 - sstep(0.4, 0.9, tp));
      if (shA > 0.01) {
        radial(W * lerp(0.06, -0.3, gk), H * lerp(1.02, 1.35, gk), MD * 0.42, [[0, rgba([3, 2, 8], 0.92 * shA)], [0.55, rgba([3, 2, 8], 0.6 * shA)], [1, rgba([3, 2, 8], 0)]], 'source-over');
      }
    }

    // warm lamp + room bokeh: the candidate's evening room (pre-screen → interview)
    var roomW = bump(s, 1.95, 2.45, 4.95, 5.25) * sceneA;
    var cool = bump(s, 2.8, 3.2, 3.85, 4.25);
    if (roomW > 0.01) {
      var lx = W * (isMobile ? 0.88 : 0.8), ly = H * (isMobile ? 0.16 : 0.28);
      var lamp = mix(C.amber, C.coolBlue, cool * 0.85);
      radial(lx, ly, MD * 0.7, [[0, rgba(lamp, 0.3 * roomW * (1 - cool * 0.5))], [0.3, rgba(lamp, 0.12 * roomW * (1 - cool * 0.4))], [1, rgba(lamp, 0)]]);
      ctx.globalCompositeOperation = 'lighter';
      for (var rb = 0; rb < roomBokeh.length; rb++) {
        var q = roomBokeh[rb];
        sprite(cool > 0.5 ? S.bokeh.blue : S.bokeh[q.c], q.x * W + Math.sin(time * 0.06 + q.ph) * 8, q.y * H, q.z, q.z,
          q.a * roomW * (0.8 + 0.2 * Math.sin(time * 0.5 + q.ph)));
      }
      ctx.globalAlpha = 1;
    }

    // sunrise
    if (sunK > 0.01) drawSunrise(sunK);

    // funnel (read), with the survivors swirling into the orb
    var orb = { x: W * (isMobile ? 0.5 : 0.34), y: H * (isMobile ? 0.42 : 0.5) };
    if (s > 0.98 && s < 2.32 && sceneA > 0.01) {
      var front = layoutFunnel(T, true, s, orb);
      var fa = sstep(0.98, 1.02, s) * sceneA;
      lastFa = fa * (1 - sstep(1.86, 1.95, s));
      drawFunnel(fa, front, 1 - sstep(1.86, 2.0, s));
    } else lastFa = 0;

    // orb: pre-screen, assessment, interview, then the bloom
    var orbK = sstep(1.98, 2.3, s);
    var bloomIn = sstep(4.95, 5.32, s), bloomOut = sstep(5.42, 5.9, s);
    if (orbK > 0.01 && bloomOut < 1) {
      var R0 = mD * (isMobile ? 0.11 : 0.085);
      var interW = bump(s, 3.9, 4.3, 5.0, 5.2);
      var pulse = st.reduced ? 0 : 0.045 * Math.sin(time * 2.3) * interW;
      var R = R0 * (0.3 + 0.7 * orbK) * (1 + 0.55 * sstep(3.9, 4.35, s)) * (1 + pulse);
      var env = st.reduced ? 0.6 : 0.35 + 0.65 * Math.abs(Math.sin(time * 1.9) * Math.sin(time * 0.63 + 1.1));
      var speak = bump(s, 2.05, 2.35, 2.82, 3.05) + 0.8 * interW;
      var orbA = orbK * (1 - sstep(5.0, 5.3, s)) * sceneA;
      drawRipples(orb.x, orb.y, R, bump(s, 3.88, 4.25, 4.92, 5.12) * sceneA);
      drawRing(orb.x, orb.y, R, bump(s, 2.8, 3.2, 3.85, 4.2) * sceneA);
      drawOrb(orb.x, orb.y, R, { alpha: orbA, cool: cool, speak: speak, warm: bump(s, 3.9, 4.3, 4.98, 5.15), env: env, rim: 1 - bloomIn });
      // bloom: violet-white light that warms into peach and coral, settling into the sun
      var bloomA = bloomIn * (1 - bloomOut) * sceneA;
      if (bloomA > 0.01) {
        var warm = sstep(5.12, 5.55, s);
        var sun = sunPos();
        var bx = lerp(orb.x, sun.x, warm), by = lerp(orb.y, sun.y, warm);
        var br2 = lerp(R * 3, MD * 1.35, easeIO(bloomIn));
        var c0 = mix([248, 244, 255], [255, 240, 222], warm), c1 = mix(C.lilac, C.peach, warm), c2 = mix(C.violet, C.coral, warm);
        radial(bx, by, br2, [[0, rgba(c0, 0.96 * bloomA)], [0.3, rgba(c1, 0.8 * bloomA)], [0.68, rgba(c2, 0.42 * bloomA)], [1, rgba(c2, 0)]], 'screen');
      }
    }

    // dust in the light
    drawMotes(lerp(0.55, 1, sceneA * nebW) * (1 - 0.6 * probW), sunK);

    // dither against banding (device pixels)
    if (ditherPat) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      var dx = st.reduced ? 0 : (Math.random() * 128) | 0, dy = st.reduced ? 0 : (Math.random() * 128) | 0;
      ctx.translate(-dx, -dy); ctx.fillStyle = ditherPat; ctx.fillRect(dx, dy, canvas.width, canvas.height);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
  }

  function sunPos() { return { x: W * 0.5, y: H * (isMobile ? 0.7 : 0.75) }; }

  function drawSkyline(img, a, top, scale) {
    if (a <= 0.01) return;
    var h = H * (1 - top) * scale, w = Math.max(W * scale, h * img.width / img.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a;
    ctx.drawImage(img, (W - w) / 2, H - h * (img.height - 26) / img.height, w, h);
    ctx.globalAlpha = 1;
  }

  function drawRain(a) {
    if (a <= 0.01) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (var layer = 0; layer < 2; layer++) {
      for (var half = 0; half < 2; half++) {
        ctx.beginPath();
        for (var i = 0; i < rain.length; i++) {
          var r = rain[i];
          if (r.near !== (layer === 1)) continue;
          var y = ((r.y + time * r.sp) % 1.15) - 0.08;
          var x = r.x - y * 0.22 - 0.1;
          var L = r.len * (layer ? 1.6 : 1);
          var y0 = y - L * (half ? 0.45 : 1), y1 = y - (half ? 0 : L * 0.45);
          ctx.moveTo((x + (y - y0) * 0.22) * W, y0 * H);
          ctx.lineTo((x + (y - y1) * 0.22) * W, y1 * H);
        }
        ctx.lineWidth = layer ? 1.3 : 0.8;
        ctx.strokeStyle = rgba([190, 182, 255], (layer ? 0.13 : 0.08) * (half ? 1 : 0.45) * a);
        ctx.stroke();
      }
    }
  }

  function drawSunrise(k) {
    var sun = sunPos(), sx = sun.x, sy = sun.y;
    // great warm glow
    radial(sx, sy, MD * 0.95, [[0, rgba(C.gold, 0.55 * k)], [0.25, rgba([255, 168, 110], 0.3 * k)], [0.6, rgba(C.coral, 0.1 * k)], [1, rgba(C.coral, 0)]], 'screen');
    // gentle rays: a pre-blurred sprite, turning very slowly
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.sin(time * 0.05) * 0.03);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2 * k;
    var rl = MD * 2.1; ctx.drawImage(S.rays, -rl / 2, -rl / 2, rl, rl);
    ctx.restore(); ctx.globalAlpha = 1;
    // haze bands
    ctx.globalCompositeOperation = 'lighter';
    for (var h = 0; h < 3; h++) {
      var hy = H * (0.42 + h * 0.1), hx = W * (0.5 + Math.sin(time * 0.02 + h * 2) * 0.08);
      sprite(h === 1 ? S.soft.peach : S.soft.coral, hx, hy, W * 1.5, H * 0.09, 0.09 * k);
    }
    // sun disc
    sprite(S.soft.white, sx, sy, mD * 0.3, mD * 0.3, 0.7 * k);
    sprite(S.soft.gold, sx, sy, mD * 0.5, mD * 0.5, 0.5 * k);
    ctx.globalAlpha = 1;
    // the city at morning, softened by haze
    drawSkyline(S.skyDay, 0.42 * k, isMobile ? 0.66 : 0.68, 1);
    var lg = ctx.createLinearGradient(0, H * 0.55, 0, H);
    lg.addColorStop(0, rgba([255, 196, 150], 0)); lg.addColorStop(0.35, rgba([255, 196, 150], 0.3 * k)); lg.addColorStop(0.7, rgba([255, 170, 140], 0.12 * k)); lg.addColorStop(1, rgba([255, 160, 140], 0.05 * k));
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = lg; ctx.fillRect(0, H * 0.55, W, H * 0.45);
  }

  /* --------------------------------------------------------------- picking */
  function bandOf(s) { return s >= 80 ? 'Strong' : s >= 60 ? 'Good' : s >= 40 ? 'Fair' : 'Low'; }
  function nearest(cx, cy, radius) {
    if (!F) return -1;
    var best = -1, bd = radius * radius;
    for (var i = 0; i < F.n; i++) {
      if (F.pa[i] * lastFa < 0.1) continue;
      var dx = F.px[i] - cx, dy = F.py[i] - cy, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function detailOf(i) {
    var f = F, last = f.gx.length - 1, g = f.g[i], status, reachedIdx = Math.max(0, f.pgate[i]);
    if (f.held[i] && (f.ppause[i] || (g === 2 && f.pstop[i]))) status = 'human-review';
    else if (f.pstop[i]) status = 'not-advanced';
    else if (g === last && f.pgate[i] >= last) status = 'shortlisted';
    else status = 'advanced';
    if (f.pstop[i]) reachedIdx = g;
    var rect = canvas.getBoundingClientRect(), b = {};
    for (var k = 0; k < KEYS.length; k++) b[KEYS[k]] = f.sub[i][KEYS[k]];
    return {
      id: f.id[i], label: 'Applicant ' + f.id[i], score: f.score[i], band: bandOf(f.score[i]), breakdown: b,
      reached: f.gates[reachedIdx].label, status: status,
      x: Math.round(rect.left + f.px[i]), y: Math.round(rect.top + f.py[i])
    };
  }
  function pick(i) {
    if (i < 0) return;
    selected = i;
    try { window.dispatchEvent(new CustomEvent('hyrix:pick', { detail: detailOf(i) })); } catch (e) { /* old browsers */ }
  }
  function localXY(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function onMove(e) {
    if (!interactive) return;
    var p = localXY(e), k = nearest(p[0], p[1], 16);
    hover = k;
    canvas.style.cursor = k >= 0 ? 'pointer' : 'default';
  }
  function onClick(e) {
    if (!interactive) return;
    var p = localXY(e), k = nearest(p[0], p[1], e.pointerType === 'touch' || e.pointerType === 'pen' ? 24 : 16);
    if (k < 0 && e.pointerType !== 'mouse') k = nearest(p[0], p[1], 30);
    pick(k);
  }
  function onKey(e) {
    if (!interactive || !F) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      var pool = F.short.filter(function (i) { return F.pa[i] > 0.2; });
      if (!pool.length) pool = F.short;
      pick(pool[(Math.random() * pool.length) | 0]);
    }
  }
  function setInteractive(on) {
    if (on === interactive) return;
    interactive = on;
    canvas.style.pointerEvents = on ? 'auto' : 'none';
    if (on) {
      canvas.tabIndex = 0;
      canvas.setAttribute('aria-label', 'Illustrative funnel of 1,000 applicants. Click a particle, or press Enter, to see why it was ranked.');
    } else {
      if (document.activeElement === canvas) canvas.blur();
      canvas.removeAttribute('tabindex');
      canvas.removeAttribute('aria-label');
      canvas.style.cursor = 'default';
      hover = -1; selected = -1;
    }
  }

  /* --------------------------------------------------------------- public API */
  function init(cv) {
    canvas = cv;
    ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    if (!S.dot) buildSprites();
    isMobile = window.innerWidth < 760;
    F = buildFunnel(isMobile); buildField(isMobile); built = true;
    canvas.setAttribute('role', 'img');
    canvas.style.pointerEvents = 'none';
    interactive = true; setInteractive(false);
    resize();
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', function () { hover = -1; });
    canvas.addEventListener('click', function (e) { onClick({ clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType || lastPointerType }); });
    canvas.addEventListener('pointerdown', function (e) { lastPointerType = e.pointerType; });
    canvas.addEventListener('keydown', onKey);
  }
  var lastPointerType = 'mouse';

  function update(st) {
    if (!ctx || !built || !st) return;
    lastState = st;
    var mob = st.mobile != null ? !!st.mobile : window.innerWidth < 760;
    if (mob !== isMobile) { isMobile = mob; F = buildFunnel(mob); buildField(mob); selected = hover = -1; }
    resize();
    var dt = Math.min(Math.max(+st.dt || 16, 0), 60);
    if (!st.reduced) time += dt / 1000;
    if (first) time += 10;   // start mid-drift so nothing looks freshly spawned
    var bt = st.beatsT || [];
    var s = 0;
    if (bt.length) for (var i = 0; i < bt.length; i++) s += clamp01(+bt[i] || 0);
    else s = st.index < 0 ? 0 : st.index > 5 ? 6 : st.index + (st.t || 0);
    var T = bt.length > 1 ? clamp01(bt[1]) : (st.index === 1 ? st.t : st.index > 1 ? 1 : 0);
    var ambT = (st.index < 0 || st.index > 5) ? 1 : 0;
    if (first || ambMix < 0) ambMix = ambT;
    else ambMix += (ambT - ambMix) * (1 - Math.exp(-dt / 450));
    first = false;

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';

    if (st.hasVideo) {
      ctx.clearRect(0, 0, W, H);
      var fa = (st.index === 1 || (T > 0 && T < 1)) ? sstep(0.22, 0.32, T) * (1 - sstep(0.92, 1.0, T)) : 0;
      drawMotes(0.55, 0);
      if (fa > 0.005) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = rgba(C.bg, 0.45 * fa); ctx.fillRect(0, 0, W, H);
        var front = layoutFunnel(T, false, s, null);
        drawFunnel(fa, front, 1);
      }
      lastFa = fa;
    } else {
      drawFallback(st, s, T);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    setInteractive(st.index === 1 && lastFa > 0.5 && T > 0.28 && T < 0.93);
  }

  window.Ambient = { init: init, update: update, _debug: function () { return F; } };
})();
