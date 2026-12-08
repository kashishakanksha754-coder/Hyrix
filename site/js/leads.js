/* HYRIX on-site CTA flows: free trial, plan sign-up (Starter/Growth), talk to sales.
   Any element with data-action="trial" | "plan" | "sales" (and data-plan="starter" etc.) opens the matching form.
   Submissions go to HYRIX.leads.endpoint (JSON POST) or HYRIX.leads.email (pre-filled email). If neither is set,
   the form says so honestly instead of pretending to submit. Plain script; exposes window.Leads = { open, close }. */
(function () {
  'use strict';
  var H = window.HYRIX || {};
  var doc = document, modal, panel, lastFocus = null, state = { action: null, plan: null, billing: 'monthly' };

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function brand() { return H.brand || 'HYRIX'; }
  function planById(id) { return (H.plans || []).filter(function (p) { return p.id === id; })[0] || null; }
  function loginUrl() { return H.url ? H.url('login') : '#'; }

  var SIZE = ['Just me', '2–10', '11–50', '51–200', '201–1,000', '1,000+'];
  var VOLUME = ['1–5 hires / month', '6–20 hires / month', '21–50 hires / month', '50+ hires / month'];

  function field(name, label, type, opts) {
    opts = opts || {};
    var req = opts.required ? ' required' : '';
    var id = 'lf-' + name;
    var input;
    if (type === 'select') {
      input = '<select id="' + id + '" name="' + name + '"' + req + '><option value="">Select…</option>' +
        opts.options.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select>';
    } else if (type === 'textarea') {
      input = '<textarea id="' + id + '" name="' + name + '" rows="3" placeholder="' + esc(opts.placeholder || '') + '"></textarea>';
    } else {
      input = '<input id="' + id + '" name="' + name + '" type="' + type + '"' + req + (opts.value != null ? ' value="' + esc(opts.value) + '"' : '') +
        (opts.min != null ? ' min="' + opts.min + '"' : '') + ' placeholder="' + esc(opts.placeholder || '') + '" autocomplete="' + (opts.ac || 'off') + '">';
    }
    return '<label class="lf' + (opts.wide ? ' wide' : '') + '" for="' + id + '"><span>' + esc(label) + (opts.required ? '' : ' <i>(optional)</i>') + '</span>' + input + '<em class="lf-err" aria-live="polite"></em></label>';
  }

  function limitsList(p) {
    return '<ul class="lm-limits">' + (p.limits || []).map(function (l) { return '<li><b>' + esc(l[0]) + '</b> ' + esc(l[1]) + '</li>'; }).join('') + '</ul>';
  }

  function render() {
    var a = state.action, p = state.plan ? planById(state.plan) : null, head = '', body = '', submit = '';
    if (a === 'trial') {
      p = planById('free');
      head = '<p class="lm-eyebrow">' + esc((p && p.for) || 'Try before buying') + '</p><h2 class="lm-title hx-h" id="lm-title">Start your free <em class="hx-acc">trial.</em></h2>' +
        '<div class="lm-price"><div class="lm-bill lm-bill-static" aria-label="Trial details"><span class="on">14-day free trial</span><span>No card <i>needed</i></span></div>' +
          '<p class="lm-amount"><b>' + esc((p && p.price) || '$0') + '</b><span>' + esc((p && p.per) || '/ 14 days') + '</span></p>' +
          '<p class="lm-billnote">Your workspace is ready in minutes. Upgrade to Starter or Growth any time.</p></div>' +
        (p ? limitsList(p) : '');
      body = field('name', 'Full name', 'text', { required: true, ac: 'name', placeholder: 'Aanya Sharma' }) +
        field('email', 'Work email', 'email', { required: true, ac: 'email', placeholder: 'you@company.com' }) +
        field('company', 'Company', 'text', { required: true, ac: 'organization' }) +
        field('size', 'Team size', 'select', { options: SIZE }) +
        field('volume', 'How much do you hire?', 'select', { options: VOLUME, wide: true });
      submit = 'Start free trial';
    } else if (a === 'plan' && p) {
      var annual = state.billing === 'annual';
      head = '<p class="lm-eyebrow">' + esc(p.for || '') + '</p><h2 class="lm-title hx-h" id="lm-title">Get started with <em class="hx-acc">' + esc(p.name) + '.</em></h2>' +
        '<div class="lm-price"><div class="lm-bill" role="radiogroup" aria-label="Billing">' +
          '<button type="button" role="radio" aria-checked="' + (!annual) + '" data-bill="monthly"' + (annual ? '' : ' class="on"') + '>Monthly</button>' +
          '<button type="button" role="radio" aria-checked="' + annual + '" data-bill="annual"' + (annual ? ' class="on"' : '') + '>Annual <i>save ~15%</i></button></div>' +
          '<p class="lm-amount"><b>' + esc(p.price) + '</b><span>' + esc(p.per || '') + '</span></p>' +
          '<p class="lm-billnote">' + (annual ? 'Billed annually at about 15% off the monthly price. We confirm the exact amount before you pay.' : 'Billed monthly. Switch to annual any time.') + '</p></div>' +
        limitsList(p);
      body = field('name', 'Full name', 'text', { required: true, ac: 'name' }) +
        field('email', 'Work email', 'email', { required: true, ac: 'email', placeholder: 'you@company.com' }) +
        field('company', 'Company', 'text', { required: true, ac: 'organization' }) +
        field('seats', 'Seats needed', 'number', { value: (p.limits && p.limits[0] && /^\d+$/.test(p.limits[0][0])) ? p.limits[0][0] : '', min: 1 });
      submit = 'Continue with ' + p.name;
    } else {
      a = state.action = 'sales';
      var ent = planById('enterprise');
      head = '<p class="lm-eyebrow">Enterprise &amp; growing teams</p><h2 class="lm-title hx-h" id="lm-title">Talk to our <em class="hx-acc">team.</em></h2>' +
        '<p class="lm-sub">Tell us about your hiring and we’ll set up a walkthrough of ' + esc(brand()) + ' on your roles.' +
        (ent ? ' Enterprise starts ' + esc((ent.pre ? ent.pre.toLowerCase() + ' ' : '') + ent.price + ent.per) + ', annual contract.' : '') + '</p>';
      body = field('name', 'Full name', 'text', { required: true, ac: 'name' }) +
        field('email', 'Work email', 'email', { required: true, ac: 'email', placeholder: 'you@company.com' }) +
        field('company', 'Company', 'text', { required: true, ac: 'organization' }) +
        field('size', 'Company size', 'select', { options: SIZE }) +
        field('volume', 'Hiring volume', 'select', { options: VOLUME, wide: true }) +
        field('message', 'Anything we should know?', 'textarea', { placeholder: 'Roles, locations, current tools…', wide: true });
      submit = 'Request a call';
    }
    panel.innerHTML =
      '<button type="button" class="lm-close" aria-label="Close" data-lm-close><svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>' +
      '<div class="lm-grid"><div class="lm-head">' + head + '</div>' +
      '<form class="lm-form" novalidate>' + body +
        '<p class="lm-status" role="status" aria-live="polite"></p>' +
        '<button type="submit" class="btn btn-primary btn-lg lm-submit">' + esc(submit) + '</button>' +
        '<p class="lm-foot">Already have an account? <a href="' + esc(loginUrl()) + '">Sign in</a></p>' +
      '</form></div>';
    var f = panel.querySelector('.lm-form');
    f.addEventListener('submit', onSubmit);
    panel.querySelectorAll('[data-bill]').forEach(function (b) {
      b.addEventListener('click', function () { var keep = snapshot(); state.billing = b.getAttribute('data-bill'); render(); restore(keep); });
    });
  }
  function snapshot() { var o = {}; panel.querySelectorAll('input,select,textarea').forEach(function (n) { o[n.name] = n.value; }); return o; }
  function restore(o) { panel.querySelectorAll('input,select,textarea').forEach(function (n) { if (o[n.name] != null) n.value = o[n.name]; }); }

  function validate(f) {
    var ok = true;
    f.querySelectorAll('.lf').forEach(function (l) {
      var n = l.querySelector('input,select,textarea'), e = l.querySelector('.lf-err'), msg = '';
      if (n.required && !n.value.trim()) msg = 'Required';
      else if (n.type === 'email' && n.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(n.value.trim())) msg = 'Enter a valid email';
      l.classList.toggle('bad', !!msg); e.textContent = msg;
      if (msg && ok) { ok = false; n.focus(); }
    });
    return ok;
  }

  function onSubmit(ev) {
    ev.preventDefault();
    var f = ev.target, st = f.querySelector('.lm-status'), btn = f.querySelector('.lm-submit');
    if (!validate(f)) return;
    var data = snapshot();
    var payload = {
      type: state.action, plan: state.action === 'trial' ? 'free' : (state.action === 'sales' ? 'enterprise' : state.plan),
      billing: state.action === 'plan' ? state.billing : null, name: data.name, email: data.email, company: data.company,
      seats: data.seats || null, teamSize: data.size || null, hiringVolume: data.volume || null, message: data.message || null,
      page: location.href, submittedAt: new Date().toISOString()
    };
    var L = H.leads || {};
    if (L.endpoint) {
      btn.disabled = true; st.textContent = 'Sending…';
      fetch(L.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) {
          if (r.ok) { success(payload, false); return; }
          btn.disabled = false; st.classList.add('err');
          st.textContent = (r.status === 503 || r.status === 404 || r.status === 501 || r.status === 405)
            ? 'Online sign-up isn’t switched on yet, so this wasn’t sent. Please check back soon.'
            : (r.status === 400 ? 'Please check your details and try again.' : 'Something went wrong sending this. Please try again.');
        })
        .catch(function () { btn.disabled = false; st.textContent = 'Something went wrong sending this. Please try again.'; st.classList.add('err'); });
    } else if (L.email) {
      var subj = { trial: 'Free trial request', plan: 'Plan sign-up: ' + payload.plan + ' (' + payload.billing + ')', sales: 'Talk to sales' }[state.action] + ' · ' + payload.company;
      var lines = Object.keys(payload).filter(function (k) { return payload[k] != null && k !== 'page'; }).map(function (k) { return k + ': ' + payload[k]; });
      window.location.href = 'mailto:' + L.email + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(lines.join('\n'));
      success(payload, true);
    } else {
      st.classList.add('err');
      st.textContent = 'Online sign-up isn’t switched on yet, so this wasn’t sent. Please check back soon.';
      if (window.console) console.warn('[leads] Set HYRIX.leads.endpoint or HYRIX.leads.email in js/config.js to make the forms live.', payload);
    }
  }

  function success(p, viaEmail) {
    var first = String(p.name || '').trim().split(/\s+/)[0] || 'there';
    var msg = viaEmail
      ? 'Your email app opened with your details filled in. Just press send and our team will take it from there.'
      : { trial: 'We’ll email ' + p.email + ' to set up your 14-day trial workspace.', plan: 'We’ll email ' + p.email + ' to set up your ' + (planById(p.plan) || {}).name + ' plan (' + p.billing + ' billing).', sales: 'Our team will reach out at ' + p.email + ' to find a time.' }[p.type];
    panel.querySelector('.lm-form').innerHTML =
      '<div class="lm-done"><span class="lm-tick" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '<h3 class="hx-h">Thanks, <em class="hx-acc">' + esc(first) + '.</em></h3><p>' + esc(msg) + '</p>' +
      '<button type="button" class="btn btn-secondary" data-lm-close>Back to the site</button></div>';
  }

  function open(action, plan) {
    build();
    state.action = action; state.plan = plan || null; state.billing = 'monthly';
    render();
    lastFocus = doc.activeElement;
    modal.hidden = false;
    doc.documentElement.classList.add('lm-open');
    requestAnimationFrame(function () { modal.classList.add('in'); var first = panel.querySelector('input,select,textarea'); if (first) first.focus({ preventScroll: true }); });
  }
  function close() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('in');
    doc.documentElement.classList.remove('lm-open');
    setTimeout(function () { modal.hidden = true; }, 320);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  function build() {
    if (modal) return;
    modal = doc.createElement('div');
    modal.className = 'lead-modal'; modal.hidden = true;
    modal.innerHTML = '<div class="lm-scrim" data-lm-close></div><div class="lm-panel" role="dialog" aria-modal="true" aria-labelledby="lm-title"></div>';
    doc.body.appendChild(modal);
    panel = modal.querySelector('.lm-panel');
    modal.addEventListener('click', function (e) { if (e.target.closest('[data-lm-close]')) close(); });
    doc.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') { // keep focus inside the dialog
        var f = panel.querySelectorAll('button,a,input,select,textarea'); if (!f.length) return;
        var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
  }

  doc.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-action]');
    if (!t) return;
    var act = t.getAttribute('data-action');
    if (act !== 'trial' && act !== 'plan' && act !== 'sales') return;
    e.preventDefault();
    try { if (window.HyrixEngine && window.HyrixEngine.pause && window.HyrixEngine.auto && window.HyrixEngine.auto.on) window.HyrixEngine.pause(); } catch (x) { /* ignore */ }
    open(act, t.getAttribute('data-plan'));
  });

  window.Leads = { open: open, close: close };
})();
