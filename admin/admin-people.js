// Alegerea unei persoane în uneltele /admin, ca în MyToast: căutare + grilă de carduri cu poza (sau inițialele),
// iar ultimul card e „Membru nou / invitat”, cu numele scris de mână.
// TMPeople.open({
//   title: 'Toastmaster-ul serii',
//   names: [...],                    // membrii, în ordine
//   value: 'Nume ales acum',         // opțional, marcat în grilă
//   clear: true,                     // opțional: cardul „Nimeni” (golește câmpul)
//   saveNew: true,                   // opțional: bifa „Adaugă-l în lista de membri” pentru un nume nou
//   onPick: function (name, info) {} // info.isNew, info.save (bifa de mai sus)
// });
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // fără diacritice și litere mari, ca „ionut” să-l găsească pe „Ionuț”
  var nk = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); };
  var initials = function (n) { var w = String(n).trim().split(/\s+/); return ((w[0] || '')[0] || '').toUpperCase() + ((w.length > 1 ? w[w.length - 1][0] : '') || '').toUpperCase(); };
  var face = function (n) { return (window.TM_PHOTOS && window.TM_PHOTOS.img(n)) || esc(initials(n)); };
  var open = null;

  function close() { if (!open) return; open.ov.remove(); document.removeEventListener('keydown', open.key); var f = open.focus; open = null; if (f && f.focus) f.focus(); }

  function show(cfg) {
    close();
    var names = cfg.names || [], cur = (cfg.value || '').trim();
    var card = function (n) {
      var w = n.split(' '), first = w.shift();
      return '<button type="button" class="pk' + (n === cur ? ' on' : '') + '" data-pk="' + esc(n) + '"><span class="pk-av">' + face(n) + '</span><span class="pk-n">' + esc(first) + '<br>' + esc(w.join(' ')) + '</span></button>';
    };
    var ov = document.createElement('div'); ov.className = 'pp-sheet';
    ov.innerHTML = '<div class="pp-card" role="dialog" aria-modal="true" aria-labelledby="pp-t">' +
      '<div class="pp-head"><b id="pp-t">' + esc(cfg.title || 'Alege persoana') + '</b><button type="button" class="pp-x" data-x aria-label="Închide">✕</button></div>' +
      '<input class="input pp-q" type="search" placeholder="Caută un nume" aria-label="Caută un nume" autocomplete="off" />' +
      '<div class="pp-grid">' +
      (cfg.clear && cur ? '<button type="button" class="pk pk-none" data-none><span class="pk-av pk-plus">–</span><span class="pk-n">Nimeni<br><small>golește</small></span></button>' : '') +
      names.map(card).join('') +
      '<button type="button" class="pk pk-other" data-new><span class="pk-av pk-plus">+</span><span class="pk-n">Membru nou<br><small>sau invitat</small></span></button>' +
      '</div>' +
      '<p class="pp-empty" hidden>Nu e în listă. Scrie-l ca membru nou.</p>' +
      '<form class="pp-new" hidden><input class="input" name="n" maxlength="60" placeholder="Numele complet" autocomplete="off" required />' +
      (cfg.saveNew ? '<label class="pp-save"><input type="checkbox" name="s" checked /> Adaugă-l în lista de membri</label>' : '') +
      '<button type="submit" class="btn gold">Folosește numele</button></form>' +
      '</div>';
    document.body.appendChild(ov);
    var q = ov.querySelector('.pp-q'), grid = ov.querySelector('.pp-grid'), form = ov.querySelector('.pp-new'), inp = form.querySelector('[name="n"]');
    var key = function (e) { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', key);
    open = { ov: ov, key: key, focus: document.activeElement };
    var pick = function (name, info) { close(); cfg.onPick && cfg.onPick(name, info || {}); };
    var newName = function () { form.hidden = false; inp.value = inp.value || q.value.trim(); inp.focus(); form.scrollIntoView({ block: 'nearest' }); };
    var filter = function () {
      var t = nk(q.value), any = false;
      grid.querySelectorAll('[data-pk]').forEach(function (b) { var hit = !t || nk(b.getAttribute('data-pk')).indexOf(t) !== -1; b.hidden = !hit; if (hit) any = true; });
      var none = grid.querySelector('[data-none]'); if (none) none.hidden = !!t;
      ov.querySelector('.pp-empty').hidden = any || !t;
      if (!form.hidden && t) inp.value = q.value.trim();
    };
    q.addEventListener('input', filter);
    q.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      var vis = [].filter.call(grid.querySelectorAll('[data-pk]'), function (b) { return !b.hidden; });
      if (vis.length === 1) pick(vis[0].getAttribute('data-pk'));
      else if (!vis.length && q.value.trim()) newName();
    });
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-x]')) return close();
      var b = e.target.closest('.pk'); if (!b) return;
      if (b.hasAttribute('data-none')) return pick('', {});
      if (b.hasAttribute('data-new')) return newName();
      pick(b.getAttribute('data-pk'));
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = inp.value.trim().replace(/\s+/g, ' ');
      if (!n) return inp.focus();
      var known = names.filter(function (x) { return nk(x) === nk(n); })[0];
      if (known) return pick(known);
      var s = form.querySelector('[name="s"]');
      pick(n, { isNew: true, save: !!(s && s.checked) });
    });
    // pe telefon tastatura nu sare peste grilă din prima; pe calculator cauți direct
    if (!(navigator.maxTouchPoints > 0 && window.innerWidth < 760)) q.focus();
    var on = grid.querySelector('.pk.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }

  window.TMPeople = { open: show, close: close, face: face, initials: initials };
})();
