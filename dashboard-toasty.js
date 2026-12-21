/* Toasty in MyToast: a chat panel that answers how to use the platform.
   dashboard.js opens it (the top bar button and "Întreabă-l pe Toasty" under Unelte) and passes `ask`, which
   posts the conversation to /api/dash?action=toasty. What Toasty knows: content/mytoast-guide.md plus an
   inventory read from the code (api/_lib/mytoast-toasty.js). The conversation stays in this tab (sessionStorage).
   Links in replies: #page opens the page in MyToast (and closes the panel), /admin/... and https:// open as links. */
(function () {
  'use strict';
  var KEY = 'tm-toasty-chat', MAX_KEEP = 30;
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var load = function () { try { var v = JSON.parse(sessionStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  var save = function (list) { try { sessionStorage.setItem(KEY, JSON.stringify(list.slice(-MAX_KEEP))); } catch (e) { /* memory only */ } };
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/></svg>';

  // A safe subset of Markdown: paragraphs, - and 1. lists, **bold**, *italic*, `code`, [text](link)
  var okHref = function (h) { return /^#[\w/-]{1,60}$/.test(h) || /^\/(admin\/[\w-]+|mytoast|blog|contact|galerie|despre-noi)([?#][^\s"'<>]*)?$/.test(h) || /^https:\/\/[^\s"'<>]+$/.test(h); };
  function inline(t) {
    return esc(t)
      .replace(/\[([^\]]{1,120})\]\(([^)\s]{1,300})\)/g, function (m, txt, href) {
        href = href.replace(/&amp;/g, '&');
        if (!okHref(href)) return txt;
        var ext = /^https:/.test(href) || /^\/admin\//.test(href);
        return '<a href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : ' data-ty-go') + '>' + txt + '</a>';
      })
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }
  function md(text) {
    var out = [], list = null;
    var close = function () { if (list) { out.push('</' + list + '>'); list = null; } };
    String(text || '').replace(/\r/g, '').split('\n').forEach(function (line) {
      var ul = line.match(/^\s*[-*•]\s+(.*)$/), ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (ul || ol) {
        var kind = ul ? 'ul' : 'ol';
        if (list !== kind) { close(); out.push('<' + kind + '>'); list = kind; }
        out.push('<li>' + inline((ul || ol)[1]) + '</li>');
      } else if (!line.trim()) close();
      else { close(); out.push('<p>' + inline(line.replace(/^#{1,4}\s+/, '')) + '</p>'); }
    });
    close();
    return out.join('');
  }

  var el = null, opts = null, busy = false, lastFocus = null;
  function suggestions() {
    var o = opts || {}, off = o.role === 'admin' || o.role === 'ofiter';
    var s = ['Cum iau un rol la ședință?', 'Cum declar un discurs care lipsește?', 'Cum cer validarea unui proiect Pathways?', 'Cum răspund la un eveniment din calendar?'];
    if (off) s = ['Cum adaug un eveniment în calendar?', 'Ce găsesc în MyToast-ul funcției mele?'].concat(s.slice(0, 2));
    if (o.pos === 'vpe' || o.role === 'admin') s.unshift('Cum aprob cererile de roluri?');
    return s.slice(0, 4);
  }
  function draw() {
    var list = load(), box = el.querySelector('.ty-log');
    box.innerHTML = (list.length ? '' :
      '<div class="ty-hello"><span class="ty-av" aria-hidden="true">' + ICON + '</span><b>Salut' + (opts && opts.name ? '<span data-no-tr>, ' + esc(String(opts.name).split(' ')[0]) + '</span>' : '') + '!</b>' +
      '<p>Sunt Toasty. Te ajut să folosești MyToast: unde găsești ceva, ce apeși și cine are voie. Întreabă-mă orice.</p>' +
      '<div class="ty-sugg">' + suggestions().map(function (q) { return '<button type="button" class="ty-chip" data-ty-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div></div>') +
      list.map(function (m) {
        return '<div class="ty-msg ' + (m.role === 'user' ? 'me' : 'ty') + (m.err ? ' ty-err' : '') + '" data-no-tr>' + (m.role === 'user' ? '<p>' + esc(m.content) + '</p>' : md(m.content)) + '</div>';
      }).join('') +
      (busy ? '<div class="ty-msg ty ty-wait" aria-label="Toasty scrie"><i></i><i></i><i></i></div>' : '');
    el.querySelector('.ty-new').hidden = !list.length;
    box.scrollTop = box.scrollHeight;
  }
  function send(text) {
    text = String(text || '').trim();
    if (!text || busy || !opts) return;
    var list = load(); list.push({ role: 'user', content: text.slice(0, 2000) }); save(list);
    busy = true; draw();
    opts.ask(list.filter(function (m) { return !m.err; }).slice(-16)).then(function (r) {
      var l = load(); l.push({ role: 'assistant', content: r.reply }); save(l);
    }, function (e) {
      var l = load(); l.push({ role: 'assistant', err: 1, content: (e && e.message) || 'Ceva n-a mers. Mai încearcă o dată.' }); save(l);
    }).then(function () { busy = false; if (el && !el.hidden) { draw(); el.querySelector('textarea').focus(); } });
  }
  function build() {
    el = document.createElement('div');
    el.className = 'ty-panel'; el.id = 'ty-panel'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Toasty');
    el.innerHTML = '<div class="ty-card">' +
      '<header class="ty-head"><span class="ty-av" aria-hidden="true">' + ICON + '</span><span class="grow"><b>Toasty</b><small>Te ajut cu MyToast</small></span>' +
      '<button type="button" class="btn btn-ghost btn-xs ty-new" title="Conversație nouă">Conversație nouă</button>' +
      '<button type="button" class="btn btn-ghost btn-xs ico-btn ty-x" aria-label="Închide" title="Închide">✕</button></header>' +
      '<div class="ty-log" aria-live="polite"></div>' +
      '<form class="ty-form"><textarea class="in" rows="1" maxlength="2000" placeholder="Întreabă ceva despre MyToast" aria-label="Întrebarea ta"></textarea>' +
      '<button class="btn btn-gold ty-send" aria-label="Trimite" title="Trimite"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>' +
      '<p class="ty-note">Toasty poate greși. Pentru ce nu știe, întreabă VPE sau adminul.</p></div>';
    document.body.appendChild(el);
    var ta = el.querySelector('textarea');
    var grow = function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; };
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); el.querySelector('.ty-form').requestSubmit(); } });
    el.querySelector('.ty-form').addEventListener('submit', function (e) { e.preventDefault(); var v = ta.value; ta.value = ''; grow(); send(v); });
    el.querySelector('.ty-x').addEventListener('click', close);
    el.querySelector('.ty-new').addEventListener('click', function () { save([]); draw(); ta.focus(); });
    el.addEventListener('click', function (e) {
      if (e.target === el) return close();
      var q = e.target.closest('[data-ty-q]'); if (q) return send(q.getAttribute('data-ty-q'));
      var a = e.target.closest('a[data-ty-go]');
      if (a && (window.matchMedia('(max-width: 900px)').matches)) close();   // on phones the panel covers the page it opens
    });
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  }
  function open(o) {
    opts = o || opts;
    if (!el) build();
    lastFocus = document.activeElement;
    el.hidden = false; draw();
    requestAnimationFrame(function () { el.classList.add('open'); el.querySelector('textarea').focus(); });
  }
  function close() {
    if (!el || el.hidden) return;
    el.classList.remove('open');
    setTimeout(function () { if (!el.classList.contains('open')) el.hidden = true; }, 200);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  window.MyToastToasty = { open: open, close: close, icon: ICON, md: md, isOpen: function () { return !!el && !el.hidden; } };
})();
