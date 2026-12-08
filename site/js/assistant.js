/* "Ask HYRIX" website assistant (chat widget). Talks to POST /api/chat (Claude on the server; no keys in the
   browser). The server can email the visitor, hand off to the team, or ask us to open a form on the page.
   Plain script; exposes window.Assistant = { open, close }. */
(function () {
  'use strict';
  var H = window.HYRIX || {};
  var doc = document, root, panel, list, input, sendBtn, busy = false;
  var KEY = 'hyrix-chat';
  var history = load();
  var SUGGEST = ['How does HYRIX work?', 'Which plan fits a recruitment agency?', 'How are voice screens counted?', 'Can I try it for free?', 'Email me a pricing summary'];

  function load() { try { var h = JSON.parse(sessionStorage.getItem(KEY) || '[]'); return Array.isArray(h) ? h.slice(-30) : []; } catch (e) { return []; } }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-30))); } catch (e) { /* private mode */ } }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  /* tiny, safe markdown: **bold**, - bullet lists, line breaks */
  function md(text) {
    var out = [], inList = false;
    esc(text).split('\n').forEach(function (ln) {
      var li = /^\s*[-•*]\s+(.*)$/.exec(ln);
      if (li) { if (!inList) { out.push('<ul>'); inList = true; } out.push('<li>' + li[1] + '</li>'); return; }
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(ln.trim() ? '<p>' + ln + '</p>' : '');
    });
    if (inList) out.push('</ul>');
    return out.join('').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  }

  function build() {
    if (root) return;
    root = doc.createElement('div');
    root.className = 'ax';
    root.innerHTML =
      '<button type="button" class="ax-launch" aria-expanded="false" aria-controls="ax-panel">' +
        '<span class="ax-av"><img src="assets/brand/avatar-ai.png" alt="" width="32" height="32"></span>' +
        '<span class="ax-launch-t">Ask HYRIX</span><span class="ax-dot" aria-hidden="true"></span></button>' +
      '<section class="ax-panel" id="ax-panel" role="dialog" aria-label="HYRIX assistant" hidden>' +
        '<header class="ax-head"><span class="ax-av lg"><img src="assets/brand/avatar-ai.png" alt="" width="40" height="40"></span>' +
          '<div class="ax-ht"><p class="ax-name">HYRIX Assistant <i class="ax-live" aria-hidden="true"></i></p><p class="ax-sub">Product, pricing &amp; getting started</p></div>' +
          '<button type="button" class="ax-x" aria-label="Close assistant"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header>' +
        '<div class="ax-list" role="log" aria-live="polite"></div>' +
        '<div class="ax-sugg"></div>' +
        '<form class="ax-form"><textarea rows="1" placeholder="Ask anything about HYRIX…" aria-label="Your message" maxlength="2000"></textarea>' +
          '<button type="submit" class="ax-send" aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12h13M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>' +
        '<p class="ax-note">AI assistant · it can make mistakes · we only email you when you ask</p>' +
      '</section>';
    doc.body.appendChild(root);
    panel = root.querySelector('.ax-panel'); list = root.querySelector('.ax-list');
    input = root.querySelector('textarea'); sendBtn = root.querySelector('.ax-send');
    root.querySelector('.ax-launch').addEventListener('click', function () { if (panel.hidden) open(); else close(); });
    root.querySelector('.ax-x').addEventListener('click', close);
    root.querySelector('.ax-form').addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } });
    input.addEventListener('input', grow);
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    renderAll();
  }
  function grow() { input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; }

  function bubble(role, html, cls) {
    var d = doc.createElement('div');
    d.className = 'ax-msg ' + role + (cls ? ' ' + cls : '');
    d.innerHTML = html;
    list.appendChild(d);
    list.scrollTop = list.scrollHeight;
    return d;
  }
  function notice(a) {
    var txt = a.type === 'emailed' ? '✉︎ Answer emailed to ' + esc(a.to)
      : a.type === 'handoff' ? '↗ Passed to the HYRIX team. They’ll reply to ' + esc(a.to)
      : a.type === 'open_form' ? '⤢ Opened the ' + esc(a.form === 'plan' ? (a.plan || '') + ' plan' : a.form === 'trial' ? 'free trial' : 'talk to sales') + ' form' : '';
    if (txt) bubble('sys', txt);
  }
  function renderAll() {
    list.innerHTML = '';
    bubble('bot', md('Hi! I’m the HYRIX assistant. Ask me anything about how HYRIX works, plans and pricing, or voice screens. I can also **email you an answer** or **connect you with the team**.'));
    history.forEach(function (m) {
      if (m.role === 'note') { notice(m.action); return; }
      bubble(m.role === 'user' ? 'me' : 'bot', m.role === 'user' ? '<p>' + esc(m.content) + '</p>' : md(m.content));
    });
    suggestions();
  }
  function suggestions() {
    var box = root.querySelector('.ax-sugg');
    var show = !history.some(function (m) { return m.role === 'user'; });
    box.innerHTML = show ? SUGGEST.map(function (s) { return '<button type="button">' + esc(s) + '</button>'; }).join('') : '';
    box.hidden = !show;
    Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { send(b.textContent); }); });
  }

  function send(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    busy = true; sendBtn.disabled = true;
    input.value = ''; grow();
    history.push({ role: 'user', content: text }); save();
    bubble('me', '<p>' + esc(text) + '</p>');
    suggestions();
    var typing = bubble('bot', '<span class="ax-typing"><i></i><i></i><i></i></span>', 'pending');
    var convo = history.filter(function (m) { return m.role === 'user' || m.role === 'assistant'; });
    var endpoint = (H.assistant && H.assistant.endpoint) || '/api/chat';
    fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: convo }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); })
      .then(function (res) {
        typing.remove();
        if (res.status === 200 && res.body && res.body.reply) {
          history.push({ role: 'assistant', content: res.body.reply });
          bubble('bot', md(res.body.reply));
          (res.body.actions || []).forEach(function (a) {
            history.push({ role: 'note', action: a }); notice(a);
            if (a.type === 'open_form' && window.Leads) setTimeout(function () { close(); window.Leads.open(a.form, a.plan || undefined); }, 900);
          });
          save();
        } else {
          var msg = res.status === 503 || res.status === 404 || res.status === 501 || res.status === 405
            ? 'The assistant isn’t switched on yet. Meanwhile, the **Start free trial** and **Talk to sales** buttons on this page work.'
            : res.status === 429 ? 'That’s a lot of questions at once. Please try again in a minute.'
            : 'Sorry, something went wrong on my side. Please try again.';
          bubble('bot', md(msg), 'err');
          history.pop(); save();   // let them resend
        }
      })
      .catch(function () { typing.remove(); bubble('bot', md('I can’t reach the server right now. Please check your connection and try again.'), 'err'); history.pop(); save(); })
      .then(function () { busy = false; sendBtn.disabled = false; input.focus({ preventScroll: true }); });
  }

  function open() {
    build();
    try { if (window.HyrixEngine && window.HyrixEngine.auto && window.HyrixEngine.auto.on) window.HyrixEngine.pause(); } catch (e) { /* ignore */ }
    panel.hidden = false;
    root.classList.add('is-open');
    root.querySelector('.ax-launch').setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { root.classList.add('in'); list.scrollTop = list.scrollHeight; input.focus({ preventScroll: true }); });
  }
  function close() {
    if (!root || panel.hidden) return;
    root.classList.remove('in', 'is-open');
    root.querySelector('.ax-launch').setAttribute('aria-expanded', 'false');
    setTimeout(function () { panel.hidden = true; }, 260);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', build); else build();
  window.Assistant = { open: open, close: close };
})();
