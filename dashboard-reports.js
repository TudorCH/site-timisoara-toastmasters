/* MyToast: a filled role form (timer, Ah-counter, grammarian, GE) as a report of A4 pages, saved as PDF or PNG like the agenda.
   TMReports.mount(host, role, data, ctx) draws the pages (794 × 1123 px) into host and returns them for TMExport
   (admin/admin-export.js). data: what the form sends (v: 2); ctx: { date, who, theme, cast, lim(kind), lang }.
   The texts follow the MyToast language (ctx.lang); names, notes and answers stay as written.
   Loaded only when a report is asked for. */
(function () {
  'use strict';
  var NAVY = '#17466b', MAROON = '#7a1f2b', GOLD = '#d4a72c';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var CLUB = window.CLUB_CONFIG;   // the club's name, number and tagline (club.config.js, loaded by MyToast)
  var fmtSec = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  var fmtLim = function (x) { return Math.floor(x) + (x % 1 ? ':' + String(Math.round(x % 1 * 60)).padStart(2, '0') : ''); };

  // ── Texts in the two MyToast languages
  var T = {
    ro: { kicker: 'Raport de rol', by: 'Completat de', theme: 'Tema', time: 'Timp de raport', page: 'Pagina {a} din {b}',
      timer: 'Cronometror', ah: 'Ah-counter', gram: 'Gramatician', ge: 'Evaluator general',
      sp: 'Discursuri pregătite', cont: 'continuare', tt: 'Discursuri improvizate', roles: 'Roluri', notes: 'Note și feedback', empty: 'Nimic completat încă.',
      timed: 'Cronometrați', inTime: 'În timp', start: 'Început', end: 'Final', length: 'Durată',
      st: { ok: 'În timp', over: 'Peste timp', under: 'Sub timp' }, light: { g: 'Verde', y: 'Galben', r: 'Roșu', '': 'Fără' }, lim: 'Limite',
      f: 'Umplutură', p: 'Pauze', rep: 'Repetiții', total: 'Total', top: 'Cel mai des', people: 'Persoane',
      word: 'Cuvântul serii', wordUse: 'Cine l-a folosit', noted: 'Persoane notate', good: 'Ce a sunat bine', better: 'Se poate spune mai bine',
      yes: 'Da', no: 'Nu', open: 'Fără răspuns', score: 'Răspunsuri Da', note: 'Notă',
      label: { pres: 'Președinte', tme: 'Toastmaster', ttm: 'Table Topics master', ge: 'Evaluator general', ah: 'Ah-counter', gram: 'Gramatician', timer: 'Cronometror', sp: 'Vorbitor', ev: 'Evaluator', tt: 'Improvizat' } },
    en: { kicker: 'Role report', by: 'Filled in by', theme: 'Theme', time: 'Report time', page: 'Page {a} of {b}',
      timer: 'Timer', ah: 'Ah-counter', gram: 'Grammarian', ge: 'General Evaluator',
      sp: 'Prepared speeches', cont: 'continued', tt: 'Impromptu speeches', roles: 'Roles', notes: 'Notes and feedback', empty: 'Nothing filled in yet.',
      timed: 'Timed', inTime: 'In time', start: 'Started', end: 'Ended', length: 'Length',
      st: { ok: 'In time', over: 'Over time', under: 'Under time' }, light: { g: 'Green', y: 'Yellow', r: 'Red', '': 'None' }, lim: 'Limits',
      f: 'Fillers', p: 'Pauses', rep: 'Repeats', total: 'Total', top: 'Most frequent', people: 'People',
      word: 'Word of the day', wordUse: 'Who used it', noted: 'People noted', good: 'What sounded good', better: 'Could be said better',
      yes: 'Yes', no: 'No', open: 'Not answered', score: 'Yes answers', note: 'Note',
      label: { pres: 'President', tme: 'Toastmaster', ttm: 'Table Topics master', ge: 'General Evaluator', ah: 'Ah-counter', gram: 'Grammarian', timer: 'Timer', sp: 'Speaker', ev: 'Evaluator', tt: 'Impromptu' } },
  };
  var MONTHS = { ro: ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  var dateText = function (d, lang) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return d || '';
    return lang === 'en' ? MONTHS.en[+m[2] - 1] + ' ' + +m[3] + ', ' + m[1] : +m[3] + ' ' + MONTHS.ro[+m[2] - 1] + ' ' + m[1];
  };

  var svg = function (body, w, color, sw) { return '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w + '" fill="none" stroke="' + (color || 'currentColor') + '" stroke-width="' + (sw || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>'; };
  var ICON = {
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 3h5M12 3v3M19 6.5l1.5-1.5"/>',
    ah: '<path d="M5 4v16M9 4v16M13 4v16M17 4v16M2.5 16l19-8"/>',
    gram: '<path d="M4 19 9.5 5h1L16 19M6.3 14h7.4"/><path d="M15.5 8.5 20 4M18 13l3 3-5 5h-3v-3z"/>',
    ge: '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4l-5.2 2.8 1-5.9L3.5 9.2l5.9-.8z"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.9-3.8 3.7-5.5 7.5-5.5s6.6 1.7 7.5 5.5"/>',
    theme: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1.2-1.6-1.2-2.8 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    note: '<path d="M5 3.5h10l4 4v13H5z"/><path d="M14.5 3.5v4.5H19M8.5 12h7M8.5 15.5h7M8.5 8.5h3"/>',
    yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', no: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', dash: '<path d="M7 12h10"/>',
    up: '<path d="M7 10l5-5 5 5M12 5v14"/>', idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
    quote: '<path d="M7 7h4v4c0 3-1.5 5-4 6M14 7h4v4c0 3-1.5 5-4 6"/>',
  };

  var CSS = [
    '.rp-page{width:794px;height:1123px;background:#fff;color:#1b2430;font-family:Inter,Arial,sans-serif;display:flex;flex-direction:column;overflow:hidden;position:relative;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.rp-page *{box-sizing:border-box}',
    '.rp-page svg{display:block;flex:none}',
    /* First page: the band */
    '.rp-hero{position:relative;background:linear-gradient(125deg,#0d2a45 0%,' + NAVY + ' 55%,#215f8f 100%);color:#fff;padding:30px 40px 26px;overflow:hidden;flex:none}',
    '.rp-hero::after{content:"";position:absolute;left:0;right:0;bottom:0;height:5px;background:linear-gradient(90deg,' + MAROON + ' 0%,' + GOLD + ' 100%)}',
    '.rp-orb{position:absolute;border-radius:50%;background:rgba(255,255,255,.06)}',
    '.rp-brand{display:flex;align-items:center;gap:12px;position:relative}',
    '.rp-logo{width:46px;height:46px;border-radius:50%;background:#fff;display:grid;place-items:center;flex:none;overflow:hidden}',
    '.rp-logo img{width:38px;height:auto;display:block}',
    '.rp-brand b{display:block;font:800 13px/1.2 "Plus Jakarta Sans",Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase}',
    '.rp-brand small{display:block;font:500 11.5px/1.3 Inter,Arial,sans-serif;color:rgba(255,255,255,.7);letter-spacing:.02em}',
    '.rp-title{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-top:22px;position:relative}',
    '.rp-title small{display:block;font:700 11.5px/1 Inter,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:' + GOLD + ';margin-bottom:8px}',
    '.rp-title h1{margin:0;font:800 36px/1.05 "Plus Jakarta Sans",Inter,sans-serif;letter-spacing:-.02em;color:#fff}',
    '.rp-ricon{width:72px;height:72px;border-radius:22px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);display:grid;place-items:center;flex:none;color:#fff}',
    '.rp-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px;position:relative}',
    '.rp-chip{display:inline-flex;align-items:center;gap:7px;padding:7px 12px 7px 10px;border-radius:999px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);font:500 12.5px/1 Inter,Arial,sans-serif;color:#fff;max-width:100%}',
    '.rp-chip em{font-style:normal;color:rgba(255,255,255,.68)}',
    '.rp-chip b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:330px}',
    /* Later pages: a thin band */
    '.rp-strip{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 40px 14px;border-bottom:1px solid #e7ebf1;font:600 12px/1 Inter,Arial,sans-serif;color:#5b6676;position:relative}',
    '.rp-strip::before{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,' + NAVY + ' 0%,' + MAROON + ' 70%,' + GOLD + ' 100%)}',
    '.rp-strip b{color:' + NAVY + ';font:800 13px/1 "Plus Jakarta Sans",Inter,sans-serif}',
    '.rp-body{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:22px 40px 0}',
    '.rp-foot{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 40px;padding:12px 0 18px;border-top:1px solid #e7ebf1;font:500 11px/1 Inter,Arial,sans-serif;color:#8a94a3}',
    '.rp-foot b{color:' + NAVY + ';font-weight:700}',
    '.rp-blk{display:flex;flex-direction:column;flex:none}',
    /* Numbers at the top */
    '.rp-stats{display:grid;gap:10px;margin-bottom:14px}',
    '.rp-stat{border:1px solid #e3e8ef;border-radius:14px;padding:13px 15px 12px;background:#f8fafc;min-width:0}',
    '.rp-stat small{display:block;font:700 10.5px/1.2 Inter,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#6b7686;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-stat b{display:block;margin-top:7px;font:800 25px/1.1 "Plus Jakarta Sans",Inter,sans-serif;color:' + NAVY + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-stat span{display:block;margin-top:3px;font-size:11.5px;color:#6b7686;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-stat.hl{background:' + NAVY + ';border-color:' + NAVY + '}.rp-stat.hl small,.rp-stat.hl span{color:rgba(255,255,255,.72)}.rp-stat.hl b{color:#fff}',
    '.rp-bar{height:6px;border-radius:999px;background:rgba(255,255,255,.22);margin-top:8px;overflow:hidden}.rp-bar i{display:block;height:100%;border-radius:999px;background:' + GOLD + '}',
    /* Section headings */
    '.rp-sec{display:flex;align-items:center;gap:10px;margin:12px 0 10px;font:800 12px/1 Inter,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:' + MAROON + '}',
    '.rp-sec::after{content:"";flex:1;height:1px;background:#e7ebf1}',
    '.rp-sec em{font-style:normal;letter-spacing:.02em;text-transform:none;font-weight:600;color:#6b7686;order:2}',
    '.rp-sec::after{order:1}',
    /* Rows of a list: one card per group, drawn by the rows (g-first / g-last are set after the pages are laid out) */
    '.rp-li{border:1px solid #e3e8ef;margin-top:-1px;background:#fff;padding:9px 16px;display:grid;align-items:center;gap:14px}',
    '.rp-blk.g-first .rp-li{border-top-left-radius:14px;border-top-right-radius:14px}',
    '.rp-blk.g-last .rp-li{border-bottom-left-radius:14px;border-bottom-right-radius:14px}',
    '.rp-nb{width:28px;height:28px;border-radius:9px;background:#eef3f8;color:' + NAVY + ';display:grid;place-items:center;font:800 12.5px/1 "Plus Jakarta Sans",Inter,sans-serif}',
    '.rp-who{min-width:0;display:grid;gap:3px}',
    '.rp-who b{font:700 14px/1.2 Inter,Arial,sans-serif;color:#1b2430;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-who small{font-size:11.5px;line-height:1.2;color:#6b7686;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rp-who.blank b{color:#a3acb9;font-weight:500}',
    /* Timer */
    '.rp-li.tm{grid-template-columns:28px minmax(0,1fr) 96px 62px 82px 92px}',
    '.rp-lim{font-size:11px;color:#6b7686;text-align:right;white-space:nowrap}',
    '.rp-lim i{display:inline-block;width:7px;height:7px;border-radius:50%;margin:0 4px 0 8px;vertical-align:0}',
    '.rp-t{font:800 18px/1 "Plus Jakarta Sans",Inter,sans-serif;color:' + NAVY + ';text-align:right;font-variant-numeric:tabular-nums}',
    '.rp-t.none{color:#c3cad4;font-weight:600}',
    '.rp-pill{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;font:700 11.5px/1 Inter,Arial,sans-serif;white-space:nowrap}',
    '.rp-pill i{width:9px;height:9px;border-radius:50%;flex:none}',
    '.rp-pill.g{background:#dcfce7;color:#15803d}.rp-pill.g i{background:#16a34a}',
    '.rp-pill.y{background:#fef3c7;color:#a16207}.rp-pill.y i{background:#eab308}',
    '.rp-pill.r{background:#fee2e2;color:#b91c1c}.rp-pill.r i{background:#dc2626}',
    '.rp-pill.n{background:#f1f4f8;color:#8a94a3}.rp-pill.n i{background:#c3cad4}',
    '.rp-pill.ok{background:#fff;color:#15803d;box-shadow:inset 0 0 0 1.5px #86efac}',
    '.rp-pill.over{background:#fff;color:#b91c1c;box-shadow:inset 0 0 0 1.5px #fca5a5}',
    '.rp-pill.under{background:#fff;color:#a16207;box-shadow:inset 0 0 0 1.5px #fcd34d}',
    /* Ah-counter */
    '.rp-li.ah{grid-template-columns:28px minmax(0,1fr) repeat(3,62px) 58px}',
    '.rp-ahh{display:grid;grid-template-columns:28px minmax(0,1fr) repeat(3,62px) 58px;gap:14px;padding:0 16px 8px;font:700 10px/1.2 Inter,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#6b7686}',
    '.rp-ahh span{text-align:center}',
    '.rp-c{height:30px;border-radius:9px;display:grid;place-items:center;font:800 15px/1 "Plus Jakarta Sans",Inter,sans-serif;color:#c3cad4;background:#f6f8fb}',
    '.rp-c.on{background:#eef3f8;color:' + NAVY + '}',
    '.rp-c.tot{background:' + NAVY + ';color:#fff}',
    '.rp-c.tot.zero{background:#f1f4f8;color:#a3acb9}',
    '.rp-extra{grid-column:2 / -1;display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:-4px;font-size:12px;line-height:1.45;color:#3b4654}',
    '.rp-w{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;background:#fbf3e2;color:#8a5a00;font-weight:600;font-size:11.5px}',
    '.rp-w b{font-weight:800}',
    '.rp-extra p{margin:0;flex-basis:100%;white-space:pre-wrap}',
    /* Grammarian */
    '.rp-wordc{display:flex;gap:16px;align-items:flex-start;padding:18px 20px;border-radius:16px;background:linear-gradient(135deg,#fdf8ec 0%,#f8efd8 100%);border:1px solid #efdfb4;margin-bottom:22px}',
    '.rp-wordc .rp-qi{width:40px;height:40px;border-radius:12px;background:' + GOLD + ';color:#fff;display:grid;place-items:center;flex:none}',
    '.rp-wordc small{display:block;font:700 10.5px/1 Inter,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8a5a00}',
    '.rp-wordc b{display:block;margin-top:6px;font:800 24px/1.1 "Plus Jakarta Sans",Inter,sans-serif;color:#3d2a00}',
    '.rp-wordc p{margin:8px 0 0;font-size:12.5px;line-height:1.5;color:#4b3a12;white-space:pre-wrap}',
    '.rp-pc{border:1px solid #e3e8ef;border-radius:16px;overflow:hidden;margin-bottom:12px}',
    '.rp-pc-h{display:grid;grid-template-columns:28px minmax(0,1fr);gap:14px;align-items:center;padding:12px 16px;background:#f8fafc;border-bottom:1px solid #e3e8ef}',
    '.rp-pc-b{display:grid;grid-template-columns:1fr 1fr}',
    '.rp-pc-b > div{padding:12px 16px 14px;font-size:12.5px;line-height:1.5;color:#2c3643;white-space:pre-wrap;min-height:64px}',
    '.rp-pc-b > div + div{border-left:1px solid #e3e8ef}',
    '.rp-pc-b h5{display:flex;align-items:center;gap:6px;margin:0 0 6px;font:800 10.5px/1 Inter,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;white-space:normal}',
    '.rp-pc-b .good h5{color:#15803d}.rp-pc-b .better h5{color:#b45309}',
    '.rp-pc-b .dim{color:#b5bdc8}',
    /* GE */
    '.rp-gap{height:14px}',
    '.rp-li.gh{grid-template-columns:28px minmax(0,1fr) auto;background:#f8fafc;padding:11px 16px}',
    '.rp-gs-n{display:flex;gap:6px}',
    '.rp-li.q{grid-template-columns:22px minmax(0,1fr);gap:10px;align-items:start;padding:8px 16px;font-size:12.5px;line-height:1.45;color:#2c3643}',
    '.rp-li.gn{display:block;padding:2px 4px 4px}',
    '.rp-a{width:22px;height:22px;border-radius:50%;display:grid;place-items:center}',
    '.rp-a.y{background:#16a34a;color:#fff}.rp-a.n{background:#dc2626;color:#fff}.rp-a.o{background:#eef1f5;color:#a3acb9}',
    '.rp-gnote{display:flex;gap:8px;align-items:flex-start;margin:4px 8px 6px;padding:9px 12px;border-radius:10px;background:#f5f8fb;font-size:12px;line-height:1.45;color:#3b4654;white-space:pre-wrap}',
    '.rp-gnote svg{color:' + NAVY + ';margin-top:1px}',
    /* Notes */
    '.rp-notes{border-radius:16px;background:#f5f8fb;border-left:4px solid ' + NAVY + ';padding:14px 18px 16px;margin:18px 0 16px}',
    '.rp-notes h4{display:flex;align-items:center;gap:8px;margin:0 0 8px;font:800 12px/1 Inter,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:' + NAVY + '}',
    '.rp-notes p{margin:0;font-size:13px;line-height:1.6;color:#2c3643;white-space:pre-wrap}',
    '.rp-emp{padding:28px;border:1.5px dashed #d6dde6;border-radius:16px;text-align:center;color:#8a94a3;font-size:13px;margin-bottom:20px}',
    /* Tighter steps for a sheet that must stay on one page (the timer's): fit1 rows, fit2 the band and the numbers, fit3 name and role on one line */
    '.rp-page.fit1 .rp-li{padding:5px 14px;gap:12px}.rp-page.fit1 .rp-li.tm{grid-template-columns:24px minmax(0,1fr) 96px 58px 80px 90px}',
    '.rp-page.fit1 .rp-nb{width:24px;height:24px;border-radius:8px;font-size:11.5px}.rp-page.fit1 .rp-sec{margin:8px 0 7px}.rp-page.fit1 .rp-t{font-size:16px}',
    '.rp-page.fit1 .rp-pill{height:22px}.rp-page.fit1 .rp-who{gap:2px}.rp-page.fit1 .rp-who b{font-size:13px}.rp-page.fit1 .rp-who small{font-size:11px}',
    '.rp-page.fit1 .rp-notes{margin:12px 0 10px;padding:10px 14px 12px}.rp-page.fit1 .rp-notes p{font-size:12px;line-height:1.5}',
    '.rp-page.fit2 .rp-hero{padding:20px 40px 18px}.rp-page.fit2 .rp-title{margin-top:12px}.rp-page.fit2 .rp-title h1{font-size:28px}.rp-page.fit2 .rp-ricon{width:54px;height:54px;border-radius:16px}',
    '.rp-page.fit2 .rp-chips{margin-top:12px}.rp-page.fit2 .rp-chip{padding:5px 10px 5px 8px}.rp-page.fit2 .rp-body{padding-top:14px}',
    '.rp-page.fit2 .rp-stats{margin-bottom:8px}.rp-page.fit2 .rp-stat{padding:8px 12px}.rp-page.fit2 .rp-stat b{font-size:20px;margin-top:4px}.rp-page.fit2 .rp-bar{margin-top:5px}',
    '.rp-page.fit2 .rp-li{padding:3px 14px}.rp-page.fit2 .rp-sec{margin:6px 0 5px}',
    '.rp-page.fit3 .rp-who{display:flex;align-items:baseline;gap:8px}.rp-page.fit3 .rp-who b{flex:none;max-width:62%}.rp-page.fit3 .rp-who small{min-width:0}',
    '.rp-page.fit3 .rp-li{padding:2px 14px}.rp-page.fit3 .rp-nb{width:22px;height:22px}.rp-page.fit3 .rp-pill{height:20px;font-size:10.5px}',
  ].join('\n');
  function style() {
    var s = document.getElementById('rp-css');
    if (!s) { s = document.createElement('style'); s.id = 'rp-css'; document.head.appendChild(s); }
    s.textContent = CSS;
  }

  // ── Pieces
  function hero(role, ctx, L) {
    var lim = ctx.minutes ? ctx.minutes + ' min' : '';
    var chip = function (ic, k, v) { return v ? '<span class="rp-chip">' + svg(ICON[ic], 14) + '<em>' + k + '</em><b>' + esc(v) + '</b></span>' : ''; };
    return '<header class="rp-hero"><i class="rp-orb" style="width:300px;height:300px;right:-90px;top:-150px"></i><i class="rp-orb" style="width:180px;height:180px;right:120px;bottom:-120px"></i>' +
      '<div class="rp-brand"><span class="rp-logo"><img src="/logo.png" alt="" /></span><span><b>' + esc(CLUB.name) + '</b><small>Club #' + esc(CLUB.number) + ' · ' + esc(CLUB.tagline) + '</small></span></div>' +
      '<div class="rp-title"><div><small>' + L.kicker + '</small><h1>' + L[role] + '</h1></div><span class="rp-ricon">' + svg(ICON[role], 38, '#fff', 1.7) + '</span></div>' +
      '<div class="rp-chips"><span class="rp-chip">' + svg(ICON.cal, 14) + '<b>' + esc(dateText(ctx.date, ctx.lang)) + '</b></span>' +
      chip('theme', L.theme, ctx.theme) + chip('user', L.by, ctx.who) + chip('clock', L.time, lim) + '</div></header>';
  }
  var stats = function (items, hl) {
    return '<div class="rp-stats" style="grid-template-columns:repeat(' + items.length + ',minmax(0,1fr))">' + items.map(function (s, i) {
      return '<div class="rp-stat' + (i === hl ? ' hl' : '') + '"><small>' + s[0] + '</small><b>' + esc(s[1]) + '</b>' + (s[2] ? '<span>' + esc(s[2]) + '</span>' : '') + (s[3] != null ? '<div class="rp-bar"><i style="width:' + Math.round(s[3] * 100) + '%"></i></div>' : '') + '</div>';
    }).join('') + '</div>';
  };
  var sec = function (t, extra) { return '<div class="rp-sec">' + t + (extra ? '<em>' + extra + '</em>' : '') + '</div>'; };
  var who = function (name, sub) { return '<span class="rp-who' + (name ? '' : ' blank') + '"><b>' + (name ? esc(name) : '—') + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>'; };
  var notesBlock = function (L, t) { return t ? '<div class="rp-notes"><h4>' + svg(ICON.note, 15) + L.notes + '</h4><p>' + esc(t) + '</p></div>' : ''; };

  // Which group a row is in, its number and its label in the report's language
  var grp = function (id) { return /^sp\d/.test(id) ? 'sp' : /^tt\d/.test(id) ? 'tt' : 'roles'; };
  var labelOf = function (id, L, fallback) {
    var m = /^(sp|ev|tt)(\d+)$/.exec(id);
    if (m) return L.label[m[1]] + ' ' + (+m[2] + 1);
    return L.label[id] || fallback || '';
  };
  var numOf = function (id, i) { var m = /^(sp|tt)(\d+)$/.exec(id); return m ? +m[2] + 1 : i + 1; };
  var ORDER = ['pres', 'tme', 'ttm', 'ev0', 'ev1', 'ev2', 'ev3', 'ev4', 'ah', 'gram', 'timer', 'ge'];
  var rank = function (id) { var m = /^(sp|tt)(\d+)$/.exec(id); if (m) return (m[1] === 'sp' ? 0 : 100) + +m[2]; var k = ORDER.indexOf(id); return 200 + (k < 0 ? 50 : k); };
  // The people of the agenda, for a report sent before anything was filled in (an empty sheet to fill by hand)
  function castRows(c, ids) {
    c = c || { sp: [], ev: [] };
    var R = [];
    (c.sp && c.sp.length ? c.sp : [{}, {}, {}]).forEach(function (s, i) { R.push({ id: 'sp' + i, name: s.name || '', title: s.title || '' }); });
    ['tt0', 'tt1', 'tt2'].forEach(function (id) { R.push({ id: id, name: '' }); });
    ['pres', 'tme', 'ttm', 'ge'].forEach(function (id) { R.push({ id: id, name: c[id] || '' }); });
    (c.ev && c.ev.length ? c.ev : [{ i: 0 }, { i: 1 }]).forEach(function (e) { R.push({ id: 'ev' + e.i, name: e.name || '' }); });
    ['ah', 'gram', 'timer'].forEach(function (id) { R.push({ id: id, name: c[id] || '' }); });
    return R.filter(function (r) { return !ids || ids.indexOf(grp(r.id) === 'roles' ? r.id : grp(r.id)) >= 0 || ids.indexOf(r.id.replace(/\d+$/, '')) >= 0; });
  }
  // Rows grouped: [heading + row 1], row 2, …; each row a block of its own so that long lists go on to the next page
  function grouped(rows, L, rowHtml, headOf) {
    var out = [];
    ['sp', 'tt', 'roles'].forEach(function (g) {
      var rs = rows.filter(function (r) { return grp(r.id) === g; }).sort(function (a, b) { return rank(a.id) - rank(b.id); });
      rs.forEach(function (r, i) { out.push({ g: g, html: (i ? '' : sec(L[g], headOf ? headOf(g) : '')) + rowHtml(r, i) }); });
    });
    return out;
  }

  // ── Cronometror
  function timer(data, ctx, L) {
    var rows = (data.rows || []).slice(), blank = !rows.length;
    if (blank) rows = castRows(ctx.cast).map(function (r) { return { id: r.id, name: r.name, label: r.title, kind: /^sp/.test(r.id) ? 'speech' : /^tt/.test(r.id) ? 'tt' : /^ev/.test(r.id) ? 'eval' : r.id === 'gram' ? 'gram' : 'role' }; });
    var spTitle = function (id) { var m = /^sp(\d)$/.exec(id); return m && ctx.cast && ctx.cast.sp[+m[1]] ? ctx.cast.sp[+m[1]].title || '' : ''; };
    var row = function (r, i) {
      var lim = ctx.lim(r.kind || 'role'), has = r.sec != null;
      var stt = !has ? '' : r.ok ? 'ok' : r.sec < lim[0] * 60 ? 'under' : 'over';
      var sub = labelOf(r.id, L, r.label) + (spTitle(r.id) ? ' · ' + spTitle(r.id) : '');
      return '<div class="rp-li tm"><span class="rp-nb">' + numOf(r.id, i) + '</span>' + who(r.name, sub) +
        '<span class="rp-lim"><i style="background:#16a34a"></i>' + fmtLim(lim[0]) + '<i style="background:#eab308"></i>' + fmtLim(lim[1]) + '<i style="background:#dc2626"></i>' + fmtLim(lim[2]) + '</span>' +
        '<span class="rp-t' + (has ? '' : ' none') + '">' + (has ? fmtSec(r.sec) : '–:––') + '</span>' +
        '<span class="rp-pill ' + (r.light || 'n') + '"><i></i>' + L.light[r.light || ''] + '</span>' +
        (stt ? '<span class="rp-pill ' + stt + '">' + L.st[stt] + '</span>' : '<span></span>') + '</div>';
    };
    var timed = (data.rows || []).length, ok = (data.rows || []).filter(function (r) { return r.ok; }).length;
    var len = '';
    var mm = function (t) { var m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
    if (mm(data.start) != null && mm(data.end) != null) { var d = (mm(data.end) - mm(data.start) + 1440) % 1440; len = Math.floor(d / 60) + 'h ' + String(d % 60).padStart(2, '0') + 'm'; }
    var head = stats([[L.timed, String(timed)], [L.inTime, timed ? ok + ' / ' + timed : '–', '', timed ? ok / timed : null], [L.start, data.start || '–'], [L.end, data.end || '–'], [L.length, len || '–']], 1);
    return { stats: head, rows: grouped(rows, L, row, function (g) { var l = ctx.lim(g === 'sp' ? 'speech' : g === 'tt' ? 'tt' : 'role'); return g === 'roles' ? '' : fmtLim(l[0]) + '–' + fmtLim(l[2]) + ' min'; }), notes: data.notes };
  }

  // ── Ah-counter
  function ah(data, ctx, L) {
    var rows = (data.rows || []).slice(), blank = !rows.length;
    if (blank) rows = castRows(ctx.cast).filter(function (r) { return r.id !== 'ah'; });
    var sum = { f: 0, p: 0, rep: 0 }, words = {}, Q = ctx.lang === 'en' ? ['“', '”'] : ['„', '”'];
    rows.forEach(function (r) { sum.f += r.f || 0; sum.p += r.p || 0; sum.rep += r.rep || 0; Object.keys(r.w || {}).forEach(function (k) { words[k] = (words[k] || 0) + (r.w[k] || 0); }); });
    var top = Object.keys(words).filter(function (k) { return words[k]; }).sort(function (a, b) { return words[b] - words[a]; })[0];
    var row = function (r, i) {
      var c = function (n) { return '<span class="rp-c' + (n ? ' on' : '') + '">' + (blank ? '' : n || 0) + '</span>'; };
      var tot = (r.f || 0) + (r.p || 0) + (r.rep || 0);
      var w = Object.keys(r.w || {}).filter(function (k) { return r.w[k]; }).sort(function (a, b) { return r.w[b] - r.w[a]; });
      var extra = w.length || r.note ? '<div class="rp-extra">' + w.map(function (k) { return '<span class="rp-w">' + Q[0] + esc(k) + Q[1] + ' <b>×' + r.w[k] + '</b></span>'; }).join('') + (r.note ? '<p>' + esc(r.note) + '</p>' : '') + '</div>' : '';
      return '<div class="rp-li ah"><span class="rp-nb">' + numOf(r.id, i) + '</span>' + who(r.name, labelOf(r.id, L, r.label)) + c(r.f) + c(r.p) + c(r.rep) +
        '<span class="rp-c tot' + (tot ? '' : ' zero') + '">' + (blank ? '' : tot) + '</span>' + extra + '</div>';
    };
    var cols = '<div class="rp-ahh"><span></span><span style="text-align:left">' + L.people + '</span><span>' + L.f + '</span><span>' + L.p + '</span><span>' + L.rep + '</span><span>' + L.total + '</span></div>';
    var list = grouped(rows, L, row);
    list.forEach(function (b) { if (b.html.indexOf('rp-sec') >= 0) b.html = b.html.replace('</div>', '</div>' + cols); });
    var head = stats([[L.f, String(sum.f)], [L.p, String(sum.p)], [L.rep, String(sum.rep)], [L.total, String(sum.f + sum.p + sum.rep), L.people + ': ' + (blank ? 0 : rows.length)], [L.top, top ? Q[0] + top + Q[1] : '–', top ? '×' + words[top] : '']], 3);
    return { stats: head, rows: list, notes: data.notes };
  }

  // ── Gramatician
  function gram(data, ctx, L) {
    var people = (data.people || []).slice(), blank = !people.length;
    if (blank) people = castRows(ctx.cast).filter(function (r) { return ['ah', 'timer', 'gram'].indexOf(r.id) < 0; });
    var card = function (r, i) {
      var title = r.title || (function () { var m = /^sp(\d)$/.exec(r.id); return m && ctx.cast && ctx.cast.sp[+m[1]] ? ctx.cast.sp[+m[1]].title || '' : ''; })();
      var col = function (cls, ic, h, t) { return '<div class="' + cls + '"><h5>' + svg(ICON[ic], 13) + h + '</h5>' + (t ? esc(t) : '<span class="dim">—</span>') + '</div>'; };
      return '<div class="rp-pc"><div class="rp-pc-h"><span class="rp-nb">' + numOf(r.id, i) + '</span>' + who(r.name, labelOf(r.id, L, r.label) + (title ? ' · ' + title : '')) + '</div>' +
        '<div class="rp-pc-b">' + col('good', 'yes', L.good, r.good) + col('better', 'idea', L.better, r.better) + '</div></div>';
    };
    var out = [];
    if (data.word || data.wordUse) out.push({ html: '<div class="rp-wordc"><span class="rp-qi">' + svg(ICON.quote, 22, '#fff', 2) + '</span><div><small>' + L.word + '</small><b>' + esc(data.word || '—') + '</b>' + (data.wordUse ? '<p><span style="font-weight:700">' + L.wordUse + ':</span> ' + esc(data.wordUse) + '</p>' : '') + '</div></div>' });
    grouped(people, L, card).forEach(function (b) { out.push({ html: b.html }); });
    var head = stats([[L.word, data.word || '–'], [L.noted, String(blank ? 0 : people.length)], [L.sp, String(blank ? 0 : people.filter(function (p) { return grp(p.id) === 'sp'; }).length)], [L.tt, String(blank ? 0 : people.filter(function (p) { return grp(p.id) === 'tt'; }).length)]], 0);
    return { stats: head, rows: out, notes: data.notes };
  }

  // ── Evaluator general
  var GE_T = { en: { before: 'Before the meeting', open: 'Meeting opening', tme: 'Toastmaster', ttm: 'Table Topics master', ge: 'General Evaluator and team' } };
  function ge(data, ctx, L) {
    var tr = ctx.lang === 'en' && window.TM_TR ? window.TM_TR : function (s) { return s; };
    var S = data.sections || [], y = 0, n = 0, all = 0;
    S.forEach(function (s) { (s.items || []).forEach(function (q) { all++; if (q.a === 'y') y++; else if (q.a === 'n') n++; }); });
    var out = [];
    S.forEach(function (s, k) {
      var sy = (s.items || []).filter(function (q) { return q.a === 'y'; }).length, sn = (s.items || []).filter(function (q) { return q.a === 'n'; }).length;
      var title = (GE_T[ctx.lang] || {})[s.key] || tr(s.title);
      var g = 'ge' + k;
      out.push({ g: g, html: (k ? '<div class="rp-gap"></div>' : '') + '<div class="rp-li gh"><span class="rp-nb">' + (k + 1) + '</span>' + who(title, s.who) +
        '<span class="rp-gs-n"><span class="rp-pill g">' + svg(ICON.yes, 12, 'currentColor', 2.6) + sy + '</span><span class="rp-pill r">' + svg(ICON.no, 12, 'currentColor', 2.6) + sn + '</span></span></div>' });
      (s.items || []).forEach(function (q) {
        var a = q.a === 'y' ? 'y' : q.a === 'n' ? 'n' : 'o';
        out.push({ g: g, html: '<div class="rp-li q"><span class="rp-a ' + a + '">' + svg(ICON[a === 'y' ? 'yes' : a === 'n' ? 'no' : 'dash'], 13, 'currentColor', 2.8) + '</span><span>' + esc(tr(q.q)) + '</span></div>' });
      });
      if (s.note) out.push({ g: g, html: '<div class="rp-li gn"><div class="rp-gnote">' + svg(ICON.note, 15) + '<span>' + esc(s.note) + '</span></div></div>' });
    });
    if (!out.length) out.push({ html: '<div class="rp-emp">' + L.empty + '</div>' });
    var head = stats([[L.score, all ? Math.round(y / all * 100) + '%' : '–', y + ' / ' + all, all ? y / all : null], [L.yes, String(y)], [L.no, String(n)], [L.open, String(all - y - n)]], 0);
    return { stats: head, rows: out, notes: data.notes };
  }

  var SHEETS = { timer: timer, ah: ah, ge: ge, gram: gram };
  var NAMES = { timer: 'cronometror', ah: 'ah-counter', gram: 'gramatician', ge: 'evaluator-general' };
  var MINS = { timer: 3, ah: 3, gram: 6, ge: 5 };
  // Sheets kept on one page: laid out again, tighter each time, until they fit (or the tightest step is reached)
  var ONE_PAGE = { timer: 3 };

  // Lays the blocks out on as many A4 pages as they need (the host must be on the page, so that they can be measured)
  function mount(host, role, data, ctx) {
    style();
    data = data || {};
    ctx = ctx || {};
    ctx.lang = ctx.lang || (window.TM_LANG === 'en' ? 'en' : 'ro');
    if (ctx.minutes == null) ctx.minutes = MINS[role];
    if (!ctx.lim) ctx.lim = function () { return [5, 6, 7]; };
    var L = T[ctx.lang] || T.ro;
    var s = SHEETS[role](data, ctx, L);
    var blocks = [{ html: s.stats }].concat(s.rows);
    if (!s.rows.length) blocks.push({ html: '<div class="rp-emp">' + L.empty + '</div>' });
    if (s.notes) blocks.push({ html: notesBlock(L, s.notes) });
    var pages = [];
    for (var lvl = 0; lvl <= (ONE_PAGE[role] || 0); lvl++) { pages = layout(host, role, ctx, L, blocks, lvl); if (pages.length === 1) break; }
    return pages;
  }
  function layout(host, role, ctx, L, blocks, lvl) {
    host.innerHTML = '';
    var pages = [], fit = '';
    for (var f = 1; f <= lvl; f++) fit += ' fit' + f;
    var page = function (first) {
      var p = document.createElement('div'); p.className = 'rp-page' + fit; p.setAttribute('data-no-tr', ''); p.setAttribute('lang', ctx.lang);
      p.innerHTML = (first ? hero(role, ctx, L) : '<div class="rp-strip"><b>' + L[role] + '</b><span>' + esc(dateText(ctx.date, ctx.lang)) + (ctx.who ? ' · ' + esc(ctx.who) : '') + '</span></div>') +
        '<div class="rp-body"></div><div class="rp-foot"><span><b>' + esc(CLUB.name) + '</b> · MyToast</span><span class="rp-pn"></span></div>';
      host.appendChild(p); pages.push(p);
      return p.querySelector('.rp-body');
    };
    var body = page(true);
    blocks.forEach(function (b) {
      if (!b.html) return;
      var el = document.createElement('div'); el.className = 'rp-blk'; el.innerHTML = b.html;
      if (b.g) el.setAttribute('data-g', b.g);
      body.appendChild(el);
      if (body.scrollHeight > body.clientHeight + 1 && body.children.length > 1) {
        body.removeChild(el); body = page(false);
        if (b.g && L[b.g] && !el.querySelector('.rp-sec')) el.innerHTML = sec(L[b.g], L.cont) + el.innerHTML;
        body.appendChild(el);
      }
    });
    // The rows of one group make one card on each page: round its ends
    pages.forEach(function (p, k) {
      var kids = [].slice.call(p.querySelectorAll('.rp-body > .rp-blk'));
      kids.forEach(function (el, i) {
        var g = el.getAttribute('data-g'); if (!g) return;
        if (!kids[i - 1] || kids[i - 1].getAttribute('data-g') !== g || el.querySelector('.rp-sec')) el.classList.add('g-first');
        if (!kids[i + 1] || kids[i + 1].getAttribute('data-g') !== g || kids[i + 1].querySelector('.rp-sec')) el.classList.add('g-last');
      });
      p.querySelector('.rp-pn').textContent = L.page.replace('{a}', k + 1).replace('{b}', pages.length);
    });
    return pages;
  }
  window.TMReports = { mount: mount, name: function (role, date) { return 'raport-' + (NAMES[role] || role) + '-' + date; }, roles: Object.keys(SHEETS) };
})();
