// Admin API for /admin/stats.
//   POST ?action=login   { password }   sets the tm_admin session cookie (7 days)
//   POST ?action=logout                  clears it
//   GET  ?action=session                 200 when the board session is valid (the blog editor checks it)
//   GET  ?action=stats&days=30           visits, sources, devices, events and form submissions
//   POST ?action=delete  { id }          deletes one form submission (GDPR requests)
// Meeting agendas (/admin/agenda), kept until deleted. No password (club's choice); writes rate-limited:
//   GET  ?action=agendas                 saved dates, names used before (autocomplete), club defaults
//   GET  ?action=agenda&date=YYYY-MM-DD  one agenda
//   POST ?action=agenda-save   { agenda }
//   POST ?action=agenda-delete { date }
//   POST ?action=agenda-settings { settings }   club defaults for new agendas (officers, venue...): officers only
//                                         (a MyToast officer session or the board cookie), since it holds the officers list
// Word of the evening (same access rules as agendas):
//   GET  ?action=words                   words from 60 days ago on, by meeting date
//   POST ?action=word-save   { date, word, definition, example, by }   also fills that agenda's word
//   POST ?action=word-delete { date }
// Best Table Topics speaker vote (/admin/vot creates it, /v/<id> is the voters' page from the QR code), see _lib/votes.js:
//   POST ?action=vote-create { title, date, lang, candidates }   returns the organizer's key
//   GET  ?action=vote-admin&id=&key=     vote + results          POST ?action=vote-update { id, key, ...changes }
//   POST ?action=vote-delete { id, key }
//   GET  ?action=vote&id=                public: ballot, no login  POST ?action=vote-cast { id, c }
// Needs ADMIN_PASSWORD in Vercel; stats need the Upstash Redis integration (see _lib/store.js).
const { configured, pipeline, k, day, hmac, secret, clientIp, envNames, ENV } = require('./_lib/store');
const { sign, safeEqual, isAuthed, isBlog, sameOrigin, parseBody } = require('./_lib/auth');
const votes = require('./_lib/votes');

const COOKIE = 'tm_admin';
const SESSION_DAYS = 7;

async function login(req, res) {
  // Public site: no password; /admin opens after the dashboard's email code, for the site admins only
  if (ENV === 'production') return res.status(403).json({ error: 'Pe site, administrarea se deschide doar după logarea cu cod pe email din MyToast.' });
  if (!process.env.ADMIN_PASSWORD) return res.status(503).json({ error: 'ADMIN_PASSWORD nu e setat în Vercel.' });
  // At most 10 attempts per IP every 15 minutes (only when Redis is connected).
  const rl = k('rl:login:' + hmac(secret(), clientIp(req)).slice(0, 16));
  if (configured()) {
    const [, n] = await pipeline([['SET', rl, 0, 'EX', 900, 'NX'], ['INCR', rl]]);
    if (n > 10) return res.status(429).json({ error: 'Prea multe încercări. Mai încearcă peste 15 minute.' });
  }
  const { password } = parseBody(req);
  if (!password || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
    await new Promise(r => setTimeout(r, 600));
    return res.status(401).json({ error: 'Parolă greșită.' });
  }
  if (configured()) await pipeline([['DEL', rl]]);
  const exp = Date.now() + SESSION_DAYS * 86400000;
  res.setHeader('Set-Cookie', `${COOKIE}=${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`);
  return res.status(200).json({ ok: true });
}

// Sums hash fields over several days and returns the top entries.
function top(hashes, n) {
  const sum = {};
  for (const h of hashes) {
    if (!Array.isArray(h)) continue;
    for (let i = 0; i < h.length; i += 2) sum[h[i]] = (sum[h[i]] || 0) + Number(h[i + 1]);
  }
  return Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, n);
}

