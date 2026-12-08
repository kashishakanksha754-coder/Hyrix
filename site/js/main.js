/* HYRIXAI cinematic site: engine (ENGINE).
   Owns the gate, nav, scroll -> progress mapping, the film scrubber, captions, VO cues,
   the chapter rail and THE ONLY requestAnimationFrame loop. Plain script, no modules. */
(function () {
  'use strict';

  var H = window.HYRIX || { beats: [], film: {}, t: String, url: function () { return '#'; } };
  var BEATS = H.beats || [];
  var N = BEATS.length;
  var tr = function (s) { try { return H.t ? H.t(s) : String(s); } catch (e) { return String(s); } };

  var params;
  try { params = new URLSearchParams(location.search); } catch (e) { params = { get: function () { return null; } }; }
  var NO_VIDEO = params.get('novideo') === '1';
  var NO_GATE = params.get('gate') === '0';

  var rmq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(rmq && rmq.matches);
  if (rmq) {
    var onRm = function (e) { reduced = e.matches; };
    if (rmq.addEventListener) rmq.addEventListener('change', onRm); else if (rmq.addListener) rmq.addListener(onRm);
  }

  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function safe(label, fn) {
    try { return fn(); } catch (e) { if (window.console) console.warn('[engine] ' + label + ' failed:', e); }
  }
  function soundOn() { return !!(window.Sound && safe('Sound.isOn', function () { return window.Sound.isOn(); })); }

  /* ---------- beat segments from normalised weights ---------- */
  var seg = (function () {
    var total = 0, i, out = [], acc = 0;
    for (i = 0; i < N; i++) total += Math.max(0, +BEATS[i].weight || 1);
    for (i = 0; i < N; i++) {
      var w = Math.max(0, +BEATS[i].weight || 1) / (total || 1);
      out.push({ start: acc, len: w });
      acc += w;
    }
    if (out.length) out[out.length - 1].len = 1 - out[out.length - 1].start; // absorb rounding
    return out;
  })();

  /* ---------- DOM refs + layout cache ---------- */
  var el = {};
  var layout = { top: 0, height: 1, range: 1, vh: 800, vw: 1200 };

  function measure() {
    if (!el.film) return;
    var r = el.film.getBoundingClientRect();
    layout.top = r.top + (window.scrollY || window.pageYOffset || 0);
    layout.height = el.film.offsetHeight;
    layout.vh = window.innerHeight;
    layout.vw = window.innerWidth;
    layout.range = Math.max(1, layout.height - layout.vh);
  }

  /* ---------- scroll position (the listener only stores it) ---------- */
  var scrollY = window.scrollY || 0;
  window.addEventListener('scroll', function () { scrollY = window.scrollY || window.pageYOffset || 0; }, { passive: true });

  function scrollForBeat(i, t) {
    if (i >= N) return el.finale ? el.finale.getBoundingClientRect().top + scrollY : layout.top + layout.height;
    var s = seg[Math.max(0, i)];
    return Math.round(layout.top + (s.start + s.len * clamp01(t)) * layout.range);
  }

  /* ---------- progress state ---------- */
  var state = {
    p: 0, index: -1, beat: null, t: 0, beatsT: [], vtime: 0,
    hasVideo: false, reduced: reduced, mobile: false,
    now: 0, dt: 16, soundOn: false
  };
  for (var bi = 0; bi < N; bi++) state.beatsT.push(0);

  function computeProgress() {
    var raw = (scrollY - layout.top) / layout.range;
    var p = clamp01(raw);
    var index, t;
    if (raw < 0 && scrollY < layout.top - 1) { index = -1; t = 0; }
    else if (raw > 1 && scrollY > layout.top + layout.range + 1) { index = N; t = 1; }
    else {
      index = N - 1;
      for (var i = 0; i < N; i++) { if (p < seg[i].start + seg[i].len) { index = i; break; } }
      t = clamp01((p - seg[index].start) / seg[index].len);
    }
    for (var j = 0; j < N; j++) state.beatsT[j] = clamp01((p - seg[j].start) / seg[j].len);
    state.p = p; state.index = index; state.t = t;
    state.beat = index >= 0 && index < N ? BEATS[index] : null;
  }

  /* ---------- video ---------- */
  var video = null;
  var film = { duration: 0, clipStarts: null, metaLoaded: false };
  var vtimeInit = false;

  function loadMeta() {
    var url = H.film && H.film.meta;
    if (!url || !window.fetch) return;
    fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (j && Array.isArray(j.clipStarts) && j.clipStarts.length) {
        film.clipStarts = j.clipStarts.map(Number);
        if (+j.duration > 0) film.duration = +j.duration;
        film.metaLoaded = true;
      }
    }).catch(function () { /* fallback: even split of video.duration */ });
  }

  function clipStarts() {
    if (film.clipStarts) return film.clipStarts;
    var d = filmDuration(), n = (H.film && H.film.clipCount) || 7, out = [];
    for (var i = 0; i < n; i++) out.push(d * i / n);
    return out;
  }
  function filmDuration() {
    var vd = video && isFinite(video.duration) ? video.duration : 0;
    return vd > 0 ? vd : film.duration;
  }

  /* Range of film time for beat i: clipStarts[first] -> clipStarts[last + 1] (or duration). */
  function beatRange(i) {
    var cs = clipStarts(), d = filmDuration(), clips = BEATS[i].clips || [i];
    var a = cs[clips[0]] != null ? cs[clips[0]] : 0;
    var lastNext = clips[clips.length - 1] + 1;
    var b = lastNext < cs.length ? cs[lastNext] : d;
    b = Math.min(b, d) - 0.04; // hold the last frame of this clip, not the first of the next
    return [a, Math.max(a, b)];
  }

  function targetTime() {
    if (!N || filmDuration() <= 0) return 0;
    if (state.index < 0) return beatRange(0)[0];
    if (state.index >= N) return beatRange(N - 1)[1];
    var r = beatRange(state.index), b = BEATS[state.index];
    var u = state.t;
    if (b.hold > 0 && b.hold < 1) u = clamp01(state.t / b.hold);
    return r[0] + (r[1] - r[0]) * u;
  }

  function setupVideo() {
    video = el.video;
    if (!video || NO_VIDEO || !H.film) return;
    var src = window.innerWidth < 900 ? H.film.mobile : H.film.desktop;
    if (!src) return;
    var markReady = function () {
      if (video.error || !(video.duration > 0)) return;
      if (!state.hasVideo) {
        state.hasVideo = true;
        video.classList.add('is-ready');
        document.documentElement.classList.add('has-video');
        onVideoReady();
      }
    };
    var markFail = function () {
      state.hasVideo = false;
      video.classList.remove('is-ready');
      document.documentElement.classList.remove('has-video');
    };
    video.addEventListener('loadeddata', markReady);
    video.addEventListener('error', markFail);
    video.muted = true;
    video.setAttribute('muted', '');
    // Load the whole film into memory first (a blob URL), so scrubbing is instant and frame-accurate on any
    // host, even servers without HTTP Range support. The animated fallback scene covers the wait, so there's no gap.
    // If fetch isn't possible (file://, CORS, old browser), stream the file directly instead.
    var useDirect = function () {
      if (video.src) return;
      video.src = src;
      try { video.load(); } catch (e) { /* ignore */ }
    };
    var localDev = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(location.hostname);
    if (localDev && window.fetch && window.URL && URL.createObjectURL && location.protocol !== 'file:') {
      fetch(src).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var total = +r.headers.get('content-length') || 0;
        if (!total || !r.body || !r.body.getReader || !window.Blob) return r.blob();
        // stream it, so the gate can show loading progress
        var reader = r.body.getReader(), parts = [], got = 0;
        var pump = function () {
          return reader.read().then(function (x) {
            if (x.done) { film.progress = 1; return new Blob(parts, { type: 'video/mp4' }); }
            parts.push(x.value); got += x.value.length;
            film.progress = Math.min(0.99, got / total);
            return pump();
          });
        };
        return pump();
      }).then(function (b) {
        video.src = URL.createObjectURL(b);
        try { video.load(); } catch (e) { /* ignore */ }
      }).catch(useDirect);
    } else {
      useDirect();
    }

    // iOS: the first frame may not paint until a play(); do one muted play/pause on the first touch.
    var kick = function () {
      window.removeEventListener('touchstart', kick);
      window.removeEventListener('pointerdown', kick);
      if (!video || video.readyState >= 2 || video.error) return;
      var pr = safe('video.play', function () { return video.play(); });
      if (pr && pr.then) pr.then(function () { video.pause(); markReady(); }).catch(function () {});
      else safe('video.pause', function () { video.pause(); });
    };
    window.addEventListener('touchstart', kick, { passive: true });
    window.addEventListener('pointerdown', kick, { passive: true });
  }

  function playVideo() {
    if (!video) return;
    try { var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) { /* ignore */ }
  }
  function setRate(r) {
    if (video && Math.abs(video.playbackRate - r) > 0.004) { try { video.playbackRate = r; } catch (e) { /* ignore */ } }
  }

  /* Manual (scroll) mode. Scrolling forward lets the decoder PLAY toward the target at a speed proportional to the
     distance: native playback is perfectly smooth, unlike seeking every frame. Backwards or big jumps fall back to
     eased seeking. */
  function updateVideo(dt) {
    if (auto.on || auto.ending) return; // autoplay owns the video
    var target = targetTime();
    if (!vtimeInit || state.reduced) { state.vtime = target; vtimeInit = true; }
    else {
      var k = 1 - Math.pow(1 - 0.15, dt / 16);
      state.vtime += (target - state.vtime) * k;
      if (Math.abs(target - state.vtime) < 0.001) state.vtime = target;
    }
    if (!state.hasVideo || !video) return;
    var cur = video.currentTime, diff = target - cur;
    if (!state.reduced && diff > 0.025 && diff < 1.6) {
      setRate(Math.min(3, Math.max(0.3, diff * 2.4)));
      if (video.paused) playVideo();
    } else if (Math.abs(diff) <= 0.025) {
      if (!video.paused) video.pause();
    } else {
      if (!video.paused) video.pause();
      if (!video.seeking && Math.abs(cur - state.vtime) > 1 / 60) {
        try { video.currentTime = state.vtime; } catch (e) { /* not seekable yet */ }
      }
    }
  }

  /* ---------- autoplay ----------
     The film PLAYS natively and never stops; it is the master clock. Page scroll, beat cards, captions, the ambient
     layer and narration all follow video.currentTime. Each chapter gets a constant playback speed (0.5x to 1x) so its
     narration fits inside its own footage; speed changes are ramped across chapter boundaries, so motion never steps. */
  var AUTO_LEAD = 0.45, AUTO_TAIL = 0.75, AUTO_RAMP = 0.9; // seconds
  var AUTO_MIN = { read: 9.5, offer: 10.5 };                // real-time minimums (funnel / two-part finale)
  var auto = { on: false, wanted: false, ending: false, plan: null, clock: 0, voDone: {}, endAnim: null, hiddenPause: false };

  function autoPlan() {
    var cs = clipStarts(), d = filmDuration();
    if (!(d > 0) || !N) return null;
    var out = [];
    for (var i = 0; i < N; i++) {
      var clips = BEATS[i].clips || [i];
      var a = cs[clips[0]] != null ? cs[clips[0]] : 0;
      var ln = clips[clips.length - 1] + 1;
      var b = ln < cs.length ? cs[ln] : d;
      var len = Math.max(0.1, b - a);
      var vod = 0;
      if (window.Sound && window.Sound.voDuration) vod = safe('voDuration', function () { return window.Sound.voDuration(BEATS[i].id); }) || 0;
      var need = Math.max(vod ? AUTO_LEAD + vod + AUTO_TAIL : 0, AUTO_MIN[BEATS[i].id] || 0);
      var rate = need > len ? len / need : 1;
      out.push({ a: a, b: b, id: BEATS[i].id, rate: Math.max(0.5, Math.min(1, rate)) });
    }
    return out;
  }
  function autoBeatAt(v) {
    var pl = auto.plan;
    for (var i = 0; i < pl.length; i++) if (v < pl[i].b) return i;
    return pl.length - 1;
  }
  function smooth01(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
  /* Playback speed at film time v, cross-faded across each chapter boundary (no speed steps). */
  function autoRate(v) {
    var pl = auto.plan, i = autoBeatAt(v), r = pl[i].rate;
    var half = AUTO_RAMP / 2;
    if (i + 1 < pl.length && v > pl[i].b - half) {
      return r + (pl[i + 1].rate - r) * smooth01((v - (pl[i].b - half)) / AUTO_RAMP) * 0.5;
    }
    if (i > 0 && v < pl[i].a + half) {
      var rp = pl[i - 1].rate;
      return rp + (r - rp) * (0.5 + 0.5 * smooth01((v - pl[i].a + half) / AUTO_RAMP));
    }
    return r;
  }
  function scrollInstant(y) {
    try { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, y); }
    scrollY = y;
  }

  function autoStep(dt) {
    if (auto.endAnim) { // gliding from the last frame into the finale
      var ea = auto.endAnim, k = clamp01((performance.now() - ea.t0) / ea.ms);
      var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      scrollInstant(Math.round(ea.from + (ea.to - ea.from) * e));
      if (k >= 1) { auto.endAnim = null; auto.ending = false; reflectAuto(); }
      return;
    }
    if (!auto.on) return;
    if (!auto.plan) auto.plan = autoPlan();
    if (!auto.plan) return;
    var d = filmDuration(), v;
    if (state.hasVideo) {
      v = video.currentTime;
      if (video.paused && !video.ended && !document.hidden) playVideo();
      setRate(autoRate(v));
    } else {
      // no film available: same pacing on a virtual clock over the animated fallback scenes
      auto.clock = Math.min(d, auto.clock + (dt / 1000) * autoRate(auto.clock));
      v = auto.clock;
    }
    auto.clock = v;
    var i = autoBeatAt(v), sg = auto.plan[i];
    var t = clamp01((v - sg.a) / Math.max(0.01, sg.b - sg.a));
    // narration: cued off the film clock, AUTO_LEAD seconds (real time) into its chapter
    if (!auto.voDone[i] && (v - sg.a) / sg.rate >= (i === 0 ? 0.3 : AUTO_LEAD)) {
      auto.voDone[i] = true;
      vo.last[sg.id] = performance.now();
      if (soundOn()) safe('Sound.playVO', function () { window.Sound.playVO(sg.id); });
    }
    scrollInstant(scrollForBeat(i, t));
    state.vtime = v;
    if (el.autoBar) el.autoBar.style.transform = 'scaleX(' + clamp01(v / d).toFixed(4) + ')';
    if (v >= d - 0.05 || (state.hasVideo && video.ended)) autoFinish();
  }

  function autoStart(fromStart) {
    measure();
    auto.plan = autoPlan();
    if (!auto.plan) { auto.wanted = true; reflectAuto(); return; }
    var v0 = 0, i0 = 0;
    if (!fromStart && state.index >= 0 && state.index < N) {
      i0 = state.index;
      var sg = auto.plan[i0];
      v0 = sg.a + (sg.b - sg.a) * state.t;
    }
    auto.voDone = {};
    for (var k = 0; k < i0; k++) auto.voDone[k] = true;
    if (!fromStart && state.t > 0.12) auto.voDone[i0] = true; // don't start a line late, out of sync
    auto.clock = v0;
    auto.on = true; auto.wanted = false; auto.ending = false; auto.endAnim = null;
    vo.fired = true; // manual VO cueing stays quiet while autoplay runs
    if (state.hasVideo) {
      try { video.currentTime = v0; } catch (e) { /* ignore */ }
      setRate(autoRate(v0));
      playVideo();
    }
    if (fromStart) scrollInstant(scrollForBeat(0, 0));
    document.documentElement.classList.add('autoplaying');
    reflectAuto();
  }
  function autoPause() {
    auto.wanted = false;
    if (!auto.on && !auto.ending) { reflectAuto(); return; }
    auto.on = false; auto.ending = false; auto.endAnim = null;
    if (video && !video.paused) video.pause();
    setRate(1);
    safe('Sound.stopVO', function () { window.Sound && window.Sound.stopVO(); });
    vo.index = state.index; vo.fired = true; // don't re-cue the current line on handover
    vtimeInit = false;
    document.documentElement.classList.remove('autoplaying');
    reflectAuto();
  }
  function autoFinish() {
    auto.on = false;
    if (video && !video.paused) video.pause();
    setRate(1);
    document.documentElement.classList.remove('autoplaying');
    measure();
    var to = el.finale ? Math.round(el.finale.getBoundingClientRect().top + scrollY) : scrollY;
    auto.ending = true;
    auto.endAnim = { from: scrollY, to: to, t0: performance.now(), ms: state.reduced ? 1 : 1900 };
    reflectAuto();
  }
  /* A chapter-rail click during autoplay jumps the film there and keeps playing. */
  function autoSeekBeat(i) {
    if (!auto.plan) return;
    var v = auto.plan[i].a;
    auto.voDone = {};
    for (var k = 0; k < i; k++) auto.voDone[k] = true;
    auto.clock = v;
    if (state.hasVideo) { try { video.currentTime = v; } catch (e) { /* ignore */ } }
    safe('Sound.stopVO', function () { window.Sound && window.Sound.stopVO(); });
  }
  function onVideoReady() {
    if (auto.wanted && !auto.on) { autoStart(true); return; }
    if (auto.on) { // film arrived mid-autoplay (was running on the fallback clock): take over at the same moment
      try { video.currentTime = auto.clock; } catch (e) { /* ignore */ }
      if (auto.plan) setRate(autoRate(auto.clock));
      playVideo();
    }
  }
  function reflectAuto() {
    var b = el.autoBtn;
    if (!b) return;
    var playing = auto.on || auto.ending;
    b.setAttribute('aria-pressed', playing ? 'true' : 'false');
    var label = playing ? 'Pause' : (auto.wanted ? 'Loading film…' : (state.index >= N ? 'Replay film' : 'Play film'));
    if (el.autoLabel && el.autoLabel.textContent !== label) el.autoLabel.textContent = label;
    b.setAttribute('aria-label', playing ? 'Pause the film' : 'Play the film automatically');
  }
  function setupAuto() {
    el.autoBtn = document.getElementById('auto-toggle');
    if (el.autoBtn) {
      el.autoLabel = el.autoBtn.querySelector('.auto-label');
      el.autoBar = el.autoBtn.querySelector('.auto-progress i');
      el.autoBtn.addEventListener('click', function () {
        if (auto.on || auto.ending || auto.wanted) { autoPause(); return; }
        requestAuto(state.index < 0 || state.index >= N);
      });
    }
    // Any manual scrolling input hands control back to the visitor.
    var takeOver = function () { if (auto.on || auto.ending || auto.wanted) autoPause(); };
    window.addEventListener('wheel', takeOver, { passive: true });
    window.addEventListener('touchmove', takeOver, { passive: true });
    window.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === ' ' && e.target === document.body) { e.preventDefault(); if (auto.on) autoPause(); else requestAuto(state.index < 0 || state.index >= N); return; }
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].indexOf(k) >= 0) takeOver();
    });
    document.addEventListener('visibilitychange', function () {
      if (!auto.on || !video) return;
      if (document.hidden) { video.pause(); auto.hiddenPause = true; }
      else if (auto.hiddenPause) { auto.hiddenPause = false; if (state.hasVideo) playVideo(); }
    });
  }
  /* Start autoplay now if the film is ready; otherwise wait for it (with progress), falling back to the animated
     scenes after a few seconds so the visitor is never left waiting on a blank screen. */
  function requestAuto(fromStart) {
    if ((state.hasVideo && video && video.readyState >= 4) || NO_VIDEO || !video || !H.film) { autoStart(fromStart); return; }
    auto.wanted = true;
    reflectAuto();
    var t0 = performance.now();
    var wait = function () {
      if (!auto.wanted) return;
      var waited = performance.now() - t0;
      if (state.hasVideo && (video.readyState >= 4 || waited > 5000)) { autoStart(fromStart); return; }
      var pct = film.progress != null ? Math.round(film.progress * 100) : null;
      if (pct == null && video && video.duration > 0 && video.buffered.length) pct = Math.min(99, Math.round(video.buffered.end(video.buffered.length - 1) / video.duration * 100));
      if (el.autoLabel) el.autoLabel.textContent = pct != null ? 'Loading film… ' + pct + '%' : 'Loading film…';
      if (performance.now() - t0 > 9000 || (video && video.error)) { autoStart(fromStart); return; } // fallback clock
      setTimeout(wait, 120);
    };
    wait();
  }

  /* ---------- captions ---------- */
  var cap = { shown: null, pending: null, timer: 0 };
  function desiredCaption() {
    var i = state.index;
    if (i >= N || (i === N - 1 && state.t > 0.96)) return tr(H.finaleCaption || '');
    if (i < 0 || !state.beat || state.p <= 0.015) return ''; // the scroll cue owns the bottom until p > 0.015
    return tr(state.beat.caption || '');   // shown through the whole beat: each line morphs straight into the next
  }

  /* ---------- kinetic captions ----------
     Big bold lines placed in the shot. The whole sentence first sits as a faint "ghost" blended into the footage
     (mix-blend-mode on its own layer); each word then turns solid as the narrator says it (synced to the real audio
     position via Sound.voProgress), or as you scroll when sound is off. */
  var kc = { idx: -2, words: [], starts: [], lit: -1, on: null, since: 0, prog: 0 };
  function kcMarkup(text, pos) {
    var lines = text.split('|'), out = '', plain = [], em = false;
    lines.forEach(function (ln) {
      out += '<p class="kc-line">';
      ln.trim().split(/\s+/).forEach(function (w, wi) {
        var open = w.charAt(0) === '*';
        if (open) { em = true; w = w.slice(1); }
        var close = w.slice(-1) === '*';
        if (close) w = w.slice(0, -1);
        var safeW = w.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        out += (wi ? ' ' : '') + '<span class="kw' + (em ? ' em' : '') + '">' + safeW + '</span>';
        plain.push(w);
        if (close) em = false;
      });
      out += '</p>';
    });
    return { html: '<div class="kc kc-' + (pos || 'lower-left') + '">' + out + '</div>', words: plain };
  }
  function updateKinetic(now) {
    var ghost = el.kcGhost, solid = el.kcSolid;
    if (!ghost || !solid) return;
    var b = state.beat, i = state.index;
    var spec = b && b.kinetic && i >= 0 && i < N ? b.kinetic : null;
    if (i !== kc.idx) {
      kc.idx = i; kc.lit = -1; kc.prog = 0; kc.since = now;
      if (spec) {
        var m = kcMarkup(tr(spec.text), spec.pos);
        ghost.innerHTML = m.html; solid.innerHTML = m.html;
        kc.words = solid.querySelectorAll('.kw');
        var total = 0, acc = 0; m.words.forEach(function (w) { total += w.length + 1; });
        kc.starts = m.words.map(function (w) { var st = acc / total; acc += w.length + 1; return st; });
      } else { ghost.innerHTML = ''; solid.innerHTML = ''; kc.words = []; kc.starts = []; }
      if (el.caption) el.caption.classList.toggle('is-kinetic', !!spec);
    }
    var opening = i === 0;   // the first chapter's caption is on screen from the first frame (as a preview)
    var visible = !!spec && state.t <= 0.96 && (opening ? !document.documentElement.classList.contains('gated') : (state.t >= 0.04 && state.p > 0.015));
    if (visible !== kc.on) { kc.on = visible; ghost.classList.toggle('is-on', visible); solid.classList.toggle('is-on', visible); }
    if (!spec || !kc.words.length) return;
    // progress: the narrator's real position when sound is on; otherwise scroll position
    var prog = null;
    if (state.soundOn && window.Sound && window.Sound.voProgress) {
      prog = safe('voProgress', function () { return window.Sound.voProgress(b.id); });
      if (prog == null && now - kc.since < 1600) prog = 0;       // narration is about to start: wait for it
    }
    if (prog == null) prog = clamp01((state.t - 0.08) / 0.72);
    if (state.reduced) prog = 1;
    kc.prog = Math.max(kc.prog, prog);                          // never un-say a word within a visit
    var lit = -1;
    for (var k = 0; k < kc.starts.length; k++) if (kc.prog + 0.015 >= kc.starts[k]) lit = k;
    if (kc.prog >= 0.999) lit = kc.words.length - 1;
    if (lit !== kc.lit) {
      for (var w = 0; w < kc.words.length; w++) {
        kc.words[w].classList.toggle('said', w <= lit);
        kc.words[w].classList.toggle('now', w === lit && kc.prog < 0.999);
      }
      kc.lit = lit;
    }
  }
  /* Subtitles: ALL-CAPS, words appear one by one with a smooth fade / rise / focus (paced to the narrator when sound
     is on, a gentle cascade when it's off). The outgoing line fades up and away first. */
  var CAP_OUT_MS = 420;
  function capPacing(text) {
    var n = String(text).split(/\s+/).filter(Boolean).length || 1;
    var id = state.beat && state.beat.id;
    var dur = soundOn() && id && window.Sound && window.Sound.voDuration ? safe('voDuration', function () { return window.Sound.voDuration(id); }) : null;
    if (dur && state.index >= 0 && state.index < N) return { step: Math.max(90, Math.min(420, (dur * 1000 * 0.9) / n)), base: 450 };
    return { step: 110, base: 0 };
  }

  function updateCaption(now) {
    var line = el.captionLine;
    if (!line) return;
    var want = desiredCaption();
    if (want !== cap.target) {
      cap.target = want;
      clearTimeout(cap.timer);
      var show = function () {
        line.classList.remove('is-leaving');
        cap.words = []; cap.done = 0;
        if (!want) { line.innerHTML = ''; cap.shown = ''; return; }
        var pace = state.reduced ? { step: 0, base: 0 } : capPacing(want);
        var esc = function (x) { return x.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
        // *key phrase* → gradient accent words (asterisks never shown; punctuation outside the marks stays white)
        var words = [], accent = false;
        want.split(/\s+/).filter(Boolean).forEach(function (tok) {
          var m = /^([^*]*)\*(.*)$/.exec(tok);
          if (m && !accent) { accent = true; tok = m[1] + m[2]; }
          var close = tok.indexOf('*') >= 0;
          var parts = close ? tok.split('*') : [tok];
          words.push({ text: parts[0], acc: accent, tail: close ? parts.slice(1).join('') : '' });
          if (close) accent = false;
        });
        var plain = want.replace(/\*/g, '');
        line.innerHTML = '<span class="cw-sr">' + esc(plain) + '</span><span class="cw-line" aria-hidden="true">' +
          words.map(function (w) {
            return w.acc ? '<span class="cw acc">' + esc(w.text) + (w.tail ? '<span class="cw-pt">' + esc(w.tail) + '</span>' : '') + '</span>'
                         : '<span class="cw">' + esc(w.text) + '</span>';
          }).join(' ') + '</span>';
        words = words.map(function (w) { return w.text; });
        var t0 = performance.now();
        var spans = line.querySelectorAll('.cw');
        for (var i = 0; i < spans.length; i++) {
          var st = t0 + pace.base + i * pace.step;
          cap.words.push({ el: spans[i], start: st, stage: 0 });
        }
        cap.shown = want;
      };
      if (cap.shown && !state.reduced) { line.classList.add('is-leaving'); cap.timer = setTimeout(show, CAP_OUT_MS); }
      else show();
    }
    // per-frame: words appear one by one (CSS does the smooth fade / rise / focus)
    if (!cap.words || !cap.words.length) return;
    var t = performance.now();
    for (var w = 0; w < cap.words.length; w++) {
      var o = cap.words[w];
      if (o.stage === 0 && t >= o.start) { o.stage = 1; o.el.classList.add('go'); }
    }
  }




  /* ---------- voiceover cues ---------- */
  var vo = { index: -2, since: 0, fired: false, last: {}, finaleDone: false };
  /* Scroll mode: narration follows the section on screen. Changing section fades the current line out immediately;
     the new section's line fades in once the visitor settles there (so fast scrolling doesn't stutter through lines). */
  function updateVO(now) {
    if (auto.on || auto.ending || auto.wanted) { vo.index = state.index; vo.fired = true; return; }
    if (state.index !== vo.index) {
      var leftFinale = vo.index >= N;
      vo.index = state.index; vo.since = now; vo.fired = false;
      if (vo.speaking || leftFinale) {
        vo.speaking = null;
        safe('Sound.stopVO', function () { window.Sound && window.Sound.stopVO(); });
      }
      return;
    }
    if (vo.fired || now - vo.since < 450) return;
    vo.fired = true;
    if (state.index < 0 || state.index >= N || !state.soundOn) return;
    var id = BEATS[state.index].id;
    vo.speaking = id;
    vo.last[id] = now;
    safe('Sound.playVO', function () { window.Sound && window.Sound.playVO(id); });
  }
  function setupFinaleVO() {
    if (!el.finale || !('IntersectionObserver' in window)) return;
    var target = el.finale.querySelector('[data-finale-headline], h1, h2') || el.finale;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || vo.finaleDone || !soundOn()) return;
        vo.finaleDone = true;
        io.disconnect();
        safe('Sound.playVO(finale)', function () { window.Sound.playVO('finale'); });
      });
    }, { threshold: target === el.finale ? 0.15 : 0.6 });
    io.observe(target);
  }

  /* ---------- chapter rail ---------- */
  var rail = { btns: [], fill: null, bar: null, active: -2, fillV: -1, hidden: null };
  function buildRail() {
    var nav = el.chapters;
    if (!nav || !N) return;
    var list = document.createElement('ol');
    list.className = 'ch-list';
    list.innerHTML = '<span class="ch-track" aria-hidden="true"></span><span class="ch-fill" aria-hidden="true"></span>';
    BEATS.forEach(function (b, i) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ch-btn';
      btn.setAttribute('aria-label', 'Chapter ' + (i + 1) + ': ' + b.label);
      btn.innerHTML = '<span class="ch-label" aria-hidden="true"></span><span class="ch-dot" aria-hidden="true"></span>';
      btn.firstChild.textContent = b.label;
      btn.addEventListener('click', function () {
        if (auto.on) autoSeekBeat(i); else goToBeat(i, 0.08, !state.reduced);
      });
      li.appendChild(btn);
      list.appendChild(li);
      rail.btns.push(btn);
    });
    var bar = document.createElement('div');
    bar.className = 'ch-bar';
    bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<div class="ch-bar-fill"></div>';
    nav.appendChild(list);
    nav.appendChild(bar);
    rail.fill = list.querySelector('.ch-fill');
    rail.bar = bar.firstChild;
  }
  function updateRail() {
    if (!rail.btns.length) return;
    var i = state.index;
    if (i !== rail.active) {
      rail.btns.forEach(function (b, k) {
        b.classList.toggle('is-active', k === i);
        b.classList.toggle('is-done', k < i);
        if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      rail.active = i;
    }
    // fill tracks the evenly spaced dots: (index + t) / (N - 1)
    var f = i < 0 ? 0 : i >= N ? 1 : clamp01((i + state.t) / Math.max(1, N - 1));
    f = Math.round(f * 1000) / 1000;
    if (f !== rail.fillV) {
      rail.fillV = f;
      if (rail.fill) rail.fill.style.transform = 'scaleY(' + f + ')';
      if (rail.bar) rail.bar.style.transform = 'scaleX(' + state.p.toFixed(4) + ')';
    }
    var hide = i >= N;
    if (hide !== rail.hidden) { rail.hidden = hide; el.chapters.classList.toggle('is-hidden', hide); }
  }

  function goToBeat(i, t, smooth) {
    measure();
    var y = scrollForBeat(i, t);
    try { window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' }); }
    catch (e) { window.scrollTo(0, y); }
    if (!smooth) scrollY = window.scrollY || y;
  }

  /* ---------- scroll cue ---------- */
  var cueHidden = null;
  function updateCue() {
    var hide = state.p > 0.015 || state.index >= N;
    if (hide !== cueHidden && el.cue) { cueHidden = hide; el.cue.classList.toggle('is-hidden', hide); }
  }

  /* ---------- the one rAF loop ---------- */
  var running = false, rafId = 0, lastNow = 0;
  function frame(now) {
    rafId = 0;
    if (!running) return;
    var dt = lastNow ? Math.min(100, Math.max(0, now - lastNow)) : 16;
    lastNow = now;

    autoStep(dt);
    computeProgress();
    state.reduced = reduced;
    state.mobile = layout.vw < 760;
    state.now = now;
    state.dt = dt;
    state.soundOn = soundOn();
    updateVideo(dt);

    if (window.Ambient && window.Ambient.update) safe('Ambient.update', function () { window.Ambient.update(state); });
    if (window.Beats && window.Beats.update) safe('Beats.update', function () { window.Beats.update(state); });

    updateCaption(now);
    safe('kinetic', function () { updateKinetic(now); });
    updateRail();
    updateCue();
    updateVO(now);
    // the nav takes its light-theme look only once the finale has actually slid under it (not while the last film frame is still visible)
    if (el.finale) {
      var under = el.finale.getBoundingClientRect().top <= 72;
      if (under !== rail.navOver) { rail.navOver = under; document.documentElement.classList.toggle('nav-over-finale', under); }
    }
    if (el.autoBtn) {
      var away = state.index >= N && !auto.ending && !auto.on;
      if (away !== rail.autoAway) { rail.autoAway = away; el.autoBtn.classList.toggle('is-away', away); document.documentElement.classList.toggle('in-finale', away); reflectAuto(); }
    }

    rafId = requestAnimationFrame(frame);
  }
  function start() {
    if (running) return;
    running = true; lastNow = 0;
    rafId = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });

  /* ---------- gate ---------- */
  function closeGate() {
    var g = el.gate, root = document.documentElement;
    if (!g || g.dataset.closed) return;
    g.dataset.closed = '1';
    g.classList.add('is-leaving');
    root.classList.remove('gated');
    setTimeout(function () { g.hidden = true; g.style.display = 'none'; }, reduced ? 0 : 900);
    var focusTarget = document.querySelector('.nav-brand');
    if (focusTarget) safe('focus', function () { focusTarget.focus({ preventScroll: true }); });
  }
  function setupGate() {
    var g = el.gate, root = document.documentElement;
    if (!g) { root.classList.remove('gated'); return; }
    if (NO_GATE) {
      g.hidden = true; g.style.display = 'none';
      var ab = document.getElementById('auto-toggle'); if (ab) ab.hidden = false;
      root.classList.remove('gated'); root.classList.add('no-gate');
      return;
    }
    root.classList.add('gated');
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0); scrollY = 0;
    g.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-gate]');
      if (!b) return;
      var mode = b.getAttribute('data-gate');
      if (mode === 'sound' || mode === 'play') safe('Sound.enable', function () { window.Sound && window.Sound.enable(); });
      closeGate();
      if (el.autoBtn) el.autoBtn.hidden = false;
      if (mode === 'play') requestAuto(true);
    });
    var first = g.querySelector('[data-gate="play"]') || g.querySelector('[data-gate="sound"]');
    if (first) safe('focus', function () { first.focus({ preventScroll: true }); });
  }

  /* ---------- nav ---------- */
  function setupNav() {
    document.querySelectorAll('[data-href]').forEach(function (a) {
      safe('url', function () { a.href = H.url(a.getAttribute('data-href')); });
    });

    var snd = el.sound;
    var reflect = function (on) { if (snd) snd.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    if (snd) {
      snd.addEventListener('click', function () {
        if (window.Sound && window.Sound.toggle) safe('Sound.toggle', function () { window.Sound.toggle(); });
        reflect(soundOn());
      });
      reflect(soundOn());
    }
    window.addEventListener('hyrix:sound', function (e) {
      var on = !!(e && e.detail && e.detail.on);
      reflect(on);
      if (on) vo.fired = false; // sound just came on: let the current beat's line play (25 s rule still applies)
    });

    var mb = el.menuBtn, menu = el.menu;
    if (mb && menu) {
      var setMenu = function (open) {
        mb.setAttribute('aria-expanded', open ? 'true' : 'false');
        menu.hidden = !open;
      };
      mb.addEventListener('click', function (e) { e.stopPropagation(); setMenu(menu.hidden); });
      menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
      document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target)) setMenu(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); mb.focus(); } });
    }

    // "The story" / brand: jump to the film start (the film section is 950vh tall; land at its top)
    document.querySelectorAll('a[href="#film"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        measure();
        try { window.scrollTo({ top: layout.top, behavior: reduced ? 'auto' : 'smooth' }); } catch (x) { window.scrollTo(0, layout.top); }
      });
    });
  }

  /* ---------- debug jump ?beat=N&t=X ---------- */
  function debugJump() {
    var b = params.get('beat');
    if (b == null || b === '') return;
    var i = parseInt(b, 10), t = parseFloat(params.get('t'));
    if (isNaN(i)) return;
    if (isNaN(t)) t = 0.5;
    i = Math.max(-1, Math.min(N, i));
    var go = function () {
      measure();
      var y = i < 0 ? 0 : scrollForBeat(i, t);
      window.scrollTo(0, y);
      scrollY = window.scrollY || y;
      vtimeInit = false; // snap the film there
    };
    go();
    requestAnimationFrame(function () { requestAnimationFrame(go); });
    window.addEventListener('load', go);
  }

  /* ---------- boot ---------- */
  function boot() {
    el.film = document.getElementById('film');
    el.finale = document.getElementById('finale');
    el.video = document.getElementById('film-video');
    el.canvas = document.getElementById('ambient');
    el.beats = document.getElementById('beats');
    el.caption = document.getElementById('caption');
    el.captionLine = el.caption && (el.caption.querySelector('.caption-line') || el.caption);
    el.chapters = document.getElementById('chapters');
    el.kcGhost = document.getElementById('kcap-ghost');
    el.kcSolid = document.getElementById('kcap');
    el.cue = document.querySelector('.scroll-cue');
    el.gate = document.getElementById('gate');
    el.sound = document.getElementById('sound-toggle');
    el.menuBtn = document.getElementById('menu-toggle');
    el.menu = document.getElementById('nav-menu');

    if (el.film && H.filmScrollVh) el.film.style.height = H.filmScrollVh + 'vh';

    safe('gate', setupGate);

    if (window.Sound && window.Sound.init) safe('Sound.init', function () { window.Sound.init(); });
    if (window.Ambient && window.Ambient.init && el.canvas) safe('Ambient.init', function () { window.Ambient.init(el.canvas); });
    if (window.Beats && window.Beats.init && el.beats) safe('Beats.init', function () { window.Beats.init(el.beats); });
    if (window.Beats && window.Beats.initFinale && el.finale) safe('Beats.initFinale', function () { window.Beats.initFinale(el.finale); });

    safe('auto', setupAuto);
    safe('nav', setupNav);
    safe('rail', buildRail);
    safe('meta', loadMeta);
    safe('video', setupVideo);   // starts preloading behind the gate
    safe('finaleVO', setupFinaleVO);

    measure();
    scrollY = window.scrollY || 0;
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if ('ResizeObserver' in window) safe('ResizeObserver', function () { new ResizeObserver(measure).observe(document.body); });

    safe('debugJump', debugJump);
    start();

    // tiny debug handle
    window.HyrixEngine = { state: state, goToBeat: goToBeat, segments: seg, auto: auto, play: requestAuto, pause: autoPause };
    if (params.get('autoplay') === '1') safe('autoplay', function () { requestAuto(true); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
