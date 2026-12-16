/* MyToast: the role reports as sheets, after the club's printed templates (Canva), filled in like the agenda.
   TMReports.mount(host, role, data, ctx) draws the A4 pages (794 × 1123 px) of one filled form into host and
   returns them, for TMExport (admin/admin-export.js) to save as PDF or PNG.
   role: timer | ah | gram | ge; data: what the form sends (v: 2); ctx: { date, who, theme, cast, lim(kind) }.
   The sheets keep the templates' English headings; names, notes and the GE questions are as written.
   Loaded only when a report is asked for. */
(function () {
  'use strict';
  var NAVY = '#17466b', MAROON = '#7a1f2b', BEIGE = '#e2dfc6';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmtSec = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  var ddmmyy = function (d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? m[3] + '/' + m[2] + '/' + m[1].slice(2) : ''; };
  var svg = function (body, w, color, vb) { return '<svg viewBox="' + (vb || '0 0 24 24') + '" width="' + w + '" height="' + w + '" fill="none" stroke="' + (color || NAVY) + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>'; };
  var I = {
    id: function (w) { return svg('<rect x="2.5" y="5" width="19" height="14" rx="3"/><circle cx="8.5" cy="10.5" r="2"/><path d="M5.5 16c.6-1.7 1.7-2.5 3-2.5s2.4.8 3 2.5M14 10h5M14 13h5"/>', w); },
    cal: function (w) { return svg('<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4M7.5 13.5h1M11.5 13.5h1M15.5 13.5h1M7.5 17h1M11.5 17h1M15.5 17h1"/>', w); },
    watch: function (w, c) { return svg('<circle cx="13" cy="13.5" r="7.5"/><path d="M13 9.5v4l2.5 2M10.5 3h5M13 3v3M2.5 10h3M2 13.5h3.5M2.5 17h3"/>', w, c); },
    note: function (w, c) { return svg('<path d="M5 3h10l4 4v14H5z"/><path d="M8 9h7M8 12.5h7M8 16h4M14.5 20.5l5-5 1.5 1.5-5 5h-1.5z"/>', w, c); },
    tally: function (w, c) { return svg('<path d="M5 4v16M9 4v16M13 4v16M17 4v16M2.5 16l19-8"/>', w, c); },
    pause: function (w) { return svg('<circle cx="12" cy="12" r="9.5"/><path d="M10 8.5v7M14 8.5v7" stroke-width="2.6"/>', w, MAROON); },
    rep: function (w) { return svg('<path d="M4 11a8 8 0 0 1 13.7-5.2L20 8M20 3.5V8h-4.5M20 13a8 8 0 0 1-13.7 5.2L4 16M4 20.5V16h4.5"/>', w, MAROON); },
    head: function (w) { return svg('<path d="M14 20v-3h2a2 2 0 0 0 2-2v-2.5l1.5-.5-1.5-3A7 7 0 0 0 4.5 9c0 2.6 1.3 4.3 2.5 5.3V20"/><path d="M20 6.5c1 1 1.5 2.2 1.5 3.5M22 4c1.5 1.6 2 3.5 2 5.5" stroke-width="1.4"/>', w, MAROON, '0 0 25 24'); },
    mic: function (w) { return svg('<circle cx="10" cy="12" r="8.5"/><rect x="7.7" y="6" width="4.6" height="8" rx="2.3"/><path d="M6 12.5a4 4 0 0 0 8 0M10 16.5V18M19 9l2-2.5 2 2.5M21 6.5v8" />', w, MAROON, '0 0 24 24'); },
    people: function (w) { return svg('<circle cx="12" cy="12" r="3"/><path d="M8.5 19c.6-2.2 1.9-3.2 3.5-3.2s2.9 1 3.5 3.2M5 5.5a1.6 1.6 0 1 0 0 .1M19 5.5a1.6 1.6 0 1 0 0 .1M3 10c.4-1.2 1.1-1.8 2-1.8s1.6.6 2 1.8M17 10c.4-1.2 1.1-1.8 2-1.8s1.6.6 2 1.8M5 18.5a1.6 1.6 0 1 0 0 .1M19 18.5a1.6 1.6 0 1 0 0 .1"/>', w, MAROON); },
    star: function (w) { return svg('<path d="M9 21H5.5a1.5 1.5 0 0 1-1.5-1.5V15a1.5 1.5 0 0 1 1.5-1.5H9zM9 13.5l2.5-5a1.8 1.8 0 0 1 3.3 1.3l-.6 3h3.5a1.8 1.8 0 0 1 1.7 2.2l-1.1 4.8a1.8 1.8 0 0 1-1.7 1.4H9M5 6.5l.7-1.6 1.6-.2-1.2 1.1.3 1.7-1.4-.8-1.4.8.3-1.7L2.7 4.7l1.6.2zM12 3.5l.7-1.6M18 6.5l.7-1.6 1.6-.2-1.2 1.1.3 1.7-1.4-.8-1.4.8.3-1.7-1.2-1.1 1.6.2z"/>', w, MAROON); },
    eval: function (w) { return svg('<path d="M7 3h9l3 3v11H7z"/><path d="M10 8h6M10 11h6M13.5 14l1.5 1.5 3-3"/><path d="M4 8v12a1 1 0 0 0 1 1h10"/>', w, MAROON); },
    abc: function (w) { return '<span class="rp-abc" style="font-size:' + Math.round(w * .62) + 'px">Abc</span>'; },
    pres: function (w) { return svg('<circle cx="10" cy="8" r="4"/><path d="M3 21c.8-4 3.5-6 7-6 1.2 0 2.3.2 3.2.7M18 13l1.2 2.5 2.8.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.4z"/>', w, MAROON); },
    hat: function (w) { return svg('<path d="M6 17V5.5h12V17M3 17.5h18v2H3zM6 14h12"/>', w, MAROON); },
    target: function (w) { return svg('<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="3.5"/>', w, '#222'); },
    palette: function (w) { return svg('<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1.2-1.6-1.2-2.8 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="14.5" cy="7" r="1.2"/>', w, '#222'); },
    user: function (w) { return svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c.9-4 3.9-6 8-6s7.1 2 8 6"/>', w, '#222'); },
  };
  // The red stopwatch with the minutes inside, as in the corner of the templates
  var mins = function (n, big) { return '<span class="rp-mins' + (big ? ' big' : '') + '"><span class="rp-mw">' + I.watch(big ? 34 : 22, MAROON) + '<b>' + n + '</b></span><span>mins</span></span>'; };
  var num = function (n, sm) { return '<span class="rp-num' + (sm ? ' sm' : '') + '">' + n + '</span>'; };
  // Traffic light: the light that was shown is filled, V / G / R next to it
  var light = function (l) { return '<span class="rp-tl"><span class="rp-tl-c"><i class="' + (l === 'g' ? 'on g' : '') + '"></i><i class="' + (l === 'y' ? 'on y' : '') + '"></i><i class="' + (l === 'r' ? 'on r' : '') + '"></i></span><span class="rp-tl-l"><b class="g">V</b><b class="y">G</b><b class="r">R</b></span></span>'; };
  var tbox = function (sec) { return '<span class="rp-time">' + (sec != null ? fmtSec(sec) : '<i></i><i></i>') + '</span>'; };
  var minsOf = function (lim) { var x = lim && lim[2]; return x ? String(x).replace('.5', '½') : ''; };

  var CSS = [
    '.rp-page{width:794px;height:1123px;background:#fff;color:#1d1d1d;font-family:Inter,Arial,sans-serif;display:flex;flex-direction:column;overflow:hidden;position:relative;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.rp-page *{box-sizing:border-box}',
    '.rp-body{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column}',
    '.rp-head{display:grid;grid-template-columns:120px 1fr auto 1fr auto;align-items:end;gap:14px;padding:12px 18px 8px 10px;border-bottom:3px solid ' + NAVY + ';position:relative;height:66px}',
    '.rp-logo{position:absolute;left:10px;top:8px;width:92px;height:92px;object-fit:contain}',
    '.rp-hf{grid-column:auto;display:flex;align-items:center;gap:10px;font:800 17px/1.1 "Plus Jakarta Sans",Inter,sans-serif;color:' + NAVY + ';min-width:0}',
    '.rp-hf b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-hf.rp-r{justify-content:flex-end}',
    '.rp-role{display:flex;align-items:center;justify-content:center;font:900 26px/1 "Plus Jakarta Sans",Inter,sans-serif;color:' + NAVY + ';letter-spacing:-2px}',
    '.rp-mins{display:inline-flex;align-items:center;gap:1px;color:' + MAROON + ';font:800 12px/1 "Plus Jakarta Sans",Inter,sans-serif}',
    '.rp-mins.big{font-size:15px}',
    '.rp-mw{position:relative;display:inline-grid;place-items:center}',
    '.rp-mw b{position:absolute;left:0;right:0;top:56%;transform:translateY(-50%);text-align:center;font-size:.95em;padding-left:2px}',
    '.rp-mins.big .rp-mw b{font-size:17px}',
    '.rp-nf{padding:10px 26px 12px 130px;min-height:118px}',
    '.rp-nf h3{margin:0 0 8px;display:flex;align-items:center;justify-content:center;gap:6px;font:800 15px/1 "Plus Jakarta Sans",Inter,sans-serif;color:' + MAROON + ';margin-left:-104px}',
    '.rp-nf p{margin:0;font-size:13px;line-height:1.5;white-space:pre-wrap;color:#222}',
    '.rp-h{display:flex;align-items:center;gap:10px;font:800 19px/1.1 "Plus Jakarta Sans",Inter,sans-serif;color:' + MAROON + '}',
    '.rp-h .sp{flex:1}',
    '.rp-num{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:' + MAROON + ';color:#fff;font:800 17px/1 "Plus Jakarta Sans",Inter,sans-serif;flex:none}',
    '.rp-num.sm{width:22px;height:22px;font-size:11.5px}',
    '.rp-time{display:inline-flex;align-items:center;justify-content:center;gap:4px;flex-direction:column;width:74px;height:32px;border:3px solid ' + NAVY + ';border-radius:8px;font:800 16px/1 "Plus Jakarta Sans",Inter,sans-serif;color:' + NAVY + ';flex:none}',
    '.rp-time i{width:6px;height:6px;border-radius:50%;background:' + NAVY + '}',
    '.rp-tl{display:inline-flex;align-items:center;gap:2px;flex:none}',
    '.rp-tl-c{display:grid;gap:2px;padding:3px 3px;border:1.6px solid #111;border-radius:5px}',
    '.rp-tl-c i{width:10px;height:10px;border-radius:50%;border:1.6px solid #111;display:block}',
    '.rp-tl-c i.on.g{background:#16a34a;border-color:#16a34a}.rp-tl-c i.on.y{background:#eab308;border-color:#eab308}.rp-tl-c i.on.r{background:#dc2626;border-color:#dc2626}',
    '.rp-tl-l{display:grid;font:900 9px/12px Inter,Arial,sans-serif}.rp-tl-l .g{color:#16a34a}.rp-tl-l .y{color:#eab308}.rp-tl-l .r{color:#dc2626}',
    '.rp-who{flex:1;min-width:0;display:grid;line-height:1.15}',
    '.rp-who b{font-size:14px;color:#1d1d1d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-who small{font-size:10.5px;color:#666;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-abc{font-family:"Segoe Script","Bradley Hand","Comic Sans MS",cursive;color:' + MAROON + ';line-height:1}',
    /* Timer */
    '.rp-tgrid{display:grid;grid-template-columns:1fr 1fr;border-top:3px solid ' + NAVY + ';flex:1;min-height:0}',
    '.rp-tcol{display:flex;flex-direction:column}',
    '.rp-tcol + .rp-tcol{border-left:3px solid ' + NAVY + '}',
    '.rp-tsec{padding:12px 14px 10px}',
    '.rp-tsec + .rp-tsec{border-top:3px solid ' + NAVY + '}',
    '.rp-tsec .rp-h{margin-bottom:10px}',
    '.rp-trow{display:flex;align-items:center;gap:10px;min-height:44px;margin-bottom:6px}',
    '.rp-ticon{width:34px;display:grid;place-items:center;flex:none;position:relative}',
    '.rp-ticon .rp-num{position:absolute;right:-4px;bottom:-4px}',
    '.rp-meet{margin-top:auto;border-top:3px solid ' + NAVY + ';display:grid;grid-template-columns:1fr 1fr;padding:10px 14px 14px;text-align:center;gap:10px}',
    '.rp-meet b{display:block;font:800 16px/1.2 "Plus Jakarta Sans",Inter,sans-serif;color:' + MAROON + ';margin-bottom:6px}',
    /* Ah-counter */
    '.rp-ah{width:100%;border-collapse:collapse;table-layout:fixed}',
    '.rp-ah.first{border-top:3px solid ' + NAVY + '}',
    '.rp-ah th,.rp-ah td{border-bottom:2px solid ' + NAVY + ';padding:4px 8px;font-size:12.5px;vertical-align:middle}',
    '.rp-ah th + th,.rp-ah td + td{border-left:2px solid ' + NAVY + '}',
    '.rp-ah th{height:58px;text-align:center}',
    '.rp-ah th.l{text-align:left}',
    '.rp-ah td.n{text-align:center;font:800 16px/1 "Plus Jakarta Sans",Inter,sans-serif;color:' + NAVY + '}',
    '.rp-ah td.t{font-size:11.5px;line-height:1.3;color:#333}',
    '.rp-ah td.t small{display:block;color:' + MAROON + ';font-weight:600}',
    '.rp-ah .rp-cell{display:flex;align-items:center;gap:10px;min-height:28px}',
    /* GE */
    '.rp-ge{border-top:3px solid ' + NAVY + '}',
    '.rp-ge-row{display:grid;grid-template-columns:1fr}',
    '.rp-ge-row.two{grid-template-columns:1fr 1fr}',
    '.rp-ge-row.two .rp-ges + .rp-ges{border-left:3px solid ' + NAVY + '}',
    '.rp-ge-row + .rp-ge-row{border-top:3px solid ' + NAVY + '}',
    '.rp-ges{padding:8px 14px 10px}',
    '.rp-ges .rp-h{font-size:17px;margin-bottom:6px}',
    '.rp-ges .rp-h small{font:600 12.5px Inter,Arial,sans-serif;color:' + NAVY + '}',
    '.rp-q{display:flex;align-items:flex-start;gap:7px;font-size:12.5px;line-height:1.35;color:' + MAROON + ';margin:2px 0}',
    '.rp-box{width:14px;height:14px;border:1.6px solid ' + NAVY + ';border-radius:3px;flex:none;margin-top:1px;display:grid;place-items:center;font:900 10px/1 Inter,Arial,sans-serif;color:#fff}',
    '.rp-box.y{background:' + NAVY + '}.rp-box.n{background:' + MAROON + ';border-color:' + MAROON + '}',
    '.rp-gnote{display:flex;gap:6px;align-items:flex-start;font-size:12px;line-height:1.4;color:#222;margin-top:4px;white-space:pre-wrap}',
    /* Grammarian */
    '.rp-gm{padding:20px 22px 0;display:flex;flex-direction:column;gap:14px}',
    '.rp-band{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;background:#0f3d73;color:#fff;padding:12px 26px;margin:0 -2px}',
    '.rp-band .rp-bl small{display:block;font:600 13px/1.2 Inter,Arial,sans-serif;letter-spacing:.02em}',
    '.rp-band .rp-bl b{font:500 22px/1.2 "Plus Jakarta Sans",Inter,sans-serif}',
    '.rp-band img{width:96px;height:96px;object-fit:contain}',
    '.rp-band .rp-br{text-align:center;font:500 17px/1.25 "Plus Jakarta Sans",Inter,sans-serif;letter-spacing:.02em}',
    '.rp-red{height:18px;background:#8b0000;margin:-4px -2px 0}',
    '.rp-title{text-align:center;font:800 23px/1 "Plus Jakarta Sans",Inter,sans-serif;color:#8b0000;margin:2px 0 0}',
    '.rp-pill{display:flex;align-items:center;gap:12px;background:' + BEIGE + ';border:1px solid #111;border-radius:12px;padding:8px 22px;margin:0 6px}',
    '.rp-pill .rp-pf{flex:1;display:flex;align-items:center;gap:10px;min-width:0}',
    '.rp-pill .rp-pf span{display:grid;min-width:0}',
    '.rp-pill .rp-pf small{font-size:12px;font-weight:700}',
    '.rp-pill .rp-pf b{font-size:13.5px;font-weight:500;border-bottom:1.6px solid #111;min-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-pill p{margin:0;font-size:12.5px;line-height:1.45}',
    '.rp-gh{font:800 22px/1.1 "Plus Jakarta Sans",Inter,sans-serif;color:#111;margin:8px 0 -2px 18px}',
    '.rp-card{background:' + BEIGE + ';border:1px solid #111;border-radius:12px;padding:12px 18px 14px 18px;min-height:150px;display:flex;flex-direction:column;gap:6px}',
    '.rp-card .rp-ctop{display:flex;align-items:center;gap:10px;font-size:13px}',
    '.rp-card .rp-ctop b{font-weight:800}',
    '.rp-card .rp-ctop .rp-ln{flex:1;border-bottom:1.6px solid #111;min-height:18px;padding-bottom:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-card .rp-two{display:grid;grid-template-columns:1fr 1fr;flex:1}',
    '.rp-card .rp-two > div{padding:0 16px 0 22px;font-size:12.5px;line-height:1.45;white-space:pre-wrap}',
    '.rp-card .rp-two > div + div{border-left:1.4px solid #8b0000}',
    '.rp-card .rp-two h5{margin:2px 0 4px;font:800 13px/1.2 "Plus Jakarta Sans",Inter,sans-serif;color:#8b0000;white-space:normal}',
    '.rp-word{background:#fff;border:1.5px dashed #8b0000;border-radius:12px;padding:10px 18px;font-size:12.5px;line-height:1.45;margin:0 6px;white-space:pre-wrap}',
    '.rp-word b{color:#8b0000}',
    '.rp-blk{display:flex;flex-direction:column}.rp-gm > .rp-blk{gap:14px}',
    '.rp-nf-end{padding:18px 30px}.rp-nf-end h3{margin-left:0;justify-content:flex-start}',
    '.rp-cont{font:700 11px/1 Inter,Arial,sans-serif;color:#888;text-align:right;padding:10px 20px 0}',
  ].join('\n');
  function style() {
    if (document.getElementById('rp-css')) return;
    var s = document.createElement('style'); s.id = 'rp-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  // Header of the roles templates (GE, Timer, Ah-counter)
  function head(ctx, roleHtml, m, notes) {
    return '<div class="rp-head"><img class="rp-logo" src="/logo.png"  alt="" /><span></span>' +
      '<span class="rp-hf">' + I.id(34) + '<b>' + esc(ctx.who) + '</b></span>' +
      '<span class="rp-role">' + roleHtml + '</span>' +
      '<span class="rp-hf rp-r"><b>' + ddmmyy(ctx.date) + '</b>' + I.cal(34) + '</span>' + mins(m, true) + '</div>' +
      '<div class="rp-nf"><h3>' + I.note(22) + 'Notes &amp; Feedback</h3><p>' + (ctx.notesOut ? '→ ' + (ctx.notesOut) : esc(notes || '')) + '</p></div>';
  }
  var byId = function (rows) { var o = {}; (rows || []).forEach(function (r) { if (r && r.id) o[r.id] = r; }); return o; };
  var castName = function (cast, id) {
    if (!cast) return '';
    var m = /^(sp|ev)(\d)$/.exec(id);
    if (m && m[1] === 'sp') return (cast.sp[+m[2]] || {}).name || '';
    if (m) return ((cast.ev || []).filter(function (e) { return e.i === +m[2]; })[0] || {}).name || '';
    return cast[id] || '';
  };

  // ── Cronometror ──
  function timer(data, ctx) {
    var R = byId(data.rows), lim = ctx.lim;
    var row = function (id, icon, label, kind, showMins) {
      var r = R[id] || {}, name = r.name || castName(ctx.cast, id);
      return '<div class="rp-trow"><span class="rp-ticon">' + icon + '</span><span class="rp-who"><b>' + esc(name) + '</b>' + (label ? '<small>' + esc(label) + '</small>' : '') + '</span>' +
        tbox(r.sec) + light(r.light || '') + (showMins ? mins(minsOf(lim(kind))) : '') + '</div>';
    };
    var sp = [0, 1, 2].map(function (i) { var s = ctx.cast && ctx.cast.sp[i]; var r = R['sp' + i] || {}; return row('sp' + i, num(i + 1), (s && s.title) || '', r.kind || 'speech', false); }).join('');
    var nTT = 10; var tt = ''; for (var i = 0; i < nTT; i++) tt += row('tt' + i, num(i + 1), '', 'tt', false);
    var evs = (ctx.cast && ctx.cast.ev && ctx.cast.ev.length ? ctx.cast.ev : [{ i: 0 }, { i: 1 }, { i: 2 }]).map(function (e) { return row('ev' + e.i, I.eval(30) + num(e.i + 1, true), 'Evaluator ' + (e.i + 1), 'eval', true); }).join('');
    var roles = evs + row('ah', I.tally(28, MAROON), 'Ah-counter', 'role', true) + row('gram', I.abc(34), 'Grammarian', 'gram', true) +
      row('timer', I.watch(30, MAROON), 'Timer', 'role', true) + row('ge', I.star(30), 'General Evaluator', 'role', true);
    var left = '<div class="rp-tcol"><div class="rp-tsec"><div class="rp-h">' + I.head(34) + 'Prepared speeches<span class="sp"></span>' + mins(minsOf(lim('speech')), true) + '</div>' + sp + '</div>' +
      '<div class="rp-tsec"><div class="rp-h">' + I.people(36) + 'Roles</div>' + roles + '</div>' +
      '<div class="rp-meet"><span><b>Meeting start</b>' + timeBox(data.start) + '</span><span><b>Meeting end</b>' + timeBox(data.end) + '</span></div></div>';
    var right = '<div class="rp-tcol"><div class="rp-tsec"><div class="rp-h">' + I.mic(34) + 'Improvised speeches<span class="sp"></span>' + mins(minsOf(lim('tt')), true) + '</div>' + tt + '</div></div>';
    return { head: head(ctx, I.watch(44), 3, data.notes), blocks: ['<div class="rp-tgrid">' + left + right + '</div>'], fill: true };
  }
  var timeBox = function (t) { return '<span class="rp-time" style="margin:0 auto">' + (t ? esc(t) : '<i></i><i></i>') + '</span>'; };

  // ── Ah-counter ──
  function ah(data, ctx) {
    var R = byId(data.rows);
    var COLS = '<colgroup><col /><col style="width:84px" /><col style="width:70px" /><col style="width:84px" /><col style="width:280px" /></colgroup>';
    var th = function (title, icon) { return '<table class="rp-ah first">' + COLS + '<tr><th class="l"><span class="rp-h" style="font-size:18px">' + icon + title + '</span></th><th>' + I.tally(40, MAROON) + '</th><th>' + I.pause(36) + '</th><th>' + I.rep(34) + '</th><th>' + I.note(34, MAROON) + '</th></tr></table>'; };
    var tr = function (id, icon, label) {
      var r = R[id] || {}, name = r.name || castName(ctx.cast, id);
      var w = Object.keys(r.w || {}).filter(function (k) { return r.w[k]; }).map(function (k) { return k + ' ' + r.w[k]; }).join(', ');
      var has = r.f || r.p || r.rep;
      return '<table class="rp-ah">' + COLS + '<tr><td><span class="rp-cell">' + icon + '<span class="rp-who"><b>' + esc(name) + '</b><small>' + esc(label) + '</small></span></span></td>' +
        '<td class="n">' + (has ? r.f || 0 : '') + '</td><td class="n">' + (has ? r.p || 0 : '') + '</td><td class="n">' + (has ? r.rep || 0 : '') + '</td>' +
        '<td class="t">' + (w ? '<small>' + esc(w) + '</small>' : '') + esc(r.note || '') + '</td></tr></table>';
    };
    var c = ctx.cast || { sp: [{}, {}, {}], ev: [{ i: 0 }, { i: 1 }, { i: 2 }] };
    var roles = [tr('pres', I.pres(26), 'President'), tr('tme', svg('<path d="M15 4a5 5 0 1 1 5 5M15 4l-9 10 4 4 10-9"/><path d="M6 14l-3 6 1 1 6-3"/>', 26, MAROON), 'Toastmaster'), tr('ttm', I.hat(26), 'Table Topics master')]
      .concat([0, 1, 2].map(function (i) { return tr('sp' + i, num(i + 1, true), 'Speaker ' + (i + 1)); }), [tr('ge', I.star(26), 'General Evaluator')],
        (c.ev.length ? c.ev : [{ i: 0 }, { i: 1 }, { i: 2 }]).map(function (e) { return tr('ev' + e.i, I.eval(26), 'Evaluator ' + (e.i + 1)); }));
    var n = 0; Object.keys(R).forEach(function (k) { var m = /^tt(\d+)$/.exec(k); if (m) n = Math.max(n, +m[1] + 1); });
    var tt = []; for (var i = 0; i < Math.max(n, 10); i++) tt.push(tr('tt' + i, num(i + 1, true), 'Improvised ' + (i + 1)));
    // One block per row (the headings go with the first row), so a long table goes on to the next page
    roles[0] = th('Meeting’s roles', I.people(36)) + roles[0]; tt[0] = th('Improvised speeches', I.mic(34)) + tt[0];
    return { head: head(ctx, I.tally(44), 3, data.notes), blocks: roles.concat(tt) };
  }

  // ── Evaluator general ──
  var GE_ICON = { before: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2M3.5 8.5 2 4.5l4 1"/>', 20, MAROON), open: svg('<path d="M6 3h8v18H6zM14 5l4 1.5v12L14 20"/><circle cx="11" cy="12.5" r=".6" fill="' + MAROON + '"/>', 20, MAROON),
    tme: svg('<path d="M15 4a5 5 0 1 1 5 5M15 4l-9 10 4 4 10-9"/><path d="M6 14l-3 6 1 1 6-3"/>', 20, MAROON), ttm: I.hat(20), ge: '<span style="font:900 18px/1 Plus Jakarta Sans,Inter,sans-serif;color:' + MAROON + ';letter-spacing:-2px">GE</span>' };
  var GE_EN = { before: 'Before meeting', open: 'Meeting opening', tme: 'Toastmaster', ttm: 'Tabletopics master', ge: 'General Evaluator' };
  function ge(data, ctx) {
    var S = {}; (data.sections || []).forEach(function (s) { S[s.key] = s; });
    var sec = function (k) {
      var s = S[k]; if (!s) return '<div class="rp-ges"></div>';
      return '<div class="rp-ges"><div class="rp-h">' + (GE_ICON[k] || '') + (GE_EN[k] || esc(s.title)) + (s.who ? ' <small>· ' + esc(s.who) + '</small>' : '') + '</div>' +
        (s.items || []).map(function (q) { return '<div class="rp-q"><span class="rp-box ' + (q.a || '') + '">' + (q.a === 'y' ? '✓' : q.a === 'n' ? '✕' : '') + '</span><span>' + esc(q.q) + '</span></div>'; }).join('') +
        '<div class="rp-gnote">' + I.note(16, NAVY) + '<span>' + esc(s.note || '') + '</span></div></div>';
    };
    var blocks = ['<div class="rp-ge"><div class="rp-ge-row two">' + sec('before') + sec('open') + '</div></div>'];
    ['tme', 'ttm', 'ge'].forEach(function (k) { blocks.push('<div class="rp-ge"><div class="rp-ge-row">' + sec(k) + '</div></div>'); });
    return { head: head(ctx, '<span style="font-size:34px">GE</span>', 5, data.notes), blocks: blocks };
  }

  // ── Gramatician ──
  function gram(data, ctx) {
    var P = byId(data.people), c = ctx.cast || { sp: [{}, {}, {}], ev: [] };
    var card = function (n, id, label, withTitle) {
      var p = P[id] || {}, name = p.name || castName(ctx.cast, id), title = p.title || (withTitle && /^sp\d$/.test(id) ? ((c.sp[+id.slice(2)] || {}).title || '') : '');
      return '<div class="rp-card"><div class="rp-ctop">' + num(n) + '<b>Speaker:</b><span class="rp-ln">' + esc(label ? label + (name ? ' · ' + name : '') : name) + '</span>' +
        (withTitle ? '<b>Speech title:</b><span class="rp-ln">' + esc(title) + '</span>' : '') + '</div>' +
        '<div class="rp-two"><div><h5>Strengths</h5>' + esc(p.good || '') + '</div><div><h5>Opportunities</h5>' + esc(p.better || '') + '</div></div></div>';
    };
    var top = '<div class="rp-band"><span class="rp-bl"><small>TIMISOARA TOASTMASTERS</small><b>CLUB #01269633</b></span><img src="/logo.png"  alt="" /><span class="rp-br">WHERE LEADERS<br>ARE MADE</span></div><div class="rp-red"></div>' +
      '<div class="rp-gm" style="padding-bottom:0"><div class="rp-title">GRAMMARIAN WORKSHEET</div>' +
      '<div class="rp-pill"><span class="rp-pf">' + I.cal(30).replace(/stroke="[^"]+"/, 'stroke="#222"') + '<span><small>Date:</small><b>' + ddmmyy(ctx.date) + '</b></span></span>' +
      '<span class="rp-pf">' + I.palette(30) + '<span><small>Meeting theme:</small><b>' + esc(ctx.theme || '') + '</b></span></span>' +
      '<span class="rp-pf">' + I.user(30) + '<span><small>Grammarian:</small><b>' + esc(ctx.who) + '</b></span></span></div>' +
      '<div class="rp-pill">' + I.target(34) + '<p><b>Your role</b>: Listen for good grammar, correct usage, effective word choice, and clear expressions. Note the strengths and opportunities for each speaker.</p></div></div>';
    var blocks = [];
    if (data.word || data.wordUse) blocks.push('<div class="rp-word"><b>Word of the day: ' + esc(data.word || '') + '</b>' + (data.wordUse ? '\n' + esc(data.wordUse) : '') + '</div>');
    var group = function (title, cards) { cards.forEach(function (h, i) { blocks.push((i ? '' : '<div class="rp-gh">' + title + '</div>') + h); }); };
    group('Prepared Speeches', [0, 1, 2].map(function (i) { return card(i + 1, 'sp' + i, '', true); }));
    var tt = Object.keys(P).filter(function (k) { return /^tt\d+$/.test(k); }).sort(function (a, b) { return +a.slice(2) - +b.slice(2); });
    if (!tt.length) tt = ['tt0', 'tt1', 'tt2'];
    group('Improvised Speeches', tt.map(function (k, i) { return card(i + 1, k, '', false); }));
    var lead = [['pres', 'President'], ['tme', 'Toastmaster'], ['ttm', 'Table topics moderator'], ['ge', 'General evaluator']]
      .concat((c.ev || []).map(function (e) { return ['ev' + e.i, 'Evaluator ' + (e.i + 1)]; }));
    Object.keys(P).forEach(function (k) { if (/^ev\d$/.test(k) && !lead.some(function (l) { return l[0] === k; })) lead.push([k, 'Evaluator ' + (+k.slice(2) + 1)]); });
    group('President, moderators and evaluators', lead.map(function (l, i) { return card(i + 1, l[0], l[1], false); }));
    if (data.notes) blocks.push('<div class="rp-word"><b>Notes</b>\n' + esc(data.notes) + '</div>');
    return { head: top, blocks: blocks, gm: true };
  }

  var SHEETS = { timer: timer, ah: ah, ge: ge, gram: gram };
  var NAMES = { timer: 'cronometror', ah: 'ah-counter', gram: 'gramatician', ge: 'evaluator-general' };
  // Lays the blocks out on as many A4 pages as they need (the host must be on the page, so they can be measured)
  function mount(host, role, data, ctx) {
    style();
    data = data || {};
    var s = SHEETS[role](data, ctx);
    if (ctx.notesOut && data.notes && role !== 'gram') s.blocks.push('<div class="rp-nf rp-nf-end"><h3>' + I.note(22) + 'Notes &amp; Feedback</h3><p>' + esc(data.notes) + '</p></div>');
    host.innerHTML = '';
    var pages = [];
    var page = function (first) {
      var p = document.createElement('div'); p.className = 'rp-page'; p.setAttribute('data-no-tr', '');
      p.innerHTML = (first ? s.head : '<div class="rp-cont">' + esc(ctx.who) + ' · ' + ddmmyy(ctx.date) + ' · ' + (pages.length + 1) + '</div>') + '<div class="rp-body' + (s.gm ? ' rp-gm' : '') + '"></div>';
      host.appendChild(p); pages.push(p);
      return p.querySelector('.rp-body');
    };
    var body = page(true);
    s.blocks.forEach(function (html) {
      var el = document.createElement('div'); el.className = 'rp-blk'; el.innerHTML = html; body.appendChild(el);
      if (body.scrollHeight > body.clientHeight + 1 && body.children.length > 1) { body.removeChild(el); body = page(false); body.appendChild(el); }
    });
    if (s.fill) pages[0].querySelector('.rp-body').firstElementChild.style.flex = '1';
    // Something cut off at the bottom (long notes at the top): once more, with the notes on a page of their own
    var over = pages.some(function (p) { var b = p.querySelector('.rp-body'); return b.scrollHeight > b.clientHeight + 1; });
    if (over && !ctx.notesOut && data.notes && role !== 'gram') { ctx.notesOut = 'Notes on the last page'; return mount(host, role, data, ctx); }
    return pages;
  }
  window.TMReports = { mount: mount, name: function (role, date) { return 'raport-' + (NAMES[role] || role) + '-' + date; }, roles: Object.keys(SHEETS) };
})();