async function stats(req, res) {
  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 180);
  if (!configured()) return res.status(200).json({ configured: false, env: ENV, days, envNames: envNames() });

  const dates = Array.from({ length: days }, (_, i) => day(days - 1 - i));      // oldest → today
  const prev = Array.from({ length: days }, (_, i) => day(2 * days - 1 - i));   // the period before
  const cmds = [];
  for (const d of dates) cmds.push(['GET', k('pv:' + d)], ['PFCOUNT', k('uv:' + d)], ['HGETALL', k('ev:' + d)],
    ['HGETALL', k('pages:' + d)], ['HGETALL', k('ref:' + d)], ['HGETALL', k('dev:' + d)], ['HGETALL', k('cty:' + d)]);
  for (const d of prev) cmds.push(['GET', k('pv:' + d)], ['PFCOUNT', k('uv:' + d)], ['HGET', k('ev:' + d), 'reg']);
  // Form submissions: drop index entries whose records have expired, then read the latest 200.
  const cutoff = Date.now() - 365 * 86400000;
  cmds.push(['ZREMRANGEBYSCORE', k('reg:index'), 0, cutoff], ['ZREVRANGE', k('reg:index'), 0, 199]);
  const out = await pipeline(cmds);

  const per = 7, daily = [], pages = [], refs = [], devs = [], ctys = [], evs = [];
  dates.forEach((date, i) => {
    const [pv, uv, ev, pg, rf, dv, ct] = out.slice(i * per, i * per + per);
    const e = {}; if (Array.isArray(ev)) for (let j = 0; j < ev.length; j += 2) e[ev[j]] = Number(ev[j + 1]);
    daily.push({ date, pv: Number(pv) || 0, uv: Number(uv) || 0, reg: e.reg || 0, chat: e.chat || 0, conv: e.chatconv || 0 });
    pages.push(pg); refs.push(rf); devs.push(dv); ctys.push(ct); evs.push(ev);
  });
  let o = days * per;
  const previous = { pv: 0, uv: 0, reg: 0 };
  for (let i = 0; i < days; i++, o += 3) {
    previous.pv += Number(out[o]) || 0; previous.uv += Number(out[o + 1]) || 0; previous.reg += Number(out[o + 2]) || 0;
  }
  const ids = out[o + 1] || [];

  let registrations = [];
  if (ids.length) {
    const recs = await pipeline([['MGET', ...ids.map(id => k('reg:' + id))]]);
    registrations = (recs[0] || []).map(r => { try { return r && JSON.parse(r); } catch { return null; } }).filter(Boolean);
  }

  const total = key => daily.reduce((s, d) => s + d[key], 0);
  return res.status(200).json({
    configured: true, env: ENV, days,
    totals: { pv: total('pv'), uv: total('uv'), reg: total('reg'), chat: total('chat'), conv: total('conv') },
    previous,
    daily,
    pages: top(pages, 15),
    refs: top(refs, 10),
    devices: top(devs, 5),
    countries: top(ctys, 10),
    clicks: top(evs, 30).filter(([n]) => n.startsWith('click:')).map(([n, c]) => [n.slice(6), c]),
    links: top(evs, 60).filter(([n]) => n.startsWith('link:')).map(([n, c]) => [n.slice(5), c]),
    registrations,
  });
}

async function remove(req, res) {
  const { id } = parseBody(req);
  if (!/^[a-z0-9-]{6,40}$/i.test(String(id || ''))) return res.status(400).json({ error: 'ID invalid.' });
  await pipeline([['DEL', k('reg:' + id)], ['ZREM', k('reg:index'), id]]);
  return res.status(200).json({ ok: true });
}

// ── Agendas ──
const AG_DATE = /^\d{4}-\d{2}-\d{2}$/;
const AG_MAX = 40000;   // bytes of JSON per agenda; a full one is ~3 KB
// Keeps only plain data: short strings, numbers, booleans, small arrays/objects with simple keys.
function clean(v, depth = 0) {
  if (typeof v === 'string') return v.slice(0, 400);
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'boolean' || v === null) return v;
  if (depth > 4) return null;
  if (Array.isArray(v)) return v.slice(0, 150).map(x => clean(x, depth + 1));   // room for the members list
  if (typeof v === 'object') {
    const o = {};
    for (const [key, x] of Object.entries(v).slice(0, 60)) if (/^[a-zA-Z0-9_]{1,30}$/.test(key)) o[key] = clean(x, depth + 1);
    return o;
  }
  return null;
}
const parseJson = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
// Every person named in an agenda, for autocomplete next time.
function namesIn(a) {
  const out = [];
  const add = n => { if (typeof n === 'string' && n.trim() && n.length <= 60) out.push(n.trim()); };
  Object.values(a.roles || {}).forEach(add);
  (a.speeches || []).forEach(s => { if (s) { add(s.speaker); add(s.evaluator); } });
  if (a.vote) add(a.vote.name);
  (a.extras || []).forEach(x => { if (x) add(x.name); });
  Object.values((a.club && a.club.officers) || {}).forEach(add);
  return [...new Set(out)];
}

