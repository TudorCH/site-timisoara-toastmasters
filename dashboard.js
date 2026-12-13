/* Club dashboard: sign-in, home and modules. Talks to /api/dash (and /api/members for the roster import). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var view = $('view');
  var me = null, viewAs = '', cache = {};
  var MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
  var DOW = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
  var ROLE_NAME = { admin: 'Admin', ofiter: 'Ofițer', membru: 'Membru' };
  var OFF_LABEL = { pres: 'Președinte', vpe: 'VP Educație', vpm: 'VP Membri', vppr: 'VP Relații Publice', treas: 'Trezorier', saa: 'Sergent', sec: 'Secretar', ipp: 'Președinte precedent' };

  function fmtDate(ymd, withDow) {
    var d = new Date(ymd + 'T12:00:00');
    return (withDow ? DOW[d.getDay()] + ', ' : '') + d.getDate() + ' ' + MONTHS[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
  }
  var todayYmd = function () { return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Bucharest' }); };
  var role = function () { return viewAs || (me && me.role) || 'membru'; };
  var officer = function () { return role() === 'admin' || role() === 'ofiter'; };
  var initials = function (n) { return String(n || '?').split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); };
  // Avatar content: the member's photo when there is one (member-photos.js), else the initials
  var face = function (n) { return (window.TM_PHOTOS && window.TM_PHOTOS.img(n)) || initials(n); };
  // Small round avatar + name, for lists and tables
  var who = function (n, px) {
    px = px || 22;
    return '<span class="who-chip"><span class="avatar" style="width:' + px + 'px;height:' + px + 'px;font-size:' + Math.round(px * 0.4) + 'px;border-radius:50%;overflow:hidden">' + face(n) + '</span>' + esc(n) + '</span>';
  };

  function api(action, body, query) {
    var opts = { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } };
    if (body !== undefined) { opts.method = 'POST'; opts.body = JSON.stringify(body); }
    return fetch('/api/dash?action=' + action + (query || ''), opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || 'Eroare ' + r.status); e.status = r.status; e.data = j; throw e; }
        return j;
      });
    });
  }
  var toastT = null;
  function toast(msg, bad) {
    var t = $('toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function fail(e) { toast(e.message || 'Ceva n-a mers.', true); }

  /* ── Modal ── */
  var lastFocus = null;
  function modal(title, html, onMount) {
    lastFocus = document.activeElement;
    $('modal-title').textContent = title; $('modal-body').innerHTML = html; $('modal').hidden = false;
    if (onMount) onMount($('modal-body'));
    var f = $('modal-body').querySelector('input,textarea,select,button'); if (f) f.focus();
  }
  function closeModal() { $('modal').hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal') || e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('modal').hidden) closeModal(); });

  /* ── Icons (24px, 1.75 stroke) ── */
  var P = {
    home: 'M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
    roles: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM19 8v6M22 11h-6',
    forms: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2M9 13h6M9 17h4',
    cal: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z',
    dip: 'M12 15a6 6 0 100-12 6 6 0 000 12zM8.2 13.9L7 23l5-3 5 3-1.2-9.1',
    board: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
    agenda: 'M4 6h16M4 12h16M4 18h10',
    path: 'M5 3v18M5 4h11l-2 4 2 4H5',
    users: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
    cog: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.6 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.6a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z',
    badge: 'M4 5h16v14H4zM8 10h8M8 14h5',
    word: 'M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14zM8 7h8M8 11h6',
    stats: 'M3 3v18h18M7 15l4-4 3 3 5-6',
    ext: 'M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3',
    cake: 'M20 21v-8a2 2 0 00-2-2H6a2 2 0 00-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01',
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + P[k] + '"/></svg>'; };

  /* ── Routes ── */
  var ROUTES = [
    { id: 'home', t: 'Acasă', ic: 'home', tab: 1 },
    { id: 'roluri', t: 'Înscriere la roluri', short: 'Roluri', ic: 'roles', tab: 1 },
    { id: 'formulare', t: 'Formulare roluri', short: 'Formulare', ic: 'forms', tab: 1 },
    { id: 'calendar', t: 'Calendar', ic: 'cal', tab: 1 },
    { id: 'diplome', t: 'Diplome', ic: 'dip', tab: 1 },
    { sep: 'Ofițeri', off: 1 },
    { id: 'board', t: 'Board idei', ic: 'board', off: 1 },
    { id: 'membri', t: 'Membri', ic: 'users', off: 1 },
    { id: 'setari', t: 'Setări', ic: 'cog', off: 1 },
  ];
  function renderNav(cur) {
    var nav = ROUTES.filter(function (r) { return !r.off || officer(); }).map(function (r) {
      if (r.sep) return '<div class="sep">' + r.sep + '</div>';
      return '<a href="#' + r.id + '"' + (r.id === cur ? ' aria-current="page"' : '') + '>' + svg(r.ic) + r.t + '</a>';
    }).join('');
    nav += '<div class="sep">Unelte</div>' +
      (officer() ? '<a href="/admin/agenda">' + svg('agenda') + 'Agenda maker</a>' : '') +
      '<a href="https://basecamp.toastmasters.org/" target="_blank" rel="noopener">' + svg('path') + 'Pathways Basecamp</a>';
    $('nav').innerHTML = nav;
    $('tabbar').innerHTML = ROUTES.filter(function (r) { return r.tab; }).map(function (r) {
      return '<a href="#' + r.id + '"' + (r.id === cur ? ' aria-current="page"' : '') + '>' + svg(r.ic) + '<span>' + (r.short || r.t) + '</span></a>';
    }).join('');
  }
  function route() {
    var id = (location.hash || '#home').slice(1).split('/')[0];
    var r = ROUTES.filter(function (x) { return x.id === id && (!x.off || officer()); })[0] || ROUTES[0];
    renderNav(r.id);
    $('page-title').textContent = r.t;
    document.title = r.t + ' | Dashboard Timișoara Toastmasters';
    view.innerHTML = '<div class="empty">Se încarcă…</div>';
    stopTimer();
    (VIEWS[r.id] || VIEWS.home)().catch(function (e) {
      if (e.status === 401) return showLogin();
      view.innerHTML = '<div class="card"><p class="err">' + esc(e.message) + '</p></div>';
    });
    view.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  /* ── Sign-in ── */
  function showLogin() { $('app').hidden = true; $('login').hidden = false; $('in-email').focus(); }
  function start(m) {
    me = m; $('login').hidden = true; $('app').hidden = false;
    $('who-name').textContent = m.name; $('who-role').textContent = ROLE_NAME[m.role] + (m.via === 'dev' ? ' · link dev' : m.via === 'password' ? ' · parolă board' : '');
    if (window.TM_PHOTOS) window.TM_PHOTOS.fill($('who-av'), m.name, initials(m.name)); else $('who-av').textContent = initials(m.name);
    $('env-pill').hidden = m.env === 'production';
    $('viewas').hidden = m.role !== 'admin';
    route();
  }
  $('f-email').addEventListener('submit', function (e) {
    e.preventDefault(); $('login-err').textContent = '';
    var b = e.submitter || this.querySelector('button'); b.disabled = true;
    api('code', { email: $('in-email').value.trim() }).then(function () {
      $('f-email').hidden = true; $('f-code').hidden = false;
      $('code-note').textContent = 'Dacă ' + $('in-email').value.trim() + ' e în lista clubului, ți-am trimis un cod. Verifică și folderul Spam.';
      $('in-code').focus();
    }).catch(function (er) { $('login-err').textContent = er.message; }).then(function () { b.disabled = false; });
  });
  $('f-code').addEventListener('submit', function (e) {
    e.preventDefault(); $('login-err').textContent = '';
    api('verify', { email: $('in-email').value.trim(), code: $('in-code').value }).then(function () { return api('me'); }).then(start)
      .catch(function (er) { $('login-err').textContent = er.message; });
  });
  $('b-back').addEventListener('click', function () { $('f-code').hidden = true; $('f-email').hidden = false; $('in-code').value = ''; $('in-email').focus(); });
  ['b-logout', 'b-logout2'].forEach(function (id) { $(id).addEventListener('click', function () { api('logout', {}).then(function () { location.hash = ''; location.reload(); }); }); });
  $('sel-viewas').addEventListener('change', function () { viewAs = this.value === 'admin' ? '' : this.value; route(); });

  /* ═════════ Home ═════════ */
  var VIEWS = {};
  VIEWS.home = function () {
    return api('home').then(function (h) {
      cache.home = h;
      var first = me.name.split(' ')[0];
      var next = h.meetings[0];
      var mine = [];
      h.meetings.forEach(function (m) { m.mine.forEach(function (r) { mine.push({ date: m.date, role: r }); }); });
      var tiles = [
        ['https://basecamp.toastmasters.org/', 'path', 'Pathways Basecamp', 'Proiectele tale Pathways, pe site-ul Toastmasters', 1],
        ['#roluri', 'roles', 'Înscriere la roluri', 'Iei un rol și apare direct în agendă'],
        ['#formulare', 'forms', 'Formulare roluri', 'Cronometru, Ah-counter, gramatician, vot'],
        ['#calendar', 'cal', 'Calendar', 'Ședințe, evenimente, zile de naștere'],
        ['#diplome', 'dip', 'Diplome', 'Șabloane și text generat cu AI'],
      ];
      if (officer()) tiles = tiles.concat([
        ['/admin/agenda', 'agenda', 'Agenda maker', 'Agenda ședinței, cu 5 teme vizuale'],
        ['#board', 'board', 'Board idei', h.board ? h.board.open + ' carduri deschise' : 'Idei și sarcini pentru ofițeri'],
        ['/admin/ecusoane', 'badge', 'Ecusoane', 'Ecusoane cu nume pentru ședință'],
        ['/admin/cuvant', 'word', 'Cuvântul serii', 'Alege cuvântul pentru gramatician'],
        ['#membri', 'users', 'Membri', 'Lista clubului și importul din Excel'],
      ]);
      if (role() === 'admin') tiles.push(['/admin/stats', 'stats', 'Statistici site', 'Vizite și formulare de pe site']);
      var tilesHtml = tiles.map(function (t) {
        return '<a class="tile" href="' + t[0] + '"' + (t[4] ? ' target="_blank" rel="noopener"' : '') + '><span class="ic">' + svg(t[1]) + '</span><b>' + t[2] + (t[4] ? ' ↗' : '') + '</b><small>' + t[3] + '</small></a>';
      }).join('');
      var nextHtml = next ? '<div class="card next stack">' +
        '<div class="row"><span class="pill gold">Următoarea ședință</span><span class="pill">' + (next.lang === 'en' ? 'în engleză' : 'în română') + '</span>' + (next.theme ? '<span class="pill">Tema: ' + esc(next.theme) + '</span>' : '') + '</div>' +
        '<div class="date">' + esc(fmtDate(next.date, true)) + ', 19:30</div>' +
        '<p class="muted">' + (next.open ? next.open + ' roluri libere din ' + next.slots.length : 'Toate rolurile sunt ocupate') + (next.mine.length ? ' · tu ești <b style="color:#fff">' + esc(next.mine.join(', ')) + '</b>' : '') + '</p>' +
        '<div class="row"><a class="btn btn-gold" href="#roluri">' + (next.open ? 'Ia un rol' : 'Vezi rolurile') + '</a>' + (officer() ? '<a class="btn btn-ghost" href="/admin/agenda">Deschide agenda</a>' : '') + '<a class="btn btn-ghost" href="#formulare">Formulare</a></div></div>' : '';
      var mineHtml = mine.length ? mine.map(function (x) { return '<div class="li"><div class="d"><b>' + new Date(x.date + 'T12:00').getDate() + '</b><small>' + MONTHS[new Date(x.date + 'T12:00').getMonth()].slice(0, 3) + '</small></div><div class="grow">' + esc(x.role) + '</div></div>'; }).join('')
        : '<div class="empty">Nu ai niciun rol în următoarele ședințe.<br><a href="#roluri">Alege unul</a></div>';
      var evHtml = h.events.length ? h.events.map(function (e) { return '<div class="li"><div class="d"><b>' + new Date(e.date + 'T12:00').getDate() + '</b><small>' + MONTHS[new Date(e.date + 'T12:00').getMonth()].slice(0, 3) + '</small></div><div class="grow"><b>' + esc(e.title) + '</b><div class="muted small">' + esc([e.time, e.place].filter(Boolean).join(' · ')) + '</div></div></div>'; }).join('')
        : '<div class="empty">Niciun eveniment programat.' + (officer() ? '<br><a href="#calendar">Adaugă unul</a>' : '') + '</div>';
      var bdHtml = h.birthdays.length ? h.birthdays.map(function (b) { return '<div class="li"><span class="avatar" style="width:30px;height:30px;font-size:11px;overflow:hidden">' + face(b.name) + '</span><div class="grow">' + esc(b.name) + '</div><span class="pill' + (b.days === 0 ? ' gold' : '') + '">' + (b.days === 0 ? 'azi 🎂' : b.days === 1 ? 'mâine' : fmtDate(b.date)) + '</span></div>'; }).join('')
        : '<div class="empty">Nicio zi de naștere în următoarele 30 de zile' + (h.members ? '' : '<br>(lista de membri nu e încă importată)') + '.</div>';
      var offHtml = Object.keys(OFF_LABEL).filter(function (k) { return h.officers[k]; }).map(function (k) { return '<div class="li"><span class="avatar" style="width:30px;height:30px;font-size:11px;overflow:hidden">' + face(h.officers[k]) + '</span><div class="grow">' + esc(h.officers[k]) + '<div class="muted small">' + OFF_LABEL[k] + '</div></div></div>'; }).join('');
      var rs = h.roleStats, rsList = (rs && rs.list) || [], rsMax = rsList.length ? rsList[0].roles : 1;
      var statRow = function (x, i) {
        return '<div class="li stat-row"><span class="rank">' + (i + 1) + '</span><span class="avatar" style="width:30px;height:30px;font-size:11px;border-radius:50%;overflow:hidden">' + face(x.name) + '</span>' +
          '<div class="grow"><div class="stat-top"><span>' + esc(x.name) + '</span><b>' + x.roles + '</b></div><div class="stat-bar"><i style="width:' + Math.max(4, Math.round(x.roles / rsMax * 100)) + '%"></i></div>' +
          '<div class="muted small">' + x.speeches + (x.speeches === 1 ? ' discurs' : ' discursuri') + (x.lastRole ? ' · ultimul rol ' + esc(fmtDate(x.lastRole)) : '') + '</div></div></div>';
      };
      var statsHtml = rsList.length ? rsList.slice(0, 8).map(statRow).join('') : '<div class="empty">Niciun rol în agendele salvate sau în istoricul clubului.</div>';
      var myStat = rs && rs.mine ? '<span class="muted">' + rs.mine.roles + ' făcute, ' + rs.mine.speeches + (rs.mine.speeches === 1 ? ' discurs' : ' discursuri') + '</span>' : '';
      view.innerHTML =
        '<h2 class="hello">Salut, ' + esc(first) + '!</h2><p class="muted" style="margin-bottom:18px">' + esc(fmtDate(todayYmd(), true)) + (h.me.mentor ? ' · mentorul tău: ' + esc(h.me.mentor) : '') + '</p>' +
        '<div class="home"><div class="stack" style="gap:16px">' + nextHtml + '<div class="tiles">' + tilesHtml + '</div></div>' +
        '<div class="stack" style="gap:16px"><div class="card"><h2>Rolurile mele ' + myStat + '</h2><div class="list">' + mineHtml + '</div></div>' +
        '<div class="card"><h2>Evenimente <a class="muted small" href="#calendar">calendar</a></h2><div class="list">' + evHtml + '</div></div>' +
        '<div class="card"><h2>Zile de naștere <span class="muted">30 de zile</span></h2><div class="list">' + bdHtml + '</div></div>' +
        '<div class="card"><h2>Cine a făcut cele mai multe roluri' + (rsList.length > 8 ? ' <button class="btn btn-ghost btn-xs" id="rs-all">Toți (' + rsList.length + ')</button>' : '') + '</h2><div class="list">' + statsHtml + '</div></div>' +
        '<div class="card"><h2>Comitetul clubului</h2><div class="list">' + offHtml + '</div></div></div></div>';
      if ($('rs-all')) $('rs-all').onclick = function () { modal('Roluri făcute de fiecare membru', '<div class="list">' + rsList.map(statRow).join('') + '</div>'); };
    });
  };

  /* ═════════ Role sign-up ═════════ */
  var PATHS = ['Dynamic Leadership', 'Engaging Humor', 'Motivational Strategies', 'Persuasive Influence', 'Presentation Mastery', 'Visionary Communication'];
  VIEWS.roluri = function () {
    return api('meetings').then(function (r) { cache.meetings = r.meetings; drawMeetings(r.meetings); });
  };
  function drawMeetings(ms) {
    var mk = me.name.toLowerCase();
    view.innerHTML = '<p class="muted" style="margin-bottom:14px">Rolul pe care îl iei apare imediat în agenda ședinței. Dacă nu mai poți ajunge, eliberează-l din timp.</p>' +
      '<div class="stack" style="gap:16px">' + ms.map(function (m) {
        return '<section class="card meet"><div class="meet-head"><h2>' + esc(fmtDate(m.date, true)) + '</h2><div class="row">' +
          '<span class="pill">' + (m.lang === 'en' ? 'în engleză' : 'în română') + '</span>' +
          '<span class="pill ' + (m.open ? 'gold' : 'good') + '">' + (m.open ? m.open + ' libere' : 'complet') + '</span></div></div>' +
          '<div class="slots">' + m.slots.map(function (s) {
            var mine = s.name && s.name.toLowerCase() === mk;
            var btn = !s.name ? '<button class="btn btn-gold btn-xs" data-take="' + m.date + '|' + s.slot + '">Iau rolul</button>'
              : (mine || officer()) ? '<button class="btn btn-ghost btn-xs" data-free="' + m.date + '|' + s.slot + '">' + (mine ? 'Renunț' : 'Eliberează') + '</button>' : '';
            var extra = s.title ? '<small>„' + esc(s.title) + '”' + (s.path ? ' · ' + esc(s.path) + (s.level ? ' L' + esc(s.level) : '') : '') + '</small>' : '';
            var av = s.name ? '<span class="avatar" style="overflow:hidden">' + face(s.name) + '</span>' : '<span class="avatar avatar-free" aria-hidden="true">+</span>';
            return '<div class="slot' + (!s.name ? ' open' : '') + (mine ? ' mine' : '') + '">' + av + '<div class="t"><small>' + esc(s.label) + '</small>' +
              (s.name ? '<b>' + esc(s.name) + '</b>' : '<b class="free">liber</b>') + extra + '</div>' + btn + '</div>';
          }).join('') + '</div></section>';
      }).join('') + '</div>';
    view.querySelectorAll('[data-take]').forEach(function (b) { b.onclick = function () { take(b.dataset.take); }; });
    view.querySelectorAll('[data-free]').forEach(function (b) { b.onclick = function () { free(b.dataset.free); }; });
  }
  function take(v) {
    var p = v.split('|'), date = p[0], slot = p[1];
    var go = function (speech) {
      return api('signup', { date: date, slot: slot, speech: speech }).then(function (r) { closeModal(); drawMeetings(r.meetings); toast('Gata, ești în agenda din ' + fmtDate(date) + '.'); }).catch(fail);
    };
    if (!/speaker$/.test(slot)) return go(null);
    modal('Discursul tău, ' + fmtDate(date), '<form class="stack" id="sp-f">' +
      '<label class="lbl">Titlul discursului<input class="in" name="title" maxlength="120" placeholder="poți completa și mai târziu" /></label>' +
      '<label class="lbl">Parcursul Pathways<select class="in" name="path"><option value="">alege</option>' + PATHS.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></label>' +
      '<div class="grid g2"><label class="lbl">Nivel<select class="in" name="level"><option value="">-</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label>' +
      '<label class="lbl">Proiect<input class="in" name="project" maxlength="120" placeholder="ex. Ice Breaker" /></label></div>' +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Iau rolul</button></div></form>', function (el) {
      el.querySelector('#sp-f').onsubmit = function (e) { e.preventDefault(); var f = new FormData(this); go({ title: f.get('title'), path: f.get('path'), level: f.get('level'), project: f.get('project') }); };
    });
  }
  function free(v) {
    var p = v.split('|');
    api('unsign', { date: p[0], slot: p[1] }).then(function (r) { drawMeetings(r.meetings); toast('Rolul e din nou liber.'); }).catch(fail);
  }

  /* ═════════ Role forms ═════════ */
  var FORM_TABS = [['timer', 'Cronometror'], ['ah', 'Ah-counter'], ['gram', 'Gramatician'], ['tt', 'Table Topics'], ['eval', 'Evaluator'], ['ge', 'Evaluator general'], ['vote', 'Vot']];
  var TIMER_LABEL = { speech: 'Discurs (5-7 min)', tt: 'Table Topic', eval: 'Evaluare', ice: 'Ice Breaker' };
  var F = { date: '', tab: '', forms: null, names: [] };
  var draftKey = function () { return 'tm-form:' + F.date + ':' + F.tab; };
  var loadDraft = function (d) { try { return JSON.parse(localStorage.getItem(draftKey())) || d; } catch (e) { return d; } };
  var saveDraft = function (v) { try { localStorage.setItem(draftKey(), JSON.stringify(v)); } catch (e) { /* private mode */ } };
  VIEWS.formulare = function () {
    return Promise.all([api('forms'), cache.meetings ? Promise.resolve({ meetings: cache.meetings }) : api('meetings')]).then(function (r) {
      F.forms = r[0].forms; cache.meetings = r[1].meetings;
      F.date = F.date || r[1].meetings[0].date;
      var tabs = FORM_TABS.filter(function (t) { return F.forms.roles[t[0]]; });
      if (officer()) tabs.push(['results', 'Rezultate']);
      if (!tabs.some(function (t) { return t[0] === F.tab; })) F.tab = tabs[0][0];
      var m = cache.meetings.filter(function (x) { return x.date === F.date; })[0];
      F.names = m ? m.slots.filter(function (s) { return s.name; }).map(function (s) { return s.name; }).filter(function (n, i, a) { return a.indexOf(n) === i; }) : [];
      F.meeting = m;
      view.innerHTML = '<div class="row" style="margin-bottom:14px"><label class="lbl">Ședința <select class="in in-sm" id="f-date">' +
        cache.meetings.map(function (x) { return '<option value="' + x.date + '"' + (x.date === F.date ? ' selected' : '') + '>' + fmtDate(x.date, true) + '</option>'; }).join('') + '</select></label>' +
        '<span class="muted small">Ce scrii rămâne salvat pe telefonul tău până trimiți formularul.</span></div>' +
        '<div class="rtabs" role="tablist">' + tabs.map(function (t) { return '<button class="rtab" role="tab" aria-selected="' + (t[0] === F.tab) + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div id="fbody" class="formwrap theme-' + esc(F.forms.theme) + '"></div>' +
        '<datalist id="dl-names">' + F.names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
      $('f-date').onchange = function () { F.date = this.value; VIEWS.formulare(); };
      view.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { stopTimer(); F.tab = b.dataset.tab; VIEWS.formulare(); }; });
      FORMS[F.tab]($('fbody'));
    });
  };
  function submitForm(roleKey, data, done) {
    return api('form-submit', { date: F.date, role: roleKey, data: data }).then(function () { toast('Trimis. Mulțumim!'); if (done) done(); }).catch(fail);
  }
  var FORMS = {};
  // Timer: stopwatch with green / yellow / red at the club's limits, list of times
  var T = { start: 0, acc: 0, raf: 0, running: false };
  function stopTimer() { if (T.raf) cancelAnimationFrame(T.raf); T.raf = 0; T.running = false; }
  FORMS.timer = function (el) {
    var st = loadDraft({ rows: [] });
    var kinds = Object.keys(F.forms.timer);
    el.innerHTML = '<h3>Cronometror</h3><div class="grid g2"><div class="stack">' +
      '<div class="grid g2"><label class="lbl">Cine vorbește<input class="in" id="tm-name" list="dl-names" /></label>' +
      '<label class="lbl">Tip<select class="in" id="tm-kind">' + kinds.map(function (k) { var l = F.forms.timer[k]; return '<option value="' + k + '">' + esc(TIMER_LABEL[k] || k) + ' · ' + l.join(' / ') + ' min</option>'; }).join('') + '</select></label></div>' +
      '<div class="clock" id="clock" title="Atinge ecranul complet ca să ieși"><div class="time" id="tm-time">0:00</div><div class="muted small" id="tm-hint">verde, galben, roșu la limitele clubului</div></div>' +
      '<div class="row"><button class="btn btn-gold" id="tm-go">Start</button><button class="btn btn-ghost" id="tm-stop">Stop și salvez</button><button class="btn btn-ghost" id="tm-reset">Reset</button><button class="btn btn-ghost" id="tm-full">Ecran complet</button></div></div>' +
      '<div class="stack"><table class="table"><thead><tr><th>Vorbitor</th><th>Tip</th><th>Timp</th><th></th></tr></thead><tbody id="tm-rows"></tbody></table>' +
      '<div class="row"><button class="btn btn-gold" id="tm-send">Trimite timpii</button></div></div></div>';
    var fmt = function (s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    var elapsed = function () { return (T.acc + (T.running ? Date.now() - T.start : 0)) / 1000; };
    function paint() {
      var s = elapsed(), lim = F.forms.timer[$('tm-kind').value] || [5, 6, 7];
      $('tm-time').textContent = fmt(s);
      $('clock').classList.toggle('green', s >= lim[0] * 60 && s < lim[1] * 60);
      $('clock').classList.toggle('yellow', s >= lim[1] * 60 && s < lim[2] * 60);
      $('clock').classList.toggle('red', s >= lim[2] * 60);
      if (T.running) T.raf = requestAnimationFrame(paint);
    }
    function rows() {
      $('tm-rows').innerHTML = st.rows.map(function (r, i) {
        var lim = F.forms.timer[r.kind] || [5, 6, 7], ok = r.sec >= lim[0] * 60 && r.sec <= lim[2] * 60 + 30;
        return '<tr><td>' + (r.name ? who(r.name) : '?') + '</td><td>' + esc(TIMER_LABEL[r.kind] || r.kind) + '</td><td class="num">' + fmt(r.sec) + ' <span class="pill ' + (ok ? 'good' : 'bad') + '">' + (ok ? 'în timp' : 'în afara timpului') + '</span></td><td><button class="btn btn-ghost btn-xs" data-del="' + i + '">×</button></td></tr>';
      }).join('') || '<tr><td colspan="4" class="muted">Niciun timp salvat încă.</td></tr>';
      $('tm-rows').querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { st.rows.splice(+b.dataset.del, 1); saveDraft(st); rows(); }; });
    }
    $('tm-go').onclick = function () { if (T.running) { T.acc += Date.now() - T.start; T.running = false; this.textContent = 'Continuă'; } else { T.start = Date.now(); T.running = true; this.textContent = 'Pauză'; paint(); } };
    $('tm-reset').onclick = function () { stopTimer(); T.acc = 0; $('tm-go').textContent = 'Start'; paint(); };
    $('tm-stop').onclick = function () { var s = elapsed(); if (s < 1) return; stopTimer(); st.rows.push({ name: $('tm-name').value.trim(), kind: $('tm-kind').value, sec: Math.round(s) }); saveDraft(st); T.acc = 0; $('tm-go').textContent = 'Start'; $('tm-name').value = ''; paint(); rows(); };
    $('tm-full').onclick = function () { $('clock').classList.add('full'); };
    $('clock').onclick = function () { this.classList.remove('full'); };
    $('tm-kind').onchange = paint;
    $('tm-send').onclick = function () { if (!st.rows.length) return toast('Salvează cel puțin un timp.', true); submitForm('timer', { rows: st.rows }); };
    T.acc = 0; paint(); rows();
  };
  // Ah-counter: per speaker, a counter for each filler word
  FORMS.ah = function (el) {
    var st = loadDraft({ people: {} });
    function draw() {
      el.innerHTML = '<h3>Ah-counter</h3><div class="row" style="margin-bottom:12px"><input class="in grow" id="ah-name" list="dl-names" placeholder="Adaugă vorbitor" style="max-width:280px" /><button class="btn btn-ghost" id="ah-add">Adaugă</button>' +
        F.names.filter(function (n) { return !st.people[n]; }).slice(0, 8).map(function (n) { return '<button class="btn btn-ghost btn-xs" data-add="' + esc(n) + '">+ ' + esc(n) + '</button>'; }).join('') + '</div>' +
        '<div class="grid g2">' + Object.keys(st.people).map(function (n) {
          var c = st.people[n], total = Object.keys(c).reduce(function (a, k) { return a + c[k]; }, 0);
          return '<div class="card stack" style="gap:6px"><div class="row"><b class="grow">' + esc(n) + '</b><span class="pill gold">' + total + '</span><button class="btn btn-ghost btn-xs" data-rm="' + esc(n) + '">×</button></div>' +
            F.forms.fillers.map(function (w) { return '<div class="counter"><span>' + esc(w) + '</span><span class="row"><button data-m="' + esc(n) + '|' + esc(w) + '" aria-label="minus">−</button><b>' + (c[w] || 0) + '</b><button data-p="' + esc(n) + '|' + esc(w) + '" aria-label="plus">+</button></span></div>'; }).join('') + '</div>';
        }).join('') + '</div>' + (Object.keys(st.people).length ? '<div class="row" style="margin-top:14px"><button class="btn btn-gold" id="ah-send">Trimite raportul</button></div>' : '<div class="empty">Adaugă vorbitorii pe măsură ce urcă pe scenă.</div>');
      var add = function (n) { n = (n || '').trim(); if (n && !st.people[n]) { st.people[n] = {}; saveDraft(st); draw(); } };
      $('ah-add').onclick = function () { add($('ah-name').value); };
      el.querySelectorAll('[data-add]').forEach(function (b) { b.onclick = function () { add(b.dataset.add); }; });
      el.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { delete st.people[b.dataset.rm]; saveDraft(st); draw(); }; });
      el.querySelectorAll('[data-p],[data-m]').forEach(function (b) {
        b.onclick = function () { var p = (b.dataset.p || b.dataset.m).split('|'), c = st.people[p[0]]; c[p[1]] = Math.max(0, (c[p[1]] || 0) + (b.dataset.p ? 1 : -1)); saveDraft(st); draw(); };
      });
      var s = $('ah-send'); if (s) s.onclick = function () { submitForm('ah', { people: st.people }); };
    }
    draw();
  };
  // Simple text forms share one builder
  function textForm(el, key, title, fields, intro) {
    var st = loadDraft({});
    el.innerHTML = '<h3>' + title + '</h3>' + (intro ? '<p class="muted" style="margin-bottom:10px">' + intro + '</p>' : '') + '<div class="stack">' + fields.map(function (f) {
      var v = esc(st[f[0]] || f[3] || '');
      return '<label class="lbl">' + f[1] + (f[2] === 'name' ? '<input class="in" data-f="' + f[0] + '" list="dl-names" value="' + v + '" />' : f[2] === 'line' ? '<input class="in" data-f="' + f[0] + '" value="' + v + '" />' : '<textarea class="in" data-f="' + f[0] + '" rows="3">' + v + '</textarea>') + '</label>';
    }).join('') + '<div class="row"><button class="btn btn-gold" id="tf-send">Trimite</button></div></div>';
    el.querySelectorAll('[data-f]').forEach(function (i) { i.oninput = function () { st[i.dataset.f] = i.value; saveDraft(st); }; });
    $('tf-send').onclick = function () { submitForm(key, st); };
  }
  FORMS.gram = function (el) {
    var word = (F.meeting && F.meeting.word) || '';
    textForm(el, 'gram', 'Gramatician', [['word', 'Cuvântul serii', 'line', word], ['uses', 'Cine a folosit cuvântul serii (și de câte ori)', 'text'], ['good', 'Expresii reușite pe care le-ai auzit', 'text'], ['fix', 'Ce merită corectat (fără nume, dacă preferi)', 'text']],
      word ? 'Cuvântul serii: <b style="color:var(--f-accent)">' + esc(word) + '</b>' : 'Cuvântul serii se alege în <a href="/admin/cuvant">Cuvântul serii</a>.');
  };
  FORMS.tt = function (el) { textForm(el, 'tt', 'Table Topics', [['topics', 'Subiectele (câte unul pe rând)', 'text'], ['people', 'Cine a răspuns, în ordine', 'text'], ['notes', 'Note', 'text']]); };
  FORMS.eval = function (el) { textForm(el, 'eval', 'Evaluator', [['speaker', 'Pe cine evaluezi', 'name'], ['good', 'Ce a mers bine', 'text'], ['better', 'Ce poate îmbunătăți', 'text'], ['close', 'Încheiere și încurajare', 'text']]); };
  FORMS.ge = function (el) { textForm(el, 'ge', 'Evaluator general', [['meeting', 'Despre ședință (ritm, timp, organizare)', 'text'], ['evals', 'Despre evaluări', 'text'], ['roles', 'Despre rolurile de ajutor (cronometror, Ah-counter, gramatician)', 'text']]); };
  FORMS.vote = function (el) {
    var st = loadDraft({});
    el.innerHTML = '<h3>Vot</h3><p class="muted" style="margin-bottom:10px">Un vot pe persoană. Dacă trimiți din nou, se păstrează ultimul.</p><div class="stack">' +
      F.forms.vote.map(function (c, i) { return '<label class="lbl">' + esc(c) + '<input class="in" list="dl-names" data-v="' + i + '" value="' + esc(st[c] || '') + '" placeholder="alege din listă sau scrie numele" /></label>'; }).join('') +
      '<div class="row"><button class="btn btn-gold" id="v-send">Votează</button></div></div>';
    el.querySelectorAll('[data-v]').forEach(function (i) { i.oninput = function () { st[F.forms.vote[+i.dataset.v]] = i.value.trim(); saveDraft(st); }; });
    $('v-send').onclick = function () { submitForm('vote', st); };
  };
  FORMS.results = function (el) {
    api('form-results', undefined, '&date=' + F.date).then(function (r) {
      var by = {}; r.results.forEach(function (x) { (by[x.role] = by[x.role] || []).push(x); });
      var html = '<h3>Rezultate · ' + esc(fmtDate(F.date, true)) + '</h3>';
      if (!r.results.length) { el.innerHTML = html + '<div class="empty">Nimeni n-a trimis încă un formular pentru această ședință.</div>'; return; }
      if (by.vote) {
        var tally = {};
        by.vote.forEach(function (v) { Object.keys(v.data).forEach(function (c) { if (!v.data[c]) return; tally[c] = tally[c] || {}; tally[c][v.data[c]] = (tally[c][v.data[c]] || 0) + 1; }); });
        html += '<div class="card" style="margin-bottom:12px"><h2>Vot <span class="muted">' + by.vote.length + ' voturi</span></h2>' + Object.keys(tally).map(function (c) {
          var arr = Object.keys(tally[c]).map(function (n) { return [n, tally[c][n]]; }).sort(function (a, b) { return b[1] - a[1]; });
          return '<p style="margin:6px 0"><b>' + esc(c) + ':</b> ' + arr.map(function (x, i) { return (i === 0 ? '<span class="pill gold">' : '<span class="pill">') + esc(x[0]) + ' · ' + x[1] + '</span>'; }).join(' ') + '</p>';
        }).join('') + '</div>';
      }
      (by.timer || []).forEach(function (t) {
        html += '<div class="card" style="margin-bottom:12px"><h2>Cronometror <span class="muted">' + esc(t.by) + '</span></h2><table class="table"><tbody>' + (t.data.rows || []).map(function (x) { return '<tr><td>' + who(x.name) + '</td><td>' + esc(TIMER_LABEL[x.kind] || x.kind) + '</td><td class="num">' + Math.floor(x.sec / 60) + ':' + String(x.sec % 60).padStart(2, '0') + '</td></tr>'; }).join('') + '</tbody></table></div>';
      });
      (by.ah || []).forEach(function (a) {
        html += '<div class="card" style="margin-bottom:12px"><h2>Ah-counter <span class="muted">' + esc(a.by) + '</span></h2><table class="table"><tbody>' + Object.keys(a.data.people || {}).map(function (n) {
          var c = a.data.people[n], words = Object.keys(c).filter(function (w) { return c[w]; });
          return '<tr><td>' + who(n) + '</td><td class="num">' + words.reduce(function (s, w) { return s + c[w]; }, 0) + '</td><td class="muted">' + words.map(function (w) { return esc(w) + ' ' + c[w]; }).join(', ') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      });
      ['gram', 'tt', 'eval', 'ge'].forEach(function (k) {
        (by[k] || []).forEach(function (x) {
          html += '<div class="card" style="margin-bottom:12px"><h2>' + esc((FORM_TABS.filter(function (t) { return t[0] === k; })[0] || [0, k])[1]) + ' <span class="muted">' + esc(x.by) + '</span></h2>' +
            Object.keys(x.data).filter(function (f) { return x.data[f]; }).map(function (f) { return '<p style="margin:4px 0;white-space:pre-wrap"><span class="muted small">' + esc(f) + '</span><br>' + esc(x.data[f]) + '</p>'; }).join('') + '</div>';
        });
      });
      el.innerHTML = html;
    }).catch(function (e) { el.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  };

  /* ═════════ Calendar ═════════ */
  var CAL = { y: 0, m: 0 };
  var NO_MEETING = ['2026-12-16', '2026-12-23', '2026-12-30', '2027-01-06'];
  var KIND = { sedinta: 'Ședință specială', concurs: 'Concurs', social: 'Social', training: 'Training', altul: 'Altul' };
  VIEWS.calendar = function () {
    var now = new Date(); if (!CAL.y) { CAL.y = now.getFullYear(); CAL.m = now.getMonth(); }
    return Promise.all([api('events'), cache.home ? Promise.resolve(cache.home) : api('home')]).then(function (r) {
      cache.events = r[0].events; cache.home = r[1]; drawCal();
    });
  };
  var ymdOf = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function drawCal() {
    var first = new Date(CAL.y, CAL.m, 1), startDow = (first.getDay() + 6) % 7, today = todayYmd();
    var bdays = {}; (cache.home.birthdays || []).forEach(function (b) { (bdays[b.date] = bdays[b.date] || []).push(b.name); });
    var cells = '';
    for (var i = 0; i < 42; i++) {
      var d = new Date(CAL.y, CAL.m, 1 - startDow + i), ymd = ymdOf(d), items = '';
      if (d.getDay() === 3) items += NO_MEETING.indexOf(ymd) >= 0 ? '<span class="ev off">pauză</span>' : '<button class="ev meet" data-meet="' + ymd + '">Ședință 19:30</button>';
      cache.events.filter(function (e) { return e.date === ymd; }).forEach(function (e) { items += '<button class="ev" data-ev="' + e.id + '">' + esc((e.time ? e.time + ' ' : '') + e.title) + '</button>'; });
      (bdays[ymd] || []).forEach(function (n) { items += '<span class="ev bday">🎂 ' + esc(n.split(' ')[0]) + '</span>'; });
      cells += '<div class="day' + (d.getMonth() !== CAL.m ? ' other' : '') + (ymd === today ? ' today' : '') + '"><span class="n">' + d.getDate() + '</span>' + items + '</div>';
      if (i >= 34 && d.getMonth() !== CAL.m && (i + 1) % 7 === 0) break;
    }
    view.innerHTML = '<div class="row" style="margin-bottom:12px"><button class="btn btn-ghost btn-sm" id="c-prev" aria-label="Luna anterioară">‹</button><h2 class="grow" style="font-size:20px;text-transform:capitalize">' + MONTHS[CAL.m] + ' ' + CAL.y + '</h2><button class="btn btn-ghost btn-sm" id="c-today">Azi</button><button class="btn btn-ghost btn-sm" id="c-next" aria-label="Luna următoare">›</button>' +
      (officer() ? '<button class="btn btn-gold btn-sm" id="c-add">Eveniment nou</button>' : '') + '</div>' +
      '<div class="cal">' + ['Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm', 'Dum'].map(function (x) { return '<div class="dow">' + x + '</div>'; }).join('') + cells + '</div>' +
      '<p class="muted small" style="margin-top:10px">Ședințele sunt în fiecare miercuri; ultima miercuri din lună e în engleză. Zilele de naștere apar pentru următoarele 30 de zile.</p>';
    $('c-prev').onclick = function () { CAL.m--; if (CAL.m < 0) { CAL.m = 11; CAL.y--; } drawCal(); };
    $('c-next').onclick = function () { CAL.m++; if (CAL.m > 11) { CAL.m = 0; CAL.y++; } drawCal(); };
    $('c-today').onclick = function () { CAL.y = new Date().getFullYear(); CAL.m = new Date().getMonth(); drawCal(); };
    if ($('c-add')) $('c-add').onclick = function () { editEvent({ date: todayYmd(), kind: 'altul' }); };
    view.querySelectorAll('[data-ev]').forEach(function (b) { b.onclick = function () { showEvent(cache.events.filter(function (e) { return e.id === b.dataset.ev; })[0]); }; });
    view.querySelectorAll('[data-meet]').forEach(function (b) { b.onclick = function () { location.hash = '#roluri'; }; });
  }
  function ics(e) {
    var d = e.date.replace(/-/g, ''), t = (e.time || '19:00').replace(':', '') + '00';
    var body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Timisoara Toastmasters//RO', 'BEGIN:VEVENT', 'UID:' + e.id + '@timisoaratoastmasters.ro', 'DTSTART;TZID=Europe/Bucharest:' + d + 'T' + t,
      'DURATION:PT2H', 'SUMMARY:' + e.title.replace(/[,;]/g, ' '), 'LOCATION:' + (e.place || '').replace(/[,;]/g, ' '), 'DESCRIPTION:' + (e.desc || '').replace(/\n/g, '\\n').replace(/[,;]/g, ' '), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body);
  }
  function showEvent(e) {
    modal(e.title, '<div class="stack"><div class="row"><span class="pill gold">' + esc(fmtDate(e.date, true)) + (e.time ? ', ' + esc(e.time) : '') + '</span><span class="pill">' + esc(KIND[e.kind] || '') + '</span></div>' +
      (e.place ? '<p>' + esc(e.place) + '</p>' : '') + (e.desc ? '<p class="muted" style="white-space:pre-wrap">' + esc(e.desc) + '</p>' : '') + (e.link ? '<p><a href="' + esc(e.link) + '" target="_blank" rel="noopener">Link eveniment ↗</a></p>' : '') +
      '<div class="row" style="justify-content:flex-end"><a class="btn btn-ghost" download="eveniment.ics" href="' + ics(e) + '">Adaugă în calendarul tău</a>' + (officer() ? '<button class="btn btn-gold" id="ev-edit">Modifică</button>' : '') + '</div></div>', function () {
      if ($('ev-edit')) $('ev-edit').onclick = function () { editEvent(e); };
    });
  }
  function editEvent(e) {
    modal(e.id ? 'Modifică evenimentul' : 'Eveniment nou', '<form class="stack" id="ev-f">' +
      '<label class="lbl">Titlu<input class="in" name="title" required maxlength="100" value="' + esc(e.title || '') + '" /></label>' +
      '<div class="grid g2"><label class="lbl">Data<input class="in" type="date" name="date" required value="' + esc(e.date || '') + '" /></label><label class="lbl">Ora<input class="in" type="time" name="time" value="' + esc(e.time || '') + '" /></label></div>' +
      '<div class="grid g2"><label class="lbl">Tip<select class="in" name="kind">' + Object.keys(KIND).map(function (k) { return '<option value="' + k + '"' + (e.kind === k ? ' selected' : '') + '>' + KIND[k] + '</option>'; }).join('') + '</select></label><label class="lbl">Loc<input class="in" name="place" value="' + esc(e.place || '') + '" /></label></div>' +
      '<label class="lbl">Descriere<textarea class="in" name="desc">' + esc(e.desc || '') + '</textarea></label><label class="lbl">Link (opțional)<input class="in" name="link" type="url" placeholder="https://" value="' + esc(e.link || '') + '" /></label>' +
      '<div class="row" style="justify-content:space-between">' + (e.id ? '<button type="button" class="btn btn-danger" id="ev-del">Șterge</button>' : '<span></span>') + '<span class="row"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></span></div></form>', function () {
      $('ev-f').onsubmit = function (x) {
        x.preventDefault(); var f = new FormData(this), ev = { id: e.id };
        ['title', 'date', 'time', 'kind', 'place', 'desc', 'link'].forEach(function (k) { ev[k] = f.get(k); });
        api('event-save', { event: ev }).then(function (r) { cache.events = r.events; closeModal(); drawCal(); toast('Eveniment salvat.'); }).catch(fail);
      };
      if ($('ev-del')) $('ev-del').onclick = function () { if (!confirm('Ștergi evenimentul?')) return; api('event-delete', { id: e.id }).then(function (r) { cache.events = r.events; closeModal(); drawCal(); }).catch(fail); };
    });
  }

  /* ═════════ Diploma maker ═════════ */
  var TEMPLATES = {
    clasic: { name: 'Clasic', palette: { bg: '#fbf8ef', ink: '#1d2a33', accent: '#004165', accent2: '#c9a227' }, ornament: 'laurel' },
    modern: { name: 'Modern', palette: { bg: '#ffffff', ink: '#0f1c26', accent: '#004165', accent2: '#F2DF74' }, ornament: 'lines' },
    minimal: { name: 'Minimal', palette: { bg: '#ffffff', ink: '#111111', accent: '#772432', accent2: '#cfcfcf' }, ornament: 'none' },
    festiv: { name: 'Festiv', palette: { bg: '#002d47', ink: '#ffffff', accent: '#F2DF74', accent2: '#772432' }, ornament: 'stars' },
  };
  var REASONS = [
    ['Cel mai bun vorbitor', 'pentru cel mai bun discurs al serii'], ['Cel mai bun evaluator', 'pentru cea mai utilă evaluare a serii'],
    ['Cel mai bun Table Topic', 'pentru cel mai bun răspuns la improvizații'], ['Ice Breaker', 'pentru primul discurs în clubul nostru'],
    ['Nivel Pathways finalizat', 'pentru finalizarea unui nivel din programul Pathways'], ['Concurs', 'pentru participarea la concursul de discursuri'],
    ['Mulțumire', 'pentru sprijinul acordat clubului'],
  ];
  var D = null;
  function defaultDiploma(tpl) {
    var t = TEMPLATES[tpl || 'clasic'], off = (cache.home && cache.home.officers) || {};
    return { tpl: tpl || 'clasic', lang: 'ro', title: 'Diplomă', subtitle: 'Cel mai bun vorbitor', recipient: '', body: 'Se acordă pentru cel mai bun discurs al serii, ținut în fața membrilor și invitaților clubului.',
      date: fmtDate(todayYmd()) + ' ' + new Date().getFullYear(), s1: off.pres || '', r1: 'Președinte', s2: off.vpe || '', r2: 'VP Educație',
      palette: Object.assign({}, t.palette), ornament: t.ornament, names: '' };
  }
  VIEWS.diplome = function () {
    var ready = cache.home ? Promise.resolve() : api('home').then(function (h) { cache.home = h; });
    return ready.then(function () {
      if (!D) D = defaultDiploma('clasic');
      view.innerHTML = '<div class="dip"><div class="card stack">' +
        '<div class="tpls" role="group" aria-label="Șablon">' + Object.keys(TEMPLATES).map(function (k) { return '<button class="tpl" data-tpl="' + k + '" aria-pressed="' + (D.tpl === k) + '">' + TEMPLATES[k].name + '</button>'; }).join('') + '</div>' +
        '<label class="lbl">Motiv<select class="in" id="dp-reason"><option value="">alege un motiv</option>' + REASONS.map(function (r, i) { return '<option value="' + i + '">' + r[0] + '</option>'; }).join('') + '</select></label>' +
        '<label class="lbl">Destinatar<input class="in" data-d="recipient" list="dl-dip" placeholder="Numele" /></label>' +
        '<div class="grid g2"><label class="lbl">Titlu<input class="in" data-d="title" /></label><label class="lbl">Subtitlu<input class="in" data-d="subtitle" /></label></div>' +
        '<label class="lbl">Text<textarea class="in" data-d="body" rows="3"></textarea></label>' +
        '<label class="lbl">Data<input class="in" data-d="date" /></label>' +
        '<div class="grid g2"><label class="lbl">Semnătura 1<input class="in" data-d="s1" /></label><label class="lbl">Funcția<input class="in" data-d="r1" /></label></div>' +
        '<div class="grid g2"><label class="lbl">Semnătura 2<input class="in" data-d="s2" /></label><label class="lbl">Funcția<input class="in" data-d="r2" /></label></div>' +
        '<div class="row"><span class="lbl">Culori</span><span class="swatches">' + ['bg', 'ink', 'accent', 'accent2'].map(function (k) { return '<input type="color" data-c="' + k + '" aria-label="Culoare ' + k + '" />'; }).join('') + '</span>' +
        '<select class="in in-sm" id="dp-orn"><option value="laurel">lauri</option><option value="ribbon">panglică</option><option value="stars">stele</option><option value="lines">linii</option><option value="none">fără ornament</option></select></div>' +
        '<div class="card stack" style="background:rgba(242,223,116,.06);border-color:rgba(242,223,116,.3)"><label class="lbl">Design cu AI<textarea class="in" id="dp-brief" rows="2" placeholder="ex. diplomă festivă de iarnă pentru primul discurs, ton cald"></textarea></label><button class="btn btn-gold" id="dp-ai">Generează text și culori</button><p class="muted small">AI-ul scrie textul și alege culorile, păstrând șablonul ales.</p></div>' +
        '<div class="row"><button class="btn btn-gold" id="dp-png">Descarcă PNG</button><button class="btn btn-ghost" id="dp-pdf">Printează / PDF</button></div>' +
        '<details><summary class="lbl" style="cursor:pointer">Mai multe diplome deodată</summary><div class="stack" style="margin-top:8px"><textarea class="in" data-d="names" rows="4" placeholder="Câte un nume pe rând"></textarea><button class="btn btn-ghost" id="dp-batch">Descarcă câte una pentru fiecare</button></div></details>' +
        '</div><div><canvas id="dp-canvas" width="2000" height="1414" aria-label="Previzualizare diplomă"></canvas></div></div>' +
        '<datalist id="dl-dip">' + ((cache.meetings || [])[0] ? cache.meetings[0].slots.filter(function (s) { return s.name; }).map(function (s) { return '<option value="' + esc(s.name) + '">'; }).join('') : '') + '</datalist>';
      view.querySelectorAll('[data-d]').forEach(function (i) { i.value = D[i.dataset.d] || ''; i.oninput = function () { D[i.dataset.d] = i.value; drawDiploma(); }; });
      view.querySelectorAll('[data-c]').forEach(function (i) { i.value = D.palette[i.dataset.c]; i.oninput = function () { D.palette[i.dataset.c] = i.value; drawDiploma(); }; });
      $('dp-orn').value = D.ornament; $('dp-orn').onchange = function () { D.ornament = this.value; drawDiploma(); };
      view.querySelectorAll('[data-tpl]').forEach(function (b) { b.onclick = function () { var keep = { recipient: D.recipient, title: D.title, subtitle: D.subtitle, body: D.body, names: D.names }; D = Object.assign(defaultDiploma(b.dataset.tpl), keep); VIEWS.diplome(); }; });
      $('dp-reason').onchange = function () { var r = REASONS[+this.value]; if (!r) return; D.subtitle = r[0]; D.body = 'Se acordă ' + r[1] + '.'; view.querySelector('[data-d=subtitle]').value = D.subtitle; view.querySelector('[data-d=body]').value = D.body; drawDiploma(); };
      $('dp-ai').onclick = function () {
        var b = this; b.disabled = true; b.textContent = 'Se generează…';
        api('diploma-ai', { brief: $('dp-brief').value, template: TEMPLATES[D.tpl].name, fields: { recipient: D.recipient, reason: D.subtitle, lang: D.lang } }).then(function (r) {
          D.title = r.title || D.title; D.subtitle = r.subtitle || D.subtitle; D.body = r.body || D.body; D.palette = r.palette; D.ornament = r.ornament; VIEWS.diplome(); toast('Gata. Poți modifica orice câmp.');
        }).catch(fail).then(function () { b.disabled = false; b.textContent = 'Generează text și culori'; });
      };
      $('dp-png').onclick = function () { download(D.recipient); };
      $('dp-pdf').onclick = function () {
        var w = window.open(''); if (!w) return toast('Permite ferestrele pop-up ca să printezi.', true);
        w.document.write('<title>Diplomă</title><style>@page{size:A4 landscape;margin:0}body{margin:0}img{width:100vw;height:100vh;object-fit:contain}</style><img src="' + $('dp-canvas').toDataURL('image/png') + '" onload="setTimeout(function(){print()},200)">');
        w.document.close();
      };
      $('dp-batch').onclick = function () {
        var names = (D.names || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (!names.length) return toast('Scrie cel puțin un nume.', true);
        var keep = D.recipient, i = 0;
        (function next() { if (i >= names.length) { D.recipient = keep; drawDiploma(); return toast(names.length + ' diplome descărcate.'); } D.recipient = names[i++]; drawDiploma(); download(D.recipient); setTimeout(next, 450); })();
      };
      logo(drawDiploma);
    });
  };
  var LOGO = null;
  function logo(cb) { if (LOGO) return cb(); var im = new Image(); im.onload = function () { LOGO = im; cb(); }; im.onerror = cb; im.src = '/logo.png'; }
  function download(name) {
    $('dp-canvas').toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Diploma ' + (name || 'Toastmasters').replace(/[^\p{L}\p{N} ._-]/gu, '') + '.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }, 'image/png');
  }
  function wrap(ctx, text, x, y, maxW, lh, align) {
    var words = String(text || '').split(/\s+/), line = '', lines = [];
    words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line);
    ctx.textAlign = align || 'center';
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return lines.length;
  }
  function ornament(ctx, kind, cx, cy, s, col, col2) {
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 4 * s;
    if (kind === 'laurel') {
      [-1, 1].forEach(function (dir) {
        ctx.beginPath(); ctx.moveTo(cx, cy + 40 * s); ctx.quadraticCurveTo(cx + dir * 150 * s, cy + 20 * s, cx + dir * 210 * s, cy - 90 * s); ctx.stroke();
        for (var i = 0; i < 7; i++) {
          var t = i / 7, px = cx + dir * (30 + 175 * t) * s, py = cy + (35 - 120 * t * t) * s;
          ctx.beginPath(); ctx.ellipse(px, py, 26 * s, 10 * s, dir * (-0.6 - t * 0.9), 0, Math.PI * 2); ctx.fill();
        }
      });
    } else if (kind === 'ribbon') {
      ctx.fillStyle = col2; ctx.beginPath(); ctx.moveTo(cx - 60 * s, cy); ctx.lineTo(cx - 90 * s, cy + 120 * s); ctx.lineTo(cx - 40 * s, cy + 95 * s); ctx.lineTo(cx - 20 * s, cy + 30 * s); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 60 * s, cy); ctx.lineTo(cx + 90 * s, cy + 120 * s); ctx.lineTo(cx + 40 * s, cy + 95 * s); ctx.lineTo(cx + 20 * s, cy + 30 * s); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy - 10 * s, 70 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(cx, cy - 10 * s, 56 * s, 0, Math.PI * 2); ctx.stroke();
    } else if (kind === 'stars') {
      for (var j = 0; j < 5; j++) { var x = cx + (j - 2) * 60 * s, r = (j === 2 ? 26 : 16) * s; star(ctx, x, cy - (j === 2 ? 10 : 0) * s, r); }
    } else if (kind === 'lines') {
      ctx.fillRect(cx - 220 * s, cy, 440 * s, 6 * s); ctx.fillStyle = col2; ctx.fillRect(cx - 120 * s, cy + 16 * s, 240 * s, 6 * s);
    }
    ctx.restore();
  }
  function star(ctx, x, y, r) { ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  function drawDiploma() {
    var c = $('dp-canvas'); if (!c) return;
    var ctx = c.getContext('2d'), W = c.width, H = c.height, p = D.palette, serif = 'Georgia, "Times New Roman", serif', sans = '"Plus Jakarta Sans", Inter, Arial, sans-serif';
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = p.bg; ctx.fillRect(0, 0, W, H);
    var cx = W / 2;
    if (D.tpl === 'modern') {
      ctx.fillStyle = p.accent; ctx.fillRect(0, 0, 420, H);
      ctx.fillStyle = p.accent2; ctx.fillRect(420, 0, 14, H);
      if (LOGO) ctx.drawImage(LOGO, 110, 140, 200, 200);
      ctx.fillStyle = '#ffffff'; ctx.font = '700 34px ' + sans; ctx.textAlign = 'center'; wrap(ctx, 'TIMIȘOARA TOASTMASTERS', 210, 420, 320, 44);
      ctx.fillStyle = p.accent2; ctx.font = '600 26px ' + sans; ctx.fillText('Where Leaders Are Made', 210, 520);
      var x0 = 560, mw = W - x0 - 160;
      ctx.fillStyle = p.accent; ctx.font = '800 120px ' + sans; ctx.textAlign = 'left'; ctx.fillText(D.title.toUpperCase(), x0, 330);
      ctx.fillStyle = p.ink; ctx.font = '600 46px ' + sans; ctx.fillText(D.subtitle, x0, 410);
      ctx.fillStyle = p.ink; ctx.globalAlpha = .6; ctx.font = '500 34px ' + sans; ctx.fillText('se acordă lui / doamnei', x0, 540); ctx.globalAlpha = 1;
      ctx.fillStyle = p.ink; ctx.font = '800 104px ' + sans; ctx.fillText(D.recipient || 'Numele destinatarului', x0, 660);
      ctx.fillStyle = p.accent2; ctx.fillRect(x0, 700, 220, 10);
      ctx.fillStyle = p.ink; ctx.font = '400 40px ' + sans; wrap(ctx, D.body, x0, 800, mw, 58, 'left');
      sigs(ctx, x0 + mw * 0.25, x0 + mw * 0.78, H - 210, sans, 'left');
      ctx.fillStyle = p.ink; ctx.globalAlpha = .65; ctx.font = '500 30px ' + sans; ctx.textAlign = 'left'; ctx.fillText(D.date + '  ·  Timișoara Toastmasters', x0, H - 330); ctx.globalAlpha = 1;
      if (D.ornament !== 'none' && D.ornament !== 'lines') ornament(ctx, D.ornament, W - 230, 250, .8, p.accent2, p.accent);
      return;
    }
    if (D.tpl === 'minimal') {
      ctx.strokeStyle = p.accent2; ctx.lineWidth = 3; ctx.strokeRect(90, 90, W - 180, H - 180);
      if (LOGO) ctx.drawImage(LOGO, cx - 55, 160, 110, 110);
      ctx.fillStyle = p.accent; ctx.font = '600 30px ' + sans; ctx.textAlign = 'center'; ctx.fillText(spaced(D.title.toUpperCase()), cx, 340);
      ctx.fillStyle = p.ink; ctx.font = '300 44px ' + sans; ctx.fillText(D.subtitle, cx, 420);
      ctx.font = '700 120px ' + sans; ctx.fillText(D.recipient || 'Numele destinatarului', cx, 640);
      ctx.fillStyle = p.accent; ctx.fillRect(cx - 40, 690, 80, 4);
      ctx.fillStyle = p.ink; ctx.globalAlpha = .75; ctx.font = '400 38px ' + sans; wrap(ctx, D.body, cx, 790, 1200, 56); ctx.globalAlpha = 1;
      sigs(ctx, cx - 460, cx + 460, H - 250, sans);
      ctx.fillStyle = p.ink; ctx.globalAlpha = .5; ctx.font = '400 28px ' + sans; ctx.textAlign = 'center'; ctx.fillText(D.date + '  ·  Timișoara Toastmasters', cx, H - 140); ctx.globalAlpha = 1;
      if (D.ornament !== 'none') ornament(ctx, D.ornament, cx, 1040, .55, p.accent2, p.accent);
      return;
    }
    // clasic and festiv: centred, double frame
    var festive = D.tpl === 'festiv';
    if (festive) {
      var g = ctx.createRadialGradient(cx, 300, 50, cx, 500, 1300); g.addColorStop(0, shade(p.bg, 18)); g.addColorStop(1, p.bg); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = p.accent; ctx.globalAlpha = .18; for (var i = 0; i < 70; i++) { var rx = (i * 397) % W, ry = (i * 613) % H; star(ctx, rx, ry, 6 + (i % 4) * 3); } ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = p.accent2; ctx.lineWidth = 18; ctx.strokeRect(60, 60, W - 120, H - 120);
    ctx.strokeStyle = p.accent; ctx.lineWidth = 4; ctx.strokeRect(100, 100, W - 200, H - 200);
    [[100, 100], [W - 100, 100], [100, H - 100], [W - 100, H - 100]].forEach(function (pt) { ctx.fillStyle = p.accent2; ctx.beginPath(); ctx.arc(pt[0], pt[1], 16, 0, Math.PI * 2); ctx.fill(); });
    if (LOGO) ctx.drawImage(LOGO, cx - 75, 150, 150, 150);
    ctx.textAlign = 'center';
    ctx.fillStyle = festive ? p.accent : p.accent; ctx.font = (festive ? '800 130px ' + sans : 'italic 700 140px ' + serif); ctx.fillText(D.title, cx, 445);
    ctx.fillStyle = festive ? p.ink : p.accent2; ctx.font = '600 44px ' + sans; ctx.fillText(spaced(D.subtitle.toUpperCase()), cx, 525);
    ctx.fillStyle = p.ink; ctx.globalAlpha = .7; ctx.font = 'italic 400 38px ' + serif; ctx.fillText('se acordă lui / doamnei', cx, 615); ctx.globalAlpha = 1;
    ctx.fillStyle = festive ? '#ffffff' : p.ink; ctx.font = (festive ? '800 112px ' + sans : '700 116px ' + serif); ctx.fillText(D.recipient || 'Numele destinatarului', cx, 745);
    ctx.fillStyle = p.ink; ctx.globalAlpha = .85; ctx.font = '400 40px ' + (festive ? sans : serif); wrap(ctx, D.body, cx, 840, 1300, 58); ctx.globalAlpha = 1;
    if (D.ornament !== 'none') ornament(ctx, D.ornament, cx, H - 290, .9, p.accent2, p.accent);
    sigs(ctx, 520, W - 520, H - 250, festive ? sans : serif);
    ctx.fillStyle = p.ink; ctx.globalAlpha = .6; ctx.font = '400 28px ' + sans; ctx.textAlign = 'center'; ctx.fillText(D.date + '  ·  Timișoara Toastmasters', cx, H - 140); ctx.globalAlpha = 1;
  }
  function sigs(ctx, x1, x2, y, font, align) {
    var p = D.palette;
    [[x1, D.s1, D.r1], [x2, D.s2, D.r2]].forEach(function (s) {
      if (!s[1] && !s[2]) return;
      ctx.strokeStyle = p.ink; ctx.globalAlpha = .45; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s[0] - 190, y); ctx.lineTo(s[0] + 190, y); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = p.ink; ctx.textAlign = 'center'; ctx.font = '600 34px ' + font; ctx.fillText(s[1] || '', s[0], y + 50);
      ctx.globalAlpha = .6; ctx.font = '400 26px ' + font; ctx.fillText(s[2] || '', s[0], y + 90); ctx.globalAlpha = 1;
    });
  }
  function spaced(s) { return String(s || '').split('').join(String.fromCharCode(8202)); }
  function shade(hex, amt) { var n = parseInt(hex.slice(1), 16), r = Math.min(255, (n >> 16) + amt), g = Math.min(255, ((n >> 8) & 255) + amt), b = Math.min(255, (n & 255) + amt); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }

  /* ═════════ Ideas board (officers) ═════════ */
  var B = null;
  var LABELS = { '': 'fără etichetă', eveniment: 'Eveniment', membri: 'Membri', pr: 'PR', educatie: 'Educație', buget: 'Buget', altul: 'Altul' };
  VIEWS.board = function () { return api('board').then(function (b) { B = b; drawBoard(); }); };
  function saveBoard() {
    return api('board-save', { board: { cols: B.cols, cards: B.cards }, v: B.v || 0 }).then(function (b) { B = b; drawBoard(); }).catch(function (e) {
      if (e.status === 409 && e.data.board) { B = e.data.board; drawBoard(); } fail(e);
    });
  }
  function drawBoard() {
    view.innerHTML = '<p class="muted" style="margin-bottom:12px">Trage cardurile între coloane. Pe telefon, deschide cardul și alege coloana.' + (B.by ? ' Ultima modificare: ' + esc(B.by) + '.' : '') + '</p>' +
      '<div class="kanban">' + B.cols.map(function (col) {
        var cards = B.cards.filter(function (c) { return c.col === col.id; });
        return '<section class="col" data-col="' + col.id + '"><div class="col-head"><span>' + esc(col.title) + ' <span class="muted">' + cards.length + '</span></span><button class="btn btn-ghost btn-xs" data-new="' + col.id + '">+ card</button></div>' +
          cards.map(function (c) {
            var voted = c.votes.indexOf(me.name) >= 0;
            return '<article class="kcard" draggable="true" data-card="' + c.id + '" tabindex="0"><b>' + esc(c.title) + '</b>' + (c.desc ? '<span class="muted small">' + esc(c.desc.slice(0, 110)) + (c.desc.length > 110 ? '…' : '') + '</span>' : '') +
              '<div class="meta">' + (c.label ? '<span class="lab lab-' + c.label + '">' + LABELS[c.label] + '</span>' : '') + (c.owner ? who(c.owner, 18) : '') + (c.due ? '<span>📅 ' + esc(fmtDate(c.due)) + '</span>' : '') +
              '<button class="btn btn-ghost btn-xs" data-vote="' + c.id + '" aria-pressed="' + voted + '" style="margin-left:auto">' + (voted ? '★' : '☆') + ' ' + c.votes.length + '</button></div></article>';
          }).join('') + '</section>';
      }).join('') + '</div>';
    var dragId = null;
    view.querySelectorAll('.kcard').forEach(function (el) {
      el.ondragstart = function (e) { dragId = el.dataset.card; el.classList.add('dragging'); e.dataTransfer.setData('text/plain', dragId); };
      el.ondragend = function () { el.classList.remove('dragging'); };
      el.onclick = function (e) { if (e.target.closest('[data-vote]')) return; editCard(B.cards.filter(function (c) { return c.id === el.dataset.card; })[0]); };
      el.onkeydown = function (e) { if (e.key === 'Enter') el.click(); };
    });
    view.querySelectorAll('.col').forEach(function (col) {
      col.ondragover = function (e) { e.preventDefault(); col.classList.add('drop'); };
      col.ondragleave = function () { col.classList.remove('drop'); };
      col.ondrop = function (e) { e.preventDefault(); col.classList.remove('drop'); var c = B.cards.filter(function (x) { return x.id === (dragId || e.dataTransfer.getData('text/plain')); })[0]; if (c && c.col !== col.dataset.col) { c.col = col.dataset.col; saveBoard(); } };
    });
    view.querySelectorAll('[data-new]').forEach(function (b) { b.onclick = function () { editCard({ col: b.dataset.new, title: '', desc: '', owner: '', due: '', label: '', votes: [] }); }; });
    view.querySelectorAll('[data-vote]').forEach(function (b) { b.onclick = function () { var c = B.cards.filter(function (x) { return x.id === b.dataset.vote; })[0], i = c.votes.indexOf(me.name); if (i >= 0) c.votes.splice(i, 1); else c.votes.push(me.name); saveBoard(); }; });
  }
  function editCard(c) {
    var offs = (cache.home && cache.home.officers) || {};
    modal(c.id ? 'Card' : 'Card nou', '<form class="stack" id="kc-f"><label class="lbl">Titlu<input class="in" name="title" required maxlength="140" value="' + esc(c.title) + '" /></label>' +
      '<label class="lbl">Detalii<textarea class="in" name="desc" rows="4">' + esc(c.desc) + '</textarea></label>' +
      '<div class="grid g2"><label class="lbl">Responsabil<input class="in" name="owner" list="dl-off" value="' + esc(c.owner) + '" /></label><label class="lbl">Termen<input class="in" type="date" name="due" value="' + esc(c.due) + '" /></label></div>' +
      '<div class="grid g2"><label class="lbl">Etichetă<select class="in" name="label">' + Object.keys(LABELS).map(function (k) { return '<option value="' + k + '"' + (c.label === k ? ' selected' : '') + '>' + LABELS[k] + '</option>'; }).join('') + '</select></label>' +
      '<label class="lbl">Coloană<select class="in" name="col">' + B.cols.map(function (x) { return '<option value="' + x.id + '"' + (c.col === x.id ? ' selected' : '') + '>' + esc(x.title) + '</option>'; }).join('') + '</select></label></div>' +
      '<datalist id="dl-off">' + Object.keys(offs).map(function (k) { return '<option value="' + esc(offs[k]) + '">'; }).join('') + '</datalist>' +
      '<div class="row" style="justify-content:space-between">' + (c.id ? '<button type="button" class="btn btn-danger" id="kc-del">Șterge</button>' : '<span></span>') + '<span class="row"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></span></div></form>', function () {
      $('kc-f').onsubmit = function (e) {
        e.preventDefault(); var f = new FormData(this);
        ['title', 'desc', 'owner', 'due', 'label', 'col'].forEach(function (k) { c[k] = f.get(k) || ''; });
        if (!c.id) { c.id = Array.from(crypto.getRandomValues(new Uint8Array(6))).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); c.by = me.name; c.at = Date.now(); B.cards.push(c); }
        closeModal(); saveBoard();
      };
      if ($('kc-del')) $('kc-del').onclick = function () { B.cards = B.cards.filter(function (x) { return x.id !== c.id; }); closeModal(); saveBoard(); };
    });
  }

  /* ═════════ Members (officers): import of the club's Excel list ═════════ */
  var nameKey = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1; }).sort().join(' '); };
  VIEWS.membri = function () {
    view.innerHTML = '<div class="grid g2"><div class="card stack"><h2>Importă lista clubului (Excel)</h2>' +
      '<p class="muted">Alege fișierul cu lista de membri (foaia cu coloanele Nume, Zile naștere, De când este în club, E-mail, Mentor, Cale educațională). Fișierul se citește aici, în browser. <b style="color:#fff">Coloana cu telefoane e ignorată și nu ajunge pe server.</b> Emailurile servesc doar la logarea cu cod.</p>' +
      '<input type="file" class="in" id="mx-file" accept=".xlsx,.xls,.csv" /><div id="mx-out"></div></div>' +
      '<div class="card stack"><h2>Alte unelte pentru membri</h2><div class="list">' +
      [['/membri', 'Profiluri și progres Pathways', 'cine n-a mai avut rol, cotizații, mentori'], ['/admin/membri', 'Import din exportul Toastmasters', 'funcții în club, credențiale, plăți'], ['/admin/ecusoane', 'Ecusoane', 'pentru ședință'], ['/admin/cuvant', 'Cuvântul serii', 'pentru gramatician']].map(function (x) {
        return '<a class="li" href="' + x[0] + '" style="color:#fff;text-decoration:none"><div class="grow"><b>' + x[1] + '</b><div class="muted small">' + x[2] + '</div></div>' + svg('ext').replace('<svg', '<svg width="16" height="16"') + '</a>';
      }).join('') + '</div></div></div>';
    $('mx-file').onchange = function () { if (this.files[0]) readExcel(this.files[0]); };
    return Promise.resolve();
  };
  function cellDate(v) { if (v instanceof Date && !isNaN(v)) return v; if (typeof v === 'number') return new Date(Math.round((v - 25569) * 86400000)); var m = /^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?$/.exec(String(v || '').trim()); if (m) return new Date(Date.UTC(m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : 2000, +m[2] - 1, +m[1], 12)); var y = /^(19|20)\d{2}$/.exec(String(v || '').trim()); if (y) return new Date(Date.UTC(+y[0], 0, 1, 12)); return null; }
  /* Minimal .xlsx reader (zip + XML, no library): returns { sheetName: rows[][] } with raw cell values.
     Dates come out as Excel serial numbers, which cellDate() converts. */
  function readXlsx(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf), eocd = -1;
    for (var i = u8.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error('Fișierul nu pare a fi un .xlsx.'));
    var n = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true), files = {};
    for (var e = 0; e < n; e++) {
      var nl = dv.getUint16(off + 28, true), xl = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true);
      files[new TextDecoder().decode(u8.subarray(off + 46, off + 46 + nl))] = { method: dv.getUint16(off + 10, true), size: dv.getUint32(off + 20, true), local: dv.getUint32(off + 42, true) };
      off += 46 + nl + xl + cl;
    }
    function text(name) {
      var f = files[name]; if (!f) return Promise.resolve('');
      var lo = f.local, start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u8.subarray(start, start + f.size);
      if (f.method === 0) return Promise.resolve(new TextDecoder().decode(data));
      return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    var xml = function (s) { return new DOMParser().parseFromString(s, 'application/xml'); };
    var colNum = function (ref) { var c = ref.replace(/\d+/g, ''), v = 0; for (var i = 0; i < c.length; i++) v = v * 26 + c.charCodeAt(i) - 64; return v - 1; };
    return Promise.all([text('xl/workbook.xml'), text('xl/_rels/workbook.xml.rels'), text('xl/sharedStrings.xml')]).then(function (r) {
      var wb = xml(r[0]), rels = xml(r[1]), shared = [];
      if (r[2]) [].forEach.call(xml(r[2]).getElementsByTagName('si'), function (si) { shared.push([].map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join('')); });
      var target = {}; [].forEach.call(rels.getElementsByTagName('Relationship'), function (x) { target[x.getAttribute('Id')] = x.getAttribute('Target'); });
      var sheets = [].map.call(wb.getElementsByTagName('sheet'), function (sh) {
        var rid = sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        var t = (target[rid] || '').replace(/^\/?(xl\/)?/, '');
        return { name: sh.getAttribute('name'), path: 'xl/' + t };
      });
      return Promise.all(sheets.map(function (sh) { return text(sh.path); })).then(function (docs) {
        var out = { _order: sheets.map(function (s) { return s.name; }) };
        docs.forEach(function (d, i) {
          var rows = [];
          [].forEach.call(xml(d).getElementsByTagName('row'), function (row) {
            var ri = +row.getAttribute('r') - 1, cells = rows[ri] = [];
            [].forEach.call(row.getElementsByTagName('c'), function (c) {
              var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = null;
              if (t === 's' && v) val = shared[+v.textContent];
              else if (t === 'inlineStr') val = [].map.call(c.getElementsByTagName('t'), function (x) { return x.textContent; }).join('');
              else if (t === 'str' || t === 'e') val = v ? v.textContent : null;
              else if (t === 'b') val = v ? v.textContent === '1' : null;
              else if (v) val = Number(v.textContent);
              cells[colNum(c.getAttribute('r'))] = val;
            });
          });
          for (var k = 0; k < rows.length; k++) rows[k] = rows[k] || [];
          out[sheets[i].name] = rows;
        });
        return out;
      });
    });
  }
  function readExcel(file) {
    var out = $('mx-out'); out.innerHTML = '<p class="muted">Citesc fișierul…</p>';
    file.arrayBuffer().then(readXlsx).then(function (wb) {
      {
        var rows = null, head = -1, cols = null;
        wb._order.some(function (sn) {
          var r = wb[sn];
          for (var i = 0; i < Math.min(r.length, 6); i++) {
            var h = (r[i] || []).map(function (x) { return String(x || '').toLowerCase(); });
            var ni = h.findIndex(function (x) { return x.trim() === 'nume'; }), ei = h.findIndex(function (x) { return x.indexOf('mail') >= 0; });
            if (ni >= 0 && ei >= 0) {
              rows = r; head = i;
              cols = { name: ni, email: ei, bday: h.findIndex(function (x) { return x.indexOf('naștere') >= 0 || x.indexOf('nastere') >= 0; }),
                since: h.findIndex(function (x) { return x.indexOf('club') >= 0; }), mentor: h.findIndex(function (x) { return x.indexOf('mentor') >= 0; }),
                path: h.findIndex(function (x) { return x.indexOf('cale') >= 0; }) };
              return true;
            }
          }
          return false;
        });
        if (!rows) throw new Error('Nu am găsit o foaie cu coloanele Nume și E-mail.');
        var list = [];
        for (var i = head + 1; i < rows.length; i++) {
          var r = rows[i] || [], name = String(r[cols.name] || '').trim().replace(/\s+/g, ' ');
          if (!name) continue;
          var bd = cols.bday >= 0 ? cellDate(r[cols.bday]) : null, since = cols.since >= 0 ? cellDate(r[cols.since]) : null;
          list.push({ name: name,
            emails: String(r[cols.email] || '').toLowerCase().split(/[\s,;]+/).filter(function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }),
            birthday: bd ? String(bd.getUTCDate()).padStart(2, '0') + '.' + String(bd.getUTCMonth() + 1).padStart(2, '0') : '',
            memberSince: since ? since.toISOString().slice(0, 10) : '',
            mentor: cols.mentor >= 0 ? String(r[cols.mentor] || '').trim() : '', enrolled: cols.path >= 0 ? String(r[cols.path] || '').trim() : '' });
        }
        return fetch('/api/members?action=roster', { credentials: 'same-origin' }).then(function (x) { return x.ok ? x.json() : { members: [] }; }).then(function (ro) {
          var cur = (ro.members || []).map(function (m) { var o = Object.assign({}, m); delete o.pathways; return o; });
          var byKey = {}; cur.forEach(function (m) { byKey[nameKey(m.name)] = m; if (m.fullName) byKey[nameKey(m.fullName)] = m; });
          var added = 0, updated = 0;
          list.forEach(function (x) {
            var m = byKey[nameKey(x.name)];
            if (!m) { cur.push(x); byKey[nameKey(x.name)] = x; added++; return; }
            m.emails = Array.from(new Set((m.emails || []).concat(x.emails))); ['birthday', 'mentor', 'memberSince', 'enrolled'].forEach(function (f) { if (x[f]) m[f] = x[f]; }); updated++;
          });
          var noEmail = list.filter(function (x) { return !x.emails.length; }).map(function (x) { return x.name; });
          out.innerHTML = '<div class="stack" style="margin-top:6px"><p><b>' + list.length + '</b> membri în fișier: <b>' + updated + '</b> actualizați, <b>' + added + '</b> noi. Lista finală: ' + cur.length + ' membri.</p>' +
            (noEmail.length ? '<p class="muted small">Fără email (nu se vor putea loga): ' + esc(noEmail.join(', ')) + '</p>' : '') +
            '<table class="table"><thead><tr><th>Nume</th><th>Email</th><th>Ziua</th><th>Mentor</th></tr></thead><tbody>' + list.slice(0, 60).map(function (x) { return '<tr><td>' + who(x.name) + '</td><td>' + (x.emails.length ? '✓' : '<span class="muted">-</span>') + '</td><td>' + esc(x.birthday) + '</td><td>' + esc(x.mentor) + '</td></tr>'; }).join('') + '</tbody></table>' +
            '<button class="btn btn-gold" id="mx-go">Salvează lista</button></div>';
          $('mx-go').onclick = function () {
            this.disabled = true;
            fetch('/api/members?action=import', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ members: cur, leftOut: ro.leftOut || [], syncAgenda: true }) })
              .then(function (x) { return x.json().then(function (j) { if (!x.ok) throw new Error(j.error || 'Eroare ' + x.status); return j; }); })
              .then(function (j) { toast('Lista e salvată: ' + j.count + ' membri.'); cache.home = null; out.innerHTML = '<p class="pill good">Salvat. Membrii cu email se pot loga acum cu cod.</p>'; })
              .catch(function (e) { fail(e); $('mx-go').disabled = false; });
          };
        });
      }
    }).catch(function (e) { out.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  }

  /* ═════════ Settings (officers) ═════════ */
  VIEWS.setari = function () {
    return Promise.all([api('forms'), role() === 'admin' && me.env !== 'production' ? api('devlink').catch(function () { return null; }) : Promise.resolve(null)]).then(function (r) {
      var f = r[0].forms, dev = r[1];
      var timerRows = Object.keys(f.timer).map(function (k) { return '<tr><td>' + esc(TIMER_LABEL[k] || k) + '</td>' + [0, 1, 2].map(function (i) { return '<td><input class="in in-sm" type="number" step="0.25" min="0.25" max="30" data-t="' + k + '|' + i + '" value="' + f.timer[k][i] + '" style="width:76px" /></td>'; }).join('') + '</tr>'; }).join('');
      view.innerHTML = '<div class="grid g2" style="align-items:start"><div class="card stack"><h2>Formularele de roluri</h2>' +
        '<label class="lbl">Tema formularelor<select class="in" id="s-theme">' + [['navy', 'Navy'], ['maroon', 'Maroon'], ['gold', 'Auriu'], ['light', 'Luminos'], ['contrast', 'Contrast mare']].map(function (t) { return '<option value="' + t[0] + '"' + (f.theme === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
        '<div><span class="lbl">Roluri incluse</span><div class="row" style="margin-top:6px">' + FORM_TABS.map(function (t) { return '<label class="pill"><input type="checkbox" data-r="' + t[0] + '"' + (f.roles[t[0]] ? ' checked' : '') + ' /> ' + t[1] + '</label>'; }).join('') + '</div></div>' +
        '<div><span class="lbl">Limitele cronometrului (minute: verde, galben, roșu)</span><table class="table"><thead><tr><th>Tip</th><th>Verde</th><th>Galben</th><th>Roșu</th></tr></thead><tbody>' + timerRows + '</tbody></table></div>' +
        '<label class="lbl">Cuvinte de umplutură pentru Ah-counter (separate prin virgulă)<input class="in" id="s-fill" value="' + esc(f.fillers.join(', ')) + '" /></label>' +
        '<label class="lbl">Categorii de vot (câte una pe rând)<textarea class="in" id="s-vote" rows="3">' + esc(f.vote.join('\n')) + '</textarea></label>' +
        '<div class="row"><button class="btn btn-gold" id="s-save">Salvează</button></div></div>' +
        '<div class="stack" style="gap:14px">' + (dev ? '<div class="card stack"><h2>Link de dev fără parolă</h2><p class="muted">Merge doar pe deploy-urile de test (dev/preview), niciodată pe site-ul public. Cine are linkul intră ca admin și vede datele reale, așa că nu-l posta public.</p><input class="in" readonly id="s-dev" value="' + esc(dev.url) + '" /><div class="row"><button class="btn btn-ghost" id="s-copy">Copiază linkul</button></div>' + (dev.fixed ? '' : '<p class="muted small">Linkul e derivat din secretul serverului. Ca să-l schimbi, setează DEV_ACCESS_TOKEN în Vercel (Preview).</p>') + '</div>' : '') +
        '<div class="card stack"><h2>Cine ce vede</h2><div class="list"><div class="li"><span class="pill gold">Admin</span><span class="grow">Președinte, VP Educație și emailurile din ADMIN_EMAILS. Tot, plus statistici și „Vezi ca”.</span></div><div class="li"><span class="pill">Ofițer</span><span class="grow">Membrii comitetului: board de idei, membri, setări, agenda maker, rezultatele formularelor.</span></div><div class="li"><span class="pill">Membru</span><span class="grow">Acasă, înscriere la roluri, formulare, calendar, diplome.</span></div></div></div></div></div>';
      $('s-save').onclick = function () {
        var forms = { theme: $('s-theme').value, roles: {}, timer: {}, fillers: $('s-fill').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean), vote: $('s-vote').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean) };
        view.querySelectorAll('[data-r]').forEach(function (c) { forms.roles[c.dataset.r] = c.checked; });
        view.querySelectorAll('[data-t]').forEach(function (i) { var p = i.dataset.t.split('|'); (forms.timer[p[0]] = forms.timer[p[0]] || [])[+p[1]] = +i.value; });
        api('forms-save', { forms: forms }).then(function () { toast('Setările formularelor sunt salvate.'); }).catch(fail);
      };
      if ($('s-copy')) $('s-copy').onclick = function () { navigator.clipboard.writeText($('s-dev').value).then(function () { toast('Link copiat.'); }); };
    });
  };

  /* ── Boot ── */
  api('me').then(start).catch(function () { showLogin(); });
})();
