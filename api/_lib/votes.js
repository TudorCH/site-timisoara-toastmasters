// Votul pentru cel mai bun vorbitor Table Topics (sau orice altă categorie): /admin/vot îl creează,
// membrii și invitații votează fără cont, de pe telefon, la /v/<id> (din codul QR).
//
// Organizatorul primește la creare o cheie (`key`); doar cu ea se văd rezultatele și se schimbă votul.
// Pe server se păstrează doar HMAC-ul cheii. Pagina /admin/vot ține cheile în browser (localStorage)
// și poate da un link de gestionare pentru alt dispozitiv (cheia e după #, nu ajunge în loguri).
//
// Fără login nu se poate opri complet votul dublu; ce facem:
//  - fiecare telefon are un id (cookie HttpOnly tm_voter, cu rezervă în localStorage) și un singur vot pe
//    sesiune de vot: dacă votează din nou, votul i se schimbă, nu se adună;
//  - cel mult 80 de votanți noi de pe aceeași rețea (IP) într-un vot: la club toți sunt pe același Wi-Fi;
//  - organizatorul vede numărul de voturi și îl poate compara cu numărul de oameni din sală.
//
// Redis (prefix pe mediu, ca restul): vote:<id> JSON, vote:<id>:b hash votant → candidat,
// vote:<id>:ip hash rețea → votanți noi. Totul expiră după 120 de zile.
const crypto = require('crypto');
const { configured, pipeline, k, hmac, secret, clientIp } = require('./store');
const { safeEqual, parseBody } = require('./auth');

const TTL = 120 * 86400;
const ID_ABC = 'abcdefghjkmnpqrstuvwxyz23456789';   // fără 0/o, 1/l/i: se pot citi și dictate
const ID_RE = /^[a-hj-km-np-z2-9]{6}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = ['draft', 'open', 'closed', 'revealed'];
const MAX_CANDIDATES = 30;
const PER_IP = 80;
const VOTER_COOKIE = 'tm_voter';

const parseJson = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const text = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const newId = () => Array.from(crypto.randomBytes(6), (b) => ID_ABC[b % ID_ABC.length]).join('');
const keyHash = (key) => hmac(secret(), 'vote-key:' + key);
const voteKey = (id) => k('vote:' + id);

// Candidații: păstrează id-urile celor existenți (după nume), ca voturile date să rămână valabile.
function cleanCandidates(list, old) {
  const byName = new Map((old || []).map((c) => [c.name.toLocaleLowerCase('ro'), c.id]));
  const seen = new Set(), out = [];
  for (const x of Array.isArray(list) ? list : []) {
    const name = text(typeof x === 'string' ? x : x && x.name, 60);
    const low = name.toLocaleLowerCase('ro');
    if (!name || seen.has(low)) continue;
    seen.add(low);
    out.push({ id: byName.get(low) || 'c' + crypto.randomBytes(4).toString('hex'), name });
    if (out.length >= MAX_CANDIDATES) break;
  }
  return out;
}

async function load(id) {
  if (!ID_RE.test(String(id || ''))) return null;
  const [raw] = await pipeline([['GET', voteKey(id)]]);
  return parseJson(raw);
}
async function save(v) {
  v.updated = Date.now();
  await pipeline([['SET', voteKey(v.id), JSON.stringify(v), 'EX', TTL]]);
}
const owns = (v, key) => Boolean(v && typeof key === 'string' && key.length >= 20 && safeEqual(v.keyHash, keyHash(key)));

// Numără voturile pentru candidații de acum (un candidat șters nu mai primește voturile lui).
async function tally(v) {
  const [raw] = await pipeline([['HGETALL', voteKey(v.id) + ':b']]);
  const counts = Object.fromEntries(v.candidates.map((c) => [c.id, 0]));
  let total = 0;
  for (let i = 0; raw && i < raw.length; i += 2) if (raw[i + 1] in counts) { counts[raw[i + 1]]++; total++; }
  const max = Math.max(0, ...Object.values(counts));
  const winners = max > 0 ? v.candidates.filter((c) => counts[c.id] === max).map((c) => c.name) : [];
  return { counts, total, winners };
}
// Ce vede organizatorul (fără hash-ul cheii)
const adminView = (v, t) => ({ id: v.id, title: v.title, date: v.date, lang: v.lang, status: v.status, candidates: v.candidates, created: v.created, updated: v.updated, results: t });

// ── Votantul: un id per telefon ──
function voterId(req, res, fallback) {
  const m = new RegExp('(?:^|;\\s*)' + VOTER_COOKIE + '=([a-f0-9]{32})').exec(req.headers.cookie || '');
  let id = m ? m[1] : (/^[a-f0-9]{32}$/.test(String(fallback || '')) ? String(fallback) : '');
  if (!id) id = crypto.randomBytes(16).toString('hex');
  if (!m) res.setHeader('Set-Cookie', `${VOTER_COOKIE}=${id}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=${365 * 86400}`);
  return { id, ballot: hmac(secret(), 'voter:' + id).slice(0, 24) };
}