// At most 120 agenda writes per IP per hour (plenty for editing, stops scripted spam).
async function agendaRateLimited(req) {
  if (!configured()) return false;
  const rl = k('rl:agenda:' + hmac(secret(), clientIp(req)).slice(0, 16));
  const [, n] = await pipeline([['SET', rl, 0, 'EX', 3600, 'NX'], ['INCR', rl]]);
  return n > 120;
}

async function agendaList(req, res) {
  if (!configured()) return res.status(200).json({ configured: false, agendas: [], names: [], settings: null });
  const [dates, names, settings] = await pipeline([
    ['ZREVRANGE', k('agenda:index'), 0, 199], ['SMEMBERS', k('agenda:names')], ['GET', k('agenda:settings')],
  ]);
  let titles = [];
  if (dates && dates.length) titles = (await pipeline([['MGET', ...dates.map(d => k('agenda:' + d))]]))[0] || [];
  // Each speaker's path and level, to fill a new speech (asc order: the latest speech wins)
  const parsed = titles.map(parseJson).filter((a) => a && a.date).sort((x, y) => (x.date < y.date ? -1 : 1));
  const paths = await require('./members').speakerPaths(parsed).catch(() => ({}));
  return res.status(200).json({
    configured: true,
    agendas: (dates || []).map((date, i) => { const a = parseJson(titles[i]) || {}; return { date, title: a.title || '', lang: a.lang || 'ro' }; }),
    names: (names || []).sort((a, b) => a.localeCompare(b, 'ro')),
    settings: parseJson(settings),
    words: await wordMap(),
    paths,
  });
}
async function agendaGet(req, res) {
  const date = String(req.query.date || '');
  if (!AG_DATE.test(date)) return res.status(400).json({ error: 'Dată invalidă.' });
  const [raw] = await pipeline([['GET', k('agenda:' + date)]]);
  const agenda = parseJson(raw);
  return agenda ? res.status(200).json({ agenda }) : res.status(404).json({ error: 'Agenda nu există.' });
}
async function agendaSave(req, res) {
  if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată, agenda nu se poate salva.' });
  const agenda = clean(parseBody(req).agenda);
  if (!agenda || !AG_DATE.test(agenda.date || '')) return res.status(400).json({ error: 'Agenda nu are o dată validă.' });
  agenda.updated = Date.now();
  const json = JSON.stringify(agenda);
  if (json.length > AG_MAX) return res.status(413).json({ error: 'Agenda e prea mare.' });
  const cmds = [['SET', k('agenda:' + agenda.date), json], ['ZADD', k('agenda:index'), Date.parse(agenda.date), agenda.date]];
  const names = namesIn(agenda);
  if (names.length) cmds.push(['SADD', k('agenda:names'), ...names]);
  await pipeline(cmds);
  await require('./_lib/sheet').pushLater([agenda], require('./dash').slotsOf);   // the column in the club's Google Sheet
  return res.status(200).json({ ok: true, updated: agenda.updated });
}
async function agendaDelete(req, res) {
  const { date } = parseBody(req);
  if (!AG_DATE.test(String(date || ''))) return res.status(400).json({ error: 'Dată invalidă.' });
  await pipeline([['DEL', k('agenda:' + date)], ['ZREM', k('agenda:index'), date]]);
  return res.status(200).json({ ok: true });
}
async function agendaSettings(req, res) {
  if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată.' });
  const settings = clean(parseBody(req).settings);
  const json = JSON.stringify(settings || {});
  if (json.length > AG_MAX) return res.status(413).json({ error: 'Setările sunt prea mari.' });
  await pipeline([['SET', k('agenda:settings'), json]]);
  return res.status(200).json({ ok: true });
}

// ── Word of the evening ──
const WORDS = 'words';
async function wordMap() {
  const [raw] = await pipeline([['HGETALL', k(WORDS)]]);
  const out = {}, from = day(60);
  for (let i = 0; raw && i < raw.length; i += 2) { const w = parseJson(raw[i + 1]); if (w && raw[i] >= from) out[raw[i]] = w; }
  return out;
}
async function wordSave(req, res) {
  if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată.' });
  const b = parseBody(req);
  const t = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const date = String(b.date || ''), word = t(b.word, 60);
  if (!AG_DATE.test(date) || !word) return res.status(400).json({ error: 'Alege data și scrie cuvântul.' });
  const entry = { word, definition: t(b.definition, 400), example: t(b.example, 400), by: t(b.by, 60), updated: Date.now() };
  const [oldRaw, agRaw] = await pipeline([['HGET', k(WORDS), date], ['GET', k('agenda:' + date)]]);
  const old = parseJson(oldRaw), ag = parseJson(agRaw);
  const cmds = [['HSET', k(WORDS), date, JSON.stringify(entry)]];
  // That meeting's agenda shows the word, unless someone typed a different one there by hand
  if (ag && (!ag.word || (old && ag.word === old.word))) { ag.word = word; cmds.push(['SET', k('agenda:' + date), JSON.stringify(ag)]); }
  await pipeline(cmds);
  return res.status(200).json({ ok: true, agendaUpdated: cmds.length > 1 });
}
async function wordDelete(req, res) {
  const date = String(parseBody(req).date || '');
  if (!AG_DATE.test(date)) return res.status(400).json({ error: 'Dată invalidă.' });
  await pipeline([['HDEL', k(WORDS), date]]);
  return res.status(200).json({ ok: true });
}

