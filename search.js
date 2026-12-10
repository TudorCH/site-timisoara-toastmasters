// ═══════════════════════════════════════════════
//  Shared site-wide search  (all pages)
// ═══════════════════════════════════════════════
(function () {

  // Static cross-page index
  const STATIC = [
    { label: 'Acasă',                  url: 'home.html',                  q: 'acasa toastmasters timisoara club discursuri public speaking vorbit homepage' },
    { label: 'De ce Toastmasters',     url: 'home.html#de-ce',            q: 'de ce comunicare vorbit public impact emotii leadership networking beneficii avantaje' },
    { label: 'Parcursul tău',          url: 'home.html#journey-section',  q: 'calatorie cum functioneaza pathways roluri discurs evaluare progres invitat membru pasi inceput' },
    { label: 'Galerie Foto',           url: 'galerie.html',                q: 'galerie foto poze fotografii sedinte concursuri events socializare imagini' },
    { label: 'Testimoniale & Recenzii',url: 'home.html#testimoniale',     q: 'recenzii opinii testimoniale feedback membri pareri facebook google reviews' },
    { label: 'Program & Înscriere',    url: 'contact.html',                q: 'sedinte program calendar orar agenda urmatoarea sedinta miercuri inscriere formular inregistrare rezerva loc' },
    { label: 'Despre noi',             url: 'despre-noi.html',             q: 'despre noi toastmasters misiune viziune poveste valori integritate respect serviciu excelenta istorie' },
    { label: 'Beneficii membre',       url: 'despre-noi.html',             q: 'beneficii ce castig ce invat vorbire incredere feedback pathways leadership networking competitii crestere personala' },
    { label: 'O seară tipică',         url: 'despre-noi.html#section-eve', q: 'sedinta seara discursuri improvizate table topics feedback roluri toastmaster cum arata structura' },
    { label: 'Conducere & Echipă',     url: 'despre-noi.html#conducere',   q: 'conducere echipa board presedinte secretar vice lider trezorier sergent robert olga ionut tudor mihaela lavinia sergiu adriana' },
    { label: 'Contact',                url: 'contact.html',                q: 'contact adresa harta locatie directii asirom piata consiliul europei calea aradului timisoara' },
    { label: 'Vino ca invitat',        url: 'contact.html',                q: 'vino invitat gratuit prima sedinta inscriere vizita cum ajung rezervare' },
    { label: 'WhatsApp grup',          url: 'https://chat.whatsapp.com/B7t3hyfuaZFIu7dw23QIRH', q: 'whatsapp grup chat mesaj comunitate' },
    { label: 'Facebook',               url: 'https://www.facebook.com/timisoara.toastmasters', q: 'facebook social media pagina urmareste' },
    { label: 'Valorile clubului',      url: 'despre-noi.html',             q: 'valori integritate respect serviciu excelenta cultura club' },
    { label: 'Cost & taxe membre',     url: 'contact.html',                q: 'cost pret taxa cat costa bani membership fee gratuit prima vizita' },
  ];

  // Pre-lowercase labels at build time — avoid re-computing each search
  let idx = STATIC.map(e => ({ label: e.label, url: e.url, ll: e.label.toLowerCase(), text: e.q }));

  function buildIndex() {
    const page = (window.location.pathname.split('/').pop() || 'home.html');

    const labelMap = {
      'de-ce':           'De ce Toastmasters',
      'journey-section': 'Parcursul tău',
      'galerie':         'Galerie Foto',
      'testimoniale':    'Testimoniale & Recenzii',
      'contact':         'Program & Înscriere',
      'section-eve':     'O seară tipică',
      'conducere':       'Conducere & Echipă',
    };

    document.querySelectorAll('section[id], div[id]').forEach(sec => {
      const anchor = '#' + sec.id;
      const url    = page + anchor;
      if (idx.some(i => i.url === url)) return;
      // only real page sections: not the menu, forms, dialogs or helper boxes (their ids, like
      // 'mobile-menu' or 'form-success', mean nothing to a visitor)
      if (sec.closest('nav, #navbar, footer, form, [role="dialog"], #search-modal')) return;
      const heading = sec.querySelector('h1,h2,h3');
      const label   = labelMap[sec.id] || (heading ? heading.textContent.trim() : '');
      if (!label) return;
      // Cap at 400 chars — enough for keyword matching, avoids multi-KB includes() on every search
      const text    = (sec.textContent || '').toLowerCase().replace(/\s+/g, ' ').slice(0, 400);
      if (text.length > 10) idx.push({ label, url, ll: label.toLowerCase(), text });
    });

    // Index board member cards
    document.querySelectorAll('#conducere .leader-card').forEach(card => {
      const name = card.querySelector('.font-semibold')?.textContent?.trim() || '';
      const role = card.querySelector('.text-maroon')?.textContent?.trim() || '';
      if (name) {
        const combined = (name + ' ' + role).toLowerCase();
        idx.push({ label: name + (role ? ' · ' + role : ''), url: page + '#conducere', ll: combined, text: combined });
      }
    });
  }

  // ── Search logic ────────────────────────────────────

  var _searchTimer = null;
  function liveSearch(q, source) {
    clearTimeout(_searchTimer);
    // Hide stale results immediately so the bar feels instant
    var ddId = (source === 'mobile') ? 'mobile-search-dropdown' : 'search-dropdown';
    var dd = document.getElementById(ddId);
    if (dd && q.trim().length < 2) dd.classList.add('hidden');
    _searchTimer = setTimeout(function() { _liveSearch(q, source); }, 80);
  }

  function _liveSearch(q, source) {
    source = source || 'desktop';
    const ddId = source === 'mobile' ? 'mobile-search-dropdown' : 'search-dropdown';
    const dd = document.getElementById(ddId);
    if (!dd) return;
    q = q.trim().toLowerCase();
    if (q.length < 2) { dd.classList.add('hidden'); return; }

    const words = q.split(/\s+/).filter(w => w.length >= 2);

    // Single pass: score and dedupe without creating new objects per item
    const best = new Map();
    for (var i = 0; i < idx.length; i++) {
      const item = idx[i];
      var score = 0;
      for (var j = 0; j < words.length; j++) {
        const w = words[j];
        if (item.ll.includes(w)) score += 4;
        if (item.text.includes(w)) score += 1;
      }
      if (score > 0) {
        const cur = best.get(item.url);
        if (!cur || score > cur.score) best.set(item.url, { label: item.label, url: item.url, score });
      }
    }

    const hits = Array.from(best.values()).sort((a, b) => b.score - a.score).slice(0, 7);

    if (!hits.length) {
      dd.innerHTML = '<div class="px-4 py-3 text-sm text-gray-400">Niciun rezultat găsit.</div>';
    } else {
      dd.innerHTML = hits.map(h => `
        <button onclick="siteGoTo('${h.url}','${source}')"
          class="w-full text-left px-4 py-3 hover:bg-primary/5 flex items-center gap-3 border-b border-gray-50 last:border-0 transition-colors">
          <svg class="w-4 h-4 text-maroon flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
          </svg>
          <span class="text-sm text-gray-700 font-medium">${h.label}</span>
        </button>`).join('');
    }
    dd.classList.remove('hidden');
  }

  function siteGoTo(url, source) {
    closeSearch();
    closeSearchModal();
    ['search-input', 'mobile-search-input'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    if (source === 'mobile') {
      const ms = document.getElementById('mobile-search');
      if (ms) ms.classList.add('hidden');
    }

    if (url.startsWith('http')) { window.open(url, '_blank', 'noopener,noreferrer'); return; }

    const page       = window.location.pathname.split('/').pop() || 'home.html';
    const parts      = url.split('#');
    const targetPage = parts[0] || 'home.html';
    const hash       = parts[1];

    if (page === targetPage || (page === '' && targetPage === 'home.html')) {
      if (hash) {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      window.location.href = '/' + url; // root-relative, so it also works from /blog/<slug>
    }
  }

  function closeSearch() {
    ['search-dropdown', 'mobile-search-dropdown'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
  }

  document.addEventListener('click', e => {
    if (!e.target.closest('#search-input') && !e.target.closest('#search-dropdown') &&
        !e.target.closest('#mobile-search-input') && !e.target.closest('#mobile-search-dropdown')) {
      closeSearch();
    }
  });

  // ── Search modal (desktop pages that have #search-modal) ──
  function openSearchModal() {
    const modal = document.getElementById('search-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    const input = document.getElementById('search-input');
    if (input) { input.focus(); input.select(); if (input.value) liveSearch(input.value); }
  }

  function closeSearchModal() {
    const modal = document.getElementById('search-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSearch(); closeSearchModal(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && document.getElementById('search-modal')) {
      e.preventDefault();
      openSearchModal();
    }
  });

  window.liveSearch       = liveSearch;
  window.closeSearch      = closeSearch;
  window.siteGoTo         = siteGoTo;
  window.openSearchModal  = openSearchModal;
  window.closeSearchModal = closeSearchModal;

  // Non-blocking: build DOM index during idle time
  if (window.requestIdleCallback) {
    requestIdleCallback(buildIndex);
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildIndex);
  } else {
    buildIndex();
  }
})();