// ── Organizator ──
async function create(req, res) {
  if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată, votul nu se poate crea.' });
  const b = parseBody(req);
  const date = DATE_RE.test(String(b.date || '')) ? b.date : new Date().toLocaleDateString('en-CA', { timeZone: require('../../club.config.js').timeZone });
  const key = crypto.randomBytes(18).toString('hex');
  const v = {
    title: text(b.title, 80) || 'Cel mai bun vorbitor Table Topics',
    date, lang: b.lang === 'en' ? 'en' : 'ro', status: 'draft',
    candidates: cleanCandidates(b.candidates), keyHash: keyHash(key), created: Date.now(),
  };
  for (let i = 0; i < 5; i++) {
    v.id = newId();
    v.updated = Date.now();
    const [ok] = await pipeline([['SET', voteKey(v.id), JSON.stringify(v), 'EX', TTL, 'NX']]);
    if (ok) return res.status(200).json({ key, vote: adminView(v, await tally(v)) });
  }
  return res.status(500).json({ error: 'Nu am putut crea votul. Mai încearcă o dată.' });
}
async function adminGet(req, res) {
  const v = await load(req.query.id);
  if (!v) return res.status(404).json({ error: 'Votul nu mai există (votările se șterg după 120 de zile).' });
  if (!owns(v, req.query.key)) return res.status(403).json({ error: 'Cheie greșită pentru acest vot.' });
  return res.status(200).json({ vote: adminView(v, await tally(v)) });
}
async function update(req, res) {
  const b = parseBody(req);
  const v = await load(b.id);
  if (!v) return res.status(404).json({ error: 'Votul nu mai există.' });
  if (!owns(v, b.key)) return res.status(403).json({ error: 'Cheie greșită pentru acest vot.' });
  if (typeof b.title === 'string') v.title = text(b.title, 80) || v.title;
  if (DATE_RE.test(String(b.date || ''))) v.date = b.date;
  if (b.lang === 'ro' || b.lang === 'en') v.lang = b.lang;
  if (Array.isArray(b.candidates)) v.candidates = cleanCandidates(b.candidates, v.candidates);
  if (STATUSES.includes(b.status)) {
    if (b.status === 'open' && !v.candidates.length) return res.status(400).json({ error: 'Adaugă cel puțin un vorbitor înainte să deschizi votul.' });
    v.status = b.status;
  }
  await save(v);
  if (b.reset === true) await pipeline([['DEL', voteKey(v.id) + ':b', voteKey(v.id) + ':ip']]);
  return res.status(200).json({ vote: adminView(v, await tally(v)) });
}
async function remove(req, res) {
  const b = parseBody(req);
  const v = await load(b.id);
  if (!v) return res.status(200).json({ ok: true });
  if (!owns(v, b.key)) return res.status(403).json({ error: 'Cheie greșită pentru acest vot.' });
  await pipeline([['DEL', voteKey(v.id), voteKey(v.id) + ':b', voteKey(v.id) + ':ip']]);
  return res.status(200).json({ ok: true });
}

// ── Public (fără login) ──
async function publicGet(req, res) {
  if (!configured()) return res.status(503).json({ error: 'Votul nu e disponibil acum.' });
  const v = await load(req.query.id);
  if (!v) return res.status(404).json({ error: 'not_found' });
  const voter = voterId(req, res, req.query.d);
  const [mine] = await pipeline([['HGET', voteKey(v.id) + ':b', voter.ballot]]);
  const out = { id: v.id, title: v.title, date: v.date, lang: v.lang, status: v.status, candidates: v.status === 'draft' ? [] : v.candidates, mine: mine || null };
  if (v.status === 'revealed') out.winners = (await tally(v)).winners;   // doar numele, fără numărul de voturi
  return res.status(200).json(out);
}
async function cast(req, res) {
  if (!configured()) return res.status(503).json({ error: 'Votul nu e disponibil acum.' });
  const b = parseBody(req);
  const v = await load(b.id);
  if (!v) return res.status(404).json({ error: 'not_found' });
  if (v.status !== 'open') return res.status(409).json({ error: 'not_open', status: v.status });
  const c = String(b.c || '');
  if (!v.candidates.some((x) => x.id === c)) return res.status(400).json({ error: 'bad_candidate' });
  const voter = voterId(req, res, b.d);
  const bk = voteKey(v.id) + ':b', ipk = voteKey(v.id) + ':ip';
  const net = hmac(secret(), 'ip:' + clientIp(req)).slice(0, 16);
  const [exists, fromNet] = await pipeline([['HEXISTS', bk, voter.ballot], ['HGET', ipk, net]]);
  if (!exists && Number(fromNet) >= PER_IP) return res.status(429).json({ error: 'too_many' });
  const cmds = [['HSET', bk, voter.ballot, c], ['EXPIRE', bk, TTL]];
  if (!exists) cmds.push(['HINCRBY', ipk, net, 1], ['EXPIRE', ipk, TTL]);
  await pipeline(cmds);
  return res.status(200).json({ ok: true, mine: c, changed: Boolean(exists) });
}

// Cel mult 600 de cereri de vot pe oră de pe o rețea (un club întreg pe același Wi-Fi, cu reîncercări).
async function castRateLimited(req) {
  if (!configured()) return false;
  const rl = k('rl:vote:' + hmac(secret(), clientIp(req)).slice(0, 16));
  const [, n] = await pipeline([['SET', rl, 0, 'EX', 3600, 'NX'], ['INCR', rl]]);
  return n > 600;
}

module.exports = { create, adminGet, update, remove, publicGet, cast, castRateLimited };
