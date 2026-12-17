// Two-way sync between the club's Google Sheet ("Planificare 2027": one row per role, one column per meeting)
// and the agendas on the site.
//
// Sheet → site: an Apps Script in the sheet (see scriptText) sends the whole grid on every edit and every
// 10 minutes. Each cell that changed since the last grid becomes a request that waits for VPE, the same as
// a member's request on the dashboard (from: 'sheet'; replace: a name in a taken role; remove: a cleared cell).
// The newest change wins: a later request for the same role replaces the earlier one.
// Site → sheet: every time an agenda is saved (VPE approves, assigns or frees a role, the agenda maker saves)
// its column is written into the sheet through the same script (a web app, doPost).
// A request VPE rejects puts the agenda's value back into the sheet.
//
// Storage: sheet:cfg = { url, in: { at, changes, error }, out: { at, ok, error } }, sheet:snap = { date: { slot: text } }
const CLUB = require('../../club.config.js');
const { pipeline, k, hmac, secret } = require('./store');

// Row labels in the sheet → agenda slots. The same list lives in the Apps Script below.
const ROWS = [
  [/^toastmaster\b(?!.*evaluat)/, 'roles.tme'],
  [/^discurs\s*1/, 'speeches.0.speaker'],
  [/^discurs\s*2/, 'speeches.1.speaker'],
  [/^discurs\s*3/, 'speeches.2.speaker'],
  [/^table\s*topics/, 'roles.ttm'],
  [/^evaluator\s*general/, 'roles.ge'],
  [/^evaluator\s*d\s*1/, 'speeches.0.evaluator'],
  [/^evaluator\s*d\s*2/, 'speeches.1.evaluator'],
  [/^evaluator\s*d\s*3/, 'speeches.2.evaluator'],
  [/^(numarator|ah)/, 'roles.ah'],
  [/^gramatician/, 'roles.gram'],
  [/^(timer|cronometr)/, 'roles.timer'],
];
const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const slotOfLabel = (label) => { const l = fold(label); const r = ROWS.find(([re]) => re.test(l)); return r ? r[1] : null; };
// "13.01.2027 🇬🇧" → 2027-01-13
function dateOfHeader(h) {
  const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(String(h || ''));
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}
// A cell's text: "-" and similar mean nobody
const cellText = (v) => { const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return /^[-–—.?x]*$/i.test(t) ? '' : t.slice(0, 60); };

// The grid as { date: { slot: text } }
function parseGrid(grid) {
  const out = {};
  if (!Array.isArray(grid) || !grid.length) return out;
  const head = grid.findIndex((r) => Array.isArray(r) && r.filter(dateOfHeader).length >= 3);
  if (head < 0) return out;
  const cols = grid[head].map(dateOfHeader);
  grid.slice(head + 1).forEach((row) => {
    if (!Array.isArray(row)) return;
    const slot = slotOfLabel(row[0]);
    if (!slot) return;
    cols.forEach((d, c) => { if (d && c > 0) { out[d] = out[d] || {}; out[d][slot] = cellText(row[c]); } });
  });
  return out;
}

// The sheet uses short names ("Sorin", "Alex D."): the member they mean, or the text as written
const nk = (s) => fold(s).replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1).sort().join(' ');
function matchName(raw, members) {
  const t = String(raw || '').replace(/[:;)(]+$/g, '').trim();
  if (!t) return '';
  const key = nk(t);
  const exact = members.find((m) => nk(m.name) === key || (m.fullName && nk(m.fullName) === key));
  if (exact) return exact.name;
  const words = fold(t).replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (!words.length) return t;
  const first = words[0], initial = words[1] ? words[1][0] : '';
  const hits = members.filter((m) => {
    const w = fold(m.name).replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter(Boolean);
    return w.includes(first) && (!initial || w.some((x) => x !== first && x[0] === initial));
  });
  return hits.length === 1 ? hits[0].name : t;
}
const same = (a, b) => nk(a) === nk(b) || (!a && !b);

const sheetSecret = () => hmac(secret(), 'tm-sheet-sync').slice(0, 32);
const parseJson = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
async function readCfg() {
  const [rc, rs] = await pipeline([['GET', k('sheet:cfg')], ['GET', k('sheet:snap')]]);
  return { cfg: parseJson(rc) || {}, snap: parseJson(rs) || {} };
}

// Writes the columns of these agendas into the sheet. Never throws: the agenda is saved either way.
async function pushAgendas(agendas, slotsOf) {
  try {
    const { cfg, snap } = await readCfg();
    if (!cfg.url || !agendas.length) return null;
    // A cell whose change from the sheet still waits for VPE keeps what the sheet says
    const [pends] = await pipeline([['MGET', ...agendas.map((a) => k('signups:' + a.date))]]);
    const write = agendas.map((a, i) => {
      const cells = {}, p = parseJson((pends || [])[i]) || {};
      slotsOf(a).forEach((x) => { if (!(p[x.slot] && p[x.slot].from === 'sheet')) cells[x.slot] = x.name || ''; });
      return { date: a.date, cells };
    });
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 9000);
    let ok = false, error = '';
    try {
      const r = await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ secret: sheetSecret(), write }), signal: ctl.signal, redirect: 'follow' });
      const j = await r.json().catch(() => null);
      ok = !!(j && j.ok);
      if (!ok) error = (j && j.error) || 'HTTP ' + r.status;
    } catch (e) { error = e.name === 'AbortError' ? 'sheet-ul nu a răspuns în 9 secunde' : String(e.message || e).slice(0, 160); }
    clearTimeout(t);
    // What the site wrote is not a change coming from the sheet
    if (ok) write.forEach((w) => { snap[w.date] = Object.assign(snap[w.date] || {}, w.cells); });
    cfg.out = { at: Date.now(), ok, error, dates: write.map((w) => w.date) };
    await pipeline([['SET', k('sheet:cfg'), JSON.stringify(cfg)]].concat(ok ? [['SET', k('sheet:snap'), JSON.stringify(snap)]] : []));
    return ok;
  } catch (e) { console.error('sheet push:', e); return false; }
}

