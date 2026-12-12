/* ════════════════════════════════════════════════
   Scroll reveal + count-up, shared by all pages.
   - Elements marked data-rv rise in once, staggered by --i.
   - In each content section (except the first, the hero), the heading block and
     the items of the first grid are marked automatically, but only when they start
     below the visible screen, so nothing on screen at load disappears.
   - [data-count] numbers count up from 0 when they come into view.
   Everything stays visible without JS and with prefers-reduced-motion.
   ════════════════════════════════════════════════ */
(function () {
  var root = document.documentElement;
  if (!('IntersectionObserver' in window)) { root.classList.remove('js-rv'); return; }
  root.classList.add('js-rv');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vh = window.innerHeight;
  var below = function (el) { return el.getBoundingClientRect().top > vh * 0.95; };

  /* auto-mark: heading block + grid items of each section after the first */
  var sections = document.querySelectorAll('main section');
  for (var s = 1; s < sections.length; s++) {
    var sec = sections[s];
    if (sec.hasAttribute('data-rv-off') || sec.querySelector('[data-rv]')) continue;
    var head = sec.querySelector('h2');
    if (head) { var box = head.parentElement && head.parentElement !== sec && head.parentElement.children.length <= 4 ? head.parentElement : head;
      if (below(box)) box.setAttribute('data-rv', ''); }
    var grid = sec.querySelector('.grid');
    if (grid && grid.children.length > 1 && grid.children.length <= 16) {
      for (var i = 0; i < grid.children.length; i++) {
        var c = grid.children[i];
        if (below(c) && !c.hasAttribute('data-rv')) { c.setAttribute('data-rv', ''); c.style.setProperty('--i', String(i % 4)); }
      }
    }
  }

  var lang = function () { return (window.tmtLang && window.tmtLang()) || 'ro'; };
  function fmt(n, el) { return Math.round(n).toLocaleString(lang() === 'en' ? 'en-US' : 'ro-RO') + (el.dataset.suffix || ''); }
  function countUp(el) {
    var end = +el.dataset.count; if (!end || el.dataset.done) return; el.dataset.done = '1';
    if (reduce) { el.textContent = fmt(end, el); return; }
    var t0 = null, dur = end > 1000 ? 1400 : 900;
    function step(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / dur); var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(end * e, el); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  if (!reduce) document.querySelectorAll('[data-count]').forEach(function (el) { if (below(el)) el.textContent = fmt(0, el); });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('rv-in');
      if (en.target.dataset.count) countUp(en.target);
      en.target.querySelectorAll('[data-count]').forEach(countUp);
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  document.querySelectorAll('[data-rv], .jr-track, [data-count]').forEach(function (el) {
    if (!below(el) && el.hasAttribute('data-rv')) { el.classList.add('rv-in'); if (el.dataset.count) countUp(el); return; }
    io.observe(el);
  });

  /* numbers follow the language switch */
  var prev = window.setLang;
  window.setLang = function (l) { if (typeof prev === 'function') prev(l);
    document.querySelectorAll('[data-count]').forEach(function (el) { if (el.dataset.done) el.textContent = fmt(+el.dataset.count, el); }); };
})();
