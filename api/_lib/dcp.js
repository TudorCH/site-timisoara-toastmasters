// Distinguished Club Program progress from Toastmasters' public club report
// (dashboards.toastmasters.org/ClubReport.aspx?id=<club>; no login, no official API): the 10 goals, membership
// and the goals met. A Vercel Cron reads it every morning (see vercel.json) and writes it into the President's
// "Distinguished Club Program" section in MyToast; officers can also refresh it from there.
//
// The page is a report meant for people, not an API: if Toastmasters changes its layout the parser stops
// finding the goals and the sync fails loudly (the last good numbers stay).
const { configured, pipeline, k } = require('./store');

const CLUB_ID = require('../../club.config.js').id;   // the club number (club.config.js), public on every page of the site
const REPORT_URL = (id) => 'https://dashboards.toastmasters.org/ClubReport.aspx?id=' + id;
const KEY = 'dash:dcp';

const parseJson = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const cellText = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&ndash;/g, '–').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
const num = (t) => (/^\d+$/.test(t) ? +t : t === 'Y' ? 1 : t === 'N' ? 0 : NaN);

// The goals table: rows of cells; a goal's number cell starts it, goals 9 and 10 have two lines each.
function parse(html) {
  const head = /Base<p>(\d+)<\/p>[\s\S]*?To Date<p>(\d+)<\/p>[\s\S]*?Net Growth<p>(-?\d+)<\/p>[\s\S]*?<span>Goals<\/span>\s*<\/div>\s*<p class='para'>(\d+)<\/p>/.exec(html);
  const at = html.indexOf('Goals to Achieve');
  if (!head || at < 0) throw new Error('DCP: the club report has a new layout');
  const rows = [];
  html.slice(at).replace(/<tr[\s\S]*?<\/tr>/g, (tr) => {
    const cells = [];
    tr.replace(/<td[^>]*>([\s\S]*?)<\/td>/g, (_, c) => { cells.push(cellText(c)); return ''; });
    if (cells.length) rows.push(cells);
    return '';
  });
  // A goal line: [n?, label, goal, to date, status?]; the goal number is in the first cell of its first line
  const lines = [];
  let cur = 0;
  rows.forEach((c) => {
    let i = 0;
    if (/^\d{1,2}$/.test(c[0]) && c.length >= 4 && !Number.isNaN(num(c[2])) && !Number.isNaN(num(c[3]))) { cur = +c[0]; i = 1; }
    else if (!(c.length >= 3 && !Number.isNaN(num(c[1])) && !Number.isNaN(num(c[2])))) return;
    if (cur < 1 || cur > 10) return;
    lines.push({ goal: cur, label: c[i], target: num(c[i + 1]), toDate: num(c[i + 2]), status: c[i + 3] || '' });
  });
  const goals = [];
  for (let g = 1; g <= 10; g++) {
    const ls = lines.filter((l) => l.goal === g);
    if (!ls.length) throw new Error('DCP: goal ' + g + ' not found in the club report');
    let realizat, tinta, met;
    if (g === 9) {        // 4 officers trained in each of the two periods
      tinta = ls[0].target;
      realizat = Math.min.apply(null, ls.map((l) => l.toDate));
      met = ls.every((l) => l.toDate >= l.target);
    } else if (g === 10) { // dues on time and officer list on time
      tinta = 1;
      met = ls.every((l) => l.toDate >= 1);
      realizat = met ? 1 : 0;
    } else {
      tinta = ls[0].target; realizat = ls[0].toDate; met = realizat >= tinta;
    }
    goals.push({ goal: g, realizat, tinta, met, lines: ls.map((l) => ({ label: l.label, target: l.target, toDate: l.toDate, status: l.status })) });
  }
  return { base: +head[1], toDate: +head[2], net: +head[3], met: +head[4], goals, info: clubInfo(html) };
}
// The club's place in the organisation, from the report's heading ("Region: 10", "Division: F", "Chartered: 12/16/2008")
function clubInfo(html) {
  const text = cellText(html.replace(/<(script|style|select)[\s\S]*?<\/\1>/gi, ' '));
  const get = (label) => { const m = new RegExp(label + ':\\s*([A-Za-z0-9/]{1,12})').exec(text); return m ? m[1] : ''; };
  const ch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(get('Chartered'));
  const num = /\b(\d{8})\s+[A-Z]/.exec(text);
  return { number: num ? num[1] : '', region: get('Region'), district: get('District'), division: get('Division'), area: get('Area'),
    chartered: ch ? ch[3] + '-' + ch[1].padStart(2, '0') + '-' + ch[2].padStart(2, '0') : '' };
}

async function fetchReport(id) {
  const r = await fetch(REPORT_URL(id || CLUB_ID), { headers: { 'User-Agent': 'Mozilla/5.0 (club site sync)' }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error('DCP: the club report answered ' + r.status);
  return parse(await r.text());
}

const read = async () => parseJson((await pipeline([['GET', k(KEY)]]))[0]);

// Fetches the report and writes it into the President's DCP rows (by order: goal 1 is the first row).
// withSeeds: dash.js's helper that gives a workspace its default rows.
async function sync(withSeeds, officers) {
  if (!configured()) throw new Error('DCP: no database');
  const rep = await fetchReport();
  const [raw] = await pipeline([['GET', k('dash:ws:pres')]]);
  const ws = withSeeds('pres', parseJson(raw), officers);
  const rows = ws.sec.dcp || [];
  rep.goals.forEach((g, i) => {
    const row = rows[i];
    if (!row) return;
    row.f = Object.assign({}, row.f, { realizat: String(g.realizat), tinta: String(g.tinta) });
    if (g.goal === 9) row.f.note = g.lines.map((l) => l.label.replace(/^Club officer roles trained /, 'Ofițeri instruiți ') + ': ' + l.toDate + '/' + l.target).join('; ');
    row.by = 'toastmasters.org'; row.at = Date.now();
  });
  const saved = { at: Date.now(), club: CLUB_ID, url: REPORT_URL(CLUB_ID), base: rep.base, toDate: rep.toDate, net: rep.net, met: rep.met, goals: rep.goals, info: rep.info };
  await pipeline([['SET', k('dash:ws:pres'), JSON.stringify(ws)], ['SET', k(KEY), JSON.stringify(saved)]]);
  return saved;
}

module.exports = { parse, fetchReport, sync, read, CLUB_ID, REPORT_URL };
