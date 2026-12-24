/* Club dashboard: sign-in, home and modules. Talks to /api/dash (and /api/members for the roster import). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var view = $('view'), MAIN = view;   // view: where a page draws (a tab's body on the Club page); MAIN: the page area
  var me = null, viewAs = '', cache = {}, realMe = null;
  try { viewAs = sessionStorage.getItem('tm-viewas') || ''; } catch (e) { /* private mode */ }
  // Dev links open straight into "Vezi ca" (/dashboard?as=vpe); the server still checks the real rights
  var asQ = new URLSearchParams(location.search).get('as');
  if (asQ !== null) {
    viewAs = /^[a-z]{2,6}$/.test(asQ) || /^m:[\w-]{1,80}$/.test(asQ) ? asQ : '';
    try { sessionStorage.setItem('tm-viewas', viewAs); } catch (e) { /* private mode */ }
    history.replaceState(null, '', location.pathname + location.hash);
  }
  // Language: dashboard-i18n.js reads tmt_lang (shared with the site) and translates the page; dates are
  // formatted here, in the chosen language
  var EN_UI = window.TM_LANG === 'en';
  var MONTHS = EN_UI ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    : ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
  var DOW = EN_UI ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
  var ROLE_NAME = { admin: 'Admin', ofiter: 'Ofițer', membru: 'Membru' };
  var OFF_LABEL = { pres: 'Președinte', vpe: 'VP Educație', vpm: 'VP Membri', vppr: 'VP Relații Publice', treas: 'Trezorier', saa: 'Sergent', sec: 'Secretar', ipp: 'Președinte precedent' };
  var COMMITTEE_INFO = {
    pres: { title: 'Președinte', person: 'Robert Cernea', duties: ['Conduce și coordonează întâlnirile clubului', 'Dezvoltă echipa de lideri și susține membrii', 'Stabilește direcția strategică și viziunea clubului'], social: 'https://www.linkedin.com/in/robert-cernea/', network: 'LinkedIn' },
    vpe: { title: 'Vicepreședinte Educație', person: 'Olga Lancea', duties: ['Coordonează programul educațional al clubului', 'Planifică discursurile și rolurile din întâlniri', 'Sprijină dezvoltarea și progresul membrilor'], social: 'https://www.linkedin.com/in/olga-lancea/', network: 'LinkedIn' },
    vpm: { title: 'Vicepreședinte Membri', person: 'Ionuț Cornean', duties: ['Recrutează și integrează membri noi în club', 'Menține contactul cu membrii și le oferă suport', 'Recunoaște contribuțiile și motivează implicarea membrilor'], social: 'https://www.linkedin.com/in/ionut-cornean/', network: 'LinkedIn' },
    vppr: { title: 'Vicepreședinte Relații Publice', person: 'Lavinia Borza', duties: ['Promovează clubul pe rețelele sociale și în comunitate', 'Dezvoltă parteneriate și relații cu organizații externe', 'Gestionează comunicarea și imaginea publică a clubului'], social: 'https://www.instagram.com/laviniaborza.marketing/', network: 'Instagram' },
    sec: { title: 'Secretar', person: 'Tudor Chiu', duties: ['Gestionează documentele și procesele verbale ale clubului', 'Păstrează evidența ședințelor și a deciziilor boardului', 'Administrează corespondența și arhiva clubului'], social: 'https://www.linkedin.com/in/tudor-chiu-181b3b182/', network: 'LinkedIn' },
    treas: { title: 'Trezorier', person: 'Mihaela Cristina', duties: ['Administrează și gestionează finanțele clubului', 'Întocmește bugetul anual și rapoartele financiare', 'Asigură transparența financiară și respectarea procedurilor financiare ale organizației'], social: 'https://www.linkedin.com/in/mihaela-cristina-867092276/', network: 'LinkedIn' },
    saa: { title: 'Sergent', person: 'Sergiu Spătar', duties: ['Menține ordinea și disciplina în timpul întâlnirilor', 'Asigură desfășurarea fluentă a ședințelor de club', 'Oferă sprijin liderilor de rol și membrilor atunci când este necesar'], social: 'https://www.linkedin.com/in/sergiu-sp%C4%83tar-534947216/', network: 'LinkedIn' },
    ipp: { title: 'Fost Președinte', person: 'Adriana Stamatin', duties: ['Oferă continuitate și consultanță echipei de conducere', 'Susține dezvoltarea strategică pe termen lung a clubului', 'Este mentor și resursă pentru liderii clubului'], social: 'https://www.linkedin.com/in/stamatin-adriana-michaela-57236590/', network: 'LinkedIn' }
  };

  function fmtDate(ymd, withDow) {
    var d = new Date(ymd + 'T12:00:00');
    return (withDow ? DOW[d.getDay()] + ', ' : '') + d.getDate() + ' ' + MONTHS[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
  }
  // "Membru din" shows only the month and year ("aprilie 2023"): the day carries no meaning
  var fmtMonth = function (ymd) { var d = new Date(String(ymd).slice(0, 7) + '-15T12:00:00'); return isNaN(d) ? '' : MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
  // Last / next role: just the day and month, "09.12"
  var fmtDM = function (ymd) { return String(ymd).slice(8, 10) + '.' + String(ymd).slice(5, 7); };
  var DOW3 = EN_UI ? ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] : ['dum', 'lun', 'mar', 'mie', 'joi', 'vin', 'sâm'];
  var fmtShort = function (ymd) { var d = new Date(ymd + 'T12:00:00'); return DOW3[d.getDay()].charAt(0).toUpperCase() + DOW3[d.getDay()].slice(1) + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) + '.'; };
  var phone = function () { return window.matchMedia('(max-width: 900px)').matches; };
  var todayYmd = function () { return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Bucharest' }); };
  // "Vezi ca" (admin only): a position (pres, vpe, ...) or "membru"; the server applies the same rights
  // or "m:<id>", one specific member with that person's own role
  var person = function () {
    if (!/^m:/.test(viewAs) || !realMe || !realMe.people) return null;
    var id = viewAs.slice(2);
    return realMe.people.filter(function (p) { return p.id === id; })[0] || null;
  };
  var role = function () {
    if (viewAs === 'membru') return 'membru';
    if (/^m:/.test(viewAs)) { var p = person(); return p ? p.role : 'membru'; }
    if (viewAs) return 'ofiter';
    return (me && me.role) || 'membru';
  };
  var officer = function () { return role() === 'admin' || role() === 'ofiter'; };
  // The position currently shown: the "Vezi ca" one when testing, else the member's own
  var posNow = function () {
    if (viewAs === 'membru') return '';
    if (/^m:/.test(viewAs)) { var p = person(); return (p && p.pos) || ''; }
    if (viewAs) return viewAs;
    return (me && me.pos) || '';
  };
  // Badges are printed by the Sergeant at Arms; admins keep access
  // Site admins (Tudor, Robert) also manage the site: blog, statistics, member import
  var siteAdmin = function () { return !!(realMe && realMe.board) && !viewAs; };
  var blogAdmin = function () { return !!(realMe && realMe.blog) && !viewAs; };   // editorul de articole: Tudor și contul clubului
  var canBadges = function () { return role() === 'admin' || posNow() === 'saa'; };
  // Diplomas belong to the President, VPE and VPM (and to admins signed in without a position, e.g. the board password)
  var DIPLOMA_POS = ['pres', 'vpe', 'vpm'];
  var canDiplomas = function () { return me && (DIPLOMA_POS.indexOf(me.pos) >= 0 || (!me.pos && role() === 'admin')); };
  var allowed = function (r, routing) { return (!r.blog || blogAdmin()) && (!r.site || siteAdmin()) && (!r.off || officer()) && (!r.dip || canDiplomas()) && (!r.ment || (me && (me.mentees > 0 || (routing && me.mentees == null)))); };
  var initials = function (n) { return String(n || '?').split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); };
  // Avatar content: the member's photo when there is one (member-photos.js), else the initials
  // Phones (touch): a text field opens the keyboard. Used by the keyboard handling below and by modal().
  var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var isField = function (el) {
    return !!el && (/^(TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable ||
      (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|color|range|hidden)$/i.test(el.type)));
  };
  var face = function (n) { return (window.TM_PHOTOS && window.TM_PHOTOS.img(n)) || initials(n); };
  // Small round avatar + name, for lists and tables
  var who = function (n, px) {
    px = px || 22;
    return '<span class="who-chip" data-person="' + esc(n) + '" role="button" tabindex="0"><span class="avatar" style="width:' + px + 'px;height:' + px + 'px;font-size:' + Math.round(px * 0.4) + 'px;border-radius:50%;overflow:hidden">' + face(n) + '</span><span class="wc-n">' + esc(n) + '</span></span>';
  };

  function apiFetch(action, body, query) {
    var opts = { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } };
    if (viewAs && action !== 'me') opts.headers['X-View-As'] = viewAs;
    if (body !== undefined) { opts.method = 'POST'; opts.body = JSON.stringify(body); }
    return fetch('/api/dash?action=' + action + (query || ''), opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || 'Eroare ' + r.status); e.status = r.status; e.data = j; throw e; }
        return j;
      });
    });
  }
  /* Reads are served from a cache at once and refreshed in the background (stale-while-revalidate):
     moving between pages doesn't wait for the server. When the fresh copy differs, the page redraws
     itself in place. After a write every entry is shown once more and refreshed right away.
     Kept in sessionStorage, so a reload is instant too; signing out or a 401 empties it. */
  var AC = {}, ACK = 'tm-dash-cache', NOCACHE = { code: 1, verify: 1, logout: 1, devlink: 1, 'reminder-preview': 1, 'form-results': 1, 'statistics-draft': 1, devices: 1, 'devices-all': 1, blog: 1, 'blog-get': 1, rsvp: 1, 'pw-queue': 1, notif: 1, 'place-search': 1 };
  try { AC = JSON.parse(sessionStorage.getItem(ACK) || '{}') || {}; } catch (e) { AC = {}; }
  var acSaveT = null;
  function acSave() { clearTimeout(acSaveT); acSaveT = setTimeout(function () { try { sessionStorage.setItem(ACK, JSON.stringify(AC)); } catch (e) { /* full: memory only */ } }, 300); }
  function acClear() { AC = {}; try { sessionStorage.removeItem(ACK); } catch (e) { /* ignore */ } }
  function acStale() { Object.keys(AC).forEach(function (k) { AC[k].t = 0; }); }
  var inflight = {}, freshT = null;
  // The session ended on the server (signed out from another device, or expired): back to the sign-in screen
  function signedOut(e) {
    acClear();
    if (!realMe) return;
    realMe = null;
    closeModal(); showLogin();
    toast(e.message || 'Intră din nou.', true);
  }
  function api(action, body, query) {
    if (body !== undefined || NOCACHE[action]) {
      return apiFetch(action, body, query).then(function (j) {
        if (action === 'verify' || action === 'logout') acClear(); else if (body !== undefined) { acStale(); if (!/^notif/.test(action) && typeof ntRefresh === 'function') ntRefresh(); }
        return j;
      },
        function (e) { if (e.status === 401) signedOut(e); throw e; });
    }
    var key = action + (query || '') + '|' + (action === 'me' ? '' : viewAs), hit = AC[key];
    function load() {
      if (!inflight[key]) {
        inflight[key] = apiFetch(action, undefined, query).then(function (j) {
          var str = JSON.stringify(j), old = AC[key];
          AC[key] = { t: Date.now(), s: str }; acSave();
          if (old && old.s !== str && action !== 'me') dataChanged();
          return j;
        }, function (e) { if (e.status === 401) signedOut(e); throw e; })
          .then(function (j) { delete inflight[key]; return j; }, function (e) { delete inflight[key]; throw e; });
      }
      return inflight[key];
    }
    if (hit && (hit.t === 0 || Date.now() - hit.t < 30 * 60000)) {
      if (Date.now() - hit.t > 10000) load().catch(function () { /* keep what is on screen */ });
      return Promise.resolve(JSON.parse(hit.s));
    }
    return load().then(function (j) { return JSON.parse(JSON.stringify(j)); });
  }
  // Fresh data differs from what is on screen: redraw, unless the user is typing or a dialog is open
  function dataChanged() {
    clearTimeout(freshT);
    freshT = setTimeout(function () {
      var a = document.activeElement;
      if (!$('modal').hidden || !$('sheet').hidden || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && view.contains(a))) return;
      if (typeof redraw === 'function') redraw();
    }, 120);
  }
  // After the first page, warm the cache for the pages people open next
  function prefetch() {
    var go = function () {
      ['home', 'meetings', 'events', 'my'].concat(officer() ? ['statistics', 'ws'] : []).forEach(function (a, i) {
        setTimeout(function () { api(a).catch(function () { /* not allowed for this role */ }); }, i * 150);
      });
    };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200);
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
    clearTimeout(closeT); $('modal').classList.remove('closing');
    $('modal-title').textContent = title; $('modal-body').innerHTML = html; $('modal').hidden = false;
    if (onMount) onMount($('modal-body'));
    // Forms put the cursor in the first field; views like the profile focus the title (no phone keyboard)
    var f = $('modal-body').querySelector('[data-nofocus]') ? null : $('modal-body').querySelector('input,textarea,select,button');
    // On a phone a text field is not focused on open: the keyboard would pop up while the sheet slides in
    if (f && coarse && isField(f)) f = null;
    if (f) f.focus(); else { $('modal-title').tabIndex = -1; $('modal-title').focus(); }
  }
  // The same card as on the site (despre-noi): the photo, a white panel with the name and the role,
  // then the navy panel with the duties and the social link
  var SOCIAL_ICON = {
    LinkedIn: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
    Instagram: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z',
  };
  // Anyone's card (data-person anywhere in MyToast): the photo with the club position and the name, role
  // counts, birthday, mentor, mentees, path; for an officer also the duties from the site and the social link.
  // It opens at once with what is known and fills in from ?action=person.
  var BDAY = function (dm) { var x = /^(\d{2})\.(\d{2})$/.exec(dm || ''); return x ? (+x[1]) + ' ' + MONTHS[+x[2] - 1] : ''; };
  function personHtml(name, pos, p) {
    var info = COMMITTEE_INFO[pos] || null;
    var roleName = info ? info.title : (p && p.position) || (p && p.found === false ? 'Invitat' : 'Membru');
    var hero = '<div class="cp-hero"><div class="cp-photo">' + face(name) + '</div>' +
      '<div class="cp-id"><span class="cp-role">' + esc(roleName) + '</span><b class="cp-name">' + esc(name) + '</b></div></div>';
    var body = '';
    if (!p) body = '<p class="muted small cp-loading">Se încarcă profilul…</p>';
    else if (p.error) body = '<p class="muted small">' + esc(p.error) + '</p>';
    else if (!p.found) body = info ? '' : '<p class="muted small">Nu e în lista membrilor clubului.</p>';
    else {
      var stat = function (v, l) { return '<div><b>' + v + '</b><span>' + l + '</span></div>'; };
      body += '<div class="cp-stats">' + stat(p.roles || 0, (p.roles === 1 ? 'rol' : 'roluri')) + stat(p.speeches || 0, (p.speeches === 1 ? 'discurs' : 'discursuri')) +
        stat(p.lastRole ? esc(fmtDM(p.lastRole)) : '-', 'ultimul rol') + '</div>';
      var cur = (p.paths || []).filter(function (x) { return x.current; })[0] || (p.paths || [])[0];
      var row = function (l, v) { return v ? '<div class="cp-fact"><dt>' + l + '</dt><dd>' + v + '</dd></div>' : ''; };
      var chips = function (list) { return list.map(function (n) { return who(n, 22); }).join(''); };
      body += '<dl class="cp-facts">' +
        row('Ziua de naștere', esc(BDAY(p.birthday))) +
        row('Mentor', p.mentor ? who(p.mentor, 22) : '') +
        row(p.mentees.length === 1 ? 'Mentee' : 'Mentees', chips(p.mentees || [])) +
        row('Path', cur ? esc(cur.name) + (cur.level ? ' <span class="muted">· nivelul ' + cur.level + '</span>' : '') : '') +
        row('Membru din', esc(p.memberSince ? fmtMonth(p.memberSince) : '')) +
        row('Member ID', p.customerId ? '<b class="cid">' + esc(p.customerId) + '</b>' : '') +
        row('Următorul rol', p.nextRole ? esc(fmtDate(p.nextRole)) : '') + '</dl>';
    }
    var check = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
    var duties = info ? '<p class="cp-label">În comitet</p><ul class="cp-duties">' +
      info.duties.map(function (d) { return '<li><span class="cp-ic">' + check + '</span><span>' + esc(d) + '</span></li>'; }).join('') + '</ul>' : '';
    var icon = info && SOCIAL_ICON[info.network] ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + SOCIAL_ICON[info.network] + '"/></svg>' : '';
    var social = info && info.social && name.toLowerCase() === info.person.toLowerCase()
      ? '<a class="cp-btn cp-' + esc(info.network.toLowerCase()) + '" href="' + info.social + '" target="_blank" rel="noopener noreferrer">' + icon + esc(info.network) + '</a>' : '';
    // Officers can open that position's MyToast (read-only for the others' positions)
    var page = info && officer() ? '<button type="button" class="cp-btn cp-ghost" data-cp-page="' + esc(pos) + '">Pagina funcției</button>' : '';
    // Admin and VPM: edit the member's details (name, Pathways, mentor, dates) right from the card
    if (p && p.found && p.editId) page += '<button type="button" class="cp-btn cp-ghost" data-cp-edit="' + esc(p.editId) + '">Editează profilul</button>';
    return '<article class="committee-profile" data-nofocus>' + hero + '<div class="cp-body">' + body + duties +
      (social || page ? '<div class="cp-actions">' + social + page + '</div>' : '') + '</div></article>';
  }
  function personMount(el) {
    var b = el.querySelector('[data-cp-page]');
    if (b) b.onclick = function () { closeModal(); location.hash = '#rol/' + b.dataset.cpPage; };
    var ed = el.querySelector('[data-cp-edit]');
    if (ed) ed.onclick = function () {
      ed.disabled = true;
      api('members').then(function (r) {
        MB = r;
        var m = MB.members.filter(function (x) { return x.id === ed.dataset.cpEdit; })[0];
        if (!m) { ed.disabled = false; return toast('Membrul nu mai e în listă.', true); }
        memberModal(m, function () { route(); });   // after saving, the page under the card shows the new details
      }).catch(function (er) { ed.disabled = false; fail(er); });
    };
  }
  function showPerson(name, pos) {
    name = String(name || '').trim();
    if (!name) return;
    pos = pos || '';
    modal(name, personHtml(name, pos, null), personMount);
    api('person', undefined, '&name=' + encodeURIComponent(name)).then(function (p) {
      if ($('modal').hidden || $('modal-title').textContent !== name) return;
      $('modal-body').innerHTML = personHtml(name, (p && p.pos) || pos, p || { found: false });
      personMount($('modal-body'));
    }, function (e) {
      if ($('modal').hidden || $('modal-title').textContent !== name) return;
      $('modal-body').innerHTML = personHtml(name, pos, { error: (e && e.message) || 'Profilul nu s-a putut încărca.' });
      personMount($('modal-body'));
    });
  }
  // One handler for every name and avatar marked data-person (not inside the board's cards or the
  // members list, which have their own tap)
  function personTarget(e) { var t = e.target.closest && e.target.closest('[data-person]'); return t && !t.closest('[data-card], [data-mb]') ? t : null; }
  document.addEventListener('click', function (e) {
    var t = personTarget(e);
    if (!t) return;
    e.preventDefault();
    showPerson(t.dataset.person, t.dataset.pos);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = personTarget(e);
    if (!t || t !== e.target) return;
    e.preventDefault();
    showPerson(t.dataset.person, t.dataset.pos);
  });
  swipeClose(document.querySelector('.modal-card'), function () { closeModal(); });
  var closeT = null;
  function closeModal() {
    var m = $('modal');
    if (m.hidden || m.classList.contains('closing')) return;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    m.classList.add('closing');
    closeT = setTimeout(function () { m.classList.remove('closing'); m.hidden = true; }, still ? 0 : 170);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal') || e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('modal').hidden) closeModal(); });

  /* ── Icons (24px, 1.75 stroke) ── */
  var P = {
    home: 'M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
    pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zM12 12.5a3 3 0 100-6 3 3 0 000 6z',
    clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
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
    comment: 'M21 11.5a8.4 8.4 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.4 8.4 0 01-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.4 8.4 0 013.8-.9h.5a8.5 8.5 0 018 8v.5z',
    vote: 'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9',
    word: 'M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14zM8 7h8M8 11h6',
    stats: 'M3 3v18h18M7 15l4-4 3 3 5-6',
    globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18',
    blog: 'M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4 12.5-12.5z',
    ext: 'M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3',
    path2: 'M12 20l-7-7 3-3 4 4 8-8 3 3z',
    grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    mentor: 'M8 11a3 3 0 100-6 3 3 0 000 6zM17 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM2 20c0-3.3 2.7-5 6-5s6 1.7 6 5M14.5 15.5c.8-.3 1.6-.5 2.5-.5 2.8 0 5 1.5 5 4.5',
    cake: 'M20 21v-8a2 2 0 00-2-2H6a2 2 0 00-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01',
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + P[k] + '"/></svg>'; };

  /* ── Routes ── */
  var ROUTES = [
    { id: 'home', t: 'MyToast', ic: 'home', tab: 1 },
    { id: 'roluri', t: 'Înscriere la roluri', short: 'Roluri', ic: 'roles', tab: 1 },
    { id: 'formulare', t: 'Formulare roluri', short: 'Formulare', ic: 'forms', tab: 1 },
    { id: 'calendar', t: 'Calendar', ic: 'cal', tab: 1 },
    { id: 'statistici', t: 'Statistici ședințe', short: 'Stats', ic: 'stats', tab: 1, off: 1 },   // the board only
    { id: 'parcurs', t: 'Parcursul meu', short: 'Parcurs', ic: 'path2', tab: 1 },
    { id: 'club', t: 'Club', ic: 'users', tab: 1 },
    { id: 'diplome', t: 'Diplome', ic: 'dip', dip: 1 },
    { id: 'blog', t: 'Articole blog', short: 'Blog', ic: 'blog', blog: 1 },
    { id: 'site', t: 'Administrare site', short: 'Site', top: 'Admin', ic: 'globe', site: 1 },
    { sep: 'Ofițeri', off: 1 },
    { id: 'rol', t: 'MyToast de rol', ic: 'stats', off: 1 },
    { id: 'board', t: 'Board idei', top: 'Board', ic: 'board', off: 1 },
    { id: 'setari', t: 'Setări', ic: 'cog', off: 1 },
  ];
  // In the menus the blog sits inside Administrare site for the site admins
  var inNav = function (r) { return allowed(r) && !(r.id === 'blog' && siteAdmin()); };
  var TY_ICON = (window.MyToastToasty && window.MyToastToasty.icon) || '';
  // Agenda maker: officers, and a member who is the approved Toastmaster of a coming meeting (it opens on that meeting)
  function agendaHref() {
    if (officer()) return '/admin/agenda';
    var d = me && me.tmDates && me.tmDates[0];
    return d ? '/admin/agenda?date=' + d : '';
  }
  function renderNav(cur) {
    if (cur === 'blog' && siteAdmin()) cur = 'site';
    var nav = ROUTES.filter(inNav).map(function (r) {
      if (r.sep) return '<div class="sep">' + r.sep + '</div>';
      return '<a href="#' + r.id + '"' + (r.id === cur ? ' aria-current="page"' : '') + '>' + svg(r.ic) + r.t + '</a>';
    }).join('');
    nav += '<div class="sep">Unelte</div>' + '<a href="#" data-toasty>' + TY_ICON + 'Întreabă-l pe Toasty</a>' +
      (agendaHref() ? '<a href="' + agendaHref() + '">' + svg('agenda') + 'Agenda maker</a>' : '') +
      '<a href="/admin/cuvant">' + svg('word') + 'Cuvântul serii</a>' +
      (canBadges() ? '<a href="/admin/ecusoane">' + svg('badge') + 'Ecusoane</a>' : '') +
      '<a href="https://toastmasters.org/login" target="_blank" rel="noopener">' + svg('path') + 'Pathways Basecamp</a>';
    $('nav').innerHTML = nav;
    // Floating dock (phones): 4 places + Meniu. Officers get their role dashboard, members "Parcursul meu".
    var dock = [['home', 'home', 'MyToast'], ['roluri', 'roles', 'Roluri'], officer() ? ['rol', 'stats', 'Rolul meu'] : ['parcurs', 'path2', 'Parcurs'], ['calendar', 'cal', 'Calendar']];
    var inDock = dock.some(function (d) { return d[0] === cur; });
    $('tabbar').innerHTML = dock.map(function (d) {
      return '<a href="#' + d[0] + (d[0] === 'rol' && me && me.pos ? '/' + me.pos : '') + '"' + (d[0] === cur ? ' aria-current="page"' : '') + '>' + svg(d[1]) + '<span>' + d[2] + '</span></a>';
    }).join('') + '<button type="button" id="dock-more"' + (!inDock ? ' aria-current="page"' : '') + ' aria-haspopup="dialog">' + svg('grid') + '<span>Meniu</span></button>';
    $('dock-more').onclick = openSheet;
  }
  /* ── Phone menu: a sheet that rises from the dock ── */
  function openSheet() {
    var cur = (location.hash || '#home').slice(1).split('/')[0];
    if (cur === 'blog' && siteAdmin()) cur = 'site';
    var items = ROUTES.filter(inNav).map(function (r) {
      if (r.sep) return '</div><div class="sep">' + r.sep + '</div><div class="sheet-grid sg">';
      return '<a href="#' + r.id + (r.id === 'rol' && me.pos ? '/' + me.pos : '') + '"' + (r.id === cur ? ' aria-current="page"' : '') + '>' + svg(r.ic) + '<span>' + (r.short || r.t) + '</span></a>';
    }).join('');
    var tools = '<a href="#" data-toasty>' + TY_ICON + '<span>Toasty</span></a>' + (agendaHref() ? '<a href="' + agendaHref() + '">' + svg('agenda') + '<span>Agenda maker</span></a>' : '') + '<a href="/admin/cuvant">' + svg('word') + '<span>Cuvântul serii</span></a>' +
      (canBadges() ? '<a href="/admin/ecusoane">' + svg('badge') + '<span>Ecusoane</span></a>' : '') +
      '<a href="https://toastmasters.org/login" target="_blank" rel="noopener">' + svg('path') + '<span>Basecamp</span></a>';
    $('sheet-body').innerHTML = '<div class="sheet-who"><span class="avatar" style="width:44px;height:44px;border-radius:14px;overflow:hidden">' + face(me.name) + '</span><span class="grow"><b>' + esc(me.name) + '</b><small>' + esc($('who-role').textContent) + '</small></span><button class="btn btn-ghost btn-sm" type="button" id="sh-out">Ieși</button></div>' +
      (realMe && realMe.role === 'admin' ? '<label class="lbl sheet-va">Vezi ca<select class="in" id="sh-va">' + $('sel-viewas').innerHTML + '</select></label>' : '') +
      '<div class="sheet-grid sg">' + items + '</div><div class="sep">Unelte</div><div class="sheet-grid sg">' + tools + '</div>';
    if ($('sh-va')) { $('sh-va').value = $('sel-viewas').value; $('sh-va').onchange = function () { $('sel-viewas').value = this.value; $('sel-viewas').dispatchEvent(new Event('change')); closeSheet(); }; }
    $('sh-out').onclick = function () { api('logout', {}).then(function () { location.hash = ''; location.reload(); }); };
    $('sheet-body').querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeSheet); });
    $('sheet').hidden = false; requestAnimationFrame(function () { $('sheet').classList.add('open'); });
  }
  function closeSheet() { var sh = $('sheet'); sh.classList.remove('open'); setTimeout(function () { sh.hidden = true; }, 220); }
  $('sheet').addEventListener('click', function (e) { if (e.target === $('sheet')) closeSheet(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('sheet').hidden) closeSheet(); });
  // Swipe the sheet or a bottom-sheet modal down to close it
  function swipeClose(el, close) {
    var y0 = null, dy = 0;
    // Not from a field or while typing: dragging in a text field selects text, it must not move the sheet
    el.addEventListener('touchstart', function (e) { if (el.scrollTop > 0 || isField(e.target) || isField(document.activeElement)) return; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
    el.addEventListener('touchmove', function (e) { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); el.style.transform = dy ? 'translateY(' + dy + 'px)' : ''; }, { passive: true });
    el.addEventListener('touchend', function () { if (y0 == null) return; el.style.transform = ''; if (dy > 90) close(); y0 = null; });
  }
  swipeClose(document.querySelector('.sheet-card'), closeSheet);
  // Phone keyboard. iOS does not shrink the page when the keyboard opens, so a sheet pinned to the bottom
  // ends up under it. Track the visible area (visualViewport): --kb lifts the sheet above the keyboard,
  // --vvh fits it in what is left, kb-open hides the bottom menu while typing, and the focused field is
  // scrolled into sight once the keyboard is up. (Android resizes the page itself: interactive-widget.)
  (function () {
    var vv = window.visualViewport, root = document.documentElement;
    function sync() {
      var kb = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
      root.style.setProperty('--kb', kb + 'px');
      if (vv) root.style.setProperty('--vvh', Math.round(vv.height) + 'px');
      root.classList.toggle('kb-open', coarse && isField(document.activeElement));
    }
    function reveal() {
      var el = document.activeElement;
      if (!coarse || !isField(el)) return;
      var r = el.getBoundingClientRect(), top = vv ? vv.offsetTop : 0, h = vv ? vv.height : window.innerHeight;
      if (r.top < top + 8 || r.bottom > top + h - 8) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    if (vv) {
      vv.addEventListener('resize', function () { sync(); reveal(); });
      vv.addEventListener('scroll', sync);
    }
    document.addEventListener('focusin', function () { sync(); setTimeout(reveal, 350); });
    document.addEventListener('focusout', function () { setTimeout(sync, 80); });
    sync();
  })();
  var routeN = 0;
  function route() {
    var id = (location.hash || '#home').slice(1).split('/')[0];
    // Mentorat and Membri are tabs of Club now; old links still land there
    if (id === 'mentor' || id === 'membri') { location.replace('#club/' + (id === 'mentor' ? 'mentorat' : 'admin')); return; }
    view = MAIN;
    var r = ROUTES.filter(function (x) { return x.id === id && allowed(x, true); })[0] || ROUTES[0];
    renderNav(r.id);
    if (!$('sheet').hidden) closeSheet();
    setTitle(r.t, r.top || r.short);
    document.title = r.t === 'MyToast' ? 'MyToast | Timișoara Toastmasters' : r.t + ' | MyToast';
    var my = ++routeN;
    if (r.id !== 'home') ntLoad();   // Acasă loads them with its own data
    MAIN.classList.add('view-wait');
    var skelT = setTimeout(function () { if (my === routeN) { view.innerHTML = '<div class="skel"><i></i><i></i><i></i></div>'; MAIN.classList.remove('view-wait'); } }, 140);
    stopTimer();
    var shown = function () {
      if (my !== routeN) return;
      clearTimeout(skelT);
      MAIN.classList.remove('view-wait', 'view-in'); void MAIN.offsetWidth; MAIN.classList.add('view-in');
      MAIN.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      if (NT_GO) setTimeout(ntFocus, 60);
    };
    (VIEWS[r.id] || VIEWS.home)().then(shown, function (e) {
      if (e.status === 401) return showLogin();
      if (my === routeN) view.innerHTML = '<div class="card"><p class="err">' + esc(e.message) + '</p></div>';
      shown();
    });
  }
  window.addEventListener('hashchange', route);
  // The top bar's title: the full name, and on phones a short one (the bar has little room there)
  function setTitle(full, short) {
    $('page-title').innerHTML = short && short !== full ? '<span class="pt-full">' + esc(full) + '</span><span class="pt-short">' + esc(short) + '</span>' : esc(full);
  }

  // ── Notificări: the bell in the top bar (every page) and the card at the top of Acasă. The server builds them
  // (?action=notif): todo = what waits for me, by my rights; news = what is new, unread after "seen".
  var NT = null;
  function ntUnread() { return NT ? NT.news.filter(function (x) { return x.at > NT.seen; }).length : 0; }
  function ntBadge() {
    var b = $('nt-badge'), n = NT ? NT.todo.length + ntUnread() : 0;
    if (!b) return;
    b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n);
    $('b-notif').setAttribute('aria-label', 'Notificări' + (n ? ', ' + n : ''));
  }
  // Always asked fresh (no cache); what is already known shows at once and is redrawn when the answer comes
  function ntLoad() {
    var p = api('notif').then(function (r) { NT = r; ntDraw(); return r; }, function () { return null; });
    return NT ? Promise.resolve(NT) : p;
  }
  function ntSeen() {
    if (!NT || !ntUnread()) return;
    var t = Date.now();
    api('notif-seen', {}).then(function () { NT.seen = t; ntBadge(); }).catch(function () { /* stays unread */ });
  }
  var ntX = function (x) { return '<button type="button" class="nt-x" data-nthide="' + esc(x.id) + '" aria-label="Închide notificarea" title="Închide">×</button>'; };
  function ntTodoHtml(x) {
    return '<div class="li nt-li"><a class="nt-a" href="' + esc(x.link) + '">' + (x.n ? '<span class="nt-n">' + x.n + '</span>' : '<span class="nt-dot" aria-hidden="true"></span>') +
      '<span class="grow">' + esc(x.t) + (x.date ? '<small class="nt-sub">' + esc(fmtDate(x.date, true)) + '</small>' : '') + '</span><span class="nt-go" aria-hidden="true">›</span></a>' + ntX(x) + '</div>';
  }
  function ntNewsHtml(x) {
    // an event shows when it takes place; the rest who and when it happened
    var sub = /^\d{4}-\d{2}-\d{2}$/.test(x.sub || '') ? fmtDate(x.sub, true) : [x.sub, fmtDate(ymdOf(new Date(x.at)))].filter(Boolean).join(' · ');
    return '<div class="li nt-li' + (x.at > NT.seen ? ' is-new' : '') + '"><a class="nt-a" href="' + esc(x.link) + '"' + (x.link.charAt(0) === '/' ? ' target="_blank" rel="noopener"' : '') + '>' +
      '<span class="nt-dot" aria-hidden="true"></span><span class="grow">' + esc(x.t) + '<small class="nt-sub">' + esc(sub) + '</small></span><span class="nt-go" aria-hidden="true">›</span></a>' + ntX(x) + '</div>';
  }
  function ntPanelBody() {
    return (NT.todo.length || NT.news.length ? '<div class="nt-tools"><button type="button" class="btn btn-ghost btn-xs" data-ntclear>Șterge tot</button></div>' : '') +
      '<h3 class="nt-h">De făcut</h3><div class="list">' + (NT.todo.length ? NT.todo.map(ntTodoHtml).join('') : '<div class="empty">Nimic nu te așteaptă.</div>') + '</div>' +
      '<h3 class="nt-h">Noutăți</h3><div class="list">' + (NT.news.length ? NT.news.map(ntNewsHtml).join('') : '<div class="empty">Nimic nou în ultima lună.</div>') + '</div>';
  }
  function ntPanel() {
    if (!NT) return;
    modal('Notificări', '<div class="nt-panel" id="nt-panel" data-nofocus>' + ntPanelBody() + '</div>', function (el) {
    });
    ntSeen();
  }
  // ✕ on one, or "Șterge tot": gone from the panel, the card and the badge at once; saved for next time
  function ntHide(ids) {
    if (!NT || !ids.length) return;
    NT.todo = NT.todo.filter(function (x) { return ids.indexOf(x.id) < 0; });
    NT.news = NT.news.filter(function (x) { return ids.indexOf(x.id) < 0; });
    ntDraw();
    api('notif-hide', { ids: ids }).catch(fail);
  }
  // A notification leads to the thing itself: the page opens, scrolls to it and marks it for a moment
  var NT_GO = null, ntRefreshT = null;
  function ntTarget(id) {
    var p = String(id || '').split(':'), k = p[0];
    if (k === 'signups') return '.slot.pending';
    if (k === 'speeches') return '[data-rsp]';
    if (k === 'pw') return '.pw-queue';
    if (k === 'guests') return '[data-pending]';
    if (k === 'approvals') return '[data-appr]';
    if (k === 'ideas') return '[data-row^="pres|sugestii|"]';
    if (k === 'role') return '[data-meetd="' + p[1] + '"]';
    if (k === 'rsvp') return '[data-ev="' + p.slice(1).join(':') + '"]';
    return '';
  }
  function ntFocus() {
    var sel = NT_GO; NT_GO = null;
    if (!sel) return;
    var t = null; try { t = view.querySelector(sel); } catch (e) { return; }
    if (!t) return;
    var shut = t.closest('.shut'); if (shut) shut.classList.remove('shut');
    var box = t.closest('.slot, .li, .ev, .meet, .card') || t;
    box.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    box.classList.remove('nt-flash'); void box.offsetWidth; box.classList.add('nt-flash');
    setTimeout(function () { box.classList.remove('nt-flash'); }, 2400);
  }
  // After something is done (approved, answered, validated), the bell, the panel and the card follow
  function ntDraw() {
    ntBadge();
    var p = $('nt-panel'); if (p) p.innerHTML = ntPanelBody();
    var c = $('nt-card'); if (c) { var html = ntCard(); if (html) c.outerHTML = html; else c.remove(); }
  }
  function ntRefresh() { clearTimeout(ntRefreshT); ntRefreshT = setTimeout(function () { ntLoad().then(function (r) { if (r) ntDraw(); }); }, 400); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('.nt-a');
    if (a && a.getAttribute('href').charAt(0) === '#' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();
      var li = a.closest('.nt-li'), hide = li && li.querySelector('[data-nthide]'), href = a.getAttribute('href');
      NT_GO = ntTarget(hide && hide.dataset.nthide);
      closeModal();
      if (location.hash === href) route(); else location.hash = href;
      return;
    }
    var x = e.target.closest('[data-nthide]');
    if (x) { e.preventDefault(); ntHide([x.dataset.nthide]); return; }
    if (e.target.closest('[data-ntclear]') && NT) { e.preventDefault(); ntHide(NT.todo.concat(NT.news).map(function (n) { return n.id; })); return; }
    if (e.target.closest('#nt-all')) ntPanel();
  });
  // Acasă: what waits for me and the latest news, at the top
  function ntCard() {
    if (!NT || (!NT.todo.length && !NT.news.length)) return '';
    var news = NT.news.slice(0, NT.todo.length ? 3 : 5), more = NT.todo.length > 5 || NT.news.length > news.length;
    return '<section class="card nt-card" id="nt-card"><h2><span>Notificări' + (NT.todo.length ? ' <span class="pill gold">' + NT.todo.length + ' de făcut</span>' : '') + '</span><span class="nt-head-btns"><button type="button" class="btn btn-ghost btn-xs" data-ntclear>Șterge tot</button>' + (more ? '<button type="button" class="btn btn-ghost btn-xs" id="nt-all">Toate</button>' : '') + '</span></h2>' +
      '<div class="list">' + NT.todo.slice(0, 5).map(ntTodoHtml).join('') + news.map(ntNewsHtml).join('') + '</div></section>';
  }
  $('b-notif').addEventListener('click', function () { (NT ? Promise.resolve(NT) : ntLoad()).then(ntPanel); });
  /* Toasty: answers how to use MyToast (dashboard-toasty.js, api/_lib/mytoast-toasty.js, content/mytoast-guide.md) */
  function openToasty() {
    if (!window.MyToastToasty || !me) return;
    window.MyToastToasty.open({
      name: me.name, role: role(), pos: me.pos,
      ask: function (messages) {
        var lang = 'ro'; try { lang = localStorage.getItem('tmt_lang') === 'en' ? 'en' : 'ro'; } catch (e) { /* ro */ }
        return apiFetch('toasty', { messages: messages, page: (location.hash || '#home').split('?')[0], lang: lang })
          .catch(function (e) { if (e.status === 401) signedOut(e); throw e; });
      },
    });
  }
  $('b-toasty').addEventListener('click', openToasty);
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-toasty]'); if (a) { e.preventDefault(); if (!$('sheet').hidden) closeSheet(); openToasty(); } });

  /* ── Sign-in ── */
  function showLogin() { $('app').hidden = true; $('login').hidden = false; $('in-email').focus(); }
  function start(m) {
    realMe = m; $('login').hidden = true; $('app').hidden = false;
    if (window.TM_PHOTOS && window.TM_PHOTOS.setOwn) window.TM_PHOTOS.setOwn(m.photos);
    $('env-pill').hidden = m.env === 'production';
    $('viewas').hidden = m.role !== 'admin';
    if (m.role !== 'admin') viewAs = '';
    if (m.role === 'admin') {
      var o = m.officers || {};
      $('sel-viewas').innerHTML = '<option value="admin">eu (' + esc(ROLE_NAME[m.role]) + ')</option><optgroup label="Ofițeri">' + window.TM_ROLES.POS.filter(function (p) { return o[p]; }).map(function (p) {
        return '<option value="' + p + '">' + window.TM_ROLES.POS_SHORT[p] + ' · ' + esc(o[p]) + '</option>';
      }).join('') + '</optgroup><option value="membru">membru obișnuit</option>' +
        ((m.people || []).length ? '<optgroup label="Oricine din club">' + m.people.map(function (p) {
          return '<option value="m:' + esc(p.id) + '">' + esc(p.name) + (p.pos ? ' · ' + window.TM_ROLES.POS_SHORT[p.pos] : '') + '</option>';
        }).join('') + '</optgroup>' : '');
      if (/^m:/.test(viewAs) && !person()) viewAs = '';
      $('sel-viewas').value = viewAs || 'admin';
    }
    applyViewAs();
    route();
    prefetch();
    catGift();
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
  // Light / dark theme, shared with the site through tm-theme
  var themeT = null;
  function setTheme(t) {
    var h = document.documentElement;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      h.classList.add('theme-anim'); clearTimeout(themeT);
      themeT = setTimeout(function () { h.classList.remove('theme-anim'); }, 400);
    }
    h.setAttribute('data-theme', t);
    themeColor();
    try { localStorage.setItem('tm-theme', t); } catch (e) {}
  }
  function themeColor() { if (window.tmThemeColor) window.tmThemeColor(); }
  // Crăciun: un clic pe un buton roșu (btn-gold) aruncă câțiva fulgi din punctul apăsat; nu și la „Fără animații”
  document.addEventListener('click', function (e) {
    var h = document.documentElement;
    var ny = h.getAttribute('data-skin') === 'revelion', cat = h.getAttribute('data-skin') === 'pisici';
    if ((!ny && !cat && h.getAttribute('data-skin') !== 'craciun') || h.classList.contains('a11y-still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var b = e.target.closest && e.target.closest('.btn-gold'); if (!b) return;
    var r = b.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    for (var i = 0; i < 9; i++) {
      var f = document.createElement('span'), a = (i / 9) * Math.PI * 2 + Math.random() * .5, d = 40 + Math.random() * 40;
      f.className = 'xm-flake' + (ny ? ' ny-spark ny-c' + i % 4 : ''); f.textContent = cat ? '🐾' : ny ? (i % 2 ? '✦' : '●') : i % 3 ? '❄' : '✦'; f.setAttribute('aria-hidden', 'true');
      f.style.left = x + 'px'; f.style.top = y + 'px';
      f.style.setProperty('--dx', Math.cos(a) * d + 'px'); f.style.setProperty('--dy', Math.sin(a) * d + 20 + 'px'); f.style.setProperty('--rot', (Math.random() * 360 | 0) + 'deg');
      document.body.appendChild(f); setTimeout(f.remove.bind(f), 1000);
    }
  }, true);
  // Numărătoarea până la Crăciun (se vede doar în stilul Crăciun); după 25, urări până la Bobotează
  (function () {
    var now = new Date(), y = now.getFullYear(), t = new Date(y, 11, 25), d = Math.ceil((t - new Date(y, now.getMonth(), now.getDate())) / 864e5), txt;
    if (now.getMonth() === 0 && now.getDate() <= 6) txt = '✨ La mulți ani!';
    else if (d === 0 || d === -1) txt = '🎅 Crăciun fericit!';
    else if (d < 0) txt = '✨ Sărbători fericite!';
    else if (d === 1) txt = '🎁 Mâine e Crăciunul!';
    else txt = '🎁 ' + d + (EN_UI ? ' days to Christmas' : ' zile până la Crăciun');
    $('xmas-pill').textContent = txt;
  })();
  // Numărătoarea până la miezul nopții de Revelion (se vede doar în stilul Revelion); în primele zile din ianuarie, urarea
  (function () {
    var pill = $('ny-pill');
    function tick() {
      var now = new Date(), y = now.getFullYear(), left = new Date(y + 1, 0, 1) - now, d = Math.round((new Date(y + 1, 0, 1) - new Date(y, now.getMonth(), now.getDate())) / 864e5), txt;
      var p2 = function (n) { return ('0' + n).slice(-2); };
      if (now.getMonth() === 0 && now.getDate() <= 7) txt = '🥂 ' + (EN_UI ? 'Happy ' + y + '!' : 'La mulți ani, ' + y + '!');
      else if (d === 1) { var s = Math.floor(left / 1000); txt = '🥂 ' + p2(Math.floor(s / 3600)) + ':' + p2(Math.floor(s / 60) % 60) + ':' + p2(s % 60) + (EN_UI ? ' to ' : ' până în ') + (y + 1); }
      else txt = '🥂 ' + d + (EN_UI ? ' days to ' : (d % 100 >= 1 && d % 100 <= 19 ? ' zile' : ' de zile') + ' până în ') + (y + 1);
      if (pill.textContent !== txt) pill.textContent = txt;
    }
    tick(); setInterval(function () { if (document.documentElement.getAttribute('data-skin') === 'revelion' && !document.hidden) tick(); }, 1000);
  })();
  // Pisici: cadoul Adrianei. La prima intrare de ziua ei (sau în cele două săptămâni de după) apare o cutie; când o deschide,
  // stilul se pune și îi rămâne. Pe fiecare dispozitiv o singură dată pe an. Adminii îl pot vedea la /mytoast?cadou
  function isCatOwner() { return !!(realMe && /^adriana\b/i.test(realMe.name || '')); }
  function isCatDay() { return isCatOwner() && !!realMe.bday && realMe.bday === todayYmd(); }
  function catGift() {
    var demo = !!realMe && realMe.role === 'admin' && /[?&]cadou\b/.test(location.search), seen = '';
    try { seen = localStorage.getItem('tm-cats-gift') || ''; } catch (e) {}
    if ($('gift') || !(demo || (isCatOwner() && realMe.bday && seen !== realMe.bday))) return;
    var first = String(realMe.name || '').split(' ')[0], back = document.activeElement, open = false;
    var o = document.createElement('div');
    o.id = 'gift'; o.className = 'gift'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'gift-t');
    o.innerHTML = '<div class="gift-in"><h2 id="gift-t" aria-live="polite">' + esc(first) + ', ai primit un cadou!</h2>' +
      '<button type="button" class="gift-box" aria-label="Deschide cadoul"><i class="gift-cat"></i><i class="gift-body"></i><i class="gift-lid"></i></button>' +
      '<p id="gift-p">Atinge cutia ca s-o deschizi.</p><button type="button" class="btn gift-ok" hidden>Miau, mulțumesc!</button></div>';
    document.body.appendChild(o);
    var box = o.querySelector('.gift-box'), ok = o.querySelector('.gift-ok');
    function close() { document.removeEventListener('keydown', keys, true); o.remove(); if (back && back.focus) back.focus(); }
    // Escape înainte de deschidere: cadoul așteaptă până la următoarea intrare
    function keys(e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'Tab') { e.preventDefault(); (open ? ok : box).focus(); }
    }
    document.addEventListener('keydown', keys, true);
    box.addEventListener('click', function () {
      if (open) return;
      open = true; o.classList.add('open'); box.setAttribute('aria-label', 'Cadoul e deschis');
      if (demo) document.documentElement.setAttribute('data-skin', 'pisici'); else { setSkin('pisici'); try { localStorage.setItem('tm-cats-gift', realMe.bday); } catch (e) {} }
      themeColor();
      $('gift-t').textContent = 'La mulți ani, ' + first + '!';
      $('gift-p').textContent = 'MyToast-ul tău e acum plin de pisici. Rămâne așa cât vrei, iar stilul se schimbă din Setări.';
      ok.hidden = false; ok.focus();
      if (!document.documentElement.classList.contains('a11y-still') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var r = box.getBoundingClientRect();
        for (var i = 0; i < 16; i++) {
          var f = document.createElement('span'), a = (i / 16) * Math.PI * 2, d = 110 + Math.random() * 90;
          f.className = 'xm-flake gift-paw'; f.textContent = i % 3 ? '🐾' : '💛'; f.setAttribute('aria-hidden', 'true');
          f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top + r.height / 2 + 'px';
          f.style.setProperty('--dx', Math.cos(a) * d + 'px'); f.style.setProperty('--dy', Math.sin(a) * d - 30 + 'px'); f.style.setProperty('--rot', (Math.random() * 120 - 60 | 0) + 'deg');
          document.body.appendChild(f); setTimeout(f.remove.bind(f), 1700);
        }
      }
    });
    ok.addEventListener('click', close);
    box.focus();
  }
  // Stilurile de sezon se pot alege de oricine în perioada lor (Revelion: 30 decembrie - 7 ianuarie); adminii, oricând
  function nySeason() { var n = new Date(), m = n.getMonth(), z = n.getDate(); return (m === 11 && z >= 30) || (m === 0 && z <= 7); }
  // Stilul (tm-skin): Sticlă, Clasic, Minimalist, Modern, Retro, Neon, Elegant, Pop (Barbie, Crăciun); independent de tema luminoasă / întunecată
  function setSkin(k) {
    var h = document.documentElement;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      h.classList.add('theme-anim'); clearTimeout(themeT);
      themeT = setTimeout(function () { h.classList.remove('theme-anim'); }, 400);
    }
    h.setAttribute('data-skin', k);
    try { localStorage.setItem('tm-skin', k); } catch (e) {}
    if (window.tmAccent) window.tmAccent(savedAccent());   // albastrul salvat contează doar în Barbie și Crăciun
    themeColor();
  }
  // Culoarea de accent (tm-accent); nuanțele le calculează window.tmAccent din dashboard.html
  function setAccent(hex) {
    // Albastrul Toastmasters e implicit, deci nu se salvează; în Barbie și Crăciun (care au culoarea lor) se salvează, ca să se poată alege
    if (hex === '#004165' && !OWN_ACC.test(document.documentElement.getAttribute('data-skin'))) hex = '';
    try { if (hex) localStorage.setItem('tm-accent', hex); else localStorage.removeItem('tm-accent'); } catch (e) {}
    if (window.tmAccent) window.tmAccent(hex);
    themeColor();
  }
  var OWN_ACC = /^(barbie|craciun|revelion|pisici)$/;   // stilurile cu culoarea lor: acolo albastrul se salvează ca alegere
  function savedAccent() { var a = ''; try { a = localStorage.getItem('tm-accent') || ''; } catch (e) {} return /^#[0-9a-f]{6}$/i.test(a) ? a.toLowerCase() : ''; }
  /* ── Settings (gear in the top bar): theme, style and accessibility ── */
  var A11Y = {}; try { A11Y = JSON.parse(localStorage.getItem('tm-dash-a11y') || '{}') || {}; } catch (e) { A11Y = {}; }
  function saveA11y() {
    var h = document.documentElement;
    if (A11Y.fs) h.setAttribute('data-fs', A11Y.fs); else h.removeAttribute('data-fs');
    h.classList.toggle('a11y-still', !!A11Y.still); h.classList.toggle('a11y-contrast', !!A11Y.contrast); h.classList.toggle('a11y-links', !!A11Y.links);
    try { localStorage.setItem('tm-dash-a11y', JSON.stringify(A11Y)); } catch (e) {}
  }
  // Culorile din paleta, cu numele lor (titlul butonului); altfel se arată codul
  function accName(hex) { var b = $('setpop').querySelector('[data-acc="' + hex + '"]'); return b ? b.title : hex.toUpperCase(); }
  // hex <-> HSL pentru culoarea personalizată (nuanță 0-360, saturație și luminozitate 0-100)
  function hexHsl(hex) {
    var c = [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16) / 255; }), mx = Math.max.apply(0, c), mn = Math.min.apply(0, c), l = (mx + mn) / 2, d = mx - mn, h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; h = Math.round(h * 60 + 360) % 360; }
    return [h, Math.round(s * 100), Math.round(l * 100)];
  }
  function hslHex(h, s, l) {
    s /= 100; l /= 100;
    var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l);
    return '#' + [0, 8, 4].map(function (n) { var v = l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return ('0' + Math.round(v * 255).toString(16)).slice(-2); }).join('');
  }
  // Sliderele își colorează pista după celelalte două valori, ca să se vadă unde duce fiecare
  function accSliders(hex) {
    var v = hexHsl(hex), ed = $('acc-edit');
    $('s-h').value = v[0]; $('s-s').value = v[1]; $('s-l').value = v[2];
    ed.style.setProperty('--h', v[0]); ed.style.setProperty('--s', v[1] + '%'); ed.style.setProperty('--l', v[2] + '%');
    ed.style.setProperty('--now', hex); $('acc-chip').style.background = hex;
    if (document.activeElement !== $('s-acc')) $('s-acc').value = hex.toUpperCase();
  }
  // Font: the same in every style (tm-font, applied by dashboard.html before the page paints); each button shows its name in that font
  var FONTS = window.TM_FONTS || {};
  $('font-pick').innerHTML = Object.keys(FONTS).map(function (k) {
    return '<button type="button" role="radio" aria-checked="false" data-font-v="' + k + '"><span style="font-family:' + esc(FONTS[k][1]) + '">Aa</span><small style="font-family:' + esc(FONTS[k][2]) + '">' + esc(FONTS[k][0]) + '</small></button>';
  }).join('');
  var setTab = 'look';
  function showTab(t, focus) {
    setTab = t;
    $('setpop').querySelectorAll('[data-set-tab]').forEach(function (b) { var on = b.dataset.setTab === t; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    $('sp-look').hidden = t !== 'look'; $('sp-a11y').hidden = t !== 'a11y';
  }
  function syncSettings() {
    var h = document.documentElement, on = function (id, v) { $(id).setAttribute('aria-checked', v ? 'true' : 'false'); }, th = h.getAttribute('data-theme');
    on('s-theme', th === 'dark');
    var sk = h.getAttribute('data-skin'), ac = savedAccent() || (OWN_ACC.test(sk) ? '' : '#004165'), preset = false;
    // Miniaturile desenează fiecare stil cu culorile lui, în tema de acum
    $('setpop').querySelectorAll('.skp').forEach(function (p) { p.setAttribute('data-theme', th); });
    $('setpop').querySelectorAll('[data-skin-v]').forEach(function (b) { var o = b.dataset.skinV === sk; b.setAttribute('aria-checked', String(o)); if (o) $('s-skin-now').textContent = b.lastElementChild.textContent; });
    // Barbie: special pentru Adriana (și pentru admini, ca să-l poată vedea); rămâne vizibil cui îl are deja ales
    var bb = $('setpop').querySelector('[data-skin-v="barbie"]'); if (bb) bb.hidden = !(sk === 'barbie' || (realMe && (/^adriana\b/i.test(realMe.name || '') || realMe.role === 'admin')));
    // Crăciun: deocamdată doar pentru admini
    var xb = $('setpop').querySelector('[data-skin-v="craciun"]'); if (xb) xb.hidden = !(sk === 'craciun' || (realMe && realMe.role === 'admin'));
    var cb = $('setpop').querySelector('[data-skin-v="pisici"]'); if (cb) cb.hidden = !(sk === 'pisici' || (realMe && realMe.role === 'admin') || (isCatOwner() && (realMe.bday || todayYmd() >= '2027-01-15')));   // până la cadou, surpriză
    var nb = $('setpop').querySelector('[data-skin-v="revelion"]'); if (nb) nb.hidden = !(sk === 'revelion' || nySeason() || (realMe && realMe.role === 'admin'));
    $('setpop').querySelectorAll('[data-acc]').forEach(function (b) { var on2 = b.dataset.acc === ac; preset = preset || on2; b.setAttribute('aria-checked', String(on2)); });
    var cur = ac || '#c2185b', custom = !!ac && !preset;
    $('s-acc-open').classList.toggle('on', custom); $('s-acc-open').style.setProperty('--sw', cur);
    $('s-acc-now').textContent = ac ? accName(ac) : '';
    accSliders(cur);
    var fk = h.getAttribute('data-font') || 'implicit';
    $('setpop').querySelectorAll('[data-font-v]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.fontV === fk)); });
    $('s-font-now').textContent = FONTS[fk] ? FONTS[fk][0] : '';
    on('s-still', A11Y.still); on('s-contrast', A11Y.contrast); on('s-links', A11Y.links);
    $('setpop').querySelectorAll('[data-fs]').forEach(function (b) { b.setAttribute('aria-checked', String(+b.dataset.fs === (+A11Y.fs || 0))); });
  }
  function accEdit(open) { $('acc-edit').hidden = !open; $('s-acc-open').setAttribute('aria-expanded', String(open)); }
  function setOpen(open) {
    $('setpop').hidden = !open; $('b-set').setAttribute('aria-expanded', String(open));
    if (open) {
      // the previews of the fonts need them all: one request, the first time the menu opens
      if (window.tmFontLoad) window.tmFontLoad(Object.keys(FONTS).map(function (k) { return FONTS[k][3]; }).filter(Boolean), 'tm-font-all');
      syncSettings(); showTab(setTab, true);
    }
  }
  $('b-set').addEventListener('click', function (e) { e.stopPropagation(); setOpen($('setpop').hidden); });
  document.addEventListener('click', function (e) { if (!$('setpop').hidden && !e.target.closest('.set-wrap')) setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('setpop').hidden) { setOpen(false); $('b-set').focus(); } });
  $('setpop').querySelectorAll('[data-set-tab]').forEach(function (b) {
    b.addEventListener('click', function () { showTab(b.dataset.setTab); });
    b.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); showTab(setTab === 'look' ? 'a11y' : 'look', true); } });
  });
  $('s-theme').addEventListener('click', function () { setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); syncSettings(); });
  $('setpop').querySelectorAll('[data-skin-v]').forEach(function (b) { b.addEventListener('click', function () { setSkin(b.dataset.skinV); syncSettings(); }); });
  $('setpop').querySelectorAll('[data-acc]').forEach(function (b) { b.addEventListener('click', function () { setAccent(b.dataset.acc); accEdit(false); syncSettings(); }); });
  $('s-acc-open').addEventListener('click', function () { accEdit($('acc-edit').hidden); if (!$('acc-edit').hidden) $('s-h').focus(); });
  ['s-h', 's-s', 's-l'].forEach(function (id) {
    $(id).addEventListener('input', function () { setAccent(hslHex(+$('s-h').value, +$('s-s').value, +$('s-l').value)); syncSettings(); });
  });
  $('s-acc').addEventListener('input', function () {
    var v = this.value.trim().replace(/^#?/, '#').toLowerCase();
    if (/^#[0-9a-f]{3}$/.test(v)) v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    if (/^#[0-9a-f]{6}$/.test(v)) { setAccent(v); syncSettings(); }
  });
  $('s-acc').addEventListener('blur', function () { syncSettings(); });
  ['still', 'contrast', 'links'].forEach(function (k) { $('s-' + k).addEventListener('click', function () { A11Y[k] = !A11Y[k]; saveA11y(); syncSettings(); }); });
  $('setpop').querySelectorAll('[data-font-v]').forEach(function (b) {
    b.addEventListener('click', function () { try { localStorage.setItem('tm-font', b.dataset.fontV); } catch (e) { /* private mode */ } window.tmFont(b.dataset.fontV); syncSettings(); });
  });
  $('setpop').querySelectorAll('[data-fs]').forEach(function (b) { b.addEventListener('click', function () { A11Y.fs = +b.dataset.fs || 0; saveA11y(); syncSettings(); }); });
  // RO / EN switch, the same one as on the site (top bar and sign-in): on = English. Saved under the
  // site's key, then the page reloads in that language.
  document.querySelectorAll('[data-lang-toggle]').forEach(function (b) {
    b.setAttribute('aria-checked', String(EN_UI));
    b.addEventListener('click', function () {
      try { localStorage.setItem('tmt_lang', EN_UI ? 'ro' : 'en'); } catch (e) { /* private mode: stays as is */ }
      b.setAttribute('aria-checked', String(!EN_UI));
      setTimeout(function () { location.reload(); }, 260);   // let the knob slide first
    });
  });
  ['b-logout', 'b-logout2'].forEach(function (id) { $(id).addEventListener('click', function () { api('logout', {}).then(function () { location.hash = ''; location.reload(); }); }); });
  function applyViewAs() {
    var o = realMe.officers || {}, pp = person();
    var n = pp ? pp.name : viewAs && viewAs !== 'membru' ? o[viewAs] : '';
    var pos = pp ? pp.pos || '' : viewAs === 'membru' ? '' : viewAs;
    me = Object.assign({}, realMe, viewAs ? { name: n || realMe.name, role: role(), pos: pos } : {});
    $('who-name').textContent = me.name;
    $('who-role').textContent = viewAs ? 'test ca ' + (pp ? (pp.pos ? window.TM_ROLES.POS_SHORT[pp.pos] : ROLE_NAME[pp.role].toLowerCase()) : viewAs === 'membru' ? 'membru' : window.TM_ROLES.POS_SHORT[viewAs]) : ROLE_NAME[realMe.role] + (realMe.via === 'dev' ? ' · link dev' : realMe.via === 'password' ? ' · parolă board' : '');
    if (window.TM_PHOTOS) window.TM_PHOTOS.fill($('who-av'), me.name, initials(me.name)); else $('who-av').textContent = initials(me.name);
    $('top-av').innerHTML = face(me.name);
    $('viewas').classList.toggle('on', !!viewAs);
    cache = {}; WMORE = {};
    // Mentors get "Mentorat" in the menu; when testing as someone else, ask the server for that person's count
    // Testing as someone else: their Toastmaster dates come from the meetings (approved, so not a pending request)
    if (viewAs) { me.tmDates = []; api('meetings').then(function (r) { var k = nameKey(me.name); me.tmDates = (r.meetings || []).filter(function (m) { return m.slots.some(function (x) { return x.slot === 'roles.tme' && x.name && nameKey(x.name) === k; }); }).map(function (m) { return m.date; }); if (me.tmDates.length) renderNav((location.hash || '#home').slice(1).split('/')[0]); }).catch(function () { /* no menu entry */ }); }
    if (viewAs) { me.mentees = null; api('mentor-n').then(function (r) { var cur = (location.hash || '#home').slice(1).split('/')[0]; me.mentees = r.n; if (!r.n && /^#club\/mentorat/.test(location.hash)) location.hash = '#club'; else renderNav(cur); }).catch(function () { /* no menu entry */ }); }
  }
  /* ── Profile: click your photo (sidebar or top bar) ── */
  // Your own uploaded photo (not the club's file)
  function ownPhoto() { var P = window.TM_PHOTOS, u = P && P.url(realMe.name); return !!u && u !== P.clubUrl(realMe.name); }
  // A picture file opened as an image (phones apply the photo's rotation themselves)
  function loadImage(f) {
    return new Promise(function (ok, no) {
      if (!/^image\//.test(f.type || 'image/')) return no(new Error('Alege o imagine.'));
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () { URL.revokeObjectURL(u); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(u); no(new Error('Imaginea nu a putut fi deschisă. Încearcă o poză JPG sau PNG.')); };
      img.src = u;
    });
  }
  // A full-screen layer over the profile (it stays open behind); close() takes it away
  function photoLayer(title, html) {
    var box = document.createElement('div');
    box.className = 'pe'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title);
    box.innerHTML = '<div class="pe-card"><h2>' + esc(title) + '</h2>' + html + '</div>';
    document.body.appendChild(box);
    return { el: box, close: function () { if (box.parentNode) box.parentNode.removeChild(box); } };
  }
  // The computer's camera (phones use their own camera app, through the file field): resolves with a canvas, or null
  function cameraShot() {
    return new Promise(function (ok, no) {
      var L = photoLayer('Fă o poză', '<div class="pe-stage pe-cam"><video playsinline muted autoplay></video></div>' +
        '<p class="muted small pe-hint">Așază-te în cerc și uită-te la cameră.</p>' +
        '<div class="row pe-actions"><button type="button" class="btn btn-ghost" data-x>Anulează</button><span class="grow"></span><button type="button" class="btn btn-gold" data-shot disabled>Fă poza</button></div>');
      var video = L.el.querySelector('video'), stream = null, gone = false;
      var end = function (v) { gone = true; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); document.removeEventListener('keydown', key, true); L.close(); ok(v); };
      var key = function (e) { if (e.key === 'Escape') { e.stopPropagation(); end(null); } };
      document.addEventListener('keydown', key, true);
      L.el.querySelector('[data-x]').onclick = function () { end(null); };
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false }).then(function (s) {
        if (gone) return s.getTracks().forEach(function (t) { t.stop(); });   // closed before the camera started
        stream = s; video.srcObject = s;
        var shot = L.el.querySelector('[data-shot]'); shot.disabled = false; shot.focus();
        shot.onclick = function () {
          var w = video.videoWidth, h = video.videoHeight, c = document.createElement('canvas'), x = c.getContext('2d');
          if (!w || !h) return;
          c.width = w; c.height = h;
          x.translate(w, 0); x.scale(-1, 1);   // as in the preview (a mirror)
          x.drawImage(video, 0, 0, w, h);
          end(c);
        };
      }, function (e) {
        if (gone) return;
        if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
        document.removeEventListener('keydown', key, true); L.close();
        no(new Error(e && e.name === 'NotAllowedError' ? 'Camera nu e permisă. Dă voie din setările browserului sau alege o poză din galerie.' : 'Camera nu a putut fi pornită. Alege o poză din galerie.'));
      });
    });
  }
  // Framing: drag the picture, zoom with the slider, the wheel or two fingers; the circle is what others see.
  // Resolves with a 512x512 webp (or jpeg) Blob, or null when cancelled.
  function framePhoto(src) {
    return new Promise(function (ok) {
      var W = src.naturalWidth || src.width, H = src.naturalHeight || src.height, OUT = 512;
      var L = photoLayer('Încadrează poza', '<div class="pe-stage" tabindex="0" aria-label="Poza: trage ca să o muți, + și − pentru mărire"><canvas></canvas><span class="pe-ring" aria-hidden="true"></span></div>' +
        '<label class="pe-zoom"><span class="muted small">Mărire</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Mărire" /></label>' +
        '<p class="muted small pe-hint">Trage poza ca să o muți. Ce e în cerc apare pe profil.</p>' +
        '<div class="row pe-actions"><button type="button" class="btn btn-ghost" data-x>Anulează</button><span class="grow"></span><button type="button" class="btn btn-gold" data-ok>Folosește poza</button></div>');
      var stage = L.el.querySelector('.pe-stage'), cv = stage.querySelector('canvas'), cx = cv.getContext('2d'), zoomIn = L.el.querySelector('input[type=range]');
      var S = 0, dpr = Math.min(window.devicePixelRatio || 1, 3), zoom = 1, px = 0.5, py = 0.4;   // px, py: the picture's point at the stage centre (0..1)
      var base = function () { return S / Math.min(W, H); };
      // Keeps the picture covering the whole square
      var clamp = function () {
        var sc = base() * zoom, hw = S / 2 / sc / W, hh = S / 2 / sc / H;
        px = Math.min(1 - hw, Math.max(hw, px)); py = Math.min(1 - hh, Math.max(hh, py));
      };
      var draw = function () {
        S = stage.clientWidth;
        if (cv.width !== Math.round(S * dpr)) { cv.width = cv.height = Math.round(S * dpr); }
        clamp();
        var sc = base() * zoom * dpr;
        cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.imageSmoothingQuality = 'high';
        cx.drawImage(src, cv.width / 2 - px * W * sc, cv.height / 2 - py * H * sc, W * sc, H * sc);
      };
      var setZoom = function (z) { zoom = Math.min(4, Math.max(1, z)); zoomIn.value = zoom; draw(); };
      var pts = {}, pinch = 0;
      var count = function () { return Object.keys(pts).length; };
      var dist = function () { var p = Object.keys(pts).map(function (k) { return pts[k]; }); return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
      stage.addEventListener('pointerdown', function (e) { stage.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; if (count() === 2) pinch = dist(); });
      stage.addEventListener('pointermove', function (e) {
        var p = pts[e.pointerId]; if (!p) return;
        if (count() === 2) { p.x = e.clientX; p.y = e.clientY; var d = dist(); if (pinch) setZoom(zoom * d / pinch); pinch = d; return; }
        var sc = base() * zoom;
        px -= (e.clientX - p.x) / sc / W; py -= (e.clientY - p.y) / sc / H;
        p.x = e.clientX; p.y = e.clientY; draw();
      });
      var up = function (e) { delete pts[e.pointerId]; pinch = 0; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('wheel', function (e) { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });
      zoomIn.oninput = function () { setZoom(+this.value); };
      var key = function (e) {
        if (e.key === 'Escape') { e.stopPropagation(); return done(false); }
        if (e.target !== stage) return;
        var step = 12 / (base() * zoom);
        if (e.key === 'ArrowLeft') px -= step / W; else if (e.key === 'ArrowRight') px += step / W;
        else if (e.key === 'ArrowUp') py -= step / H; else if (e.key === 'ArrowDown') py += step / H;
        else if (e.key === '+' || e.key === '=') return setZoom(zoom * 1.1); else if (e.key === '-') return setZoom(zoom / 1.1);
        else return;
        e.preventDefault(); draw();
      };
      document.addEventListener('keydown', key, true);
      window.addEventListener('resize', draw);
      var done = function (keep) {
        document.removeEventListener('keydown', key, true); window.removeEventListener('resize', draw);
        if (!keep) { L.close(); return ok(null); }
        var c = document.createElement('canvas'), x = c.getContext('2d'), side = S / (base() * zoom);
        c.width = c.height = OUT; x.imageSmoothingQuality = 'high';
        x.drawImage(src, px * W - side / 2, py * H - side / 2, side, side, 0, 0, OUT, OUT);
        L.close();
        c.toBlob(function (b) {
          if (b && b.type === 'image/webp') return ok(b);
          c.toBlob(function (j) { ok(j); }, 'image/jpeg', 0.88);   // Safari before 17 cannot write webp
        }, 'image/webp', 0.88);
      };
      L.el.querySelector('[data-x]').onclick = function () { done(false); };
      L.el.querySelector('[data-ok]').onclick = function () { done(true); };
      requestAnimationFrame(function () { draw(); L.el.querySelector('[data-ok]').focus(); });
    });
  }
  // The framed photo goes from the browser straight to Cloudinary; the server signs the upload and keeps only its name
  function uploadPhoto(blob) {
    return api('photo-sign', {}).then(function (sg) {
      var fd = new FormData();
      fd.append('file', blob, 'profil'); fd.append('api_key', sg.api_key); fd.append('timestamp', sg.timestamp); fd.append('public_id', sg.public_id); fd.append('signature', sg.signature);
      return fetch(sg.url, { method: 'POST', body: fd }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.public_id || !j.version) throw new Error((j.error && j.error.message) || 'Încărcarea pozei a eșuat.');
        return api('photo-save', { public_id: j.public_id, version: j.version });
      });
    });
  }
  /* ── Devices signed in to an account: each sign-in with the email code stays for 90 days ── */
  var DEV_SVG = {
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/></svg>',
    pc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'
  };
  function devAgo(t) {
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 60) return m < 2 ? 'acum' : 'acum ' + m + ' min';
    if (m < 1440) return 'acum ' + Math.round(m / 60) + ' h';
    var d = Math.round(m / 1440);
    return d === 1 ? 'ieri' : d < 31 ? 'acum ' + d + ' zile' : fmtDate(ymdOf(new Date(t)));
  }
  function devRows(list) {
    if (!list.length) return '<div class="empty">Niciun dispozitiv conectat.</div>';
    return '<div class="dev-list">' + list.map(function (d) {
      return '<div class="dev-row' + (d.current ? ' is-cur' : '') + '"><span class="dev-ic">' + (/iPhone|Android/.test(d.label) ? DEV_SVG.phone : DEV_SVG.pc) + '</span>' +
        '<span class="dev-name"><b>' + esc(d.label) + '</b>' + (d.current ? '<span class="pill gold">acest dispozitiv</span>' : '') + '</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-dev-out="' + esc(d.id) + '"' + (d.current ? ' data-cur="1"' : '') + '>' + (d.current ? 'Ieși' : 'Deconectează') + '</button>' +
        '<small class="dev-meta">Activ ' + devAgo(d.seen) + ' · conectat din ' + esc(fmtDate(ymdOf(new Date(d.since)))) + '</small></div>';
    }).join('') + '</div>';
  }
  // member: someone else's devices (admin); onChange: called after a sign-out, to refresh the list behind
  function showDevices(member, name, onChange) {
    var q = member ? '&member=' + encodeURIComponent(member) : '';
    modal(member ? 'Dispozitive: ' + name : 'Dispozitive conectate', '<div class="stack" id="dev-box"><div class="skel"><i></i><i></i></div></div>', function (el) {
      var box = el.querySelector('#dev-box');
      var draw = function (list) {
        var others = list.filter(function (d) { return !d.current; }).length;
        box.innerHTML = '<p class="muted small" style="margin:0">' + (member ? 'Fiecare intrare cu codul de pe email rămâne activă 90 de zile. Un dispozitiv deconectat cere din nou cod.' : 'Rămâi conectat 90 de zile pe fiecare dispozitiv pe care ai intrat cu codul de pe email. Dacă nu recunoști unul, deconectează-l.') + '</p>' +
          devRows(list) + (others ? '<div class="row"><button type="button" class="btn btn-ghost btn-sm" id="dev-all">' + (member ? 'Deconectează toate' : 'Deconectează celelalte dispozitive') + '</button></div>' : '');
      };
      api('devices', undefined, q).then(function (r) { draw(r.devices); }).catch(function (e) { box.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-dev-out]'), all = e.target.closest('#dev-all');
        if (b) {
          if (b.dataset.cur && !confirm('Ieși din cont pe acest dispozitiv?')) return;
          b.disabled = true;
          api('device-out', { id: b.dataset.devOut, member: member || undefined }).then(function (r) {
            if (r.self) { acClear(); location.hash = ''; location.reload(); return; }
            draw(r.devices); toast('Dispozitivul e deconectat.'); if (onChange) onChange();
          }).catch(function (er) { b.disabled = false; fail(er); });
        }
        if (all) {
          if (!confirm(member ? 'Deconectezi toate dispozitivele lui ' + name + '?' : 'Deconectezi toate celelalte dispozitive?')) return;
          all.disabled = true;
          api('devices-out', { member: member || undefined }).then(function (r) {
            draw(r.devices); toast(r.removed === 1 ? 'Un dispozitiv deconectat.' : r.removed + ' dispozitive deconectate.'); if (onChange) onChange();
          }).catch(function (er) { all.disabled = false; fail(er); });
        }
      });
    });
  }
  // Settings, admin only: everyone's devices
  // GDPR: is the data stored encrypted (DATA_KEY in Vercel), and the one-off encryption of what is still in clear
  function encCard() {
    var on = realMe.encrypted;
    return '<div class="card stack"><h2>Criptarea datelor</h2>' +
      (on ? '<p class="muted small" style="margin:0"><span class="pill good">activă</span> Datele membrilor se salvează criptate (AES-256). Ce era salvat înainte se criptează cu butonul de mai jos; poți apăsa oricând, nu strică nimic.</p><div class="row"><button class="btn btn-ghost" id="enc-all">Criptează ce e încă necriptat</button></div>'
        : '<p class="muted small" style="margin:0"><span class="pill wait">inactivă</span> Lipsește cheia DATA_KEY în Vercel (Settings → Environment Variables). Fără ea, pe site-ul public nu se mai salvează date noi.</p>') + '</div>';
  }
  function devicesCard() {
    return '<div class="card stack" id="dev-card"><h2>Dispozitive conectate</h2><p class="muted small" style="margin:0">Cine e conectat la MyToast și de pe ce. Atinge un nume ca să deconectezi dispozitivele.</p><div id="dev-people"><div class="skel"><i></i><i></i></div></div></div>';
  }
  function bindDevicesCard() {
    var box = $('dev-people'); if (!box) return;
    var load = function () {
      api('devices-all').then(function (r) {
        var total = r.people.reduce(function (n, p) { return n + p.devices.length; }, 0);
        box.innerHTML = !r.people.length ? '<div class="empty">Nimeni conectat încă.</div>' :
          '<p class="small muted" style="margin:0 0 6px">' + (r.people.length === 1 ? 'O persoană' : r.people.length + ' persoane') + ', ' + (total === 1 ? 'un dispozitiv' : total + ' dispozitive') + '</p><div class="list">' + r.people.map(function (p) {
            return '<button type="button" class="li dev-person" data-dev-member="' + esc(p.id) + '" data-name="' + esc(p.name) + '"><span class="avatar">' + face(p.name) + '</span><span class="grow"><b>' + esc(p.name) + '</b><small class="muted">Activ ' + devAgo(p.devices[0].seen) + '</small></span><span class="pill">' + p.devices.length + '</span></button>';
          }).join('') + '</div>';
      }).catch(function (e) { box.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
    };
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dev-member]'); if (!b) return;
      showDevices(b.dataset.devMember, b.dataset.name, load);
    });
    load();
  }
  function openProfile() {
    var load = PM ? Promise.resolve(PM) : api('my').then(function (r) { PM = r; return r; });
    load.then(function () {
      var m = PM.my, p = PM.me || {}, th = document.documentElement.getAttribute('data-theme'), sk = document.documentElement.getAttribute('data-skin');
      var club = PM.pathways && PM.pathways.paths && PM.pathways.paths[0];
      var info = [
        p.since ? ['Membru din', fmtMonth(p.since)] : null,
        p.mentor ? ['Mentor', p.mentor] : null,
        p.paidUntil ? ['Cotizație plătită până la', fmtDate(p.paidUntil)] : null,
        club ? ['Din exportul clubului', club.name + ' L' + club.completed] : null,
      ].filter(Boolean);
      modal('Profilul meu', '<form class="stack prof" id="prof-f" data-nofocus>' +
        '<div class="prof-head">' + (viewAs ? '<span class="avatar prof-av" id="prof-av">' + face(me.name) + '</span>'
          : '<button type="button" class="prof-av-btn" id="prof-pick" aria-label="Schimbă poza" title="Schimbă poza" aria-haspopup="menu" aria-expanded="false" aria-controls="prof-menu"><span class="avatar prof-av" id="prof-av">' + face(me.name) + '</span><span class="prof-cam" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg></span></button><input type="file" id="prof-file" accept="image/*" hidden /><input type="file" id="prof-shot" accept="image/*" capture="user" hidden /><div class="prof-menu" id="prof-menu" role="menu" aria-label="Poza de profil" hidden></div>') +
          '<div class="grow"><b>' + esc(me.name) + '</b><small>' + esc($('who-role').textContent) + '</small>' +
          '</div></div>' +
        (info.length ? '<dl class="prof-info">' + info.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' : '') +
        '<label class="lbl">Despre mine<textarea class="in" name="bio" maxlength="600" rows="3" placeholder="Câteva rânduri despre tine: ce lucrezi, ce vrei să exersezi în club">' + esc(m.bio || '') + '</textarea></label>' +
        '<p class="muted small">Numele și emailul le actualizează secretarul clubului.</p>' +
        (realMe && realMe.devices && !viewAs ? '<button type="button" class="btn btn-ghost btn-sm dev-open" id="prof-dev">' + DEV_SVG.pc + '<span>Dispozitive conectate</span></button>' : '') +
        '<div class="row prof-actions"><button type="button" class="btn btn-ghost" id="prof-out">Ieși din cont</button><span class="grow"></span><button type="button" class="btn btn-ghost" data-close>Închide</button><button class="btn btn-gold">Salvează</button></div></form>', function (el) {
        var pick = el.querySelector('#prof-pick'), file = el.querySelector('#prof-file'), shotIn = el.querySelector('#prof-shot'), menu = el.querySelector('#prof-menu');
        // Chooser under the picture: a new photo (camera or gallery, then framed) or back to the club's photo
        var thumb = function (u, fallback) { return '<span class="avatar pm-th">' + (u ? '<img src="' + esc(u) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit" />' : fallback) + '</span>'; };
        var drawMenu = function () {
          var own = ownPhoto(), mine = own ? window.TM_PHOTOS.url(realMe.name) : '', club = window.TM_PHOTOS.clubUrl(realMe.name);
          var ic = function (d) { return '<span class="avatar pm-th pm-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg></span>'; };
          var camCan = coarse || !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
          menu.innerHTML =
            (own ? '<div class="pm-opt pm-now" role="presentation">' + thumb(mine, '') + '<span><b>Poza ta</b><small>Folosită acum</small></span></div>' : '') +
            (camCan ? '<button type="button" role="menuitem" class="pm-opt" data-pm="shot">' + ic('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>') + '<span><b>Fă o poză</b><small>Cu camera, apoi o încadrezi</small></span></button>' : '') +
            '<button type="button" role="menuitem" class="pm-opt" data-pm="file">' + ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>') + '<span><b>Alege din galerie</b><small>O poză din telefon sau calculator</small></span></button>' +
            '<button type="button" role="menuitemradio" aria-checked="' + !own + '" class="pm-opt" data-pm="club"' + (own ? '' : ' disabled') + '>' + thumb(club, esc(initials(realMe.name))) + '<span><b>' + (club ? 'Poza clubului' : 'Inițialele') + '</b><small>' + (own ? 'Revino la ea' : 'Folosită acum') + '</small></span></button>';
        };
        var menuOpen = function (open) { menu.hidden = !open; pick.setAttribute('aria-expanded', String(open)); if (open) drawMenu(); };
        el.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('#prof-menu, #prof-pick')) menuOpen(false); });
        if (menu) menu.onclick = function (e) {
          var b = e.target.closest('[data-pm]'); if (!b || b.disabled) return;
          menuOpen(false);
          if (b.dataset.pm === 'file') return file.click();
          if (b.dataset.pm === 'shot') return coarse ? shotIn.click() : cameraShot().then(function (c) { if (c) framed(c); }).catch(fail);
          api('photo-delete', {}).then(function (r) { photoDone(r, 'Ai revenit la poza clubului.'); }).catch(fail);
        };
        var photoDone = function (r, msg) {
          window.TM_PHOTOS.setOwn(r.photos);
          el.querySelector('#prof-av').innerHTML = face(me.name); applyViewAs(); toast(msg);
          var v = (location.hash || '#home').slice(1).split('/')[0]; if (v === 'home' || v === 'club') route();
        };
        if (pick) pick.onclick = function () { menuOpen(menu.hidden); };
        // Framed, then uploaded; nothing changes until "Folosește poza"
        var framed = function (src) {
          return framePhoto(src).then(function (blob) {
            if (!blob) return;
            pick.disabled = true; pick.classList.add('busy');
            return uploadPhoto(blob).then(function (r) { photoDone(r, 'Poza e schimbată.'); })
              .catch(fail).then(function () { pick.disabled = false; pick.classList.remove('busy'); });
          });
        };
        var picked = function () {
          var f = this.files && this.files[0]; this.value = '';
          if (f) loadImage(f).then(framed).catch(fail);
        };
        if (file) file.onchange = picked;
        if (shotIn) shotIn.onchange = picked;
        if (el.querySelector('#prof-dev')) el.querySelector('#prof-dev').onclick = function () { showDevices(); };
        el.querySelector('#prof-out').onclick = function () { api('logout', {}).then(function () { location.hash = ''; location.reload(); }); };
        el.querySelector('#prof-f').onsubmit = function (e) {
          e.preventDefault();
          var f = new FormData(this), my = Object.assign({}, PM.my, { bio: f.get('bio') });
          api('my-save', { my: my }).then(function (r) {
            PM.my = r.my; closeModal(); toast('Profil salvat.');
            var v = (location.hash || '#home').slice(1).split('/')[0];
            if (v === 'home' || v === 'parcurs') route();
          }).catch(fail);
        };
      });
    }).catch(fail);
  }
  $('who-btn').addEventListener('click', openProfile);
  $('top-av').addEventListener('click', openProfile);
  $('sel-viewas').addEventListener('change', function () {
    viewAs = this.value === 'admin' ? '' : this.value;
    try { sessionStorage.setItem('tm-viewas', viewAs); } catch (e) { /* private mode */ }
    applyViewAs();
    if (/^#rol/.test(location.hash)) location.hash = me.pos ? '#rol/' + me.pos : '#home';
    route();
  });

  /* ═════════ Home ═════════ */
  var VIEWS = {};
  VIEWS.home = function () {
    var extra = officer() ? api('ws').catch(function () { return null; }) : api('my').catch(function () { return null; });
    return Promise.all([api('home'), extra, ntLoad()]).then(function (rr) {
      var h = rr[0];
      if (officer() && rr[1]) WS = rr[1]; else if (rr[1]) PM = rr[1];
      cache.home = h;
      var first = me.name.split(' ')[0];
      var next = h.meetings[0];
      var mine = [];
      h.meetings.forEach(function (m) { m.slots.forEach(function (x) { if (x.name && nk(x.name) === nk(me.name)) mine.push({ date: m.date, role: x.label, slot: x.slot }); }); });
      // Everything is in the side menu, so Acasă keeps four shortcuts: tools, mentees, the person's dashboard, members
      var short = [['@tools', 'grid', 'Unelte', officer() ? 'Agenda, cuvântul serii, Basecamp' : 'Cuvântul serii, Basecamp, Toasty']];
      if (me.mentees > 0) short.push(['#club/mentorat', 'mentor', 'Mentorat', me.mentees + (me.mentees === 1 ? ' mentee' : ' mentees')]);
      // The dock already has Roluri, Calendar and Parcurs / Rolul meu: the shortcuts lead elsewhere
      short.push(officer() ? ['#board', 'board', 'Board idei', 'Cardurile ofițerilor'] : ['#formulare', 'forms', 'Formulare roluri', 'Cronometror, Ah-counter, vot']);
      short.push(officer() ? ['#club/admin', 'users', 'Membri', 'Lista clubului'] : ['#club', 'users', 'Club', 'Membri și comitet']);
      var tilesHtml = '<div class="tiles tiles-compact sg">' + short.map(function (t) {
        return (t[0] === '@tools' ? '<button type="button" class="tile" id="home-tools">' : '<a class="tile" href="' + t[0] + '">') + '<span class="ic">' + svg(t[1]) + '</span><b>' + t[2] + '</b><small>' + t[3] + '</small>' + (t[0] === '@tools' ? '</button>' : '</a>');
      }).join('') + '</div>';
      var tools = (agendaHref() ? [[agendaHref(), 'agenda', 'Agenda maker']] : []).concat([['/admin/cuvant', 'word', 'Cuvântul serii']]);
      if (canBadges()) tools.push(['/admin/ecusoane', 'badge', 'Ecusoane']);
      if (siteAdmin()) tools.push(['#site', 'globe', 'Administrare site']);
      else if (blogAdmin()) tools.push(['#blog', 'blog', 'Articole blog']);
      if (canDiplomas()) tools.push(['#diplome', 'dip', 'Diplome']);
      tools.push(['https://toastmasters.org/login', 'path', 'Pathways Basecamp', 1]);
      // DCP e treaba Președintelui: lui îi apare cardul întreg; ceilalți ofițeri văd doar un rând discret, membrii nimic
      var isPres = posNow() === 'pres';
      var dcpHtml = isPres ? dcpCard(h.dcp, h.members) : '';
      var dcpMini = !isPres && officer() && h.dcp ? '<a class="card dcp-mini" href="#rol/pres"><span class="muted small">Progres DCP</span><b>' + h.dcp.done + '/10</b><span class="dcp-mini-bar"><i style="width:' + (h.dcp.done * 10) + '%"></i></span></a>' : '';
      var nextHtml = next ? '<div class="card next stack">' +
        '<div class="row"><span class="pill gold">Următoarea ședință</span><span class="pill">' + (next.lang === 'en' ? 'în engleză' : 'în română') + '</span>' + (next.theme ? '<span class="pill">Tema: ' + esc(next.theme) + '</span>' : '') + '</div>' +
        '<div class="date">' + esc(fmtDate(next.date, true)) + ', 19:30</div>' +
        '<p class="muted">' + (next.open ? next.open + ' roluri libere din ' + next.slots.length : 'Toate rolurile sunt ocupate') + (next.mine.length ? ' · tu ești <b style="color:var(--text)">' + esc(next.mine.join(', ')) + '</b>' : '') + '</p>' +
        '<div class="row"><a class="btn btn-gold" href="#roluri">' + (next.open ? 'Ia un rol' : 'Vezi rolurile') + '</a>' + (officer() ? '<a class="btn btn-ghost" href="/admin/agenda">Deschide agenda</a>' : '') + '<a class="btn btn-ghost" href="#formulare">Formulare</a></div></div>' : '';
      var mineHtml = mine.length ? mine.map(function (x) { return '<div class="li"><div class="d"><b>' + new Date(x.date + 'T12:00').getDate() + '</b><small>' + MONTHS[new Date(x.date + 'T12:00').getMonth()].slice(0, 3) + '</small></div><div class="grow">' + esc(x.role) + '</div>' + rvBtns(x.date, x.slot, x.role, me.name) +
        // the approved Toastmaster of that meeting makes its agenda
        (x.slot === 'roles.tme' && me.tmDates && me.tmDates.indexOf(x.date) >= 0 ? '<a class="btn btn-ghost btn-xs" href="/admin/agenda?date=' + x.date + '">Fă agenda</a>' : '') + '</div>'; }).join('')
        : '<div class="empty">Nu ai niciun rol în următoarele ședințe.<br><a href="#roluri">Alege unul</a></div>';
      var evHtml = h.events.length ? h.events.map(function (e) { return '<div class="li"><div class="d"><b>' + new Date(e.date + 'T12:00').getDate() + '</b><small>' + MONTHS[new Date(e.date + 'T12:00').getMonth()].slice(0, 3) + '</small></div><div class="grow"><b>' + esc(e.title) + '</b><div class="muted small">' + esc([e.end ? evWhen(e) : evHours(e), e.place].filter(Boolean).join(' · ')) + '</div></div></div>'; }).join('')
        : '<div class="empty">Niciun eveniment programat.' + (officer() ? '<br><a href="#calendar">Adaugă unul</a>' : '') + '</div>';
      var bdHtml = h.birthdays.length ? h.birthdays.map(function (b) { return '<div class="li" data-person="' + esc(b.name) + '" role="button" tabindex="0"><span class="avatar" style="width:30px;height:30px;font-size:11px;overflow:hidden">' + face(b.name) + '</span><div class="grow">' + esc(b.name) + '</div><span class="pill' + (b.days === 0 ? ' gold' : '') + '">' + (b.days === 0 ? 'azi 🎂' : b.days === 1 ? 'mâine' : fmtDate(b.date)) + '</span></div>'; }).join('')
        : '<div class="empty">Nicio zi de naștere în următoarele 30 de zile' + (h.members ? '' : '<br>(lista de membri nu e încă importată)') + '.</div>';
      var offHtml = Object.keys(OFF_LABEL).filter(function (k) { return h.officers[k]; }).map(function (k) {
        return '<button type="button" class="off" data-person="' + esc(h.officers[k]) + '" data-pos="' + k + '" aria-haspopup="dialog" aria-label="Deschide profilul: ' + esc(h.officers[k]) + ', ' + esc(OFF_LABEL[k]) + '">' +
          '<span class="avatar" style="width:40px;height:40px;font-size:13px;overflow:hidden">' + face(h.officers[k]) + '</span><span class="off-t"><b>' + esc(h.officers[k]) + '</b><small>' + esc(OFF_LABEL[k]) + '</small></span></button>';
      }).join('');
      var rs = h.roleStats, rsList = (rs && rs.list) || [], rsMax = rsList.length ? rsList[0].roles : 1;
      var statRow = function (x, i) {
        return '<div class="li stat-row" data-person="' + esc(x.name) + '" role="button" tabindex="0"><span class="rank">' + (i + 1) + '</span><span class="avatar" style="width:30px;height:30px;font-size:11px;border-radius:50%;overflow:hidden">' + face(x.name) + '</span>' +
          '<div class="grow"><div class="stat-top"><span>' + esc(x.name) + '</span><b>' + x.roles + '</b></div><div class="stat-bar"><i style="width:' + Math.max(4, Math.round(x.roles / rsMax * 100)) + '%"></i></div>' +
          '<div class="muted small">' + x.speeches + (x.speeches === 1 ? ' discurs' : ' discursuri') + (x.lastRole ? ' · ultimul rol ' + esc(fmtDM(x.lastRole)) : '') + '</div>' +
          (rs && rs.reset ? '<div class="muted small">Total: ' + x.totalRoles + ' roluri · ' + x.totalSpeeches + (x.totalSpeeches === 1 ? ' discurs' : ' discursuri') + '</div>' : '') + '</div></div>';
      };
      var statsHtml = rsList.length ? rsList.slice(0, 5).map(statRow).join('') : '<div class="empty">' + (rs && rs.reset ? 'Niciun rol în clasamentul din 2027 încă.' : 'Niciun rol în agendele salvate sau în istoricul clubului.') + '</div>';
      var myStat = rs && rs.mine ? '<span class="muted">ținute: ' + rs.mine.roles + (rs.mine.roles === 1 ? ' rol, ' : ' roluri, ') + rs.mine.speeches + (rs.mine.speeches === 1 ? ' discurs' : ' discursuri') + '</span>' : '';
      var waitN = reviewer() ? h.meetings.reduce(function (n, m) { return n + (m.waiting || 0); }, 0) : 0;
      var waitHtml = waitN ? '<section class="card review-bar"><div class="grow"><b>' + waitN + (waitN === 1 ? ' cerere de rol așteaptă' : ' cereri de roluri așteaptă') + ' aprobarea ta</b><p class="muted small">Ce aprobi intră automat în agendă.</p></div><a class="btn btn-gold" href="#roluri">Vezi cererile</a></section>' : '';
      view.innerHTML =
        heroHtml(h, first, next, officer() && rr[1], NT ? ntCard() : waitHtml) +
        homeCols(dcpHtml, tilesHtml, [
          '<div class="card"><h2>Rolurile mele ' + myStat + '</h2><div class="list">' + mineHtml + '</div></div>',
          '<div class="card"><h2>Evenimente <a class="muted small" href="#calendar">calendar</a></h2><div class="list">' + evHtml + '</div></div>',
          // Birthdays are personal data: officers see the club's, a member only their own (and only when it is near)
          h.birthdaysAll ? '<div class="card"><h2>Zile de naștere <span class="muted">30 de zile</span></h2><div class="list">' + bdHtml + '</div></div>'
            : h.birthdays.length ? '<div class="card"><h2>Ziua ta de naștere</h2><div class="list">' + bdHtml + '</div></div>' : '',
          !rsList.length && !officer() ? '' : '<div class="card"><h2><span>Top 5 · cele mai multe roluri' + (rs && rs.reset ? ' din 2027' : '') + '</span>' + (rsList.length > 5 ? '<button type="button" class="btn btn-ghost btn-xs" data-top-all>Vezi tot</button>' : '') + '</h2><div class="list">' + statsHtml + '</div></div>',
          '<div class="card"><h2>Comitetul clubului</h2><div class="off-grid">' + offHtml + '</div></div>' + dcpMini]);
      // The whole ranking, in a sheet; each person opens their card
      if (NT && NT.news.length) setTimeout(ntSeen, 1500);   // shown on Acasă: seen
      var topAll = view.querySelector('[data-top-all]');
      if (topAll) topAll.onclick = function () {
        modal('Clasament roluri' + (rs && rs.reset ? ' din 2027' : ''), '<div class="list top-all" data-nofocus>' + rsList.map(statRow).join('') + '</div>');
      };
      view.querySelectorAll('.mydash [data-row]').forEach(function (b) { b.onclick = function () { location.hash = '#rol/' + b.dataset.row.split('|')[0]; }; });
      view.querySelectorAll('.mydash [data-chk]').forEach(function (c) {
        c.onchange = function () {
          var done = [].slice.call(view.querySelectorAll('.mydash [data-chk]:checked')).map(function (x) { return x.dataset.chk; });
          api('ws-save', { pos: 'saa', section: 'checklist', state: { date: WS.ctx.meetings[0].date, done: done } }).then(function (r) { var ctx = WS.ctx; WS = r; WS.ctx = ctx; toast(done.length + ' bifate.'); }).catch(fail);
        };
      });
      $('home-tools').onclick = function () {
        // Aceeași grilă ca meniul de pe telefon (3 pe rând, fără locuri goale)
        modal('Unelte', '<div class="sheet-grid sg tools-grid">' + tools.map(function (t) { return '<a href="' + t[0] + '"' + (t[3] ? ' target="_blank" rel="noopener"' : '') + '>' + svg(t[1]) + '<span>' + t[2] + (t[3] ? ' ↗' : '') + '</span></a>'; }).join('') + '</div><div class="row tools-close"><button type="button" class="btn btn-ghost btn-sm" data-close>Închide</button></div>', function (el) {
          el.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { closeModal(); }); });
        });
      };
    });
  };

  /* ═════════ Role sign-up ═════════ */
  var PATHS = ['Dynamic Leadership', 'Engaging Humor', 'Motivational Strategies', 'Persuasive Influence', 'Presentation Mastery', 'Visionary Communication'];
  VIEWS.roluri = function () {
    return api('meetings').then(function (r) { cache.meetings = r.meetings; drawMeetings(r.meetings); });
  };
  var MEET_OPEN = {};
  // VPE and admins approve role requests (the server checks the same rule)
  function reviewer() { return role() === 'admin' || me.pos === 'vpe'; }
  /* A meeting's slots in two groups: the roles, then the speeches, each speech a column with its speaker above its
     evaluator (on a narrow card a pair is a row, on a phone one under the other) */
  function slotGroups(m, one) {
    var roles = [], sp = {}, order = [];
    m.slots.forEach(function (s) {
      var x = /^speeches\.(\d+)\.(speaker|evaluator)$/.exec(s.slot);
      if (!x) { roles.push(s); return; }
      if (!sp[x[1]]) { sp[x[1]] = {}; order.push(x[1]); }
      sp[x[1]][x[2]] = s;
    });
    var rolesHtml = '<div class="slots">' + roles.map(function (s) { return one(s); }).join('') + '</div>';
    if (!order.length) return rolesHtml;
    return (roles.length ? '<p class="slots-h">Roluri</p>' + rolesHtml : '') +
      '<p class="slots-h">Discursuri</p><div class="speeches" style="--n:' + order.length + '">' + order.map(function (n) {
        return '<div class="sp-col">' + (sp[n].speaker ? one(sp[n].speaker) : '') + (sp[n].evaluator ? one(sp[n].evaluator) : '') + '</div>';
      }).join('') + '</div>';
  }
  function drawMeetings(ms) {
    var mk = me.name.toLowerCase(), rv = reviewer();
    var waiting = ms.reduce(function (n, m) { return n + (m.waiting || 0); }, 0);
    var intro = rv ? 'Cererile membrilor apar ca „în așteptare”. Ce aprobi intră automat în agenda ședinței. Un rol liber îl poți atribui direct cuiva, iar pe oricine îl poți scoate din rol.'
      : 'Alegi un rol, VPE îl aprobă, apoi apare automat în agenda ședinței. Dacă nu mai poți ajunge, renunță din timp.';
    var queue = rv && waiting ? '<section class="card review-bar"><div class="grow"><b>' + waiting + (waiting === 1 ? ' cerere așteaptă' : ' cereri așteaptă') + ' aprobarea ta</b><p class="muted small">Aprobă sau respinge fiecare rol mai jos, sau pe toate odată.</p></div><button class="btn btn-gold" data-approve-all="">Aprobă tot</button></section>' : '';
    view.innerHTML = '<details class="role-help"><summary>Cum funcționează înscrierea?</summary><p>' + intro + '</p></details>' + queue +
      '<div class="stack meets" style="gap:16px">' + ms.map(function (m, mi) {
        return '<section class="card meet' + (MEET_OPEN[m.date] === false || (MEET_OPEN[m.date] === undefined && mi > 0 && phone()) ? ' shut' : '') + '" data-meetd="' + m.date + '">' + meetFlag(m.lang) + '<div class="meet-head" role="button" tabindex="0"><h2>' + esc(phone() ? fmtShort(m.date) : fmtDate(m.date, true)) + '</h2><div class="row">' +
          (function () { var rc = roleCount(m); return '<span class="pill ' + (rc.free || rc.spFree ? 'gold' : 'good') + '">' + (rc.free || rc.spFree ? freeShort(rc) : 'complet') + '</span>'; })() +
          (m.waiting ? '<span class="pill wait">' + m.waiting + ' în așteptare</span>' : '') +
          (rv && m.waiting > 1 ? '<button class="btn btn-ghost btn-xs" data-approve-all="' + m.date + '">Aprobă tot</button>' : '') + '</div></div>' +
          slotGroups(m, function (s) {
            var p = s.pending;
            if (p && (p.replace || p.remove) && !rv) p = null;   // only VPE sees changes from the sheet to taken roles
            var who = s.name || (p && p.name) || '';
            var mine = who && who.toLowerCase() === mk, key = m.date + '|' + s.slot;
            // a speech's evaluator is taken once the speech has a speaker (VPE can still assign it)
            var evN = /^speeches\.(\d+)\.evaluator$/.exec(s.slot), spk = evN && m.slots.filter(function (z) { return z.slot === 'speeches.' + evN[1] + '.speaker'; })[0];
            var noSpk = !!(spk && !(spk.name || (spk.pending && !spk.pending.remove)));
            var btn = !who ? (rv ? '<span class="row review-btns" style="gap:6px;flex-wrap:nowrap"><button class="btn btn-ghost btn-xs" data-rasg="' + esc(key + '|' + s.label) + '">Atribuie</button><button class="btn btn-gold btn-xs" data-take="' + key + '">Iau</button></span>' : noSpk ? '<span class="muted small slot-wait" title="Evaluatorul se alege după ce discursul are vorbitor">după vorbitor</span>' : '<button class="btn btn-gold btn-xs" data-take="' + key + '">' + (phone() ? 'Iau' : 'Iau rolul') + '</button>')
              : p && rv ? '<span class="row review-btns" style="gap:6px;flex-wrap:nowrap"><button class="btn btn-gold btn-xs" data-ok="' + key + '">Aprobă</button><button class="btn btn-ghost btn-xs ico-btn" data-no="' + key + '" aria-label="Respinge cererea lui ' + esc(who) + '" title="Respinge">✕</button></span>'
              : (mine || officer()) ? '<button class="btn btn-ghost btn-xs" data-free="' + key + '">' + (mine ? 'Renunț' : p ? 'Retrage' : rv ? 'Scoate' : 'Eliberează') + '</button>' : '';
            var src = p || s;
            // The speech's title, path and level: a line under the slot that opens to the whole text (a long title no longer squeezes the name)
            var speech = src.title && !(p && (p.remove || p.replace))
              ? '„' + esc(src.title) + '”' + (src.path ? ' · ' + esc(src.path) + (src.level ? ' L' + esc(src.level) : '') : '') : '';
            var extra = '';
            // The speaker (or the one asking for the slot) and admins change the speech's details
            if (who && /speaker$/.test(s.slot) && !(p && (p.remove || p.replace)) && (mine || me.role === 'admin')) {
              SPEECH_SLOT[key] = { title: src.title || '', path: src.path || '', level: src.level || '', project: src.project || '', who: who, label: s.label };
              btn = '<span class="row review-btns" style="gap:6px;flex-wrap:nowrap"><button class="btn btn-ghost btn-xs ico-btn" data-sedit="' + esc(key) + '" aria-label="Editează discursul lui ' + esc(who) + '" title="Editează discursul"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>' + btn + '</span>';
            }
            if (p && p.remove) extra = '<small class="wait-t">Sheet: rol golit</small>';
            else if (p && p.replace) extra = '<small class="wait-t">Sheet: ' + esc(p.name) + ' în loc</small>';
            var av = who ? '<span class="avatar" style="overflow:hidden" data-person="' + esc(who) + '">' + face(who) + '</span>' : '<span class="avatar avatar-free" aria-hidden="true">+</span>';
            return '<div class="slot' + (!who ? ' open' + (rv ? ' rvfree' : '') : '') + (p ? ' pending' : '') + (mine && !p ? ' mine' : '') + '">' + roleInfoBtn(s.slot, s.label) + av + '<div class="t"><small>' + esc(s.label) + (p ? ' · <span class="wait-t">' + (p.from === 'sheet' ? 'din sheet, ' : '') + 'așteaptă VPE</span>' : '') + '</small>' +
              (who ? '<b data-person="' + esc(who) + '" role="button" tabindex="0">' + esc(who) + '</b>' : '<b class="free">liber</b>') + extra + '</div>' +
              (btn ? '<div class="slot-actions">' + btn + '</div>' : '') +
              (speech ? '<details class="slot-speech"><summary>' + speech + '</summary></details>' : '') + '</div>';
          }) + '</section>';
      }).join('') + '</div>';
    view.querySelectorAll('.meet-head').forEach(function (h) {
      var sec = h.parentNode, tog = function () { sec.classList.toggle('shut'); MEET_OPEN[sec.dataset.meetd] = !sec.classList.contains('shut'); h.setAttribute('aria-expanded', MEET_OPEN[sec.dataset.meetd]); };
      h.setAttribute('aria-expanded', !sec.classList.contains('shut'));
      h.onclick = function (e) { if (!e.target.closest('button')) tog(); };
      h.onkeydown = function (e) { if (e.target === h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tog(); } };
    });
    view.querySelectorAll('[data-take]').forEach(function (b) { b.onclick = function () { take(b.dataset.take); }; });
    view.querySelectorAll('[data-sedit]').forEach(function (b) { b.onclick = function () { slotSpeechEdit(b.dataset.sedit); }; });
    view.querySelectorAll('[data-free]').forEach(function (b) { b.onclick = function () { free(b.dataset.free); }; });
    view.querySelectorAll('[data-ok],[data-no]').forEach(function (b) {
      b.onclick = function () {
        var ok = 'ok' in b.dataset, p = (b.dataset.ok || b.dataset.no).split('|');
        b.disabled = true;
        api('signup-review', { date: p[0], slot: p[1], ok: ok }).then(function (r) { cache.meetings = r.meetings; drawMeetings(r.meetings); toast(ok ? 'Aprobat. Rolul e în agendă.' : 'Cererea a fost respinsă.'); }).catch(function (e) { b.disabled = false; fail(e); });
      };
    });
    view.querySelectorAll('[data-approve-all]').forEach(function (b) {
      b.onclick = function () {
        var date = b.dataset.approveAll;
        b.disabled = true;
        api('signup-review-all', date ? { date: date } : {}).then(function (r) {
          cache.meetings = r.meetings; drawMeetings(r.meetings);
          toast(r.approved + (r.approved === 1 ? ' rol aprobat' : ' roluri aprobate') + ' și trecute în agendă.' + (r.rejected ? ' ' + r.rejected + ' nu mai erau libere.' : ''));
        }).catch(function (e) { b.disabled = false; fail(e); });
      };
    });
  }
  /* The "i" next to a role: what it does, from /role-info.js */
  function roleInfoBtn(slot, label) {
    var k = window.TM_ROLE_INFO && window.TM_ROLE_INFO.keyOf(slot);
    return k && window.TM_ROLE_INFO[k] ? '<button type="button" class="role-i" data-rinfo="' + k + '" aria-label="Ce face rolul: ' + esc(label) + '" title="Ce face rolul"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 11v7"/><circle cx="12" cy="6.2" r="1.9" fill="currentColor" stroke="none"/></svg></button>' : '';
  }
  function showRoleInfo(k) {
    var R = window.TM_ROLE_INFO[k]; if (!R) return;
    var x = EN_UI ? R.en : R.ro, L = EN_UI ? { b: 'Before the meeting', d: 'During the meeting', a: 'At the end', t: 'Time', tip: 'Tip' } : { b: 'Înainte de ședință', d: 'În ședință', a: 'La final', t: 'Timp', tip: 'Sfat' };
    var list = function (h, arr) { return arr && arr.length ? '<div class="ri-sec"><p class="cp-label">' + h + '</p><ul>' + arr.map(function (li) { return '<li>' + esc(li) + '</li>'; }).join('') + '</ul></div>' : ''; };
    var formOn = R.form && FORM_TABS.some(function (t) { return t[0] === R.form; });
    modal(x.t, '<div class="stack role-info" data-no-tr data-nofocus><p class="ri-lead">' + esc(x.s) + '</p>' + list(L.b, x.before) + list(L.d, x.during) + list(L.a, x.after) +
      '<div class="ri-facts"><div><b>' + L.t + '</b><span>' + esc(x.time).replace(/(\d)-(?=\d)/g, '$1&#8209;') + '</span></div><div><b>' + L.tip + '</b><span>' + esc(x.tip) + '</span></div></div>' +
      '<div class="row">' + (formOn ? '<button type="button" class="btn btn-gold btn-sm" id="ri-form">' + (EN_UI ? 'Open the form' : 'Deschide formularul') + '</button>' : '') +
      '<a class="btn btn-ghost btn-sm" href="' + esc(R.link) + '" target="_blank" rel="noopener">' + (EN_UI ? 'On toastmasters.org ↗' : 'Pe toastmasters.org ↗') + '</a></div></div>', function (el) {
      var b = el.querySelector('#ri-form');
      if (b) b.onclick = function () { F.tab = R.form; closeModal(); if (location.hash === '#formulare') route(); else location.hash = '#formulare'; };
    });
  }
  // "Copiază" next to a number (the Member ID)
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy]'); if (!b) return;
    e.stopPropagation();
    (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.copy) : Promise.reject()).then(function () { toast('Copiat: ' + b.dataset.copy); }, function () { toast(b.dataset.copy); });
  });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-rinfo]'); if (b) { e.stopPropagation(); showRoleInfo(b.dataset.rinfo); } });
  // A speech form: the speaker's usual path and level (latest speech in the agendas, else the club export),
  // unless already chosen by hand. Asked once per visit.
  var SPK = null;
  var pathKey = function (n) { return String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1; }).sort().join(' '); };
  function updateProjectSuggestions(form) {
    var path = form.querySelector('[name="path"]'), level = form.querySelector('[name="level"]'), list = form.querySelector('#speech-projects');
    if (!path || !level || !list) return;
    var data = window.TM_PATHWAYS, n = +level.value, def = data && (n === 1 ? data.L1 : data.PATHS[path.value] && data.PATHS[path.value].levels[n - 1]);
    var projects = def ? def.required.concat(def.electives) : [];
    list.innerHTML = projects.map(function (p) { return '<option value="' + esc(p) + '"></option>'; }).join('');
  }
  function wireProjectSuggestions(form) {
    var path = form.querySelector('[name="path"]'), level = form.querySelector('[name="level"]');
    if (!path || !level) return;
    path.addEventListener('change', function () { updateProjectSuggestions(form); });
    level.addEventListener('change', function () { updateProjectSuggestions(form); });
    updateProjectSuggestions(form);
  }
  // An admin, the VPE or the speaker's mentor corrects a speech's details. sp: { date, title, path, level, project, id? }
  function canEditSpeeches() { return reviewer() || !!(viewAs && realMe && realMe.role === 'admin'); }
  function editSpeech(sp, speaker, done) {
    modal('Editează discursul, ' + fmtDate(sp.date), '<form class="stack" id="se-f"><label class="lbl">Titlul<input class="in" name="title" maxlength="140" value="' + esc(sp.title || '') + '" /></label>' +
      '<div class="grid g2"><label class="lbl">Path<select class="in" name="path"><option value="">alege</option>' + PATHS.map(function (p) { return '<option' + (p === sp.path ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></label>' +
      '<label class="lbl">Nivel<select class="in" name="level">' + [1, 2, 3, 4, 5].map(function (i) { return '<option' + (i === (+sp.level || 1) ? ' selected' : '') + '>' + i + '</option>'; }).join('') + '</select></label></div>' +
      '<label class="lbl">Proiect / lecție<input class="in" name="project" list="speech-projects" maxlength="120" value="' + esc(sp.project || '') + '" placeholder="alege din sugestii sau scrie" /><datalist id="speech-projects"></datalist></label>' +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></div></form>', function (el) {
      var form = el.querySelector('#se-f');
      wireProjectSuggestions(form);
      form.onsubmit = function (e) {
        e.preventDefault();
        var f = new FormData(form), btn = form.querySelector('.btn-gold'), b = { date: sp.date, speaker: speaker, id: sp.id || '' };
        ['title', 'path', 'level', 'project'].forEach(function (key) { b[key] = f.get(key); });
        btn.disabled = true;
        api('speech-edit', b).then(function (r) { closeModal(); toast('Discursul a fost actualizat.'); done(r); }).catch(function (er) { btn.disabled = false; fail(er); });
      };
    });
  }
  function fillPath(form, name) {
    (SPK ? Promise.resolve(SPK) : api('speaker-paths').then(function (r) { SPK = r.paths || {}; return SPK; }, function () { return {}; })).then(function (m) {
      var x = name && m[pathKey(name)], ps = form.querySelector('[name="path"]'), lv = form.querySelector('[name="level"]');
      if (!ps || (ps.value && ps.value !== ps.dataset.auto)) return;
      if (!x) { if (ps.dataset.auto) { ps.value = ''; ps.dataset.auto = ''; if (lv && lv.value === lv.dataset.auto) lv.value = ''; } updateProjectSuggestions(form); return; }
      if (![].some.call(ps.options, function (o) { return o.value === x.path; })) ps.insertAdjacentHTML('beforeend', '<option>' + esc(x.path) + '</option>');
      ps.value = ps.dataset.auto = x.path;
      if (lv && (!lv.value || lv.value === lv.dataset.auto)) lv.value = lv.dataset.auto = String(x.level);
      updateProjectSuggestions(form);
    });
  }
  function take(v) {
    var p = v.split('|'), date = p[0], slot = p[1];
    var go = function (speech) {
      return api('signup', { date: date, slot: slot, speech: speech }).then(function (r) {
        closeModal(); cache.meetings = r.meetings; drawMeetings(r.meetings);
        toast(r.pending ? 'Cererea a ajuns la VPE. După aprobare apari în agenda din ' + fmtDate(date) + '.' : 'Gata, ești în agenda din ' + fmtDate(date) + '.');
      }).catch(fail);
    };
    if (!/speaker$/.test(slot)) return go(null);
    modal('Discursul tău, ' + fmtDate(date), '<form class="stack" id="sp-f">' +
      '<label class="lbl">Titlul discursului<input class="in" name="title" maxlength="120" placeholder="poți completa și mai târziu" /></label>' +
      '<label class="lbl">Parcursul Pathways<select class="in" name="path"><option value="">alege</option>' + PATHS.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></label>' +
      '<div class="grid g2"><label class="lbl">Nivel<select class="in" name="level"><option value="">-</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label>' +
      '<label class="lbl">Proiect / lecție<input class="in" name="project" list="speech-projects" maxlength="120" placeholder="alege din sugestii sau scrie" /><datalist id="speech-projects"></datalist></label></div>' +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">' + (reviewer() ? 'Iau rolul' : 'Cer rolul') + '</button></div></form>', function (el) {
      var form = el.querySelector('#sp-f');
      wireProjectSuggestions(form);
      fillPath(form, me && me.name);
      el.querySelector('#sp-f').onsubmit = function (e) { e.preventDefault(); var f = new FormData(this); go({ title: f.get('title'), path: f.get('path'), level: f.get('level'), project: f.get('project') }); };
    });
  }
  // Editing the speech in an upcoming slot (Vorbitor 1, 2, 3): title, path, level, project
  var SPEECH_SLOT = {};
  function slotSpeechEdit(key) {
    var sp = SPEECH_SLOT[key], p = key.split('|'), date = p[0], slot = p[1];
    if (!sp) return;
    var paths = PATHS.indexOf(sp.path) < 0 && sp.path ? PATHS.concat([sp.path]) : PATHS;
    modal(sp.label + ', ' + fmtDate(date), '<form class="stack" id="ss-f">' +
      (sp.who !== me.name ? '<p class="muted small" style="margin:0">Discursul lui <b data-no-tr>' + esc(sp.who) + '</b></p>' : '') +
      '<label class="lbl">Titlul discursului<input class="in" name="title" maxlength="120" value="' + esc(sp.title) + '" placeholder="poți completa și mai târziu" /></label>' +
      '<label class="lbl">Parcursul Pathways<select class="in" name="path"><option value="">alege</option>' + paths.map(function (x) { return '<option' + (x === sp.path ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>' +
      '<div class="grid g2"><label class="lbl">Nivel<select class="in" name="level"><option value="">-</option>' + [1, 2, 3, 4, 5].map(function (i) { return '<option' + (String(i) === String(sp.level) ? ' selected' : '') + '>' + i + '</option>'; }).join('') + '</select></label>' +
      '<label class="lbl">Proiect / lecție<input class="in" name="project" list="speech-projects" maxlength="120" value="' + esc(sp.project) + '" placeholder="alege din sugestii sau scrie" /><datalist id="speech-projects"></datalist></label></div>' +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></div></form>', function (el) {
      var form = el.querySelector('#ss-f');
      wireProjectSuggestions(form);
      form.onsubmit = function (e) {
        e.preventDefault();
        var f = new FormData(form), btn = form.querySelector('.btn-gold');
        btn.disabled = true;
        api('slot-speech', { date: date, slot: slot, speech: { title: f.get('title'), path: f.get('path'), level: f.get('level'), project: f.get('project') } }).then(function (r) {
          closeModal(); cache.meetings = r.meetings; drawMeetings(r.meetings); toast('Discursul a fost actualizat.');
        }).catch(function (er) { btn.disabled = false; fail(er); });
      };
    });
  }
  function free(v) {
    var p = v.split('|');
    api('unsign', { date: p[0], slot: p[1] }).then(function (r) { if (r.meetings) { cache.meetings = r.meetings; drawMeetings(r.meetings); } toast('Rolul e din nou liber.'); }).catch(fail);
  }

  /* ── VPE: approve, remove and assign roles from every list that shows them ── */
  var nk = function (n) { return String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); };
  // Redraws the current page in place (no skeleton, same scroll position)
  function redraw() {
    var id = (location.hash || '#home').slice(1).split('/')[0], y = window.scrollY;
    return (VIEWS[id] || VIEWS.home)().then(function () { window.scrollTo(0, y); }).catch(fail);
  }
  function meetingsNow() { return api('meetings').then(function (r) { cache.meetings = r.meetings; return r.meetings; }); }
  // The agenda slot behind a role from someone's history (role key from the agendas, n for evaluators)
  function slotOf(date, name, role, n) {
    var m = (cache.meetings || []).filter(function (x) { return x.date === date; })[0];
    if (!m) return null;
    var want = ['tme', 'ttm', 'ge', 'timer', 'ah', 'gram'].indexOf(role) >= 0 ? 'roles.' + role : role === 'evaluator' && n ? 'speeches.' + (n - 1) + '.evaluator' : null;
    var s = m.slots.filter(function (x) { return x.name && nk(x.name) === nk(name) && (want ? x.slot === want : role === 'speaker' ? /speaker$/.test(x.slot) : role === 'evaluator' && /evaluator$/.test(x.slot)); })[0];
    return s ? s.slot : null;
  }
  // The meeting's language as a small flag in the card's corner
  function meetFlag(lang) {
    var en = lang === 'en', t = en ? 'Ședință în engleză' : 'Ședință în română';
    return '<span class="meet-flag" role="img" aria-label="' + t + '" title="' + t + '">' + (en
      ? '<svg viewBox="0 0 22 22" aria-hidden="true"><rect width="22" height="22" fill="#004165"/><path d="M0 0L22 22M22 0L0 22" stroke="#fff" stroke-width="6"/><path d="M0 0L22 22M22 0L0 22" stroke="#C8102E" stroke-width="3.5"/><rect x="8.5" width="5" height="22" fill="#fff"/><rect y="8.5" width="22" height="5" fill="#fff"/><rect x="9.5" width="3" height="22" fill="#C8102E"/><rect y="9.5" width="22" height="3" fill="#C8102E"/></svg>'
      : '<i class="mf-ro"></i>') + '</span>';
  }
  // Buttons for one slot: a waiting request (approve / reject), a taken role (remove) or a free one (assign)
  function rvBtns(date, slot, label, name, pending) {
    if (!reviewer() || !slot) return '';
    var k = esc(date + '|' + slot);
    if (pending) return '<span class="row review-btns" style="gap:6px;flex-wrap:nowrap"><button class="btn btn-gold btn-xs" data-rok="' + k + '">Aprobă</button><button class="btn btn-ghost btn-xs ico-btn" data-rno="' + k + '" aria-label="Respinge cererea lui ' + esc(pending) + '" title="Respinge">✕</button></span>';
    if (name) return '<button class="btn btn-ghost btn-xs ico-btn" data-rdel="' + k + '|' + esc(name) + '" aria-label="Scoate-l pe ' + esc(name) + ' din rol" title="Scoate din rol">✕</button>';
    return '<button class="btn btn-ghost btn-xs" data-rasg="' + k + '|' + esc(label) + '">Atribuie</button>';
  }
  // Everyone in the club, for the pickers: the officers' list when there is one, else the Club page's members
  function clubNames() {
    var l = (realMe && realMe.people) || (WS && WS.ctx && WS.ctx.people) || [];
    if (l.length) return Promise.resolve(peopleNames());
    return api('club').then(function (r) { return (r.members || []).map(function (m) { return m.name; }).sort(function (a, b) { return a.localeCompare(b, 'ro'); }); })
      .catch(function () { return []; });
  }
  function peopleNames() {
    var l = (realMe && realMe.people) || (WS && WS.ctx && WS.ctx.people) || [];
    return l.map(function (p) { return p.name; }).filter(Boolean).sort(function (a, b) { return a.localeCompare(b, 'ro'); });
  }
  function assign(date, slot, label, after) {
    var sp = /speaker$/.test(slot);
    modal(label + ', ' + fmtDate(date), '<form class="stack" id="as-f">' + namePicker(peopleNames()) +
      (sp ? '<label class="lbl">Titlul discursului<input class="in" name="title" maxlength="120" placeholder="se poate completa și mai târziu" /></label>' +
        '<div class="grid g2"><label class="lbl">Path<select class="in" name="path"><option value="">alege</option>' + PATHS.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></label>' +
        '<label class="lbl">Nivel<select class="in" name="level"><option value="">-</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label></div>' +
        '<label class="lbl">Proiect / lecție<input class="in" name="project" list="speech-projects" maxlength="120" placeholder="alege din sugestii sau scrie" /><datalist id="speech-projects"></datalist></label>' : '') +
      (sp ? '' : '<p class="muted small">Atinge un nume: intră direct în agendă.</p>') +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Atribuie</button></div></form>', function (el) {
      el.querySelector('#as-f').onsubmit = function (e) {
        e.preventDefault(); var f = new FormData(this), b = this.querySelector('.btn-gold'), who = pickedName(this);
        if (!who) { toast('Alege cine ia rolul.'); return; }
        b.disabled = true;
        api('assign', { date: date, slot: slot, name: who, speech: sp ? { title: f.get('title'), path: f.get('path'), level: f.get('level'), project: f.get('project') } : null }).then(function (r) {
          closeModal(); cache.meetings = r.meetings; toast(r.name + ' e în agenda din ' + fmtDate(date) + ', ' + label + '.'); return after ? after(r) : redraw();
        }).catch(function (er) { b.disabled = false; fail(er); });
      };
      wirePicker(el);
      if (sp) {
        var asf = el.querySelector('#as-f'), later = function () { setTimeout(function () { fillPath(asf, pickedName(asf)); }, 0); };
        wireProjectSuggestions(asf);
        asf.addEventListener('click', function (e) { if (e.target.closest('.pk')) later(); });
        asf.addEventListener('change', function (e) { if (e.target.classList.contains('pk-in')) later(); });
      }
      // A role (not a speech, which has more to fill in): tapping a name assigns it at once. "Alt nume" still
      // waits for the name to be typed and the button.
      if (!sp) el.querySelector('.pk-grid').addEventListener('click', function (e) {
        var pick = e.target.closest('[data-pk]'), form = el.querySelector('#as-f');
        if (!pick || pick.disabled || form.querySelector('.btn-gold').disabled) return;
        if (form.requestSubmit) form.requestSubmit(); else form.querySelector('.btn-gold').click();
      });
    });
  }
  // Who takes a role: the club as a scrollable grid of cards (3 per row, 3 rows visible), a search on top
  // and "Alt nume" last, for a guest or someone not yet in the list
  var PK_SEQUENCE = 0;
  // options.multi: several names (options.values), each card toggles; options.hidden: a hidden field named
  // options.name holds the chosen name, for forms read field by field. Every choice fires "pk-change" on the box
  // ({ detail: { name } }, or { names } with multi).
  function namePicker(names, options) {
    options = options || {};
    var label = options.label || 'Cine ia rolul', field = options.name || 'other', multi = !!options.multi, values = options.values || [];
    var value = options.value || '', allowOther = !multi && options.allowOther !== false, allowNone = !multi && !!options.allowNone;
    var disabled = options.disabled ? ' disabled' : '', labelId = 'pk-l-' + (++PK_SEQUENCE);
    // a chosen name that is not in the list (yet) still shows as a card when it cannot be typed in "Alt nume"
    names = names.slice();
    (multi ? values : value && !allowOther ? [value] : []).forEach(function (n) { if (n && names.indexOf(n) < 0) names.push(n); });
    var selectedName = names.indexOf(value) >= 0;
    var selectedOther = allowOther && (value ? !selectedName : !names.length && !allowNone);
    var selectedNone = allowNone && !value;
    var guests = options.guests || [];
    var card = function (n) {
      var w = n.split(' '), first = w.shift(), guest = guests.indexOf(n) >= 0;
      return '<button type="button" class="pk' + (guest ? ' pk-guest' : '') + '" role="' + (multi ? 'checkbox' : 'radio') + '" aria-checked="' + (multi ? values.indexOf(n) >= 0 : n === value) + '" data-pk="' + esc(n) + '"' + disabled + '><span class="avatar pk-av">' + face(n) + '</span><span class="pk-n">' + esc(first) + '<br>' + esc(w.join(' ')) + '</span>' + (guest ? '<span class="pk-tag">invitat</span>' : '') + '</button>';
    };
    var none = allowNone ? '<button type="button" class="pk pk-none" role="radio" aria-checked="' + selectedNone + '" data-pk-none' + disabled + '><span class="avatar pk-av pk-plus" aria-hidden="true">—</span><span class="pk-n">' + esc(options.noneLabel || 'Nimeni') + '</span></button>' : '';
    var other = allowOther ? '<button type="button" class="pk pk-other" role="radio" aria-checked="' + selectedOther + '" data-pk-other' + disabled + '><span class="avatar pk-av pk-plus" aria-hidden="true">+</span><span class="pk-n">' + esc(options.otherLabel || 'Alt nume') + '<br><small>' + esc(options.otherHint || 'invitat sau nou') + '</small></span></button>' : '';
    var hid = options.hidden ? '<input type="hidden" class="pk-val" name="' + esc(field) + '" value="' + esc(value) + '" />' : '';
    return '<div class="pk-box" data-name="' + esc(field) + '"' + (multi ? ' data-multi' : '') + '>' + hid + '<div class="pk-top"><span class="lbl" id="' + labelId + '">' + esc(label) + '</span>' + (names.length > 9 ? '<input class="in in-sm pk-q" type="search" placeholder="Caută" aria-label="Caută un nume" autocomplete="off"' + disabled + ' />' : '') + '</div>' +
      '<div class="pk-grid" role="' + (multi ? 'group' : 'radiogroup') + '" aria-labelledby="' + labelId + '">' + none + names.map(card).join('') + other + '</div>' +
      (allowOther ? '<input class="in pk-in"' + (options.hidden ? '' : ' name="' + esc(field) + '"') + ' maxlength="80" autocomplete="off" placeholder="' + esc(options.otherPlaceholder || 'Numele complet') + '"' + disabled + (selectedOther ? '' : ' hidden') + ' value="' + esc(selectedOther ? value : '') + '" />' : '') + '</div>';
  }
  function wirePicker(el) {
    el.querySelectorAll('.pk-box').forEach(function (box) {
      var grid = box.querySelector('.pk-grid'), other = box.querySelector('.pk-in'), q = box.querySelector('.pk-q'), val = box.querySelector('.pk-val');
      if (!grid || box.dataset.wired) return;
      box.dataset.wired = '1';
      var changed = function () {
        var detail = box.hasAttribute('data-multi')
          ? { names: [].map.call(grid.querySelectorAll('.pk[aria-checked="true"]'), function (x) { return x.dataset.pk; }) }
          : { name: pickedName(box) };
        if (val) val.value = detail.name || '';
        box.dispatchEvent(new CustomEvent('pk-change', { detail: detail, bubbles: true }));
      };
      grid.addEventListener('click', function (e) {
        var b = e.target.closest('.pk'); if (!b || !grid.contains(b) || b.disabled) return;
        if (box.hasAttribute('data-multi')) { b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true')); return changed(); }
        grid.querySelectorAll('.pk').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        if (other) {
          other.hidden = !b.hasAttribute('data-pk-other');
          if (!other.hidden) other.focus();
          else other.value = '';
        }
        changed();
      });
      if (other) other.addEventListener('input', changed);
      if (q) q.addEventListener('input', function () {
        var t = nk(q.value);
        grid.querySelectorAll('[data-pk]').forEach(function (b) { b.hidden = !!t && nk(b.dataset.pk).indexOf(t) === -1 && b.dataset.pk.toLowerCase().indexOf(q.value.trim().toLowerCase()) === -1; });
      });
    });
  }
  function pickedName(form, field) {
    var box = form.classList.contains('pk-box') ? form : [].filter.call(form.querySelectorAll('.pk-box'), function (x) { return !field || x.dataset.name === field; })[0];
    var b = box && box.querySelector('.pk[aria-checked="true"]');
    if (!b) return '';
    return b.hasAttribute('data-pk') ? b.dataset.pk : b.hasAttribute('data-pk-other') ? (box.querySelector('.pk-in').value || '').trim() : '';
  }
  view.addEventListener('click', function (e) {
    var b = e.target.closest('[data-rok],[data-rno],[data-rdel],[data-rasg],[data-rsp]');
    if (!b || !view.contains(b)) return;
    e.stopPropagation();
    var d = b.dataset, p;
    if (d.rasg) { p = d.rasg.split('|'); return assign(p[0], p[1], p[2]); }
    if (d.rsp) { p = d.rsp.split('|'); b.disabled = true; return api('speech-confirm', { id: p[0], ok: p[1] === '1' }).then(function () { toast(p[1] === '1' ? 'Discurs confirmat.' : 'Discurs șters.'); return redraw(); }).catch(function (er) { b.disabled = false; fail(er); }); }
    if (d.rdel) { p = d.rdel.split('|'); if (!confirm('Îl scoți pe ' + p[2] + ' din rol? Rolul devine liber în agendă.')) return; b.disabled = true; return api('unsign', { date: p[0], slot: p[1] }).then(function (r) { if (r.meetings) cache.meetings = r.meetings; toast('Rolul e din nou liber.'); return redraw(); }).catch(function (er) { b.disabled = false; fail(er); }); }
    var ok = !!d.rok; p = (d.rok || d.rno).split('|'); b.disabled = true;
    api('signup-review', { date: p[0], slot: p[1], ok: ok }).then(function (r) { cache.meetings = r.meetings; toast(ok ? 'Aprobat. Rolul e în agendă.' : 'Cererea a fost respinsă.'); return redraw(); }).catch(function (er) { b.disabled = false; fail(er); });
  }, true);

  /* ═════════ Role forms ═════════ */
  // Step by step, one person at a time: the role's form opens by itself for the member who has that role at the meeting,
  // names and speech titles come from the agenda, everything stays on the phone until it is sent.
  var FORM_TABS = [['timer', 'Cronometror'], ['ah', 'Ah-counter'], ['gram', 'Gramatician'], ['tt', 'Table Topics'], ['eval', 'Evaluator'], ['ge', 'Evaluator general'], ['vote', 'Vot']];
  var TIMER_LABEL = { speech: 'Discurs (5-7 min)', tt: 'Improvizat (Table Topic)', eval: 'Evaluare', ice: 'Ice Breaker', role: 'Raport de rol (Ah-counter, Cronometror, GE)', gram: 'Raportul gramaticianului' };
  var F = { date: '', tab: '', picked: false, forms: null, names: [], memberNames: [], guests: [], cast: null, mine: [], evalOf: -1 };
  // The four step forms keep their drafts under the key of the first redesign, so nothing typed so far is lost
  var keyFor = function (date, tab) { return (/^(timer|ah|gram|ge)$/.test(tab) ? 'tm-form2:' : 'tm-form:') + date + ':' + tab; };
  var draftKey = function () { return keyFor(F.date, F.tab); };
  // Editing a sent report (officers, from "Rezultate"): the report is loaded as the form's draft; the member's own draft
  // of that form is kept aside and put back when the edit is saved or dropped
  var EDIT = null;
  function draftOf(x) {
    var d = x.data || {}, rows = d.rows || [];
    var nTT = function (list) { var n = 3; list.forEach(function (r) { var m = /^tt(\d+)$/.exec(r.id || ''); if (m) n = Math.max(n, +m[1] + 1); }); return Math.min(10, n); };
    if (d.v === 2 && x.role === 'timer') {
      var t = {}; rows.forEach(function (r) { t[r.id] = { name: r.name, sec: r.sec }; if (r.light) t[r.id].light = r.light; });
      return { v: 2, t: t, nTT: nTT(rows), start: d.start || '', end: d.end || '', notes: d.notes || '' };
    }
    if (d.v === 2 && x.role === 'ah') {
      var r = {}; rows.forEach(function (w) { r[w.id] = { name: w.name, f: w.f || 0, p: w.p || 0, rep: w.rep || 0, w: w.w || {}, note: w.note || '' }; });
      return { v: 2, r: r, nTT: nTT(rows), notes: d.notes || '' };
    }
    if (d.v === 2 && x.role === 'gram') {
      var pp = {}; (d.people || []).forEach(function (w) { pp[w.id] = { name: w.name, good: w.good || '', better: w.better || '' }; });
      return { v: 2, p: pp, nTT: nTT(d.people || []), word: d.word || '', wordUse: d.wordUse || '', notes: d.notes || '' };
    }
    if (d.v === 2 && x.role === 'ge') {
      var c = {}, n = {};
      (d.sections || []).forEach(function (sec) { if (sec.note) n[sec.key] = sec.note; (sec.items || []).forEach(function (it, i) { if (it.a) c[sec.key + '.' + i] = it.a; }); });
      return { v: 2, c: c, n: n, notes: d.notes || '' };
    }
    return Object.assign({}, d);
  }
  function startEdit(x) {
    if (EDIT) endEdit();
    var key = keyFor(F.date, x.role), prev = null;
    try { prev = localStorage.getItem(key); localStorage.setItem(key, JSON.stringify(draftOf(x))); } catch (e) { return toast('Browserul nu permite editarea aici.', true); }
    EDIT = { date: F.date, role: x.role, field: x.field, by: x.by, key: key, prev: prev };
    stopTimer(); F.tab = x.role; F.picked = true; VIEWS.formulare();
  }
  function endEdit() {
    if (!EDIT) return;
    try { if (EDIT.prev == null) localStorage.removeItem(EDIT.key); else localStorage.setItem(EDIT.key, EDIT.prev); } catch (e) { /* private mode */ }
    EDIT = null;
  }
  var loadDraft = function (d) { try { var v = JSON.parse(localStorage.getItem(draftKey())); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
  var saveDraft = function (v) { try { localStorage.setItem(draftKey(), JSON.stringify(v)); } catch (e) { /* private mode */ } };
  // Who has which role at the chosen meeting, by slot key (labels change with the language)
  function castOf(m) {
    var sl = {}; ((m && m.slots) || []).forEach(function (s) { sl[s.slot] = s; });
    var nm = function (k) { return (sl[k] && sl[k].name) || ''; }, has = !!(m && m.slots && m.slots.length);
    var sp = [], ev = [];
    for (var i = 0; i < 3; i++) {
      var s = sl['speeches.' + i + '.speaker'] || {};
      sp.push({ name: s.name || '', title: s.title || '', project: s.project || '' });
      // Speech 2 can be an educational moment: no evaluator then
      if (!has || sl['speeches.' + i + '.evaluator']) ev.push({ i: i, name: nm('speeches.' + i + '.evaluator') });
    }
    return { has: has, pres: (m && m.president) || '', tme: nm('roles.tme'), ttm: nm('roles.ttm'), ge: nm('roles.ge'), timer: nm('roles.timer'), ah: nm('roles.ah'), gram: nm('roles.gram'), sp: sp, ev: ev };
  }
  // The forms of the roles that the signed-in member has at this meeting, in the order of the tabs
  var SLOT_FORM = { 'roles.timer': 'timer', 'roles.ah': 'ah', 'roles.gram': 'gram', 'roles.ttm': 'tt', 'roles.ge': 'ge' };
  function myForms(m) {
    var mine = [], key = me && me.name ? nameKey(me.name) : '';
    F.evalOf = -1;
    if (!key || !m) return mine;
    (m.slots || []).forEach(function (s) {
      if (!s.name || nameKey(s.name) !== key) return;
      var ev = /^speeches\.(\d)\.evaluator$/.exec(s.slot);
      if (ev) { F.evalOf = +ev[1]; mine.push('eval'); } else if (SLOT_FORM[s.slot]) mine.push(SLOT_FORM[s.slot]);
    });
    return FORM_TABS.map(function (t) { return t[0]; }).filter(function (k) { return mine.indexOf(k) >= 0; });
  }
  VIEWS.formulare = function () {
    var memberNames = F.memberNames.length ? Promise.resolve(F.memberNames) : clubNames();
    return Promise.all([api('forms'), cache.meetings ? Promise.resolve({ meetings: cache.meetings }) : api('meetings'), memberNames]).then(function (r) {
      F.forms = r[0].forms; F.guests = r[0].guests || []; cache.meetings = r[1].meetings;
      F.memberNames = r[2];
      F.date = F.date || r[1].meetings[0].date;
      var tabs = FORM_TABS.filter(function (t) { return F.forms.roles[t[0]]; });
      if (officer()) tabs.push(['results', 'Rezultate']);
      var m = cache.meetings.filter(function (x) { return x.date === F.date; })[0];
      // Everyone a form can name: the meeting's agenda first, then the other members, then the guests who come often
      var agendaNames = m ? [m.president].concat((m.slots || []).map(function (s) { return s.name; })) : [], known = {};
      F.names = agendaNames.concat(F.memberNames, F.guests).filter(function (n) { var key = n && nk(n); if (!key || known[key]) return false; known[key] = 1; return true; });
      F.meeting = m; F.cast = castOf(m);
      F.mine = myForms(m).filter(function (k) { return tabs.some(function (t) { return t[0] === k; }); });
      // Until the member picks a tab, the form of their own role opens
      if (!F.picked && F.mine.length) F.tab = F.mine[0];
      if (!tabs.some(function (t) { return t[0] === F.tab; })) F.tab = tabs[0][0];
      var mineNote = F.mine.length ? '<p class="sx-mine">' + CHECK_SVG + '<span><span>' + (phone() ? 'Rolul tău:' : 'Rolul tău la această ședință:') + '</span> <b>' + F.mine.map(function (k) { return tabs.filter(function (t) { return t[0] === k; })[0][1]; }).join(', ') + '</b></span></p>' : '';
      view.innerHTML = '<div class="sx-top">' +
        '<label class="sx-meet"><span class="muted small">Ședința</span><select class="in in-sm" id="f-date">' +
        cache.meetings.map(function (x) { return '<option value="' + x.date + '"' + (x.date === F.date ? ' selected' : '') + '>' + (phone() ? fmtShort(x.date) : fmtDate(x.date, true)) + '</option>'; }).join('') + '</select></label>' + mineNote + '</div>' +
        '<div class="sx-tabs" role="tablist">' + tabs.map(function (t) {
          var mine = F.mine.indexOf(t[0]) >= 0;
          return '<button class="sx-tab' + (mine ? ' is-mine' : '') + '" role="tab" aria-selected="' + (t[0] === F.tab) + '" data-tab="' + t[0] + '">' + (mine ? '<i aria-hidden="true"></i>' : '') + '<span>' + t[1] + '</span></button>';
        }).join('') + '</div>' +
        '<div id="fbody" class="sx-wrap"></div>';
      $('f-date').onchange = function () { stopTimer(); endEdit(); F.date = this.value; F.picked = false; VIEWS.formulare(); };
      view.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { stopTimer(); endEdit(); F.tab = b.dataset.tab; F.picked = true; VIEWS.formulare(); }; });
      FORMS[F.tab]($('fbody'));
      var activeTab = view.querySelector('.sx-tab[aria-selected="true"]');
      if (activeTab) activeTab.scrollIntoView({ block: 'nearest', inline: 'center' });
      if (EDIT && EDIT.date === F.date && EDIT.role === F.tab) {
        $('fbody').insertAdjacentHTML('afterbegin', '<div class="res-editing"><span>Editezi raportul trimis de <b data-no-tr>' + esc(EDIT.by || '') + '</b>. Butonul de trimitere salvează modificările.</span><button class="btn btn-ghost btn-sm" type="button" id="ed-cancel">Renunță</button></div>');
        $('ed-cancel').onclick = function () { stopTimer(); endEdit(); F.tab = 'results'; VIEWS.formulare(); };
      }
    });
  };
  function submitForm(roleKey, data, done) {
    if (EDIT && EDIT.role === roleKey && EDIT.date === F.date) {
      return api('form-result-save', { date: EDIT.date, field: EDIT.field, data: data }).then(function () {
        toast('Modificările sunt salvate.'); endEdit(); F.tab = 'results'; VIEWS.formulare();
      }).catch(fail);
    }
    return api('form-submit', { date: F.date, role: roleKey, data: data }).then(function () { toast('Trimis. Mulțumim!'); if (done) done(); }).catch(fail);
  }
  var FORMS = {};
  var CHECK_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ARROW_L = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  // Who each report form lists: the groups chosen in Setări (VPE), in the form's own order; improvised speeches are
  // numbered by st.nTT. A role nobody has in the agenda is left out (all stay when the meeting has no agenda yet).
  var PEOPLE_GROUPS = [['pres', 'Președinte'], ['tme', 'Toastmaster'], ['ttm', 'Table Topics master'], ['sp', 'Vorbitori'], ['tt', 'Improvizații (Table Topics)'], ['ge', 'Evaluator general'], ['ev', 'Evaluatori'], ['ah', 'Ah-counter'], ['gram', 'Gramatician'], ['timer', 'Cronometror']];
  // The roles first; the Table Topics master and the improvised speeches always come last
  var PEOPLE_ORDER = { timer: ['pres', 'tme', 'sp', 'ev', 'ah', 'gram', 'timer', 'ge', 'ttm', 'tt'], ah: ['pres', 'tme', 'sp', 'ge', 'ev', 'ah', 'gram', 'timer', 'ttm', 'tt'], gram: ['sp', 'pres', 'tme', 'ge', 'ev', 'ah', 'gram', 'timer', 'ttm', 'tt'] };
  var PEOPLE_FORMS = [['timer', 'Cronometror'], ['ah', 'Ah-counter'], ['gram', 'Gramatician']];
  var PEOPLE_DEF = { timer: ['sp', 'tt', 'ev', 'ah', 'gram', 'timer', 'ge'], ah: ['pres', 'tme', 'ttm', 'sp', 'ge', 'ev', 'tt'], gram: ['sp', 'tt', 'pres', 'tme', 'ttm', 'ge', 'ev'] };
  var ttStart = function () { return F.forms && F.forms.nTT != null ? F.forms.nTT : 3; };
  function formRows(form, st) {
    var c = F.cast, on = (F.forms && F.forms.people && F.forms.people[form]) || PEOPLE_DEF[form];
    var one = function (id, label, name, kind) { return [{ id: id, grp: 'r', label: label, name: name, kind: kind }]; };
    var G = {
      pres: one('pres', 'Președinte', c.pres, 'role'), tme: one('tme', 'Toastmaster', c.tme, 'role'), ttm: one('ttm', 'Table Topics master', c.ttm, 'role'),
      sp: c.sp.map(function (x, i) { var ice = /ice\s*breaker|spărgător/i.test(x.title + ' ' + x.project); return { id: 'sp' + i, grp: 'sp', label: 'Vorbitor ' + (i + 1), name: x.name, sub: x.title, ice: ice, kind: ice ? 'ice' : 'speech' }; }),
      tt: Array.apply(null, Array(st.nTT || 0)).map(function (x, i) { return { id: 'tt' + i, grp: 'tt', label: 'Improvizat ' + (i + 1), name: '', free: 1, kind: 'tt' }; }),
      ge: one('ge', 'Evaluator general', c.ge, 'role'),
      ev: c.ev.map(function (e) { return { id: 'ev' + e.i, grp: 'r', label: 'Evaluator ' + (e.i + 1), name: e.name, kind: 'eval' }; }),
      ah: one('ah', 'Ah-counter', c.ah, 'role'), gram: one('gram', 'Gramatician', c.gram, 'gram'), timer: one('timer', 'Cronometror', c.timer, 'role')
    };
    return PEOPLE_ORDER[form].filter(function (g) { return on.indexOf(g) >= 0; }).reduce(function (R, g) { return R.concat(G[g]); }, [])
      .filter(function (r) { return r.free || r.name || !c.has; });
  }

  // ── The stepper that the four role forms share: one card for each person, dots to jump, a last step to check and send.
  // o: title, mins (time for the report), hint, st (the draft, keeps st.step), steps(), card(r) and bindCard(box, r) for a person,
  //    done(r), summary() and bindSummary(box), send(), canLeave() (false keeps the member on the card), more (add an improvised speech)
  function stepper(el, o) {
    var st = o.st, S;
    var nameOf = function (r) { var v = o.getName ? o.getName(r.id) : null; return v != null ? v : r.name; };
    function dotsHtml() {
      return S.map(function (r, i) {
        var n = nameOf(r), isName = !r.short && !!n, short = r.short || (n ? n.split(/\s+/)[0] : r.label);
        return '<button type="button" class="sx-dot' + (i === st.step ? ' is-cur' : '') + (o.done(r) ? ' is-done' : '') + '" data-go="' + i + '" aria-label="' + esc(r.label + (n ? ', ' + n : '')) + '"><small>' + (i + 1) + '</small><span' + (isName ? ' data-no-tr' : '') + '>' + esc(short) + '</span></button>';
      }).join('') + (o.more ? o.more() : '') +
        '<button type="button" class="sx-dot sx-dot-end' + (st.step >= S.length ? ' is-cur' : '') + '" data-go="' + S.length + '">' + CHECK_SVG + '<span>Trimite</span></button>';
    }
    function draw() {
      S = o.steps();
      if (!(st.step >= 0) || st.step > S.length) st.step = 0;
      var end = st.step >= S.length, r = S[st.step], i = st.step;
      var m = F.meeting || {};
      el.innerHTML = '<header class="sx-head"><div><h3>' + o.title + '</h3><p class="sx-meta">' + (m.theme ? '<span><span>Tema</span> <b data-no-tr>' + esc(m.theme) + '</b></span>' : '') + (o.mins ? '<span><span>Raport</span> ' + o.mins + ' min</span>' : '') + '</p></div>' +
        '<span class="sx-hr">' + resetBtn() + '<span class="sx-count">' + (end ? '<span>Gata</span>' : (i + 1) + ' / ' + S.length) + '</span></span></header>' +
        '<div class="sx-dots" role="tablist">' + dotsHtml() + '</div>' +
        (o.hint && i === 0 && !end ? '<p class="sx-hint">' + o.hint + '</p>' : '') +
        '<section class="sx-card" id="sx-card">' + (end ? '<h4 class="sx-end-t">Verifică și trimite</h4>' + o.summary() + notesBox(st) + (o.report ? '<div class="row sx-rep-row"><button type="button" class="btn btn-ghost" id="sx-rep">' + REP_SVG + '<span>Raport PDF / PNG</span></button></div>' : '') : personHead(r) + o.card(r)) + '</section>' +
        '<nav class="sx-nav">' + (i > 0 ? '<button type="button" class="btn btn-ghost sx-prev" id="sx-prev">' + ARROW_L + '<span>Înapoi</span></button>' : '<span></span>') +
        (end ? '<button type="button" class="btn btn-gold sx-next" id="sx-send">' + CHECK_SVG + '<span>' + (o.sendLabel || 'Trimite') + '</span></button>'
          : '<button type="button" class="btn ' + (i === S.length - 1 ? 'btn-gold' : 'btn-ghost') + ' sx-next" id="sx-next"><span>' + (i === S.length - 1 ? 'La trimitere' : 'Următorul') + '</span>' + ARROW_R + '</button>') + '</nav>';
      bind(end, r);
      var cur = el.querySelector('.sx-dot.is-cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    function personHead(r) {
      var n = r.noName ? '' : nameOf(r), fixed = r.noName || (r.name && !r.free) || !o.getName;
      return '<div class="sx-who"><small>' + r.label + '</small>' +
        (fixed ? (n ? '<b class="sx-name" data-no-tr>' + esc(n) + '</b>' : '') : '<div class="sx-name-pk" data-sxname="' + r.id + '">' + namePicker(F.names, { label: 'Cine a vorbit?', name: 'sx-' + r.id, value: n || '', otherLabel: 'Invitat', otherHint: 'alt nume', guests: F.guests }) + '</div>') +
        (r.sub ? '<em class="sx-sub" data-no-tr>' + esc(r.sub) + '</em>' : '') +
        (r.kind === 'tt' && o.more ? '<button type="button" class="sx-drop" id="sx-drop"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg><span>Șterge improvizatul</span></button>' : '') + '</div>';
    }
    // Takes out improvised speech k: the ones after it move up one place, with what was filled in for them
    function dropTT(k) {
      var n = st.nTT || 0;
      ['t', 'r', 'p'].forEach(function (m) {
        var D = st[m]; if (!D) return;
        for (var i = k; i < n - 1; i++) { if (D['tt' + (i + 1)]) D['tt' + i] = D['tt' + (i + 1)]; else delete D['tt' + i]; }
        delete D['tt' + (n - 1)];
      });
      st.nTT = Math.max(0, n - 1);
    }
    function go(n) {
      if (o.canLeave && !o.canLeave()) return;
      st.step = Math.max(0, Math.min(n, S.length)); saveDraft(st); draw();
    }
    function bind(end, r) {
      bindReset(el);
      el.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { go(+b.dataset.go); }; });
      if ($('sx-prev')) $('sx-prev').onclick = function () { go(st.step - 1); };
      if ($('sx-next')) $('sx-next').onclick = function () { go(st.step + 1); };
      var nin = el.querySelector('[data-sxname]');
      if (nin) {
        wirePicker(nin);
        nin.addEventListener('pk-change', function (x) { o.setName(nin.dataset.sxname, x.detail.name); saveDraft(st); });
      }
      if (o.bindMore) o.bindMore(el, draw);
      if ($('sx-drop')) $('sx-drop').onclick = function () {
        if (o.canLeave && !o.canLeave()) return;
        if (o.done(r) && !confirm('Ștergi acest improvizat, cu tot ce ai notat la el?')) return;
        // Stays on the same place (the next improvised speech moves into it); after the last one, the one before
        dropTT(+r.id.slice(2)); st.step = Math.min(st.step, Math.max(0, S.length - 2)); saveDraft(st); draw();
      };
      if (end) { bindNotes(el, st); if (o.bindSummary) o.bindSummary($('sx-card')); $('sx-send').onclick = o.send; if ($('sx-rep')) $('sx-rep').onclick = o.report; }
      else o.bindCard($('sx-card'), r);
    }
    return { draw: draw, next: function () { go(st.step + 1); }, refreshDots: function () { var d = el.querySelector('.sx-dots'); if (d) { d.innerHTML = dotsHtml(); d.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { go(+b.dataset.go); }; }); } }, nameOf: nameOf };
  }
  // "Resetează": empties the form of this meeting (the draft kept on this device); what was already sent stays
  var RESET_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5"/></svg>';
  function resetBtn() { return '<button type="button" class="sx-reset" data-reset="1" title="Golește formularul">' + RESET_SVG + '<span>Resetează</span></button>'; }
  function bindReset(el) {
    var b = el.querySelector('[data-reset]');
    if (b) b.onclick = function () {
      if (!confirm('Ștergi tot ce ai completat în acest formular? Ce ai trimis deja rămâne trimis.')) return;
      stopTimer(); T.acc = 0;
      try { localStorage.removeItem(draftKey()); } catch (e) { /* private mode */ }
      FORMS[F.tab]($('fbody'));
      toast('Formularul a fost golit.');
    };
  }
  function notesBox(st, label) {
    return '<label class="lbl fnotes">' + (label || 'Note și feedback') + '<textarea class="in" rows="3" maxlength="2000" data-notes="1">' + esc(st.notes || '') + '</textarea></label>';
  }
  function bindNotes(el, st) { var t = el.querySelector('[data-notes]'); if (t) t.oninput = function () { st.notes = t.value; saveDraft(st); }; }
  // "+ one more improvised speech" as a dot of its own
  function moreDot(st) { return (st.nTT || 0) < 10 ? '<button type="button" class="sx-dot sx-dot-add" data-morett="1" aria-label="Încă un improvizat"><span>+</span></button>' : ''; }
  function bindMoreDot(st) { return function (el, redraw) { var b = el.querySelector('[data-morett]'); if (b) b.onclick = function () { st.nTT = (st.nTT || 0) + 1; saveDraft(st); redraw(); }; }; }

  // ── Cronometror: a large clock on each person's card. Stop saves the time and goes on to the next person.
  var T = { start: 0, acc: 0, raf: 0, running: false };
  function stopTimer() { if (T.raf) cancelAnimationFrame(T.raf); T.raf = 0; T.running = false; }
  var fmtSec = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function parseSec(v) {
    v = String(v || '').trim(); if (!v) return null;
    var m = /^(\d{1,2})[:.,'](\d{1,2})$/.exec(v);
    if (m) return +m[1] * 60 + Math.min(59, +m[2]);
    if (/^\d{3,4}$/.test(v)) return Math.floor(+v / 100) * 60 + Math.min(59, +v % 100);
    if (/^\d{1,2}$/.test(v)) return +v * 60;
    return null;
  }
  var LIGHT = { g: 'verde', y: 'galben', r: 'roșu' };
  function lightOf(sec, lim) { return sec == null ? '' : sec >= lim[2] * 60 ? 'r' : sec >= lim[1] * 60 ? 'y' : sec >= lim[0] * 60 ? 'g' : ''; }
  // In time: from 30 s before the green light to 30 s after the red one, as at the contests
  function inTime(sec, lim) { return sec >= lim[0] * 60 - 30 && sec <= lim[2] * 60 + 30; }
  var fmtMin = function (x) { return Math.floor(x) + ':' + (x % 1 ? String(Math.round(x % 1 * 60)).padStart(2, '0') : '00'); };
  function timerRowsOf(st) { return formRows('timer', st); }
  FORMS.timer = function (el) {
    var st = loadDraft({ v: 2, t: {}, nTT: ttStart(), start: '', end: '', notes: '' });
    st.t = st.t || {};
    var lims = function (kind) { return F.forms.timer[kind] || (kind === 'gram' ? [5, 5.5, 6] : kind === 'role' ? [2, 2.5, 3] : [5, 6, 7]); };
    var val = function (id) { return st.t[id] || {}; };
    var setT = function (id, k, v) { st.t[id] = st.t[id] || {}; if (v == null || v === '') delete st.t[id][k]; else st.t[id][k] = v; saveDraft(st); };
    var elapsed = function () { return (T.acc + (T.running ? Date.now() - T.start : 0)) / 1000; };
    var cur = null, sx;
    function lightBtn(r) {
      var v = val(r.id), lim = lims(r.kind), l = v.light || lightOf(v.sec, lim);
      return '<button type="button" class="tl-light' + (l ? ' is-' + l : '') + '" data-light="' + r.id + '" aria-label="' + (l ? LIGHT[l] : 'fără lumină') + '" title="Atinge ca să schimbi lumina"></button>';
    }
    function card(r) {
      var v = val(r.id), lim = lims(r.kind);
      return '<div class="sx-lims" aria-label="Limitele de timp">' + ['g', 'y', 'r'].map(function (l, k) { return '<span class="sx-lim is-' + l + '"><i></i>' + fmtMin(lim[k]) + '</span>'; }).join('') + '</div>' +
        '<div class="clock sx-clock" id="clock"><div class="time" id="tm-time">' + (v.sec != null && !T.running && !T.acc ? fmtSec(v.sec) : '0:00') + '</div></div>' +
        '<div class="sx-ctl"><button class="btn btn-gold sx-big" type="button" id="tm-go">' + (T.running ? 'Pauză' : T.acc ? 'Continuă' : 'Start') + '</button>' +
        '<button class="btn btn-ghost sx-big" type="button" id="tm-stop">Stop și salvez</button></div>' +
        '<div class="sx-row"><label class="sx-inline"><span>Timp</span><input class="in in-sm tl-time" id="tm-sec" value="' + (v.sec != null ? fmtSec(v.sec) : '') + '" placeholder="0:00" inputmode="decimal" /></label>' +
        '<span id="tm-light">' + lightBtn(r) + '</span><span class="grow"></span>' +
        '<button class="btn btn-ghost btn-sm" type="button" id="tm-reset">Reset</button><button class="btn btn-ghost btn-sm" type="button" id="tm-full">Ecran complet</button></div>';
    }
    function paint() {
      var c = $('clock'); if (!c || !cur) return stopTimer();
      var s = elapsed(), lim = lims(cur.kind);
      if (T.running || T.acc) $('tm-time').textContent = fmtSec(s);
      var on = T.running || T.acc;
      c.classList.toggle('green', !!on && s >= lim[0] * 60 && s < lim[1] * 60);
      c.classList.toggle('yellow', !!on && s >= lim[1] * 60 && s < lim[2] * 60);
      c.classList.toggle('red', !!on && s >= lim[2] * 60);
      if (T.running) T.raf = requestAnimationFrame(paint);
    }
    function bindCard(box, r) {
      cur = r;
      var picker = box.querySelector('.sx-name-pk');
      if (picker) box.querySelector('.sx-ctl').after(picker);
      var relight = function () { $('tm-light').innerHTML = lightBtn(r); };
      $('tm-go').onclick = function () { if (T.running) { T.acc += Date.now() - T.start; T.running = false; this.textContent = 'Continuă'; } else { T.start = Date.now(); T.running = true; this.textContent = 'Pauză'; paint(); } };
      $('tm-reset').onclick = function () { stopTimer(); T.acc = 0; $('tm-go').textContent = 'Start'; $('tm-time').textContent = '0:00'; paint(); };
      $('tm-stop').onclick = function () {
        var s = elapsed(); if (s < 1) return toast('Pornește întâi cronometrul.', true);
        stopTimer(); T.acc = 0; setT(r.id, 'sec', Math.round(s)); setT(r.id, 'light', '');
        sx.next();
      };
      $('tm-sec').onchange = function () { var s = parseSec(this.value); setT(r.id, 'sec', s); this.value = s != null ? fmtSec(s) : ''; relight(); sx.refreshDots(); };
      $('tm-full').onclick = function () { $('clock').classList.add('full'); };
      $('clock').onclick = function () { this.classList.remove('full'); };
      box.onclick = function (e) {
        var b = e.target.closest('[data-light]'); if (!b) return;
        var order = ['', 'g', 'y', 'r'], c0 = val(r.id).light || '';
        setT(r.id, 'light', order[(order.indexOf(c0) + 1) % order.length]); relight();
      };
      paint();
    }
    function summary() {
      var R = timerRowsOf(st);
      var now = function (k) { return '<label class="sx-inline"><span>' + (k === 'start' ? 'Început' : 'Sfârșit') + '</span><input class="in in-sm" type="time" data-when="' + k + '" value="' + esc(st[k] || '') + '" /><button class="btn btn-ghost btn-sm" type="button" data-now="' + k + '">Acum</button></label>'; };
      return '<div class="sx-row sx-when">' + now('start') + now('end') + '</div>' +
        '<ul class="sx-sum">' + R.map(function (r, i) {
          var v = val(r.id), lim = lims(r.kind), l = v.light || lightOf(v.sec, lim), n = sx.nameOf(r);
          return '<li><button type="button" class="sx-sum-go" data-go="' + i + '"><span class="sx-sum-who"><small>' + r.label + '</small><b data-no-tr>' + esc(n || '—') + '</b></span>' +
            (v.sec != null ? '<b class="sx-sum-v">' + fmtSec(v.sec) + '</b><span class="tl-light' + (l ? ' is-' + l : '') + '"></span>' + (inTime(v.sec, lim) ? '' : '<span class="tl-flag bad">' + (v.sec > lim[2] * 60 ? 'peste' : 'sub') + '</span>') : '<span class="muted small">fără timp</span>') + '</button></li>';
        }).join('') + '</ul>';
    }
    function bindSummary(box) {
      box.querySelectorAll('[data-when]').forEach(function (i) { i.onchange = function () { st[i.dataset.when] = i.value; saveDraft(st); }; });
      box.querySelectorAll('[data-now]').forEach(function (b) {
        b.onclick = function () { var d = new Date(), v = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); st[b.dataset.now] = v; box.querySelector('[data-when="' + b.dataset.now + '"]').value = v; saveDraft(st); };
      });
    }
    function payload(check) {
      var rows = timerRowsOf(st).filter(function (r) { return val(r.id).sec != null; }).map(function (r) {
        var v = val(r.id), lim = lims(r.kind);
        return { id: r.id, label: r.label, name: (sx.nameOf(r) || '').trim(), kind: r.kind, sec: v.sec, light: v.light || lightOf(v.sec, lim), ok: inTime(v.sec, lim) };
      });
      if (check && !rows.length && !st.start) return toast('Scrie cel puțin un timp.', true), null;
      return { v: 2, start: st.start || '', end: st.end || '', rows: rows, notes: st.notes || '' };
    }
    function send() { var d = payload(true); if (d) submitForm('timer', d); }
    sx = stepper(el, {
      title: 'Cronometror', mins: 3, st: st, report: function () { openReport('timer', payload(), me.name); },
      getName: function (id) { return val(id).name; }, setName: function (id, v) { st.t[id] = st.t[id] || {}; st.t[id].name = v; }, sendLabel: 'Trimite timpii',
      hint: 'Pentru fiecare persoană: Start când începe, Stop și salvez când termină. Treci singur la următoarea.',
      steps: function () { return timerRowsOf(st); }, card: card, bindCard: bindCard,
      done: function (r) { return val(r.id).sec != null; }, summary: summary, bindSummary: bindSummary, send: send,
      canLeave: function () { if (T.running) { toast('Oprește cronometrul înainte să treci la altcineva.', true); return false; } T.acc = 0; return true; },
      more: function () { return moreDot(st); }, bindMore: bindMoreDot(st),
    });
    T.acc = 0; sx.draw();
  };

  // ── Ah-counter: three large counters for each person, the filler words as chips
  var AH_COLS = [['f', 'Umplutură', 'ăăă, deci…'], ['p', 'Pauze', 'lungi, fără rost'], ['rep', 'Repetiții', 'cuvinte, începuturi']];
  FORMS.ah = function (el) {
    var st = loadDraft({ v: 2, r: {}, nTT: ttStart(), notes: '' });
    st.r = st.r || {};
    var val = function (id) { return (st.r[id] = st.r[id] || {}); };
    var sumW = function (w) { return Object.keys(w || {}).reduce(function (a, k) { return a + w[k]; }, 0); };
    var steps = function () { return formRows('ah', st); };
    var sx;
    function card(r) {
      var v = st.r[r.id] || {}, w = v.w || {};
      return '<div class="sx-counters">' + AH_COLS.map(function (c) {
        return '<div class="sx-count-tile' + (v[c[0]] ? ' has' : '') + '"><button type="button" class="sx-plus" data-p="' + c[0] + '" aria-label="' + c[1] + ' +1"><span class="sx-ct-l">' + c[1] + '</span><b>' + (v[c[0]] || 0) + '</b><small>' + c[2] + '</small></button>' +
          '<button type="button" class="sx-minus" data-m="' + c[0] + '" aria-label="' + c[1] + ' −1">− 1</button></div>';
      }).join('') + '</div>' +
        (F.forms.fillers.length ? '<div class="ah-words"><small class="muted">Ce cuvânt a spus? (numără și la Umplutură)</small><div class="ah-chips">' + F.forms.fillers.map(function (x) {
          return '<button type="button" class="ah-chip" data-w="' + esc(x) + '"><span data-no-tr>' + esc(x) + '</span>' + (w[x] ? ' <b>' + w[x] + '</b>' : '') + '</button>';
        }).join('') + '</div></div>' : '') +
        '<label class="lbl">Notă<input class="in" data-note="1" value="' + esc(v.note || '') + '" maxlength="300" /></label>';
    }
    function bindCard(box, r) {
      var redraw = function () { sx.draw(); };
      box.querySelectorAll('[data-p],[data-m]').forEach(function (b) {
        b.onclick = function () {
          var k = b.dataset.p || b.dataset.m, v = val(r.id);
          v[k] = Math.max(0, (v[k] || 0) + (b.dataset.p ? 1 : -1));
          // Fewer fillers than words counted: take one off the most counted word
          if (k === 'f' && v.w && sumW(v.w) > v.f) { var top = Object.keys(v.w).sort(function (a, c) { return v.w[c] - v.w[a]; })[0]; if (--v.w[top] <= 0) delete v.w[top]; }
          saveDraft(st); redraw();
        };
      });
      box.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { var v = val(r.id); v.w = v.w || {}; v.w[b.dataset.w] = (v.w[b.dataset.w] || 0) + 1; v.f = (v.f || 0) + 1; saveDraft(st); redraw(); }; });
      var n = box.querySelector('[data-note]'); if (n) n.oninput = function () { val(r.id).note = n.value; saveDraft(st); };
    }
    function summary() {
      return '<ul class="sx-sum">' + steps().map(function (r, i) {
        var v = st.r[r.id] || {}, n = sx.nameOf(r);
        return '<li><button type="button" class="sx-sum-go" data-go="' + i + '"><span class="sx-sum-who"><small>' + r.label + '</small><b data-no-tr>' + esc(n || '—') + '</b></span>' +
          '<span class="sx-sum-n">' + AH_COLS.map(function (c) { return '<span' + (v[c[0]] ? ' class="has"' : '') + ' title="' + c[1] + '">' + (v[c[0]] || 0) + '</span>'; }).join('') + '</span></button></li>';
      }).join('') + '</ul><p class="muted small sx-legend">Umplutură · Pauze · Repetiții</p>';
    }
    function payload(check) {
      var rows = steps().map(function (r) { var v = st.r[r.id] || {}; return { id: r.id, label: r.label, name: (sx.nameOf(r) || '').trim(), f: v.f || 0, p: v.p || 0, rep: v.rep || 0, w: v.w || {}, note: (v.note || '').trim() }; })
        .filter(function (x) { return x.f || x.p || x.rep || x.note; });
      if (check && !rows.length) return toast('Numără cel puțin un vorbitor.', true), null;
      return { v: 2, rows: rows, notes: st.notes || '' };
    }
    function send() { var d = payload(true); if (d) submitForm('ah', d); }
    sx = stepper(el, {
      title: 'Ah-counter', mins: 3, st: st, report: function () { openReport('ah', payload(), me.name); },
      getName: function (id) { return (st.r[id] || {}).name; }, setName: function (id, v) { val(id).name = v; }, sendLabel: 'Trimite raportul',
      hint: 'Atinge o căsuță de fiecare dată când auzi ceva. Treci la următorul când vorbește altcineva.',
      steps: steps, card: card, bindCard: bindCard,
      done: function (r) { var v = st.r[r.id] || {}; return !!(v.f || v.p || v.rep || v.note); }, summary: summary, send: send,
      more: function () { return moreDot(st); }, bindMore: bindMoreDot(st),
    });
    sx.draw();
  };

  // ── Gramatician: the word of the day first, then strengths and opportunities for each speaker
  FORMS.gram = function (el) {
    var st = loadDraft({ v: 2, p: {}, nTT: ttStart(), word: (F.meeting && F.meeting.word) || '', wordUse: '', notes: '' });
    st.p = st.p || {};
    if (!st.word && F.meeting && F.meeting.word) st.word = F.meeting.word;
    var c = F.cast;
    var steps = function () { return [{ id: 'word', label: 'Cuvântul zilei', name: '', short: 'Cuvânt', word: 1, noName: 1 }].concat(formRows('gram', st)); };
    var sx;
    var set = function (id, k, v) { st.p[id] = st.p[id] || {}; st.p[id][k] = v; saveDraft(st); };
    function card(r) {
      if (r.word) return '<label class="lbl">Cuvântul zilei<input class="in sx-big-in" id="gm-word" value="' + esc(st.word || '') + '" maxlength="60" placeholder="ex. reziliență" /></label>' +
        '<label class="lbl">Cine l-a folosit și cum<textarea class="in" id="gm-use" rows="4" maxlength="1000">' + esc(st.wordUse || '') + '</textarea></label>';
      var v = st.p[r.id] || {};
      return '<label class="lbl gm-good">Puncte tari<textarea class="in" rows="4" maxlength="1000" data-g="good" placeholder="Expresii reușite, cuvinte bine alese">' + esc(v.good || '') + '</textarea></label>' +
        '<label class="lbl gm-better">Oportunități<textarea class="in" rows="4" maxlength="1000" data-g="better" placeholder="Greșeli, cuvinte care se pot înlocui">' + esc(v.better || '') + '</textarea></label>';
    }
    function bindCard(box, r) {
      if (r.word) {
        $('gm-word').oninput = function () { st.word = this.value; saveDraft(st); };
        $('gm-use').oninput = function () { st.wordUse = this.value; saveDraft(st); };
        return;
      }
      box.querySelectorAll('[data-g]').forEach(function (t) { t.oninput = function () { set(r.id, t.dataset.g, t.value); }; t.onchange = function () { sx.refreshDots(); }; });
    }
    function summary() {
      var S = steps(), filled = S.filter(function (r) { var v = st.p[r.id] || {}; return !r.word && ((v.good || '').trim() || (v.better || '').trim()); }).length;
      return '<p class="sx-big-note"><b>' + filled + '</b> <span>din</span> ' + (S.length - 1) + ' <span>vorbitori au note.</span></p>' +
        '<ul class="sx-sum">' + S.map(function (r, i) {
          var v = st.p[r.id] || {}, ok = r.word ? !!(st.word || '').trim() : !!((v.good || '').trim() || (v.better || '').trim());
          return '<li><button type="button" class="sx-sum-go" data-go="' + i + '"><span class="sx-sum-who"><small>' + r.label + '</small><b data-no-tr>' + esc((r.word ? st.word : sx.nameOf(r)) || '—') + '</b></span>' + (ok ? '<span class="sx-ok">' + CHECK_SVG + '</span>' : '<span class="muted small">gol</span>') + '</button></li>';
        }).join('') + '</ul>';
    }
    function payload(check) {
      var people = steps().filter(function (r) { return !r.word; }).map(function (r) { var v = st.p[r.id] || {}; return { id: r.id, label: r.label, name: (sx.nameOf(r) || '').trim(), title: r.sub || '', good: (v.good || '').trim(), better: (v.better || '').trim() }; })
        .filter(function (x) { return x.good || x.better; });
      if (check && !people.length && !(st.wordUse || '').trim() && !(st.notes || '').trim()) return toast('Scrie ceva pentru cel puțin un vorbitor.', true), null;
      return { v: 2, word: (st.word || '').trim(), wordUse: (st.wordUse || '').trim(), people: people, notes: st.notes || '' };
    }
    function send() { var d = payload(true); if (d) submitForm('gram', d); }
    sx = stepper(el, {
      title: 'Gramatician', mins: 6, st: st, report: function () { openReport('gram', payload(), me.name); },
      getName: function (id) { return id === 'word' ? null : (st.p[id] || {}).name; }, setName: function (id, v) { set(id, 'name', v); }, sendLabel: 'Trimite raportul',
      hint: 'Notează pentru fiecare vorbitor ce a sunat bine și ce se poate spune mai bine. Câteva cuvinte ajung.',
      steps: steps, card: card, bindCard: bindCard,
      done: function (r) { if (r.word) return !!(st.word || '').trim(); var v = st.p[r.id] || {}; return !!((v.good || '').trim() || (v.better || '').trim()); },
      summary: summary, send: send, more: function () { return moreDot(st); }, bindMore: bindMoreDot(st),
    });
    sx.draw();
  };

  FORMS.tt = function (el) { textForm(el, 'tt', 'Table Topics', [['topics', 'Subiectele (câte unul pe rând)', 'text'], ['people', 'Cine a răspuns, în ordine', 'text'], ['notes', 'Note', 'text']]); };
  FORMS.eval = function (el) {
    // The evaluator's speaker comes from the agenda
    var sp = F.evalOf >= 0 && F.mine.indexOf('eval') >= 0 ? F.cast.sp[F.evalOf] : null;
    textForm(el, 'eval', 'Evaluator', [['speaker', 'Pe cine evaluezi', 'name', sp ? sp.name : ''], ['good', 'Ce a mers bine', 'text'], ['better', 'Ce poate îmbunătăți', 'text'], ['close', 'Încheiere și încurajare', 'text']],
      sp && sp.title ? '<span>Discursul</span> <b data-no-tr>' + esc(sp.title) + '</b>' : '');
    el.querySelector('.sx-head > div').insertAdjacentHTML('beforeend', '<div class="row ev-print-row"><button type="button" class="btn btn-ghost btn-sm" id="ev-print">' + REP_SVG + '<span>Printează evaluări</span></button></div>');
    $('ev-print').onclick = printEvals;
  };
  // Several evaluations in one print: blank forms for the meeting's speeches (written by hand) and the evaluations
  // already sent (officers see everyone's, a member their own draft). One A4 page each; the print dialog also saves a PDF.
  var EV_L = {
    ro: { title: 'Formular de evaluare', meet: 'Ședința', sp: 'Vorbitor', st: 'Titlul discursului', pj: 'Proiect', ev: 'Evaluator', good: 'Ce a mers bine', better: 'Ce poate îmbunătăți', close: 'Încheiere și încurajare', hint: 'Recomandare: 2–3 lucruri bune, 1–2 sugestii concrete, încheiere încurajatoare.' },
    en: { title: 'Evaluation form', meet: 'Meeting', sp: 'Speaker', st: 'Speech title', pj: 'Project', ev: 'Evaluator', good: 'What went well', better: 'What could be improved', close: 'Closing and encouragement', hint: 'Tip: 2–3 strengths, 1–2 concrete suggestions, an encouraging close.' }
  };
  function evalPageHtml(x, L) {
    var line = function (label, v) { return '<div class="f"><span>' + label + '</span><b>' + esc(v || '') + '</b></div>'; };
    var box = function (label, v) { return '<section><h3>' + label + '</h3>' + (v ? '<p>' + esc(v).replace(/\n/g, '<br>') + '</p>' : '<div class="lines"></div>') + '</section>'; };
    return '<div class="pg"><header><img src="' + location.origin + '/logo.webp" alt="" /><div><small>Timișoara Toastmasters</small><h1>' + L.title + '</h1></div></header>' +
      '<div class="meta">' + line(L.meet, x.date) + line(L.sp, x.speaker) + line(L.st, x.title) + line(L.pj, x.project) + line(L.ev, x.by) + '</div>' +
      box(L.good, x.good) + box(L.better, x.better) + box(L.close, x.close) + (x.blank ? '<p class="hint">' + L.hint + '</p>' : '') + '</div>';
  }
  function printPages(html, title) {
    var fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(fr);
    var d = fr.contentDocument;
    d.open();
    d.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
      '@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;font:11pt/1.45 Inter,Arial,sans-serif;color:#0f1c26}' +
      '.pg{break-after:page;display:flex;flex-direction:column;gap:5mm;min-height:268mm}.pg:last-child{break-after:auto}' +
      'header{display:flex;align-items:center;gap:4mm;border-bottom:.6mm solid #004165;padding-bottom:3mm}header img{width:14mm;height:14mm}header small{color:#772432;font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:8.5pt}h1{margin:0;font-size:17pt;color:#004165}' +
      '.meta{display:grid;grid-template-columns:1fr 1fr;gap:2mm 6mm}.f{display:flex;gap:2mm;align-items:baseline;border-bottom:.2mm solid #b9c3cb;padding:1mm 0}.f span{color:#4a5866;font-size:9pt;white-space:nowrap}.f b{font-weight:600}' +
      'section{flex:1;display:flex;flex-direction:column;border:.3mm solid #b9c3cb;border-radius:3mm;padding:3mm 4mm}h3{margin:0 0 2mm;font-size:11.5pt;color:#004165}section p{margin:0;white-space:normal}' +
      '.lines{flex:1;min-height:40mm;background:repeating-linear-gradient(to bottom,transparent 0,transparent 8.5mm,#d5dbe0 8.5mm,#d5dbe0 8.8mm)}.hint{margin:0;color:#4a5866;font-size:9pt}' +
      '</style></head><body>' + html + '</body></html>');
    d.close();
    var go = function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } finally { setTimeout(function () { fr.remove(); }, 1500); } };
    var img = d.querySelector('img');
    if (img && !img.complete) { img.onload = img.onerror = go; setTimeout(go, 2500); } else setTimeout(go, 50);
  }
  function printEvals() {
    var L = EV_L[window.TM_LANG === 'en' ? 'en' : 'ro'], date = fmtDate(F.date, true);
    var blanks = (F.cast.sp || []).map(function (x, i) { return { i: i, name: x.name, title: x.title, project: x.project }; });
    var mine = loadDraft({}), done = [];
    var load = officer() ? api('form-results', undefined, '&date=' + F.date).then(function (r) { return r.results.filter(function (x) { return x.role === 'eval'; }); }).catch(function () { return []; }) : Promise.resolve([]);
    load.then(function (res) {
      done = res.map(function (x) { var d = x.data || {}; return { by: x.by, speaker: d.speaker, good: d.good, better: d.better, close: d.close }; });
      if (!officer() && (mine.good || mine.better || mine.close)) done.push({ by: me.name, speaker: mine.speaker, good: mine.good, better: mine.better, close: mine.close, own: 1 });
      var spOf = function (name) { return (F.cast.sp || []).filter(function (x) { return x.name && name && nk(x.name) === nk(name); })[0] || {}; };
      modal('Printează evaluări', '<form class="stack" id="evp-f">' +
        '<p class="muted small" style="margin:0">Câte o evaluare pe pagină A4. Din fereastra de print le poți salva și ca PDF.</p>' +
        '<div><span class="lbl">Formulare goale, de completat de mână</span><div class="list">' + (blanks.length ? blanks.map(function (b) {
          return '<label class="li"><input type="checkbox" data-blank="' + b.i + '" checked /><span class="grow"><b data-no-tr>' + esc(b.name || 'Vorbitor ' + (b.i + 1)) + '</b>' + (b.title ? '<small class="muted" data-no-tr> „' + esc(b.title) + '”</small>' : '') + '</span></label>';
        }).join('') : '<div class="empty">Ședința nu are încă discursuri în agendă.</div>') + '</div>' +
        '<label class="lbl" style="margin-top:8px">Formulare goale fără nume (pentru invitați sau rezerve)<input class="in" type="number" id="evp-extra" min="0" max="20" value="0" style="width:90px" /></label></div>' +
        '<div><span class="lbl">Evaluări completate</span><div class="list">' + (done.length ? done.map(function (x, i) {
          return '<label class="li"><input type="checkbox" data-done="' + i + '" checked /><span class="grow"><b data-no-tr>' + esc(x.speaker || '?') + '</b><small class="muted"> · <span data-no-tr>' + esc(x.by || '') + '</span>' + (x.own ? ' (ciorna ta)' : '') + '</small></span></label>';
        }).join('') : '<div class="empty">' + (officer() ? 'Nicio evaluare trimisă pentru această ședință.' : 'Nicio evaluare scrisă de tine aici.') + '</div>') + '</div></div>' +
        '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">' + REP_SVG + '<span>Printează</span></button></div></form>', function (el) {
        el.querySelector('#evp-f').onsubmit = function (e) {
          e.preventDefault();
          var pages = [];
          el.querySelectorAll('[data-blank]:checked').forEach(function (c) { var b = blanks[+c.dataset.blank]; pages.push({ blank: 1, date: date, speaker: b.name, title: b.title, project: b.project }); });
          for (var n = Math.min(20, +$('evp-extra').value || 0); n > 0; n--) pages.push({ blank: 1, date: date });
          el.querySelectorAll('[data-done]:checked').forEach(function (c) { var x = done[+c.dataset.done], sp = spOf(x.speaker); pages.push(Object.assign({ date: date, title: sp.title, project: sp.project }, x)); });
          if (!pages.length) return toast('Bifează cel puțin o evaluare.', true);
          printPages(pages.map(function (p) { return evalPageHtml(p, L); }).join(''), 'Evaluări ' + F.date);
          closeModal();
        };
      });
    });
  }
  // The short text forms share one builder, in the same card as the step forms
  function textForm(el, key, title, fields, intro) {
    var st = loadDraft({});
    fields.forEach(function (f) { if (st[f[0]] == null && f[3]) st[f[0]] = f[3]; });
    el.innerHTML = '<header class="sx-head"><div><h3>' + title + '</h3></div>' + resetBtn() + '</header>' +
      (intro ? '<p class="sx-hint">' + intro + '</p>' : '') + '<section class="sx-card"><div class="stack">' + fields.map(function (f) {
        var v = esc(st[f[0]] || '');
        if (f[2] === 'name') return '<div class="fpk' + (st[f[0]] ? ' is-set' : '') + '" data-fpk="' + f[0] + '"><div class="fpk-sum"><span><span>' + f[1] + '</span> <b data-no-tr>' + esc(st[f[0]] || '') + '</b></span><button type="button" class="btn btn-ghost btn-xs" data-fpk-change>Schimbă</button></div>' + namePicker(F.names, { label: f[1], name: 'tf-' + f[0], value: st[f[0]] || '', otherLabel: 'Invitat', otherHint: 'alt nume', guests: F.guests }) + '</div>';
        return '<label class="lbl">' + f[1] + (f[2] === 'line' ? '<input class="in" data-f="' + f[0] + '" value="' + v + '" />' : '<textarea class="in" data-f="' + f[0] + '" rows="3">' + v + '</textarea>') + '</label>';
      }).join('') + '</div></section><nav class="sx-nav"><span></span><button class="btn btn-gold sx-next" id="tf-send">' + CHECK_SVG + '<span>Trimite</span></button></nav>';
    el.querySelectorAll('[data-f]').forEach(function (i) { i.oninput = function () { st[i.dataset.f] = i.value; saveDraft(st); }; });
    el.querySelectorAll('[data-fpk]').forEach(function (b) {
      wirePicker(b);
      b.addEventListener('pk-change', function (x) {
        st[b.dataset.fpk] = x.detail.name; saveDraft(st);
        var sum = b.querySelector('.fpk-sum b'); if (sum) sum.textContent = x.detail.name || '';
        // a card picked: the list folds away (typing "Alt nume" keeps it open)
        if (x.detail.name && !(document.activeElement && document.activeElement.tagName === 'INPUT' && b.contains(document.activeElement))) b.classList.add('is-set');
      });
      var ch = b.querySelector('[data-fpk-change]'); if (ch) ch.onclick = function () { b.classList.remove('is-set'); };
    });
    $('tf-send').onclick = function () { submitForm(key, st); };
    bindReset(el);
  }

  // ── Evaluator general: the club's checklist, one part of the meeting on each card, Da / Nu for each question
  var GE_SECTIONS = [
    ['before', 'Înainte de ședință', '', ['Camera și echipamentul au fost pregătite la timp?', 'Oaspeții au fost întâmpinați la sosire?', 'S-au oferit informații despre Toastmasters și ședință?']],
    ['open', 'Deschiderea ședinței', 'pres', ['Ofițerul a fost pregătit?', 'Ședința a început la timp?', 'Toată lumea a fost prezentată corect?']],
    ['tme', 'Toastmaster', 'tme', ['Moderatorul a completat toate rolurile înainte de începerea ședinței?', 'Moderatorul a prezentat și explicat tema ședinței?', 'Moderatorul l-a prezentat pe Evaluatorul General?', 'Moderatorul l-a prezentat corect pe cel care conduce sesiunea de discursuri improvizate?']],
    ['ttm', 'Table Topics master', 'ttm', ['A fost explicat clar scopul și momentul desfășurării sesiunii Table Topics?', 'A fost subiectul ales potrivit și s-a potrivit cu tema întâlnirii?', 'A apelat Topicsmaster-ul mai întâi la persoane care nu aveau roluri în întâlnire?', 'A monitorizat Topicsmaster-ul timpul pentru a se asigura că întâlnirea rămâne în grafic?', 'A fost predată corespunzător conducerea întâlnirii înapoi către Toastmaster?', 'Au fost invitați și oaspeții să participe?']],
    ['ge', 'Evaluatorul general și echipa lui', 'ge', ['L-a prezentat Evaluatorul General în mod corespunzător pe Gramatician?', 'A fost Gramaticianul pregătit și și-a prezentat rolul în timpul alocat?', 'A prezentat Gramaticianul în mod corespunzător Cuvântul Zilei?', 'A fost Cuvântul Zilei provocator, potrivit și în ton cu tema întâlnirii?', 'L-a prezentat Evaluatorul General în mod corespunzător pe Cronometru?', 'A fost Cronometrul pregătit și și-a prezentat rolul în timpul alocat?', 'L-a prezentat Evaluatorul General în mod corespunzător pe Ah-Counter?', 'A fost Ah-Counter-ul pregătit și și-a prezentat rolul în timpul alocat?', 'A fost prezentat raportul Evaluatorului General?']],
  ];
  var GE_SHORT = { before: 'Înainte', open: 'Deschidere', tme: 'Toastmaster', ttm: 'Table Topics', ge: 'Echipa GE' };
  FORMS.ge = function (el) {
    var st = loadDraft({ v: 2, c: {}, n: {}, notes: '' });
    st.c = st.c || {}; st.n = st.n || {};
    var answered = function (s) { return s[3].filter(function (q, i) { return st.c[s[0] + '.' + i]; }).length; };
    var steps = function () { return GE_SECTIONS.map(function (s) { return { id: s[0], label: s[1], name: (s[2] && F.cast[s[2]]) || '', short: GE_SHORT[s[0]], sec: s }; }); };
    var sx;
    function card(r) {
      var s = r.sec;
      return '<div class="sx-qs">' + s[3].map(function (q, i) {
        var k = s[0] + '.' + i, a = st.c[k] || '';
        return '<div class="ge-q sx-q"><span class="ge-txt">' + q + '</span><span class="ge-yn" role="group"><button type="button" class="ge-y" data-a="' + k + '|y" aria-pressed="' + (a === 'y') + '">Da</button><button type="button" class="ge-n" data-a="' + k + '|n" aria-pressed="' + (a === 'n') + '">Nu</button></span></div>';
      }).join('') + '</div><label class="lbl">Notă<textarea class="in" rows="2" maxlength="1000" data-n="1">' + esc(st.n[s[0]] || '') + '</textarea></label>';
    }
    function bindCard(box, r) {
      box.querySelectorAll('[data-a]').forEach(function (b) {
        b.onclick = function () {
          var p = b.dataset.a.split('|'); st.c[p[0]] = st.c[p[0]] === p[1] ? '' : p[1]; if (!st.c[p[0]]) delete st.c[p[0]]; saveDraft(st);
          b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(st.c[p[0]] === x.dataset.a.split('|')[1])); });
          sx.refreshDots();
        };
      });
      var t = box.querySelector('[data-n]'); if (t) t.oninput = function () { st.n[r.id] = t.value; saveDraft(st); };
    }
    function summary() {
      return '<ul class="sx-sum">' + steps().map(function (r, i) {
        var s = r.sec, y = s[3].filter(function (q, k) { return st.c[s[0] + '.' + k] === 'y'; }).length, n = s[3].filter(function (q, k) { return st.c[s[0] + '.' + k] === 'n'; }).length;
        return '<li><button type="button" class="sx-sum-go" data-go="' + i + '"><span class="sx-sum-who"><small>' + r.label + '</small><b data-no-tr>' + esc(r.name || '') + '</b></span>' +
          '<span class="sx-yn"><span class="y">' + y + ' <span>Da</span></span><span class="n">' + n + ' <span>Nu</span></span><span class="muted">' + answered(s) + '/' + s[3].length + '</span></span></button></li>';
      }).join('') + '</ul>';
    }
    function payload(check) {
      var n = GE_SECTIONS.reduce(function (a, s) { return a + answered(s); }, 0);
      if (check && !n && !(st.notes || '').trim()) return toast('Răspunde la cel puțin o întrebare.', true), null;
      return { v: 2, notes: st.notes || '', sections: GE_SECTIONS.map(function (s) {
        return { key: s[0], title: s[1], who: (s[2] && F.cast[s[2]]) || '', note: (st.n[s[0]] || '').trim(), items: s[3].map(function (q, i) { return { q: q, a: st.c[s[0] + '.' + i] || '' }; }) };
      }) };
    }
    function send() { var d = payload(true); if (d) submitForm('ge', d); }
    sx = stepper(el, {
      title: 'Evaluator general', mins: 5, st: st, report: function () { openReport('ge', payload(), me.name); },
      hint: 'Câte o parte a ședinței pe fiecare pagină. Atinge Da sau Nu; atinge din nou ca să ștergi.',
      steps: steps, card: card, bindCard: bindCard, done: function (r) { return answered(r.sec) === r.sec[3].length; }, summary: summary, send: send,
    });
    sx.draw();
  };
  // Vote with a QR code for the whole room (members and guests, no login), on any category:
  // each category from Settings → Formulare, with the names from this meeting's agenda, opens /admin/vot filled in
  FORMS.vote = function (el) {
    var c = F.cast || { sp: [], ev: [] };
    var namesFor = function (t) {
      if (/evaluat/i.test(t)) return c.ev.map(function (e) { return e.name; }).filter(Boolean);
      if (/table|topic/i.test(t)) return [];
      if (/vorbitor|discurs|speaker|speech/i.test(t)) return c.sp.map(function (x) { return x.name; }).filter(Boolean);
      return [];
    };
    var link = function (title, names) {
      return '/admin/vot?title=' + encodeURIComponent(title) + '&date=' + encodeURIComponent(F.date) + (names.length ? '&people=' + encodeURIComponent(names.join('|')) : '');
    };
    var cats = (F.forms.vote || []).filter(Boolean);
    el.innerHTML = '<header class="sx-head"><div><h3>Vot</h3></div></header>' +
      '<p class="muted" style="margin-bottom:12px">Toată sala votează de pe telefon, fără cont: scanează codul QR și apasă pe un nume. Alege ce se votează; numele din agendă sunt deja trecute, le poți schimba.</p>' +
      '<div class="list">' + cats.map(function (t) {
        var n = namesFor(t);
        return '<a class="li" href="' + esc(link(t, n)) + '" style="color:var(--text);text-decoration:none"><span class="ic">' + svg('vote') + '</span><div class="grow"><b>' + esc(t) + '</b><div class="muted small">' +
          (n.length ? esc(n.join(', ')) : 'numele le adaugi pe loc') + '</div></div><span class="btn btn-ghost btn-xs">Creează votul</span></a>';
      }).join('') + '</div>' +
      '<div class="row" style="margin-top:12px;gap:8px;align-items:flex-end"><label class="lbl grow" style="margin:0">Altceva<input class="in" id="v-other" maxlength="80" placeholder="ex. Cea mai bună idee a serii" /></label>' +
      '<button class="btn btn-gold" type="button" id="v-other-go">Creează votul</button></div>' +
      '<p class="small" style="margin-top:14px"><a href="/admin/vot">Voturile create de pe acest dispozitiv, codurile QR și rezultatele →</a></p>';
    var go = function () { var t = $('v-other').value.trim(); if (!t) { $('v-other').focus(); return; } location.href = link(t, []); };
    $('v-other-go').onclick = go;
    $('v-other').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } };
  };

  // ── Reports: a filled form as the club's printed sheet (PDF or PNG), like the agenda.
  // The sheets are drawn by dashboard-reports.js and saved by the agenda's exporter (admin/admin-export.js).
  var REP_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M12 11v7M9 15l3 3 3-3"/></svg>';
  var repScripts = {};
  function loadOnce(src) {
    return repScripts[src] || (repScripts[src] = new Promise(function (ok, no) {
      var x = document.createElement('script'); x.src = src; x.onload = ok; x.onerror = function () { delete repScripts[src]; no(new Error('Nu s-a putut încărca ' + src)); };
      document.head.appendChild(x);
    }));
  }
  function openReport(role, data, who) {
    var ctx = { date: F.date, dateText: fmtDate(F.date, true), lang: window.TM_LANG === 'en' ? 'en' : 'ro', who: who || '', theme: (F.meeting && F.meeting.theme) || '', cast: F.cast, people: (F.forms && F.forms.people) || PEOPLE_DEF,
      lim: function (k) { return F.forms.timer[k] || (k === 'gram' ? [5, 5.5, 6] : k === 'role' ? [2, 2.5, 3] : [5, 6, 7]); } };
    Promise.all([loadOnce('/dashboard-reports.js'), loadOnce('/admin/admin-export.js')]).then(function () {
      modal('Raport', '<p class="muted small rp-hint">Foaia clubului, completată cu ce ai scris. Alege formatul:</p>' +
        '<div class="row rp-btns"><button class="btn btn-gold" type="button" data-rfmt="pdf">PDF</button><button class="btn btn-ghost" type="button" data-rfmt="png">PNG</button><span class="muted small" id="rp-status" role="status"></span></div>' +
        '<div class="rp-stage" id="rp-stage"><div class="rp-scale" id="rp-scale" data-export-reset></div></div>', function (body) {
        body.closest('.modal-card').classList.add('rp-modal');
        var pages = window.TMReports.mount($('rp-scale'), role, data, ctx);
        var fit = function () {
          var k = Math.min(1, ($('rp-stage').clientWidth || 794) / 794);
          $('rp-scale').style.transform = 'scale(' + k + ')';
          $('rp-stage').style.height = Math.ceil($('rp-scale').offsetHeight * k) + 'px';
        };
        fit();
        // Laid out again once the fonts of the sheets have loaded, so that no line is cut at the bottom of a page
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!$('rp-scale')) return; pages = window.TMReports.mount($('rp-scale'), role, data, ctx); fit(); });
        var st = function (m, kind) { var x = $('rp-status'); if (x) { x.textContent = m || ''; x.className = 'small ' + (kind === 'err' ? 'err' : 'muted'); } };
        body.querySelectorAll('[data-rfmt]').forEach(function (b) {
          b.onclick = function () {
            body.querySelectorAll('[data-rfmt]').forEach(function (x) { x.disabled = true; });
            window.TMExport.run({ name: function () { return window.TMReports.name(role, F.date); }, pages: function () { return pages; },
              size: function () { return { w: 210, h: 297 }; }, scale: 3, status: st }, b.dataset.rfmt)
              .then(function (files) { st(window.TMExport.phone() ? 'Gata. Apasă „Salvează”.' : 'Descărcat: ' + files[0].name); })
              .catch(function () { st('Nu am putut crea fișierul. Încearcă din nou.', 'err'); })
              .then(function () { body.querySelectorAll('[data-rfmt]').forEach(function (x) { x.disabled = false; }); });
          };
        });
      });
    }).catch(fail);
  }

  // ── Results for the officers: new forms (v: 2) and those sent before the redesign
  var REPORTS = [];
  var RES_ROWS = [];
  var resCard = function (title, x, body, rep) {
    var i = RES_ROWS.push(x) - 1;
    return '<div class="card res-card"><h2>' + title + ' <span class="muted" data-no-tr>' + esc(x.by) + '</span>' +
      '<span class="res-acts">' + (rep >= 0 ? '<button class="btn btn-ghost btn-sm" type="button" data-rep="' + rep + '">' + REP_SVG + '<span>Raport</span></button>' : '') +
      '<button class="btn btn-ghost btn-sm" type="button" data-redit="' + i + '">Editează</button><button class="btn btn-ghost btn-sm res-del" type="button" data-rdelr="' + i + '">Șterge</button></span></h2>' +
      (x.edited ? '<p class="muted small" style="margin:-4px 0 8px">modificat de <span data-no-tr>' + esc(x.edited.by) + '</span>, ' + esc(fmtDate(new Date(x.edited.at).toLocaleDateString('en-CA'))) + '</p>' : '') + body + '</div>';
  };
  var resNote = function (label, t) { return t ? '<p class="res-note"><span class="muted small">' + label + '</span><br><span data-no-tr>' + esc(t) + '</span></p>' : ''; };
  var resWho = function (x) { return '<span class="res-who"><small>' + esc(x.label || '') + '</small>' + (x.name ? '<b data-no-tr>' + esc(x.name) + '</b>' : '') + '</span>'; };
  // Field names of the text forms (and of the grammarian / GE forms sent before the redesign)
  var FIELD_LABEL = { word: 'Cuvântul serii', uses: 'Cine a folosit cuvântul serii', good: 'Ce a mers bine', fix: 'Ce merită corectat', meeting: 'Despre ședință', evals: 'Despre evaluări', roles: 'Despre rolurile de ajutor', topics: 'Subiectele', people: 'Cine a răspuns', notes: 'Note', speaker: 'Pe cine evaluezi', better: 'Ce poate îmbunătăți', close: 'Încheiere și încurajare' };
  var RES = {
    timer: function (t) {
      var d = t.data || {};
      if (d.v !== 2) return '<table class="table"><tbody>' + (d.rows || []).map(function (x) { return '<tr><td>' + (x.name ? who(x.name) : '?') + '</td><td>' + esc(TIMER_LABEL[x.kind] || x.kind) + '</td><td class="num">' + fmtSec(x.sec) + '</td></tr>'; }).join('') + '</tbody></table>';
      return (d.start || d.end ? '<p class="muted small" style="margin-bottom:8px"><span>Ședința</span> ' + esc(d.start || '?') + ' – ' + esc(d.end || '?') + '</p>' : '') +
        '<table class="table"><tbody>' + (d.rows || []).map(function (x) {
          return '<tr><td>' + resWho(x) + '</td><td class="num">' + fmtSec(x.sec) + '</td><td><span class="tl-light is-' + esc(x.light || 'none') + '" title="' + (LIGHT[x.light] || 'fără lumină') + '"></span></td><td><span class="pill ' + (x.ok ? 'good' : 'bad') + '">' + (x.ok ? 'în timp' : 'în afara timpului') + '</span></td></tr>';
        }).join('') + '</tbody></table>' + resNote('Note', d.notes);
    },
    ah: function (a) {
      var d = a.data || {};
      if (d.v !== 2) return '<table class="table"><tbody>' + Object.keys(d.people || {}).map(function (n) {
        var c = d.people[n], words = Object.keys(c).filter(function (w) { return c[w]; });
        return '<tr><td>' + who(n) + '</td><td class="num">' + words.reduce(function (s, w) { return s + c[w]; }, 0) + '</td><td class="muted">' + words.map(function (w) { return esc(w) + ' ' + c[w]; }).join(', ') + '</td></tr>';
      }).join('') + '</tbody></table>';
      return '<table class="table"><thead><tr><th></th>' + AH_COLS.map(function (c) { return '<th class="num">' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + (d.rows || []).map(function (x) {
        var w = Object.keys(x.w || {}).filter(function (k) { return x.w[k]; }).map(function (k) { return esc(k) + ' ' + x.w[k]; }).join(', ');
        return '<tr><td>' + resWho(x) + (w ? '<small class="muted" data-no-tr>' + w + '</small>' : '') + (x.note ? '<small class="res-sub" data-no-tr>' + esc(x.note) + '</small>' : '') + '</td>' + AH_COLS.map(function (c) { return '<td class="num">' + (x[c[0]] || 0) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>' + resNote('Note', d.notes);
    },
    gram: function (g) {
      var d = g.data || {};
      if (d.v !== 2) return null;
      return (d.word ? '<p style="margin-bottom:6px"><span class="muted">Cuvântul zilei</span> <b data-no-tr>' + esc(d.word) + '</b></p>' : '') + resNote('Cine l-a folosit și cum', d.wordUse) +
        (d.people || []).map(function (x) {
          return '<div class="res-person">' + resWho(x) + (x.title ? '<em class="muted small" data-no-tr>' + esc(x.title) + '</em>' : '') +
            '<div class="gm-two">' + (x.good ? '<p class="res-good"><span class="small">Puncte tari</span><br><span data-no-tr>' + esc(x.good) + '</span></p>' : '') + (x.better ? '<p class="res-better"><span class="small">Oportunități</span><br><span data-no-tr>' + esc(x.better) + '</span></p>' : '') + '</div></div>';
        }).join('') + resNote('Note', d.notes);
    },
    ge: function (g) {
      var d = g.data || {};
      if (d.v !== 2) return null;
      return (d.sections || []).map(function (s) {
        var items = Array.isArray(s.items) ? s.items : [], y = items.filter(function (i) { return i.a === 'y'; }).length, no = items.filter(function (i) { return i.a === 'n'; });
        return '<div class="res-person"><div class="row"><b class="grow">' + esc(s.title) + (s.who ? ' <span class="muted" data-no-tr>· ' + esc(s.who) + '</span>' : '') + '</b><span class="pill good">✓ ' + y + '</span>' + (no.length ? '<span class="pill bad">✗ ' + no.length + '</span>' : '') + '<span class="muted small">/ ' + items.length + '</span></div>' +
          (no.length ? '<ul class="res-no">' + no.map(function (i) { return '<li>' + esc(i.q) + '</li>'; }).join('') + '</ul>' : '') + resNote('Note', s.note) + '</div>';
      }).join('') + resNote('Note și feedback', d.notes);
    },
  };
  FORMS.results = function (el) {
    api('form-results', undefined, '&date=' + F.date).then(function (r) {
      var by = {}; r.results.forEach(function (x) { (by[x.role] = by[x.role] || []).push(x); });
      REPORTS = []; RES_ROWS = [];
      var html = '<h3>Rezultate · ' + esc(fmtDate(F.date, true)) + '</h3>';
      if (!r.results.length) { el.innerHTML = html + '<div class="empty">Nimeni n-a trimis încă un formular pentru această ședință.</div>'; return; }
      if (by.vote) {
        var tally = {};
        by.vote.forEach(function (v) { Object.keys(v.data).forEach(function (c) { if (!v.data[c]) return; tally[c] = tally[c] || {}; tally[c][v.data[c]] = (tally[c][v.data[c]] || 0) + 1; }); });
        html += '<div class="card res-card"><h2>Vot <span class="muted">' + by.vote.length + ' voturi</span><span class="res-acts"><button class="btn btn-ghost btn-sm res-del" type="button" id="res-vdel">Șterge voturile</button></span></h2>' + Object.keys(tally).map(function (c) {
          var arr = Object.keys(tally[c]).map(function (n) { return [n, tally[c][n]]; }).sort(function (a, b) { return b[1] - a[1]; });
          return '<p style="margin:6px 0"><b>' + esc(c) + ':</b> ' + arr.map(function (x, i) { return (i === 0 ? '<span class="pill gold">' : '<span class="pill">') + esc(x[0]) + ' · ' + x[1] + '</span>'; }).join(' ') + '</p>';
        }).join('') + '</div>';
      }
      ['timer', 'ah', 'gram', 'tt', 'eval', 'ge'].forEach(function (k) {
        var title = (FORM_TABS.filter(function (t) { return t[0] === k; })[0] || [0, k])[1];
        (by[k] || []).forEach(function (x) {
          var body = RES[k] ? RES[k](x) : null;
          // Text forms, and the grammarian / GE forms sent before the redesign: field by field
          if (body == null) body = Object.keys(x.data || {}).filter(function (f) { return x.data[f] && typeof x.data[f] !== 'object'; }).map(function (f) { return resNote(FIELD_LABEL[f] || f, String(x.data[f])); }).join('');
          html += resCard(title, x, body, x.data && x.data.v === 2 && /^(timer|ah|gram|ge)$/.test(k) ? REPORTS.push(x) - 1 : -1);
        });
      });
      el.innerHTML = html;
      el.querySelectorAll('[data-rep]').forEach(function (b) { b.onclick = function () { var x = REPORTS[+b.dataset.rep]; openReport(x.role, x.data, x.by); }; });
      el.querySelectorAll('[data-redit]').forEach(function (b) { b.onclick = function () { startEdit(RES_ROWS[+b.dataset.redit]); }; });
      el.querySelectorAll('[data-rdelr]').forEach(function (b) {
        b.onclick = function () {
          var x = RES_ROWS[+b.dataset.rdelr];
          if (!confirm('Ștergi raportul trimis de ' + x.by + '? Nu se poate recupera.')) return;
          b.disabled = true;
          api('form-result-delete', { date: F.date, field: x.field }).then(function () { toast('Raportul a fost șters.'); FORMS.results(el); }).catch(function (e) { b.disabled = false; fail(e); });
        };
      });
      if ($('res-vdel')) $('res-vdel').onclick = function () {
        if (!confirm('Ștergi toate cele ' + by.vote.length + ' voturi din aplicație pentru această ședință?')) return;
        api('form-result-delete', { date: F.date, field: 'vote:*' }).then(function () { toast('Voturile au fost șterse.'); FORMS.results(el); }).catch(fail);
      };
    }).catch(function (e) { el.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  };

  /* ═════════ Calendar ═════════ */
  var CAL = { y: 0, m: 0 };
  // Wednesdays without a meeting: Administrare site > Anunț și program (/site.js)
  var NO_MEETING = (window.TM_SITE && TM_SITE.noMeeting) || ['2026-12-23', '2026-12-30', '2027-01-06'];
  // Events: one day or several (end), all day or time–endTime, and who is invited (aud, people)
  var AUD = { toti: 'Toată lumea, și invitați', membri: 'Membrii clubului', ofiteri: 'Doar ofițerii', persoane: 'Anumite persoane' };
  var evOn = function (e, ymd) { return ymd >= e.date && ymd <= (e.end || e.date); };
  var evDays = function (e) { var a = e.date, b = e.end || e.date; if (a === b) return fmtDate(a, true);
    var da = new Date(a + 'T12:00'), db = new Date(b + 'T12:00'), y = db.getFullYear() !== new Date().getFullYear() ? ' ' + db.getFullYear() : '';
    return da.getMonth() === db.getMonth() ? da.getDate() + '–' + db.getDate() + ' ' + MONTHS[db.getMonth()] + y : da.getDate() + ' ' + MONTHS[da.getMonth()] + ' – ' + db.getDate() + ' ' + MONTHS[db.getMonth()] + y; };
  var evHours = function (e) { return e.allDay || !e.time ? 'toată ziua' : e.time + (e.endTime ? '–' + e.endTime : ''); };
  var evWhen = function (e) { return evDays(e) + ', ' + evHours(e); };
  var evWho = function (e) { return e.aud === 'persoane' ? (e.people || []).join(', ') : AUD[e.aud || 'toti']; };
  var KIND = { sedinta: 'Ședință specială', concurs: 'Concurs', social: 'Social', training: 'Training', altul: 'Altul' };
  VIEWS.calendar = function () {
    var now = new Date(); if (!CAL.y) { CAL.y = now.getFullYear(); CAL.m = now.getMonth(); }
    return Promise.all([api('events'), cache.home ? Promise.resolve(cache.home) : api('home')]).then(function (r) {
      cache.events = r[0].events; cache.home = r[1]; drawCal();
      if (/\/nou$/.test(location.hash) && officer()) { history.replaceState(null, '', '#calendar'); editEvent({ date: todayYmd(), kind: 'altul' }); }
    });
  };
  var ymdOf = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function drawCal() {
    var first = new Date(CAL.y, CAL.m, 1), startDow = (first.getDay() + 6) % 7, today = todayYmd();
    var bdays = {}; (cache.home.birthdays || []).forEach(function (b) { (bdays[b.date] = bdays[b.date] || []).push(b.name); });
    var cells = '';
    for (var i = 0; i < 42; i++) {
      var d = new Date(CAL.y, CAL.m, 1 - startDow + i), ymd = ymdOf(d), items = '';
      // A special meeting on a break Wednesday (the anniversary) replaces the "break" mark
      if (d.getDay() === 3 && !(NO_MEETING.indexOf(ymd) >= 0 && specialOn(ymd))) items += NO_MEETING.indexOf(ymd) >= 0 ? '<span class="ev off">pauză</span>' : '<button class="ev meet" data-meet="' + ymd + '">Ședință 19:30</button>';
      cache.events.filter(function (e) { return evOn(e, ymd); }).forEach(function (e) {
        var rs = e.rsvp || {};
        items += '<button class="ev' + (e.end ? ' multi' : '') + (e.aud && e.aud !== 'toti' && e.aud !== 'membri' ? ' priv' : '') + (rs.me ? ' rs-' + rs.me : '') + '" title="' + esc(e.title) + '" data-ev="' + e.id + '"' + (rs.pending ? ' data-pending="' + rs.pending + '"' : '') + '>' +
          (rs.me === 'vin' ? '✓ ' : '') + esc((e.date === ymd && e.time && !e.allDay ? e.time + ' ' : e.date !== ymd ? '↳ ' : '') + e.title) + '</button>';
      });
      (bdays[ymd] || []).forEach(function (n) { items += '<span class="ev bday">🎂 ' + esc(n.split(' ')[0]) + '</span>'; });
      cells += '<div class="day' + (d.getMonth() !== CAL.m ? ' other' : '') + (ymd === today ? ' today' : '') + '"><span class="n">' + d.getDate() + '</span>' + items + '</div>';
      if (i >= 34 && d.getMonth() !== CAL.m && (i + 1) % 7 === 0) break;
    }
    // Phones: a list of the month under the grid (the grid only shows dots there)
    var agenda = [], dd = new Date(CAL.y, CAL.m, 1);
    // [date, kind, title, details, attributes that open it]
    for (; dd.getMonth() === CAL.m; dd.setDate(dd.getDate() + 1)) {
      var y2 = ymdOf(dd);
      if (dd.getDay() === 3 && !(NO_MEETING.indexOf(y2) >= 0 && specialOn(y2))) agenda.push(NO_MEETING.indexOf(y2) >= 0 ? [y2, 'off', 'Fără ședință', 'pauză', ''] : [y2, 'meet', meetTitle(y2), '19:30 · ASIROM, etajul 8', 'data-meet="' + y2 + '"']);
      cache.events.filter(function (e) { return e.date === y2 || (evOn(e, y2) && dd.getDate() === 1); }).forEach(function (e) { agenda.push([y2, 'ev', e.title, [e.end ? evWhen(e) : evHours(e), KIND[e.kind], e.place, e.rsvp && e.rsvp.me ? '✓ ' + RS_LABEL[e.rsvp.me] : '', e.rsvp && e.rsvp.pending ? e.rsvp.pending + ' invitați de aprobat' : ''].filter(Boolean).join(' · '), 'data-ev="' + e.id + '"']); });
      (bdays[y2] || []).forEach(function (n) { agenda.push([y2, 'bday', '🎂 ' + n, 'Zi de naștere', '']); });
    }
    var shown = agenda.filter(function (a) { return a[0] >= today || CAL.m !== new Date().getMonth() || CAL.y !== new Date().getFullYear(); });
    var agendaHtml = '<div class="card cal-list mob-block"><h2>În ' + MONTHS[CAL.m] + '</h2><div class="list">' + (shown.length ? shown.map(function (a) {
      var inner = '<span class="d"><b>' + (+a[0].slice(8)) + '</b><small>' + DOW3[new Date(a[0] + 'T12:00').getDay()] + '</small></span><span class="dot is-' + a[1] + '"></span>' +
        '<span class="cal-li-main"><b' + (a[1] === 'ev' || a[1] === 'bday' ? ' data-no-tr' : '') + '>' + esc(a[2]) + '</b>' + (a[3] ? '<small>' + esc(a[3]) + '</small>' : '') + '</span>';
      return a[4] ? '<button type="button" class="li cal-li is-' + a[1] + '" ' + a[4] + '>' + inner + '<span class="cal-li-go" aria-hidden="true">›</span></button>' : '<div class="li cal-li is-' + a[1] + '">' + inner + '</div>';
    }).join('') : '<div class="empty">Nimic de acum până la final de lună.</div>') + '</div></div>';
    view.innerHTML = '<div class="row cal-head" style="margin-bottom:12px"><button class="btn btn-ghost btn-sm" id="c-prev" aria-label="Luna anterioară">‹</button><h2 class="grow" style="font-size:20px;text-transform:capitalize">' + MONTHS[CAL.m] + ' ' + CAL.y + '</h2><button class="btn btn-ghost btn-sm" id="c-today">Azi</button><button class="btn btn-ghost btn-sm" id="c-next" aria-label="Luna următoare">›</button>' +
      (officer() ? '<button class="btn btn-gold btn-sm" id="c-add"><span class="desk-only">Eveniment nou</span><span class="mob-only">+ Nou</span></button>' : '') + '</div>' +
      '<div class="cal">' + ['Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm', 'Dum'].map(function (x) { return '<div class="dow">' + x + '</div>'; }).join('') + cells + '</div>' +
      agendaHtml + '<p class="cal-legend muted small"><span><i class="meet"></i>Ședință</span><span><i></i>Eveniment</span>' + (officer() ? '<span><i class="bday"></i>Zi de naștere</span>' : '') + '<span><i class="off"></i>Pauză</span></p>' + '<p class="muted small" style="margin-top:10px">Ședințele sunt în fiecare miercuri; ultima miercuri din lună e în engleză. Zilele de naștere apar pentru următoarele 30 de zile.</p>';
    $('c-prev').onclick = function () { CAL.m--; if (CAL.m < 0) { CAL.m = 11; CAL.y--; } drawCal(); };
    $('c-next').onclick = function () { CAL.m++; if (CAL.m > 11) { CAL.m = 0; CAL.y++; } drawCal(); };
    $('c-today').onclick = function () { CAL.y = new Date().getFullYear(); CAL.m = new Date().getMonth(); drawCal(); };
    if ($('c-add')) $('c-add').onclick = function () { editEvent({ date: todayYmd(), kind: 'altul' }); };
    view.querySelectorAll('[data-ev]').forEach(function (b) { b.onclick = function () { showEvent(cache.events.filter(function (e) { return e.id === b.dataset.ev; })[0]); }; });
    view.querySelectorAll('[data-meet]').forEach(function (b) { b.onclick = function () { showMeeting(b.dataset.meet); }; });
  }
  var specialOn = function (ymd) { return cache.events.some(function (e) { return evOn(e, ymd) && e.kind === 'sedinta'; }); };
  // The last Wednesday of the month is in English
  function meetTitle(ymd) { var d = new Date(ymd + 'T12:00'); d.setDate(d.getDate() + 7); return d.getMonth() !== +ymd.slice(5, 7) - 1 ? 'Ședință în engleză' : 'Ședință'; }
  var MEET_PLACE = 'Clădirea ASIROM, etajul 8, Piața Consiliul Europei nr. 1, Timișoara', VENUE_MAP = 'https://maps.app.goo.gl/JHUJxbN5vdxw7eyS7';
  /* "Adaugă în calendar": Google Calendar opens with the event filled in; the .ics file (from /api/dash, so an
     iPhone opens it straight in Calendar) goes to Apple Calendar, Outlook, Samsung and any other calendar app.
     An event without a time is an all-day event. */
  function gcalLink(o) {
    var p = function (n) { return String(n).padStart(2, '0'); }, d = o.date.split('-').map(Number), dates, last = (o.end || o.date).split('-').map(Number);
    if (/^\d{2}:\d{2}$/.test(o.time || '')) {
      var t = o.time.split(':').map(Number), a = new Date(Date.UTC(d[0], d[1] - 1, d[2], t[0], t[1])), b = new Date(a.getTime() + (o.minutes || 120) * 60000);
      if (/^\d{2}:\d{2}$/.test(o.endTime || '')) { var et = o.endTime.split(':').map(Number); b = new Date(Date.UTC(last[0], last[1] - 1, last[2], et[0], et[1])); }
      else if (o.end) b = new Date(Date.UTC(last[0], last[1] - 1, last[2], 23, 59));
      var f = function (x) { return x.getUTCFullYear() + p(x.getUTCMonth() + 1) + p(x.getUTCDate()) + 'T' + p(x.getUTCHours()) + p(x.getUTCMinutes()) + '00'; };
      dates = f(a) + '/' + f(b);
    } else {
      var n = new Date(Date.UTC(last[0], last[1] - 1, last[2] + 1));
      dates = o.date.replace(/-/g, '') + '/' + n.getUTCFullYear() + p(n.getUTCMonth() + 1) + p(n.getUTCDate());
    }
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(o.title) + '&dates=' + dates + '&ctz=Europe%2FBucharest' +
      (o.desc ? '&details=' + encodeURIComponent(o.desc) : '') + (o.place ? '&location=' + encodeURIComponent(o.place) : '');
  }
  // The place on Google Maps (the same link as mapsUrl in api/_lib/rsvp.js): the exact place when it was picked from
  // the suggestions (placeId), else a search for the text; none for an online event
  function mapsUrl(e) {
    return !e.place || /\b(online|zoom|meet|teams)\b/i.test(e.place) ? ''
      : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.place) + (e.placeId ? '&query_place_id=' + encodeURIComponent(e.placeId) : '');
  }
  // tr: the text may be translated (the club's venue has an English twin in dashboard-i18n.js; an event's place doesn't)
  function placeLink(text, url, tr) {
    var nt = tr ? '' : ' data-no-tr';
    return url ? '<a class="ev-place" href="' + esc(url) + '" target="_blank" rel="noopener">' + svg('pin') + '<span' + nt + '>' + esc(text) + '</span><span class="ev-go" aria-hidden="true">↗</span></a>' : '<span' + nt + '>' + esc(text) + '</span>';
  }
  var GCAL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="3" fill="#fff" stroke="#4285F4" stroke-width="2"/><path d="M3 9h18" stroke="#4285F4" stroke-width="2"/><path d="M8 2.5v3M16 2.5v3" stroke="#4285F4" stroke-width="2" stroke-linecap="round"/><text x="12" y="18.2" text-anchor="middle" font-size="7.5" font-weight="700" fill="#4285F4" font-family="Arial,sans-serif">31</text></svg>';
  var ICS_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2.5v3M16 2.5v3M12 12.5v5M9.5 15h5"/></svg>';
  function calAddHtml(o, icsQuery) {
    return '<div class="cal-add"><span class="lbl">Adaugă în calendar</span><div class="cal-add-btns">' +
      '<a class="btn btn-ghost" href="' + esc(gcalLink(o)) + '" target="_blank" rel="noopener">' + GCAL_SVG + 'Google Calendar</a>' +
      '<a class="btn btn-ghost" href="/api/dash?action=ics&' + icsQuery + '">' + ICS_SVG + 'Apple, Outlook și altele</a></div></div>';
  }
  function showEvent(e) {
    modal(e.title, '<div class="stack"><div class="row"><span class="pill gold">' + esc(evWhen(e)) + '</span><span class="pill">' + esc(KIND[e.kind] || '') + '</span></div>' +
      '<p class="small"><span class="muted">Invitați:</span> <span data-no-tr>' + esc(evWho(e)) + '</span></p>' +
      (e.place ? '<p>' + placeLink(e.place, mapsUrl(e)) + '</p>' : '') + (e.desc ? '<p class="muted" style="white-space:pre-wrap" data-no-tr>' + esc(e.desc) + '</p>' : '') + (e.link ? '<p><a href="' + esc(e.link) + '" target="_blank" rel="noopener">Link eveniment ↗</a></p>' : '') +
      calAddHtml({ title: e.title, date: e.date, end: e.end, time: e.allDay ? '' : e.time, endTime: e.allDay ? '' : e.endTime, minutes: 120, place: e.place, desc: [e.desc, e.link].filter(Boolean).join('\n\n') }, 'id=' + encodeURIComponent(e.id)) +
      '<div id="ev-rsvp" class="rsvp"><p class="muted small">Se încarcă răspunsurile…</p></div>' +
      (officer() ? '<div class="row" style="justify-content:flex-end"><button class="btn btn-gold" id="ev-edit">Modifică</button></div>' : '') + '</div>', function () {
      if ($('ev-edit')) $('ev-edit').onclick = function () { editEvent(e); };
      api('rsvp', undefined, '&id=' + encodeURIComponent(e.id)).then(function (r) { drawRsvp(e, r); }).catch(function (x) { if ($('ev-rsvp')) $('ev-rsvp').innerHTML = '<p class="err small">' + esc(x.message) + '</p>'; });
    });
  }
  /* Answers to an event: Vin / Sunt interesat(ă) / Nu ajung, the guests a member brings (an officer approves them)
     and who else is coming. Reminder emails go out two days and one day before (api/_lib/rsvp.js). */
  var RS_LABEL = { vin: 'Vin', poate: 'Sunt interesat(ă)', nu: 'Nu ajung' };
  var RS_GROUP = { vin: 'Vin', poate: 'Interesați', nu: 'Nu ajung' };
  var G_LABEL = { cerut: 'așteaptă aprobarea', aprobat: 'aprobat', respins: 'refuzat' };
  function drawRsvp(e, r) {
    var box = $('ev-rsvp'); if (!box) return;
    var mine = r.list.filter(function (x) { return x.mine; })[0] || null, st = mine ? mine.st : '', guests = mine ? mine.guests.slice() : [];
    var c = r.rsvp, own = function (g) { return '<span class="pill ev-person rs-g ' + g.st + '"><span data-no-tr>' + esc(g.name) + '</span><small>' + G_LABEL[g.st] + '</small>' + (r.open ? '<button type="button" data-gdel="' + esc(g.name) + '" aria-label="Scoate invitatul">×</button>' : '') + '</span>'; };
    var groups = ['vin', 'poate', 'nu'].map(function (k) {
      var people = r.list.filter(function (x) { return x.st === k; });
      if (!people.length) return '';
      return '<div class="rs-grp"><b>' + RS_GROUP[k] + ' · ' + people.length + '</b><div class="rs-names">' + people.map(function (x) {
        var gs = (x.guests || []).filter(function (g) { return g.st === 'aprobat'; });
        return '<span data-no-tr>' + esc(x.name) + (gs.length ? ' <small class="muted">+ ' + esc(gs.map(function (g) { return g.name; }).join(', ')) + '</small>' : '') + '</span>';
      }).join('') + '</div></div>';
    }).join('');
    // officers: the guests waiting for an answer
    var pend = officer() ? [].concat.apply([], r.list.filter(function (x) { return x.member && x.st !== 'nu'; }).map(function (x) {
      return x.guests.filter(function (g) { return g.st === 'cerut'; }).map(function (g) { return { member: x.member, by: x.name, name: g.name }; });
    })) : [];
    box.innerHTML = '<div class="rs-head"><b>Vii?</b><span class="muted small">' + [c.vin + ' vin', c.poate + ' interesați', c.nu + ' nu ajung'].concat(c.guests ? [c.guests + (c.guests === 1 ? ' invitat' : ' invitați')] : []).join(' · ') + '</span></div>' +
      (r.open ? '<div class="rs-btns" role="group" aria-label="Răspunsul tău">' + ['vin', 'poate', 'nu'].map(function (k) {
        return '<button type="button" class="btn btn-sm ' + (st === k ? 'btn-gold' : 'btn-ghost') + '" data-rs="' + k + '" aria-pressed="' + (st === k) + '">' + RS_LABEL[k] + '</button>';
      }).join('') + '</div>' : '<p class="muted small">Evenimentul a trecut.</p>') +
      (r.open && (st === 'vin' || st === 'poate') ? '<div class="rs-guests"><span class="small">Vii cu cineva? <span class="muted">Un ofițer aprobă invitații.</span></span>' +
        (guests.length ? '<div class="row" style="gap:6px;flex-wrap:wrap">' + guests.map(own).join('') + '</div>' : '') +
        (guests.length < 5 ? '<div class="row" style="gap:8px"><input class="in in-sm grow" id="rs-gin" maxlength="60" placeholder="Numele invitatului" /><button type="button" class="btn btn-ghost btn-sm" id="rs-gadd">Adaugă</button></div>' : '') + '</div>' : '') +
      (pend.length ? '<div class="rs-pend"><b class="small">Invitați de aprobat</b>' + pend.map(function (g) {
        return '<div class="rs-prow"><span class="grow"><b data-no-tr>' + esc(g.name) + '</b> <small class="muted">cu ' + esc(g.by) + '</small></span>' +
          '<button type="button" class="btn btn-gold btn-sm" data-ok="aprobat" data-m="' + esc(g.member) + '" data-g="' + esc(g.name) + '">Aprobă</button><button type="button" class="btn btn-ghost btn-sm" data-ok="respins" data-m="' + esc(g.member) + '" data-g="' + esc(g.name) + '">Refuză</button></div>';
      }).join('') + '</div>' : '') +
      (groups ? '<div class="rs-list">' + groups + '</div>' : '<p class="muted small">Nimeni n-a răspuns încă.</p>') +
      (r.open ? '<p class="muted small rs-note">Primești un mail cu o zi înainte, dacă vii sau ești interesat(ă).</p>' : '') +
      (r.open && officer() ? '<details class="rs-test"><summary class="small">Trimite mail de test</summary><div class="row" style="gap:8px;margin-top:8px">' +
        '<div id="rs-tpk" class="grow" style="flex-basis:100%"><p class="muted small">Se încarcă membrii…</p></div>' +
        '<select class="in in-sm" id="rs-tk"><option value="ask">Cererea de confirmare (cu 2 zile înainte)</option><option value="remind">Reminderul (cu o zi înainte)</option></select>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="rs-tsend">Trimite</button></div></details>' : '');
    var done = function (res) {
      cache.events.forEach(function (x) { if (x.id === e.id) x.rsvp = res.rsvp; });
      drawRsvp(e, res); if ($('cal-grid') || view.querySelector('.cal')) drawCal();
    };
    var save = function (nst, gl) { return api('rsvp-save', { id: e.id, st: nst, guests: gl.map(function (g) { return g.name; }) }).then(done); };
    box.querySelectorAll('[data-rs]').forEach(function (b) { b.onclick = function () { save(b.dataset.rs, b.dataset.rs === 'nu' ? [] : guests).then(function () { toast(b.dataset.rs === 'nu' ? 'Am notat că nu ajungi.' : 'Răspuns salvat.'); }).catch(fail); }; });
    box.querySelectorAll('[data-gdel]').forEach(function (b) { b.onclick = function () { save(st, guests.filter(function (g) { return g.name !== b.dataset.gdel; })).catch(fail); }; });
    var add = function () {
      var n = ($('rs-gin').value || '').trim(); if (!n) return;
      save(st, guests.concat([{ name: n }])).then(function () { toast(officer() ? 'Invitat adăugat.' : 'Invitat adăugat. Așteaptă aprobarea unui ofițer.'); }).catch(fail);
    };
    if ($('rs-gadd')) { $('rs-gadd').onclick = add; $('rs-gin').onkeydown = function (x) { if (x.key === 'Enter') { x.preventDefault(); add(); } }; }
    if ($('rs-tsend')) {
      box.querySelector('.rs-test').addEventListener('toggle', function () {
        if (!this.open || $('rs-tpk').querySelector('.pk-box')) return;
        clubNames().then(function (list) { if (!$('rs-tpk')) return; $('rs-tpk').innerHTML = namePicker(list, { label: 'Cui trimiți', name: 'rstm', allowOther: false }); wirePicker($('rs-tpk')); });
      });
      $('rs-tsend').onclick = function () {
        var n = $('rs-tpk').querySelector('.pk-box') ? pickedName($('rs-tpk')) : ''; if (!n) return toast('Alege membrul.', true);
        api('rsvp-test', { id: e.id, member: n, kind: $('rs-tk').value }).then(function (x) { toast('Mail de test trimis lui ' + x.to + '.'); }).catch(fail);
      };
    }
    box.querySelectorAll('[data-ok]').forEach(function (b) { b.onclick = function () { api('rsvp-guest', { id: e.id, member: b.dataset.m, guest: b.dataset.g, st: b.dataset.ok }).then(function (res) { done(res); toast(b.dataset.ok === 'aprobat' ? 'Invitat aprobat.' : 'Invitat refuzat.'); }).catch(fail); }; });
  }
  function showMeeting(ymd) {
    var t = meetTitle(ymd);
    modal(t + ', ' + fmtDate(ymd, true), '<div class="stack"><div class="row"><span class="pill gold">19:30 – 21:00</span><span class="pill">' + (t === 'Ședință' ? 'în română' : 'în engleză') + '</span></div>' +
      '<p>' + placeLink(MEET_PLACE, VENUE_MAP, true) + '</p>' +
      calAddHtml({ title: t === 'Ședință' ? 'Ședință Timișoara Toastmasters' : 'Ședință Timișoara Toastmasters (în engleză)', date: ymd, time: '19:30', minutes: 90, place: MEET_PLACE, desc: 'Ședința săptămânală a clubului. Rolurile: https://timisoaratoastmasters.ro/mytoast#roluri' }, 'meet=' + ymd) +
      '<div class="row" style="justify-content:flex-end"><a class="btn btn-gold" href="#roluri" data-close>Vezi rolurile</a></div></div>');
  }
  /* The event's „Loc”: suggestions from Google Maps as you type (api/dash.js place-search, the key stays on the server).
     Picking one keeps its placeId, the exact pin; typing again drops it. A small map under the field shows the place.
     When Google doesn't answer (no key, Places API not enabled) the field is plain text, the map still shows. */
  var placesOff = false;
  function placePicker(f) {
    var pl = $('ev-place'), pin = f.elements.placeId, box = $('ev-plist'), hits = [], cur = -1, seq = 0, timer = null;
    var showMap = function () {
      var v = pl.value.trim(), u = mapsUrl({ place: v, placeId: pin.value }), fr = $('ev-map').querySelector('iframe');
      $('ev-map').hidden = !u; if (!u) return;
      $('ev-maplink').href = u;
      var src = 'https://maps.google.com/maps?q=' + encodeURIComponent(v) + '&output=embed&z=15&hl=ro';
      if (fr.getAttribute('src') !== src) fr.src = src;
    };
    var close = function () { box.hidden = true; cur = -1; pl.setAttribute('aria-expanded', 'false'); pl.removeAttribute('aria-activedescendant'); };
    var mark = function (i) {
      cur = i; box.querySelectorAll('[data-i]').forEach(function (li) { li.setAttribute('aria-selected', String(+li.dataset.i === i)); });
      pl.setAttribute('aria-activedescendant', 'ev-pl' + i);
    };
    var choose = function (i) { var h = hits[i]; if (!h) return; pl.value = (h.name + (h.addr ? ', ' + h.addr : '')).slice(0, 120); pin.value = h.id; hits = []; close(); showMap(); };
    var draw = function () {
      if (!hits.length) return close();
      box.innerHTML = hits.map(function (h, i) { return '<li role="option" id="ev-pl' + i + '" data-i="' + i + '" aria-selected="false"><b data-no-tr>' + esc(h.name) + '</b>' + (h.addr ? '<small data-no-tr>' + esc(h.addr) + '</small>' : '') + '</li>'; }).join('') +
        '<li class="pl-by" role="presentation" data-no-tr>Google Maps</li>';
      box.hidden = false; cur = -1; pl.setAttribute('aria-expanded', 'true');
    };
    pl.oninput = function () {
      pin.value = ''; clearTimeout(timer); seq++;
      var q = pl.value.trim();
      if (placesOff || q.length < 3) { hits = []; close(); return; }
      timer = setTimeout(function () {
        var n = seq;
        api('place-search', undefined, '&q=' + encodeURIComponent(q)).then(function (r) {
          if (r.off) placesOff = true;
          if (n !== seq || document.activeElement !== pl) return;
          hits = r.places || []; draw();
        }).catch(function () { placesOff = true; });   // the field stays plain text (a refusal, no network)
      }, 300);
    };
    pl.onkeydown = function (x) {
      if (box.hidden || !hits.length) return;
      if (x.key === 'ArrowDown' || x.key === 'ArrowUp') { x.preventDefault(); mark(x.key === 'ArrowDown' ? (cur + 1) % hits.length : (cur <= 0 ? hits.length : cur) - 1); }
      else if (x.key === 'Enter' && cur >= 0) { x.preventDefault(); choose(cur); }
      else if (x.key === 'Escape') { x.stopPropagation(); close(); }
    };
    box.onmousedown = function (x) { x.preventDefault(); };   // keeps the focus in the field until the click picks
    box.onclick = function (x) { var li = x.target.closest('[data-i]'); if (li) choose(+li.dataset.i); };
    pl.onblur = function () { close(); showMap(); };
    showMap();
  }
  function editEvent(e) {
    var aud = e.aud || 'toti', people = (e.people || []).slice();
    modal(e.id ? 'Modifică evenimentul' : 'Eveniment nou', '<form class="stack" id="ev-f">' +
      '<label class="lbl">Titlu<input class="in" name="title" required maxlength="100" value="' + esc(e.title || '') + '" /></label>' +
      '<div class="grid g2"><label class="lbl">Începe<input class="in" type="date" name="date" required value="' + esc(e.date || '') + '" /></label>' +
      '<label class="lbl">Se termină (dacă ține mai multe zile)<input class="in" type="date" name="end" value="' + esc(e.end || '') + '" /></label></div>' +
      '<label class="check"><input type="checkbox" name="allDay"' + (e.allDay || (e.id && !e.time) ? ' checked' : '') + ' /> Toată ziua</label>' +
      '<div class="grid g2" id="ev-hours"><label class="lbl">Ora de început<input class="in" type="time" name="time" value="' + esc(e.time || '') + '" /></label>' +
      '<label class="lbl">Ora de sfârșit<input class="in" type="time" name="endTime" value="' + esc(e.endTime || '') + '" /></label></div>' +
      '<div class="grid g2"><label class="lbl">Tip<select class="in" name="kind">' + Object.keys(KIND).map(function (k) { return '<option value="' + k + '"' + (e.kind === k ? ' selected' : '') + '>' + KIND[k] + '</option>'; }).join('') + '</select></label>' +
      '<label class="lbl">Cine e invitat<select class="in" name="aud">' + Object.keys(AUD).map(function (k) { return '<option value="' + k + '"' + (aud === k ? ' selected' : '') + '>' + AUD[k] + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="stack" id="ev-people"' + (aud === 'persoane' ? '' : ' hidden') + '><div id="ev-ppk"><p class="muted small">Se încarcă membrii…</p></div>' +
      '<p class="muted small">Atinge numele celor invitați. Evenimentul îl văd doar ei și ofițerii.</p></div>' +
      '<p class="muted small" id="ev-audnote"></p>' +
      '<div class="lbl">Loc<div class="pl-box"><input class="in" id="ev-place" name="place" maxlength="120" autocomplete="off" role="combobox" aria-label="Loc" aria-autocomplete="list" aria-expanded="false" aria-controls="ev-plist" placeholder="Caută pe Google Maps sau scrie locul" value="' + esc(e.place || '') + '" />' +
      '<input type="hidden" name="placeId" value="' + esc(e.placeId || '') + '" /><ul class="pl-list" id="ev-plist" role="listbox" aria-label="Locuri pe Google Maps" hidden></ul></div>' +
      '<div class="pl-map" id="ev-map" hidden><iframe title="Harta locului" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe><a id="ev-maplink" target="_blank" rel="noopener">Deschide în Google Maps ↗</a></div></div>' +
      '<label class="lbl">Descriere<textarea class="in" name="desc">' + esc(e.desc || '') + '</textarea></label><label class="lbl">Link (opțional)<input class="in" name="link" type="url" placeholder="https://" value="' + esc(e.link || '') + '" /></label>' +
      '<div class="row" style="justify-content:space-between">' + (e.id ? '<button type="button" class="btn btn-danger" id="ev-del">Șterge</button>' : '<span></span>') + '<span class="row"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></span></div></form>', function () {
      var f = $('ev-f');
      var sync = function () {
        var all = f.allDay.checked; $('ev-hours').hidden = all;
        aud = f.aud.value; $('ev-people').hidden = aud !== 'persoane';
        $('ev-audnote').textContent = aud === 'ofiteri' ? 'Îl văd doar ofițerii.' : aud === 'membri' ? 'Îl văd toți membrii în MyToast.' : aud === 'toti' ? 'Îl văd toți membrii; e deschis și invitaților.' : '';
        f.end.min = f.date.value || '';
      };
      f.allDay.onchange = sync; f.aud.onchange = sync; f.date.onchange = sync; sync();
      placePicker(f);
      // The invited people: the club as a grid, each name toggles
      clubNames().then(function (list) {
        var box = $('ev-ppk'); if (!box) return;
        box.innerHTML = namePicker(list, { label: 'Invitați', name: 'evp', multi: true, values: people });
        wirePicker(box);
        box.addEventListener('pk-change', function (x) { people = x.detail.names; });
      });
      f.onsubmit = function (x) {
        x.preventDefault(); var fd = new FormData(this), ev = { id: e.id };
        ['title', 'date', 'end', 'time', 'endTime', 'kind', 'place', 'placeId', 'desc', 'link', 'aud'].forEach(function (k) { ev[k] = fd.get(k) || ''; });
        ev.allDay = f.allDay.checked; ev.people = aud === 'persoane' ? people : [];
        if (ev.end && ev.end <= ev.date) ev.end = '';
        if (!ev.allDay && !ev.time) return toast('Pune ora de început sau bifează „Toată ziua”.', true);
        if (!ev.allDay && ev.time && ev.endTime && !ev.end && ev.endTime <= ev.time) return toast('Ora de sfârșit e înainte de început.', true);
        if (aud === 'persoane' && !people.length) return toast('Adaugă cel puțin o persoană.', true);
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
        '<div id="dp-rpk"><p class="muted small">Se încarcă membrii…</p></div>' +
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
        '';
      // The recipient: the club as a grid ("Alt nume" for a guest), the meeting's people included
      var slotNames = (cache.meetings || [])[0] ? cache.meetings[0].slots.map(function (s) { return s.name; }).filter(Boolean) : [];
      clubNames().then(function (list) {
        var box = $('dp-rpk'); if (!box) return;
        list = list.concat(slotNames.filter(function (n) { return list.indexOf(n) < 0; }));
        box.innerHTML = namePicker(list, { label: 'Destinatar', name: 'recipient', value: D.recipient, otherHint: 'invitat', otherPlaceholder: 'Numele destinatarului' });
        wirePicker(box);
        box.addEventListener('pk-change', function (x) { D.recipient = x.detail.name; drawDiploma(); });
      });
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
  VIEWS.board = function () {
    return Promise.all([api('board'), cache.home ? Promise.resolve(cache.home) : api('home')]).then(function (r) {
      B = r[0]; cache.home = r[1]; drawBoard();
    });
  };
  function saveBoard() {
    return api('board-save', { board: { cols: B.cols, cards: B.cards }, v: B.v || 0 }).then(function (b) { B = b; drawBoard(); }).catch(function (e) {
      if (e.status === 409 && e.data.board) { B = e.data.board; drawBoard(); } fail(e);
    });
  }
  function drawBoard() {
    // Phones see one column at a time: the tabs name every column, with its count, and jump to it
    var tabs = '<div class="kb-tabs" role="tablist" aria-label="Coloane">' + B.cols.map(function (col, i) {
      return '<button type="button" role="tab" data-kbtab="' + i + '" aria-selected="' + (i === 0) + '">' + esc(col.title) + ' <span class="muted">' + B.cards.filter(function (c) { return c.col === col.id; }).length + '</span></button>';
    }).join('') + '</div>';
    view.innerHTML = '<p class="muted" style="margin-bottom:12px">Trage cardurile între coloane. Pe telefon, deschide cardul și alege coloana.' + (B.by ? ' Ultima modificare: ' + esc(B.by) + '.' : '') + '</p>' + tabs +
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
    var kb = view.querySelector('.kanban'), tabEls = view.querySelectorAll('[data-kbtab]');
    var colAt = function () { var c = kb.querySelector('.col'); return c ? Math.round(kb.scrollLeft / (c.offsetWidth + 12)) : 0; };
    tabEls.forEach(function (t) { t.onclick = function () { var c = kb.querySelectorAll('.col')[+t.dataset.kbtab]; if (c) kb.scrollTo({ left: c.offsetLeft - 14, behavior: 'smooth' }); }; });
    kb.addEventListener('scroll', function () { var i = colAt(); tabEls.forEach(function (t) { t.setAttribute('aria-selected', String(+t.dataset.kbtab === i)); }); }, { passive: true });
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
    var ownerNames = Object.keys(offs).map(function (k) { return offs[k]; }).filter(Boolean).sort(function (a, b) { return a.localeCompare(b, 'ro'); });
    modal(c.id ? 'Card' : 'Card nou', '<form class="stack" id="kc-f"><label class="lbl">Titlu<input class="in" name="title" required maxlength="140" value="' + esc(c.title) + '" /></label>' +
      '<label class="lbl">Detalii<textarea class="in" name="desc" rows="4">' + esc(c.desc) + '</textarea></label>' +
      namePicker(ownerNames, { label: 'Responsabil', name: 'owner', value: c.owner, allowNone: true, otherLabel: 'Alt nume', otherHint: 'invitat sau nou' }) +
      '<div class="grid g2"><label class="lbl">Termen<input class="in" type="date" name="due" value="' + esc(c.due) + '" /></label>' +
      '<label class="lbl">Etichetă<select class="in" name="label">' + Object.keys(LABELS).map(function (k) { return '<option value="' + k + '"' + (c.label === k ? ' selected' : '') + '>' + LABELS[k] + '</option>'; }).join('') + '</select></label>' +
      '<label class="lbl">Coloană<select class="in" name="col">' + B.cols.map(function (x) { return '<option value="' + x.id + '"' + (c.col === x.id ? ' selected' : '') + '>' + esc(x.title) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="row" style="justify-content:space-between">' + (c.id ? '<button type="button" class="btn btn-danger" id="kc-del">Șterge</button>' : '<span></span>') + '<span class="row"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></span></div></form>', function (el) {
      wirePicker(el);
      $('kc-f').onsubmit = function (e) {
        e.preventDefault(); var f = new FormData(this);
        ['title', 'desc', 'due', 'label', 'col'].forEach(function (k) { c[k] = f.get(k) || ''; });
        c.owner = pickedName(this, 'owner');
        if (!c.id) { c.id = Array.from(crypto.getRandomValues(new Uint8Array(6))).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); c.by = me.name; c.at = Date.now(); B.cards.push(c); }
        closeModal(); saveBoard();
      };
      if ($('kc-del')) $('kc-del').onclick = function () { B.cards = B.cards.filter(function (x) { return x.id !== c.id; }); closeModal(); saveBoard(); };
    });
  }

  /* ═════════ Meeting statistics ═════════ */
  var MS = null;
  var STAT_FIELDS = [
    ['preparedSpeeches', 'Discursuri pregătite', 0, 50, 1, true],
    ['improvisedSpeeches', 'Discursuri improvizate', 0, 50, 1, true],
    ['duration', 'Durata ședinței (minute)', 0, 300, 'any'],
    ['readyAvg', 'Durata medie a discursurilor pregătite (mm:ss)', 0, 30, 'clock'],
    ['improvAvg', 'Durata medie a discursurilor improvizate (mm:ss)', 0, 30, 'clock'],
    ['participants', 'Participanți', 0, 200, 1],
    ['guests', 'Invitați', 0, 200, 1],
    ['energy', 'Energie (1–10)', 1, 10, 1],
    ['engagement', 'Implicare (1–10)', 1, 10, 1],
    ['quality', 'Calitate (1–10)', 1, 10, 1],
  ];
  // Average speech times are kept in minutes (7.5) and typed / shown as mm:ss (7:30)
  var toClock = function (min) { if (!Number.isFinite(min)) return ''; var t = Math.round(min * 60); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  var fromClock = function (v) {
    v = String(v || '').trim().replace(',', '.'); if (!v) return '';
    var m = /^(\d{1,2}):([0-5]\d)$/.exec(v); if (m) return Math.round((+m[1] + +m[2] / 60) * 1000) / 1000;
    return /^\d{1,2}$/.test(v) ? +v : NaN;
  };
  var statClock = function (label, value) {
    return '<div class="stats-session-metric"><small>' + label + '</small><b>' + (Number.isFinite(value) ? toClock(value) : '—') + '</b></div>';
  };
  var statNumber = function (value) {
    return Number.isFinite(value) ? value.toLocaleString('ro-RO', { maximumFractionDigits: 2 }) : '—';
  };
  var statMetric = function (label, value, unit) {
    return '<div class="stats-session-metric"><small>' + label + '</small><b>' + statNumber(value) + (Number.isFinite(value) ? unit : '') + '</b></div>';
  };
  var statGroup = function (title, cells, n) {
    return '<section class="stats-group"><h4>' + title + '</h4><div class="stats-group-cells" style="--n:' + n + '">' + cells + '</div></section>';
  };
  var statMonth = function (month) {
    var parts = month.split('-');
    return MONTHS[Number(parts[1]) - 1].charAt(0).toUpperCase() + MONTHS[Number(parts[1]) - 1].slice(1) + ' ' + parts[0];
  };
  var STAT_YEAR = '';
  VIEWS.statistici = function () {
    return api('statistics').then(function (r) { MS = r; drawStatistics(); });
  };
  function drawStatistics() {
    var allMonths = MS.months || [];
    var years = allMonths.map(function (m) { return m.month.slice(0, 4); }).filter(function (year, i, list) { return list.indexOf(year) === i; }).sort();
    if (years.indexOf(STAT_YEAR) < 0) STAT_YEAR = years[years.length - 1] || '';
    var months = allMonths.filter(function (m) { return !STAT_YEAR || m.month.slice(0, 4) === STAT_YEAR; });
    var entries = (MS.entries || []).filter(function (e) { return !STAT_YEAR || e.date.slice(0, 4) === STAT_YEAR; }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    var latest = months[months.length - 1];
    var monthCards = months.slice().reverse().map(function (m) {
      var isLatest = latest && m.month === latest.month;
      var stats = [
        ['Participanți', m.participants], ['Invitați', m.guests], ['Pregătite', m.preparedSpeeches],
        ['Improvizate', m.improvisedSpeeches], ['Calitate', m.quality, '/10'], ['Durată medie', m.duration, ' min'],
      ];
      var prev = allMonths[allMonths.indexOf(m) - 1];
      var pc = prev && +prev.participants ? (m.participants - prev.participants) / prev.participants * 100 : null;
      var change = pc != null && Number.isFinite(pc)
        ? '<span class="pill ' + (pc > 0 ? 'good' : pc < 0 ? 'bad' : '') + '">' + (pc > 0 ? '+' : '') + statNumber(pc) + '% participanți</span>'
        : '<span class="pill">Prima lună cu date</span>';
      return '<article class="stats-month-card' + (isLatest ? ' latest' : '') + '"><header class="stats-month-head"><div><h3>' + esc(statMonth(m.month)) + '</h3><p class="muted small">Medii pe ședință</p></div>' + change + '</header>' +
        '<div class="stats-month-metrics">' + stats.map(function (x) { return '<div class="stats-month-metric"><small>' + x[0] + '</small><b>' + statNumber(x[1]) + (x[2] && x[1] != null && x[1] !== '' ? '<span class="unit">' + x[2] + '</span>' : '') + '</b></div>'; }).join('') + '</div>' +
        '<div class="stats-month-note">' + (m.observation || officer()
          ? '<button class="stats-comment-btn" data-stat-note="' + esc(m.month) + '" aria-label="' + (m.observation ? 'Vezi' : 'Adaugă') + ' observația din ' + esc(statMonth(m.month)) + '">' + svg('comment') + '<span>' + (m.observation ? 'Vezi observația' : 'Adaugă observație') + '</span></button>'
          : '<span class="stats-comment-empty">' + svg('comment') + 'Fără observație</span>') + '</div></article>';
    }).join('');
    var groupedEntries = {};
    entries.forEach(function (e) { (groupedEntries[e.date.slice(0, 7)] = groupedEntries[e.date.slice(0, 7)] || []).push(e); });
    var historyMonths = Object.keys(groupedEntries).sort().reverse();
    var history = historyMonths.map(function (month, i) {
      var group = groupedEntries[month];
      var sessions = group.map(function (e) {
        return '<article class="stats-session"><header class="stats-session-head"><h3>' + esc(fmtDate(e.date, true)) + '</h3>' +
          (officer() ? '<button class="btn btn-ghost btn-xs" data-stat-edit="' + esc(e.date) + '">Editează</button>' : '') + '</header>' +
          '<div class="stats-groups">' +
          statGroup('Discursuri', statMetric('Pregătite', e.preparedSpeeches, '') + statMetric('Improvizate', e.improvisedSpeeches, '') + statMetric('Total', e.speeches, ''), 3) +
          statGroup('Timp', statMetric('Ședința', e.duration, ' min') + statClock('Pregătite · medie', e.readyAvg) + statClock('Improvizate · medie', e.improvAvg), 3) +
          statGroup('Oameni', statMetric('Participanți', e.participants, '') + statMetric('Invitați', e.guests, ''), 2) +
          statGroup('Scoruri', statMetric('Energie', e.energy, '/10') + statMetric('Implicare', e.engagement, '/10') + statMetric('Calitate', e.quality, '/10'), 3) + '</div>' +
          '<div class="stats-session-note">' + (e.notes || officer()
            ? '<button class="stats-comment-btn" data-stat-comment="' + esc(e.date) + '" aria-label="' + (e.notes ? 'Vezi' : 'Adaugă') + ' observația din ' + esc(fmtDate(e.date, true)) + '">' + svg('comment') + '<span>' + (e.notes ? 'Vezi observația' : 'Adaugă observație') + '</span></button>'
            : '<span class="stats-comment-empty">' + svg('comment') + 'Fără observație</span>') + '</div></article>';
      }).join('');
      return '<details class="stats-history"' + (i === 0 ? ' open' : '') + '><summary><span><b>' + esc(statMonth(month)) + '</b><small>' + group.length + (group.length === 1 ? ' ședință' : ' ședințe') + '</small></span></summary>' +
        '<div class="stats-history-list">' + sessions + '</div></details>';
    }).join('');
    var yearPicker = years.length > 1 ? '<label class="stats-year-picker"><span>An</span><select class="in in-sm" id="stat-year">' + years.slice().reverse().map(function (year) {
      return '<option value="' + esc(year) + '"' + (year === STAT_YEAR ? ' selected' : '') + '>' + esc(year) + '</option>';
    }).join('') + '</select></label>' : '';
    view.innerHTML = '<div class="stack stats-page"><section class="card stats-intro"><div class="stats-intro-head"><div><h2>Statistici ședințe</h2>' +
      '<p class="muted">Urmărește participarea și evoluția ședințelor. Rezumatele se calculează automat din datele fiecărei ședințe.</p></div>' +
      '<div class="stats-actions">' + yearPicker + (officer() ? '<button class="btn btn-gold" id="stat-add">+ Completează statistica</button>' : '') + '</div></div>' +
      (latest ? '<p class="muted small stats-latest">Medii pe ședință · <span>' + esc(statMonth(latest.month)) + '</span></p><div class="kpis kpis4 stats-kpis">' + kpi('Participanți / ședință', statNumber(latest.participants)) +
        kpi('Invitați / ședință', statNumber(latest.guests)) +
        kpi('Pregătite / ședință', statNumber(latest.preparedSpeeches)) +
        kpi('Improvizate / ședință', statNumber(latest.improvisedSpeeches)) +
        kpi('Durata medie a ședinței', statNumber(latest.duration) + '<span class="unit"> min</span>') + '</div>' : '') + '</section>' +
      '<section class="card"><div class="stats-section-head"><div><h2>Evoluție lunară</h2><p class="muted small">Medii pe ședință în fiecare lună. Procentul arată cum s-a schimbat numărul de participanți față de luna dinainte.</p></div></div>' +
      (monthCards ? '<div class="stats-month-grid">' + monthCards + '</div>' : '<div class="empty">Nu există încă statistici lunare.</div>') + '</section>' +
      '<section class="card"><div class="stats-section-head"><div><h2>Istoric pe ședințe</h2><p class="muted small">Selectează o lună pentru a vedea înregistrările.</p></div></div>' +
      (history || '<div class="empty">Nu există încă statistici pentru ședințe.</div>') + '</section></div>';
    if ($('stat-year')) $('stat-year').onchange = function () { STAT_YEAR = this.value; drawStatistics(); };
    if ($('stat-add')) $('stat-add').onclick = function () {
      // the latest Wednesday (meeting day), today included
      var dd = new Date(todayYmd() + 'T12:00'); dd.setDate(dd.getDate() - ((dd.getDay() + 4) % 7));
      var date = dd.toLocaleDateString('en-CA'), existing = entries.filter(function (e) { return e.date === date; })[0];
      editStatistics(existing || { date: date });
    };
    view.querySelectorAll('[data-stat-edit]').forEach(function (b) {
      b.onclick = function () { editStatistics(MS.entries.filter(function (e) { return e.date === b.dataset.statEdit; })[0]); };
    });
    view.querySelectorAll('[data-stat-note]').forEach(function (b) {
      b.onclick = function () {
        var m = MS.months.filter(function (x) { return x.month === b.dataset.statNote; })[0];
        showMonthlyObservation(m);
      };
    });
    view.querySelectorAll('[data-stat-comment]').forEach(function (b) {
      b.onclick = function () {
        var entry = MS.entries.filter(function (x) { return x.date === b.dataset.statComment; })[0];
        showMeetingObservation(entry);
      };
    });
  }
  function showMonthlyObservation(month) {
    if (!month) return;
    modal('Observație · ' + statMonth(month.month), '<div class="stack"><div class="stats-comment-content">' +
      (month.observation ? esc(month.observation) : '<span class="muted">Nu a fost adăugată nicio observație.</span>') + '</div>' +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Închide</button>' +
      (officer() ? '<button type="button" class="btn btn-gold" id="stat-edit-month-note">Editează</button>' : '') + '</div></div>', function () {
      if ($('stat-edit-month-note')) $('stat-edit-month-note').onclick = function () { closeModal(); editMonthlyObservation(month); };
    });
  }
  function showMeetingObservation(entry) {
    if (!entry) return;
    modal('Observație · ' + fmtDate(entry.date, true), '<div class="stack"><div class="stats-comment-content">' +
      (entry.notes ? esc(entry.notes) : '<span class="muted">Nu a fost adăugată nicio observație.</span>') + '</div>' +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Închide</button>' +
      (officer() ? '<button type="button" class="btn btn-gold" id="stat-edit-meeting-note">Editează</button>' : '') + '</div></div>', function () {
      if ($('stat-edit-meeting-note')) $('stat-edit-meeting-note').onclick = function () { closeModal(); editMeetingObservation(entry); };
    });
  }
  function editMeetingObservation(entry) {
    modal('Editează observația · ' + fmtDate(entry.date, true), '<form class="stack" id="stat-meeting-note-form">' +
      '<label class="lbl">Observație<textarea class="in" name="notes" rows="5" maxlength="1200">' + esc(entry.notes || '') + '</textarea></label>' +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></div></form>', function () {
      $('stat-meeting-note-form').onsubmit = function (e) {
        e.preventDefault();
        var updated = Object.assign({}, entry, { notes: new FormData(this).get('notes') });
        api('statistics-save', { entry: updated }).then(function (r) {
          MS = r; closeModal(); drawStatistics(); toast('Observația a fost salvată.');
        }).catch(fail);
      };
    });
  }
  function editStatistics(entry) {
    if (!entry) return;
    var editing = MS.entries.some(function (e) { return e.date === entry.date; });
    var legacySpeeches = Number.isFinite(entry.speeches) && !Number.isFinite(entry.preparedSpeeches) && !Number.isFinite(entry.improvisedSpeeches);
    var fields = STAT_FIELDS.map(function (x) {
      var value = entry[x[0]] == null ? '' : entry[x[0]];
      if (x[4] === 'clock') return '<label class="lbl">' + x[1] + '<input class="in" type="text" name="' + x[0] + '" placeholder="7:30" pattern="\\d{1,2}(:[0-5]\\d)?" title="minute:secunde, de exemplu 7:30" value="' + esc(toClock(value)) + '" /></label>';
      return '<label class="lbl">' + x[1] + '<input class="in" type="number" name="' + x[0] + '" min="' + x[2] + '" max="' + x[3] + '" step="' + x[4] + '" value="' + esc(value) + '"' +
        (x[5] && !editing ? ' required' : '') + ' /></label>';
    }).join('');
    modal(editing ? 'Statistica ședinței' : 'Adaugă statisticile ședinței', '<form class="stack" id="stat-entry-form">' +
      '<label class="lbl">Data ședinței<input class="in" type="date" name="date" required value="' + esc(entry.date || todayYmd()) + '"' + (editing ? ' readonly' : '') + ' /></label>' +
      (legacySpeeches ? '<p class="muted small">Istoricul are doar totalul de ' + statNumber(entry.speeches) + ' discursuri, fără împărțire pe categorii. Dacă îl cunoști, completează ambele câmpuri; altfel totalul existent rămâne păstrat.</p>' : '') +
      '<div class="stat-draft"><button type="button" class="btn btn-ghost btn-sm" id="stat-draft">Preia din rapoarte</button><span class="muted small" id="stat-draft-note">Cronometrorul, agenda și prezența de la secretar.</span></div>' +
      '<div class="grid g2">' + fields + '</div><label class="lbl">Observații<textarea class="in" name="notes" rows="3" maxlength="1200">' + esc(entry.notes || '') + '</textarea></label>' +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></div></form>', function () {
      // The figures from the timer's report, the agenda and the attendance; a new entry gets them in its empty
      // fields at once, the button overwrites. Either way they are checked before saving.
      var form = $('stat-entry-form');
      var draft = function (overwrite) {
        var d = form.elements.date.value; if (!d) return;
        api('statistics-draft', undefined, '&date=' + d).then(function (r) {
          var n = 0;
          Object.keys(r.values || {}).forEach(function (key) {
            var inp = form.elements[key], v = r.values[key], x = STAT_FIELDS.filter(function (y) { return y[0] === key; })[0];
            if (!inp || v == null || (!overwrite && inp.value !== '')) return;
            inp.value = x && x[4] === 'clock' ? toClock(v) : String(v); n++;
          });
          $('stat-draft-note').textContent = !r.from.length ? 'Nu există încă rapoarte pentru această ședință.'
            : (n ? 'Preluat din ' : 'Nimic de completat din ') + r.from.join(', ') + (n ? '. Verifică înainte să salvezi.' : '.');
        }).catch(fail);
      };
      $('stat-draft').onclick = function () { draft(true); };
      if (!editing) { draft(false); form.elements.date.addEventListener('change', function () { draft(false); }); }
      form.onsubmit = function (e) {
        e.preventDefault();
        var f = new FormData(this), value = { date: f.get('date'), notes: f.get('notes'), speeches: entry.speeches };
        var bad = '';
        STAT_FIELDS.forEach(function (x) {
          value[x[0]] = f.get(x[0]);
          if (x[4] === 'clock') { var c = fromClock(value[x[0]]); if (Number.isNaN(c) || c > x[3]) bad = x[1]; value[x[0]] = c; }
        });
        if (bad) return toast('Scrie durata ca minute:secunde, de exemplu 7:30.', true);
        api('statistics-save', { entry: value }).then(function (r) {
          MS = r; closeModal(); drawStatistics(); toast('Statisticile au fost salvate.');
        }).catch(fail);
      };
    });
  }
  function editMonthlyObservation(month) {
    if (!month) return;
    modal('Observația principală · ' + statMonth(month.month), '<form class="stack" id="stat-note-form">' +
      '<label class="lbl">Observație<textarea class="in" name="observation" rows="4" maxlength="1200">' + esc(month.observation || '') + '</textarea></label>' +
      '<div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></div></form>', function () {
      $('stat-note-form').onsubmit = function (e) {
        e.preventDefault();
        api('statistics-note', { month: month.month, observation: new FormData(this).get('observation') }).then(function (r) {
          MS = r; closeModal(); drawStatistics(); toast('Observația lunară a fost salvată.');
        }).catch(fail);
      };
    });
  }

  /* ═════════ Members (officers): import of the club's Excel or CSV list ═════════ */
  var nameKey = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1; }).sort().join(' '); };
  /* ═════════ Membri: VPM manages the club list (profiles, new members, removals); other officers read it ═════════ */
  var MB = null, MBF = { q: '', f: 'toti' };
  /* ═════════ Club: the club's details, the members (everyone), mentoring, and the officers' list tools ═════════ */
  var CL = null, CLQ = '';
  function clubTabs() {
    return [['despre', 'Despre club'], ['membri', 'Membri']].concat(me && me.mentees > 0 ? [['mentorat', 'Mentorat']] : []).concat(officer() ? [['admin', 'Administrare']] : []);
  }
  VIEWS.club = function () {
    var tabs = clubTabs(), sub = location.hash.split('/')[1] || 'despre';
    if (!tabs.some(function (t) { return t[0] === sub; })) sub = 'despre';
    // The tab draws into its own box (view), under the tab bar, so its redraws keep the bar
    MAIN.innerHTML = '<div class="rtabs club-tabs" role="tablist" aria-label="Club">' + tabs.map(function (t) {
      return '<a class="rtab" role="tab" href="#club/' + t[0] + '" aria-selected="' + (t[0] === sub) + '">' + t[1] + '</a>';
    }).join('') + '</div><div class="club-body"></div>';
    view = MAIN.querySelector('.club-body');
    var run = sub === 'admin' ? VIEWS.membri : sub === 'mentorat' ? VIEWS.mentor
      : function () { return api('club').then(function (r) { CL = r; if (sub === 'membri') drawClubMembers(); else drawClubAbout(); }); };
    return run();
  };
  function drawClubAbout() {
    var c = CL.info, d = CL.dcp, offs = CL.officers || {};
    var fact = function (l, v) { return v ? '<div class="cp-fact"><dt>' + l + '</dt><dd>' + v + '</dd></div>' : ''; };
    var years = c.chartered ? Math.floor((Date.parse(todayYmd()) - Date.parse(c.chartered)) / (365.2425 * 864e5)) : 0;
    var offHtml = Object.keys(OFF_LABEL).filter(function (k) { return offs[k]; }).map(function (k) {
      return '<button type="button" class="club-off" data-person="' + esc(offs[k]) + '" data-pos="' + k + '"><span class="avatar" style="width:40px;height:40px;border-radius:50%;overflow:hidden">' + face(offs[k]) + '</span>' +
        '<span><b>' + esc(offs[k]) + '</b><small>' + esc(OFF_LABEL[k]) + '</small></span></button>';
    }).join('');
    // One compact card: when and where first, then the figures as tiles (the club's six, then the three counts)
    var tile = function (l, v, wide) { return v === '' || v == null ? '' : '<div class="club-tile' + (wide ? ' wide' : '') + '"><small>' + l + '</small><b>' + v + '</b></div>'; };
    var place = String(c.place || ''), addr = c.address || '';
    if (!addr && place.indexOf(', ') > 0) { var parts = place.split(', '); place = parts.slice(0, 2).join(', '); addr = parts.slice(2).join(', '); }
    var meet = '<div class="club-meet">' +
      '<div class="club-mt"><span class="club-ic">' + svg('clock') + '</span><span><small>Ședințe</small><b>' + esc(c.meets) + '</b><em>în fiecare săptămână</em></span></div>' +
      '<a class="club-mt" href="' + esc(c.map || '#') + '" target="_blank" rel="noopener"><span class="club-ic">' + svg('pin') + '</span><span><small>Locație</small><b>' + esc(place) + '</b><em>' + esc(addr) + '</em></span><span class="club-go" aria-hidden="true">↗</span></a></div>';
    view.innerHTML = '<div class="grid g2 club-about">' +
      '<section class="card" style="grid-column:1/-1"><h2>' + esc(c.name) + '</h2><p class="muted small" style="margin:-4px 0 14px">' + (years ? years + ' de ani de la fondare' : 'Clubul nostru') + '</p>' + meet +
        '<div class="club-tiles">' + tile('Nr. club', esc(c.number)) + tile('District', esc(c.district)) + tile('Divizia', esc(c.division)) + tile('Aria', esc(c.area)) + tile('Regiunea', esc(c.region)) +
        tile('Fondat', c.chartered ? esc(c.chartered.split('-').reverse().join('.')) : '') + tile('Membri', d ? d.toDate : CL.members.length, true) + (d ? tile('DCP', d.met + '/10', true) + tile('Creștere', (d.net >= 0 ? '+' : '') + d.net, true) : '') + '</div></section>' +
      '<section class="card" style="grid-column:1/-1"><h2>Comitetul executiv</h2><div class="club-offs">' + (offHtml || '<div class="empty">Ofițerii nu sunt încă setați.</div>') + '</div></section>' +
      '<section class="card" style="grid-column:1/-1"><h2>Linkuri</h2><div class="row" style="flex-wrap:wrap;gap:8px">' + (c.links || []).map(function (l) { return '<a class="btn btn-ghost btn-sm" href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + ' ↗</a>'; }).join('') + '</div></section>' +
      '</div>';
  }
  // Filters shared by Club > Membri and Administrare: group, path, level, sort, search
  var CLF = { q: '', g: 'toti', path: '', lvl: '', sort: 'nume' };
  var MEM_SORT = [['nume', 'Nume'], ['roluri', 'Cele mai multe roluri'], ['discursuri', 'Cele mai multe discursuri'], ['vechi', 'Cei mai vechi membri'], ['noi', 'Cei mai noi membri']];
  // The path a member is on now: the Club list sends it, the officers' list has all their paths
  function memberPath(m) {
    if (m.path !== undefined) return m.path;
    var ps = (m.pathways && m.pathways.paths) || [];
    var c = ps.filter(function (x) { return x.current && x.completed < 5; })[0] || ps.filter(function (x) { return x.completed < 5; })[0] || ps[0];
    return c ? { name: c.name, level: c.completed || 0 } : null;
  }
  function memRefine(list, F) {
    var out = list.filter(function (m) {
      var p = memberPath(m);
      if (F.path && !(p && p.name === F.path)) return false;
      if (F.lvl !== '' && !(p && String(p.level) === F.lvl)) return false;
      return true;
    });
    var since = function (m) { return m.memberSince || m.joined || '9999'; };
    var by = { nume: function (x, y) { return x.name.localeCompare(y.name, 'ro'); }, roluri: function (x, y) { return y.roles - x.roles; }, discursuri: function (x, y) { return y.speeches - x.speeches; },
      vechi: function (x, y) { return since(x) < since(y) ? -1 : since(x) > since(y) ? 1 : 0; }, noi: function (x, y) { return since(x) < since(y) ? 1 : since(x) > since(y) ? -1 : 0; } }[F.sort] || null;
    return by ? out.sort(by) : out;
  }
  // The path / level / sort selects (data-ff="path|lvl|sort"); the paths are the ones in the list
  function memSelects(list, F) {
    var paths = list.map(memberPath).filter(Boolean).map(function (p) { return p.name; }).filter(function (n, i, a) { return a.indexOf(n) === i; }).sort();
    var sel = function (key, label, opts) { return '<label class="mem-f"><span class="muted small">' + label + '</span><select class="in in-sm" data-ff="' + key + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(F[key]) === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; };
    // Membership dates are personal data, only officers get them: without them there is nothing to sort by age
    var sorts = officer() ? MEM_SORT : MEM_SORT.filter(function (o) { return o[0] !== 'vechi' && o[0] !== 'noi'; });
    return '<div class="mem-filters">' + sel('path', 'Path', [['', 'Toate']].concat(paths.map(function (n) { return [n, n]; }))) +
      sel('lvl', 'Nivel', [['', 'Toate'], ['0', 'nivelul 1 în curs'], ['1', 'nivelul 1'], ['2', 'nivelul 2'], ['3', 'nivelul 3'], ['4', 'nivelul 4'], ['5', 'nivelul 5']]) +
      sel('sort', 'Ordine', sorts) + '</div>';
  }
  function wireSelects(F, redraw) { view.querySelectorAll('[data-ff]').forEach(function (x) { x.onchange = function () { F[x.dataset.ff] = x.value; redraw(); }; }); }
  var CLUB_GROUPS = [
    ['toti', 'Toți', function () { return true; }],
    ['ofiteri', 'Ofițeri', function (m) { return !!m.pos; }],
    ['noi', 'Noi (6 luni)', function (m) { return m.memberSince && daysTo(m.memberSince) > -183; }],
    ['farapath', 'Fără Pathways', function (m) { return !m.path; }],
    ['faramentor', 'Fără mentor', function (m) { return !m.mentor; }],
  ];
  function drawClubMembers() {
    var q = nk(CLF.q), g = CLUB_GROUPS.filter(function (x) { return x[0] === CLF.g; })[0] || CLUB_GROUPS[0];
    var L = memRefine(CL.members.filter(g[2]).filter(function (m) { return !q || nk(m.name + ' ' + (m.path ? m.path.name : '') + ' ' + (OFF_LABEL[m.pos] || '') + ' ' + (m.customerId || '')).indexOf(q) >= 0; }), CLF);
    var cnt = function (f) { return CL.members.filter(f).length; };
    var card = function (m) {
      var p = m.path;
      return '<button type="button" class="club-m" data-person="' + esc(m.name) + '"' + (m.pos ? ' data-pos="' + m.pos + '"' : '') + '><span class="avatar" style="width:52px;height:52px;border-radius:50%;overflow:hidden;flex-shrink:0">' + face(m.name) + '</span>' +
        '<span class="club-mi"><span class="club-mn"><b>' + esc(m.name) + '</b>' + (m.pos ? '<span class="club-pos" title="' + esc(OFF_LABEL[m.pos]) + '">' + esc((RS.POS_SHORT && RS.POS_SHORT[m.pos]) || OFF_LABEL[m.pos]) + '</span>' : '') + '</span>' +
        '<small class="club-path">' + (p ? esc(p.name) + ' · ' + (p.level ? 'Nivel ' + p.level : 'Nivel 1 în curs') : '<span class="muted">Pathways necompletat</span>') + '</small>' +
        '<small>' + m.roles + (m.roles === 1 ? ' rol' : ' roluri') + ' · ' + m.speeches + (m.speeches === 1 ? ' discurs' : ' discursuri') + '</small>' +
        '<small class="muted">' + (m.memberSince ? 'din ' + esc(fmtMonth(m.memberSince)) : 'membru') + (m.customerId ? ' · ID <b class="cid">' + esc(m.customerId) + '</b>' : '') + '</small></span></button>';
    };
    view.innerHTML = '<section class="card"><div class="row club-mhead"><h2 style="margin:0">Membri <span class="muted">' + (L.length === CL.members.length ? CL.members.length : L.length + ' din ' + CL.members.length) + '</span></h2>' +
      '<input class="in in-sm" type="search" id="club-q" placeholder="Caută un nume sau un path" aria-label="Caută un membru" value="' + esc(CLF.q) + '" /></div>' +
      '<div class="rtabs" role="tablist" aria-label="Filtre">' + CLUB_GROUPS.filter(function (f) { return f[0] !== 'noi' || CL.personal; }).map(function (f) {
        return '<button class="rtab" role="tab" aria-selected="' + (f[0] === CLF.g) + '" data-cg="' + f[0] + '">' + f[1] + (f[0] === 'toti' ? '' : ' · ' + cnt(f[2])) + '</button>';
      }).join('') + '</div>' + memSelects(CL.members, CLF) +
      '<div class="club-grid">' + (L.map(card).join('') || '<div class="empty">Niciun membru nu se potrivește.</div>') + '</div></section>';
    var inp = $('club-q');
    inp.oninput = function () { CLF.q = this.value; var pos = this.selectionStart; drawClubMembers(); var n = $('club-q'); n.focus(); n.setSelectionRange(pos, pos); };
    view.querySelectorAll('[data-cg]').forEach(function (b) { b.onclick = function () { CLF.g = b.dataset.cg; drawClubMembers(); }; });
    wireSelects(CLF, drawClubMembers);
  }
  VIEWS.membri = function () { return api('members').then(function (r) { MB = r; drawMembers(); }); };
  var daysTo = function (ymd) { return ymd ? Math.round((Date.parse(ymd + 'T12:00:00') - Date.parse(todayYmd() + 'T12:00:00')) / 86400000) : null; };
  var MB_FILTERS = [
    ['toti', 'Toți', function () { return true; }],
    ['noi', 'Noi (6 luni)', function (m) { var d = m.joined || m.memberSince; return d && daysTo(d) > -183; }],
    ['cotizatie', 'Cotizație de plătit', function (m) { var d = daysTo(m.paidUntil); return d !== null && d <= 30; }],
    ['mentor', 'Fără mentor', function (m) { return !m.mentor; }],
    ['inactivi', 'Fără rol în 60 de zile', function (m) { return !m.nextRole && (!m.lastRole || daysTo(m.lastRole) < -60); }],
    ['email', 'Fără email', function (m) { return MB.can && !(m.emails || []).length; }],
  ];
  function duesPill(m) {
    var d = daysTo(m.paidUntil);
    if (d === null) return '<span class="pill">cotizație necunoscută</span>';
    return d < 0 ? '<span class="pill bad">expirată din ' + esc(fmtShort(m.paidUntil)) + '</span>' : d <= 30 ? '<span class="pill gold">până la ' + esc(fmtShort(m.paidUntil)) + '</span>' : '<span class="pill good">plătită</span>';
  }
  function pathLine(m) {
    var p = (m.pathways && m.pathways.paths) || [];
    return p.length ? p.map(function (x) { return x.name + (x.completed ? ' L' + x.completed : ''); }).join(', ') : '';
  }
  function drawMembers() {
    var L = MB.members, fl = MB_FILTERS.filter(function (f) { return f[0] === MBF.f; })[0] || MB_FILTERS[0];
    var q = nk(MBF.q);
    if (MBF.sort === undefined) { MBF.path = ''; MBF.lvl = ''; MBF.sort = 'nume'; }
    var list = L.filter(fl[2]).filter(function (m) { return !q || nk(m.name + ' ' + m.fullName + ' ' + (m.emails || []).join(' ') + ' ' + m.mentor + ' ' + m.position + ' ' + (m.customerId || '')).indexOf(q) >= 0; });
    list = memRefine(list, MBF);
    var cnt = function (k) { return L.filter(MB_FILTERS.filter(function (f) { return f[0] === k; })[0][2]).length; };
    var head = '<div class="card ws-head"><div class="row" style="gap:14px"><div class="grow"><h2 style="margin:0;font-size:19px;display:block">Membrii clubului</h2><p class="muted head-sub">' +
      (MB.can ? 'Adaugi membri, le editezi profilul sau îi scoți din listă.' : MB.canPathways ? 'Editezi Pathways pentru membri; celelalte date rămân doar la VPM.' : 'Doar VPM modifică lista. Tu o poți consulta.') + '</p></div>' +
      (MB.can ? '<button class="btn btn-gold btn-sm head-btn" id="mb-new">+ Membru nou</button>' : '') + '</div>' +
      '<div class="kpis kpis4" style="margin-top:14px">' + kpi('Membri', L.length) + kpi('Noi', cnt('noi'), 'în ultimele 6 luni') + kpi('Cotizații de plătit', cnt('cotizatie'), 'expirate sau în 30 de zile') + kpi('Fără mentor', cnt('mentor')) + '</div></div>';
    var bar = '<div class="row" style="gap:10px;margin:14px 0 10px;flex-wrap:wrap"><input class="in" id="mb-q" type="search" placeholder="Caută după nume, email, mentor" value="' + esc(MBF.q) + '" style="flex:1;min-width:200px" />' +
      '<button class="btn btn-ghost btn-sm" id="mb-csv">Export CSV</button></div>' +
      '<div class="rtabs" role="tablist" aria-label="Filtre">' + MB_FILTERS.filter(function (f) { return f[0] !== 'email' || MB.can; }).map(function (f) {
        return '<button class="rtab" role="tab" aria-selected="' + (f[0] === MBF.f) + '" data-mbf="' + f[0] + '">' + f[1] + (f[0] === 'toti' ? '' : ' · ' + cnt(f[0])) + '</button>';
      }).join('') + '</div>' + memSelects(L, MBF) + (list.length !== L.length ? '<p class="muted small" style="margin:0 0 8px">' + list.length + ' din ' + L.length + ' membri</p>' : '');
    var rows = list.length ? list.map(function (m) {
      var sub = [m.customerId ? 'ID ' + m.customerId : '', m.position, m.memberSince ? 'membru din ' + fmtMonth(m.memberSince) : '', pathLine(m), m.mentor ? 'mentor ' + m.mentor : ''].filter(Boolean).join(' · ');
      return '<div class="li mb-row" role="button" tabindex="0" data-mb="' + esc(m.id) + '"><span class="avatar" style="width:38px;height:38px;font-size:13px;border-radius:50%;overflow:hidden;flex-shrink:0">' + face(m.name) + '</span>' +
        '<div class="grow" style="min-width:0"><div class="mb-top"><b class="clip1">' + esc(m.name) + '</b><span class="mb-under">' + duesPill(m) + '</span></div>' +
        '<div class="muted small clip1"><span class="mb-roles">' + m.roles + ' roluri · </span>' + esc(sub || 'profil incomplet') + '</div></div>' +
        '<span class="mb-side muted small" title="roluri făcute">' + m.roles + ' roluri</span><span class="mb-side">' + duesPill(m) + '</span></div>';
    }).join('') : '<div class="empty">' + (L.length ? 'Nimeni nu se potrivește.' : 'Lista e goală. ' + (MB.can ? 'Adaugă primul membru sau importă lista mai jos.' : 'Importă lista mai jos.')) + '</div>';
    view.innerHTML = head + bar + '<section class="card"><div class="list">' + rows + '</div></section>' +
      '<div style="margin-top:16px">' + importHtml() + '</div>';
    $('mb-q').oninput = function () { MBF.q = this.value; var pos = this.selectionStart; drawMembers(); var i = $('mb-q'); i.focus(); i.setSelectionRange(pos, pos); };
    view.querySelectorAll('[data-mbf]').forEach(function (b) { b.onclick = function () { MBF.f = b.dataset.mbf; drawMembers(); }; });
    wireSelects(MBF, drawMembers);
    view.querySelectorAll('[data-mb]').forEach(function (r) {
      var open = function () { memberModal(MB.members.filter(function (m) { return m.id === r.dataset.mb; })[0]); };
      r.onclick = open; r.onkeydown = function (e) { if (e.key === 'Enter') open(); };
    });
    if ($('mb-new')) $('mb-new').onclick = function () { memberModal(null); };
    $('mb-csv').onclick = function () {
      var cols = [['name', 'Nume'], ['position', 'Funcție'], ['memberSince', 'Membru din'], ['paidUntil', 'Cotizație până la'], ['mentor', 'Mentor'], ['birthday', 'Zi de naștere'], ['path', 'Pathways'], ['roles', 'Roluri'], ['speeches', 'Discursuri'], ['lastRole', 'Ultimul rol']];
      if (MB.can) cols.splice(1, 0, ['emails', 'Email']);
      if (MB.seeIds) cols.splice(1, 0, ['customerId', 'Member ID']);
      var qv = function (v) { v = String(v == null ? '' : v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var out = [cols.map(function (c) { return qv(c[1]); }).join(',')].concat(list.map(function (m) { return cols.map(function (c) { return qv(c[0] === 'emails' ? (m.emails || []).join(' ') : c[0] === 'path' ? pathLine(m) : c[0] === 'memberSince' ? fmtMonth(m.memberSince || '') : m[c[0]]); }).join(','); })).join('\r\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + out], { type: 'text/csv;charset=utf-8' })); a.download = 'membri-' + todayYmd() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
    };
    if ($('mx-file')) $('mx-file').onchange = function () { if (this.files[0]) readExcel(this.files[0]); };
  }
  function memberModal(m, after) {
    var redraw = after || drawMembers;
    var can = MB.can, canEditPathways = can || MB.canPathways, isNew = !m, dis = can ? '' : ' disabled', eduDis = canEditPathways ? '' : ' disabled';
    m = m || { name: '', fullName: '', emails: [], position: '', memberSince: todayYmd(), joined: todayYmd(), paidUntil: '', mentor: '', birthday: '', edu: [], notes: '', roles: 0, speeches: 0 };
    var bd = /^(\d{2})\.(\d{2})$/.exec(m.birthday || '') || [];
    var others = MB.members.filter(function (x) { return x.id !== m.id; }).map(function (x) { return x.name; });
    var mentorNames = others.slice();
    if (m.mentor && mentorNames.indexOf(m.mentor) < 0) mentorNames.unshift(m.mentor);
    var eduRow = function (e) {
      return '<div class="row edu-row" style="gap:8px;flex-wrap:nowrap"><select class="in" data-edu="code" style="flex:1"' + eduDis + '><option value="">alege path-ul</option>' + MB.paths.map(function (p) { return '<option value="' + p.code + '"' + (p.code === e.code ? ' selected' : '') + '>' + esc(p.name) + (p.current ? '' : ' (vechi)') + '</option>'; }).join('') + '</select>' +
        '<select class="in" data-edu="lvl" style="width:110px"' + eduDis + '>' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<option value="' + i + '"' + (i === (e.completed || 0) ? ' selected' : '') + '>' + (i ? 'nivel ' + i : 'început') + '</option>'; }).join('') + '</select>' +
        (canEditPathways ? '<button type="button" class="btn btn-ghost btn-xs ico-btn" data-edu-del aria-label="Scoate path-ul">✕</button>' : '') + '</div>';
    };
    var pathwayEntries = can ? (m.edu || []) : (m.pathways && m.pathways.paths || []).map(function (p) { return { code: p.code, completed: p.completed || 0 }; });
    var fromExport = (m.pathways && m.pathways.paths || []).filter(function (p) { return !(m.edu || []).some(function (e) { return e.code === p.code; }); });
    var fullNameField = m.fullName && m.fullName === m.name
      ? '<input type="hidden" name="fullName" value="' + esc(m.fullName) + '" />'
      : '<label class="lbl">Nume în exportul Toastmasters<input class="in" name="fullName" maxlength="80" value="' + esc(m.fullName) + '"' + dis + ' /></label>';
    var stats = isNew ? '' : '<div class="row" style="gap:14px;margin-bottom:6px"><span class="avatar" style="width:56px;height:56px;font-size:18px;border-radius:16px;overflow:hidden">' + face(m.name) + '</span><div class="grow"><b style="font-size:17px">' + esc(m.name) + '</b><div class="row" style="gap:6px;margin-top:4px">' + duesPill(m) + (m.position ? '<span class="pill">' + esc(m.position) + '</span>' : '') + (m.added ? '<span class="pill">adăugat manual</span>' : '') + '</div></div></div>' +
      '<div class="kpis kpis4" style="margin-bottom:6px">' + kpi('Roluri totale', m.roles) + kpi('Discursuri totale', m.speeches) + kpi('Ultimul rol', m.lastRole ? esc(fmtDM(m.lastRole)) : '-') + kpi('Următorul', m.nextRole ? esc(fmtDM(m.nextRole)) : '-') + '</div>' +
      (m.pathways && m.pathways.titles && m.pathways.titles.length ? '<p class="muted small">Titluri: ' + esc(m.pathways.titles.join(', ')) + '</p>' : '');
    modal(isNew ? 'Membru nou' : (can ? 'Profil: ' : canEditPathways ? 'Pathways: ' : '') + m.name, '<form class="stack" id="mb-f">' + stats +
      '<div class="grid g2">' +
      '<div class="grid mb-basic" style="grid-column:1/-1">' +
      '<label class="lbl">Nume<input class="in" name="name" required maxlength="60" value="' + esc(m.name) + '"' + dis + ' /></label>' +
      (can ? '<label class="lbl">Email<input class="in" name="emails" type="text" inputmode="email" value="' + esc((m.emails || []).join(', ')) + '" /></label>' : '') +
      fullNameField +
      (can ? '<label class="lbl">Member ID (PN)<input class="in" name="customerId" maxlength="16" autocomplete="off" spellcheck="false" placeholder="PN-01234567" value="' + esc(m.customerId || '') + '" /></label>' : '') + '</div>' +
      '<label class="lbl">Funcție în club<input class="in" name="position" maxlength="60" value="' + esc(m.position) + '" list="dl-pos"' + dis + ' placeholder="ex. Vice President Membership" /></label>' +
      '<div style="grid-column:1/-1">' + namePicker(mentorNames, { label: 'Mentor', name: 'mentor', value: m.mentor, allowOther: false, allowNone: true, noneLabel: 'Fără mentor', disabled: !can }) + '</div>' +
      '<label class="lbl">Membru din<input class="in" name="memberSince" type="month" value="' + esc(String(m.memberSince || '').slice(0, 7)) + '"' + dis + ' /></label>' +
      '<label class="lbl">Data înscrierii (ultima)<input class="in" name="joined" type="date" value="' + esc(m.joined) + '"' + dis + ' /></label>' +
      '<label class="lbl">Cotizație plătită până la<input class="in" name="paidUntil" type="date" value="' + esc(m.paidUntil) + '"' + dis + ' /></label>' +
      '<div class="lbl">Zi de naștere<div class="row" style="gap:8px;flex-wrap:nowrap"><select class="in" name="bday"' + dis + '><option value="">zi</option>' + Array.from({ length: 31 }, function (_, i) { var v = ('0' + (i + 1)).slice(-2); return '<option' + (v === bd[1] ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>' +
        '<select class="in" name="bmonth"' + dis + '><option value="">luna</option>' + MONTHS.map(function (mn, i) { var v = ('0' + (i + 1)).slice(-2); return '<option value="' + v + '"' + (v === bd[2] ? ' selected' : '') + '>' + mn + '</option>'; }).join('') + '</select></div></div>' +
      '</div>' +
      '<div class="lbl">Pathways' + (fromExport.length ? '<span class="muted small" style="font-weight:400"> · din exportul clubului: ' + esc(fromExport.map(function (p) { return p.name + (p.completed ? ' L' + p.completed : ''); }).join(', ')) + '</span>' : '') +
        '<div class="stack" id="mb-edu" style="gap:8px;margin-top:6px">' + pathwayEntries.map(eduRow).join('') + '</div>' + (canEditPathways ? '<div><button type="button" class="btn btn-ghost btn-xs" id="mb-edu-add">+ Path</button></div>' : '') + '</div>' +
      (can ? '<label class="lbl">Note pentru board<textarea class="in" name="notes" rows="3" maxlength="1000" placeholder="doar ofițerii le văd">' + esc(m.notes) + '</textarea></label>' : '') +
      (isNew ? '<label class="check" style="border:0"><input type="checkbox" name="onboard" checked /><span class="grow">Pornește onboarding-ul: apare la „Membri noi”, cotizație la Trezorier și mentorat la VPE</span></label>' : '') +
      '<datalist id="dl-pos">' + ['President', 'Vice President Education', 'Vice President Membership', 'Vice President Public Relations', 'Secretary', 'Treasurer', 'Sergeant at Arms', 'Immediate Past President'].map(function (n) { return '<option value="' + n + '">'; }).join('') + '</datalist>' +
      '<div class="row" style="justify-content:space-between">' + (can && !isNew ? '<button type="button" class="btn btn-danger" id="mb-del">Scoate din club</button>' : '<span></span>') +
      '<span class="row"><button type="button" class="btn btn-ghost" data-close>' + (can || canEditPathways ? 'Anulează' : 'Închide') + '</button>' + (can || canEditPathways ? '<button class="btn btn-gold">' + (isNew ? 'Adaugă membrul' : 'Salvează') + '</button>' : '') + '</span></div></form>', function (el) {
      var box = el.querySelector('#mb-edu');
      wirePicker(el);
      var bindDel = function () { box.querySelectorAll('[data-edu-del]').forEach(function (b) { b.onclick = function () { b.parentNode.remove(); }; }); };
      bindDel();
      if (el.querySelector('#mb-edu-add')) el.querySelector('#mb-edu-add').onclick = function () { box.insertAdjacentHTML('beforeend', eduRow({ code: '', completed: 0 })); bindDel(); };
      if (el.querySelector('#mb-del')) el.querySelector('#mb-del').onclick = function () {
        if (!confirm('Îl scoți pe ' + m.name + ' din lista clubului? Nu se mai poate loga, iar menteii lui rămân fără mentor. Rolurile din agendele vechi rămân.')) return;
        api('member-delete', { id: m.id }).then(function (r) { MB = r; closeModal(); redraw(); toast(r.saved + ' a fost scos din listă.'); }).catch(fail);
      };
      if (!can && !canEditPathways) return;
      el.querySelector('#mb-f').onsubmit = function (e) {
        e.preventDefault();
        var f = new FormData(this), btn = this.querySelector('.btn-gold');
        var edu = [].map.call(box.querySelectorAll('.edu-row'), function (r) { return { code: r.querySelector('[data-edu=code]').value, completed: +r.querySelector('[data-edu=lvl]').value }; }).filter(function (x) { return x.code; });
        if (!can) {
          btn.disabled = true;
          api('member-pathways-save', { id: m.id, edu: edu }).then(function (r) {
            MB = r; closeModal(); redraw(); toast('Pathways pentru ' + r.saved + ' au fost salvate.');
          }).catch(function (er) { btn.disabled = false; fail(er); });
          return;
        }
        var member = { name: f.get('name'), fullName: f.get('fullName'), customerId: String(f.get('customerId') || '').trim().toUpperCase().replace(/^(\d)/, 'PN-$1'), emails: String(f.get('emails') || '').split(/[\s,;]+/).filter(Boolean), position: f.get('position'), mentor: pickedName(this, 'mentor'),
          memberSince: f.get('memberSince') ? f.get('memberSince') + '-01' : '', joined: f.get('joined'), paidUntil: f.get('paidUntil'), birthday: f.get('bday') && f.get('bmonth') ? f.get('bday') + '.' + f.get('bmonth') : '', edu: edu, notes: f.get('notes') };
        var bad = member.emails.filter(function (x) { return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x); });
        if (bad.length) return toast('Email invalid: ' + bad.join(', '), true);
        if (member.customerId && !/^(PN-?)?\d{4,12}$/.test(member.customerId)) return toast('Member ID-ul arată ca PN-12345678.', true);
        btn.disabled = true;
        api('member-save', { id: isNew ? '' : m.id, member: member, onboard: isNew && !!f.get('onboard') }).then(function (r) {
          MB = r; closeModal(); redraw();
          toast((isNew ? r.saved + ' a fost adăugat.' : 'Profilul lui ' + r.saved + ' e salvat.') + (r.effects && r.effects.length ? ' Am adăugat automat: ' + r.effects.join(', ') + '.' : ''));
        }).catch(function (er) { btn.disabled = false; fail(er); });
      };
    });
  }
  function importHtml() {
    return '<div class="grid g2"><div class="card stack"><h2>Importă lista clubului (Excel sau CSV)</h2>' +
      '<p class="muted">Orice ofițer poate importa fișierul Excel sau CSV cu lista de membri (coloanele Nume, Zile naștere, De când este în club, E-mail, Mentor, Cale educațională). Fișierul se citește aici, în browser. <b style="color:var(--text)">Coloana cu telefoane e ignorată și nu ajunge pe server.</b> Emailurile servesc doar la logarea cu cod.</p>' +
      '<input type="file" class="in" id="mx-file" accept=".xlsx,.xls,.csv,text/csv" /><div id="mx-out"></div></div>' +
      '<div class="card stack"><h2>Alte unelte pentru membri</h2><div class="list">' +
      (siteAdmin() ? [['/admin/membri', 'Import din exportul Toastmasters', 'funcții în club, credențiale, plăți']] : []).concat(canBadges() ? [['/admin/ecusoane', 'Ecusoane', 'pentru ședință']] : [], [['/admin/cuvant', 'Cuvântul serii', 'pentru gramatician']]).map(function (x) {
        return '<a class="li" href="' + x[0] + '" style="color:var(--text);text-decoration:none"><div class="grow"><b>' + x[1] + '</b><div class="muted small">' + x[2] + '</div></div>' + svg('ext').replace('<svg', '<svg width="16" height="16"') + '</a>';
      }).join('') + '</div></div></div>';
  }
  function cellDate(v) { if (v instanceof Date && !isNaN(v)) return v; if (typeof v === 'number') return new Date(Math.round((v - 25569) * 86400000)); var s = String(v || '').trim(), iso = /^((?:19|20)\d{2})-(\d{1,2})-(\d{1,2})$/.exec(s); if (iso) return new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3], 12)); var m = /^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?$/.exec(s); if (m) return new Date(Date.UTC(m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : 2000, +m[2] - 1, +m[1], 12)); var y = /^(19|20)\d{2}$/.exec(s); if (y) return new Date(Date.UTC(+y[0], 0, 1, 12)); return null; }
  function csvDelimiter(text) {
    var separators = [',', ';', '\t'], best = ',', max = 0;
    String(text).split(/\r\n|\n|\r/).slice(0, 20).forEach(function (line) {
      var counts = [0, 0, 0], quoted = false;
      for (var i = 0; i < line.length; i++) {
        if (line[i] === '"') { if (quoted && line[i + 1] === '"') i++; else quoted = !quoted; }
        else if (!quoted) { var at = separators.indexOf(line[i]); if (at >= 0) counts[at]++; }
      }
      counts.forEach(function (count, i) { if (count > max) { max = count; best = separators[i]; } });
    });
    return best;
  }
  function parseCsv(text) {
    var rows = [], row = [], field = '', quoted = false;
    text = String(text).replace(/^\uFEFF/, '');
    var delimiter = csvDelimiter(text);
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (quoted) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
        else field += c;
      } else if (c === '"') quoted = true;
      else if (c === delimiter) { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += c;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows;
  }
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
    var loaded = /\.csv$/i.test(file.name)
      ? file.text().then(function (text) { return { _order: ['CSV'], CSV: parseCsv(text) }; })
      : file.arrayBuffer().then(readXlsx);
    loaded.then(function (wb) {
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
        if (!rows) throw new Error('Nu am găsit un tabel cu coloanele Nume și E-mail.');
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
        var existing = (MB && MB.members) || [], byKey = Object.create(null);
        existing.forEach(function (m) { byKey[nameKey(m.name)] = m; if (m.fullName) byKey[nameKey(m.fullName)] = m; });
        var added = 0, updated = 0;
        list.forEach(function (x) {
          var key = nameKey(x.name);
          if (byKey[key]) { updated++; return; }
          added++; byKey[key] = x;
        });
        var noEmail = list.filter(function (x) { return !x.emails.length; }).map(function (x) { return x.name; });
        out.innerHTML = '<div class="stack" style="margin-top:6px"><p><b>' + list.length + '</b> membri în fișier: <b>' + updated + '</b> actualizați, <b>' + added + '</b> noi. Lista finală: ' + (existing.length + added) + ' membri.</p>' +
          (noEmail.length ? '<p class="muted small">Fără email (nu se vor putea loga): ' + esc(noEmail.join(', ')) + '</p>' : '') +
          '<table class="table"><thead><tr><th>Nume</th><th>Email</th><th>Ziua</th><th>Mentor</th></tr></thead><tbody>' + list.slice(0, 60).map(function (x) { return '<tr><td>' + who(x.name) + '</td><td>' + (x.emails.length ? '✓' : '<span class="muted">-</span>') + '</td><td>' + esc(x.birthday) + '</td><td>' + esc(x.mentor) + '</td></tr>'; }).join('') + '</tbody></table>' +
          '<button class="btn btn-gold" id="mx-go">Salvează lista</button></div>';
        $('mx-go').onclick = function () {
          this.disabled = true;
          fetch('/api/dash?action=member-import', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ members: list }) })
            .then(function (x) { return x.json().then(function (j) { if (!x.ok) throw new Error(j.error || 'Eroare ' + x.status); return j; }); })
            .then(function (j) {
              toast('Lista e salvată: ' + j.count + ' membri.'); cache.home = null;
              out.innerHTML = '<p class="pill good">Salvat. Membrii cu email se pot loga acum cu cod.</p>' +
                (j.skippedEmails ? '<p class="muted small">' + j.skippedEmails + (j.skippedEmails === 1 ? ' email nu a fost adăugat' : ' emailuri nu au fost adăugate') + ': membrul avea deja email sau adresa e folosită de alt membru. Emailurile existente se schimbă din profilul membrului (VPM sau admin).</p>' : '');
            })
            .catch(function (e) { fail(e); $('mx-go').disabled = false; });
        };
      }
    }).catch(function (e) { out.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  }

  /* ═════════ Settings (officers) ═════════ */
  /* ── Articole blog (#blog): written and published from here, saved in the site's database ── */
  // Blog admins only (Tudor and the club account). A repo article (content/blog/*.md) changed here is
  // saved over it; deleting one hides it, and it can be brought back.
  var BLOG_CLD = 'https://res.cloudinary.com/dnxcej0q5/image/upload/';
  var blogImg = function (src, w) { return !src ? '' : /^https?:/.test(src) || src.charAt(0) === '/' ? src : BLOG_CLD + 'w_' + w + ',q_auto,f_auto/' + src; };
  var blogDirty = false;
  window.addEventListener('beforeunload', function (e) { if (blogDirty && /^#blog\//.test(location.hash)) { e.preventDefault(); e.returnValue = ''; } });
  /* ═════════ Administrare site (site admins): blog, site statistics, gallery, announcement and breaks ═════════
     Everything saved here shows on the public site within a minute, without a deploy (/api/site, /site.js). */
  function siteTabs() {
    return (blogAdmin() ? [['blog', 'Articole blog']] : []).concat([['statistici', 'Statistici'], ['galerie', 'Galerie'], ['anunt', 'Anunț și program']]);
  }
  function siteShell(sub) {
    MAIN.innerHTML = '<div class="rtabs club-tabs" role="tablist" aria-label="Administrare site">' + siteTabs().map(function (t) {
      return '<a class="rtab" role="tab" href="' + (t[0] === 'blog' ? '#blog' : '#site/' + t[0]) + '" aria-selected="' + (t[0] === sub) + '">' + t[1] + '</a>';
    }).join('') + '</div><div class="club-body sa-body"></div>';
    view = MAIN.querySelector('.club-body');
  }
  var SA = null;   // { config, gallery, upload, cloud } from ?action=site-admin
  VIEWS.site = function () {
    var sub = location.hash.split('/')[1] || 'statistici';
    if (sub === 'blog') { location.replace('#blog'); return Promise.resolve(); }
    if (!siteTabs().some(function (t) { return t[0] === sub; })) sub = 'statistici';
    siteShell(sub);
    if (sub === 'statistici') return siteStats();
    return api('site-admin').then(function (r) { SA = r; if (sub === 'galerie') drawGallery(); else drawSiteConfig(); });
  };
  var nf = function (n) { return Number(n || 0).toLocaleString('ro-RO'); };

  // ── Statistici: the site's visits, sources and the sign-up form (/api/admin?action=stats) ──
  var ST = { days: 30, data: null };
  try { ST.days = Number(localStorage.getItem('tm-stats-days')) || 30; } catch (e) {}
  var ST_PAGES = { '/': 'Acasă', '/despre-noi': 'Despre noi', '/galerie': 'Galerie', '/blog': 'Blog', '/contact': 'Contact', '/cookies': 'Cookies', '/links': 'Linkuri (bio)' };
  var ST_CLICKS = { whatsapp: 'WhatsApp', facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', tiktok: 'TikTok', youtube: 'YouTube', maps: 'Google Maps', uber: 'Uber', bolt: 'Bolt', 'toastmasters.org': 'toastmasters.org', alt: 'Alte site-uri' };
  var ST_LINKS = { invitat: 'Vino ca invitat', whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', harta: 'Card „Unde ne găsești”', 'harta-mini': 'Harta mică', galerie: 'Galerie', site: 'Site-ul clubului', logo: 'Logo' };
  var stDay = function (iso, o) { return new Date(iso + 'T12:00:00').toLocaleDateString('ro-RO', o || { day: 'numeric', month: 'short' }); };
  var stCountry = (function () { var dn = null; try { dn = new Intl.DisplayNames(['ro'], { type: 'region' }); } catch (e) {} return function (c) { if (c === '??') return 'Necunoscută'; try { return dn ? dn.of(c) : c; } catch (e) { return c; } }; })();
  function siteStats() {
    return fetch('/api/admin?action=stats&days=' + ST.days, { credentials: 'same-origin' }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401) throw new Error('Sesiunea de administrare a expirat. Ieși și intră din nou în MyToast.');
        if (!r.ok) throw new Error(j.error || 'Nu s-au putut încărca statisticile.');
        ST.data = j; drawSiteStats();
      });
    });
  }
  function stDelta(now, before) {
    if (before == null) return '';
    if (!before) return '<em class="sa-delta">' + (now ? 'nou față de perioada anterioară' : 'la fel ca înainte') + '</em>';
    var p = Math.round((now - before) / before * 100);
    return '<em class="sa-delta ' + (p > 0 ? 'up' : p < 0 ? 'down' : '') + '">' + (p > 0 ? '▲ +' : p < 0 ? '▼ ' : '') + p + '% față de cele ' + ST.days + ' zile anterioare</em>';
  }
  function stList(title, hint, rows, nameOf) {
    rows = rows || [];
    var max = rows.length ? rows[0][1] : 0;
    return '<section class="card"><h2>' + title + '</h2><p class="muted small sa-hint">' + hint + '</p>' +
      (rows.length ? rows.map(function (r) { return bar(esc(nameOf ? nameOf(r[0]) : r[0]), nf(r[1]), max); }).join('') : '<div class="empty">Încă nu sunt date.</div>') + '</section>';
  }
  function stChart(rows) {
    var W = 720, H = 220, padL = 34, padB = 22, padT = 10, iw = W - padL - 6, ih = H - padT - padB;
    var maxV = Math.max.apply(null, rows.map(function (d) { return d.uv; }).concat([1]));
    var raw = Math.max(1, maxV / 4), mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
    var step = Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag), top = Math.ceil(maxV / step) * step;
    var y = function (v) { return padT + ih - v / top * ih; }, slot = iw / rows.length, bw = Math.max(2, Math.min(22, slot - 2)), out = '';
    for (var t = 0; t <= top; t += step) out += '<line class="sa-grid" x1="' + padL + '" x2="' + W + '" y1="' + y(t) + '" y2="' + y(t) + '"/><text class="sa-tick" x="' + (padL - 6) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + nf(t) + '</text>';
    var every = Math.ceil(rows.length / 7);
    rows.forEach(function (d, i) {
      var cx = padL + slot * i + slot / 2, h = d.uv / top * ih;
      out += '<g><title>' + esc(stDay(d.date, { weekday: 'long', day: 'numeric', month: 'long' }) + ': ' + d.uv + ' vizitatori, ' + d.pv + ' afișări, ' + d.reg + ' înscrieri') + '</title>' +
        '<rect class="sa-hit" x="' + (padL + slot * i) + '" y="' + padT + '" width="' + slot + '" height="' + ih + '"/>' +
        (h > 0 ? '<rect class="sa-bar" x="' + (cx - bw / 2) + '" y="' + (padT + ih - h) + '" width="' + bw + '" height="' + h + '" rx="' + Math.min(3, bw / 2) + '"/>' : '') + '</g>';
      if ((rows.length - 1 - i) % every === 0) out += '<text class="sa-tick" x="' + cx + '" y="' + (H - 5) + '" text-anchor="middle">' + esc(stDay(d.date)) + '</text>';
    });
    return '<svg class="sa-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Vizitatori unici pe zi">' + out + '</svg>';
  }
  function drawSiteStats() {
    var d = ST.data;
    var range = '<div class="row sa-range">' + [7, 30, 90, 180].map(function (n) { return '<button type="button" class="btn btn-sm ' + (n === ST.days ? 'btn-gold' : 'btn-ghost') + '" data-days="' + n + '">' + n + ' zile</button>'; }).join('') + '</div>';
    if (!d.configured) { view.innerHTML = range + '<div class="card"><div class="empty">Baza de date a statisticilor nu e conectată în acest mediu (' + esc(d.env) + ').</div></div>'; return bindStats(); }
    var t = d.totals, p = d.previous, from = new Date(Date.now() - (ST.days - 1) * 864e5);
    var bySes = {};
    (d.registrations || []).forEach(function (r) { var k = r.sedinta || 'Fără dată aleasă'; bySes[k] = (bySes[k] || 0) + 1; });
    view.innerHTML = '<div class="sa-head"><p class="muted small">Ultimele ' + ST.days + ' zile: ' + from.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' }) + ' – azi' + (d.env !== 'production' ? ' · <span class="pill">date de test</span>' : '') + '</p>' + range + '</div>' +
      '<div class="sa-kpis">' +
        '<div class="kpi"><small>Vizitatori unici</small><b>' + nf(t.uv) + '</b>' + stDelta(t.uv, p.uv) + '</div>' +
        '<div class="kpi"><small>Pagini vizualizate</small><b>' + nf(t.pv) + '</b>' + stDelta(t.pv, p.pv) + '</div>' +
        '<div class="kpi"><small>Înscrieri prin formular</small><b>' + nf(t.reg) + '</b>' + stDelta(t.reg, p.reg) + '</div>' +
        '<div class="kpi"><small>Conversații cu Toasty</small><b>' + nf(t.conv) + '</b><em class="sa-delta">' + nf(t.chat) + ' mesaje trimise</em></div></div>' +
      '<section class="card"><h2>Vizitatori unici pe zi</h2><p class="muted small sa-hint">Ține cursorul pe o zi pentru detalii.</p>' + stChart(d.daily) + '</section>' +
      '<div class="sa-lists">' +
        stList('Pagini populare', 'Afișări pe pagină', d.pages, function (x) { return ST_PAGES[x] || (x.indexOf('/blog/') === 0 ? 'Blog: ' + x.slice(6) : x); }) +
        stList('De unde vin vizitatorii', '„Direct” = link tastat, salvat sau din aplicații', d.refs, function (x) { return x === 'direct' ? 'Direct' : x; }) +
        stList('Clicuri spre exterior', 'WhatsApp, rețele sociale, hartă, Uber/Bolt', d.clicks, function (x) { return ST_CLICKS[x] || x; }) +
        stList('Dispozitive', 'Afișări pe tip de dispozitiv', d.devices, function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }) +
        stList('Țări', 'Afișări pe țară (aproximativ)', d.countries, stCountry) +
        stList('Ședințe alese în formular', 'Câte înscrieri are fiecare dată', Object.keys(bySes).map(function (k) { return [k, bySes[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8)) +
        stList('Pagina de linkuri', 'Butoane apăsate pe /links', d.links, function (x) { return ST_LINKS[x] || x; }) +
      '</div>' +
      '<section class="card"><div class="sa-reghead"><div><h2>Răspunsuri din formular</h2><p class="muted small" id="sa-reghint"></p></div>' +
        '<div class="row"><input class="in in-sm" id="sa-regq" type="search" placeholder="Caută nume, email, ședință…" aria-label="Caută în răspunsuri" /><button class="btn btn-ghost btn-sm" type="button" id="sa-csv">Export CSV</button></div></div>' +
        '<div id="sa-regs"></div></section>' +
      '<section class="card"><details><summary class="sa-sum">Date pe zile (tabel)</summary><div class="sa-scroll"><table class="table"><thead><tr><th>Zi</th><th>Vizitatori</th><th>Afișări</th><th>Înscrieri</th><th>Conversații</th><th>Mesaje</th></tr></thead><tbody>' +
        d.daily.slice().reverse().map(function (x) { return '<tr><td>' + esc(stDay(x.date, { weekday: 'short', day: 'numeric', month: 'short' })) + '</td><td class="num">' + nf(x.uv) + '</td><td class="num">' + nf(x.pv) + '</td><td class="num">' + nf(x.reg) + '</td><td class="num">' + nf(x.conv) + '</td><td class="num">' + nf(x.chat) + '</td></tr>'; }).join('') +
      '</tbody></table></div></details></section>' +
      '<p class="muted small">Fără cookie-uri și fără adrese IP: un vizitator e numărat o dată pe zi. Vizitele administratorilor nu se numără. Răspunsurile din formular se șterg automat după 12 luni.</p>';
    drawRegs(); bindStats();
  }
  function drawRegs() {
    var all = ST.data.registrations || [], q = ($('sa-regq').value || '').trim().toLowerCase();
    var list = all.filter(function (r) { return !q || [r.prenume, r.nume, r.email, r.telefon, r.sedinta, r.mesaj].join(' ').toLowerCase().indexOf(q) >= 0; });
    $('sa-reghint').textContent = all.length + ' răspunsuri (ultimele 12 luni)' + (q ? ' · ' + list.length + ' găsite' : '');
    $('sa-regs').innerHTML = list.length ? '<div class="sa-regs">' + list.map(function (r) {
      var when = new Date(r.ts).toLocaleString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      return '<div class="sa-reg"><div class="grow"><b>' + esc([r.prenume, r.nume].filter(Boolean).join(' ')) + '</b><small>' + esc(when) + ' · ședința: ' + esc(r.sedinta || '–') + '</small>' +
        '<span class="sa-contact"><a href="mailto:' + esc(r.email) + '">' + esc(r.email) + '</a>' + (r.telefon ? ' · <a href="tel:' + esc(String(r.telefon).replace(/\s+/g, '')) + '">' + esc(r.telefon) + '</a>' : '') + '</span>' +
        (r.mesaj ? '<p>' + esc(r.mesaj) + '</p>' : '') + '</div><button type="button" class="btn btn-ghost btn-sm" data-regdel="' + esc(r.id) + '" aria-label="Șterge răspunsul">✕</button></div>';
    }).join('') + '</div>' : '<div class="empty">' + (q ? 'Niciun răspuns găsit.' : 'Niciun răspuns încă.') + '</div>';
  }
  function bindStats() {
    view.querySelectorAll('[data-days]').forEach(function (b) {
      b.onclick = function () { ST.days = Number(b.dataset.days); try { localStorage.setItem('tm-stats-days', ST.days); } catch (e) {} siteStats().catch(fail); };
    });
    if (!$('sa-regq')) return;
    $('sa-regq').oninput = drawRegs;
    $('sa-regs').onclick = function (e) {
      var b = e.target.closest('[data-regdel]'); if (!b || !confirm('Ștergi definitiv acest răspuns? Nu poate fi recuperat.')) return;
      fetch('/api/admin?action=delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ id: b.dataset.regdel }) })
        .then(function (r) { if (!r.ok) throw new Error('Nu s-a putut șterge.'); ST.data.registrations = ST.data.registrations.filter(function (x) { return x.id !== b.dataset.regdel; }); drawRegs(); toast('Răspuns șters.'); })
        .catch(fail);
    };
    $('sa-csv').onclick = function () {
      var q = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      var lines = [['Trimis', 'Prenume', 'Nume', 'Email', 'Telefon', 'Ședința dorită', 'Mesaj'].map(q).join(',')].concat((ST.data.registrations || []).map(function (r) {
        return [new Date(r.ts).toLocaleString('ro-RO'), r.prenume, r.nume, r.email, r.telefon, r.sedinta, r.mesaj].map(q).join(',');
      }));
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = 'raspunsuri-formular-' + todayYmd() + '.csv'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    };
  }

  // ── Galerie: the albums of /galerie (photos are Cloudinary ids, like on the page) ──
  var GAL_CAT = 'sedinte';
  var GAL_CATS = [['sedinte', 'Ședințe'], ['concursuri', 'Concursuri'], ['socializare', 'Socializare']];
  var RO_MONTHS_CAP = ['Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie', 'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'];
  function cldImg(src, w, h) {
    if (!src) return '';
    if (/^https?:/.test(src) && src.indexOf('res.cloudinary.com') < 0) return src;
    var t = 'w_' + w + (h ? ',h_' + h + ',c_fill' : '') + ',q_auto,f_auto';
    if (src.indexOf('res.cloudinary.com') >= 0) return src.replace('/upload/', '/upload/' + t + '/');
    return 'https://res.cloudinary.com/' + ((SA && SA.cloud) || 'dnxcej0q5') + '/image/upload/' + t + '/' + src;
  }
  // "25 Noiembrie 2026" <-> 2026-11-25 (the page shows the text as written)
  function galDateIso(txt) {
    var m = /^(\d{1,2})\s+(\S+)\s+(\d{4})$/.exec(String(txt || '').trim());
    var i = m ? RO_MONTHS_CAP.map(function (x) { return x.toLowerCase(); }).indexOf(m[2].toLowerCase()) : -1;
    return i < 0 ? '' : m[3] + '-' + String(i + 1).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
  }
  function galDateText(iso) { var p = String(iso).split('-'); return p.length === 3 ? (+p[2]) + ' ' + RO_MONTHS_CAP[+p[1] - 1] + ' ' + p[0] : ''; }
  // Pasted ids or links, one per line; a Cloudinary link of this account becomes its id
  function galParse(text) {
    return String(text || '').split(/[\n,]+/).map(function (s) {
      s = s.trim(); if (!s) return '';
      var m = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(?:[^/]*[_,][^/]*\/)*(?:v\d+\/)?(.+?)(?:\.(?:jpe?g|png|webp|heic|avif|gif))?$/i.exec(s);
      if (m && m[1] === ((SA && SA.cloud) || 'dnxcej0q5')) return m[2];
      return s;
    }).filter(Boolean);
  }
  function gallerySave(note) {
    return api('site-gallery-save', { gallery: SA.gallery }).then(function (r) { SA.gallery = r.gallery; toast(note || 'Salvat. Apare pe site în cel mult un minut.'); drawGallery(); });
  }
  function drawGallery() {
    var g = SA.gallery, list = g[GAL_CAT] || [];
    var tabs = '<div class="row sa-range">' + GAL_CATS.map(function (c) {
      var n = (g[c[0]] || []).length;
      return '<button type="button" class="btn btn-sm ' + (c[0] === GAL_CAT ? 'btn-gold' : 'btn-ghost') + '" data-gcat="' + c[0] + '">' + c[1] + ' · ' + n + (c[0] === 'socializare' ? ' poze' : '') + '</button>';
    }).join('') + '</div>';
    var head = '<div class="blog-head"><div><h2>Galerie</h2><p class="muted small">Albumele de pe <a href="/galerie" target="_blank" rel="noopener">pagina Galerie</a>. Ce salvezi aici apare pe site în cel mult un minut.</p></div>' +
      (GAL_CAT === 'socializare' ? '<div class="row"><button type="button" class="btn btn-ghost" data-gsync>Sincronizează folderul socializari</button><button type="button" class="btn btn-gold" data-gsoc>Editează pozele</button></div>' : '<button type="button" class="btn btn-gold" data-gnew>+ Album nou</button>') + '</div>';
    var body;
    if (GAL_CAT === 'socializare') {
      var soc = g.socializare || [];
      body = soc.length ? '<div class="sa-thumbs">' + soc.slice(0, 24).map(function (p) { return '<img src="' + esc(cldImg(p.src, 160, 120)) + '" alt="" loading="lazy" />'; }).join('') + '</div>' + (soc.length > 24 ? '<p class="muted small">și încă ' + (soc.length - 24) + '</p>' : '')
        : '<div class="empty">Nicio poză la Socializare.</div>';
    } else {
      body = list.length ? '<div class="blog-list">' + list.map(function (a, i) {
        return '<div class="blog-row sa-album"><span class="blog-thumb"><img src="' + esc(cldImg(a.cover, 160, 120)) + '" alt="" loading="lazy" /></span>' +
          '<span class="blog-main"><b data-no-tr>' + esc(a.title) + '</b><small>' + esc([a.date, a.location, a.photos.length + ' poze'].filter(Boolean).join(' · ')) + '</small>' + (a.pill ? '<span class="blog-tags"><span class="pill gold">' + esc(a.pill) + '</span></span>' : '') + '</span>' +
          '<span class="sa-acts"><button type="button" class="btn btn-ghost btn-sm" data-gup="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="Mută mai sus">↑</button><button type="button" class="btn btn-ghost btn-sm" data-gdown="' + i + '"' + (i < list.length - 1 ? '' : ' disabled') + ' aria-label="Mută mai jos">↓</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-gedit="' + i + '">Editează</button></span></div>';
      }).join('') + '</div>' : '<div class="empty">Niciun album.</div>';
    }
    view.innerHTML = '<div class="card">' + head + tabs + body + '</div>';
    view.onclick = function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.gcat) { GAL_CAT = b.dataset.gcat; return drawGallery(); }
      if (b.dataset.gsync != null) {
        b.disabled = true;
        return api('site-gallery-sync', {}).then(function (r) {
          SA.gallery = r.gallery;
          toast(!r.found ? 'Folderul socializari nu conține imagini.' : r.added ? 'Au fost sincronizate ' + r.added + ' poze.' : 'Pozele sunt deja sincronizate.');
          drawGallery();
        }).catch(function (er) { b.disabled = false; fail(er); });
      }
      var L = SA.gallery[GAL_CAT];
      if (b.dataset.gnew != null) return albumEditor(-1);
      if (b.dataset.gsoc != null) return albumEditor(-1, true);
      if (b.dataset.gedit != null) return albumEditor(+b.dataset.gedit);
      var i = b.dataset.gup != null ? +b.dataset.gup : b.dataset.gdown != null ? +b.dataset.gdown : -1;
      if (i < 0) return;
      var j = b.dataset.gup != null ? i - 1 : i + 1, x = L[i]; L[i] = L[j]; L[j] = x;
      gallerySave('Ordinea a fost salvată.').catch(fail);
    };
  }
  // One album (or the Socializare photos): details, then the photos with cover / background / moment choices
  function albumEditor(idx, social) {
    var cat = GAL_CAT, src = social ? { photos: SA.gallery.socializare } : idx >= 0 ? SA.gallery[cat][idx] : null;
    var a = JSON.parse(JSON.stringify(src || { title: '', date: '', location: 'Timișoara', photos: [] }));
    a.stack = a.stack || [];
    var sed = cat === 'sedinte' && !social;
    var fields = social ? '' :
      '<label class="lbl">Titlu<input class="in" id="ae-title" maxlength="160" value="' + esc(a.title) + '" placeholder="Ședința din 25 Noiembrie 2026" /></label>' +
      '<div class="sa-2"><label class="lbl">Data<input class="in" type="date" id="ae-date" value="' + esc(galDateIso(a.date)) + '" /></label>' +
      '<label class="lbl">Locația<input class="in" id="ae-loc" maxlength="60" value="' + esc(a.location || '') + '" /></label></div>' +
      (cat === 'concursuri' ? '<label class="lbl">Eticheta concursului (opțional)<input class="in" id="ae-pill" maxlength="40" value="' + esc(a.pill || '') + '" placeholder="Concurs Arie" /></label>' : '');
    var up = SA.upload ? '<label class="btn btn-ghost btn-sm sa-up">Încarcă poze<input type="file" id="ae-file" accept="image/*" multiple hidden /></label>' : '';
    modal(social ? 'Socializare' : idx >= 0 ? 'Editează albumul' : 'Album nou',
      '<div class="sa-form">' + fields +
      '<div class="lbl">Adaugă poze <span class="muted">(ID-uri Cloudinary sau linkuri, câte unul pe rând)</span><textarea class="in" id="ae-add" rows="3" placeholder="IMG_9474_v3hg0y"></textarea>' +
        '<div class="row"><button type="button" class="btn btn-ghost btn-sm" id="ae-addbtn">Adaugă</button>' + up + '<span class="muted small" id="ae-upst"></span></div>' +
        (SA.upload ? '' : '<span class="muted small">Încărcarea direct de aici pornește după ce se adaugă cheile Cloudinary în Vercel. Până atunci: încarcă pozele în Cloudinary și lipește aici ID-urile.</span>') + '</div>' +
      '<div class="lbl">Poze <span class="muted" id="ae-count"></span>' + (sed ? '<span class="muted small">★ copertă · ◧ în spatele copertei (max. 2) · ◎ în „Momente recente”</span>' : social ? '' : '<span class="muted small">★ copertă</span>') + '</div>' +
      '<div class="sa-photos" id="ae-photos"></div>' +
      '<div class="row sa-foot">' + (idx >= 0 && !social ? '<button type="button" class="btn btn-ghost btn-sm sa-del" id="ae-del">Șterge albumul</button>' : '<span></span>') +
        '<div class="row"><button type="button" class="btn btn-ghost" data-close>Renunță</button><button type="button" class="btn btn-gold" id="ae-save">Salvează pe site</button></div></div></div>',
      function () {
        var draw = function () {
          $('ae-count').textContent = a.photos.length ? '(' + a.photos.length + ')' : '';
          if (!a.cover && a.photos[0]) a.cover = a.photos[0].src;
          $('ae-photos').innerHTML = a.photos.length ? a.photos.map(function (p, i) {
            var on = function (k) { return k === 'cover' ? a.cover === p.src : k === 'stack' ? a.stack.indexOf(p.src) >= 0 : a.moment === p.src; };
            var btn = function (k, ic, t, dis) { return '<button type="button" data-k="' + k + '" data-i="' + i + '"' + (on(k) ? ' class="on"' : '') + ' title="' + t + '" aria-label="' + t + '"' + (dis ? ' disabled' : '') + '>' + ic + '</button>'; };
            return '<div class="sa-ph"><img src="' + esc(cldImg(p.src, 200, 150)) + '" alt="" loading="lazy" /><div class="sa-phb">' +
              (social ? '' : btn('cover', '★', 'Copertă')) + (sed ? btn('stack', '◧', 'În spatele copertei') + btn('moment', '◎', 'Momente recente') : '') +
              btn('left', '←', 'Mută înainte', !i) + btn('del', '✕', 'Scoate poza') + '</div>' +
              '<input class="in in-sm" data-cap="' + i + '" maxlength="160" placeholder="Descriere (opțional)" value="' + esc(p.caption || '') + '" /></div>';
          }).join('') : '<div class="empty">Nicio poză încă.</div>';
        };
        var add = function (ids) {
          var have = a.photos.map(function (p) { return p.src; });
          ids.forEach(function (s) { if (have.indexOf(s) < 0) { a.photos.push({ src: s, caption: '' }); have.push(s); } });
          draw();
        };
        draw();
        $('ae-addbtn').onclick = function () { add(galParse($('ae-add').value)); $('ae-add').value = ''; };
        if (sed) $('ae-date').onchange = function () {
          var t = $('ae-title').value.trim(), nd = this.value ? galDateText(this.value) : '';
          if (nd && (!t || t === 'Ședința din ' + a.date || t === 'Ședința din ' + (this.dataset.last || ''))) $('ae-title').value = 'Ședința din ' + nd;
          this.dataset.last = nd;
        };
        $('ae-photos').onclick = function (e) {
          var b = e.target.closest('button[data-k]'); if (!b) return;
          var i = +b.dataset.i, p = a.photos[i], k = b.dataset.k;
          if (k === 'cover') a.cover = p.src;
          if (k === 'moment') a.moment = a.moment === p.src ? '' : p.src;
          if (k === 'stack') { var j = a.stack.indexOf(p.src); if (j >= 0) a.stack.splice(j, 1); else { a.stack.push(p.src); if (a.stack.length > 2) a.stack.shift(); } }
          if (k === 'left' && i) a.photos.splice(i - 1, 0, a.photos.splice(i, 1)[0]);
          if (k === 'del') { a.photos.splice(i, 1); if (a.cover === p.src) a.cover = ''; if (a.moment === p.src) a.moment = ''; a.stack = a.stack.filter(function (s) { return s !== p.src; }); }
          draw();
        };
        $('ae-photos').oninput = function (e) { var i = e.target.dataset.cap; if (i != null) a.photos[+i].caption = e.target.value; };
        // Signed upload: the photo goes from the browser straight to Cloudinary, the server only signs the request
        if ($('ae-file')) $('ae-file').onchange = function () {
          var files = Array.prototype.slice.call(this.files || []), ids = [], done = 0;
          this.value = '';
          if (!files.length) return;
          $('ae-upst').textContent = 'Se încarcă 0/' + files.length + '…';
          files.reduce(function (pr, f) {
            return pr.then(function () { return api('site-upload-sign', {}); }).then(function (sg) {
              var fd = new FormData();
              fd.append('file', f); fd.append('api_key', sg.api_key); fd.append('timestamp', sg.timestamp); fd.append('folder', sg.folder); fd.append('signature', sg.signature);
              return fetch(sg.url, { method: 'POST', body: fd }).then(function (r) { return r.json(); }).then(function (j) {
                if (!j.public_id) throw new Error((j.error && j.error.message) || 'Încărcarea a eșuat.');
                ids.push(j.public_id); $('ae-upst').textContent = 'Se încarcă ' + (++done) + '/' + files.length + '…';
              });
            });
          }, Promise.resolve()).then(function () { $('ae-upst').textContent = ''; add(ids); }, function (e) { $('ae-upst').textContent = ''; add(ids); fail(e); });
        };
        if ($('ae-del')) $('ae-del').onclick = function () {
          if (!confirm('Ștergi albumul „' + a.title + '” de pe site? Pozele rămân în Cloudinary.')) return;
          SA.gallery[cat].splice(idx, 1);
          gallerySave('Albumul a fost șters.').then(closeModal).catch(fail);
        };
        $('ae-save').onclick = function () {
          if (social) { SA.gallery.socializare = a.photos; return gallerySave().then(closeModal).catch(fail); }
          a.title = $('ae-title').value.trim(); a.location = $('ae-loc').value.trim();
          if ($('ae-date').value) a.date = galDateText($('ae-date').value);
          if ($('ae-pill')) a.pill = $('ae-pill').value.trim();
          if (!a.title) return toast('Scrie un titlu.', true);
          if (!a.photos.length) return toast('Adaugă cel puțin o poză.', true);
          if (!sed) { delete a.stack; delete a.moment; }
          if (idx >= 0) SA.gallery[cat][idx] = a; else SA.gallery[cat].unshift(a);
          gallerySave().then(closeModal).catch(fail);
        };
      });
  }

  // ── Anunț și program: the announcement card on the public pages and the Wednesdays without a meeting ──
  function drawSiteConfig() {
    var c = JSON.parse(JSON.stringify(SA.config)), a = c.announcement;
    // the next 26 Wednesdays; each can be marked as a break
    var weds = [], d = new Date(todayYmd() + 'T12:00:00');
    while (d.getDay() !== 3) d.setDate(d.getDate() + 1);
    for (var i = 0; i < 26; i++) { weds.push(ymdOf(d)); d.setDate(d.getDate() + 7); }
    var drawWeds = function () {
      var extra = c.noMeeting.filter(function (x) { return weds.indexOf(x) < 0 && x >= todayYmd(); });
      $('sc-weds').innerHTML = weds.concat(extra).map(function (w) {
        var off = c.noMeeting.indexOf(w) >= 0;
        return '<button type="button" class="sa-wed' + (off ? ' off' : '') + '" data-wed="' + w + '" aria-pressed="' + off + '"><b>' + (+w.slice(8)) + ' ' + MONTHS[+w.slice(5, 7) - 1].slice(0, 3) + '</b><small>' + (off ? 'pauză' : w.slice(0, 4)) + '</small></button>';
      }).join('');
    };
    var preview = function () {
      var t = $('sc-text').value.trim(), lk = $('sc-link').value.trim();
      $('sc-count').textContent = t.length + '/220';
      $('sc-prev').innerHTML = t ? '<span>' + esc(t) + (lk ? ' <u>' + esc($('sc-ltext').value.trim() || 'Detalii') + ' →</u>' : '') + '</span>' : '<span class="sa-ph-t">Previzualizare: scrie textul anunțului.</span>';
    };
    view.innerHTML = '<div class="grid g2 sa-cfg">' +
      '<section class="card"><h2>Anunț pe site</h2><p class="muted small sa-hint">Un card mic jos pe toate paginile site-ului, după alegerea cookie-urilor. Vizitatorul îl poate închide.</p>' +
        '<div class="sa-form"><label class="check"><input type="checkbox" id="sc-on"' + (a.on ? ' checked' : '') + ' /> Afișează anunțul pe site</label>' +
        '<label class="lbl">Text <span class="muted" id="sc-count"></span><textarea class="in" id="sc-text" rows="3" maxlength="220" placeholder="Ex.: Ședința festivă de Crăciun e pe 16 decembrie. Invitații sunt bineveniți!">' + esc(a.text) + '</textarea></label>' +
        '<div class="sa-2"><label class="lbl">Link (opțional)<input class="in" id="sc-link" value="' + esc(a.link) + '" placeholder="/contact sau https://…" /></label>' +
        '<label class="lbl">Textul linkului<input class="in" id="sc-ltext" maxlength="40" value="' + esc(a.linkText) + '" placeholder="Detalii" /></label></div>' +
        '<label class="lbl">Afișat până la (inclusiv, opțional)<input class="in" type="date" id="sc-until" value="' + esc(a.until) + '" /></label>' +
        '<div class="sa-prev" id="sc-prev" aria-live="polite"></div>' +
        '<div class="row"><button type="button" class="btn btn-gold" id="sc-save">Salvează anunțul</button>' + (SA.config.updated ? '<span class="muted small">Ultima salvare: ' + esc(new Date(SA.config.updated).toLocaleString('ro-RO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</span>' : '') + '</div></div></section>' +
      '<section class="card"><h2>Miercuri fără ședință</h2><p class="muted small sa-hint">Apasă pe o miercuri ca s-o marchezi ca pauză (vacanțe, sărbători). Se schimbă peste tot: următoarea ședință și calendarul de pe site, formularul de înscriere și MyToast.</p>' +
        '<div class="sa-weds" id="sc-weds"></div><div class="row sa-more"><label class="lbl">Altă miercuri<input class="in in-sm" type="date" id="sc-more" /></label><button type="button" class="btn btn-gold" id="sc-save2">Salvează programul</button></div></section></div>';
    drawWeds(); preview();
    ['sc-text', 'sc-link', 'sc-ltext'].forEach(function (id) { $(id).oninput = preview; });
    $('sc-weds').onclick = function (e) {
      var b = e.target.closest('[data-wed]'); if (!b) return;
      var w = b.dataset.wed, j = c.noMeeting.indexOf(w);
      if (j >= 0) c.noMeeting.splice(j, 1); else c.noMeeting.push(w);
      c.noMeeting.sort(); drawWeds();
    };
    $('sc-more').onchange = function () {
      var v = this.value; if (!v) return;
      if (new Date(v + 'T12:00:00').getDay() !== 3) { toast('Alege o miercuri.', true); return; }
      if (c.noMeeting.indexOf(v) < 0) { c.noMeeting.push(v); c.noMeeting.sort(); }
      this.value = ''; drawWeds();
    };
    var save = function () {
      c.announcement = { on: $('sc-on').checked, text: $('sc-text').value.trim(), link: $('sc-link').value.trim(), linkText: $('sc-ltext').value.trim(), until: $('sc-until').value };
      if (c.announcement.on && !c.announcement.text) return toast('Scrie textul anunțului.', true);
      if (c.announcement.link && !/^(\/|https:\/\/)/.test(c.announcement.link)) return toast('Linkul începe cu / (o pagină a site-ului) sau cu https://', true);
      api('site-config-save', { config: c }).then(function (r) {
        SA.config = r.config; NO_MEETING = r.config.noMeeting.slice();
        if (window.TM_SITE) window.TM_SITE.noMeeting = NO_MEETING;
        toast('Salvat. Apare pe site în cel mult un minut.'); drawSiteConfig();
      }).catch(fail);
    };
    $('sc-save').onclick = save; $('sc-save2').onclick = save;
  }

  VIEWS.blog = function () {
    blogDirty = false;
    var slug = decodeURIComponent(location.hash.split('/')[1] || '');
    if (slug) return blogEditor(slug === 'nou' ? '' : slug);
    // For the site admins the list is the first tab of Administrare site
    if (siteAdmin()) siteShell('blog');
    return api('blog').then(drawBlogList);
  };
  function blogPills(p) {
    return (p.hidden ? '<span class="pill bad">Ascuns</span>' : '') + (p.draft ? '<span class="pill">Ciornă</span>' : '') +
      (p.featured ? '<span class="pill gold">Recomandat</span>' : '') + (p.edited ? '<span class="pill">Modificat în MyToast</span>' : '');
  }
  function drawBlogList(r) {
    var posts = r.posts || [], cats = r.cats || {};
    view.innerHTML = '<div class="card stack">' +
      '<div class="blog-head"><div><h2>Articole blog</h2><p class="muted small">Scrii, modifici și publici direct de aici. Schimbările apar pe site în câteva secunde.</p></div><a class="btn btn-gold" href="#blog/nou">+ Articol nou</a></div>' +
      (r.db === false ? '<p class="err">Baza de date nu e conectată: articolele nu pot fi salvate.</p>' : '') +
      (posts.length ? '<div class="blog-list">' + posts.map(function (p) {
        var cover = blogImg(p.cover, 240);
        return '<a class="blog-row' + (p.hidden ? ' is-hidden' : '') + '" href="#blog/' + encodeURIComponent(p.slug) + '">' +
          '<span class="blog-thumb">' + (cover ? '<img src="' + esc(cover) + '" alt="" loading="lazy" />' : svg('blog')) + '</span>' +
          '<span class="blog-main"><b data-no-tr>' + esc(p.title) + '</b><small>' + esc(fmtDate(p.date)) + ' · ' + esc(cats[p.category] || p.category) + ' · ' + p.minutes + ' min' + (p.author ? ' · ' + esc(p.author) : '') + '</small>' +
          '<span class="blog-tags">' + blogPills(p) + '</span></span></a>';
      }).join('') + '</div>' : '<p class="muted">Niciun articol încă.</p>') + '</div>';
  }
  // A picture for the blog: at most 1600 px wide, webp (jpeg where webp is missing), small enough for the database
  function blogPicture(f) {
    return new Promise(function (ok, no) {
      if (!/^image\//.test(f.type || 'image/')) return no(new Error('Alege o imagine.'));
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () {
        URL.revokeObjectURL(u);
        var w = Math.min(1600, img.naturalWidth), out = '';
        for (var tries = 0; tries < 4; tries++, w = Math.round(w * 0.8)) {
          var h = Math.round(img.naturalHeight * w / img.naturalWidth), c = document.createElement('canvas'), x = c.getContext('2d');
          c.width = w; c.height = h; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
          for (var q = 0.82; q >= 0.5; q -= 0.12) {
            out = c.toDataURL('image/webp', q);
            if (out.indexOf('data:image/webp') !== 0) out = c.toDataURL('image/jpeg', q);
            if (out.length <= 430000) return ok(out);
          }
        }
        no(new Error('Imaginea e prea mare.'));
      };
      img.onerror = function () { URL.revokeObjectURL(u); no(new Error('Imaginea nu a putut fi deschisă. Încearcă o poză JPG sau PNG.')); };
      img.src = u;
    });
  }
  function uploadBlogPicture(f) { return blogPicture(f).then(function (img) { return api('blog-img', { img: img }); }).then(function (r) { return r.url; }); }
  function blogEditor(slug) {
    return Promise.all([slug ? api('blog-get', undefined, '&slug=' + encodeURIComponent(slug)) : null, api('blog')]).then(function (r) {
      var cats = r[1].cats || {};
      var p = r[0] ? r[0].post : { title: '', date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), category: '', author: realMe.name || '', cover: '', excerpt: '', body: '', draft: true, featured: false, title_en: '', excerpt_en: '' };
      var authors = (realMe.people || []).map(function (x) { return x.name; });
      var fromRepo = p.origin === 'repo';
      var tool = function (k, label, title) { return '<button type="button" class="btn btn-ghost btn-xs" data-md="' + k + '" title="' + title + '">' + label + '</button>'; };
      view.innerHTML = '<form class="card stack blog-ed" id="be-f" novalidate>' +
        '<div class="blog-head"><a class="btn btn-ghost btn-sm" href="#blog" id="be-back">← Toate articolele</a><span class="blog-tags">' + blogPills(p) + '</span></div>' +
        (p.hidden ? '<div class="blog-note">Articolul e ascuns: nu apare pe site. <button type="button" class="btn btn-gold btn-sm" id="be-restore">Repune pe site</button></div>' : '') +
        '<label class="lbl">Titlu<input class="in be-title" name="title" required maxlength="200" value="' + esc(p.title) + '" /></label>' +
        '<div class="grid g3"><label class="lbl">Data publicării<input class="in" type="date" name="date" required value="' + esc(p.date) + '" /></label>' +
        '<label class="lbl">Categorie<select class="in" name="category" required><option value="">Alege…</option>' + Object.keys(cats).map(function (c) { return '<option value="' + c + '"' + (p.category === c ? ' selected' : '') + '>' + esc(cats[c]) + '</option>'; }).join('') + '</select></label>' +
        '</div><div class="be-author">' + namePicker(authors, { label: 'Autor', name: 'author', value: p.author, hidden: true, otherHint: 'echipa sau invitat', otherPlaceholder: 'ex. Echipa clubului' }) + '</div>' +
        '<label class="lbl">Rezumat<textarea class="in" name="excerpt" rows="2" maxlength="600">' + esc(p.excerpt) + '</textarea><small class="muted">1–2 fraze. Apare pe cardul din listă și când articolul e distribuit pe Facebook.</small></label>' +
        '<div class="lbl">Copertă<div class="be-cover"><div class="be-cover-img" id="be-cover-img"></div><div class="stack" style="gap:8px">' +
        '<div class="row"><label class="btn btn-ghost btn-sm">Încarcă imagine<input type="file" accept="image/*" id="be-cover-file" hidden /></label><button type="button" class="btn btn-ghost btn-sm" id="be-cover-x">Elimină</button></div>' +
        '<input class="in in-sm" name="cover" maxlength="500" value="' + esc(p.cover) + '" placeholder="sau un link către imagine" style="width:100%" /><small class="muted">Ideal 1600×900 (16:9).</small></div></div></div>' +
        '<div class="lbl">Conținut<div class="be-tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-tab="write">Scrie</button><button type="button" role="tab" aria-selected="false" data-tab="preview">Previzualizare</button></div>' +
        '<div class="be-tools" id="be-tools">' + tool('b', '<b>B</b>', 'Îngroșat') + tool('i', '<i>I</i>', 'Cursiv') + tool('h2', 'H2', 'Subtitlu') + tool('h3', 'H3', 'Subtitlu mic') + tool('ul', '• Listă', 'Listă') + tool('ol', '1. Listă', 'Listă numerotată') + tool('q', '❝ Citat', 'Citat') + tool('a', 'Link', 'Link') +
        '<label class="btn btn-ghost btn-xs" title="Imagine în text">Imagine<input type="file" accept="image/*" id="be-body-file" hidden /></label></div>' +
        '<textarea class="in be-body" name="body" id="be-body" rows="18">' + esc(p.body) + '</textarea>' +
        '<div class="be-preview" id="be-preview" data-no-tr hidden></div>' +
        '<small class="muted">Formatare: **îngroșat**, *cursiv*, ## Subtitlu, - listă, &gt; citat, [text](link). Un rând gol începe un paragraf nou.</small></div>' +
        '<div class="row"><label class="pill"><input type="checkbox" name="draft"' + (p.draft ? ' checked' : '') + ' /> Ciornă (nu apare pe site)</label>' +
        '<label class="pill"><input type="checkbox" name="featured"' + (p.featured ? ' checked' : '') + ' /> Recomandat (apare mare, primul în listă)</label></div>' +
        '<details class="be-en"><summary>În engleză (opțional)</summary><div class="stack" style="margin-top:10px">' +
        '<label class="lbl">Titlu (engleză)<input class="in" name="title_en" maxlength="200" value="' + esc(p.title_en) + '" /></label>' +
        '<label class="lbl">Rezumat (engleză)<textarea class="in" name="excerpt_en" rows="2" maxlength="600">' + esc(p.excerpt_en) + '</textarea></label>' +
        '<small class="muted">Afișate când vizitatorul alege EN. Textul articolului rămâne cel scris mai sus.</small></div></details>' +
        '<div class="row be-foot"><span class="row">' +
        (slug && !p.hidden ? '<button type="button" class="btn btn-danger" id="be-del">' + (fromRepo ? 'Ascunde de pe site' : 'Șterge') + '</button>' : '') +
        (p.edited ? '<button type="button" class="btn btn-ghost" id="be-revert">Revino la varianta inițială</button>' : '') + '</span>' +
        '<span class="row">' + (slug && !p.draft && !p.hidden ? '<a class="btn btn-ghost" href="/blog/' + encodeURIComponent(slug) + '" target="_blank" rel="noopener">Vezi pe site ↗</a>' : '') +
        '<button class="btn btn-gold" id="be-save">' + (slug ? 'Salvează' : 'Salvează articolul') + '</button></span></div></form>';

      var form = $('be-f'), body = $('be-body');
      wirePicker(form);
      form.addEventListener('pk-change', function () { blogDirty = true; });
      form.addEventListener('input', function () { blogDirty = true; });
      $('be-back').onclick = function (e) { if (blogDirty && !confirm('Ai modificări nesalvate. Ieși fără să le salvezi?')) e.preventDefault(); else blogDirty = false; };
      // Cover preview follows the field
      var coverShow = function () {
        var u = blogImg(form.cover.value.trim(), 800);
        $('be-cover-img').innerHTML = u ? '<img src="' + esc(u) + '" alt="" />' : '<span class="muted small">Fără copertă</span>';
      };
      coverShow();
      form.cover.addEventListener('input', coverShow);
      $('be-cover-x').onclick = function () { form.cover.value = ''; blogDirty = true; coverShow(); };
      $('be-cover-file').onchange = function () {
        var f = this.files[0]; this.value = ''; if (!f) return;
        $('be-cover-img').innerHTML = '<span class="muted small">Se încarcă…</span>';
        uploadBlogPicture(f).then(function (u) { form.cover.value = u; blogDirty = true; coverShow(); }, function (e) { coverShow(); fail(e); });
      };
      // Markdown buttons: wrap the selection or start the selected lines
      var wrap = function (a, b, ph) {
        var s = body.selectionStart, e = body.selectionEnd, sel = body.value.slice(s, e) || ph;
        body.setRangeText(a + sel + b, s, e, 'end');
        if (sel === ph) body.setSelectionRange(s + a.length, s + a.length + sel.length);
        body.focus(); blogDirty = true;
      };
      var lines = function (pre) {
        var v = body.value, s = v.lastIndexOf('\n', body.selectionStart - 1) + 1, e = v.indexOf('\n', body.selectionEnd); if (e < 0) e = v.length;
        var n = 0, out = v.slice(s, e).split('\n').map(function (l) { n++; return (typeof pre === 'function' ? pre(n) : pre) + l.replace(/^(#{1,3} |[-*] |\d+\. |> )/, ''); }).join('\n');
        body.setRangeText(out, s, e, 'select'); body.focus(); blogDirty = true;
      };
      var MD = {
        b: function () { wrap('**', '**', 'text'); }, i: function () { wrap('*', '*', 'text'); },
        h2: function () { lines('## '); }, h3: function () { lines('### '); }, ul: function () { lines('- '); },
        ol: function () { lines(function (n) { return n + '. '; }); }, q: function () { lines('> '); },
        a: function () { var u = prompt('Adresa linkului (https://…)', 'https://'); if (u && u !== 'https://') wrap('[', '](' + u.trim() + ')', 'text'); },
      };
      $('be-tools').querySelectorAll('[data-md]').forEach(function (b) { b.onclick = function () { MD[b.dataset.md](); }; });
      $('be-body-file').onchange = function () {
        var f = this.files[0]; this.value = ''; if (!f) return;
        var at = body.selectionEnd;
        toast('Se încarcă imaginea…');
        uploadBlogPicture(f).then(function (u) {
          body.setRangeText('\n\n![](' + u + ')\n\n', at, at, 'end'); blogDirty = true; toast('Imaginea a fost adăugată.');
        }, fail);
      };
      // Write / Preview
      form.querySelectorAll('[data-tab]').forEach(function (t) {
        t.onclick = function () {
          var pv = t.dataset.tab === 'preview';
          form.querySelectorAll('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
          body.hidden = pv; $('be-tools').hidden = pv; $('be-preview').hidden = !pv;
          if (pv) {
            $('be-preview').innerHTML = '<p class="muted small">Se pregătește…</p>';
            api('blog-render', { body: body.value }).then(function (r) { $('be-preview').innerHTML = r.html || '<p class="muted">Nimic de arătat încă.</p>'; }, fail);
          }
        };
      });
      var after = function (msg) { return function () { blogDirty = false; toast(msg); location.hash = '#blog'; }; };
      if ($('be-restore')) $('be-restore').onclick = function () { api('blog-delete', { slug: slug, revert: true }).then(after('Articolul e din nou pe site.'), fail); };
      if ($('be-revert')) $('be-revert').onclick = function () {
        if (confirm('Renunți la modificările făcute în MyToast? Articolul revine la varianta inițială.')) api('blog-delete', { slug: slug, revert: true }).then(after('Articolul a revenit la varianta inițială.'), fail);
      };
      if ($('be-del')) $('be-del').onclick = function () {
        var q = fromRepo ? 'Ascunzi articolul de pe site? Îl poți repune oricând din lista de articole.' : 'Ștergi definitiv articolul „' + p.title + '”?';
        if (confirm(q)) api('blog-delete', { slug: slug }).then(after(fromRepo ? 'Articolul a fost ascuns.' : 'Articolul a fost șters.'), fail);
      };
      form.onsubmit = function (e) {
        e.preventDefault();
        if (!form.title.value.trim()) { form.title.focus(); return toast('Articolul are nevoie de un titlu.', true); }
        if (!form.category.value) { form.category.focus(); return toast('Alege o categorie.', true); }
        if (!body.value.trim()) { if (body.hidden) form.querySelector('[data-tab="write"]').click(); body.focus(); return toast('Articolul nu are conținut.', true); }
        var post = {};
        ['title', 'date', 'category', 'author', 'excerpt', 'cover', 'body', 'title_en', 'excerpt_en'].forEach(function (k) { post[k] = form[k].value; });
        post.draft = form.draft.checked; post.featured = form.featured.checked;
        if (p.author_photo) post.author_photo = p.author_photo;
        if (p.order) post.order = p.order;
        var btn = $('be-save'); btn.disabled = true;
        api('blog-save', { slug: slug, post: post }).then(function (r) {
          blogDirty = false;
          toast(post.draft ? 'Salvat ca ciornă.' : 'Salvat. Articolul e pe site.');
          if (!slug || r.post.slug !== slug) location.hash = '#blog/' + encodeURIComponent(r.post.slug); else route();
        }, fail).then(function () { btn.disabled = false; });
      };
    });
  }
  VIEWS.setari = function () {
    return Promise.all([api('forms'), role() === 'admin' && me.env !== 'production' ? api('devlink').catch(function () { return null; }) : Promise.resolve(null), role() === 'admin' ? api('sheet-setup').catch(function () { return null; }) : null, api('links').catch(function () { return { links: {} }; })]).then(function (r) {
      var f = r[0].forms, dev = r[1], sh = r[2], lk = r[3].links || {};
      var timerRows = Object.keys(f.timer).map(function (k) { return '<tr><td style="overflow-wrap:anywhere">' + esc(TIMER_LABEL[k] || k) + '</td>' + [0, 1, 2].map(function (i) { return '<td><input class="in in-sm" type="number" step="0.25" min="0.25" max="30" data-t="' + k + '|' + i + '" value="' + f.timer[k][i] + '" style="width:100%;max-width:76px;min-width:52px" aria-label="' + esc((TIMER_LABEL[k] || k) + ', ' + ['verde', 'galben', 'roșu'][i]) + '" /></td>'; }).join('') + '</tr>'; }).join('');
      view.innerHTML = '<div class="grid g2" style="align-items:start"><div class="card stack"><h2>Formularele de roluri</h2>' +
        '<label class="lbl">Tema formularelor<select class="in" id="s-theme">' + [['navy', 'Navy'], ['maroon', 'Maroon'], ['gold', 'Auriu'], ['light', 'Luminos'], ['contrast', 'Contrast mare']].map(function (t) { return '<option value="' + t[0] + '"' + (f.theme === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
        '<div><span class="lbl">Roluri incluse</span><div class="row" style="margin-top:6px">' + FORM_TABS.map(function (t) { return '<label class="pill"><input type="checkbox" data-r="' + t[0] + '"' + (f.roles[t[0]] ? ' checked' : '') + ' /> ' + t[1] + '</label>'; }).join('') + '</div></div>' +
        '<details class="form-options"><summary>Limitele cronometrului (minute: verde, galben, roșu)</summary><table class="table"><thead><tr><th>Tip</th><th>Verde</th><th>Galben</th><th>Roșu</th></tr></thead><tbody>' + timerRows + '</tbody></table></details>' +
        '<div><span class="lbl">Cine apare în formulare</span><p class="muted small" style="margin:2px 0 6px">Bifează rolurile din agendă pe care le notează fiecare. Cine nu are rolul în agendă nu apare oricum.</p>' +
        '<table class="table"><thead><tr><th>Rol</th>' + PEOPLE_FORMS.map(function (x) { return '<th style="text-align:center">' + x[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        PEOPLE_GROUPS.map(function (g) { return '<tr><td>' + g[1] + '</td>' + PEOPLE_FORMS.map(function (x) { var on = ((f.people && f.people[x[0]]) || PEOPLE_DEF[x[0]]).indexOf(g[0]) >= 0; return '<td style="text-align:center"><input type="checkbox" data-pp="' + x[0] + '|' + g[0] + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(g[1] + ' la ' + x[1]) + '" /></td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>' +
        '<details class="form-options"><summary>Ah-counter și vot</summary>' +
        '<label class="lbl">Câte improvizații (Table Topics) pornesc formularele<input class="in" type="number" id="s-ntt" min="0" max="10" step="1" value="' + (f.nTT != null ? f.nTT : 3) + '" style="width:90px" /></label>' +
        '<label class="lbl">Cuvinte de umplutură pentru Ah-counter (separate prin virgulă)<input class="in" id="s-fill" value="' + esc(f.fillers.join(', ')) + '" /></label>' +
        '<label class="lbl">Categorii de vot (câte una pe rând)<textarea class="in" id="s-vote" rows="3">' + esc(f.vote.join('\n')) + '</textarea></label></details>' +
        (reviewer() ? '<div class="row"><button class="btn btn-gold" id="s-save">Salvează</button></div>' : '<p class="muted small" style="margin:0">Setările formularelor le schimbă VPE sau un admin.</p>') + '</div>' +
        '<div class="stack" style="gap:14px">' + linksCard(lk) + (role() === 'admin' && !viewAs ? encCard() + devicesCard() : '') + (sh ? sheetCard(sh) : '') + (dev ? '<div class="card stack"><h2>Link de dev fără parolă</h2><p class="muted">Merge doar pe deploy-urile de test (dev/preview), niciodată pe site-ul public. Cine are linkul intră ca admin și vede datele reale, așa că nu-l posta public.</p><input class="in" readonly id="s-dev" value="' + esc(dev.url) + '" /><div class="row"><button class="btn btn-ghost" id="s-copy">Copiază linkul</button></div>' + (dev.fixed ? '' : '<p class="muted small">Linkul e derivat din secretul serverului. Ca să-l schimbi, setează DEV_ACCESS_TOKEN în Vercel (Preview).</p>') + '</div>' : '') +
        '<div class="card stack"><h2>Cine ce vede</h2><div class="list"><div class="li"><span class="pill gold">Admin</span><span class="grow">Tudor și contul clubului. Funcțiile rezervate adminului și „Vezi ca”. Separat, administrarea site-ului și statisticile sunt disponibile lui Tudor și contului clubului; articolele blogului, tot lui Tudor și contului clubului.</span></div><div class="li"><span class="pill">Ofițer</span><span class="grow">Membrii comitetului: board de idei, membri, setări, agenda maker, rezultatele formularelor. Fiecare își modifică MyToast-ul funcției și le vede pe ale celorlalți fără drept de modificare. Banii, contactele invitaților și acordurile media le văd doar titularul, Președintele și adminii.</span></div><div class="li"><span class="pill">Membru</span><span class="grow">MyToast, înscriere la roluri, formulare, calendar și „Parcursul meu”, unde își vede doar datele proprii. Diplomele le fac doar Președintele, VPE și VPM.</span></div></div></div></div></div>';
      if ($('s-save')) $('s-save').onclick = function () {
        var forms = { theme: $('s-theme').value, roles: {}, timer: {}, people: { timer: [], ah: [], gram: [] }, nTT: +$('s-ntt').value || 0, fillers: $('s-fill').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean), vote: $('s-vote').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean) };
        view.querySelectorAll('[data-r]').forEach(function (c) { forms.roles[c.dataset.r] = c.checked; });
        view.querySelectorAll('[data-t]').forEach(function (i) { var p = i.dataset.t.split('|'); (forms.timer[p[0]] = forms.timer[p[0]] || [])[+p[1]] = +i.value; });
        view.querySelectorAll('[data-pp]').forEach(function (c) { var p = c.dataset.pp.split('|'); if (c.checked) forms.people[p[0]].push(p[1]); });
        api('forms-save', { forms: forms }).then(function () { toast('Setările formularelor sunt salvate.'); }).catch(fail);
      };
      if ($('enc-all')) $('enc-all').onclick = function () {
        var b = this; b.disabled = true; b.textContent = 'Se criptează…';
        api('encrypt-all', {}).then(function (r) { b.textContent = 'Gata'; toast('Am criptat ' + (r.strings + r.fields + r.members) + ' valori din ' + r.keys + ' chei' + (r.renamed ? ', ' + r.renamed + ' redenumite' : '') + '.'); })
          .catch(function (e) { b.disabled = false; b.textContent = 'Criptează ce e încă necriptat'; fail(e); });
      };
      if ($('s-copy')) $('s-copy').onclick = function () { navigator.clipboard.writeText($('s-dev').value).then(function () { toast('Link copiat.'); }); };
      if (sh) bindSheet(sh);
      bindDevicesCard();
      $('lk-save').onclick = function () {
        var b = this, links = {};
        view.querySelectorAll('[data-lk]').forEach(function (i) { links[i.dataset.lk] = i.value.trim(); });
        b.disabled = true;
        api('links-save', { links: links }).then(function (r) { if (WS) WS.links = r.links; toast('Linkurile Drive sunt salvate.'); b.disabled = false; }).catch(function (e) { b.disabled = false; fail(e); });
      };
    });
  };
  // Drive folders and files the dashboards open. One list: when a folder moves in Drive, it changes here.
  function linksCard(lk) {
    return '<div class="card stack" id="links"><h2>Linkuri Drive</h2><p class="muted small" style="margin:0">Fiecare link apare ca buton „Drive ↗” în MyToast-urile care îl folosesc. Lipește linkul de partajare al folderului sau al fișierului.</p>' +
      window.TM_ROLES.LINKS.map(function (l) { return '<label class="lbl">' + esc(l[1]) + ' <span class="muted small">(' + esc(l[2]) + ')</span><input class="in" type="url" data-lk="' + l[0] + '" placeholder="https://drive.google.com/..." value="' + esc(lk[l[0]] || '') + '" /></label>'; }).join('') +
      '<div class="row"><button class="btn btn-gold" id="lk-save">Salvează linkurile</button></div></div>';
  }
  // Google Sheet ("Planificare 2027") ↔ agendas: setup and status
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'acum' : m < 60 ? 'acum ' + m + ' min' : m < 1440 ? 'acum ' + Math.round(m / 60) + ' h' : new Date(t).toLocaleString('ro-RO'); }
  function sheetCard(sh) {
    var st = sh.url ? '<span class="pill good">conectat</span>' : '<span class="pill">neconectat</span>';
    var inn = sh.in ? 'Ultima citire din sheet: ' + ago(sh.in.at) + (sh.in.changes ? ', ' + sh.in.changes + (sh.in.changes === 1 ? ' schimbare trimisă la VPE' : ' schimbări trimise la VPE') : ', nimic nou') + '.' : 'Sheet-ul nu a trimis încă nimic.';
    var out = sh.out ? 'Ultima scriere în sheet: ' + ago(sh.out.at) + (sh.out.ok ? ', reușită.' : ', <b style="color:var(--bad-text)">eșuată</b> (' + esc(sh.out.error) + ').') : '';
    return '<div class="card stack"><h2>Sincronizare cu Google Sheets ' + st + '</h2>' +
      '<p class="muted small">Rolurile din „Planificare 2027” și agendele de pe site se țin la zi în ambele sensuri. Ce scrie cineva în sheet ajunge la VPE ca cerere și intră în agendă abia după aprobare. Ce aprobă sau atribuie VPE pe site se scrie în sheet. Dacă VPE respinge, celula din sheet revine la ce e în agendă. Cea mai recentă schimbare înlocuiește cererea mai veche pentru același rol.</p>' +
      (sh.env !== 'production' ? '<p class="small" style="margin:0"><b>Atenție:</b> ești pe dev. Un sheet legat de aici primește datele de test de pe dev. Pentru test, folosește o copie a sheet-ului.</p>' : '') +
      '<p class="small muted" style="margin:0">' + inn + (out ? '<br>' + out : '') + '</p>' +
      '<ol class="small" style="margin:0;padding-left:18px;line-height:1.6"><li>Deschide sheet-ul, Extensii → Apps Script, șterge ce e acolo și lipește scriptul.</li><li>Salvează și rulează o dată funcția <b>setup</b>. Acceptă permisiunile.</li><li>Deploy → New deployment → Web app. Execute as: <b>Me</b>, Who has access: <b>Anyone</b>. Copiază URL-ul aici.</li></ol>' +
      '<div class="row"><button class="btn btn-ghost btn-sm" id="sh-copy">Copiază scriptul</button></div>' +
      '<label class="lbl">URL-ul web app-ului<input class="in" id="sh-url" placeholder="https://script.google.com/macros/s/.../exec" value="' + esc(sh.url) + '" /></label>' +
      '<div class="row"><button class="btn btn-gold btn-sm" id="sh-save">' + (sh.url ? 'Salvează și testează' : 'Conectează') + '</button>' + (sh.url ? '<button class="btn btn-ghost btn-sm" id="sh-off">Deconectează</button>' : '') + '</div></div>';
  }
  function bindSheet(sh) {
    $('sh-copy').onclick = function () { navigator.clipboard.writeText(sh.script).then(function () { toast('Scriptul e copiat. Lipește-l în Apps Script.'); }, function () { modal('Scriptul pentru sheet', '<textarea class="in" rows="16" readonly style="font-family:monospace;font-size:12px">' + esc(sh.script) + '</textarea>'); }); };
    $('sh-save').onclick = function () {
      var b = this; b.disabled = true;
      api('sheet-config', { url: $('sh-url').value.trim() }).then(function (r) { toast(r.off ? 'Sincronizarea e oprită.' : 'Conectat la sheet-ul „' + r.sheet + '”.'); return redraw(); }).catch(function (e) { b.disabled = false; fail(e); });
    };
    if ($('sh-off')) $('sh-off').onclick = function () { if (confirm('Oprești sincronizarea cu sheet-ul?')) api('sheet-config', { url: '' }).then(function () { toast('Sincronizarea e oprită.'); return redraw(); }).catch(fail); };
  }

  /* ═════════ Role dashboards (spec in /dashboard-roles.js, data from /api/dash?action=ws) ═════════ */
  var RS = window.TM_ROLES, WS = null, WPOS = '', WMORE = {};
  var lei = function (n) { return (Math.round((+n || 0) * 100) / 100).toLocaleString('ro-RO') + ' lei'; };
  var pillOf = function (v) { var c = RS.GOOD.indexOf(v) >= 0 ? ' good' : RS.BAD.indexOf(v) >= 0 ? ' bad' : RS.WAIT.indexOf(v) >= 0 ? ' gold' : ''; return '<span class="pill' + c + '">' + esc(v) + '</span>'; };
  var ROLE_LABEL = { president: 'Președintele ședinței', tme: 'Toastmaster-ul serii', ttm: 'Table Topics Master', ge: 'Evaluator general', timer: 'Cronometror', ah: 'Ah-counter', gram: 'Gramatician', speaker: 'Vorbitor', evaluator: 'Evaluator', vote: 'Numărătoarea voturilor' };
  function wsItems(pos, key) { return WS.dash[pos].sec[key]; }
  function canEditWs(pos) { return WS.edit.indexOf(pos) >= 0; }
  function cellOf(sec, it, k) {
    var fd = sec.f.filter(function (x) { return x[0] === k; })[0], v = it.f[k];
    if (v == null || v === '') return '<span class="muted">-</span>';
    if (!fd) return esc(v);
    if (fd[2] === 'd') return esc(fmtDate(v));
    if (fd[2] === 'm') return lei(v);
    if (fd[2] === 'n') return who(v);
    if (fd[2] === 's' && (k === 'status' || k === 'etapa' || k === 'acord')) return pillOf(v);
    if (fd[2] === 'l') return '<span class="clip">' + esc(v) + '</span>';
    if (/^https?:\/\//.test(v)) return '<a href="' + esc(v) + '" target="_blank" rel="noopener">deschide ↗</a>';
    return esc(v);
  }
  function colsOf(sec) { return sec.cols || sec.f.filter(function (x) { return x[2] !== 'l'; }).slice(0, 4).map(function (x) { return x[0]; }); }
  function privNote(pos) { return '<div class="empty">Vizibil doar pentru ' + RS.POS_SHORT[pos] + ', Președinte și admini.</div>'; }
  // A clean tile: the label and the number. The detail line stays as a tooltip, not on the tile.
  function kpi(label, value, sub) {
    // the subtitle as plain text: tags dropped, entities read back, then escaped once (callers may pass officers' own text)
    var tip = sub ? String(sub).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim() : '';
    return '<div class="kpi"><small>' + esc(label) + '</small><b>' + value + '</b>' + (tip ? '<span class="kpi-sub">' + esc(tip) + '</span>' : '') + '</div>';
  }
  function bar(label, n, max, extra) { return '<div class="hbar"><div class="stat-top"><span>' + label + '</span><b>' + n + '</b></div><div class="stat-bar"><i style="width:' + (max ? Math.max(3, Math.round(n / max * 100)) : 0) + '%"></i></div>' + (extra || '') + '</div>'; }
  var daysAgo = function (n) { var d = new Date(todayYmd() + 'T12:00:00'); d.setDate(d.getDate() - n); return ymdOf(d); };

  var WIDGETS = {
    clubStats: function () {
      var c = WS.ctx, m0 = c.meetings[0] || { open: 0, total: 0 }, pr = (wsItems('sec', 'prezenta') || []).slice().sort(function (a, b) { return a.f.data < b.f.data ? 1 : -1; })[0];
      var sug = (wsItems('pres', 'sugestii') || []).filter(function (x) { return x.f.status === 'nouă'; }).length;
      return '<div class="kpis">' + kpi('Membri', c.members) + kpi('Roluri libere', m0.slots ? roleCount(m0).free + '/' + roleCount(m0).total : m0.open + '/' + m0.total, m0.date ? 'ședința din ' + esc(fmtDate(m0.date)) : '') +
        kpi('Ultima prezență', pr ? (+pr.f.membri || 0) + (+pr.f.invitati ? ' + ' + pr.f.invitati : '') : '-', pr ? esc(fmtDate(pr.f.data)) + (+pr.f.invitati ? ', cu invitați' : '') : 'din MyToast-ul secretarului') +
        kpi('Membri noi', (wsItems('vpm', 'noi') || []).length, 'de la VPM') + kpi('Evenimente', c.events.length, 'programate') + kpi('Sugestii noi', sug, 'de la membri') + '</div>';
    },
    approvals: function () {
      var rows = [];
      RS.POS.forEach(function (p) {
        RS.D[p].s.forEach(function (sec) {
          var items = sec.f && wsItems(p, sec.key);
          (items || []).forEach(function (it) { if (it.f.status === 'de aprobat') rows.push({ p: p, sec: sec, it: it }); });
        });
      });
      if (!rows.length) return '<div class="empty">Nimic nu așteaptă aprobare.</div>';
      return '<div class="list approvals-list">' + rows.map(function (r) {
        var t = r.sec.f.filter(function (x) { return x[2] === 't' && r.it.f[x[0]]; })[0];
        return '<div class="li"><div class="approval-main"><span class="pill">' + RS.POS_SHORT[r.p] + '</span><div class="grow"><b>' + esc(t ? r.it.f[t[0]] : r.sec.t) + '</b><div class="muted small">' + esc(r.sec.t) + (r.it.f.suma ? ' · ' + lei(r.it.f.suma) : '') + (r.it.by ? ' · ' + esc(r.it.by) : '') + '</div></div></div>' +
          (WS.approve ? '<div class="approval-actions"><button class="btn btn-gold btn-xs" data-appr="' + r.p + '|' + r.sec.key + '|' + r.it.id + '|aprobat">Aprobă</button><button class="btn btn-ghost btn-xs" data-appr="' + r.p + '|' + r.sec.key + '|' + r.it.id + '|respins">Respinge</button></div>' : '') + '</div>';
      }).join('') + '</div>';
    },
    boardByOwner: function () {
      var b = WS.ctx.board, by = {}, late = 0, today = todayYmd();
      b.cards.forEach(function (c) { if (c.col === 'done') return; var o = c.owner || 'fără responsabil'; by[o] = (by[o] || 0) + 1; if (c.due && c.due < today) late++; });
      var arr = Object.keys(by).map(function (k) { return [k, by[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
      if (!arr.length) return '<div class="empty">Board-ul nu are carduri deschise.</div>';
      return (late ? '<p class="small" style="margin:0 0 8px"><span class="pill bad">' + late + ' cu termenul depășit</span></p>' : '') + arr.map(function (x) { return bar(esc(x[0]), x[1], arr[0][1]); }).join('');
    },
    finance: function () {
      var reg = wsItems('treas', 'registru');
      if (reg === null) return privNote('treas');
      var inc = 0, out = 0, cat = {};
      reg.forEach(function (x) { var v = +x.f.suma || 0; if (x.f.tip === 'cheltuială') { out += v; cat[x.f.categorie || 'altele'] = (cat[x.f.categorie || 'altele'] || 0) + v; } else inc += v; });
      var arr = Object.keys(cat).map(function (k) { return [k, cat[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
      return '<div class="kpis">' + kpi('Venituri', lei(inc)) + kpi('Cheltuieli', lei(out)) + kpi('Sold', '<span style="color:' + (inc - out < 0 ? 'var(--bad)' : 'var(--good)') + '">' + lei(inc - out) + '</span>', reg.length + ' tranzacții') + '</div>' +
        (arr.length ? '<div style="margin-top:10px"><div class="muted small" style="margin-bottom:4px">Cheltuieli pe categorii</div>' + arr.slice(0, 5).map(function (x) { return bar(esc(x[0]), x[1], arr[0][1]).replace('<b>' + x[1] + '</b>', '<b>' + lei(x[1]) + '</b>'); }).join('') + '</div>' : '');
    },
    events: function () {
      var ev = WS.ctx.events;
      return ev.length ? '<div class="list">' + ev.map(function (e) { return '<div class="li"><div class="d"><b>' + new Date(e.date + 'T12:00').getDate() + '</b><small>' + MONTHS[new Date(e.date + 'T12:00').getMonth()].slice(0, 3) + '</small></div><div class="grow"><b>' + esc(e.title) + '</b><div class="muted small">' + esc([KIND[e.kind], e.end ? evWhen(e) : evHours(e), e.place].filter(Boolean).join(' · ')) + '</div></div></div>'; }).join('') + '</div>' : '<div class="empty">Niciun eveniment programat.</div>';
    },
    memberStats: function () {
      var inv = wsItems('vpm', 'invitati'), noi = wsItems('vpm', 'noi') || [], pr = (wsItems('sec', 'prezenta') || []).slice().sort(function (a, b) { return a.f.data < b.f.data ? 1 : -1; }).slice(0, 4);
      var conv = inv && inv.length ? Math.round(inv.filter(function (x) { return x.f.etapa === 'membru'; }).length / inv.length * 100) : 0;
      var avg = pr.length ? Math.round(pr.reduce(function (s, x) { return s + (+x.f.membri || 0); }, 0) / pr.length) : 0;
      return '<div class="kpis">' + kpi('Membri', WS.ctx.members) + kpi('Invitați', inv ? inv.length : '-') + kpi('Conversie', inv ? conv + '%' : '-', 'invitați deveniți membri') + kpi('Membri noi', noi.length) + kpi('Prezență medie', pr.length ? avg : '-', pr.length ? 'ultimele ' + pr.length + ' ședințe' : 'din MyToast-ul secretarului') + '</div>';
    },
    funnel: function () {
      var inv = wsItems('vpm', 'invitati');
      if (inv === null) return privNote('vpm');
      var steps = RS.section('vpm', 'invitati').f.filter(function (x) { return x[0] === 'etapa'; })[0][3];
      var n = steps.map(function (s) { return inv.filter(function (x) { return x.f.etapa === s; }).length; });
      var max = Math.max.apply(null, n.concat([1]));
      var due = inv.filter(function (x) { return x.f.followup && x.f.followup <= todayYmd() && ['membru', 'pierdut'].indexOf(x.f.etapa) < 0; });
      return steps.map(function (s, i) { return bar(esc(s), n[i], max); }).join('') + (due.length ? '<p class="small" style="margin:10px 0 0"><span class="pill gold">' + due.length + ' follow-up de făcut azi sau restante</span> ' + due.slice(0, 4).map(function (x) { return esc(x.f.nume); }).join(', ') + '</p>' : '');
    },
    inactive: function () {
      var lim = daysAgo(60), list = WS.ctx.people.filter(function (p) { return !p.lastRole || p.lastRole < lim; }).sort(function (a, b) { return (a.lastRole || '') < (b.lastRole || '') ? -1 : 1; });
      if (!list.length) return '<div class="empty">Toți membrii au avut un rol în ultimele 60 de zile.</div>';
      var more = WMORE.inactive ? list : list.slice(0, 8);
      return '<div class="list">' + more.map(function (p) { return '<div class="li">' + who(p.name, 26) + '<span class="grow"></span><span class="muted small">' + (p.lastRole ? 'ultimul rol ' + esc(fmtDM(p.lastRole)) : 'niciun rol') + '</span>' + (p.nextRole ? '<span class="pill good">are rol ' + esc(fmtDM(p.nextRole)) + '</span>' : '') + '</div>'; }).join('') + '</div>' +
        (list.length > 8 && !WMORE.inactive ? '<button class="btn btn-ghost btn-xs" data-more="inactive" style="margin-top:8px">Toți (' + list.length + ')</button>' : '');
    },
    renewals: function () {
      var soon = ymdOf(new Date(Date.now() + 30 * 86400000));
      var list = WS.ctx.people.filter(function (p) { return p.paidUntil && p.paidUntil <= soon; });
      var cot = wsItems('treas', 'cotizatii'), st = {};
      (cot || []).forEach(function (x) { var s = x.f.status || 'fără status'; st[s] = (st[s] || 0) + 1; });
      return (cot ? '<div class="row" style="margin-bottom:8px">' + Object.keys(st).map(function (s) { return pillOf(s).replace('</span>', ': ' + st[s] + '</span>'); }).join(' ') + '</div>' : '<p class="muted small" style="margin-bottom:8px">Detaliile plăților sunt la Trezorier. Mai jos, „plătit până la” din exportul clubului.</p>') +
        (list.length ? '<div class="list">' + list.slice(0, 10).map(function (p) { return '<div class="li">' + who(p.name, 26) + '<span class="grow"></span>' + pillOf(p.paidUntil < todayYmd() ? 'întârziat' : 'de plătit').replace('</span>', ' · ' + esc(fmtDate(p.paidUntil)) + '</span>') + '</div>'; }).join('') + '</div>' : '<div class="empty">Nicio cotizație nu expiră în următoarele 30 de zile.</div>');
    },
    openRoles: function () {
      return '<div class="list">' + WS.ctx.meetings.map(function (m, mi) { return '<div class="li"><div class="d"><b>' + new Date(m.date + 'T12:00').getDate() + '</b><small>' + MONTHS[new Date(m.date + 'T12:00').getMonth()].slice(0, 3) + '</small></div><div class="grow">' + (m.open ? '<b>' + m.open + ' libere</b> din ' + m.total + (reviewer() && m.freeSlots && mi < 2 ? '<div class="row" style="gap:6px;margin-top:6px">' + m.freeSlots.map(function (f) { return '<button class="btn btn-ghost btn-xs" data-rasg="' + esc(m.date + '|' + f.slot + '|' + f.label) + '" title="Atribuie">+ ' + esc(f.label) + '</button>'; }).join('') + '</div>' : '<div class="muted small clip1">' + esc(m.free.join(', ')) + '</div>') : '<span class="pill good">complet</span>') + '</div>' + (m.lang === 'en' ? '<span class="pill">EN</span>' : '') + '</div>'; }).join('') + '</div>';
    },
    speechQueue: function () {
      var sp = WS.ctx.speeches, wait = sp.filter(function (x) { return x.status === 'declarat'; }), ok = sp.filter(function (x) { return x.status === 'confirmat'; }).length,
        histN = (WS.ctx.people || []).reduce(function (n, p) { return n + (p.speeches || 0); }, 0);
      var can = WS.pos === 'vpe' || me.role === 'admin';
      return '<p class="muted small" style="margin-bottom:8px">' + (histN + ok) + ' confirmate în total (' + histN + ' din agendele clubului, deja confirmate' + (ok ? ', ' + ok + ' declarate și confirmate' : '') + '). Aici apar doar discursurile declarate în plus de membri.</p>' + (wait.length ? '<div class="list">' + wait.map(function (x) {
        return '<div class="li">' + who(x.name, 26) + '<div class="grow small">„' + esc(x.title || 'fără titlu') + '”<div class="muted">' + esc(fmtDate(x.date)) + (x.path ? ' · ' + esc(x.path) + ' L' + x.level : '') + (x.project ? ' · ' + esc(x.project) : '') + '</div></div>' +
          (can ? '<button class="btn btn-gold btn-xs" data-rsp="' + x.id + '|1">Confirmă</button><button class="btn btn-ghost btn-xs" data-rsp="' + x.id + '|0">Respinge</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="empty">Niciun discurs de confirmat.</div>');
    },
    roleLeaders: function () {
      var l = WS.ctx.people.filter(function (p) { return p.roles; }).sort(function (a, b) { return b.roles - a.roles; }).slice(0, 6);
      return l.length ? l.map(function (p) { return bar(who(p.name, 20), p.roles, l[0].roles, '<div class="muted small">' + p.speeches + ' discursuri</div>'); }).join('') : '<div class="empty">Niciun rol înregistrat încă.</div>';
    },
    contentPipeline: function () {
      var items = wsItems('vppr', 'content') || [], steps = RS.section('vppr', 'content').f.filter(function (x) { return x[0] === 'etapa'; })[0][3];
      return '<div class="pipe">' + steps.map(function (s) {
        var col = items.filter(function (x) { return x.f.etapa === s; });
        return '<div class="pcol"><div class="col-head"><span>' + esc(s) + '</span><span class="pill">' + col.length + '</span></div>' + col.slice(0, 4).map(function (x) { return '<button class="pitem" data-row="vppr|content|' + x.id + '">' + esc(x.f.titlu || 'postare') + (x.f.canal ? '<small>' + esc(x.f.canal) + (x.f.data ? ' · ' + esc(fmtDate(x.f.data)) : '') + '</small>' : '') + '</button>'; }).join('') + '</div>';
      }).join('') + '</div>';
    },
    // Each officer's mandate plan (dashboard-mandate-objectives.js: plans, objectives, KPIs, actions), then the
    // Club Success Plan: the President sees every goal's progress, the others the total and the goals in their name
    mandate: function () {
      var pos = WPOS, source = window.TM_MANDATE_PLANS && window.TM_MANDATE_PLANS[pos];
      var meta = function (label, value) {
        return value ? '<p class="mandate-meta"><b>' + label + '</b><span>' + esc(value) + '</span></p>' : '';
      };
      var objectives = function (list) {
        return (list || []).map(function (o, i) {
          var kpis = (o.kpis || []).map(function (target, ki) {
            return target ? '<div class="mandate-kpi"><small>KPI ' + ['50%', '100%', '150%'][ki] + '</small><span>' + esc(target) + '</span></div>' : '';
          }).join('');
          return '<details class="mandate-objective"><summary><span><b>' + (i + 1) + '. ' + esc(o.title) + '</b></span>' +
            (o.deadline ? '<span class="pill">' + esc(o.deadline) + '</span>' : '') + '</summary><div class="mandate-objective-body">' +
            (o.result ? '<div class="mandate-outcome"><small>Rezultat urmărit</small><p>' + esc(o.result) + '</p></div>' : '') +
            (kpis ? '<div class="mandate-kpis">' + kpis + '</div>' : '') +
            meta('Resurse', o.resources) +
            (o.actions && o.actions.length ? '<div><h4 class="mandate-label">Acțiuni</h4><ul class="mandate-actions">' + o.actions.map(function (action) { return '<li>' + esc(action) + '</li>'; }).join('') + '</ul></div>' : '') +
            '</div></details>';
        }).join('');
      };
      var plans = source ? source.plans.map(function (plan, pi) {
        var title = plan.goal || 'Plan de acțiune ' + (pi + 1), obs = plan.objectives || [];
        return '<details class="mandate-plan"><summary><span class="pill gold">Plan ' + (pi + 1) + '</span><b>' + esc(title) + '</b></summary>' +
          '<div class="mandate-plan-body">' + meta('Colaboratori', plan.collaborators) + meta('Termen general', plan.deadline) + meta('Resurse necesare', plan.resources) +
          objectives(obs) + (!obs.length ? '<p class="muted small">Planul sursă nu conține obiective specifice completate.</p>' : '') + '</div></details>';
      }).join('') : '<div class="empty">Planul de mandat nu e încă disponibil pentru această funcție.</div>';
      var ob = wsItems('pres', 'obiective') || [], pct = function (x) { return x.f.status === 'atins' ? 100 : Math.min(100, +x.f.progres || 0); };
      var csp;
      if (pos === 'pres') {
        csp = ob.length ? ob.slice(0, 6).map(function (x) { var v = pct(x); return bar(esc(x.f.titlu || 'obiectiv') + (x.f.resp ? ' <span class="muted small">' + esc(x.f.resp) + '</span>' : ''), v, 100).replace('<b>' + v + '</b>', '<b>' + v + '%</b>'); }).join('') +
          (ob.length > 6 ? '<p class="muted small" style="margin:6px 0 0">și încă ' + (ob.length - 6) + '</p>' : '')
          : '<div class="empty">Președintele nu a adăugat încă obiectivele în Club Success Plan.</div>';
      } else if (ob.length) {
        var nm = WS.ctx.officers[pos], mine = ob.filter(function (x) { return nm && x.f.resp && nk(x.f.resp) === nk(nm); });
        csp = '<p class="small" style="margin:0 0 8px">Club Success Plan: <b>' + mandateProgress() + '%</b> <span class="muted">' + (ob.length === 1 ? '1 obiectiv' : ob.length + ' obiective') + '</span></p>' +
          (mine.length ? mine.map(function (x) { var v = pct(x); return bar(esc(x.f.titlu || 'obiectiv'), v, 100).replace('<b>' + v + '</b>', '<b>' + v + '%</b>'); }).join('') : '<div class="empty">Niciun obiectiv din Club Success Plan nu e pe numele tău.</div>');
      } else csp = '<div class="empty">Președintele nu a adăugat încă obiectivele în Club Success Plan.</div>';
      return '<div class="mandate-plans"><div class="mandate-plans" data-no-tr>' + plans + '</div><div class="mandate-progress"><h3 class="sig-t">Progres în Club Success Plan</h3>' + csp + '</div></div>';
    },
    // One row per member: current path and level, from the club export and the profiles edited in Membri
    pathRoster: function () {
      var ppl = WS.ctx.people.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ro'); });
      if (!ppl.length) return '<div class="empty">Lista de membri nu e încă importată.</div>';
      var withPath = 0;
      var rows = ppl.map(function (p) {
        var ps = (p.pathways && p.pathways.paths) || [], cur = ps[0];
        if (cur) withPath++;
        var lvl = cur ? cur.completed : 0;
        return '<tr data-pr-name="' + esc(nk(p.name)) + '" data-pr-path="' + esc(cur ? cur.code : '') + '" data-pr-lvl="' + (cur ? lvl : '') + '"><td data-l="Membru">' + who(p.name) + '</td>' +
          '<td data-l="Path">' + (cur ? esc(cur.name) + (ps.length > 1 ? ' <span class="muted small">+' + (ps.length - 1) + '</span>' : '') : '<span class="muted">fără path</span>') + '</td>' +
          '<td data-l="Nivel">' + (cur ? '<span class="lvl lvl-sm">' + [1, 2, 3, 4, 5].map(function (i) { return '<i class="' + (i <= lvl ? 'on' : '') + '"></i>'; }).join('') + '</span> <span class="small">' + lvl + '/5</span>' : '<span class="muted">-</span>') + '</td></tr>';
      }).join('');
      var at = WS.ctx.rosterAt ? 'Actualizat ' + esc(fmtDate(new Date(WS.ctx.rosterAt).toLocaleDateString('en-CA', { timeZone: 'Europe/Bucharest' }))) + '. ' : '';
      // Filters: name, path, level (done in the browser, see bindPathRoster)
      var codes = {};
      ppl.forEach(function (p) { ((p.pathways && p.pathways.paths) || []).slice(0, 1).forEach(function (x) { codes[x.code] = x.name; }); });
      var opts = Object.keys(codes).sort(function (a, b) { return codes[a].localeCompare(codes[b], 'ro'); }).map(function (c) { return '<option value="' + esc(c) + '">' + esc(codes[c]) + '</option>'; }).join('');
      var filters = '<div class="pr-filters">' +
        '<input class="in" type="search" data-pr="name" placeholder="Caută după nume" aria-label="Caută după nume" />' +
        '<select class="in" data-pr="path" aria-label="Path"><option value="">Toate path-urile</option>' + opts + '<option value="-">Fără path</option></select>' +
        '<select class="in" data-pr="lvl" aria-label="Nivel"><option value="">Toate nivelurile</option>' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<option value="' + i + '">' + i + '/5 finalizate</option>'; }).join('') + '</select></div>';
      return '<p class="muted small" style="margin:0 0 8px">' + withPath + ' din ' + ppl.length + ' membri au un path. ' + at + 'Nivelul arată câte niveluri sunt finalizate.</p>' + filters +
        '<p class="muted small pr-none" hidden style="margin:8px 0">Niciun membru nu se potrivește filtrelor.</p>' +
        '<div class="tscroll"><table class="table ws-table path-roster"><thead><tr><th>Membru</th><th>Path</th><th>Nivel</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    },
    // Mentors written on members' profiles (Membri) that the list below does not have yet
    mentorPairs: function () {
      var list = wsItems('vpe', 'mentorat') || [];
      var have = function (p) { return list.some(function (x) { return nk(x.f.mentee) === nk(p.name); }); };
      var extra = WS.ctx.people.filter(function (p) { return p.mentor && !have(p); }).sort(function (a, b) { return a.mentor.localeCompare(b.mentor, 'ro'); });
      if (!extra.length) return '';
      return '<div class="muted small" style="margin-bottom:4px">Din profilurile membrilor</div><div class="tscroll"><table class="table ws-table"><thead><tr><th>Mentor</th><th>Mentee</th></tr></thead><tbody>' +
        extra.map(function (p) { return '<tr><td data-l="Mentor">' + who(p.mentor) + '</td><td data-l="Mentee">' + who(p.name) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    },
    // The open cards of the idea board, grouped by the officer who owns them
    tasksByRole: function () {
      var o = WS.ctx.officers, today = todayYmd(), groups = {}, other = [];
      WS.ctx.board.cards.forEach(function (c) {
        if (c.col === 'done') return;
        var pos = RS.POS.filter(function (p) { return o[p] && c.owner && nk(o[p]) === nk(c.owner); })[0];
        if (pos) (groups[pos] = groups[pos] || []).push(c); else other.push(c);
      });
      var card = function (c, showOwner) {
        return '<div class="li"><div class="grow small">' + esc(c.title) + (showOwner ? '<div class="muted">' + esc(c.owner || 'fără responsabil') + '</div>' : '') + '</div>' +
          (c.due ? '<span class="pill' + (c.due < today ? ' bad' : '') + '">' + esc(fmtDate(c.due)) + '</span>' : '') + '</div>';
      };
      var grp = function (label, sub, list, showOwner) {
        return '<div class="task-grp"><div class="task-h"><span class="pill">' + label + '</span>' + (sub ? ' <span class="small">' + esc(sub) + '</span>' : '') + ' <span class="muted small">' + list.length + '</span></div><div class="list">' + list.map(function (c) { return card(c, showOwner); }).join('') + '</div></div>';
      };
      var html = RS.POS.filter(function (p) { return groups[p]; }).map(function (p) { return grp(RS.POS_SHORT[p], o[p], groups[p], false); }).join('') +
        (other.length ? grp('Alții', '', other, true) : '');
      return html || '<div class="empty">Board-ul nu are carduri deschise.</div>';
    },
    // Before the next board meeting: the officer's topics and an update on each of their open cards
    boardPrep: function () {
      var P = WS.ctx.prep, pos = WPOS, o = WS.ctx.officers, name = o[pos];
      if (!P || !P.meeting) return bpNone();
      var e = P.sent[pos], can = canEditWs(pos) && !!name;
      var head = bpWhen(P.meeting, e ? '<span class="pill good">Trimis' + (e.at ? ' ' + esc(fmtDM(new Date(e.at).toLocaleDateString('en-CA'))) : '') + '</span>' : '<span class="pill gold">De trimis</span>');
      if (!can) return head + (e ? bpEntry(e) : '<div class="empty">' + (name ? '<span data-no-tr>' + esc(name.split(' ')[0]) + '</span> <span>n-a trimis încă.</span>' : 'Funcția nu are ofițer.') + '</div>');
      var prev = {}; ((e && e.tasks) || []).forEach(function (t) { prev[t.id] = t; });
      var cards = WS.ctx.board.cards.filter(function (c) { return c.col !== 'done' && nk(c.owner) === nk(name); }), today = todayYmd();
      var topics = e && e.topics && e.topics.length ? e.topics : [''];
      var wrap = function (form) { return e ? bpEntry(e) + '<details class="bp-edit"><summary class="btn btn-ghost btn-sm">Editează ce ai trimis</summary>' + form + '</details>' : form; };
      return head + wrap('<form class="stack bp-form" data-bp="' + pos + '" data-meeting="' + esc(P.meeting.id) + '">' +
        '<div><span class="lbl">Subiecte de discutat</span><div class="bp-topics">' + topics.map(bpTopic).join('') + '</div>' +
        '<button type="button" class="btn btn-ghost btn-xs" data-bp-add style="margin-top:6px">+ Subiect</button></div>' +
        '<label class="check"><input type="checkbox" name="none"' + (e && e.none ? ' checked' : '') + ' /><span>Nu am subiecte de data asta</span></label>' +
        '<div><span class="lbl">Taskurile tale din board</span>' + (cards.length ? '<div class="bp-tasks">' + cards.map(function (c) {
          var pv = prev[c.id] || {};
          return '<div class="bp-task" data-card="' + esc(c.id) + '"><div class="bp-task-t"><b data-no-tr>' + esc(c.title) + '</b>' + (c.due ? ' <span class="pill' + (c.due < today ? ' bad' : '') + '">' + esc(fmtDate(c.due)) + '</span>' : '') + '</div>' +
            '<select class="in in-sm" name="col" aria-label="Status">' + WS.ctx.board.cols.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === c.col ? ' selected' : '') + '>' + esc(x.title) + '</option>'; }).join('') + '</select>' +
            '<input class="in in-sm" name="note" maxlength="600" placeholder="Ce s-a întâmplat de data trecută" value="' + esc(pv.note || '') + '" /></div>';
        }).join('') + '</div><p class="muted small" style="margin:6px 0 0">Statusul ales mută și cardul în board.</p>' : '<div class="empty">Nu ai carduri deschise în board.</div>') + '</div>' +
        '<div class="row" style="justify-content:flex-end"><button class="btn btn-gold btn-sm">' + (e ? 'Actualizează' : pos === 'sec' ? 'Salvează' : 'Trimite secretarului') + '</button></div></form>');
    },
    // The secretary's view: who has sent, and everything sent, ready to copy into the meeting's agenda
    boardPrepAll: function () {
      var P = WS.ctx.prep, o = WS.ctx.officers;
      if (!P || !P.meeting) return bpNone();
      var who = RS.POS.filter(function (p) { return o[p]; }), got = who.filter(function (p) { return P.sent[p]; });
      var missOthers = who.filter(function (p) { return p !== 'sec' && !P.sent[p]; }).length;
      var remind = missOthers && canEditWs('sec') ? '<button type="button" class="btn btn-ghost btn-sm" data-bp-remind>Amintește-le pe email (' + missOthers + ')</button>' : '';
      return bpWhen(P.meeting, '<span class="pill' + (got.length === who.length ? ' good' : ' gold') + '">' + got.length + ' / ' + who.length + ' <span>au trimis</span></span>') +
        '<div class="bp-chips">' + who.map(function (p) { return '<span class="pill' + (P.sent[p] ? ' good' : '') + '" title="' + esc(o[p]) + '">' + (P.sent[p] ? '✓ ' : '') + RS.POS_SHORT[p] + '</span>'; }).join('') + '</div>' +
        (got.length ? got.map(function (p) {
          return '<div class="bp-off"><div class="bp-off-h"><span class="pill">' + RS.POS_SHORT[p] + '</span> <b data-no-tr>' + esc(o[p]) + '</b></div>' + bpEntry(P.sent[p]) + '</div>';
        }).join('') + '<div class="row" style="justify-content:flex-end;margin-top:10px">' + remind + '<button type="button" class="btn btn-ghost btn-sm" data-bp-copy>Copiază ca agendă</button></div>'
          : '<div class="empty">Niciun ofițer n-a trimis încă.</div>' + (remind ? '<div class="row" style="justify-content:flex-end;margin-top:10px">' + remind + '</div>' : ''));
    },
    checklist: function () {
      var items = wsItems('saa', 'checklist') || [], m = WS.ctx.meetings[0];
      if (!m) return '';
      var done = ((WS.dash.saa.state.checklist || {})[m.date]) || [], can = canEditWs('saa');
      var grp = function (w) { return items.filter(function (x) { return (x.f.cand || 'înainte') === w; }); };
      return '<p class="small" style="margin:0 0 8px"><b>' + esc(fmtDate(m.date, true)) + '</b> · ' + done.length + '/' + items.length + ' bifate</p>' + ['înainte', 'după'].map(function (w) {
        var g = grp(w); if (!g.length) return '';
        return '<div class="muted small" style="margin:8px 0 4px;text-transform:uppercase;letter-spacing:.08em">' + w + ' ședință</div>' + g.map(function (x) {
          return '<label class="check"><input type="checkbox" data-chk="' + x.id + '"' + (done.indexOf(x.id) >= 0 ? ' checked' : '') + (can ? '' : ' disabled') + ' /><span class="grow">' + esc(x.f.pas) + '</span>' + (can ? '<button type="button" class="btn btn-ghost btn-xs ico-btn" data-row="saa|checklist|' + x.id + '" aria-label="Editează pasul">✎</button>' : '') + '</label>';
        }).join('');
      }).join('');
    },
  };

  /* ── Per-role headline: the 4 indicators and the signature visual from each mock-up ── */
  var pct = function (a, b) { return b ? Math.round(a / b * 100) + '%' : '-'; };
  function sumF(list, k, pred) { return (list || []).filter(pred || function () { return true; }).reduce(function (s, x) { return s + (+x.f[k] || 0); }, 0); }
  function mandateProgress() {
    var ob = wsItems('pres', 'obiective') || [];
    if (!ob.length) return null;
    return Math.round(ob.reduce(function (s, x) { return s + (x.f.status === 'atins' ? 100 : Math.min(100, +x.f.progres || 0)); }, 0) / ob.length);
  }
  // The DCP section: where the numbers come from, and "Actualizează acum"
  function dcpSyncLine() {
    var d = WS && WS.dcpSync;
    return '<div class="dcp-sync small"><span>' + (d ? '<b>' + d.met + '/10</b> obiective atinse, ' + d.toDate + ' membri (bază ' + d.base + ', ' + (d.net >= 0 ? '+' : '') + d.net + '). ' + syncedAt(d.at).replace('preluat', 'Preluat') + '; se actualizează zilnic la 7:00. <a href="' + esc(d.url) + '" target="_blank" rel="noopener">Raportul oficial ↗</a>'
      : 'Obiectivele se preiau zilnic la 7:00 de pe dashboards.toastmasters.org.') + '</span><button class="btn btn-ghost btn-xs" type="button" id="dcp-sync">Actualizează acum</button></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#dcp-sync'); if (!b) return;
    b.disabled = true; b.textContent = 'Se preiau…';
    api('dcp-sync', {}).then(function (r) { toast('DCP actualizat: ' + r.met + '/10 obiective.'); route(); }).catch(function (err) { b.disabled = false; b.textContent = 'Actualizează acum'; fail(err); });
  });
  function dcpDone() { return WS && WS.dcpSync ? WS.dcpSync.met : (wsItems('pres', 'dcp') || []).filter(function (x) { return +x.f.tinta && +x.f.realizat >= +x.f.tinta; }).length; }
  function money() {
    var reg = wsItems('treas', 'registru');
    if (!reg) return null;
    var inc = sumF(reg, 'suma', function (x) { return x.f.tip !== 'cheltuială'; }), out = sumF(reg, 'suma', function (x) { return x.f.tip === 'cheltuială'; });
    return { inc: inc, out: out, bal: inc - out };
  }
  var KPI = {
    pres: function () {
      var mp = mandateProgress(), m = money(), ob = wsItems('pres', 'obiective') || [];
      return [kpi('Membri activi', WS.ctx.people.filter(function (p) { return p.lastRole && p.lastRole >= daysAgo(90); }).length, 'din ' + WS.ctx.members + ', cu rol în 90 de zile'),
        kpi('Progres obiective', mp == null ? '-' : mp + '%', ob.length + (ob.length === 1 ? ' obiectiv în Club Success Plan' : ' obiective în Club Success Plan')),
        kpi('Progres DCP', dcpDone() + '/10', 'obiective DCP atinse'),
        kpi('Situație financiară', m ? lei(m.bal) : '-', m ? 'sold din registru' : 'la Trezorier')];
    },
    vpm: function () {
      var inv = wsItems('vpm', 'invitati'), lim = daysAgo(30), active = WS.ctx.people.filter(function (p) { return p.lastRole && p.lastRole >= daysAgo(60); }).length;
      return [kpi('Invitați noi', inv ? inv.filter(function (x) { return (x.f.vizita || ymdOf(new Date(x.at || 0))) >= lim; }).length : '-', 'ultimele 30 de zile'),
        kpi('Rată de conversie', inv ? pct(inv.filter(function (x) { return x.f.etapa === 'membru'; }).length, inv.length) : '-', 'invitați deveniți membri'),
        kpi('Rată de retenție', pct(active, WS.ctx.members), 'membri cu rol în 60 de zile'),
        kpi('Membri noi', (wsItems('vpm', 'noi') || []).length, 'în onboarding')];
    },
    vpe: function () {
      var m0 = WS.ctx.meetings[0] || { open: 0 };
      return [kpi('Discursuri susținute', WS.ctx.people.reduce(function (s, p) { return s + (p.speeches || 0); }, 0), 'din agende și istoric'),
        kpi('Niveluri finalizate', WS.ctx.people.reduce(function (s, p) { return s + ((p.pathways && p.pathways.paths) || []).reduce(function (t, x) { return t + (x.completed || 0); }, 0); }, 0), 'pe toate path-urile membrilor'),
        (function () { var rc = m0.slots ? roleCount(m0) : { free: m0.open, spFree: 0 }; return kpi('Roluri disponibile', rc.free, (rc.spFree ? '+' + rc.spFree + (rc.spFree === 1 ? ' discurs liber · ' : ' discursuri libere · ') : '') + (m0.date ? 'la ședința din ' + esc(fmtDate(m0.date)) : '')); })(),
        kpi('Mentorate active', (wsItems('vpe', 'mentorat') || []).filter(function (x) { return x.f.status === 'activ'; }).length, (wsItems('vpe', 'mentorat') || []).filter(function (x) { return x.f.status === 'de alocat mentor'; }).length + ' fără mentor')];
    },
    vppr: function () {
      var c = wsItems('vppr', 'content') || [], inv = wsItems('vpm', 'invitati');
      return [kpi('Postări planificate', c.filter(function (x) { return x.f.etapa !== 'publicat'; }).length, 'în content calendar'),
        kpi('Publicate', c.filter(function (x) { return x.f.etapa === 'publicat'; }).length, 'postări'),
        kpi('Spre aprobare', c.filter(function (x) { return x.f.etapa === 'aprobare'; }).length, 'așteaptă un ok'),
        kpi('Invitați atrași', inv ? inv.filter(function (x) { return ['Facebook', 'Instagram', 'LinkedIn', 'site'].indexOf(x.f.sursa) >= 0; }).length : '-', inv ? 'din social media și site' : 'vizibil la VPM')];
    },
    treas: function () {
      var m = money(), cot = wsItems('treas', 'cotizatii') || [];
      var dec = wsItems('treas', 'deconturi') || [], st = function (s) { return dec.filter(function (x) { return x.f.status === s; }).length; };
      return [kpi('Sold disponibil', m ? '<span style="color:' + (m.bal < 0 ? 'var(--bad)' : 'var(--good)') + '">' + lei(m.bal) + '</span>' : '-'),
        kpi('Deconturi de plătit', st('aprobat'), st('de aprobat') ? st('de aprobat') + ' la Președinte' : 'aprobate, neplătite'), kpi('Cheltuieli', m ? lei(m.out) : '-', m ? 'venituri ' + lei(m.inc) : ''),
        kpi('Cotizații restante', cot.filter(function (x) { return x.f.status === 'de plătit' || x.f.status === 'întârziat'; }).length, cot.filter(function (x) { return x.f.status === 'întârziat'; }).length + ' întârziate')];
    },
    saa: function () {
      var ch = wsItems('saa', 'checklist') || [], m0 = WS.ctx.meetings[0], done = m0 ? (((WS.dash.saa.state.checklist || {})[m0.date]) || []).length : 0;
      return [kpi('Obiecte în inventar', sumF(wsItems('saa', 'inventar'), 'cantitate') || (wsItems('saa', 'inventar') || []).length),
        kpi('Pregătire ședință', done + '/' + ch.length, m0 ? esc(fmtDate(m0.date)) : ''),
        kpi('Rezervări locație', (wsItems('saa', 'locatii') || []).filter(function (x) { return x.f.rezervare && x.f.rezervare >= todayYmd(); }).length, 'viitoare'),
        kpi('Necesar achiziții', (wsItems('saa', 'achizitii') || []).filter(function (x) { return ['cumpărat', 'respins'].indexOf(x.f.status) < 0; }).length, 'cereri deschise')];
    },
    sec: function () {
      var pv = wsItems('sec', 'pv') || [], dec = wsItems('sec', 'decizii') || [], soon = ymdOf(new Date(Date.now() + 14 * 86400000));
      return [kpi('Minute', pv.length, pv.filter(function (x) { return x.f.status === 'ciornă'; }).length + ' ciorne'),
        kpi('Documente oficiale', (wsItems('sec', 'documente') || []).length),
        kpi('Decizii board', dec.filter(function (x) { return x.f.status !== 'gata'; }).length, 'în lucru, din ' + dec.length),
        kpi('Termene', dec.filter(function (x) { return x.f.termen && x.f.termen <= soon && x.f.status !== 'gata'; }).length, 'în 14 zile sau depășite')];
    },
    ipp: function () {
      var h = wsItems('ipp', 'handover') || [];
      return [kpi('Istoric mandate', (wsItems('ipp', 'istoric') || []).length),
        kpi('Progres handover', pct(h.filter(function (x) { return x.f.status === 'gata'; }).length, h.length), h.length + ' pași'),
        kpi('Succesiune', (wsItems('ipp', 'succesiune') || []).length, 'funcții discutate pentru mandatul următor'),
        kpi('Recomandări', (wsItems('ipp', 'recomandari') || []).length, (wsItems('ipp', 'recomandari') || []).filter(function (x) { return x.f.status === 'implementată'; }).length + ' implementate')];
    },
  };
  // Board meeting preparation: shared pieces of the two widgets above
  function canEditRow(pos, key) { return canEditWs(pos) || (pos === 'pres' && key === 'sedinte' && WS.pos === 'sec'); }
  function bpNone() {
    return '<div class="empty">Nicio ședință de board programată.' + (canEditRow('pres', 'sedinte') ? ' <button type="button" class="btn btn-ghost btn-xs" data-bm-new>Programează una</button>' : ' O programează Președintele sau secretarul.') + '</div>';
  }
  // When and where the meeting is: the day (and how far), the time, the format and place, the online link, Google Calendar
  var BM_FMT = { fizic: 'Fizic', online: 'Online', hibrid: 'Hibrid' };
  function bpWhen(m, pill) {
    var days = Math.round((new Date(m.date + 'T12:00:00') - new Date(todayYmd() + 'T12:00:00')) / 864e5);
    var place = m.format === 'online' ? '' : m.loc;
    return '<p class="bp-when"><span class="muted small">Ședința de board</span> <b>' + esc(fmtDate(m.date, true)) + (m.time ? ', ' + esc(m.time) : '') + '</b> <span class="muted small">' + (days <= 0 ? 'azi' : days === 1 ? 'mâine' : 'în ' + days + ' zile') + '</span> ' + pill + '</p>' +
      '<p class="bp-where">' + (m.format ? '<span class="pill">' + BM_FMT[m.format] + '</span>' : '') +
      (place ? '<a href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(place) + '" target="_blank" rel="noopener" data-no-tr>' + esc(place) + '</a>' : '') +
      (m.link ? '<a class="btn btn-gold btn-xs" href="' + esc(m.link) + '" target="_blank" rel="noopener">Intră online ↗</a>' : '') +
      '<a class="btn btn-ghost btn-xs" href="' + esc(bpCal(m)) + '" target="_blank" rel="noopener">Adaugă în Google Calendar</a></p>';
  }
  // The same link as in the emails (api/dash.js, boardCalUrl): 90 minutes from the time, or the whole day
  function bpCal(m) {
    var d = m.date.replace(/-/g, ''), pad = function (n) { return ('0' + n).slice(-2); }, dates;
    if (m.time) { var hm = m.time.split(':'), s0 = +hm[0] * 60 + +hm[1], e0 = Math.min(23 * 60 + 59, s0 + 90); dates = d + 'T' + pad(Math.floor(s0 / 60)) + pad(s0 % 60) + '00/' + d + 'T' + pad(Math.floor(e0 / 60)) + pad(e0 % 60) + '00'; }
    else { var n = new Date(m.date + 'T12:00:00'); n.setDate(n.getDate() + 1); dates = d + '/' + ymdOf(n).replace(/-/g, ''); }
    var where = m.format === 'online' ? m.link : m.loc;
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Ședința de board, Timișoara Toastmasters') + '&dates=' + dates + '&ctz=Europe%2FBucharest' +
      (where ? '&location=' + encodeURIComponent(where) : '') + (m.link ? '&details=' + encodeURIComponent('Link online: ' + m.link) : '');
  }
  function bpTopic(t) {
    return '<div class="bp-topic"><textarea class="in" rows="2" maxlength="500" aria-label="Subiect">' + esc(t) + '</textarea><button type="button" class="btn btn-ghost btn-xs" data-bp-del aria-label="Șterge subiectul" title="Șterge subiectul">×</button></div>';
  }
  var bpCol = function (id) { return ((WS.ctx.board.cols.filter(function (c) { return c.id === id; })[0]) || {}).title || id; };
  function bpEntry(e) {
    return (e.topics && e.topics.length ? '<ol class="bp-list" data-no-tr>' + e.topics.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' : '<p class="muted small" style="margin:4px 0">Nu are subiecte de data asta.</p>') +
      (e.tasks && e.tasks.length ? '<div class="muted small" style="margin-top:6px">Taskuri</div><ul class="bp-list">' + e.tasks.map(function (t) {
        return '<li><b data-no-tr>' + esc(t.title) + '</b> <span class="pill">' + esc(bpCol(t.col)) + '</span>' + (t.note ? ' <span class="muted" data-no-tr>' + esc(t.note) + '</span>' : '') + '</li>';
      }).join('') + '</ul>' : '');
  }
  // Plain text for the meeting's agenda or the minutes
  function bpText() {
    var P = WS.ctx.prep, M = P.meeting, o = WS.ctx.officers, who = RS.POS.filter(function (p) { return o[p]; });
    var L = ['Ședința de board, ' + fmtDate(M.date, true) + (M.time ? ', ' + M.time : '') + (M.format === 'online' ? ', online' : M.loc ? ', ' + M.loc + (M.format === 'hibrid' ? ' și online' : '') : '')];
    if (M.link) L.push('Link online: ' + M.link);
    L.push('', 'Subiecte');
    who.forEach(function (p) { var e = P.sent[p]; if (e && e.topics && e.topics.length) { L.push(RS.POS_SHORT[p] + ' (' + o[p] + ')'); e.topics.forEach(function (t) { L.push('- ' + t); }); } });
    L.push('', 'Update la taskuri');
    who.forEach(function (p) { var e = P.sent[p]; if (e && e.tasks && e.tasks.length) { L.push(RS.POS_SHORT[p] + ' (' + o[p] + ')'); e.tasks.forEach(function (t) { L.push('- ' + t.title + ': ' + bpCol(t.col) + (t.note ? '. ' + t.note : '')); }); } });
    var miss = who.filter(function (p) { return !P.sent[p]; });
    if (miss.length) L.push('', 'N-au trimis: ' + miss.map(function (p) { return RS.POS_SHORT[p] + ' (' + o[p] + ')'; }).join(', '));
    return L.join('\n');
  }
  function bindPrep(form) {
    var box = form.querySelector('.bp-topics');
    form.querySelector('[data-bp-add]').onclick = function () { box.insertAdjacentHTML('beforeend', bpTopic('')); box.lastElementChild.querySelector('textarea').focus(); };
    box.onclick = function (e) {
      var b = e.target.closest('[data-bp-del]'); if (!b) return;
      if (box.children.length > 1) b.parentNode.remove(); else b.parentNode.querySelector('textarea').value = '';
    };
    form.onsubmit = function (e) {
      e.preventDefault();
      var topics = [].map.call(box.querySelectorAll('textarea'), function (t) { return t.value.trim(); }).filter(Boolean), none = form.elements.none.checked;
      if (!topics.length && !none) return toast('Scrie cel puțin un subiect sau bifează „Nu am subiecte de data asta”.', true);
      var tasks = [].map.call(form.querySelectorAll('[data-card]'), function (r) { return { id: r.dataset.card, col: r.querySelector('[name="col"]').value, note: r.querySelector('[name="note"]').value }; });
      var btn = form.querySelector('.btn-gold'); btn.disabled = true;
      api('prep-save', { pos: form.dataset.bp, meeting: form.dataset.meeting, topics: topics, none: none, tasks: tasks }).then(function (r) {
        WS.ctx.prep = r.prep; WS.ctx.board = r.board; drawWs();
        toast((form.dataset.bp === 'sec' ? 'Salvat.' : 'Trimis secretarului.') + (r.moved ? ' Am mutat și ' + (r.moved === 1 ? 'un card' : r.moved + ' carduri') + ' în board.' : ''));
      }).catch(function (x) { btn.disabled = false; if (x.status === 409 && x.data && x.data.prep) { WS.ctx.prep = x.data.prep; drawWs(); } fail(x); });
    };
  }

  // "1/6 roluri · 1/3 discursuri": the pill text for a meeting, by roleCount's rule
  function freeShort(rc) {
    return [rc.free ? rc.free + '/' + rc.total + ' roluri libere' : '', rc.spFree ? rc.spFree + '/' + rc.spTotal + ' discursuri libere' : ''].filter(Boolean).join(' · ');
  }
  // The one picture each mock-up has
  var SIGNATURE = {
    pres: function () {
      var ob = (wsItems('pres', 'obiective') || []).slice(0, 5);
      return '<h3 class="sig-t">Obiective mandat</h3>' + (ob.length ? ob.map(function (x) { var v = x.f.status === 'atins' ? 100 : Math.min(100, +x.f.progres || 0); return bar(esc(x.f.titlu || 'obiectiv') + (x.f.resp ? ' <span class="muted small">' + esc(x.f.resp) + '</span>' : ''), v, 100).replace('<b>' + v + '</b>', '<b>' + v + '%</b>'); }).join('') : '<div class="empty">Adaugă obiectivele mandatului în Club Success Plan.</div>');
    },
    vpm: function () { return '<h3 class="sig-t">Membership funnel</h3>' + WIDGETS.funnel(); },
    vpe: function () {
      var m = WS.ctx.meetings[0];
      if (!m || !m.slots) return '';
      var rcm = roleCount(m);
      return '<h3 class="sig-t">Agenda următoarei ședințe <span class="pill' + (rcm.free || rcm.spFree ? ' gold' : ' good') + '">' + (rcm.free || rcm.spFree ? freeShort(rcm) : 'completă') + '</span></h3><div class="agenda-mini">' + m.slots.map(function (x) {
        var P = x.pending, pn = P ? (P.name || x.name || 'golire') : '';
        var note = P && P.remove ? '<div class="muted small">Sheet: rol golit</div>' : P && P.replace ? '<div class="muted small">Sheet: ' + esc(P.name) + ' în loc</div>' : P ? '<div class="muted small am-wait">' + (P.from === 'sheet' ? 'din sheet' : 'așteaptă aprobarea') + '</div>' : '';
        return '<div class="am-row"><span class="muted small">' + esc(x.label) + '</span><span class="grow">' + (x.name ? who(x.name, 20) : P ? who(P.name, 20) : '<i class="muted">liber</i>') + note + '</span>' + (P ? '<span class="pill wait">' + (P.from === 'sheet' ? 'Din sheet' : 'Așteaptă') + '</span>' : x.name ? '<span class="pill good">Confirmat</span>' : '<span class="pill gold">Disponibil</span>') + rvBtns(m.date, x.slot, x.label, x.name, pn) + '</div>';
      }).join('') + '</div>';
    },
    vppr: function () { return '<h3 class="sig-t">Content pipeline</h3>' + WIDGETS.contentPipeline(); },
    saa: function (inWs) { return '<h3 class="sig-t">Checklist logistică ședință' + (inWs && canEditWs('saa') ? ' <button class="btn btn-ghost btn-xs" data-add="checklist" style="margin-left:auto">+ Pas</button>' : '') + '</h3>' + WIDGETS.checklist(); },
    sec: function () {
      var dec = (wsItems('sec', 'decizii') || []).filter(function (x) { return x.f.status !== 'gata'; }).slice(0, 6);
      return '<h3 class="sig-t">Decizii de urmărit</h3>' + (dec.length ? '<div class="list">' + dec.map(function (x) { return '<div class="li"><div class="grow"><b>' + esc(x.f.decizie || '') + '</b><div class="muted small">' + esc([x.f.resp, x.f.termen ? 'până la ' + fmtDate(x.f.termen) : ''].filter(Boolean).join(' · ')) + '</div></div>' + pillOf(x.f.status || 'de făcut') + '</div>'; }).join('') + '</div>' : '<div class="empty">Nicio decizie deschisă.</div>');
    },
    ipp: function () {
      // The board in three tiers along a gold spine: leadership (President, IPP), the three VPs, the team.
      // Each card links to the role's dashboard; the viewer's own role is outlined.
      var o = WS.ctx.officers, SUB = { pres: 'Conduce clubul', ipp: 'Președinte anterior', vpe: 'Educație', vpm: 'Membri', vppr: 'Promovare', treas: 'Finanțe', sec: 'Evidențe', saa: 'Logistică' };
      var card = function (p, lead) {
        var n = o[p] || '';
        return '<a class="bm-n' + (lead ? ' lead' : '') + (me && me.pos === p ? ' me' : '') + '" href="#rol/' + p + '" data-pos="' + p + '">' +
          '<span class="avatar">' + (n ? face(n) : '?') + '</span><span class="bm-t"><b>' + RS.POS_SHORT[p] + '</b><small>' + esc(n ? n.split(' ')[0] : 'liber') + ' · <span>' + SUB[p] + '</span></small></span></a>';
      };
      var tier = function (label, list, cls) { return '<div class="bm-tier"><span class="bm-lbl">' + label + '</span><div class="bm-row ' + cls + '">' + list.join('') + '</div></div>'; };
      return '<h3 class="sig-t">Boardul, dintr-o privire <span class="pill gold" style="margin-left:auto">2026-2027</span></h3><div class="bmap" role="list" aria-label="Boardul clubului">' +
        tier('Conducere', [card('pres', true), card('ipp')], 'bm-lead') +
        tier('Vicepreședinți', [card('vpe'), card('vpm'), card('vppr')], 'bm-3') +
        tier('Echipa', [card('sec'), card('treas'), card('saa')], 'bm-3') + '</div>';
    },
  };

  // Top of "Acasă": the common frame from the mock-ups (greeting, mandate, next meeting, mandate progress)
  // and, under it, the person's own dashboard: the role's 4 indicators and its picture, or the member's journey.
  var PREP = { saa: ['#rol/saa', 'Checklist logistică'], vpe: ['#rol/vpe', 'Rolurile libere'], vppr: ['#rol/vppr', 'Promovarea ședinței'], sec: ['#formulare', 'Prezență și formulare'], treas: ['#rol/treas', 'Cotizații'], vpm: ['#rol/vpm', 'Invitați și follow-up'], pres: ['#rol/pres', 'Aprobări'], ipp: ['#rol/ipp', 'Handover'] };
  // DCP on Acasă: goals met out of 10 and how many are missing for the next level
  var DCP_LEVELS = [[5, 'Distinguished'], [7, 'Select Distinguished'], [9, 'President’s Distinguished'], [10, 'Smedley Distinguished']];
  // When the daily sync with toastmasters.org ran: "preluat azi la 07:00"
  var syncedAt = function (t) { var d = new Date(t), today = new Date().toDateString() === d.toDateString(); return 'preluat de pe toastmasters.org ' + (today ? 'azi' : fmtDM(d.toLocaleDateString('en-CA'))) + ' la ' + d.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }); };
  function dcpCard(dcp, members) {
    if (!dcp) return '';
    var n = dcp.done, nxt = DCP_LEVELS.filter(function (l) { return n < l[0]; })[0], got = DCP_LEVELS.filter(function (l) { return n >= l[0]; }).pop();
    var cells = '';
    for (var i = 1; i <= 10; i++) cells += '<i class="' + (i <= n ? 'on' : '') + (DCP_LEVELS.some(function (l) { return l[0] === i; }) ? ' mark' : '') + '"></i>';
    return '<section class="card dcp-card"><h2><span>Progres DCP</span>' + (officer() ? '<a class="btn btn-ghost btn-xs" href="#rol/pres">Detalii</a>' : '') + '</h2>' +
      '<div class="dcp-big"><b>' + n + '</b><span class="muted">/10 obiective atinse' + (got ? ' · nivel <b style="color:var(--text)">' + got[1] + '</b>' : '') + '</span></div>' +
      '<div class="dcp-cells" aria-hidden="true">' + cells + '</div>' +
      '<div class="dcp-legend muted small">' + DCP_LEVELS.map(function (l) { return '<span' + (n >= l[0] ? ' class="ok"' : '') + '>' + l[0] + ': ' + l[1].replace(' Distinguished', '') + '</span>'; }).join('') + '</div>' +
      '<p class="dcp-next">' + (nxt ? 'Mai ' + (nxt[0] - n === 1 ? 'lipsește <b>1 obiectiv</b>' : 'lipsesc <b>' + (nxt[0] - n) + ' obiective</b>') + ' până la <b>' + nxt[1] + '</b>.' : 'Toate nivelurile sunt atinse.') + '</p>' +
      '<p class="muted small" style="margin:0">Pe lângă obiective contează și numărul de membri. Acum: ' + (dcp.at ? dcp.members + ' membri (bază ' + dcp.base + ', ' + (dcp.members - dcp.base >= 0 ? '+' : '') + (dcp.members - dcp.base) + ')' : members + ' membri') + '.' +
      (dcp.at ? ' <span>' + syncedAt(dcp.at) + '.</span>' : '') + '</p></section>';
  }
  // Propoziția de sub salut: ce contează acum pentru tine la următoarea ședință
  // Acasă: cu DCP (Președintele), DCP + scurtături în stânga și restul în dreapta;
  // fără DCP, scurtăturile pe toată lățimea și cardurile împărțite egal pe două coloane
  function homeCols(dcpHtml, tilesHtml, cards) {
    var col = function (list) { return '<div class="stack" style="gap:16px">' + list.join('') + '</div>'; };
    if (dcpHtml) return '<div class="home">' + col([dcpHtml, tilesHtml]) + col(cards) + '</div>';
    // Desktop: the three short cards beside the long leaderboard (both columns end level), the committee across the full width below
    // without the long card (a member's empty Top 5), the short ones share the two columns
    if (!cards[3]) {
      var short = cards.slice(0, 3).filter(Boolean);
      return tilesHtml + '<div class="home home-even">' + col(short.filter(function (x, i) { return i % 2 === 0; })) + col(short.filter(function (x, i) { return i % 2 === 1; })) + '</div>' +
        (cards.length > 4 ? '<div class="home-wide">' + cards.slice(4).join('') + '</div>' : '');
    }
    return tilesHtml + '<div class="home home-even home-bal">' + col(cards.slice(0, 3)) + col(cards.slice(3, 4)) + '</div>' +
      (cards.length > 4 ? '<div class="home-wide">' + cards.slice(4).join('') + '</div>' : '');
  }
  // Roluri libere „adevărate”: discursurile nu se numără (nu le iei ca pe un rol), iar evaluatorul
  // unui discurs se numără doar când discursul are vorbitor. 6 roluri + 2 discursuri = 8 roluri.
  function roleCount(m) {
    var taken = function (x) { return !!(x && (x.name || (x.pending && !x.pending.remove))); };
    var by = {}; (m.slots || []).forEach(function (x) { by[x.slot] = x; });
    var list = (m.slots || []).filter(function (x) {
      if (/\.speaker$/.test(x.slot)) return false;
      var ev = /^speeches\.(\d+)\.evaluator$/.exec(x.slot);
      return !ev || taken(by['speeches.' + ev[1] + '.speaker']);
    });
    var sp = (m.slots || []).filter(function (x) { return /\.speaker$/.test(x.slot); });
    return { free: list.filter(function (x) { return !taken(x); }).length, total: list.length,
      spFree: sp.filter(function (x) { return !taken(x); }).length, spTotal: sp.length };
  }
  var cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  function heroStatus(next) {
    if (!next) return 'Nicio ședință programată deocamdată.';
    var d = new Date(next.date + 'T12:00:00'), when = d.getDate() + ' ' + MONTHS[d.getMonth()];
    if (next.mine.length) return 'Pe ' + when + ' ești ' + esc(next.mine.join(' și ')) + '.';
    return '';
  }
  function heroHtml(h, first, next, ws, between) {
    var pos = ws ? (ws.pos || 'pres') : '';
    var mp = ws ? mandateProgress() : null;
    var prep = PREP[pos] || ['#formulare', 'Formulare roluri'];
    var nextCard = next ? '<div class="hero-card next-card"><div class="nc-top"><div class="nc-when"><small>Ședința de miercuri</small><b>' + (function () { var d = new Date(next.date + 'T12:00:00'); return d.getDate() + ' ' + MONTHS[d.getMonth()]; })() + '</b></div>' +
      '<div class="nc-time" aria-label="de la 19:30 la 21:00"><b>19:30-21:00</b></div></div>' +
      (function () {
        var rc = roleCount(next);
        var roles = rc.free ? rc.free + '/' + rc.total + ' roluri libere' : 'toate rolurile ocupate';
        var sp = rc.spTotal ? ' · ' + (rc.spFree ? rc.spFree + '/' + rc.spTotal + (rc.spTotal === 1 ? ' discurs disponibil' : ' discursuri disponibile') : 'toate discursurile ocupate') : '';
        return '<span class="nc-count"><b>' + roles + '</b>' + sp + '</span>';
      })() +
      // Acțiunile: agenda mereu; „Ia un rol” și „Ține un discurs” doar cât mai e ceva liber
      (function () {
        var rc = roleCount(next);
        return '<span class="row nc-actions"><a class="btn btn-gold btn-xs" href="' + (officer() ? '/admin/agenda' : '#roluri') + '">Agenda</a>' +
          (rc.free ? '<a class="btn btn-ghost btn-xs" href="#roluri">Ia un rol</a>' : '') +
          (rc.spFree ? '<a class="btn btn-ghost btn-xs" href="#roluri">Ține un discurs</a>' : '') + '</span>';
      })() + '</div>' : '';
    var third = '';
    // Obiectivele mandatului (Club Success Plan) țin de Președinte, ca DCP-ul
    if (ws && pos === 'pres') third = '<div class="hero-card"><small>Progres obiective mandat</small><b>' + (mp == null ? '-' : mp + '%') + '</b><div class="stat-bar"><i style="width:' + (mp || 0) + '%"></i></div><span class="muted small">' + (mp == null ? '<a href="#rol/pres">Adaugă obiective în Club Success Plan</a>' : (function (n) { return n + (n === 1 ? ' obiectiv în Club Success Plan' : ' obiective în Club Success Plan'); })((wsItems('pres', 'obiective') || []).length)) + '</span></div>';
    // Membrii: path-ul educațional stă în cardul „Activitatea mea”, nu într-un card separat
    // Cifra mare din dreapta (vizibilă doar în stilul Sticlă): câte zile mai sunt până la ședință.
    // Rolurile și discursurile nu apar aici, sunt deja în „Rolurile mele” și „Activitatea mea”.
    var big = '';
    if (next) {
      var days = Math.round((new Date(next.date + 'T12:00:00') - new Date(todayYmd() + 'T12:00:00')) / 864e5);
      big = days <= 0 ? '<div class="hero-big"><b>Azi</b><small>e ședință</small></div>'
        : days === 1 ? '<div class="hero-big"><b>Mâine</b><small>e ședință</small></div>'
        : '<div class="hero-big"><b>' + days + '</b><small>zile până la ședință</small></div>';
    }
    // Urarea de Crăciun, pentru toată lumea, pe 25 și 26 decembrie
    var td = todayYmd().slice(5), xmas = td === '12-25' || td === '12-26'
      ? '<section class="card xmas-card"><span class="xc-ic" aria-hidden="true">🎄</span><div><h2>Crăciun fericit, ' + esc(first) + '!</h2><p>Îți dorim sărbători liniștite, cu oameni dragi aproape și povești spuse pe îndelete.</p><small>Cu drag, Timișoara Toastmasters</small></div></section>' : '';
    var cats = isCatDay() ? '<section class="card cat-card"><span class="xc-ic" aria-hidden="true">🐱</span><div><h2>La mulți ani, ' + esc(first) + '!</h2><p>Îți dorim un an cu mult tors la ureche, somn pe săturate și pisici fericite în jur.</p><small>Cu drag, Timișoara Toastmasters</small></div></section>' : '';
    var hero = cats + xmas + '<section class="hero"><div class="hero-hi"><span class="avatar" style="width:52px;height:52px;font-size:18px;border-radius:16px;overflow:hidden">' + face(me.name) + '</span><div><h2 class="hello">Bine ai revenit, ' + esc(first) + '!</h2><p class="muted hero-status">' + heroStatus(next) + '</p></div></div>' + big +
      '<div class="hero-cards">' + nextCard + third + '</div></section>';
    var mine = '';
    if (ws) {
      var d = RS.D[pos];
      mine = '<section class="card mydash"><h2><span>' + esc(d.t) + '</span><a class="btn btn-ghost btn-xs" href="#rol/' + pos + '">Toate secțiunile</a></h2>' + roleHeadline(pos) +
        '<div class="row ws-quick">' + d.quick.map(function (q, i) { return '<a class="btn ' + (i ? 'btn-ghost' : 'btn-gold') + ' btn-sm" href="' + (/^[#\/]/.test(q[1]) ? q[1] : '#rol/' + pos) + '">' + esc(q[0]) + '</a>'; }).join('') + '</div>' +
        (SIGNATURE[pos] ? '<div class="sig" style="margin-top:16px">' + SIGNATURE[pos]() + '</div>' : '') + '</section>';
    } else if (PM) {
      var hist = PM.history;
      var club = PM.pathways && PM.pathways.paths && PM.pathways.paths[0], path = club ? club.name : '', lvl = club ? club.completed : 0, spp = club ? null : speechPath();
      if (spp) path = spp.name;
      var goalsN = PM.my.goals.length;
      mine = '<section class="card mydash"><h2><span>Activitatea mea</span><a class="btn btn-ghost btn-xs" href="#parcurs">Parcursul meu</a></h2>' +
        '<a class="my-path" href="#parcurs"><span class="my-path-t"><small>Path</small><b>' + esc(path || 'Încă fără path') + '</b></span><span class="my-path-l">' + (spp ? (spp.level ? 'Nivelul ' + spp.level + ' în lucru' : 'Din discursurile tale') : 'Nivelul ' + lvl + ' din 5') + '</span>' +
        '<span class="lvl">' + [1, 2, 3, 4, 5].map(function (i) { return '<i class="' + (i <= lvl ? 'on' : '') + '"></i>'; }).join('') + '</span></a>' +
        '<div class="kpis kpis4">' +
        (function () { var SP = mySpeeches(); return kpi('Discursuri', SP.total, SP.confirmed < SP.total ? SP.confirmed + ' confirmate, ' + (SP.total - SP.confirmed) + ' la VPE' : ''); })() +
        kpi('Roluri îndeplinite', hist.length) + kpi('Următoarele roluri', PM.upcoming.length) +
        kpi('Obiective atinse', goalsN ? PM.my.goals.filter(function (g) { return g.done; }).length + '/' + goalsN : '-') + '</div>' +
        // „Ia un rol” e deja în cardul ședinței și Calendarul în scurtături: aici rămân acțiunile de parcurs
        '<div class="row my-actions"><a class="btn btn-gold btn-sm" href="#parcurs">Programează discurs</a><a class="btn btn-ghost btn-sm" href="#parcurs">' + (goalsN ? 'Obiectivele mele' : 'Adaugă obiectiv') + '</a></div></section>';
    }
    // What asks for action (notifications, requests) comes before the numbers
    return hero + (between || '') + mine;
  }
  function roleHeadline(pos) {
    return '<div class="kpis kpis4">' + KPI[pos]().join('') + '</div>';
  }

  VIEWS.rol = function () {
    var want = location.hash.split('/')[1] || '';
    return api('ws').then(function (r) {
      WS = r; WPOS = RS.D[want] ? want : (r.pos || 'pres');
      drawWs();
      var go = $('sec-' + (location.hash.split('/')[2] || ''));
      if (go) setTimeout(function () { go.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
    });
  };
  function drawWs() {
    var pos = WPOS, d = RS.D[pos], can = canEditWs(pos), c = WS.ctx;
    setTitle(d.t, RS.POS_SHORT[pos]);
    var switcher = '<div class="rtabs rol-tabs" role="tablist" aria-label="MyToast de rol">' + RS.POS.map(function (p) {
      return '<button class="rtab" role="tab" aria-selected="' + (p === pos) + '" data-pos="' + p + '">' + RS.POS_SHORT[p] + (p === WS.pos ? '<span class="rtab-me"> · tu</span>' : '') + '</button>';
    }).join('') + '</div>';
    var head = '<div class="card ws-head"><div class="row" style="gap:14px">' + (c.officers[pos] ? '<span class="avatar" style="width:48px;height:48px;font-size:16px;border-radius:14px;overflow:hidden">' + face(c.officers[pos]) + '</span>' : '') +
      '<div class="grow"><h2 style="margin:0;font-size:19px;display:block">' + esc(d.t) + '</h2><p class="muted head-sub">' + (c.officers[pos] ? esc(c.officers[pos]) + ' · ' : '') + 'mandat 2026-2027</p><p class="muted small head-desc">' + esc(d.d) + '</p></div>' +
      '<span class="pill ' + (can ? 'good' : '') + '">' + (can ? 'Poți modifica' : 'Doar vizualizare') + '</span></div>' +
      (d.note ? '<p class="muted small" style="margin-top:8px">' + esc(d.note) + '</p>' : '') +
      '<div style="margin-top:14px">' + roleHeadline(pos) + '</div>' +
      '<div class="row ws-quick">' + d.quick.map(function (q, i) {
        var isLink = /^[#\/]/.test(q[1]);
        return (isLink || can) ? '<button class="btn ' + (i ? 'btn-ghost' : 'btn-gold') + ' btn-sm" data-q="' + i + '">' + esc(q[0]) + '</button>' : '';
      }).join('') + '</div></div>';
    var sig = SIGNATURE[pos] && !d.sigHome ? '<section class="card ws-sec wide sig">' + SIGNATURE[pos](true) + '</section>' : '';
    var secs = sig + d.s.filter(function (sec) {
      if (sec.key === 'analytics' && !siteAdmin()) return false;
      if (sec.key === 'site' && !blogAdmin()) return false;
      return !(sec.w && ['clubStats', 'memberStats', 'funnel', 'contentPipeline', 'checklist'].indexOf(sec.w) >= 0);
    }).map(function (sec) { return secHtml(pos, sec, can); }).join('');
    view.innerHTML = switcher + head + '<div class="ws-grid">' + secs + '</div>' +
      '<datalist id="dl-mem">' + c.people.map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join('') + '</datalist>';
    bindWs(pos, d, can);
  }
  function secHtml(pos, sec, can) {
    var items = sec.f ? wsItems(pos, sec.key) : undefined;
    var SIGW = { vpm: 'funnel', vppr: 'contentPipeline', saa: 'checklist' }, showW = sec.w && SIGW[pos] !== sec.w;
    var btns = '';
    // the DCP has its 10 fixed goals: no "+ Adaugă" (a goal opens on a tap)
    if (sec.f && items && sec.key !== 'dcp' && (can || canEditRow(pos, sec.key))) btns += '<button class="btn btn-ghost btn-xs" data-add="' + sec.key + '">+ Adaugă</button>';
    if (sec.f && items && items.length) btns += '<button class="btn btn-ghost btn-xs" data-csv="' + sec.key + '" title="Export CSV">CSV</button>';
    if (sec.link) btns += '<a class="btn btn-ghost btn-xs" href="' + sec.link + '">' + esc(sec.linkT || 'Deschide') + '</a>';
    if (sec.drive) btns += driveBtn(sec.drive);
    var body = '';
    if (items === null) body = privNote(pos);
    else {
      if (showW) body += '<div class="ws-w">' + WIDGETS[sec.w](sec) + '</div>';
      if (sec.f && (sec.w !== 'checklist' || !showW)) body += tableHtml(pos, sec, items, can);
    }
    var wide = sec.w === 'pathRoster' || sec.w === 'tasksByRole' || sec.w === 'boardPrep' || sec.w === 'boardPrepAll' || sec.w === 'clubStats' || sec.w === 'memberStats' || (sec.f && colsOf(sec).length >= 4);
    return '<section class="card ws-sec' + (wide ? ' wide' : '') + '" id="sec-' + sec.key + '"><h2><span>' + esc(sec.t) + (items && items.length && sec.key !== 'dcp' ? ' <span class="muted">' + items.length + '</span>' : '') + '</span><span class="row" style="gap:6px">' + btns + '</span></h2>' +
      '<p class="muted small" style="margin:-4px 0 10px">' + esc(sec.d) + '</p>' + (sec.key === 'dcp' ? dcpSyncLine() : '') + body + '</section>';
  }
  // A Drive folder or file from Setări; without a link yet, the way to add one
  function driveBtn(key, cls) {
    var url = (WS && WS.links || {})[key];
    return url ? '<a class="btn btn-gold btn-xs' + (cls || '') + '" href="' + esc(url) + '" target="_blank" rel="noopener">Drive ↗</a>'
      : '<a class="btn btn-ghost btn-xs' + (cls || '') + '" href="#setari" title="Linkul se pune o singură dată, în Setări">+ Link Drive</a>';
  }
  // The DCP goals: one line each, done / target and a bar, a check when met; a tap opens the goal as in a table
  function dcpListHtml(pos, sec, items) {
    return '<div class="dcp-list">' + items.map(function (it, i) {
      var r = +it.f.realizat || 0, t = +it.f.tinta || 0, done = t > 0 && r >= t, pc = t ? Math.min(100, Math.round(r / t * 100)) : 0;
      return '<div class="dcp-g' + (done ? ' is-done' : '') + '" data-row="' + pos + '|' + sec.key + '|' + it.id + '" tabindex="0" role="button">' +
        '<span class="dcp-ic" aria-hidden="true">' + (done ? CHECK_SVG : i + 1) + '</span><span class="dcp-t">' + esc(it.f.obiectiv || '') + '</span>' +
        '<b class="dcp-n">' + r + '<small>/' + t + '</small></b><span class="dcp-bar" aria-hidden="true"><i style="width:' + pc + '%"></i></span></div>';
    }).join('') + '</div>';
  }
  function tableHtml(pos, sec, items, can) {
    if (!items.length) return '<div class="empty">Nimic încă.' + (can ? ' Apasă „+ Adaugă”.' : '') + '</div>';
    if (sec.key === 'dcp') return dcpListHtml(pos, sec, items);
    var cols = colsOf(sec), lim = WMORE[pos + sec.key] || sec.all ? 500 : 6;
    if (sec.sort) items = items.slice().sort(function (a, b) { return String(a.f[sec.sort] || '~').localeCompare(String(b.f[sec.sort] || '~'), 'ro'); });
    var heads = cols.map(function (k) { return '<th>' + esc((sec.f.filter(function (x) { return x[0] === k; })[0] || [0, k])[1]) + '</th>'; }).join('');
    return '<div class="tscroll"><table class="table ws-table"><thead><tr>' + heads + '</tr></thead><tbody>' + items.slice(0, lim).map(function (it) {
      return '<tr data-row="' + pos + '|' + sec.key + '|' + it.id + '" tabindex="0">' + cols.map(function (k) { return '<td data-l="' + esc((sec.f.filter(function (x) { return x[0] === k; })[0] || [0, k])[1]) + '">' + cellOf(sec, it, k) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>' + (items.length > lim ? '<button class="btn btn-ghost btn-xs" data-more="' + pos + sec.key + '" style="margin-top:8px">Toate (' + items.length + ')</button>' : '');
  }
  function wsSave(body, msg) {
    return api('ws-save', body).then(function (r) {
      // a board meeting scheduled or moved changes the preparation: read the context again
      if (body.pos === 'pres' && body.section === 'sedinte') return api('ws').then(function (r2) { WS = r2; closeModal(); drawWs(); toast(msg || 'Salvat.'); });
      var ctx = WS.ctx; WS = r; WS.ctx = ctx;
      closeModal(); drawWs();
      toast((msg || 'Salvat.') + (r.effects && r.effects.length ? ' Am adăugat automat: ' + r.effects.join(', ') + '.' : ''));
    }).catch(fail);
  }
  function editRow(pos, key, it, preset) {
    var sec = RS.section(pos, key), can = canEditRow(pos, key);
    it = it || { f: Object.assign({}, preset || {}) };
    var fld = function (fd) {
      var k = fd[0], v = it.f[k] == null ? '' : it.f[k], dis = can ? '' : ' disabled', t = fd[2];
      // People are chosen from the shared grid; "Alt nume" supports guests and trainers.
      var mem = t === 'n' ? WS.ctx.people.map(function (x) { return x.name; }).sort(function (a, b) { return a.localeCompare(b, 'ro'); }) : null;
      if (mem && v && mem.indexOf(v) < 0) mem.unshift(v);
      if (mem) return '<div style="grid-column:1/-1">' + namePicker(mem, { label: fd[1], name: k, value: v, allowOther: true, allowNone: true, noneLabel: 'Nimeni', otherLabel: 'Alt nume', otherHint: 'invitat sau nou', disabled: !can }) + '</div>';
      var input = t === 'l' ? '<textarea class="in" name="' + k + '" rows="3"' + dis + '>' + esc(v) + '</textarea>'
        : t === 's' ? '<select class="in" name="' + k + '"' + dis + '><option value="">alege</option>' + fd[3].map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>'
        : '<input class="in" name="' + k + '" value="' + esc(v) + '"' + (t === 'd' ? ' type="date"' : t === 'h' ? ' type="time"' : t === 'num' || t === 'm' ? ' type="number" step="any" inputmode="decimal"' : '') + dis + ' />';
      return '<label class="lbl' + (t === 'l' ? ' span2' : '') + '">' + esc(fd[1]) + (t === 'm' ? ' (lei)' : '') + input + '</label>';
    };
    modal((it.id ? '' : 'Adaugă: ') + sec.t, '<form class="stack" id="ws-f"><div class="grid g2">' + sec.f.map(fld).join('') + '</div>' +
      (it.by ? '<p class="muted small">Ultima modificare: ' + esc(it.by) + (it.at ? ', ' + esc(new Date(it.at).toLocaleDateString('ro-RO')) : '') + '</p>' : '') +
      '<div class="row" style="justify-content:space-between">' + (it.id && can ? '<button type="button" class="btn btn-danger" id="ws-del">Șterge</button>' : '<span></span>') +
      '<span class="row"><button type="button" class="btn btn-ghost" data-close>' + (can ? 'Anulează' : 'Închide') + '</button>' + (can ? '<button class="btn btn-gold">Salvează</button>' : '') + '</span></div></form>', function (el) {
      wirePicker(el);
      $('ws-f').onsubmit = function (e) {
      e.preventDefault(); var form = this, fd = new FormData(form), f = {};
      sec.f.forEach(function (x) {
        var box = [].filter.call(form.querySelectorAll('.pk-box'), function (b) { return b.dataset.name === x[0]; })[0];
        f[x[0]] = box ? pickedName(box) : fd.get(x[0]) || '';
      });
        wsSave({ pos: pos, section: key, item: { id: it.id || '', f: f } }, it.id ? 'Modificat.' : 'Adăugat.');
      };
      if ($('ws-del')) $('ws-del').onclick = function () { if (confirm('Ștergi rândul?')) wsSave({ pos: pos, section: key, id: it.id, del: 1 }, 'Șters.'); };
    });
  }
  function csv(pos, key) {
    var sec = RS.section(pos, key), items = wsItems(pos, key) || [];
    var q = function (v) { v = String(v == null ? '' : v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var out = [sec.f.map(function (x) { return q(x[1]); }).join(',')].concat(items.map(function (it) { return sec.f.map(function (x) { return q(it.f[x[0]]); }).join(','); })).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + out], { type: 'text/csv;charset=utf-8' }));
    a.download = RS.POS_SHORT[pos].toLowerCase() + '-' + key + '-' + todayYmd() + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }
  // Pathways tracker filters: name (without diacritics), current path, levels finished
  function bindPathRoster(box) {
    var card = box.parentNode, get = function (k) { return box.querySelector('[data-pr="' + k + '"]'); };
    var run = function () {
      var q = nk(get('name').value), path = get('path').value, lvl = get('lvl').value, shown = 0;
      card.querySelectorAll('tr[data-pr-name]').forEach(function (tr) {
        var ok = (!q || (' ' + tr.dataset.prName).indexOf(' ' + q) > -1) &&
          (!path || (path === '-' ? !tr.dataset.prPath : tr.dataset.prPath === path)) &&
          (lvl === '' || tr.dataset.prLvl === lvl);
        tr.hidden = !ok; if (ok) shown++;
      });
      card.querySelector('.pr-none').hidden = shown > 0;
      var tbl = card.querySelector('.path-roster'); if (tbl) tbl.hidden = !shown;
    };
    ['name', 'path', 'lvl'].forEach(function (k) { get(k).addEventListener(k === 'name' ? 'input' : 'change', run); });
  }
  function bindWs(pos, d, can) {
    view.querySelectorAll('[data-pos]').forEach(function (b) { b.onclick = function () { history.replaceState(null, '', '#rol/' + b.dataset.pos); WPOS = b.dataset.pos; drawWs(); window.scrollTo(0, 0); }; });
    view.querySelectorAll('[data-q]').forEach(function (b) {
      b.onclick = function () {
        var q = d.quick[+b.dataset.q];
        if (q[1][0] === '#') location.hash = q[1];
        else if (q[1][0] === '/') location.href = q[1];
        else if (q[1].indexOf('@csv:') === 0) csv(pos, q[1].slice(5));
        else if (q[1] === '@sedinta') editRow('pres', 'sedinte', null, {});
        else editRow(pos, q[1], null, q[2]);
      };
    });
    view.querySelectorAll('[data-add]').forEach(function (b) { b.onclick = function () { editRow(pos, b.dataset.add, null, {}); }; });
    view.querySelectorAll('.bp-form').forEach(bindPrep);
    view.querySelectorAll('[data-bm-new]').forEach(function (b) { b.onclick = function () { editRow('pres', 'sedinte', null, {}); }; });
    view.querySelectorAll('[data-bp-remind]').forEach(function (b) {
      b.onclick = function () {
        b.disabled = true;
        api('prep-remind', {}).then(function (r) {
          toast(r.sent ? 'Am trimis ' + (r.sent === 1 ? 'un email' : r.sent + ' emailuri') + '.' : 'Le-ai scris deja azi. Mâine poți trimite din nou.');
        }).catch(function (x) { b.disabled = false; fail(x); });
      };
    });
    view.querySelectorAll('[data-bp-copy]').forEach(function (b) {
      b.onclick = function () { navigator.clipboard.writeText(bpText()).then(function () { toast('Copiat. Îl poți lipi în agenda ședinței sau în minută.'); }, function () { toast('Nu am putut copia.', true); }); };
    });
    view.querySelectorAll('.pr-filters').forEach(bindPathRoster);
    view.querySelectorAll('[data-csv]').forEach(function (b) { b.onclick = function () { csv(pos, b.dataset.csv); }; });
    view.querySelectorAll('[data-more]').forEach(function (b) { b.onclick = function () { WMORE[b.dataset.more] = 1; drawWs(); }; });
    view.querySelectorAll('[data-row]').forEach(function (r) {
      var open = function (e) { if (e && e.target.closest('a,input')) return; var p = r.dataset.row.split('|'); var it = (wsItems(p[0], p[1]) || []).filter(function (x) { return x.id === p[2]; })[0]; if (it) editRow(p[0], p[1], it); };
      r.onclick = open; r.onkeydown = function (e) { if (e.key === 'Enter') open(e); };
    });
    view.querySelectorAll('[data-appr]').forEach(function (b) { b.onclick = function () { var p = b.dataset.appr.split('|'); wsSave({ pos: p[0], section: p[1], id: p[2], status: p[3] }, p[3] === 'aprobat' ? 'Aprobat.' : 'Respins.'); }; });
    view.querySelectorAll('[data-sp]').forEach(function (b) {
      b.onclick = function () {
        var p = b.dataset.sp.split('|');
        api('speech-confirm', { id: p[0], ok: p[1] === '1' }).then(function () { toast(p[1] === '1' ? 'Discurs confirmat.' : 'Discurs respins.'); return VIEWS.rol(); }).catch(fail);
      };
    });
    view.querySelectorAll('[data-chk]').forEach(function (c) {
      c.onchange = function () {
        var done = [].slice.call(view.querySelectorAll('[data-chk]:checked')).map(function (x) { return x.dataset.chk; });
        wsSave({ pos: 'saa', section: 'checklist', state: { date: WS.ctx.meetings[0].date, done: done } }, done.length + ' bifate.');
      };
    });
  }

  /* ═════════ Parcursul meu (every member) ═════════ */
  var PM = null;
  /* ═════════ Mentor dashboard: one tab per mentee ═════════ */
  var MT = null, MTI = 0;
  VIEWS.mentor = function () { return Promise.all([api('mentor'), reviewer() ? meetingsNow().catch(function () { return null; }) : null]).then(function (r) { MT = r[0]; drawMentor(); }); };
  function mentorSave(body, msg) {
    body.mentee = MT.mentees[MTI].name;
    return api('mentor-save', body).then(function (r) { MT = r; closeModal(); drawMentor(); if (msg) toast(msg); }).catch(fail);
  }
  // Steps the club data already proves; the mentor can still tick any step by hand
  function autoPlan(x) {
    var roles = x.history.map(function (h) { return h.role; }), lvl = Math.max(x.level || 0, x.pathways && x.pathways.paths && x.pathways.paths[0] ? x.pathways.paths[0].completed : 0);
    var a = {};
    if (x.path || (x.pathways && x.pathways.paths && x.pathways.paths.length)) a.path = 1;
    if (roles.some(function (r) { return ['timer', 'ah', 'gram', 'vote'].indexOf(r) >= 0; })) a.func = 1;
    if (roles.indexOf('speaker') >= 0 || x.speeches.length) a.ice = 1;
    if (roles.indexOf('evaluator') >= 0) a.eval = 1;
    if (roles.some(function (r) { return ['tme', 'ttm', 'ge', 'president'].indexOf(r) >= 0; })) a.lead = 1;
    if (lvl >= 1) a.l1 = 1; if (lvl >= 2) a.l2 = 1;
    if (x.notes.some(function (n) { return n.kind === 'întâlnire'; })) a.meet = 1;
    return a;
  }
  // The development plan is for new members only: in the club for under 3 months (by the member's date,
  // or else by their first role on record)
  var NEW_MONTHS = 3;
  function isNewMember(x) {
    var cut = new Date(); cut.setMonth(cut.getMonth() - NEW_MONTHS);
    var cutYmd = cut.getFullYear() + '-' + String(cut.getMonth() + 1).padStart(2, '0') + '-' + String(cut.getDate()).padStart(2, '0');
    if (x.since) return String(x.since) >= cutYmd;
    if (!x.history.length) return true;
    return x.history.length < 30 && x.history[x.history.length - 1].date >= cutYmd;
  }
  function drawMentor() {
    var man = MT.links && MT.links.manualMentor;
    var manual = man ? '<a class="btn btn-gold btn-sm" href="' + esc(man) + '" target="_blank" rel="noopener">Manualul mentorului ↗</a>' : officer() ? '<a class="btn btn-ghost btn-sm" href="#setari">+ Link la manualul mentorului</a>' : '';
    if (!MT.mentees.length) { view.innerHTML = '<div class="card empty">Nu ai niciun mentee în acest moment. VPE alocă mentorii, din MyToast-ul de VPE, secțiunea Mentorat.' + (manual ? '<div style="margin-top:12px">' + manual + '</div>' : '') + '</div>'; return; }
    if (MTI >= MT.mentees.length) MTI = 0;
    PWROWS = [];
    var x = MT.mentees[MTI], today = todayYmd(), auto = autoPlan(x), showPlan = isNewMember(x);
    var done = MT.plan.filter(function (p) { return x.plan[p[0]] || auto[p[0]]; }).length;
    var meets = MT.mentees.reduce(function (s, m) { return s + m.notes.filter(function (n) { return n.kind === 'întâlnire' && n.date.slice(0, 7) === today.slice(0, 7); }).length; }, 0);
    var nexts = MT.mentees.map(function (m) { return m.next; }).filter(function (d) { return d && d >= today; }).sort();
    var club = x.pathways && x.pathways.paths && x.pathways.paths[0], path = x.path || (club ? club.name : ''), lvl = Math.max(x.level || 0, club ? club.completed : 0);
    var last = x.history[0], nextRole = x.upcoming[0];
    var tabs = MT.mentees.length > 1 ? '<div class="rtabs" role="tablist" aria-label="Menteii mei">' + MT.mentees.map(function (m, i) { return '<button class="rtab" role="tab" aria-selected="' + (i === MTI) + '" data-mt="' + i + '">' + esc(m.name.split(' ')[0]) + '</button>'; }).join('') + '</div>' : '';
    view.innerHTML = '<div class="card ws-head"><div class="row" style="gap:14px"><div class="grow"><h2 style="margin:0;font-size:19px;display:block">MyToast Mentor</h2><p class="muted head-sub">' + MT.mentees.length + (MT.mentees.length === 1 ? ' mentee' : ' mentees') + ' · mandat 2026-2027</p></div>' + manual + '</div>' +
      '<div class="kpis kpis4" style="margin-top:14px">' + kpi('Mentees', MT.mentees.length) + kpi('Întâlniri luna asta', meets, 'notate în jurnal') + (showPlan ? kpi('Plan ' + esc(x.name.split(' ')[0]), done + '/' + MT.plan.length, 'pași făcuți') : kpi('În club din', x.since ? esc(fmtMonth(x.since)) : '-')) + kpi('Următoarea întâlnire', nexts[0] ? esc(fmtShort(nexts[0])) : '-', nexts[0] ? '' : 'nicio dată pusă') + '</div></div>' +
      tabs +
      '<div class="ws-grid">' +
      // Profile
      '<section class="card ws-sec wide"><div class="row" style="gap:14px"><span class="avatar" style="width:54px;height:54px;font-size:18px;border-radius:16px;overflow:hidden">' + face(x.name) + '</span><div class="grow"><h2 style="margin:0;display:block">' + esc(x.name) + '</h2><p class="muted small">' + [x.since ? 'membru din ' + fmtMonth(x.since) : '', path ? path + (lvl ? ', nivelul ' + lvl : '') : 'path nealeas'].filter(Boolean).map(esc).join(' · ') + '</p></div>' + pillOf(x.status) + '</div>' +
        '<div class="kpis" style="margin-top:12px">' + kpi('Roluri', x.history.length) + kpi('Discursuri', x.history.filter(function (h) { return h.role === 'speaker'; }).length) + kpi('Ultimul rol', last ? esc(fmtDM(last.date)) : '-', last ? esc(ROLE_LABEL[last.role] || last.role) : 'niciunul încă') + kpi('Următorul rol', nextRole ? esc(fmtDM(nextRole.date)) : '-', nextRole ? esc(ROLE_LABEL[nextRole.role] || nextRole.role) : '<a href="#roluri">vezi rolurile libere</a>') + '</div>' +
        (x.vpeGoals ? '<p class="small" style="margin:10px 0 0"><span class="muted">Obiective puse de VPE:</span> ' + esc(x.vpeGoals) + '</p>' : '') + '</section>' +
      // Plan
      (showPlan ? '<section class="card ws-sec"><h2>Planul de dezvoltare <span class="muted">' + done + '/' + MT.plan.length + '</span></h2><div class="lvl" style="grid-template-columns:repeat(' + MT.plan.length + ',1fr);margin-bottom:8px">' + MT.plan.map(function (p) { return '<i class="' + (x.plan[p[0]] || auto[p[0]] ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
        MT.plan.map(function (p) {
          var a = auto[p[0]], d = x.plan[p[0]];
          return '<label class="check"><input type="checkbox" data-step="' + p[0] + '"' + (d || a ? ' checked' : '') + (a && !d ? ' disabled' : '') + ' /><span class="grow">' + esc(p[1]) + '</span>' + (a && !d ? '<span class="pill good" title="Reiese din agende și din exportul clubului">automat</span>' : d ? '<span class="muted small">' + esc(fmtShort(d)) + '</span>' : '') + '</label>';
        }).join('') + '</section>' : '') +
      // Pathways, project by project: approve what the mentee asked for, or validate directly
      (x.pw ? '<section class="card ws-sec wide pw-card" id="mt-pw"><h2>Pathways ' + esc(x.name.split(' ')[0]) + (x.pw.pending ? ' <span class="pill gold">' + x.pw.pending + ' de validat</span>' : '') + '</h2>' + pwHtml(x.pw, 'mentor', { name: x.name, ref: x.ref }) + '</section>' : '') +
      // Next meeting + focus
      '<section class="card ws-sec"><h2>Următoarea întâlnire</h2><div class="stack"><div class="row"><input class="in" type="date" id="mt-next" value="' + esc(x.next) + '" style="flex:1" />' + (x.next ? '<button class="btn btn-ghost btn-sm" id="mt-ics">În calendar</button>' : '') + '</div>' +
        '<label class="lbl">La ce lucrați acum<textarea class="in" id="mt-focus" rows="3" maxlength="1000" placeholder="ex. structura discursului, contact vizual, primul rol de evaluator">' + esc(x.focus) + '</textarea></label><div class="row"><button class="btn btn-gold btn-sm" id="mt-save">Salvează</button></div></div></section>' +
      // Log
      '<section class="card ws-sec"><h2>Jurnal de mentorat <button class="btn btn-ghost btn-xs" id="mt-note">+ Notiță</button></h2><p class="muted small" style="margin:-4px 0 8px">Doar tu vezi jurnalul.</p><div class="list">' + (x.notes.length ? x.notes.slice(0, WMORE.mtlog ? 200 : 6).map(function (n) {
        return '<div class="li"><div class="d"><b>' + (+n.date.slice(8)) + '</b><small>' + MONTHS[+n.date.slice(5, 7) - 1].slice(0, 3) + '</small></div><div class="grow small" style="white-space:pre-wrap">' + esc(n.text) + '</div>' + pillOf(n.kind) + '<button class="btn btn-ghost btn-xs ico-btn" data-ndel="' + n.id + '" aria-label="Șterge notița">×</button></div>';
      }).join('') + (x.notes.length > 6 && !WMORE.mtlog ? '<button class="btn btn-ghost btn-xs" id="mt-more">Toate (' + x.notes.length + ')</button>' : '') : '<div class="empty">Notează aici întâlnirile și ce ați discutat.</div>') + '</div></section>' +
      // Goals
      '<section class="card ws-sec"><h2>Obiective ' + esc(x.name.split(' ')[0]) + ' <button class="btn btn-ghost btn-xs" id="mt-goal">+ Propune</button></h2><div class="list">' + (x.goals.length ? x.goals.map(function (g) {
        return '<div class="li"><span class="pill ' + (g.done ? 'good' : '') + '">' + (g.done ? 'atins' : esc(g.kind)) + '</span><div class="grow"' + (g.done ? ' style="color:var(--text-3)"' : '') + '>' + esc(g.t) + '<div class="muted small">' + [g.due ? 'până la ' + fmtShort(g.due) : '', g.from ? 'propus de ' + g.from.split(' ')[0] : ''].filter(Boolean).map(esc).join(' · ') + '</div></div></div>';
      }).join('') : '<div class="empty">Niciun obiectiv. Propune-i unul și îl vede în „Parcursul meu”.</div>') + '</div></section>' +
      // Speeches and roles
      '<section class="card ws-sec"><h2>Discursuri și roluri</h2><div class="list">' + (x.upcoming.map(function (u) { return '<div class="li"><div class="d"><b>' + (+u.date.slice(8)) + '</b><small>' + MONTHS[+u.date.slice(5, 7) - 1].slice(0, 3) + '</small></div><div class="grow">' + esc(ROLE_LABEL[u.role] || u.role) + (u.title ? '<div class="muted small">„' + esc(u.title) + '”</div>' : '') + '</div><span class="pill gold">urmează</span>' + rvBtns(u.date, slotOf(u.date, x.name, u.role, u.n), ROLE_LABEL[u.role] || u.role, x.name) + '</div>'; }).join('') +
        (reviewer() ? (cache.meetings || []).reduce(function (out, m) { m.slots.forEach(function (sl) { if (sl.pending && sl.pending.name && nk(sl.pending.name) === nk(x.name)) out.push('<div class="li"><div class="d"><b>' + (+m.date.slice(8)) + '</b><small>' + MONTHS[+m.date.slice(5, 7) - 1].slice(0, 3) + '</small></div><div class="grow">' + esc(sl.label) + (sl.pending.title ? '<div class="muted small">„' + esc(sl.pending.title) + '”</div>' : '') + '</div>' + '<span class="pill wait">în așteptare</span>' + rvBtns(m.date, sl.slot, sl.label, '', sl.pending.name) + '</div>'); }); return out; }, []).join('') : '') +
        x.speeches.filter(function (v) { return v.status === 'declarat'; }).map(function (v) { return '<div class="li"><div class="d"><b>' + (+v.date.slice(8)) + '</b><small>' + MONTHS[+v.date.slice(5, 7) - 1].slice(0, 3) + '</small></div><div class="grow">„' + esc(v.title || 'fără titlu') + '”<div class="muted small">' + esc([v.path, v.project].filter(Boolean).join(' · ')) + '</div></div>' + pillOf('declarat') + (reviewer() ? '<button class="btn btn-gold btn-xs" data-rsp="' + esc(v.id) + '|1">Confirmă</button><button class="btn btn-ghost btn-xs ico-btn" data-rsp="' + esc(v.id) + '|0" aria-label="Șterge discursul" title="Șterge">✕</button>' : '') + '</div>'; }).join('') +
        x.history.slice(0, WMORE.mthist ? 30 : 6).map(function (h, i) { return '<div class="li"><div class="d"><b>' + (+h.date.slice(8)) + '</b><small>' + MONTHS[+h.date.slice(5, 7) - 1].slice(0, 3) + '</small></div><div class="grow">' + esc(ROLE_LABEL[h.role] || h.role) + (h.title ? '<div class="muted small">„' + esc(h.title) + '”</div>' : '') + (h.role === 'speaker' && (h.path || h.project) ? '<div class="muted small">' + esc([h.path ? h.path + (h.level ? ' L' + h.level : '') : '', h.project].filter(Boolean).join(' · ')) + '</div>' : '') + '</div>' + (h.role === 'speaker' ? '<button class="btn btn-ghost btn-xs ico-btn" data-mtsp="' + i + '" aria-label="Editează discursul" title="Editează">✎</button>' : '') + '</div>'; }).join('') || '<div class="empty">Niciun rol încă. Un rol de funcție e un început bun.</div>') +
        (x.history.length > 6 && !WMORE.mthist ? '<button class="btn btn-ghost btn-xs" id="mt-hist">Tot istoricul (' + x.history.length + ')</button>' : '') + '</div></section>' +
      '</div>';
    if ($('mt-pw')) pwWire($('mt-pw'), 'mentor', function (reload) { if (!reload) return drawMentor(); delete AC['mentor|' + viewAs]; return api('mentor').then(function (r) { MT = r; drawMentor(); }); });
    view.querySelectorAll('[data-mt]').forEach(function (b) { b.onclick = function () { MTI = +b.dataset.mt; WMORE.mtlog = WMORE.mthist = 0; drawMentor(); }; });
    view.querySelectorAll('[data-step]').forEach(function (c) {
      c.onchange = function () { var plan = Object.assign({}, x.plan); if (c.checked) plan[c.dataset.step] = today; else delete plan[c.dataset.step]; mentorSave({ plan: plan }, c.checked ? 'Bifat.' : ''); };
    });
    view.querySelectorAll('[data-mtsp]').forEach(function (b) { b.onclick = function () { editSpeech(x.history[+b.dataset.mtsp], x.name, function () { delete AC['mentor|' + viewAs]; return api('mentor').then(function (r) { MT = r; drawMentor(); }); }); }; });
    view.querySelectorAll('[data-ndel]').forEach(function (b) { b.onclick = function () { if (confirm('Ștergi notița?')) mentorSave({ delNote: b.dataset.ndel }, 'Ștearsă.'); }; });
    $('mt-save').onclick = function () { mentorSave({ next: $('mt-next').value, focus: $('mt-focus').value }, 'Salvat.'); };
    if ($('mt-more')) $('mt-more').onclick = function () { WMORE.mtlog = 1; drawMentor(); };
    if ($('mt-hist')) $('mt-hist').onclick = function () { WMORE.mthist = 1; drawMentor(); };
    if ($('mt-ics')) $('mt-ics').onclick = function () {
      var d = x.next.replace(/-/g, ''), ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Timisoara Toastmasters//Mentorat//RO', 'BEGIN:VEVENT', 'UID:mentor-' + d + '-' + Date.now() + '@timisoaratoastmasters', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART;VALUE=DATE:' + d, 'SUMMARY:Întâlnire de mentorat cu ' + x.name, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'mentorat-' + x.next + '.ics'; document.body.appendChild(a); a.click(); a.remove();
    };
    $('mt-note').onclick = function () {
      modal('Notiță de mentorat', '<form class="stack" id="n-f"><div class="grid g2"><label class="lbl">Data<input class="in" type="date" name="date" value="' + today + '" /></label><label class="lbl">Tip<select class="in" name="kind"><option value="întâlnire">întâlnire</option><option value="notă">notă</option></select></label></div><label class="lbl">Ce ați discutat<textarea class="in" name="text" rows="5" maxlength="2000" required></textarea></label><div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Salvează</button></div></form>', function () {
        $('n-f').onsubmit = function (e) { e.preventDefault(); var f = new FormData(this); mentorSave({ note: { date: f.get('date'), kind: f.get('kind'), text: f.get('text') } }, 'Notiță salvată.'); };
      });
    };
    $('mt-goal').onclick = function () {
      modal('Propune un obiectiv', '<form class="stack" id="pg-f"><label class="lbl">Obiectivul<input class="in" name="t" maxlength="160" required placeholder="ex. Ice Breaker până la final de ianuarie" /></label><div class="grid g2"><label class="lbl">Tip<select class="in" name="kind"><option value="vorbire">public speaking</option><option value="leadership">leadership</option><option value="personal">personal</option></select></label><label class="lbl">Termen<input class="in" type="date" name="due" /></label></div><p class="muted small">Îl vede în „Parcursul meu”, cu numele tău ca mentor.</p><div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Propune</button></div></form>', function () {
        $('pg-f').onsubmit = function (e) { e.preventDefault(); var f = new FormData(this); mentorSave({ goal: { t: f.get('t'), kind: f.get('kind'), due: f.get('due') } }, 'Obiectiv propus.'); };
      });
    };
  }


  /* ═════════ Pathways, project by project ═════════ */
  // pw: { paths: [{ name, levels: [{ n, title, choose, done, need, complete, projects: [{ p, req, key, st, src, date, by, note, why }] }], completed, current }] }
  // mode 'me': the member asks for validation; 'mentor': VPE / mentor validates (ctx: { name, ref })
  var PWI = {}, PWROWS = [];
  function pwSrc(x) {
    var d = x.date ? ' · ' + fmtDate(x.date) : '';
    if (x.st === 'aprobat') return x.src === 'agenda' ? 'ținut la club' + d : x.src === 'discurs' ? 'discurs confirmat de VPE' + d : x.src === 'ti' ? 'din Basecamp (exportul clubului)' : 'validat de ' + (x.by || 'VPE').split(' ')[0] + d;
    if (x.st === 'cerut') return 'așteaptă validarea' + d;
    if (x.st === 'respins') return 'refuzat de ' + (x.by || 'VPE').split(' ')[0] + (x.why ? ': ' + x.why : '');
    return '';
  }
  function pwHtml(pw, mode, ctx) {
    if (!pw || !pw.paths || !pw.paths.length) return '<div class="empty">Progresul pe proiecte apare după primul discurs.</div>';
    var id = mode === 'me' ? 'me' : 'mt:' + ctx.name, pi = Math.min(PWI[id] || 0, pw.paths.length - 1), P = pw.paths[pi];
    PWI[id] = pi;
    var tabs = pw.paths.length > 1 ? '<div class="pw-tabs" role="tablist">' + pw.paths.map(function (x, i) { return '<button type="button" class="pw-tab" role="tab" aria-selected="' + (i === pi) + '" data-pwtab="' + i + '" data-pwid="' + esc(id) + '">' + esc(x.name) + '</button>'; }).join('') + '</div>' : '';
    var seg = P.levels.map(function (l) { return '<i class="' + (l.complete ? 'on' : l.done ? 'half' : '') + '" title="Level ' + l.n + (l.flat ? '' : ': ' + l.done + '/' + l.need) + '"></i>'; }).join('');
    var head = '<div class="pw-head"><b>' + esc(P.name || 'Level 1, comun tuturor path-urilor') + '</b><span class="muted small">' + (P.levels.length === 5 ? P.completed + ' din 5 niveluri' : '') + (P.retired ? ' · path retras' : '') + '</span></div><div class="lvl pw-lvl" style="grid-template-columns:repeat(' + P.levels.length + ',1fr)">' + seg + '</div>';
    var body = P.levels.map(function (l) {
      // a retired path (Effective Coaching, ...): past Level 1 only the levels the club export says are done
      if (l.flat) return '<div class="pw-l pw-flat' + (l.complete ? ' done' : '') + '"><span class="pw-n">' + (l.complete ? '✓' : l.n) + '</span><span class="grow"><b>Level ' + l.n + '</b> <span class="muted">' + (l.complete ? 'terminat, după exportul clubului' : 'path retras: proiectele nu sunt în MyToast') + '</span></span></div>';
      var row = function (x) {
        var i = PWROWS.push({ path: P.name, level: l.n, x: x, ctx: ctx }) - 1, btn = '';
        if (mode === 'me') {
          if (!x.st || x.st === 'respins') btn = '<button type="button" class="btn btn-ghost btn-xs" data-pwreq="' + i + '">' + (x.st ? 'Cere din nou' : 'Am terminat') + '</button>';
          else if (x.st === 'cerut') btn = '<button type="button" class="btn btn-ghost btn-xs" data-pwcancel="' + i + '">Retrage</button>';
        } else {
          if (x.st === 'cerut') btn = '<button type="button" class="btn btn-gold btn-xs" data-pwok="' + i + '">Aprobă</button><button type="button" class="btn btn-ghost btn-xs" data-pwno="' + i + '">Refuză</button>';
          else if (!x.st || x.st === 'respins') btn = '<button type="button" class="btn btn-ghost btn-xs" data-pwgrant="' + i + '">Validează</button>';
          else if (x.src === 'aprobat') btn = '<button type="button" class="btn btn-ghost btn-xs ico-btn" data-pwundo="' + i + '" aria-label="Anulează validarea" title="Anulează validarea">↺</button>';
        }
        return '<div class="pw-p pw-' + (x.st || 'none') + '"><span class="pw-ic" aria-hidden="true">' + (x.st === 'aprobat' ? '✓' : x.st === 'cerut' ? '…' : x.st === 'respins' ? '!' : '') + '</span><div class="grow"><span>' + esc(x.p) + '</span>' + (x.st ? '<small>' + esc(pwSrc(x)) + '</small>' : '') + '</div>' + btn + '</div>';
      };
      var req = l.projects.filter(function (x) { return x.req; }), el = l.projects.filter(function (x) { return !x.req; });
      // electives: the chosen ones first; once enough are done, the rest fold away
      var elDone = el.filter(function (x) { return x.st; });
      var open = !l.complete && (P.levels.filter(function (z) { return !z.complete; })[0] || {}).n === l.n;
      return '<details class="pw-l' + (l.complete ? ' done' : '') + '"' + (open ? ' open' : '') + '><summary><span class="pw-n">' + (l.complete ? '✓' : l.n) + '</span><span class="grow"><b>Level ' + l.n + '</b> <span class="muted">' + esc(l.title) + '</span></span><span class="pw-c">' + l.done + '/' + l.need + '</span></summary>' +
        '<div class="pw-ps">' + req.map(row).join('') +
        (el.length ? '<p class="pw-sub">La alegere: ' + l.choose + (l.choose === 1 ? ' proiect' : ' proiecte') + ' din ' + el.length + '</p>' + elDone.map(row).join('') +
          (l.complete && elDone.length >= l.choose ? '' : '<details class="pw-more"><summary>' + (elDone.length ? 'Alte proiecte la alegere' : 'Vezi proiectele la alegere') + '</summary>' + el.filter(function (x) { return !x.st; }).map(row).join('') + '</details>') : '') +
        '</div></details>';
    }).join('');
    return tabs + head + '<div class="pw-ls">' + body + '</div>';
  }
  // Wires the buttons pwHtml drew inside box; redraw() after a change
  function pwWire(box, mode, redraw) {
    box.querySelectorAll('[data-pwtab]').forEach(function (b) { b.onclick = function () { PWI[b.dataset.pwid] = +b.dataset.pwtab; redraw(); }; });
    var get = function (b, k) { return PWROWS[+b.dataset[k]]; };
    box.querySelectorAll('[data-pwreq]').forEach(function (b) {
      b.onclick = function () {
        var r = get(b, 'pwreq');
        modal('Am terminat proiectul', '<form class="stack" id="pw-f"><p style="margin:0"><b>' + esc(r.x.p) + '</b><br><span class="muted small">Level ' + r.level + (r.level > 1 ? ', ' + esc(r.path) : '') + '</span></p><label class="lbl">Când<input class="in" type="date" name="date" value="' + todayYmd() + '" max="' + todayYmd() + '" /></label><label class="lbl">Detalii pentru VPE și mentor (opțional)<textarea class="in" name="note" rows="3" maxlength="300" placeholder="ex. ținut la clubul X / online, evaluat de Y"></textarea></label><p class="muted small" style="margin:0">VPE sau mentorul tău îl validează. Proiectele ținute la ședințele clubului se bifează singure.</p><div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Trimite la validare</button></div></form>', function () {
          $('pw-f').onsubmit = function (e) {
            e.preventDefault(); var f = new FormData(this), btn = this.querySelector('.btn-gold'); btn.disabled = true;
            api('pw-request', { path: r.path, level: r.level, project: r.x.p, date: f.get('date'), note: f.get('note') }).then(function (res) { PM = res; closeModal(); drawMy(); toast('Trimis la validare.'); }).catch(function (er) { btn.disabled = false; fail(er); });
          };
        });
      };
    });
    box.querySelectorAll('[data-pwcancel]').forEach(function (b) { b.onclick = function () { var r = get(b, 'pwcancel'); b.disabled = true; api('pw-request', { path: r.path, level: r.level, project: r.x.p, cancel: true }).then(function (res) { PM = res; drawMy(); toast('Cerere retrasă.'); }).catch(function (er) { b.disabled = false; fail(er); }); }; });
    var review = function (b, k, body, msg) { var r = get(b, k); b.disabled = true; return (body.ref ? api('pw-review', body) : api('pw-grant', Object.assign({ name: r.ctx.name, path: r.path, level: r.level, project: r.x.p }, body))).then(function () { toast(msg); return redraw(true); }).catch(function (er) { b.disabled = false; fail(er); }); };
    box.querySelectorAll('[data-pwok]').forEach(function (b) { b.onclick = function () { var r = get(b, 'pwok'); review(b, 'pwok', { ref: r.ctx.ref, key: r.x.key, ok: true }, 'Proiect validat.'); }; });
    box.querySelectorAll('[data-pwno]').forEach(function (b) { b.onclick = function () { var r = get(b, 'pwno'), why = prompt('De ce îl refuzi? (îl vede ' + r.ctx.name.split(' ')[0] + ')', ''); if (why === null) return; review(b, 'pwno', { ref: r.ctx.ref, key: r.x.key, ok: false, why: why }, 'Cerere refuzată.'); }; });
    box.querySelectorAll('[data-pwgrant]').forEach(function (b) { b.onclick = function () { review(b, 'pwgrant', {}, 'Proiect validat.'); }; });
    box.querySelectorAll('[data-pwundo]').forEach(function (b) { b.onclick = function () { if (confirm('Anulezi validarea proiectului?')) review(b, 'pwundo', { undo: true }, 'Validare anulată.'); }; });
  }
  // Requests waiting for this VPE / mentor / admin, shown on top of "Parcursul meu"
  function pwQueueHtml(q) {
    if (!q || !q.items.length) return '';
    PWQ = q.items;
    return '<section class="card ws-sec wide pw-queue"><h2>Proiecte de validat <span class="muted">' + q.items.length + '</span></h2><p class="muted small" style="margin:-4px 0 8px">' + (q.all ? 'Ca VPE vezi cererile tuturor membrilor.' : 'Cererile menteilor tăi.') + '</p><div class="list">' + q.items.map(function (x, i) {
      return '<div class="li">' + who(x.name, 30) + '<div class="grow"><b>' + esc(x.project) + '</b><div class="muted small">' + esc('Level ' + x.level + (x.path && x.level > 1 ? ', ' + x.path : '') + (x.date ? ' · ' + fmtDate(x.date) : '')) + '</div>' + (x.note ? '<div class="small">' + esc(x.note) + '</div>' : '') + '</div><button type="button" class="btn btn-gold btn-xs" data-pqok="' + i + '">Aprobă</button><button type="button" class="btn btn-ghost btn-xs" data-pqno="' + i + '">Refuză</button></div>';
    }).join('') + '</div></section>';
  }
  var PWQ = [];
  function pwQueueWire(box, redraw) {
    var go = function (b, ok) {
      var x = PWQ[+(b.dataset.pqok || b.dataset.pqno)], why = '';
      if (!ok) { why = prompt('De ce îl refuzi? (îl vede ' + x.name.split(' ')[0] + ')', ''); if (why === null) return; }
      b.disabled = true;
      api('pw-review', { ref: x.ref, key: x.key, ok: ok, why: why }).then(function (q) { toast(ok ? 'Proiect validat.' : 'Cerere refuzată.'); redraw(q); }).catch(function (er) { b.disabled = false; fail(er); });
    };
    box.querySelectorAll('[data-pqok]').forEach(function (b) { b.onclick = function () { go(b, true); }; });
    box.querySelectorAll('[data-pqno]').forEach(function (b) { b.onclick = function () { go(b, false); }; });
  }
  var PQ = null;
  VIEWS.parcurs = function () {
    return Promise.all([api('my'), reviewer() ? meetingsNow().catch(function () { return null; }) : null, reviewer() || me.mentees > 0 ? api('pw-queue').catch(function () { return null; }) : null]).then(function (r) { PM = r[0]; PQ = r[2]; drawMy(); });
  };
  // Speeches: everything in the club history (saved agendas and the 2025-2026 planner) is already confirmed;
  // only speeches a member declares later wait for VPE. Same speech on the same date counts once.
  // Without the Basecamp export, the path of the latest speech declared on a path (level: the one in progress)
  function speechPath() {
    var sp = mySpeeches().all.filter(function (x) { return x.path; })[0];
    return sp ? { name: sp.path, level: +sp.level || 0 } : null;
  }
  function mySpeeches() {
    var hist = PM.history.filter(function (h) { return h.role === 'speaker'; }).map(function (h) {
      return { date: h.date, title: h.title || '', path: h.path || '', level: h.level || '', project: h.project || '', status: 'confirmat', fromHistory: true };
    });
    var extra = PM.speeches.filter(function (x) { return !hist.some(function (h) { return h.date === x.date; }); });
    var all = hist.concat(extra).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return { all: all, total: all.length, confirmed: all.filter(function (x) { return x.status === 'confirmat'; }).length };
  }
  function saveMy(msg) { return api('my-save', { my: PM.my }).then(function (r) { PM.my = r.my; drawMy(); if (msg) toast(msg); }).catch(fail); }
  function drawMy() {
    PWROWS = [];
    var m = PM.my, me_ = PM.me, today = todayYmd();
    var club = PM.pathways && PM.pathways.paths && PM.pathways.paths[0];
    // Path-ul și nivelul vin doar din exportul clubului, pe care îl importă VPE; membrul nu le schimbă
    var path = club ? club.name : '', level = club ? club.completed : 0, spp = club ? null : speechPath();
    if (spp) path = spp.name;
    var seg = [1, 2, 3, 4, 5].map(function (i) { return '<i class="' + (i <= level ? 'on' : '') + '"></i>'; }).join('');
    var SP = mySpeeches(), confirmed = SP.confirmed;
    // Journey: everything on one timeline
    var j = [];
    if (me_.since) j.push({ d: me_.since, t: 'Te-ai alăturat clubului', k: 'start' });
    PM.history.forEach(function (h) { j.push({ d: h.date, t: (ROLE_LABEL[h.role] || h.role) + (h.title ? ': „' + h.title + '”' : ''), k: h.role === 'speaker' ? 'speech' : 'role' }); });
    PM.speeches.forEach(function (s) { if (!PM.history.some(function (h) { return h.date === s.date && h.role === 'speaker'; })) j.push({ d: s.date, t: 'Discurs: „' + (s.title || 'fără titlu') + '”', k: 'speech' }); });
    m.goals.forEach(function (g) { if (g.done) j.push({ d: g.done, t: 'Obiectiv atins: ' + g.t, k: 'goal' }); });
    m.wins.forEach(function (w) { if (w.date) j.push({ d: w.date, t: w.t, k: 'win' }); });
    j.sort(function (a, b) { return a.d < b.d ? 1 : -1; });
    var dues = PM.dues, duesHtml = dues.length ? '<div class="list">' + dues.map(function (x) { return '<div class="li"><div class="grow">' + esc(x.perioada || 'Cotizație') + (x.termen ? '<div class="muted small">termen ' + esc(fmtDate(x.termen)) + '</div>' : '') + '</div>' + (x.suma ? '<b>' + lei(x.suma) + '</b>' : '') + pillOf(x.status || 'de plătit') + '</div>'; }).join('') + '</div>' : '';
    if (me_.paidUntil) duesHtml += '<p class="small" style="margin:8px 0 0">Plătită până la <b>' + esc(fmtDate(me_.paidUntil)) + '</b> ' + (me_.paidUntil < today ? pillOf('întârziat') : '') + '</p>';
    if (!duesHtml) duesHtml = '<div class="empty">Trezorierul nu a înregistrat încă nicio cotizație pentru tine.</div>';
    var mentorHtml = (me_.mentor ? '<div class="li">' + who(me_.mentor, 30) + '<span class="grow"></span><span class="pill">mentorul tău</span></div>' : '') + PM.mentoring.map(function (x) {
      var isMentor = x.mentor && x.mentee && x.mentee.toLowerCase() !== me.name.toLowerCase();
      return '<div class="li">' + who(isMentor ? x.mentee : (x.mentor || 'mentor nealocat'), 30) + '<div class="grow muted small">' + (isMentor ? 'ești mentorul lui/ei' : 'mentor') + (x.obiective ? ' · ' + esc(x.obiective) : '') + '</div>' + pillOf(x.status || '') + '</div>';
    }).join('');
    // Two columns that do not share rows: the long lists (speeches, journey) on the left, the short cards on the
    // right, so a short card never leaves a gap next to a long one. On phones one column, in the order my-o1..9.
    var sec_roles =
      '<section class="card ws-sec my-o1"><h2>Următoarele mele roluri <a class="btn btn-ghost btn-xs" href="#roluri">Înscrie-te</a></h2><div class="list">' + (PM.upcoming.length ? PM.upcoming.map(function (u) { return '<div class="li"><div class="d"><b>' + new Date(u.date + 'T12:00').getDate() + '</b><small>' + MONTHS[new Date(u.date + 'T12:00').getMonth()].slice(0, 3) + '</small></div><div class="grow">' + esc(ROLE_LABEL[u.role] || u.role) + (u.title ? '<div class="muted small">„' + esc(u.title) + '”</div>' : '') + '</div><span class="pill good">confirmat</span>' + rvBtns(u.date, slotOf(u.date, me.name, u.role, u.n), ROLE_LABEL[u.role] || u.role, me.name) + '</div>'; }).join('') : '<div class="empty">Niciun rol programat.<br><a href="#roluri">Alege unul</a></div>') + '</div></section>';
    var sec_goals =
      '<section class="card ws-sec my-o2"><h2>Obiectivele mele <button class="btn btn-ghost btn-xs" id="my-goal">+ Obiectiv</button></h2><div class="list">' + (m.goals.length ? m.goals.map(function (g) {
        return '<label class="check"><input type="checkbox" data-goal="' + g.id + '"' + (g.done ? ' checked' : '') + ' /><span class="grow"' + (g.done ? ' style="text-decoration:line-through;color:var(--text-3)"' : '') + '>' + esc(g.t) + (g.due ? ' <span class="muted small">până la ' + esc(fmtDate(g.due)) + '</span>' : '') + (g.from ? ' <span class="muted small">· propus de mentorul tău, ' + esc(g.from.split(' ')[0]) + '</span>' : '') + '</span><span class="pill">' + esc(g.kind) + '</span><button type="button" class="btn btn-ghost btn-xs" data-gdel="' + g.id + '" aria-label="Șterge">×</button></label>';
      }).join('') : '<div class="empty">Ce vrei să reușești în club? De exemplu: „Ice Breaker până în martie”.</div>') + '</div></section>';
    var sec_speeches =
      '<section class="card ws-sec my-o3"><h2>Discursurile mele <button class="btn btn-ghost btn-xs" id="my-sp">+ Discurs</button></h2><p class="muted small" style="margin:-4px 0 8px">Cele din agendele clubului sunt deja confirmate. Un discurs care lipsește îl declari aici, iar VPE îl confirmă.</p><div class="list">' + (SP.all.length ? SP.all.map(function (s) {
        return '<div class="li"><div class="grow">„' + esc(s.title || (s.fromHistory ? 'Discurs' : 'fără titlu')) + '”<div class="muted small">' + esc(fmtDate(s.date)) + (s.path ? ' · ' + esc(s.path) + (s.level ? ' L' + s.level : '') : '') + (s.project ? ' · ' + esc(s.project) : '') + '</div></div>' + pillOf(s.status) + (canEditSpeeches() ? '<button class="btn btn-ghost btn-xs ico-btn" data-spedit="' + SP.all.indexOf(s) + '" aria-label="Editează discursul" title="Editează">✎</button>' : '') + (s.status === 'declarat' ? '<button class="btn btn-ghost btn-xs" data-spdel="' + s.id + '" aria-label="Șterge">×</button>' : '') + '</div>';
      }).join('') : '<div class="empty">Niciun discurs încă.</div>') + '</div></section>';
    var sec_dues =
      '<section class="card ws-sec my-o4"><h2>Cotizația mea</h2>' + duesHtml + '</section>';
    var sec_mentor =
      '<section class="card ws-sec my-o5"><h2>Mentorat' + (me.mentees > 0 ? ' <a class="btn btn-ghost btn-xs" href="#club/mentorat">Menteii mei</a>' : '') + '</h2><div class="list">' + (mentorHtml || '<div class="empty">Nu ai încă un mentor. VPE alocă mentorii.</div>') + '</div></section>';
    var sec_wins =
      '<section class="card ws-sec my-o6"><h2>Realizările mele <button class="btn btn-ghost btn-xs" id="my-win">+ Realizare</button></h2><div class="list">' + ((PM.pathways && PM.pathways.titles || []).map(function (t) { return '<div class="li">🏅<span class="grow">' + esc(t) + '</span></div>'; }).join('') +
        m.wins.map(function (w) { return '<div class="li">🏆<span class="grow">' + esc(w.t) + (w.date ? ' <span class="muted small">' + esc(fmtDate(w.date)) + '</span>' : '') + '</span><button class="btn btn-ghost btn-xs" data-wdel="' + w.id + '" aria-label="Șterge">×</button></div>'; }).join('') || '<div class="empty">Diplome, niveluri, concursuri. Adaugă-le aici.</div>') + '</div></section>';
    var sec_ideas =
      '<section class="card ws-sec my-o8"><h2>Sugestii pentru board</h2><form class="stack" id="my-fb"><textarea class="in" name="t" rows="3" maxlength="1500" placeholder="Ce ai schimba sau ai adăuga în club?"></textarea><label class="row small"><input type="checkbox" name="anon" /> Trimite anonim</label><div class="row"><button class="btn btn-gold btn-sm">Trimite</button></div></form></section>';
    var sec_journey =
      '<section class="card ws-sec my-o7"><h2>My Toastmasters Journey <span class="muted">' + j.length + (j.length === 1 ? ' moment' : ' momente') + '</span></h2>' + (j.length ? '<ol class="journey">' + j.slice(0, WMORE.journey ? 400 : 14).map(function (x) { return '<li class="j-' + x.k + '"><small>' + esc(x.k === 'start' ? fmtMonth(x.d) : fmtDate(x.d)) + '</small><span>' + esc(x.t) + '</span></li>'; }).join('') + '</ol>' + (j.length > 14 && !WMORE.journey ? '<button class="btn btn-ghost btn-xs" id="my-jall">Tot parcursul (' + j.length + ')</button>' : '') : '<div class="empty">Parcursul tău începe cu primul rol.</div>') + '</section>';
    var sec_library =
      '<section class="card ws-sec my-o9"><h2>Biblioteca clubului</h2><div class="list">' + [['https://toastmasters.org/login', 'Pathways Basecamp'], ['https://www.toastmasters.org/education/pathways', 'Despre Pathways'], ['https://www.toastmasters.org/resources', 'Resurse Toastmasters International'], ['/blog', 'Blogul clubului'], ['#formulare', 'Formulare pentru roluri']].map(function (l) { return '<div class="li"><a href="' + l[0] + '"' + (l[0][0] === 'h' ? ' target="_blank" rel="noopener"' : '') + '>' + l[1] + (l[0][0] === 'h' ? ' ↗' : '') + '</a></div>'; }).join('') + '</div></section>';
    view.innerHTML =
      '<div class="card ws-head"><div class="row" style="gap:14px"><span class="avatar" style="width:54px;height:54px;font-size:18px;border-radius:16px;overflow:hidden">' + face(me.name) + '</span><div class="grow"><h2 style="margin:0;font-size:20px;display:block">' + esc(me.name) + '</h2><p class="muted">' +
      [me_.since ? 'membru din ' + fmtMonth(me_.since) : 'membru', me_.officer ? RS.POS_SHORT[me_.officer] + ' în board' : ''].filter(Boolean).map(esc).join(' · ') +
      (me_.customerId ? ' · Member ID <b class="cid">' + esc(me_.customerId) + '</b> <button type="button" class="btn btn-ghost btn-xs" data-copy="' + esc(me_.customerId) + '">Copiază</button>' : '') + '</p></div>' +
      (me_.officer ? '<a class="btn btn-ghost btn-sm head-btn" href="#rol/' + me_.officer + '">MyToast ' + esc(RS.POS_SHORT[me_.officer]) + '</a>' : '') + '</div>' +
      '<div class="kpis" style="margin-top:14px">' + kpi('Roluri făcute', PM.history.length) + kpi('Discursuri', SP.total, confirmed < SP.total ? confirmed + ' confirmate, ' + (SP.total - confirmed) + ' la VPE' : '') + kpi('Următoarele roluri', PM.upcoming.length) + kpi('Obiective atinse', m.goals.length ? m.goals.filter(function (g) { return g.done; }).length + '/' + m.goals.length : '-', m.goals.length ? '' : 'niciun obiectiv încă') + '</div></div>' +
      '<div class="ws-grid">' +
      pwQueueHtml(PQ) +
      // Pathways, project by project: speeches held at the club tick themselves; the rest go to VPE / the mentor
      '<section class="card ws-sec wide pw-card" id="my-pw"><h2>Parcursul meu educațional' + (PM.pw && PM.pw.pending ? ' <span class="pill gold">' + PM.pw.pending + ' la validare</span>' : '') + '</h2>' +
        (PM.pw ? pwHtml(PM.pw, 'me') : '<div class="stack"><div class="lvl">' + seg + '</div><p class="small" style="margin:0"><b>' + esc(path || 'Încă fără path') + '</b>' + (level ? ' · nivelul ' + level + ' din 5' : spp && spp.level ? ' · nivelul ' + spp.level + ' în lucru' : '') + '</p>' + (spp ? '<p class="muted small" style="margin:0">Din discursurile tale. Nivelurile terminate apar după importul din Basecamp.</p>' : '') + '</div>') +
        '<a class="btn btn-gold basecamp-btn" href="https://toastmasters.org/login" target="_blank" rel="noopener">Deschide Pathways Basecamp ↗</a></section>' +
      '<div class="my-cols"><div class="my-col my-main">' + sec_speeches + sec_journey + '</div>' +
      '<div class="my-col my-side">' + sec_roles + sec_goals + sec_dues + sec_mentor + sec_wins + sec_ideas + sec_library + '</div></div>' +
      '</div>';
    if ($('my-pw')) pwWire($('my-pw'), 'me', drawMy);
    pwQueueWire(view, function (q) { PQ = q; delete AC['my|' + viewAs]; api('my').then(function (r) { PM = r; drawMy(); }).catch(function () { drawMy(); }); });
    view.querySelectorAll('[data-goal]').forEach(function (c) { c.onchange = function () { m.goals.forEach(function (g) { if (g.id === c.dataset.goal) g.done = c.checked ? today : ''; }); saveMy(c.checked ? 'Bravo!' : ''); }; });
    view.querySelectorAll('[data-gdel]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); m.goals = m.goals.filter(function (g) { return g.id !== b.dataset.gdel; }); saveMy(); }; });
    view.querySelectorAll('[data-wdel]').forEach(function (b) { b.onclick = function () { m.wins = m.wins.filter(function (w) { return w.id !== b.dataset.wdel; }); saveMy(); }; });
    view.querySelectorAll('[data-spedit]').forEach(function (b) { b.onclick = function () { editSpeech(SP.all[+b.dataset.spedit], me.name, function (r) { delete AC['my|' + viewAs]; if (r && r.me) PM = r; drawMy(); }); }; });
    view.querySelectorAll('[data-spdel]').forEach(function (b) { b.onclick = function () { if (!confirm('Ștergi discursul?')) return; api('speech-delete', { id: b.dataset.spdel }).then(function (r) { PM = r; drawMy(); }).catch(fail); }; });
    if ($('my-jall')) $('my-jall').onclick = function () { WMORE.journey = 1; drawMy(); };
    $('my-goal').onclick = function () {
      modal('Obiectiv nou', '<form class="stack" id="g-f"><label class="lbl">Obiectivul<input class="in" name="t" maxlength="160" required placeholder="ex. Level 2 până în aprilie" /></label><div class="grid g2"><label class="lbl">Tip<select class="in" name="kind"><option value="vorbire">public speaking</option><option value="leadership">leadership</option><option value="personal">personal</option></select></label><label class="lbl">Termen<input class="in" type="date" name="due" /></label></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Adaugă</button></div></form>', function () {
        $('g-f').onsubmit = function (e) { e.preventDefault(); var f = new FormData(this); m.goals.push({ t: f.get('t'), kind: f.get('kind'), due: f.get('due') }); closeModal(); saveMy('Obiectiv adăugat.'); };
      });
    };
    $('my-win').onclick = function () {
      modal('Realizare nouă', '<form class="stack" id="w-f"><label class="lbl">Ce ai realizat<input class="in" name="t" maxlength="160" required placeholder="ex. Locul 2 la concursul de Table Topics" /></label><label class="lbl">Data<input class="in" type="date" name="date" value="' + today + '" /></label><div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Adaugă</button></div></form>', function () {
        $('w-f').onsubmit = function (e) { e.preventDefault(); var f = new FormData(this); m.wins.unshift({ t: f.get('t'), date: f.get('date') }); closeModal(); saveMy('Felicitări!'); };
      });
    };
    $('my-sp').onclick = function () {
      modal('Discurs nou', '<form class="stack" id="s-f"><label class="lbl">Titlul<input class="in" name="title" maxlength="140" required /></label><div class="grid g2"><label class="lbl">Data<input class="in" type="date" name="date" value="' + today + '" /></label><label class="lbl">Path<select class="in" name="path"><option value="">alege</option>' + PM.paths.map(function (p) { return '<option' + (p === path ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></label>' +
        '<label class="lbl">Nivel<select class="in" name="level">' + [1, 2, 3, 4, 5].map(function (i) { return '<option' + (i === Math.min(5, (level || 0) + 1) ? ' selected' : '') + '>' + i + '</option>'; }).join('') + '</select></label><label class="lbl">Proiect<input class="in" name="project" maxlength="120" placeholder="ex. Ice Breaker" /></label></div><div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Anulează</button><button class="btn btn-gold">Declară</button></div></form>', function () {
        $('s-f').onsubmit = function (e) { e.preventDefault(); var f = new FormData(this), b = {}; ['title', 'date', 'path', 'level', 'project'].forEach(function (k) { b[k] = f.get(k); }); api('speech-save', b).then(function (r) { PM = r; closeModal(); drawMy(); toast('Declarat. VPE îl va confirma.'); }).catch(fail); };
      });
    };
    $('my-fb').onsubmit = function (e) {
      e.preventDefault(); var f = new FormData(this), form = this;
      api('feedback', { text: f.get('t'), anon: !!f.get('anon') }).then(function () { form.reset(); toast('Mulțumim! Sugestia a ajuns la Președinte.'); }).catch(fail);
    };
  }

  /* ── Boot ── */
  api('me').then(start).catch(function () { showLogin(); });
})();