// The sheet answers in 2-9 seconds (Apps Script), so a save does not wait for it: the push runs after the
// response, through Vercel's waitUntil (the request-context hook that @vercel/functions also uses).
// Pushes from one instance run one after another, so two quick saves don't race on sheet:cfg / sheet:snap.
// Where there is no such hook (a local run), the caller waits for the push as before.
function waitUntil(p) {
  try {
    const ctx = globalThis[Symbol.for('@vercel/request-context')];
    const c = ctx && typeof ctx.get === 'function' ? ctx.get() : null;
    if (c && typeof c.waitUntil === 'function') { c.waitUntil(p); return true; }
  } catch (e) { /* no request context */ }
  return false;
}
let pushChain = Promise.resolve();
function pushLater(agendas, slotsOf) {
  const p = pushChain = pushChain.then(() => pushAgendas(agendas, slotsOf)).catch(() => false);
  return waitUntil(p) ? null : p;
}

// The Apps Script to paste in the sheet (Extensions → Apps Script)
function scriptText(endpoint, sheetName) {
  return `// Sincronizare roluri: Google Sheet <-> MyToast (${CLUB.name})
// 1. Lipește tot codul în Extensii → Apps Script, salvează.
// 2. Rulează o dată funcția setup (butonul Run) și acceptă permisiunile.
// 3. Deploy → New deployment → Web app: Execute as „Me”, Who has access „Anyone”. Copiază URL-ul în MyToast, la Setări.
const SITE = ${JSON.stringify(endpoint)};
const SECRET = ${JSON.stringify(sheetSecret())};
const SHEET = ${JSON.stringify(sheetName)};
const ROWS = [
${ROWS.map(([re, slot]) => `  [${re.toString()}, '${slot}'],`).join('\n')}
];
const fold = (s) => String(s || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/\\s+/g, ' ').trim();
const slotOf = (label) => { const l = fold(label); const r = ROWS.find((x) => x[0].test(l)); return r ? r[1] : null; };
const dateOf = (h) => { const m = /(\\d{1,2})\\.(\\d{1,2})\\.(\\d{4})/.exec(String(h || '')); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null; };
const sheet = () => SpreadsheetApp.getActive().getSheetByName(SHEET) || SpreadsheetApp.getActive().getSheets()[0];

// Sheet → site: the whole grid; the site finds what changed
function sendAll() {
  const grid = sheet().getDataRange().getDisplayValues();
  UrlFetchApp.fetch(SITE, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ secret: SECRET, grid: grid }), muteHttpExceptions: true });
}
function onEditSync(e) { if (e && e.range && e.range.getSheet().getName() !== sheet().getName()) return; sendAll(); }

// Site → sheet: { secret, write: [{ date, cells: { slot: name } }] } or { secret, ping: true }
function doPost(e) {
  const out = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let b; try { b = JSON.parse(e.postData.contents); } catch (x) { return out({ error: 'JSON invalid' }); }
  if (b.secret !== SECRET) return out({ error: 'secret greșit' });
  if (b.ping) return out({ ok: true, sheet: sheet().getName() });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet(), grid = sh.getDataRange().getDisplayValues();
    let head = grid.findIndex((r) => r.filter(dateOf).length >= 3);
    if (head < 0) return out({ error: 'nu găsesc rândul cu datele' });
    const cols = {}; grid[head].forEach((h, c) => { const d = dateOf(h); if (d && c > 0) cols[d] = c; });
    const rows = {}; grid.forEach((r, i) => { if (i > head) { const s = slotOf(r[0]); if (s && !(s in rows)) rows[s] = i; } });
    let n = 0;
    (b.write || []).forEach((w) => {
      const c = cols[w.date]; if (c == null) return;
      Object.keys(w.cells || {}).forEach((s) => {
        const r = rows[s]; if (r == null) return;
        const v = w.cells[s] || '';
        if (String(grid[r][c]).trim() !== v) { sh.getRange(r + 1, c + 1).setValue(v); n++; }
      });
    });
    return out({ ok: true, written: n });
  } finally { lock.releaseLock(); }
}

// Run once: triggers on edit and every 10 minutes, then a first full send
function setup() {
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('onEditSync').forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
  ScriptApp.newTrigger('sendAll').timeBased().everyMinutes(10).create();
  sendAll();
}
`;
}

module.exports = { ROWS, slotOfLabel, parseGrid, matchName, same, sheetSecret, readCfg, pushAgendas, pushLater, scriptText, fold };
