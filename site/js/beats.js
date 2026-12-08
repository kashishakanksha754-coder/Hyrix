/* beats.js: code-drawn product UI layered over the film, plus the finale.
   Exposes window.Beats = { init(el), update(state), initFinale(el) }.
   No own animation loop: main.js calls Beats.update(state) every frame.
   All demo data is illustrative and labelled "Sample". */
(function () {
  'use strict';

  var H = window.HYRIX || {};
  var MOBILE_BP = 760;

  /* ---------- helpers ---------- */
  function brand() { return H.brand || 'HYRIXAI'; }
  function T(s) { return H.t ? H.t(s) : String(s).replace(/\{brand\}/g, brand()); }
  function url(k) { return H.url ? H.url(k) : '#'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
  function num(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* Cached DOM writers: touch the DOM only when the value changes. */
  function setText(el, v) { if (el && el._tv !== v) { el._tv = v; el.textContent = v; } }
  function setStyle(el, prop, v) {
    if (!el) return;
    var k = '_s_' + prop;
    if (el[k] !== v) { el[k] = v; el.style.setProperty(prop, v); }
  }
  function setClass(el, cls, on) {
    if (!el) return;
    var k = '_c_' + cls;
    if (el[k] !== on) { el[k] = on; el.classList.toggle(cls, on); }
  }

  function bandOf(score) { return score >= 80 ? 'Strong' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Low'; }

  /* SVG match ring. setRing(svgEl, 0..1) drives it. */
  function ring(size, sw, cls) {
    var r = (size - sw) / 2, c = 2 * Math.PI * r, h = size / 2;
    return '<svg class="ring ' + (cls || '') + '" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" aria-hidden="true" focusable="false">' +
      '<circle class="ring-track" cx="' + h + '" cy="' + h + '" r="' + r + '" stroke-width="' + sw + '"/>' +
      '<circle class="ring-fill" cx="' + h + '" cy="' + h + '" r="' + r + '" stroke-width="' + sw + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + c.toFixed(2) + '" data-c="' + c.toFixed(2) + '" transform="rotate(-90 ' + h + ' ' + h + ')"/>' +
      '</svg>';
  }
  function setRing(svg, frac) {
    if (!svg) return;
    var f = svg._fill || (svg._fill = svg.querySelector('.ring-fill'));
    var c = parseFloat(f.getAttribute('data-c'));
    var v = (c * (1 - clamp(frac, 0, 1))).toFixed(1);
    if (f._dv !== v) { f._dv = v; f.setAttribute('stroke-dashoffset', v); }
  }

  var TAG = '<span class="bt-tag">Sample</span>';
  var CHECK = '<svg class="ic-check" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 8.5l3 3 6-7"/></svg>';

  /* ---------- beat builders ---------- */
  var B = {};

  B.problem = {
    html: function () {
      return '' +
        '<div class="slot slot-tl">' +
          '<p class="eyebrow bt-eyebrow" data-at="0" style="transition-delay:.05s">01 · The pile</p>' +
          '<p class="bt-display" data-at="0" style="transition-delay:.18s"><em class="hx-acc" data-live-clock>11:48 PM.</em></p>' +
          '<p class="bt-lead" data-at="0" style="transition-delay:.38s">1,000 applications. One open role. One recruiter.</p>' +
          '<div class="bt-chip glass card" data-at="0" data-m-at="0" style="transition-delay:.55s">' +
            '<span class="pulse-dot coral" aria-hidden="true"></span>' +
            '<span class="chip-label">Unread résumés</span>' +
            '<b class="chip-num tnum" data-ref="unread">0</b>' + TAG +
          '</div>' +
        '</div>';
    },
    tick: function (t, r) {
      // counts up on its own right after the visitor enters (alive before any scroll), and stays scroll-linked after
      var gated = document.documentElement.classList.contains('gated');
      if (gated) { this._t0 = null; }
      else if (this._t0 == null) { this._t0 = performance.now() + 600; }
      var timed = this._t0 == null ? 0 : seg((performance.now() - this._t0) / 2600, 0, 1);
      setText(r.unread, num(1000 * easeOut(Math.max(seg(t, 0.15, 0.75), timed))));
    }
  };

  B.read = {
    html: function () {
      var gates = (H.funnel && H.funnel.gates) || [];
      var g = '';
      var x0 = gates.length ? gates[0].x : 0, span = gates.length ? gates[gates.length - 1].x - x0 : 1;
      gates.forEach(function (gate, i) {
        if (i > 0) {
          // stepper rule between gate i-1 and i; one violet->coral ramp spans the whole funnel
          var px = gates[i - 1].x, w = gate.x - px;
          var bs = span / w * 100, bp = span - w > 0 ? (px - x0) / (span - w) * 100 : 0;
          g += '<i class="gate-link" style="left:' + (px * 100) + '%;width:' + (w * 100) + '%;background-size:' + bs.toFixed(1) + '% 100%;background-position:' + bp.toFixed(1) + '% 0"></i>';
        }
        g += '<div class="gate" style="left:' + (gate.x * 100) + '%" data-ref="gate' + i + '">' +
               '<span class="gate-step tnum">' + (i < 9 ? '0' : '') + (i + 1) + '</span>' +
               '<span class="gate-name">' + esc(gate.label) + '</span>' +
               '<span class="gate-num tnum" data-ref="gnum' + i + '">–</span>' +
             '</div>';
      });
      var total = (H.funnel && H.funnel.total) || 1000;
      var last = gates.length ? gates[gates.length - 1].survivors : 10;
      return '' +
        '<div class="slot slot-tl">' +
          '<p class="bt-h hx-h" data-at="0.04">Every résumé, <em class="hx-acc">read.</em></p>' +
          '<p class="bt-sub" data-at="0.3">Scored 0–100 against the role, and it shows its working.</p>' +
        '</div>' +
        '<div class="gates" data-at="0.3" aria-hidden="true">' + g + '</div>' +
        '<div class="slot slot-bl">' +
          '<div class="bt-chip glass card hint" data-at="0.4">' +
            '<span class="pulse-dot violet" aria-hidden="true"></span><span>Tap any light to see why it moved</span>' +
          '</div>' +
        '</div>' +
        '<div class="slot slot-br">' +
          '<div class="bt-chip glass card summary" data-at="0.3">' +
            '<span><b class="tnum">' + num(total) + '</b> in <span class="arrow" aria-hidden="true">→</span> <b class="tnum coral-t">' + num(last) + '</b> shortlisted</span>' +
            '<span class="bt-tag wide">' + esc((H.funnel && H.funnel.illustrativeNote) || 'Illustrative scenario') + '</span>' +
          '</div>' +
        '</div>';
    },
    tick: function (t, r) {
      var gates = (H.funnel && H.funnel.gates) || [];
      var total = (H.funnel && H.funnel.total) || 1000;
      gates.forEach(function (gate, i) {
        var a = 0.25 + i * 0.11;
        var prev = i === 0 ? total : gates[i - 1].survivors;
        var k = seg(t, a, a + 0.1);
        var active = t >= a;
        setText(r['gnum' + i], active ? num(prev + (gate.survivors - prev) * easeOut(k)) : '–');
        setClass(r['gate' + i], 'active', active);
        setClass(r['gate' + i], 'final', i === gates.length - 1 && k >= 1);
      });
    }
  };

  var PRESCREEN_LINES = [
    { who: 'ai', text: 'Hi Aanya, I’m {brand}, an AI assistant calling about the Senior Backend Engineer role.', a: 0.08, b: 0.24 },
    { who: 'c',  text: 'Hi! Yes, go ahead.', a: 0.27, b: 0.32 },
    { who: 'ai', text: 'The role is three days a week in our Bengaluru office. Does that work for you?', a: 0.35, b: 0.52 },
    { who: 'c',  text: 'Yes, that works for me.', a: 0.55, b: 0.61 }
  ];

  B.prescreen = {
    html: function () {
      var bars = '';
      for (var i = 0; i < 28; i++) bars += '<i style="--i:' + i + '"></i>';
      var lines = PRESCREEN_LINES.map(function (l, i) {
        var txt = T(l.text);
        return '<div class="tl-line ' + (l.who === 'ai' ? 'ai' : 'cand') + '" data-ref="ln' + i + '">' +
          '<span class="who">' + (l.who === 'ai' ? esc(brand()) : 'Aanya') + '</span>' +
          '<span class="say"><span class="typed" data-ref="ty' + i + '"></span><span class="rest" aria-hidden="true" data-ref="rs' + i + '">' + esc(txt) + '</span></span>' +
        '</div>';
      }).join('');
      return '' +
        '<div class="slot slot-l">' +
          '<div class="card glass call" data-at="0.03" data-m-out="0.62">' +
            '<div class="card-h"><span class="live-dot" aria-hidden="true"></span><span class="card-title">AI pre-screen · Live</span>' + TAG + '</div>' +
            '<div class="wave" aria-hidden="true" data-ref="wave">' + bars + '</div>' +
            '<div class="transcript">' + lines + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="slot slot-r">' +
          '<div class="card glass mini-score m-hide" data-at="0.15">' +
            ring(44, 4, 'band-strong') .replace('<svg', '<svg data-ref="ring"') +
            '<div class="ms-txt"><span class="ms-name">Aanya Sharma</span><span class="ms-sub"><b class="tnum" data-ref="score">0</b> <span class="band-t strong">Strong</span> · match score</span></div>' +
            TAG +
          '</div>' +
          '<div class="card glass ko" data-at="0.2" data-m-at="0.62">' +
            '<div class="card-h"><span class="card-title">Knock-out checks</span>' + TAG + '</div>' +
            '<ul class="checks">' +
              '<li data-at="0.4" data-m-at="0.66">' + CHECK + 'Right to work</li>' +
              '<li data-at="0.5" data-m-at="0.7">' + CHECK + 'Min. 3 years’ experience</li>' +
              '<li data-at="0.62" data-m-at="0.74">' + CHECK + 'Office 3 days/week</li>' +
            '</ul>' +
            '<div class="noted" data-at="0.72" data-m-at="0.78">' +
              '<span class="k">Noted</span>' +
              '<div class="noted-row"><span>Notice period</span><b>30 days</b></div>' +
              '<div class="noted-row"><span>Salary</span><b>Within budget</b></div>' +
            '</div>' +
            '<p class="card-foot" data-at="0.8" data-m-at="0.82">Up to 8 minutes · transcript, recording and score.</p>' +
          '</div>' +
        '</div>';
    },
    tick: function (t, r, st) {
      PRESCREEN_LINES.forEach(function (l, i) {
        var full = T(l.text);
        var k = seg(t, l.a, l.b);
        var n = Math.round(full.length * k);
        setText(r['ty' + i], full.slice(0, n));
        setText(r['rs' + i], full.slice(n));
        setClass(r['ln' + i], 'on', k > 0);
        setClass(r['ln' + i], 'typing', k > 0 && k < 1);
      });
      var f = easeOut(seg(t, 0.15, 0.5));
      setRing(r.ring, f * 0.87);
      setText(r.score, String(Math.round(87 * f)));
      setClass(r.wave, 'anim', !st.reduced && t > 0.03 && t < 0.97);
    }
  };

  var CODE = [
    'def dedupe(events):',
    '    seen = set()',
    '    for e in events:',
    '        if e.id in seen:',
    '            continue',
    '        seen.add(e.id)',
    '        yield e'
  ];

  B.assess = {
    html: function () {
      var dots = '';
      for (var i = 0; i < 12; i++) dots += '<i class="' + (i < 6 ? 'done' : i === 6 ? 'cur' : '') + '"></i>';
      var code = CODE.map(function (ln, i) {
        return '<div class="code-ln"><span class="ln">' + (i + 1) + '</span><span class="code-tx"><span data-ref="cd' + i + '"></span><span class="rest" aria-hidden="true" data-ref="cr' + i + '">' + esc(ln) + '</span></span></div>';
      }).join('');
      var chips = ['Tab switches', 'Copy-paste (blocked)', 'Full screen', 'Face presence', 'Multiple faces', 'Phone', 'Audio', 'Screen share'];
      return '' +
        '<div class="slot slot-l">' +
          '<div class="card glass test" data-at="0.03" data-m-out="0.45">' +
            '<div class="card-h"><span class="card-title">Assessment · Question 7 of 12 · Coding</span>' + TAG + '</div>' +
            '<div class="test-meta">' +
              '<div class="dots" aria-label="Question 7 of 12">' + dots + '</div>' +
              '<div class="timer"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="9" r="5.5"/><path d="M8 6.5V9l1.6 1.2M6.5 2h3"/></svg><span class="tnum" data-ref="timer">24:00</span></div>' +
            '</div>' +
            '<div class="code m-hide" aria-hidden="true">' + code + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="slot slot-r">' +
          '<div class="card glass integ" data-at="0.18" data-m-at="0.45">' +
            '<div class="card-h"><span class="card-title">Integrity</span>' + TAG + '</div>' +
            '<div class="integ-score"><b class="tnum" data-ref="integ">100</b><span>/ 100</span></div>' +
            '<div class="event" data-at="0.5"><span class="tnum">02:14</span><span>Tab switch · logged</span><b class="tnum">−10</b></div>' +
            '<p class="k">Monitored</p>' +
            '<div class="chips">' + chips.map(function (c, i) {
              return '<span class="mchip' + (i === 0 ? '" data-ref="tabchip' : '') + '">' + esc(c) + '</span>';
            }).join('') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="slot slot-bc">' +
          '<p class="bt-note glass card" data-at="0.66" data-m-at="0.72"><span class="pulse-dot coral" aria-hidden="true"></span>Borderline score? A person reviews it. Nothing is rejected automatically.</p>' +
        '</div>';
    },
    tick: function (t, r) {
      var secs = Math.round(24 * 60 - 180 * t);
      var m = Math.floor(secs / 60), s = secs % 60;
      setText(r.timer, (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s);
      var total = CODE.join('').length, typed = Math.round(total * seg(t, 0.1, 0.8));
      CODE.forEach(function (ln, i) {
        var n = clamp(typed, 0, ln.length); typed -= ln.length;
        setText(r['cd' + i], ln.slice(0, n));
        setText(r['cr' + i], ln.slice(n));
      });
      setText(r.integ, String(Math.round(100 - 10 * easeOut(seg(t, 0.5, 0.56)))));
      setClass(r.tabchip, 'hit', t >= 0.5);
    }
  };

  /* Overall evaluation: weights from the BRD; sub-scores are illustrative. */
  var EVAL = [
    { k: 'Résumé', w: 15, s: 87 },
    { k: 'Pre-screen', w: 20, s: 86 },
    { k: 'Assessment', w: 25, s: 90 },
    { k: 'Interview', w: 40, s: 78 }
  ];

  B.interview = {
    html: function () {
      var segs = EVAL.map(function (e, i) {
        return '<div class="ev-seg s' + i + '" style="flex:' + e.w + '"><div class="ev-fill" data-ref="ev' + i + '"></div></div>';
      }).join('');
      var legend = EVAL.map(function (e, i) {
        return '<span class="ev-k" style="flex:' + e.w + '"><i class="s' + i + '"></i>' + esc(e.k) + ' <b>' + e.w + '%</b></span>';
      }).join('');
      return '' +
        '<div class="slot slot-l">' +
          '<div class="card glass iv" data-at="0.03" data-m-out="0.45">' +
            '<div class="card-h"><span class="mic" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><rect x="5.5" y="1.5" width="5" height="8" rx="2.5"/><path d="M3 8a5 5 0 0 0 10 0M8 13v2"/></svg></span><span class="card-title">AI interview · Technical · up to 30 min</span>' + TAG + '</div>' +
            '<div class="iv-sec" data-at="0.1"><p class="k green-t">Strengths</p><ul class="bul"><li>Clear system-design thinking</li><li>Owns trade-offs</li></ul></div>' +
            '<div class="iv-sec" data-at="0.2"><p class="k amber-t">Concerns</p><ul class="bul amber"><li>Limited Kubernetes depth</li></ul></div>' +
            '<div class="iv-sec" data-at="0.3"><p class="k">Keywords matched</p><div class="chips"><span class="mchip v">Kafka</span><span class="mchip v">PostgreSQL</span><span class="mchip v">Idempotency</span></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="slot slot-r">' +
          '<div class="card glass expert" data-at="0.45">' +
            '<div class="card-h"><span class="card-title">Expert review</span>' + TAG + '</div>' +
            '<div class="person"><span class="avatar coral-bg" aria-hidden="true">PR</span><span><b>Priya R.</b><span class="muted">Staff Engineer</span></span></div>' +
            '<div class="verdict"><span class="k">Verdict</span><span class="pill coral">Suitable</span></div>' +
            '<div class="chips"><span class="mchip">Strong interview</span><span class="mchip">Skills match</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="slot slot-bc">' +
          '<div class="card glass evalc" data-at="0.65">' +
            '<div class="card-h"><span class="card-title">Overall evaluation</span>' + TAG +
              '<span class="ev-score"><b class="tnum" data-ref="evs">0</b><span class="band-t strong" data-ref="evb">Strong</span></span></div>' +
            '<div class="ev-bar" aria-hidden="true">' + segs + '</div>' +
            '<div class="ev-legend">' + legend + '</div>' +
          '</div>' +
        '</div>';
    },
    tick: function (t, r) {
      var k = easeOut(seg(t, 0.67, 0.9));
      var score = 0;
      EVAL.forEach(function (e, i) {
        var part = seg(k, i / EVAL.length, (i + 1) / EVAL.length);
        setStyle(r['ev' + i], 'transform', 'scaleX(' + (part * e.s / 100).toFixed(3) + ')');
        score += part * e.s * e.w / 100;
      });
      setText(r.evs, String(Math.round(score)));
      setClass(r.evb, 'on', k >= 0.999);
    }
  };

  var SHORTLIST = [
    { n: 'Aanya Sharma', i: 'AS', s: 84, st: 'Offer signed', cls: 'coral' },
    { n: 'Rahul Mehta', i: 'RM', s: 81, st: 'Interview', cls: 'violet' },
    { n: 'Sara Khan', i: 'SK', s: 78, st: 'Expert review', cls: 'violet' }
  ];

  B.offer = {
    html: function () {
      var rows = SHORTLIST.map(function (p, i) {
        var band = bandOf(p.s).toLowerCase();
        return '<li class="sl-row" data-at="' + (0.62 + i * 0.06).toFixed(2) + '">' +
          '<span class="avatar" aria-hidden="true">' + p.i + '</span>' +
          '<span class="sl-name">' + esc(p.n) + '</span>' +
          '<span class="sl-score">' + ring(26, 3, 'band-' + band).replace('<svg', '<svg data-ref="sr' + i + '"') + '<b class="tnum">' + p.s + '</b></span>' +
          '<span class="pill sm ' + p.cls + '">' + esc(p.st) + '</span>' +
        '</li>';
      }).join('');
      return '' +
        '<div class="slot slot-l">' +
          '<div class="card glass offer" data-at="0.03" data-m-out="0.55">' +
            '<div class="card-h"><span class="card-title">Offer · Senior Backend Engineer</span>' + TAG + '</div>' +
            '<p class="salary"><b class="tnum">₹42,00,000</b><span>/ year</span></p>' +
            '<dl class="facts"><div><dt>Joining</dt><dd>6 Jan 2027</dd></div><div><dt>Offer expires</dt><dd>in 7 days</dd></div></dl>' +
            '<div class="sig"><span class="k">Signature</span>' +
              '<div class="sig-field"><span class="sig-name"><span data-ref="sig"></span><span class="caret" data-ref="caret" aria-hidden="true"></span></span></div>' +
            '</div>' +
            '<div class="sig-foot"><span class="muted">Signed by typed name</span><span class="pill coral" data-at="0.4">Signed ✓</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="slot slot-r">' +
          '<div class="card glass morning" data-at="0.55">' +
            '<div class="card-h"><span class="card-title">This morning</span>' + TAG + '</div>' +
            '<p class="bt-display sm"><em class="hx-acc">9:02 AM</em></p>' +
            '<p class="m-lead">Your shortlist is ready.</p>' +
            '<ul class="shortlist">' + rows + '</ul>' +
            '<p class="card-foot" data-at="0.82"><span class="coral-t">✓</span> Every automated decision, on the audit trail.</p>' +
          '</div>' +
        '</div>';
    },
    tick: function (t, r) {
      var name = 'Aanya Sharma';
      var k = seg(t, 0.1, 0.35);
      setText(r.sig, name.slice(0, Math.round(name.length * k)));
      setClass(r.caret, 'on', k > 0 && k < 1);
      SHORTLIST.forEach(function (p, i) {
        var a = 0.62 + i * 0.06;
        setRing(r['sr' + i], easeOut(seg(t, a, a + 0.12)) * p.s / 100);
      });
    }
  };

  /* ---------- runtime ---------- */
  var root = null, beats = [], pick = null, lastPickAt = 0;

  function collectRefs(el) {
    var refs = {};
    el.querySelectorAll('[data-ref]').forEach(function (n) { refs[n.getAttribute('data-ref')] = n; });
    return refs;
  }

  /* The opening time stamp is the visitor's real local time ("4:27 PM."), ticking over on the minute. */
  function startLiveClock() {
    var nodes = root.querySelectorAll('[data-live-clock]');
    if (!nodes.length) return;
    var fmt = function (d) {
      var h = d.getHours(), m = d.getMinutes(), ap = h < 12 ? 'AM' : 'PM';
      h = h % 12 || 12;
      return h + ':' + (m < 10 ? '0' : '') + m + ' ' + ap + '.';
    };
    var tick = function () {
      var d = new Date(), txt = fmt(d);
      for (var i = 0; i < nodes.length; i++) if (nodes[i].textContent !== txt) nodes[i].textContent = txt;
      setTimeout(tick, (60 - d.getSeconds()) * 1000 - d.getMilliseconds() + 30); // next minute boundary
    };
    tick();
  }

  function init(el) {
    root = el;
    if (!root) return;
    root.classList.add('beats-root');
    root.innerHTML = '';
    var list = H.beats || [];
    beats = list.map(function (b, idx) {
      var def = B[b.id];
      var c = document.createElement('div');
      c.className = 'beat';
      c.setAttribute('data-beat', b.id);
      c.setAttribute('aria-hidden', 'true');
      c.innerHTML = def ? def.html() : '';
      root.appendChild(c);
      var reveals = Array.prototype.slice.call(c.querySelectorAll('[data-at]')).map(function (n) {
        // stagger children marked .st, or list items
        Array.prototype.forEach.call(n.children, function (ch, i) { ch.style.setProperty('--i', i); });
        return {
          el: n,
          at: parseFloat(n.getAttribute('data-at')),
          out: n.hasAttribute('data-out') ? parseFloat(n.getAttribute('data-out')) : 2,
          mat: n.hasAttribute('data-m-at') ? parseFloat(n.getAttribute('data-m-at')) : null,
          mout: n.hasAttribute('data-m-out') ? parseFloat(n.getAttribute('data-m-out')) : null
        };
      });
      return { id: b.id, idx: idx, el: c, def: def, reveals: reveals, refs: collectRefs(c), live: false };
    });
    buildPick();
  }

  function update(state) {
    if (!root || !state) return;
    var bt = state.beatsT || [];
    var mobile = state.mobile != null ? state.mobile : window.innerWidth < MOBILE_BP;
    setClass(root, 'is-mobile', !!mobile);
    setClass(root, 'is-reduced', !!state.reduced);
    for (var i = 0; i < beats.length; i++) {
      var b = beats[i];
      var t = bt[i] || 0;
      // the opening beat is already on screen at the very top of the page (no empty first frame)
      var opening = i === 0 && state.index <= 0 && t < 1;
      var gated = document.documentElement.classList.contains('gated');
      var live = (t > 0 || opening) && t < 1;
      var op = live ? (opening ? 1 - seg(t, 0.92, 1) : Math.min(seg(t, 0, 0.08), 1 - seg(t, 0.92, 1))) : 0;
      if (opening && gated) t = -1;   // hold the entrance until the intro gate opens, so it animates in
      setStyle(b.el, '--bo', op.toFixed(3));
      if (live !== b.live) {
        b.live = live;
        setClass(b.el, 'live', live);
        b.el.setAttribute('aria-hidden', live ? 'false' : 'true');
      }
      // Only do work for visible beats, plus one pass when leaving so state is final.
      if (!live && b._settled === t) continue;
      b._settled = live ? null : t;
      for (var j = 0; j < b.reveals.length; j++) {
        var rv = b.reveals[j];
        var at = mobile && rv.mat != null ? rv.mat : rv.at;
        var out = mobile && rv.mout != null ? rv.mout : rv.out;
        setClass(rv.el, 'on', t >= at && t < out);
      }
      if (b.def && b.def.tick) b.def.tick(t, b.refs, state);
    }
    if (pick && pick.open) {
      var readIdx = indexOf('read');
      var rt = readIdx >= 0 ? (bt[readIdx] || 0) : 0;
      if (!(rt > 0 && rt < 1)) closePick();
    }
  }

  function indexOf(id) {
    for (var i = 0; i < beats.length; i++) if (beats[i].id === id) return i;
    return -1;
  }

  /* ---------- pick card ("why did this light move") ---------- */
  var FACTORS = [
    ['skills', 'Skills', 40], ['title', 'Title & meaning', 20], ['experience', 'Experience', 15],
    ['location', 'Location', 10], ['education', 'Education', 10], ['recency', 'Recency', 5]
  ];
  var STATUS = {
    'advanced': { cls: 'violet', txt: 'Advanced to the next stage' },
    'not-advanced': { cls: 'muted', txt: 'Not advanced' },
    'human-review': { cls: 'amber', txt: 'Held for human review', sub: 'A person reviews borderline results' },
    'shortlisted': { cls: 'coral', txt: 'Shortlisted' }
  };

  function buildPick() {
    var el = document.createElement('div');
    el.className = 'card glass pick';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Why this applicant moved');
    el.hidden = true;
    el.innerHTML =
      '<div class="card-h"><span class="card-title" data-p="label"></span>' + TAG +
        '<button type="button" class="pick-x" aria-label="Close">' +
        '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>' +
      '<div class="pick-top">' + ring(64, 5, '').replace('<svg', '<svg data-p="ring"') +
        '<div class="pick-score"><b class="tnum" data-p="score"></b><span class="band-t" data-p="band"></span><span class="muted">Match score · 0–100</span></div>' +
      '</div>' +
      '<div class="pick-bars" data-p="bars"></div>' +
      '<div class="pick-row"><span class="muted">Reached</span><b data-p="reached"></b></div>' +
      '<div class="pick-status" data-p="status"></div>' +
      '<p class="card-foot"><span class="coral-t">✓</span> Logged to audit trail</p>';
    root.appendChild(el);
    var p = { el: el, open: false, parts: {} };
    el.querySelectorAll('[data-p]').forEach(function (n) { p.parts[n.getAttribute('data-p')] = n; });
    el.querySelector('.pick-x').addEventListener('click', function (e) { e.stopPropagation(); closePick(); });
    el.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    el.addEventListener('click', function (e) { e.stopPropagation(); });
    pick = p;

    window.addEventListener('hyrix:pick', function (e) { openPick(e.detail || {}); });
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pick.open) closePick(); });
    document.addEventListener('pointerdown', function () {
      if (!pick.open || performance.now() - lastPickAt < 350) return;
      closePick();
    });
  }

  function norm(v) { v = +v || 0; return v <= 1 ? v * 100 : v; }

  function openPick(d) {
    if (!pick) return;
    lastPickAt = performance.now();
    var P = pick.parts;
    var score = Math.round(+d.score || 0);
    var band = d.band || bandOf(score);
    var bcls = 'band-' + String(band).toLowerCase();
    P.label.textContent = d.label || ('Applicant ' + (d.id || ''));
    P.score.textContent = score;
    P.band.textContent = band;
    P.band.className = 'band-t ' + String(band).toLowerCase();
    P.ring.setAttribute('class', 'ring ' + bcls);
    var br = d.breakdown || {};
    P.bars.innerHTML = FACTORS.map(function (f) {
      var v = Math.round(norm(br[f[0]]));
      return '<div class="pbar"><span class="pbar-k">' + f[1] + ' <span class="muted">' + f[2] + '%</span></span>' +
        '<span class="pbar-v tnum">' + v + '</span>' +
        '<span class="pbar-track"><span class="pbar-fill ' + bcls + '" style="--v:' + (v / 100) + '"></span></span></div>';
    }).join('');
    P.reached.textContent = d.reached || '–';
    var s = STATUS[d.status] || STATUS['not-advanced'];
    P.status.innerHTML = '<span class="pill sm ' + s.cls + '">' + esc(s.txt) + '</span>' + (s.sub ? '<span class="muted">' + esc(s.sub) + '</span>' : '');

    var el = pick.el;
    el.hidden = false;
    el.classList.remove('on');
    setRing(P.ring, 0);
    position(el, d);
    // next frame: animate in
    requestAnimationFrame(function () {
      el.classList.add('on');
      setRing(P.ring, score / 100);
    });
    pick.open = true;
  }

  function position(el, d) {
    var rr = root.getBoundingClientRect();
    var W = rr.width, Hh = rr.height;
    var x = (d.x != null ? d.x : W / 2) - rr.left;
    var y = (d.y != null ? d.y : Hh / 2) - rr.top;
    var m = 16, gap = 22;
    var w = el.offsetWidth, h = el.offsetHeight;
    var left, top;
    if (W < MOBILE_BP) {
      left = (W - w) / 2;
      // put it in the half away from the tap
      top = y > Hh / 2 ? Math.max(m + 56, y - gap - h) : Math.min(Hh - h - m, y + gap);
    } else {
      left = x + gap;
      if (left + w > W - m) left = x - gap - w;
      top = y - h / 2;
    }
    left = clamp(left, m, Math.max(m, W - w - m));
    top = clamp(top, m, Math.max(m, Hh - h - m));
    // never cover the click point: if clamping did, move vertically out of the way
    if (x >= left - 6 && x <= left + w + 6 && y >= top - 6 && y <= top + h + 6) {
      top = (y > Hh / 2) ? y - gap - h : y + gap;
      top = clamp(top, m, Math.max(m, Hh - h - m));
    }
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function closePick() {
    if (!pick || !pick.open) return;
    pick.open = false;
    pick.el.classList.remove('on');
    var el = pick.el;
    setTimeout(function () { if (!pick.open) el.hidden = true; }, 260);
  }

  /* ---------- finale ---------- */
  var ICONS = {
    resume: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 16h5"/>',
    call: '<path d="M6 4h3l1.6 4.2-2 1.3a10 10 0 0 0 5.9 5.9l1.3-2L20 15v3a2 2 0 0 1-2 2A15 15 0 0 1 4 6a2 2 0 0 1 2-2z"/>',
    assess: '<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
    interview: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    expert: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20a6.5 6.5 0 0 1 11-4.7"/><path d="M15 18l2 2 4-4.5"/>',
    offer: '<path d="M4 20h16"/><path d="M14.5 4.5l4 4L9 18H5v-4z"/>',
    hired: '<circle cx="12" cy="12" r="9"/><path d="M8 12.2l2.8 2.8L16 9.5"/>'
  };
  var STAGES = [
    ['Résumé', 'resume'], ['Pre-screen', 'call'], ['Assessment', 'assess'], ['Interview', 'interview'],
    ['Expert review', 'expert'], ['Offer', 'offer'], ['Hired', 'hired']
  ];

  function icon(k) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[k] + '</svg>';
  }

  /* Voice-screen calculator: 1 screen = 15 min; every call counts at least 15 min; after that, 5-minute blocks. */
  function initVoiceMeter(box) {
    if (!box) return;
    var range = box.querySelector('.vm-range'), bar = box.querySelector('[data-vm=bar]');
    var minEl = box.querySelector('[data-vm=min]'), resEl = box.querySelector('[data-vm=res]');
    var chips = box.querySelectorAll('.vm-chip');
    function charge(m) {
      var billed = m <= 15 ? 15 : Math.ceil(m / 5) * 5;
      return { billed: billed, screens: Math.floor(billed / 15), extra: billed % 15 };
    }
    function label(c) {
      var t = c.screens + (c.screens === 1 ? ' screen' : ' screens');
      return c.extra ? t + ' + ' + c.extra + ' min' : t;
    }
    function draw() {
      var m = +range.value, c = charge(m);
      minEl.textContent = m; resEl.textContent = label(c);
      range.style.setProperty('--p', ((m - 1) / 59 * 100).toFixed(2) + '%');
      var html = '', used = m, k;
      for (k = 0; k < c.screens; k++) {
        var f = Math.max(0, Math.min(1, used / 15)); used -= 15;
        html += '<span class="seg s" style="flex:3"><i style="width:' + (f * 100).toFixed(1) + '%"></i><b>Screen ' + (k + 1) + '</b></span>';
      }
      for (k = 0; k < c.extra / 5; k++) {
        var g = Math.max(0, Math.min(1, used / 5)); used -= 5;
        html += '<span class="seg b" style="flex:1"><i style="width:' + (g * 100).toFixed(1) + '%"></i><b>+5</b></span>';
      }
      bar.innerHTML = html;
      for (k = 0; k < chips.length; k++) chips[k].classList.toggle('on', +chips[k].getAttribute('data-min') === m);
    }
    range.addEventListener('input', draw);
    for (var i = 0; i < chips.length; i++) chips[i].addEventListener('click', function () { range.value = this.getAttribute('data-min'); draw(); });
    draw();
  }

  var TICKER = [
    ['violet', 'Résumé scored', '87 · Strong'], ['coral', 'Pre-screen call', 'passed · 6 min'], ['green', 'Assessment', 'integrity 100'],
    ['violet', 'AI interview', '3 strengths found'], ['coral', 'Expert review', 'Suitable'], ['green', 'Offer', 'signed'], ['violet', 'Shortlist', 'ready · 9:02 AM']
  ].map(function (t) { return '<span class="fx-tk"><i class="dot ' + t[0] + '"></i><b>' + t[1] + '</b> ' + t[2] + '</span>'; }).join('');

  /* Footer: live local time, replay + ask buttons. */
  function initFooter(el) {
    var f = el.querySelector('.fx');
    if (!f) return;
    var clock = f.querySelector('[data-fx-clock]');
    var tick = function () {
      var d = new Date(), h = d.getHours(), m = d.getMinutes();
      clock.textContent = (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM');
      setTimeout(tick, (60 - d.getSeconds()) * 1000 + 30);
    };
    tick();
    f.querySelector('[data-fx-ask]').addEventListener('click', function () { if (window.Assistant) window.Assistant.open(); });
    f.querySelector('[data-fx-replay]').addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
      setTimeout(function () { if (window.HyrixEngine && window.HyrixEngine.play) window.HyrixEngine.play(true); }, 900);
    });
  }

  function initFinale(el) {
    if (!el) return;
    el.classList.add('fin');
    var plans = H.plans || [];
    var ctaLabel = { free: 'Start free', starter: 'Choose Starter', growth: 'Choose Growth' };
    var stages = STAGES.map(function (s, i) {
      return '<li class="j-stage" style="--i:' + i + '"><span class="j-num tnum" aria-hidden="true">0' + (i + 1) + '</span><span class="j-name">' + s[0] + '</span></li>';
    }).join('');
    var cards = plans.map(function (p) {
      var ent = p.id === 'enterprise';
      var limits = (p.limits || []).map(function (l) {
        return '<li><b class="tnum">' + esc(l[0]) + '</b><span>' + esc(l[1]) + '</span></li>';
      }).join('');
      var addons = (p.addons || []).length
        ? '<div class="plan-addons"><p class="plan-k">Add-on packs</p><ul>' + p.addons.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>'
        : '<div class="plan-addons none"><p class="plan-k">Add-on packs</p><p class="plan-na">Not available on the trial</p></div>';
      return '<article class="plan' + (p.highlight ? ' hl' : '') + '">' +
        (p.tag ? '<span class="plan-tag">' + esc(p.tag) + '</span>' : '') +
        '<h3 class="plan-name">' + esc(p.name) + '</h3>' +
        '<p class="plan-for">' + esc(p.for || '') + '</p>' +
        '<p class="plan-price">' + (p.pre ? '<i>' + esc(p.pre) + '</i>' : '') + '<b>' + esc(p.price) + '</b>' + (p.per ? '<span>' + esc(p.per) + '</span>' : '') + '</p>' +
        '<p class="plan-billing">' + esc(p.billing || '') + '</p>' +
        '<ul class="plan-limits">' + limits + '</ul>' +
        addons +
        '<button type="button" class="btn ' + (p.highlight ? 'btn-primary' : 'btn-secondary') + '" data-action="' + (ent ? 'sales' : (p.id === 'free' ? 'trial' : 'plan')) + '" data-plan="' + esc(p.id) + '">' + esc(p.cta || (ent ? 'Talk to sales' : 'Choose ' + p.name)) + '</button>' +
      '</article>';
    }).join('');
    var vr = H.voiceRules || null;
    var rules = vr ? '<div class="vmeter rv" aria-labelledby="vm-h">' +
        '<span class="vm-glow" aria-hidden="true"></span>' +
        '<div class="vm-info">' +
          '<p class="eyebrow">Voice screens</p>' +
          '<h3 id="vm-h" class="vm-title hx-h">How voice screens are <em class="hx-acc">counted.</em></h3>' +
          '<p class="vm-lead">' + esc(vr.lead) + '</p>' +
          '<ol class="vm-steps">' + (vr.points || []).map(function (x, i) { return '<li><span class="vm-n tnum">0' + (i + 1) + '</span><span>' + esc(x) + '</span></li>'; }).join('') + '</ol>' +
        '</div>' +
        '<div class="vm-calc">' +
          '<div class="vm-top"><label for="vm-range" class="vm-k">Try a call length</label>' +
            '<div class="vm-presets">' + (vr.examples || []).map(function (e) { var m = parseInt(e[0], 10); return '<button type="button" class="vm-chip" data-min="' + m + '">' + m + ' min</button>'; }).join('') + '</div></div>' +
          '<p class="vm-read" aria-live="polite"><span class="vm-min"><b class="tnum" data-vm="min">38</b> min call</span><i aria-hidden="true">→</i><span class="vm-res" data-vm="res">2 screens + 10 min</span></p>' +
          '<div class="vm-bar" data-vm="bar" aria-hidden="true"></div>' +
          '<div class="vm-legend" aria-hidden="true"><span><i class="lg-s"></i>1 screen = 15 min</span><span><i class="lg-b"></i>+5 min block</span><span><i class="lg-h"></i>rounded up</span></div>' +
          '<input id="vm-range" class="vm-range" type="range" min="1" max="60" step="1" value="38" aria-describedby="vm-h">' +
          '<div class="vm-scale" aria-hidden="true"><span>1 min</span><span>15</span><span>30</span><span>45</span><span>60 min</span></div>' +
        '</div>' +
      '</div>' : '';

    el.innerHTML = '' +
      '<div class="fin-wrap">' +
        '<div class="fin-hero rv">' +
          '<p class="eyebrow">The whole journey</p>' +
          '<h2 class="fin-display hx-h"><span class="ln">One AI for the</span> <span class="hx-grad">whole hiring <em>journey.</em></span></h2>' +
          '<p class="fin-sub">Read. Call. Assess. Interview. Review. Offer. With your team in control.</p>' +
        '</div>' +
        '<ol class="journey rv" aria-label="The hiring journey">' + stages + '</ol>' +

        '<div class="hear-wrap">' +
        '<figure class="hear-av av-ai" aria-hidden="true"><span class="av-ring"><img src="assets/brand/avatar-ai.png" alt="" width="128" height="128"></span><span class="av-wave"><i></i><i></i><i></i><i></i></span><figcaption>' + esc(brand()) + ' <em>AI interviewer</em></figcaption></figure>' +
        '<figure class="hear-av av-cand" aria-hidden="true"><span class="av-ring"><img src="assets/brand/avatar-candidate.jpg" alt="" width="128" height="128"></span><span class="av-wave"><i></i><i></i><i></i><i></i></span><figcaption>Aanya <em>Candidate</em></figcaption></figure>' +
        '<section class="hear rv" aria-labelledby="hear-h">' +
          '<span class="hear-rings" aria-hidden="true"></span>' +
          '<div class="hear-player">' +
            '<button type="button" class="play" aria-label="Play the sample pre-screen call">' +
              '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z"/></svg>' +
              '<svg class="i-stop" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>' +
            '</button>' +
            '<div class="hear-txt">' +
              '<h3 id="hear-h" class="fin-h3 hx-h">Hear it <em>yourself.</em></h3>' +
              '<p class="hear-meta">Sample pre-screen call · 30 seconds</p>' +
              '<div class="hear-ctl"><button type="button" class="btn btn-secondary btn-sm stop" hidden>Stop</button><span class="hear-status" role="status" aria-live="polite"></span></div>' +
            '</div>' +
          '</div>' +
          '<div class="hear-tx" aria-live="polite"><p class="hear-empty">Press play to hear ' + esc(brand()) + ' run a short pre-screen call. The transcript follows along here.</p></div>' +
          '<p class="hear-note">Sample call, recorded for this page.</p>' +
        '</section>' +
        '</div>' +

        '<section id="pricing" class="pricing rv" aria-labelledby="pricing-h">' +
          '<div class="sec-head"><p class="eyebrow">Pricing</p>' +
          '<h2 id="pricing-h" class="fin-h2 hx-h">Simple, <em class="hx-acc">transparent</em> pricing.</h2></div>' +
          '<p class="pricing-sub">' + esc(H.pricingSub || '') + '</p>' +
          '<div class="plans">' + cards + '</div>' +
          rules +
        '</section>' +

        '<section class="final-cta rv">' +
          '<h2 class="fin-display hx-h"><span class="ln">Your next great hire is</span> <span class="hx-grad">already <em>in the pile.</em></span></h2>' +
          '<div class="cta-row"><button type="button" class="btn btn-primary btn-lg" data-action="trial">Start free trial</button><button type="button" class="btn btn-secondary btn-lg" data-action="sales">Talk to sales</button></div>' +
        '</section>' +
      '</div>' +
      '<footer class="fin-foot fx">' +
        '<div class="fx-ticker" aria-label="Sample hiring activity"><span class="fx-tk-label">Sample activity</span><div class="fx-tk-win"><div class="fx-track">' + TICKER + TICKER + '</div></div></div>' +
        '<div class="fx-in">' +
          '<div class="fx-brand">' +
            '<span class="ff-logo"><span class="brand-lockup"><img class="brand-mark on-dark" src="assets/brand/mark.png" alt="" width="36" height="34"><img class="brand-word on-dark" src="assets/brand/wordmark.png" alt="HYRIX" width="80" height="16"><img class="brand-mark on-light" src="assets/brand/mark-light.png" alt="" width="36" height="34"><img class="brand-word on-light" src="assets/brand/wordmark-light.png" alt="HYRIX" width="80" height="16"></span></span>' +
            '<p class="fx-tag">One AI for the whole hiring journey.</p>' +
            '<p class="fx-clock"><span class="fx-live" aria-hidden="true"></span>It’s <b data-fx-clock>now</b> where you are. ' + esc(brand()) + ' screens around the clock.</p>' +
            '<button type="button" class="fx-replay" data-fx-replay><span aria-hidden="true">↑</span> Watch the story again</button>' +
          '</div>' +
          '<nav class="fx-cols" aria-label="Footer">' +
            '<div class="fx-col"><p class="fx-h">Product</p><a href="#film">The story</a><a href="#pricing">Pricing</a><button type="button" class="ff-link" data-action="trial">Free trial</button></div>' +
            '<div class="fx-col"><p class="fx-h">Company</p><button type="button" class="ff-link" data-action="sales">Talk to sales</button><button type="button" class="ff-link" data-fx-ask>Ask ' + esc(brand()) + '</button><a href="' + esc(url('login')) + '">Sign in</a></div>' +
          '</nav>' +
        '</div>' +
        '<div class="fx-base"><p>© 2026 ' + esc(brand()) + '</p></div>' +
      '</footer>';

    // Scroll-in reveals and the journey line draw
    var rvs = el.querySelectorAll('.rv');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!('IntersectionObserver' in window) || reduced) {
      rvs.forEach(function (n) { n.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
      rvs.forEach(function (n) { io.observe(n); });
    }

    initSample(el.querySelector('.hear'));
    initVoiceMeter(el.querySelector('.vmeter'));
    initFooter(el);
    initChrome();
  }

  /* ---------- page chrome: nav blur after scrolling + the "Play film" side tab ---------- */
  function initChrome() {
    var nav = document.getElementById('nav');
    if (nav) {
      var scrolled = null;
      var onScroll = function () {
        var on = (window.scrollY || window.pageYOffset || 0) > 24;
        if (on !== scrolled) { scrolled = on; nav.classList.toggle('is-scrolled', on); }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    if (document.querySelector('.side-tab')) return;
    var tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'side-tab';
    tab.setAttribute('aria-label', 'Play the film');
    tab.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg><span>Play film</span>';
    tab.addEventListener('click', function () {
      var E = window.HyrixEngine;
      var film = document.getElementById('film');
      var inFinale = E && E.state ? E.state.index >= (H.beats || []).length : false;
      if (inFinale && film) {
        try { window.scrollTo({ top: film.getBoundingClientRect().top + (window.scrollY || 0), behavior: 'auto' }); } catch (e) { /* ignore */ }
      }
      if (E && E.play) E.play(true);
    });
    document.body.appendChild(tab);
  }

  function initSample(sec) {
    if (!sec) return;
    var btn = sec.querySelector('.play'), stop = sec.querySelector('.stop');
    var tx = sec.querySelector('.hear-tx'), status = sec.querySelector('.hear-status');
    var playing = false, guard = null, gotLine = false;

    function whoOf(line, i) {
      var w = (line && (line.who || line.speaker || line.role)) || (i % 2 ? 'candidate' : 'ai');
      w = String(w).toLowerCase();
      return (w === 'ai' || w === 'agent' || w === 'assistant' || w.indexOf('hyrix') >= 0) ? 'ai' : 'cand';
    }
    function setPlaying(on) {
      playing = on;
      sec.classList.toggle('playing', on);
      btn.setAttribute('aria-label', on ? 'Stop the sample call' : 'Play the sample pre-screen call');
      stop.hidden = !on;
    }
    function fail() {
      clearTimeout(guard);
      setPlaying(false);
      status.textContent = 'Audio unavailable';
      if (!tx.querySelector('.hx-line')) tx.innerHTML = '<p class="hear-empty">Audio unavailable right now.</p>';
    }
    function end() {
      clearTimeout(guard);
      if (sec.parentNode && sec.parentNode.classList) sec.parentNode.classList.remove('speak-ai', 'speak-cand');
      setPlaying(false);
      tx.querySelectorAll('.hx-line.active').forEach(function (n) { n.classList.remove('active'); });
      status.textContent = gotLine ? 'Call ended' : '';
    }
    function halt() {
      try { if (window.Sound && window.Sound.stopSample) window.Sound.stopSample(); } catch (e) { /* ignore */ }
      end();
    }
    function onLine(i, line) {
      if (!playing) return;
      gotLine = true;
      clearTimeout(guard);
      guard = setTimeout(fail, 20000); // a line should never last this long
      status.textContent = '';
      if (!tx.querySelector('.hx-line')) tx.innerHTML = '';
      tx.querySelectorAll('.hx-line.active').forEach(function (n) { n.classList.remove('active'); });
      var text = typeof line === 'string' ? line : (line && (line.text || line.line)) || '';
      var w = whoOf(line, i);
      var wrap = sec.parentNode;
      if (wrap && wrap.classList) { wrap.classList.toggle('speak-ai', w === 'ai'); wrap.classList.toggle('speak-cand', w !== 'ai'); }
      var row = document.createElement('div');
      row.className = 'hx-line active ' + w;
      row.innerHTML = '<span class="who">' + (w === 'ai' ? esc(brand()) : 'Candidate') + '</span><span class="say">' + esc(T(text)) + '</span>';
      tx.appendChild(row);
      tx.scrollTop = tx.scrollHeight;
    }

    function start() {
      var S = window.Sound;
      if (!S || typeof S.playSample !== 'function') { fail(); return; }
      gotLine = false;
      tx.innerHTML = '<p class="hear-empty">Connecting…</p>';
      status.textContent = '';
      setPlaying(true);
      guard = setTimeout(function () { if (!gotLine) { halt(); fail(); } }, 4000);
      try {
        var r = S.playSample(onLine, function () { if (playing) end(); });
        if (r && typeof r.catch === 'function') r.catch(function () { if (playing) fail(); });
      } catch (e) { fail(); }
    }

    btn.addEventListener('click', function () { if (playing) halt(); else start(); });
    stop.addEventListener('click', halt);
  }

  var _init = init;
  init = function (el) { _init(el); try { startLiveClock(); } catch (e) { /* ignore */ } };
  window.Beats = { init: init, update: update, initFinale: initFinale };
})();
