/* Intro "hiring pipeline" visual: no text, just product moments. Candidates (avatar tokens) travel a rail through six
   stations: résumé scan + score ring → voice call → assessment → interview → expert approval → signed offer.
   Some drop off on the way, one gets the offer, then the loop restarts. Hover a station to replay its moment.
   The whole piece is authored at 1000px and scaled to fit. Stops itself once the intro gate closes. */
(function () {
  'use strict';
  var doc = document, host = doc.querySelector('[data-flow]');
  if (!host) return;
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var AV = function (hue) {
    return '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="hsl(' + hue + ' 70% 62%)"/><circle cx="16" cy="13" r="5.2" fill="rgba(255,255,255,.92)"/><path d="M6.5 27c1.6-5.2 5.4-7.6 9.5-7.6s7.9 2.4 9.5 7.6" fill="rgba(255,255,255,.92)"/></svg>';
  };
  var ST = [
    /* 1 résumé: document lines + scan bar + score ring */
    '<div class="fc doc"><span class="fc-av">' + AV(258) + '</span><i class="ln l1"></i><i class="ln l2"></i><i class="ln l3"></i><i class="ln l4"></i><span class="scan"></span>' +
      '<svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="14" class="rg-bg"/><circle cx="18" cy="18" r="14" class="rg-fg"/></svg></div>',
    /* 2 voice call: handset + live waveform */
    '<div class="fc call"><span class="ph"><svg viewBox="0 0 24 24"><path d="M6.6 3.5h2.6l1.5 4-2 1.3a11 11 0 0 0 6.5 6.5l1.3-2 4 1.5v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" fill="currentColor"/></svg></span>' +
      '<span class="wv"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></div>',
    /* 3 assessment: code window typing + shield check */
    '<div class="fc code"><span class="dots"><i></i><i></i><i></i></span><i class="cl c1"></i><i class="cl c2"></i><i class="cl c3"></i>' +
      '<span class="shield"><svg viewBox="0 0 24 24"><path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z" fill="currentColor"/><path d="M8.6 12.2l2.3 2.3 4.6-4.8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>',
    /* 4 interview: AI and candidate taking turns */
    '<div class="fc chat"><span class="bb ai"><span class="orb"></span><i></i><i></i></span><span class="bb me"><i></i><i></i><span class="mav">' + AV(20) + '</span></span></div>',
    /* 5 expert review: reviewer + approval stamp */
    '<div class="fc rev"><span class="rav">' + AV(160) + '</span><i class="ln r1"></i><i class="ln r2"></i>' +
      '<span class="stamp"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>',
    /* 6 offer: letter + signature drawing itself + seal */
    '<div class="fc offer"><i class="ln o1"></i><i class="ln o2"></i>' +
      '<svg class="sig" viewBox="0 0 120 34"><path d="M4 24c8-14 13-17 15-11s-4 14 1 12 7-15 11-14 1 12 5 11 6-9 10-8-1 8 3 8 6-6 9-6 3 5 7 5 8-3 12-6c3-2 6-2 9 0" /></svg>' +
      '<span class="seal"><svg viewBox="0 0 24 24"><path d="M12 2l2.4 2.1 3.2-.4 1 3 2.9 1.5-.8 3.1 1.5 2.8-2.6 1.9-.3 3.2-3.2.3-2 2.5-2.7-1.6-2.7 1.6-2-2.5-3.2-.3-.3-3.2L1.9 15l1.5-2.8-.8-3.1 2.9-1.5 1-3 3.2.4z" fill="currentColor"/><path d="M8.5 12.3l2.4 2.4 4.6-4.9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>'
  ];
  var HUES = [258, 20, 160, 330, 200];
  var SURVIVE = [5, 3, 2, 2, 1, 1];   // tokens still in the running after each station

  host.innerHTML = '<div class="flw"><div class="flw-stage">' +
    '<div class="flw-rail"><i class="flw-prog"></i></div>' +
    '<div class="flw-sts">' + ST.map(function (c, i) { return '<div class="flw-st" data-i="' + i + '">' + c + '<span class="flw-node"></span></div>'; }).join('') + '</div>' +
    '<div class="flw-toks">' + HUES.map(function (h) { return '<span class="flw-tok">' + AV(h) + '</span>'; }).join('') + '</div>' +
    '</div></div>';

  var flw = host.querySelector('.flw'), stage = host.querySelector('.flw-stage');
  var sts = host.querySelectorAll('.flw-st'), toks = host.querySelectorAll('.flw-tok'), prog = host.querySelector('.flw-prog');
  var xs = [], timers = [], stopped = false;

  function fit() {   // authored at 1000px; scale to the space available
    var w = host.clientWidth || 1000;
    // fit the width, and never take more than ~17% of the screen height (short laptops)
    var s = Math.min(1, w / 1000, (window.innerHeight * 0.17) / 150);
    stage.style.left = Math.max(0, (w - 1000 * s) / 2) + 'px';
    stage.style.transform = 'scale(' + s.toFixed(4) + ')';
    host.style.height = Math.round(150 * s) + 'px';
    xs = Array.prototype.map.call(sts, function (st) { return st.offsetLeft + st.offsetWidth / 2; });
  }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearAll() { timers.forEach(clearTimeout); timers = []; }
  function place(tok, x, k) { tok.style.transform = 'translate(' + (x - 13 - k * 9) + 'px, 0)'; }

  function cycle() {
    if (stopped) return;
    clearAll();
    flw.classList.remove('done');
    Array.prototype.forEach.call(sts, function (s) { s.classList.remove('live', 'win'); });
    prog.style.width = '0px';
    Array.prototype.forEach.call(toks, function (t, k) { t.className = 'flw-tok'; place(t, -30, k); });
    var alive = Array.prototype.slice.call(toks);
    later(function () { flw.classList.add('run'); }, 50);
    for (var i = 0; i < 6; i++) (function (i) {
      later(function () {
        alive.forEach(function (t, k) { place(t, xs[i], k); });
        prog.style.width = xs[i] + 'px';
        sts[i].classList.add('live');
      }, 400 + i * 1150);
      later(function () {
        var keep = SURVIVE[i];
        alive.slice(keep).forEach(function (t) { t.classList.add('out'); t.style.transform += ' translateY(22px)'; });
        alive = alive.slice(0, keep);
        if (i === 5) { sts[5].classList.add('win'); alive.forEach(function (t) { t.classList.add('hired'); }); }
      }, 400 + i * 1150 + 650);
    })(i);
    later(function () { flw.classList.add('done'); }, 400 + 6 * 1150 + 1700);
    later(cycle, 400 + 6 * 1150 + 2400);
  }

  /* hover a station: replay its moment */
  Array.prototype.forEach.call(sts, function (st) {
    st.addEventListener('pointerenter', function () { st.classList.remove('hov'); void st.offsetWidth; st.classList.add('hov'); });
    st.addEventListener('pointerleave', function () { st.classList.remove('hov'); });
  });
  /* gentle 3D tilt toward the pointer */
  var gate = doc.getElementById('gate');
  var floats = doc.querySelectorAll('.ig-fl');
  function tilt(e) {
    var r = host.getBoundingClientRect();
    var dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
    flw.style.setProperty('--rx', (-dy * 6).toFixed(2) + 'deg'); flw.style.setProperty('--ry', (dx * 8).toFixed(2) + 'deg');
    // floating hero chips: parallax by depth (nearer = moves more)
    var mx = (e.clientX / window.innerWidth - 0.5), my = (e.clientY / window.innerHeight - 0.5);
    Array.prototype.forEach.call(floats, function (f) {
      var d = parseFloat(f.getAttribute('data-depth')) || 0.5;
      f.style.setProperty('--px', (-mx * 46 * d).toFixed(1) + 'px'); f.style.setProperty('--py', (-my * 34 * d).toFixed(1) + 'px');
    });
  }
  if (gate && !reduced) gate.addEventListener('pointermove', tilt, { passive: true });

  fit();
  window.addEventListener('resize', fit);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fit);
  if (reduced) { Array.prototype.forEach.call(sts, function (s) { s.classList.add('live'); }); sts[5].classList.add('win'); }
  else cycle();

  /* stop everything once the intro gate is gone */
  var mo = new MutationObserver(function () {
    if (gate && (gate.hidden || gate.style.display === 'none')) {
      stopped = true; clearAll(); mo.disconnect();
      if (gate) gate.removeEventListener('pointermove', tilt);
      window.removeEventListener('resize', fit);
    }
  });
  if (gate) mo.observe(gate, { attributes: true, attributeFilter: ['hidden', 'style'] });
})();
