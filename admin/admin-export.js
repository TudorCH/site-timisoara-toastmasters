// Butonul „Descarcă” din uneltele /admin: alegi formatul (PDF, PNG, JPG) după ce îl apeși.
// Foile sunt desenate cu html2canvas; PDF-ul e scris aici, fără altă bibliotecă: o pagină pe foaie,
// cu imaginea JPEG a foii pe toată pagina (A4, la mărimea exactă), deci se printează la fel ca foaia.
// Livrarea merge pe orice dispozitiv:
//  - calculator: descărcare directă (<a download>);
//  - telefon / tabletă: desenarea durează câteva secunde și browserul nu mai lasă salvarea fără o atingere nouă,
//    așa că fișierul gata apare într-o fereastră cu „Salvează” (meniul de partajare: Salvează în Fișiere / Poze),
//    sau descărcare acolo unde partajarea de fișiere lipsește; ca ultimă soluție, fișierul se deschide într-un tab nou.
//
// Folosire: TMExport.button(btn, {
//   name: function () { return 'agenda-2027-01-13'; },            // numele fișierului, fără extensie
//   pages: function () { return [el1, el2]; },                     // foile de desenat, în ordine
//   size: function (i) { return { w: 210, h: 297 }; },             // mărimea paginii i în mm (pentru PDF)
//   prepare: function () { return Promise },                      // opțional: pregătiri asincrone înainte de desen
//   clone: function (doc, i) {},                                   // opțional: ajustări în copia desenată
//   status: function (msg, kind) {},                               // mesaje de stare
//   before: function () { return true; }                           // opțional: false = nu porni
// });
(function () {
  'use strict';
  var FORMATS = [
    ['pdf', 'PDF', 'Pentru print sau trimis pe email'],
    ['png', 'PNG', 'Imagine la calitate maximă'],
    ['jpg', 'JPG', 'Imagine mai mică, bună pentru WhatsApp']
  ];
  var MAX_PX = 12e6;   // telefoanele limitează memoria pentru canvas: sub ~12 milioane de pixeli pe foaie

  var scripts = {};
  function loadScript(src) {
    if (!scripts[src]) {
      scripts[src] = new Promise(function (ok, fail) {
        var s = document.createElement('script'); s.src = src; s.onload = ok;
        s.onerror = function (e) { delete scripts[src]; fail(e); };
        document.head.appendChild(s);
      });
    }
    return scripts[src];
  }
  var phone = function () { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)); };

  // canvas → Blob, și în browserele fără canvas.toBlob
  function toBlob(canvas, type, q) {
    return new Promise(function (ok, fail) {
      if (canvas.toBlob) return canvas.toBlob(function (b) { b ? ok(b) : fail(new Error('toBlob')); }, type, q);
      try {
        var u = canvas.toDataURL(type, q), bin = atob(u.split(',')[1]), a = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
        ok(new Blob([a], { type: type }));
      } catch (e) { fail(e); }
    });
  }

  // Desenează foaia el; scara e cât mai mare fără să treacă de MAX_PX.
  function draw(el, i, cfg, white) {
    return loadScript('/vendor/html2canvas.min.js').then(function () {
      var w = el.offsetWidth, h = el.offsetHeight;
      var k = Math.min(cfg.scale || 4, Math.sqrt(MAX_PX / Math.max(1, w * h)));
      return window.html2canvas(el, {
        scale: k, useCORS: true, backgroundColor: white ? '#ffffff' : null, logging: false,
        onclone: function (doc) {
          // previzualizarea e micșorată cu transform; copia se desenează la mărimea reală
          doc.querySelectorAll('[data-export-reset]').forEach(function (x) { x.style.transform = 'none'; });
          if (cfg.clone) cfg.clone(doc, i);
        }
      });
    });
  }

  // ── PDF minimal: o imagine JPEG (DCTDecode) pe pagină ──
  function pdf(pages) {   // pages: [{ jpg: Blob, w: px, h: px, mmW, mmH }]
    var parts = [], pos = 0, offs = [];
    var add = function (x) { parts.push(x); pos += typeof x === 'string' ? x.length : x.size; };
    var pt = function (mm) { return (mm * 72 / 25.4).toFixed(2); };
    var n = pages.length, objs = 2 + 3 * n;
    var open = function (id) { offs[id] = pos; add(id + ' 0 obj\n'); };
    add('%PDF-1.4\n');
    open(1); add('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    var kids = []; for (var i = 0; i < n; i++) kids.push((3 + 3 * i) + ' 0 R');
    open(2); add('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>\nendobj\n');
    pages.forEach(function (p, i) {
      var id = 3 + 3 * i, W = pt(p.mmW), H = pt(p.mmH);
      var cs = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
      open(id); add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + (id + 2) + ' 0 R >> >> /Contents ' + (id + 1) + ' 0 R >>\nendobj\n');
      open(id + 1); add('<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream\nendobj\n');
      open(id + 2); add('<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.size + ' >>\nstream\n');
      add(p.jpg); add('\nendstream\nendobj\n');
    });
    var xref = pos, x = 'xref\n0 ' + (objs + 1) + '\n0000000000 65535 f \n';
    for (var j = 1; j <= objs; j++) x += ('000000000' + offs[j]).slice(-10) + ' 00000 n \n';
    add(x + 'trailer\n<< /Size ' + (objs + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  // ── Livrarea ──
  function save(file) {
    var url = URL.createObjectURL(file.blob), a = document.createElement('a');
    if ('download' in a) {
      a.href = url; a.download = file.name; a.rel = 'noopener'; a.style.display = 'none';
      document.body.appendChild(a); a.click(); a.remove();
    } else window.open(url, '_blank');   // browsere vechi fără descărcare: fișierul se deschide, de acolo se salvează
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function saveAll(files) { files.forEach(function (f, i) { setTimeout(function () { save(f); }, i * 450); }); }
  function shareable(files) {
    try {
      var fs = files.map(function (f) { return new File([f.blob], f.name, { type: f.blob.type }); });
      return navigator.canShare && navigator.share && navigator.canShare({ files: fs }) ? fs : null;
    } catch (e) { return null; }
  }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var kb = function (b) { return b.size > 1048576 ? (b.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b.size / 1024)) + ' KB'; };
  function sheet(files, fmt) {
    var fs = shareable(files), img = fmt !== 'pdf', url = img ? URL.createObjectURL(files[0].blob) : '';
    var ov = document.createElement('div'); ov.className = 'dl-sheet';
    ov.innerHTML = '<div class="dl-card" role="dialog" aria-modal="true" aria-label="Fișierul e gata"><h3>' + (files.length > 1 ? files.length + ' fișiere gata' : 'Fișierul e gata') + '</h3>' +
      (img ? '<img alt="" src="' + url + '" />' : '') +
      files.map(function (f) { return img && files.length === 1 ? '' : '<div class="dl-file"><span class="fmt">' + fmt.toUpperCase() + '</span><span><b>' + esc(f.name) + '</b><small>' + kb(f.blob) + '</small></span></div>'; }).join('') +
      '<button type="button" class="btn gold" data-go>' + (fs ? 'Salvează' : 'Descarcă') + '</button>' +
      (fs ? '<button type="button" class="btn" data-dl>Descarcă direct</button>' : '') +
      (img ? '<p class="hint2">Sau ține degetul apăsat pe imagine și alege „Salvează imaginea”.</p>' : '') +
      '<button type="button" class="btn" data-x>Închide</button></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); if (url) URL.revokeObjectURL(url); document.removeEventListener('keydown', key); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-x]')) return close();
      if (e.target.closest('[data-dl]')) return saveAll(files);
      if (!e.target.closest('[data-go]')) return;
      if (fs) navigator.share({ files: fs, title: files[0].name }).catch(function (er) { if (er && er.name !== 'AbortError') saveAll(files); });
      else saveAll(files);
    });
    ov.querySelector('[data-go]').focus();
  }
  function deliver(files, fmt) { if (phone()) sheet(files, fmt); else saveAll(files); }

  // ── Exportul ──
  function run(cfg, fmt) {
    var status = cfg.status || function () {};
    var els = cfg.pages(), name = cfg.name(), out = [], jpgs = [];
    if (!els.length) return Promise.reject(new Error('empty'));
    var type = fmt === 'png' ? 'image/png' : 'image/jpeg';
    var step = function (i) {
      if (i >= els.length) return Promise.resolve();
      status(els.length > 1 ? 'Se pregătește ' + (fmt === 'pdf' ? 'PDF-ul' : 'imaginea') + '… (' + (i + 1) + '/' + els.length + ')' : 'Se pregătește ' + (fmt === 'pdf' ? 'PDF-ul…' : 'imaginea…'));
      return draw(els[i], i, cfg, fmt !== 'png').then(function (c) {
        return toBlob(c, type, fmt === 'png' ? undefined : fmt === 'pdf' ? 0.92 : 0.9).then(function (b) {
          var sz = cfg.size(i);
          if (fmt === 'pdf') jpgs.push({ jpg: b, w: c.width, h: c.height, mmW: sz.w, mmH: sz.h });
          else out.push({ blob: b, name: name + (els.length > 1 ? '-' + (i + 1) : '') + '.' + fmt });
          c.width = c.height = 0;   // eliberează memoria înainte de foaia următoare
        });
      }).then(function () { return step(i + 1); });
    };
    return Promise.resolve(cfg.prepare && cfg.prepare()).then(function () { return step(0); }).then(function () {
      if (fmt === 'pdf') out = [{ blob: pdf(jpgs), name: name + '.pdf' }];
      deliver(out, fmt);
      return out;
    });
  }

  function button(btn, cfg) {
    var wrap = document.createElement('span'); wrap.className = 'dl-wrap';
    btn.parentNode.insertBefore(wrap, btn); wrap.appendChild(btn);
    var pop = document.createElement('div'); pop.className = 'dl-pop'; pop.hidden = true; pop.setAttribute('role', 'menu');
    pop.innerHTML = '<p>Alege formatul</p>' + FORMATS.map(function (f) {
      return '<button type="button" class="dl-opt" role="menuitem" data-fmt="' + f[0] + '"><span class="fmt ' + f[0] + '">' + f[1] + '</span><span><b>' + f[1] + '</b><small>' + f[2] + '</small></span></button>';
    }).join('');
    wrap.appendChild(pop);
    btn.setAttribute('aria-haspopup', 'menu'); btn.setAttribute('aria-expanded', 'false');
    var show = function (on) {
      pop.hidden = !on; btn.setAttribute('aria-expanded', String(on));
      if (!on) return;
      pop.classList.remove('right', 'up');
      var r = pop.getBoundingClientRect();
      if (r.right > window.innerWidth - 8) pop.classList.add('right');
      if (r.bottom > window.innerHeight - 8 && btn.getBoundingClientRect().top > r.height + 16) pop.classList.add('up');
      pop.querySelector('.dl-opt').focus();
    };
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (cfg.before && cfg.before() === false) return; show(pop.hidden); });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) show(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) { show(false); btn.focus(); } });
    pop.addEventListener('click', function (e) {
      var o = e.target.closest('[data-fmt]'); if (!o) return;
      show(false);
      var fmt = o.getAttribute('data-fmt'), st = cfg.status || function () {};
      btn.disabled = true;
      run(cfg, fmt).then(function (files) {
        st(phone() ? 'Gata. Apasă „' + (shareable(files) ? 'Salvează' : 'Descarcă') + '”.' : files.length > 1 ? files.length + ' fișiere descărcate.' : 'Descărcat: ' + files[0].name, 'ok');
      }).catch(function (er) {
        st(er && er.message === 'empty' ? 'Nu e nimic de descărcat.' : 'Nu am putut crea fișierul. Încearcă din nou sau folosește Print.', 'err');
      }).then(function () { btn.disabled = false; });
    });
    return { run: function (fmt) { return run(cfg, fmt); } };
  }

  window.TMExport = { button: button, run: run, pdf: pdf, deliver: deliver, loadScript: loadScript, phone: phone };
})();