module.exports = async function handler(req, res) {
  require('./_lib/spelling').wrapJson(res);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const action = req.query.action;
  try {
    if (req.method === 'POST' && !sameOrigin(req)) return res.status(403).json({ error: 'Origine invalidă.' });
    if (action === 'login' && req.method === 'POST') return await login(req, res);
    if (action === 'logout' && req.method === 'POST') {
      res.setHeader('Set-Cookie', [
        `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`,
        'tm_blog=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0',
      ]);
      return res.status(200).json({ ok: true });
    }
    // Agendas are open (no password, by the club's choice); writes are rate-limited per IP.
    if (action === 'agendas' && req.method === 'GET') return await agendaList(req, res);
    if (action === 'agenda' && req.method === 'GET') return await agendaGet(req, res);
    if (action === 'words' && req.method === 'GET') return res.status(200).json({ words: configured() ? await wordMap() : {} });
    if (/^word-(save|delete)$/.test(action || '') && req.method === 'POST') {
      if (await agendaRateLimited(req)) return res.status(429).json({ error: 'Prea multe modificări. Mai încearcă peste o oră.' });
      return action === 'word-save' ? await wordSave(req, res) : await wordDelete(req, res);
    }
    if (/^agenda-(save|delete|settings)$/.test(action || '') && req.method === 'POST') {
      if (await agendaRateLimited(req)) return res.status(429).json({ error: 'Prea multe modificări. Mai încearcă peste o oră.' });
      // The club's settings hold the officers list, which decides who is an officer in MyToast: officers only
      if (action === 'agenda-settings' && !isAuthed(req) && !(await require('./dash').officerSession(req))) {
        return res.status(403).json({ error: 'Doar ofițerii pot schimba datele clubului și lista de membri. Intră în MyToast ca ofițer și încearcă din nou.' });
      }
      if (action === 'agenda-save') return await agendaSave(req, res);
      if (action === 'agenda-delete') return await agendaDelete(req, res);
      return await agendaSettings(req, res);
    }
    // Votes: organizer actions need the vote's key; voting itself needs no login (rate-limited per network)
    if (action === 'vote' && req.method === 'GET') return await votes.publicGet(req, res);
    if (action === 'vote-cast' && req.method === 'POST') {
      if (await votes.castRateLimited(req)) return res.status(429).json({ error: 'too_many' });
      return await votes.cast(req, res);
    }
    if (action === 'vote-admin' && req.method === 'GET') return await votes.adminGet(req, res);
    if (/^vote-(create|update|delete)$/.test(action || '') && req.method === 'POST') {
      if (await agendaRateLimited(req)) return res.status(429).json({ error: 'Prea multe modificări. Mai încearcă peste o oră.' });
      if (action === 'vote-create') return await votes.create(req, res);
      if (action === 'vote-update') return await votes.update(req, res);
      return await votes.remove(req, res);
    }
    const blogSession = action === 'session' && req.method === 'GET' && ENV === 'production' && isBlog(req);
    if (!isAuthed(req) && !blogSession) return res.status(401).json({ error: 'Neautentificat.' });
    // blog: may open the articles editor; branch: where the editor commits (main on the live site, dev on previews)
    if (action === 'session' && req.method === 'GET') return res.status(200).json({ ok: true, blog: ENV !== 'production' || isBlog(req), branch: process.env.CMS_BRANCH || (ENV === 'production' ? 'main' : 'dev') });
    if (action === 'stats' && req.method === 'GET') return await stats(req, res);
    if (action === 'delete' && req.method === 'POST') return await remove(req, res);
    return res.status(400).json({ error: 'Acțiune necunoscută.' });
  } catch (err) {
    console.error('admin:', err);
    return res.status(500).json({ error: 'Eroare server: ' + err.message });
  }
};
