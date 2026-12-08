/* audio.js: window.Sound. Narration, sample pre-screen call and music bed.
   Plain script, HTMLAudioElement only (works on file://). Fails silently when files are missing.
   Owner: AUDIO. Contract: SPEC.md "Sound API". */
(function () {
  'use strict';

  var MUSIC_VOL = 0.32;      // music level while sound is on
  var DUCK_VOL = 0.12;       // music level under a VO or the sample call
  var FADE_IN_MS = 1500;     // music fade-in on enable()
  var FADE_OUT_MS = 900;     // music fade-out on disable()
  var RESTORE_MS = 1400;     // music swells back slowly after a VO
  var VO_FADE_MS = 700;      // fade-out of a VO that is stopped or replaced (smooth, immersive)
  var VO_IN_MS = 550;        // fade-in of a VO as it starts
  var DUCK_MS = 650;         // music dips under the voice this smoothly
  var LOOP_XFADE_S = 2;      // music crossfade to the second element before the end
  var SAMPLE_GAP_MS = 250;   // gap between sample lines
  var STORE_KEY = 'hyrix-sound';

  /* Embedded copy of assets/audio/manifest.json (used when fetch fails, e.g. on file://). */
  var FALLBACK = {
    vo: {
      problem:   { src: 'assets/audio/vo-problem.mp3',   dur: 7.81 },
      read:      { src: 'assets/audio/vo-read.mp3',      dur: 7.63 },
      prescreen: { src: 'assets/audio/vo-prescreen.mp3', dur: 7.29 },
      assess:    { src: 'assets/audio/vo-assess.mp3',    dur: 5.36 },
      interview: { src: 'assets/audio/vo-interview.mp3', dur: 3.76 },
      offer:     { src: 'assets/audio/vo-offer.mp3',     dur: 8.18 },
      finale:    { src: 'assets/audio/vo-finale.mp3',    dur: 5.02 }
    },
    sample: [
      { who: 'ai', text: "Hi Aanya, I'm HYRIXAI, an AI assistant calling about the Senior Backend Engineer role. Is now a good time for a few quick questions?", src: 'assets/audio/sample-1.mp3', dur: 8.86 },
      { who: 'candidate', text: 'Yes, sure, go ahead.', src: 'assets/audio/sample-2.mp3', dur: 1.78 },
      { who: 'ai', text: 'Great. The role is three days a week from our Bengaluru office. Does that work for you?', src: 'assets/audio/sample-3.mp3', dur: 5.56 },
      { who: 'candidate', text: 'Yes, that works for me.', src: 'assets/audio/sample-4.mp3', dur: 2.12 },
      { who: 'ai', text: 'And how many years have you worked with distributed systems?', src: 'assets/audio/sample-5.mp3', dur: 3.08 },
      { who: 'candidate', text: 'About five years, mostly on payments infrastructure.', src: 'assets/audio/sample-6.mp3', dur: 3.47 },
      { who: 'ai', text: "Thank you, Aanya. That's everything for now. The hiring team will be in touch soon.", src: 'assets/audio/sample-7.mp3', dur: 4.88 }
    ],
    music: { src: 'assets/audio/music.mp3', dur: 161.93 }
  };

  var manifest = FALLBACK;
  var on = false;
  var inited = false;

  var music = [null, null];  // two elements for the crossfaded loop
  var musicIdx = 0;          // index of the element currently leading
  var musicTarget = 0;       // level the music should sit at now
  var loopTimer = null;

  var vo = null;             // current VO element
  var voCache = {};
  var sample = null;         // { els, i, timer, onLine, onEnd, cur }
  var restoreTimer = null;

  /* ---------- helpers ---------- */
  function noop() {}
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function store(v) { try { window.localStorage.setItem(STORE_KEY, v ? 'on' : 'off'); } catch (e) {} }
  function stored() { try { return window.localStorage.getItem(STORE_KEY); } catch (e) { return null; } }

  function emit(v) {
    try { window.dispatchEvent(new CustomEvent('hyrix:sound', { detail: { on: v } })); } catch (e) {}
  }

  function makeAudio(src) {
    var a;
    try { a = new Audio(); } catch (e) { return null; }
    a.preload = 'auto';
    a.addEventListener('error', noop);
    try { a.src = src; } catch (e) {}
    return a;
  }

  function safePlay(a) {
    if (!a) return;
    try {
      var p = a.play();
      if (p && typeof p.catch === 'function') p.catch(noop);
    } catch (e) {}
  }

  function safePause(a) { if (a) { try { a.pause(); } catch (e) {} } }

  /* Timer-based volume fade (no rAF). Cancels any fade already running on the element. */
  function fade(a, to, ms, done) {
    if (!a) { if (done) done(); return; }
    if (a._fade) { clearInterval(a._fade); a._fade = null; }
    var from = a.volume, start = Date.now();
    to = clamp(to);
    if (!ms || ms <= 0) { try { a.volume = to; } catch (e) {} if (done) done(); return; }
    a._fade = setInterval(function () {
      var k = Math.min(1, (Date.now() - start) / ms);
      try { a.volume = clamp(from + (to - from) * k); } catch (e) {}
      if (k >= 1) { clearInterval(a._fade); a._fade = null; if (done) done(); }
    }, 30);
  }

  /* ---------- music ---------- */
  function musicEls() {
    if (!music[0] && manifest.music && manifest.music.src) {
      music[0] = makeAudio(manifest.music.src);
      music[1] = makeAudio(manifest.music.src);
      if (music[0]) music[0].volume = 0;
      if (music[1]) music[1].volume = 0;
    }
    return music[0];
  }

  function scheduleLoop() {
    clearTimeout(loopTimer);
    if (!on) return;
    var a = music[musicIdx];
    if (!a) return;
    var d = (isFinite(a.duration) && a.duration > 0) ? a.duration : (manifest.music && manifest.music.dur) || 0;
    if (!d) { loopTimer = setTimeout(scheduleLoop, 1000); return; }
    var left = d - (a.currentTime || 0) - LOOP_XFADE_S;
    loopTimer = setTimeout(function () {
      if (!on) return;
      var cur = music[musicIdx];
      var cand = music[1 - musicIdx];
      if (!cand) { scheduleLoop(); return; }
      // Not near the end yet (e.g. playback stalled): check again later.
      var cd = (isFinite(cur.duration) && cur.duration > 0) ? cur.duration : d;
      if (cd - (cur.currentTime || 0) > LOOP_XFADE_S + 0.5 && !cur.paused) { scheduleLoop(); return; }
      try { cand.currentTime = 0; } catch (e) {}
      cand.volume = 0;
      safePlay(cand);
      fade(cand, musicTarget, LOOP_XFADE_S * 1000);
      fade(cur, 0, LOOP_XFADE_S * 1000, function () { safePause(cur); });
      musicIdx = 1 - musicIdx;
      scheduleLoop();
    }, Math.max(250, left * 1000));
  }

  function setMusicLevel(v, ms) {
    musicTarget = v;
    var a = music[musicIdx];
    if (a && !a.paused) fade(a, v, ms);
  }

  function duck() {
    clearTimeout(restoreTimer);
    if (on) setMusicLevel(DUCK_VOL, DUCK_MS);
  }

  function restore() {
    clearTimeout(restoreTimer);
    restoreTimer = setTimeout(function () {
      if (on && !vo && !sample) setMusicLevel(MUSIC_VOL, RESTORE_MS);
    }, 120);
  }

  /* ---------- manifest ---------- */
  function loadManifest() {
    var url = (window.HYRIX && window.HYRIX.audio && window.HYRIX.audio.manifest) || 'assets/audio/manifest.json';
    if (typeof fetch !== 'function') return;
    try {
      fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
        if (m && m.vo && m.sample && m.music) {
          // Only swap before the music elements exist, so playing audio is never interrupted.
          if (!music[0]) manifest = m;
          else { manifest.vo = m.vo; manifest.sample = m.sample; }
        }
      }).catch(noop);
    } catch (e) {}
  }

  /* ---------- public API ---------- */
  function init() {
    if (inited) return;
    inited = true;
    loadManifest();
    // The stored preference is only remembered; sound never auto-starts without a click.
  }

  function enable() {
    if (on) return;
    on = true;
    store(true);
    var a = musicEls();
    if (a) {
      clearTimeout(loopTimer);
      var cur = music[musicIdx];
      var other = music[1 - musicIdx];
      if (other) { fade(other, 0, 0); safePause(other); }
      musicTarget = (vo || sample) ? DUCK_VOL : MUSIC_VOL;
      if (cur.paused) { try { cur.volume = 0; } catch (e) {} }
      safePlay(cur);
      fade(cur, musicTarget, FADE_IN_MS);
      scheduleLoop();
    }
    preloadVO();
    emit(true);
  }

  /* Create + buffer every narration line up front, so playVO() starts instantly and stays in sync with the film. */
  function preloadVO() {
    var ids = manifest.vo ? Object.keys(manifest.vo) : [];
    ids.forEach(function (id) {
      var e = manifest.vo[id];
      if (!voCache[id] && e && e.src) {
        voCache[id] = makeAudio(e.src);
        try { voCache[id].load(); } catch (x) {}
      }
    });
  }

  function disable() {
    if (!on) return;
    on = false;
    store(false);
    clearTimeout(loopTimer);
    clearTimeout(restoreTimer);
    stopSample();
    stopVO();
    music.forEach(function (m) {
      if (m && !m.paused) fade(m, 0, FADE_OUT_MS, function () { if (!on) safePause(m); });
    });
    emit(false);
  }

  function toggle() { if (on) disable(); else enable(); return on; }
  function isOn() { return on; }

  function fadeOutAndStop(a, ms) {
    if (!a) return;
    a.onended = null;
    fade(a, 0, ms, function () { safePause(a); try { a.currentTime = 0; } catch (e) {} });
  }

  function playVO(id) {
    if (!on) return;
    var entry = manifest.vo && manifest.vo[id];
    if (!entry || !entry.src) return;
    if (sample) stopSample();
    if (vo) { fadeOutAndStop(vo, VO_FADE_MS); vo = null; }
    var a = voCache[id] || (voCache[id] = makeAudio(entry.src));
    if (!a) return;
    if (a._fade) { clearInterval(a._fade); a._fade = null; }
    safePause(a);
    try { a.currentTime = 0; } catch (e) {}
    a.volume = 0;
    vo = a;
    duck();
    var finish = function () { if (vo === a) { vo = null; restore(); } };
    a.onended = finish;
    a.onerror = finish;
    safePlay(a);
    fade(a, 1, VO_IN_MS);        // the new line rises in softly
  }

  function stopVO() {
    if (!vo) return;
    fadeOutAndStop(vo, VO_FADE_MS);
    vo = null;
    restore();
  }

  /* 0..1 playback position of narration line `id` (1 once it has ended), or null if it isn't playing. */
  function voProgress(id) {
    var a = voCache[id];
    if (!a || !on) return null;
    if (a.ended) return 1;
    var d = isFinite(a.duration) && a.duration > 0 ? a.duration : voDuration(id);
    if (a.paused || !d) return null;
    return Math.max(0, Math.min(1, a.currentTime / d));
  }

  function voDuration(id) {
    var e = manifest.vo && manifest.vo[id];
    return e && typeof e.dur === 'number' ? e.dur : null;
  }

  function playSample(onLine, onEnd) {
    if (!on) enable();
    stopSample();
    stopVO();
    var lines = manifest.sample || [];
    var s = {
      lines: lines,
      i: -1,
      timer: null,
      cur: null,
      onLine: typeof onLine === 'function' ? onLine : noop,
      onEnd: typeof onEnd === 'function' ? onEnd : noop
    };
    sample = s;
    duck();

    function next() {
      if (sample !== s) return;
      s.i++;
      if (s.i >= lines.length) {
        sample = null;
        restore();
        try { s.onEnd(); } catch (e) {}
        return;
      }
      var line = lines[s.i];
      var a = makeAudio(line.src);
      s.cur = a;
      var advanced = false;
      var go = function () {
        if (advanced || sample !== s) return;
        advanced = true;
        clearTimeout(s.timer);
        s.timer = setTimeout(next, SAMPLE_GAP_MS);
      };
      try { s.onLine(s.i, line); } catch (e) {}
      if (a) {
        a.volume = 1;
        a.onended = go;
        a.onerror = go;
        safePlay(a);
      }
      // Safety net: missing or blocked file still advances after the line's length.
      s.timer = setTimeout(go, ((line.dur || 3) + 1.5) * 1000);
    }
    next();
  }

  function stopSample() {
    if (!sample) return;
    var s = sample;
    sample = null;
    clearTimeout(s.timer);
    if (s.cur) fadeOutAndStop(s.cur, VO_FADE_MS);
    restore();
  }

  window.Sound = {
    init: init,
    enable: enable,
    disable: disable,
    toggle: toggle,
    isOn: isOn,
    playVO: playVO,
    stopVO: stopVO,
    playSample: playSample,
    stopSample: stopSample,
    voDuration: voDuration,
    voProgress: voProgress,
    /* Stored preference ('on' | 'off' | null) so the UI can hint at it; never starts audio by itself. */
    preference: stored
  };
})();
