/* ENGINE test stubs: minimal Ambient / Beats / Sound, defined only if the real modules are missing. */
(function () {
  'use strict';
  // engine-test.html lives in /dev/: point film assets one level up
  if (window.HYRIX && window.HYRIX.film && /\/dev\//.test(location.pathname)) {
    ['desktop', 'mobile', 'poster', 'meta'].forEach(function (k) {
      if (window.HYRIX.film[k]) window.HYRIX.film[k] = '../' + window.HYRIX.film[k];
    });
    if (window.HYRIX.audio) window.HYRIX.audio.manifest = '../' + window.HYRIX.audio.manifest;
  }

  if (!window.Ambient) {
    var hues = [255, 265, 220, 285, 240, 20];
    window.Ambient = {
      init: function (c) { this.c = c; this.ctx = c.getContext('2d'); },
      update: function (s) {
        var c = this.c, ctx = this.ctx, w = c.clientWidth, h = c.clientHeight;
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        if (s.hasVideo) { ctx.clearRect(0, 0, w, h); return; }
        var i = Math.max(0, Math.min(5, s.index)), hue = hues[i];
        var g = ctx.createRadialGradient(w * (0.3 + 0.4 * s.t), h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
        g.addColorStop(0, 'hsl(' + hue + ',55%,26%)');
        g.addColorStop(1, '#07060d');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(244,241,255,.5)'; ctx.font = '500 14px Inter, sans-serif';
        ctx.fillText('[stub ambient] index ' + s.index + '  t ' + s.t.toFixed(2) + '  p ' + s.p.toFixed(3) + '  vtime ' + s.vtime.toFixed(2), 24, h - 24);
      }
    };
  }

  if (!window.Beats) {
    window.Beats = {
      init: function (el) { this.el = el; el.innerHTML = '<div style="position:absolute;left:5%;top:16%;font:400 44px/1.1 \'Instrument Serif\',serif;color:#f4f1ff"></div>'; this.h = el.firstChild; },
      update: function (s) { var txt = s.beat ? s.beat.label : (s.index < 0 ? 'Before the film' : 'Finale'); if (this.h.textContent !== txt) this.h.textContent = txt; },
      initFinale: function (el) {
        el.innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;text-align:center;padding:80px 24px">' +
          '<div><h2 style="font:italic 400 64px/1.1 \'Instrument Serif\',serif">One AI for the whole hiring journey.</h2>' +
          '<section id="pricing" style="margin-top:60vh;color:rgba(244,241,255,.7)">[stub pricing]</section></div></div>';
      }
    };
  }

  if (!window.Sound) {
    var on = false;
    var emit = function () { window.dispatchEvent(new CustomEvent('hyrix:sound', { detail: { on: on } })); };
    window.Sound = {
      init: function () {}, isOn: function () { return on; },
      enable: function () { on = true; emit(); }, disable: function () { on = false; emit(); },
      toggle: function () { on = !on; emit(); },
      playVO: function (id) { console.log('[stub Sound] playVO', id); }, stopVO: function () {},
      playSample: function () {}, stopSample: function () {}, voDuration: function () { return null; }
    };
  }
})();
