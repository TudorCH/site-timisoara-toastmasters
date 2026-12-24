// Club dashboard (/dashboard): sign-in, the shared home and the modules behind it.
//
// Sign-in (cookie tm_dash, 90 days per device, signed with a key derived from the server secret):
//   POST ?action=code      { email }          sends a 6-digit code to an email from the club roster (Resend)
//   POST ?action=verify    { email, code }    checks it, sets the session; officers also get the board cookie
//   POST ?action=logout                       also forgets this device
//   GET  ?action=devices                      the devices signed in to my account (email-code sessions)
//   POST ?action=device-out { id, member? }   signs one device out; member = someone else's (admin only)
//   POST ?action=devices-out { member? }      signs out all my other devices, or all of a member's (admin)
//   GET  ?action=devices-all                  admin: every member's devices
//   GET  ?action=me                           who is signed in (or 401)
//   GET  ?action=dev&t=TOKEN[&as=X]           preview deployments only: signs in as admin without a password;
//                                             as = a position (vpe, treas...), membru, or a member id (opens as that person)
//   GET  ?action=devlink                      admin only, preview only: the link above, to copy
//   GET  ?action=seed&t=TOKEN                 preview only: imports the member list from DASH_SEED_ROSTER
//   On test deploys the board password (tm_admin cookie from /admin) also counts as an admin session;
//   on the public site only the email code signs in.
// Roles: admin (Tudor's account or the club address), ofiter (any club position), membru.
//
// Modules (every action needs a session; "officer" means ofiter or admin):
//   GET  ?action=home                          next meetings with open roles, my roles, events, birthdays
//   GET  ?action=notif                         Notificări: { todo: what waits for me by my rights, news: what is new, seen }
//   POST ?action=notif-seen                    I have looked at the news (not while viewing as someone else)
//   POST ?action=notif-hide { ids }            hides notifications (✕ on one, or all of them); a hidden "De făcut" comes back
//                                                when its count changes
//   GET  ?action=meetings                      next 8 meetings with every role slot and who holds it
//   GET  ?action=club                          signed-in members: the club's details, officers and the member list (no contact data;
//                                                member numbers only your own, or all for VPM / President / admins;
//                                                membership dates only your own, or all for officers)
//   GET  ?action=speaker-paths                 each speaker's Pathways path and level, to fill a speech
//   POST ?action=signup    { date, slot, speech? }   asks for a role; VPE/admin approve it before it reaches the agenda
//   POST ?action=unsign    { date, slot }            withdraws the request or gives the role back (officers can free any)
//   POST ?action=signup-review { date, slot, ok }    VPE or admin: approve (written into the agenda) or reject one request
//   GET  ?action=reminder-preview               admin: both emails as JSON, nothing sent
//   POST ?action=signup-review-all { date? }         VPE or admin: approve every request (of one meeting, or all upcoming)
//   POST ?action=assign { date, slot, name, speech? } VPE or admin: puts someone in a free role (drops a waiting request)
//   POST ?action=slot-speech { date, slot, speech }   the speaker (or the one asking) or an admin: title, path, level, project
//   GET  ?action=events                        club calendar
//   POST ?action=event-save   { event }         officer
//   POST ?action=event-delete { id }            officer
//   GET  ?action=rsvp&id=                       who answered an event (see _lib/rsvp.js)
//   POST ?action=rsvp-save  { id, st, guests }  my answer: vin / poate / nu, and the guests I bring (they wait for an officer)
//   POST ?action=rsvp-guest { id, member, guest, st }   officer: approves ('aprobat') or refuses ('respins') a guest
//   POST ?action=rsvp-test  { id, member, kind } officer: sends that member the event email now ('ask' or 'remind'), marked [TEST]
//   GET|POST ?action=rsvp-mail&t=               the one-click answer from the emails (signed link; POST confirms)
//   GET  ?action=event-reminders                Vercel Cron, daily: event emails two days and one day before
//   GET  ?action=board                          officers' idea board
//   POST ?action=board-save   { board, v }      officer; v must match the stored version
//   GET  ?action=forms                          role-form settings (themes, timer limits, roles, filler words), plus
//                                                guests: the names (only) of the guests who come often, for the pickers
//   POST ?action=forms-save   { forms }         VPE or admin
//   POST ?action=form-submit  { date, role, data }   a filled role form (timer, ah-counter, grammarian, ...)
//   GET  ?action=dcp-sync           Vercel Cron, daily: DCP progress from dashboards.toastmasters.org into the President's MyToast
//   POST ?action=dcp-sync           officer: the same, now
//   GET  ?action=form-results&date=YYYY-MM-DD   officer: everything submitted for that meeting (each with its field)
//   POST ?action=form-result-save   { date, field, data }   officer: corrects a submitted form (author kept, edit noted)
//   POST ?action=form-result-delete { date, field }         officer: deletes one submission; field 'vote:*' = all in-app votes
//   POST ?action=diploma-ai   { brief, template, fields }   AI wording + palette for the diploma maker
//   GET  ?action=ws                             officer: the 8 role dashboards (see /dashboard-roles.js) + data for widgets
//   POST ?action=ws-save { pos, section, item | id+del | id+status | state }   one row at a time
//   POST ?action=prep-save { pos, meeting, topics, none, tasks }   officer: topics and task update for the next board
//                                                meeting (see prepView); the statuses move the cards on the idea board
//   GET  ?action=my                             "Parcursul meu": goals, speeches, roles, dues, mentoring
//   GET  ?action=mentor                         mentor dashboard: each mentee's progress + the mentor's private log
//   POST ?action=mentor-save { mentee, note | delNote | next | focus | plan | goal }
//   GET  ?action=links / POST ?action=links-save { links }   Drive links for the dashboards (Setări)
//   POST ?action=my-save { my }                 own goals, path, achievements
//   POST ?action=photo-sign                     own profile photo, step 1: a signed Cloudinary upload under a fresh name
//   POST ?action=photo-save { public_id, version }  step 2, after the browser uploaded it: keeps only the name and version
//   POST ?action=photo-delete                   back to the club's photo (or initials)
//   GET  ?action=photo&n=SLUG[&v=VERSION]       an old photo still in Redis (moves it to Cloudinary), or a redirect to Cloudinary
//   POST ?action=speech-save|speech-delete      a speech the member declares; VPE confirms it
//   POST ?action=speech-confirm { id, ok }      VPE or admin
//   POST ?action=speech-edit { date, speaker?, id?, title, path, level, project }   an admin, the VPE or the speaker's
//                                                mentor corrects a speech's details (any speech, confirmed or from the history)
//   GET  ?action=members                        officer: the club list with profiles and role counts (emails only for VPM/admins)
//   POST ?action=member-import { members }       officer: merges a club-sheet import into the member list
//   POST ?action=member-save { id?, member, onboard? }   VPM or admin: edits a profile or adds a member
//                                               (onboard: also a row in VPM onboarding, dues at the Treasurer, mentoring at VPE)
//   POST ?action=member-delete { id }           VPM or admin
//   POST ?action=member-pathways-save { id, edu } VPE, VPM or admin: edits only that member's Pathways
//   GET  ?action=person&name=X                  signed-in members: a member's card (position, mentor, mentees, path, role counts;
//                                               birthday and membership date only to officers or the member); no emails, dues or notes
//   GET  ?action=statistics                     officer (the board): meeting statistics and monthly summaries
//   GET  ?action=statistics-draft&date=          officer: that meeting's figures from the timer's report, the agenda
//                                                and the secretary's attendance, to check before saving
//   POST ?action=statistics-save { entry }       officer: add or update one meeting's statistics
//   POST ?action=statistics-note { month, observation } officer: update a monthly observation
//   POST ?action=sheet-push { secret, grid }      from the Apps Script in the club's Google Sheet (see _lib/sheet.js):
//                                               changed cells become role requests that wait for VPE
//   GET  ?action=sheet-setup                    admin: sync status and the script to paste in the sheet
//   POST ?action=sheet-config { url }           admin: the script's web app URL (tested with a ping); url '' turns sync off
//   POST ?action=feedback { text, anon }        goes to the President's dashboard, "Sugestii de la membri"
//
// Storage: Upstash Redis (see _lib/store.js). Agendas use the same keys as /admin/agenda, so a role
// taken here shows up in the agenda maker at once. Phone numbers are never stored.
const crypto = require('crypto');
const { configured, pipeline, k, day, hmac, secret, clientIp, ENV, pseudo } = require('./_lib/store');
const { sign: signBoard, signBlog, safeEqual, isAuthed: isBoard, sameOrigin, parseBody } = require('./_lib/auth');
const { sendMail, sendBatch, reminderPlan } = require('./_lib/reminders');
const RSVP = require('./_lib/rsvp');
const SH = require('./_lib/sheet');
const { withPlan, SEED } = require('./_lib/club-events');
const DCP = require('./_lib/dcp');
const {
  SEED: MEETING_STATS_SEED, validDate: validStatsDate, cleanEntry: cleanStatsEntry,
  restoreSeededSpeechCounts, monthlySummaries,
} = require('./_lib/meeting-statistics');

const COOKIE = 'tm_dash';
const SESSION_DAYS = 90;
const BOARD_DAYS = 7;
const CODE_TTL = 600;          // a code lasts 10 minutes
const CODE_TRIES = 5;
// The club's own address (public, on every page of the site) signs in as admin without being in the roster.
const CLUB_EMAILS = ['toastmasterstimisoara1@gmail.com'];
const CLUB_ID = 'club';
// Wednesdays without a meeting: set in MyToast > Administrare site (site:config), the same list the public pages use.
// Read at most once a minute per instance.
const SITE = require('./_lib/site-store');
const PWP = require('./_lib/pw-progress');
const { imagesInFolder, cloudinaryCredentials } = require('./_lib/cloudinary-folder');
let NO_MEETING = SITE.DEFAULT_NO_MEETING.slice(), noMeetingAt = 0;
async function refreshNoMeeting() {
  if (Date.now() - noMeetingAt < 60000) return;
  noMeetingAt = Date.now();
  try { NO_MEETING = (await SITE.readConfig()).noMeeting; } catch (e) { console.error('dash no-meeting:', e); }
}
const ROLE_SLOTS = [
  // Short, so each fits on one line next to the buttons on a phone
  ['tme', 'Toastmaster'], ['ttm', 'Table Topics'], ['ge', 'GE'],
  ['timer', 'Cronometror'], ['ah', 'Ah-counter'], ['gram', 'Gramatician'],
];
const POSITIONS = [
  [/past president/i, 'ipp'], [/president/i, 'pres'], [/education/i, 'vpe'], [/membership/i, 'vpm'], [/public relations|\bpr\b/i, 'vppr'],
  [/treasurer/i, 'treas'], [/secretary/i, 'sec'], [/sergeant/i, 'saa'],
];
// The board as published on /despre-noi; used until the roster in the database says otherwise.
const DEFAULT_OFFICERS = { pres: 'Robert Cernea', vpe: 'Olga Lancea', vpm: 'Ionuț Cornean', vppr: 'Lavinia Borza',
  treas: 'Mihaela Cristina', saa: 'Sergiu Spătar', sec: 'Tudor Chiu', ipp: 'Adriana Stamatin' };

const str = (v, max = 200) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const text = (v, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const parseJson = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const nameKey = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1).sort().join(' ');
const id = () => crypto.randomBytes(6).toString('hex');
// Same slug as /member-photos.js: "Anca Bâc" -> anca-bac
const photoSlug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ── Sessions ───────────────────────────────────────────────────────────────────────────────
const key = () => crypto.createHash('sha256').update('tm-dash:' + secret()).digest();
const b64 = (s) => Buffer.from(s).toString('base64url');
function signSession(s) {
  const body = b64(JSON.stringify(s));
  return body + '.' + hmac(key(), body);
}
function readSession(req) {
  const m = /(?:^|;\s*)tm_dash=([A-Za-z0-9_-]+)\.([a-f0-9]{64})/.exec(req.headers.cookie || '');
  if (m && safeEqual(hmac(key(), m[1]), m[2])) {
    const s = parseJson(Buffer.from(m[1], 'base64url').toString());
    if (s && s.exp > Date.now()) return s;
  }
  // Test deploys only: on the public site the dashboard is reached with the email code alone
  if (ENV !== 'production' && isBoard(req)) return { name: 'Board', role: 'admin', via: 'password' };
  return null;
}
const blogCookie = () => `tm_blog=${signBlog(Date.now() + BOARD_DAYS * 86400000)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${BOARD_DAYS * 86400}`;
function setSession(res, s, withBoard, withBlog) {
  // A cookie written again (new role, admin cookies) keeps the expiry of its sign-in; a new sign-in gets 90 days.
  const exp = s.exp > Date.now() ? s.exp : Date.now() + SESSION_DAYS * 86400000;
  const cookies = [`${COOKIE}=${signSession(Object.assign({}, s, { exp }))}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.round((exp - Date.now()) / 1000)}`];
  // Site admins (SITE_ADMIN_SHA256) also get the board cookie: /admin, /admin/stats and /admin/membri open without a password.
  if (withBoard) {
    const bexp = Date.now() + BOARD_DAYS * 86400000;
    cookies.push(`tm_admin=${signBoard(bexp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${BOARD_DAYS * 86400}`);
  }
  // On the live site /admin opens only through MyToast, so a session without site-admin access drops the
  // board cookie. On test deploys the board password is a sign-in of its own and is left alone.
  else if (ENV === 'production') cookies.push('tm_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
  // The blog editor has a separate cookie so access does not imply other board permissions.
  if (withBlog) cookies.push(blogCookie());
  res.setHeader('Set-Cookie', cookies);
}
// ── Devices ────────────────────────────────────────────────────────────────────────────────
// Every sign-in with the email code is one device: a field of the member's hash, keyed by a random id that
// the signed cookie carries. Removing the field signs that device out at its next request.
// Stored: when it signed in, last seen (to the hour), when it expires and "Chrome · Android". No IP.
const devKey = (id) => k('dash:devices:' + id);
const devPub = (sid) => sha256('dev:' + sid).slice(0, 16);   // the id the page sees, never the cookie's
function deviceLabel(ua) {
  ua = String(ua || '');
  const b = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const o = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows'
    : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : '';
  return o ? b + ' · ' + o : b;
}
async function addDevice(req, id, exp) {
  const sid = crypto.randomBytes(16).toString('hex'), now = Date.now();
  const d = { c: now, s: now, e: exp, d: deviceLabel(req.headers['user-agent']) };
  await pipeline([['HSET', devKey(id), sid, JSON.stringify(d)], ['EXPIRE', devKey(id), SESSION_DAYS * 86400 + 86400]]);
  return sid;
}
// [{ sid, c, s, e, d }] still valid, newest first; expired ones are removed on the way
function devicesFrom(flat) {
  const list = [], gone = [];
  for (let i = 0; flat && i < flat.length; i += 2) {
    const d = parseJson(flat[i + 1]);
    if (d && d.e > Date.now()) list.push(Object.assign({ sid: flat[i] }, d)); else gone.push(flat[i]);
  }
  return { list: list.sort((a, b) => b.s - a.s), gone };
}
async function devicesOf(id) {
  const [flat] = await pipeline([['HGETALL', devKey(id)]]);
  const { list, gone } = devicesFrom(flat);
  if (gone.length) await pipeline([['HDEL', devKey(id)].concat(gone)]);
  return list;
}
const devView = (list, cur) => list.map((d) => ({ id: devPub(d.sid), label: d.d, since: d.c, seen: d.s, current: d.sid === cur || undefined }));
// The session cookie is still listed (not signed out from another device). Sessions without an id are the
// password and dev sign-ins of test deploys, and cookies from before devices existed (given an id at /me).
async function deviceAlive(s) {
  if (!s.sid || !configured()) return true;
  const [raw] = await pipeline([['HGET', devKey(s.id), s.sid]]);
  const d = parseJson(raw);
  if (!d) return false;
  if (Date.now() - d.s > 3600000) {
    d.s = Date.now();
    await pipeline([['HSET', devKey(s.id), s.sid, JSON.stringify(d)]]);
  }
  return true;
}
const clearCookies = (res) => res.setHeader('Set-Cookie', [`${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`, 'tm_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0', 'tm_blog=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0']);
async function devicesApi(action, s, req, res) {
  const body = req.method === 'POST' ? parseBody(req) : {};
  const other = str(body.member || req.query.member, 80);
  if (other && other !== s.id && s.role !== 'admin') return res.status(403).json({ error: 'Doar pentru admin.' });
  if (!s.sid && !(s.role === 'admin' && (action === 'devices-all' || (other && other !== s.id)))) {
    return res.status(403).json({ error: 'Dispozitivele se văd doar când ești intrat cu codul primit pe email.' });
  }
  const who = other || s.id;
  if (action === 'devices' && req.method === 'GET') return res.status(200).json({ devices: devView(await devicesOf(who), s.sid) });
  if (action === 'device-out' && req.method === 'POST') {
    const list = await devicesOf(who), d = list.find((x) => devPub(x.sid) === String(body.id || ''));
    if (!d) return res.status(404).json({ error: 'Dispozitivul nu mai e conectat.' });
    await pipeline([['HDEL', devKey(who), d.sid]]);
    if (d.sid === s.sid) clearCookies(res);
    return res.status(200).json({ ok: true, self: d.sid === s.sid, devices: devView(list.filter((x) => x !== d), s.sid) });
  }
  if (action === 'devices-out' && req.method === 'POST') {
    const list = await devicesOf(who), out = list.filter((x) => x.sid !== s.sid);
    if (out.length) await pipeline([['HDEL', devKey(who)].concat(out.map((x) => x.sid))]);
    return res.status(200).json({ ok: true, removed: out.length, devices: devView(list.filter((x) => x.sid === s.sid), s.sid) });
  }
  if (action === 'devices-all' && req.method === 'GET') {
    if (s.role !== 'admin') return res.status(403).json({ error: 'Doar pentru admin.' });
    const { members } = await roster();
    const people = [{ id: CLUB_ID, name: 'Contul clubului' }].concat(members.filter((m) => m.id && m.name).map((m) => ({ id: m.id, name: m.name })));
    const flats = await pipeline(people.map((p) => ['HGETALL', devKey(p.id)]));
    const out = people.map((p, i) => ({ id: p.id, name: p.name, devices: devView(devicesFrom(flats[i]).list, s.sid) }))
      .filter((p) => p.devices.length).sort((a, b) => b.devices[0].seen - a.devices[0].seen);
    return res.status(200).json({ people: out });
  }
  return res.status(404).json({ error: 'Necunoscut.' });
}
const isOfficer = (s) => s && (s.role === 'admin' || s.role === 'ofiter');

// ── Roster and roles ───────────────────────────────────────────────────────────────────────
async function roster() {
  const [raw, rawSettings] = await pipeline([['GET', k('members:roster')], ['GET', k('agenda:settings')]]);
  const r = parseJson(raw) || { members: [] };
  const settings = parseJson(rawSettings) || {};
  const officers = Object.assign({}, DEFAULT_OFFICERS, (settings.club && settings.club.officers) || {});
  return { members: Array.isArray(r.members) ? r.members : [], officers, settings, updated: r.updated || 0 };
}
// MyToast admin access is limited to Tudor and the club account; it is separate from site-admin access.
// Site admin access (/admin: site stats, board import) is separately limited to Tudor and the club account,
// kept as SHA-256 of the email because the repo is public.
const SITE_ADMIN_SHA256 = ['e627dcd436b65e5065957306d9515b2c55d91ca1b925100df6af0c6eee71385e', '54bf626e71185815c7c5c63fa3d73edf2824d5459052871c3f8a1f2e3ba4b408'];
const isSiteAdminEmail = (email) => SITE_ADMIN_SHA256.includes(sha256(String(email).toLowerCase()));
const isSiteAdmin = (m) => !!m && (m.emails || []).some(isSiteAdminEmail);
// From the member's emails, as for the menu (older session cookies have no board flag); never while viewing as someone else
async function isSiteAdminSession(s) {
  if (s.via === 'test') return false;
  if (s.board === true) return true;
  if (s.id === CLUB_ID) return CLUB_EMAILS.some(isSiteAdminEmail);
  const { members } = await roster();
  return isSiteAdmin(members.find((x) => x.id === s.id));
}
const ADMIN_EMAIL_SHA256 = ['e627dcd436b65e5065957306d9515b2c55d91ca1b925100df6af0c6eee71385e'];   // Tudor Chiu
// The blog editor is limited to Tudor and the club account.
const BLOG_SHA256 = [
  'e627dcd436b65e5065957306d9515b2c55d91ca1b925100df6af0c6eee71385e',
  '54bf626e71185815c7c5c63fa3d73edf2824d5459052871c3f8a1f2e3ba4b408',   // the club account
];
const isBlogEmail = (email) => BLOG_SHA256.includes(sha256(String(email).toLowerCase()));
const isBlogAdmin = (m) => !!m && (m.emails || []).some(isBlogEmail);
// The articles editor in MyToast (#blog). On the live site: the blog admins above; on test deploys any admin.
async function blogAllowed(s, ro) {
  if (s.id === CLUB_ID) return CLUB_EMAILS.some(isBlogEmail) || (ENV !== 'production' && s.role === 'admin');
  if (ENV !== 'production' && s.role === 'admin') return true;
  if (!s.id || !configured()) return false;
  const r = ro || await roster();
  return isBlogAdmin(r.members.find((m) => m.id === s.id));
}
async function blogApi(action, s, ro, req, res) {
  if (!(await blogAllowed(s, ro))) return res.status(403).json({ error: 'Doar administratorii blogului pot edita articolele.' });
  const BS = require('./_lib/blog-store');
  const { CATS } = require('./_lib/blog-render');
  const reply = (r) => (r.error ? res.status(r.status || 400).json({ error: r.error }) : res.status(200).json(r));
  if (action === 'blog' && req.method === 'GET') {
    const posts = (await BS.sources(true)).map((p) => {
      const words = String(p.body || '').split(/\s+/).filter(Boolean).length;
      const out = Object.assign({}, p, { minutes: Math.max(1, Math.round(words / 200)) });
      delete out.body;
      return out;
    });
    return res.status(200).json({ posts, cats: CATS, db: configured() });
  }
  if (action === 'blog-get' && req.method === 'GET') {
    const post = await BS.source(String(req.query.slug || ''), true);
    return post ? res.status(200).json({ post, cats: CATS }) : res.status(404).json({ error: 'Articolul nu mai există.' });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metodă nepermisă.' });
  const b = parseBody(req);
  if (action === 'blog-render') return res.status(200).json({ html: await BS.toHtml(String(b.body || '').slice(0, 200000)) });
  if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată.' });
  if (action === 'blog-save') return reply(await BS.save(b.post, b.slug, s.name));
  if (action === 'blog-delete') return reply(await BS.remove(b.slug, !!b.revert));
  if (action === 'blog-img') return reply(await BS.saveImage(b.img));
  return res.status(400).json({ error: 'Acțiune necunoscută.' });
}
function roleOf(member, officers) {
  const mine = (member.emails || []).map((e) => String(e).toLowerCase());
  if (mine.some((e) => ADMIN_EMAIL_SHA256.includes(sha256(e)))) return 'admin';
  let pos = '';
  for (const [re, kk] of POSITIONS) if (re.test(member.position || '')) { pos = kk; break; }
  const mk = nameKey(member.name);
  for (const [kk, n] of Object.entries(officers)) if (n && nameKey(n) === mk) { pos = pos || kk; }
  return pos ? 'ofiter' : 'membru';
}

// ── Sign-in ────────────────────────────────────────────────────────────────────────────────
async function limited(bucket, max, seconds) {
  if (!configured()) return false;
  const rl = k('rl:dash:' + bucket);
  const [, n] = await pipeline([['SET', rl, 0, 'EX', seconds, 'NX'], ['INCR', rl]]);
  return n > max;
}
function sendCode(email, code, name) {
  return sendMail({
    to: [email], subject: `Codul tău pentru MyToast: ${code}`,
    text: `Bună${name ? ', ' + name.split(' ')[0] : ''}!\n\nCodul tău pentru MyToast, aplicația Timișoara Toastmasters, este ${code}. Expiră în 10 minute.\n\nDacă nu tu l-ai cerut, ignoră mesajul.`,
  });
}

async function requestCode(req, res) {
  if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată.' });
  const email = str(parseBody(req).email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Scrie o adresă de email validă.' });
  if (await limited('ip:' + hmac(secret(), clientIp(req)).slice(0, 16), 8, 900)) return res.status(429).json({ error: 'Prea multe cereri. Mai încearcă peste 15 minute.' });
  if (await limited('em:' + hmac(secret(), email).slice(0, 16), 3, 900)) return res.status(429).json({ error: 'Ți-am trimis deja coduri. Verifică emailul sau încearcă peste 15 minute.' });
  if (!process.env.RESEND_API_KEY) return res.status(503).json({ error: 'Trimiterea emailurilor nu e configurată încă (lipsește RESEND_API_KEY în Vercel).' });
  const { members } = await roster();
  const member = CLUB_EMAILS.includes(email) ? { id: CLUB_ID, name: 'Timișoara Toastmasters' }
    : members.find((m) => (m.emails || []).includes(email));
  // Same answer whether or not the email is in the roster, so the form doesn't reveal who is a member.
  if (member) {
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const ck = k('dash:code:' + hmac(secret(), email).slice(0, 24));
    await pipeline([['SET', ck, JSON.stringify({ h: hmac(key(), code), id: member.id, tries: 0 }), 'EX', CODE_TTL]]);
    const sent = await sendCode(email, code, member.name).catch(() => false);
    if (!sent) return res.status(502).json({ error: 'Emailul nu a putut fi trimis. Mai încearcă o dată.' });
  }
  return res.status(200).json({ ok: true });
}
async function verifyCode(req, res) {
  const body = parseBody(req);
  const email = str(body.email, 120).toLowerCase();
  const code = String(body.code || '').replace(/\D/g, '');
  const ck = k('dash:code:' + hmac(secret(), email).slice(0, 24));
  const [raw] = await pipeline([['GET', ck]]);
  const c = parseJson(raw);
  if (!c) return res.status(400).json({ error: 'Codul a expirat. Cere unul nou.' });
  if (c.tries >= CODE_TRIES) { await pipeline([['DEL', ck]]); return res.status(400).json({ error: 'Prea multe încercări. Cere un cod nou.' }); }
  if (!safeEqual(hmac(key(), code), c.h)) {
    c.tries += 1;
    await pipeline([['SET', ck, JSON.stringify(c), 'KEEPTTL']]);
    return res.status(401).json({ error: 'Cod greșit.' });
  }
  await pipeline([['DEL', ck]]);
  if (c.id === CLUB_ID && CLUB_EMAILS.includes(email)) {
    const board = isSiteAdminEmail(email);
    const blog = isBlogEmail(email);
    const exp = Date.now() + SESSION_DAYS * 86400000, sid = await addDevice(req, CLUB_ID, exp);
    setSession(res, { id: CLUB_ID, name: 'Timișoara Toastmasters', role: 'admin', via: 'club', board, sid, exp }, board, blog);
    return res.status(200).json({ ok: true, name: 'Timișoara Toastmasters', role: 'admin' });
  }
  const { members, officers } = await roster();
  const m = members.find((x) => x.id === c.id);
  if (!m) return res.status(401).json({ error: 'Nu te mai găsim în lista clubului.' });
  const role = roleOf(m, officers);
  const board = isSiteAdmin(m);
  const exp = Date.now() + SESSION_DAYS * 86400000, sid = await addDevice(req, m.id, exp);
  setSession(res, Object.assign({ id: m.id, name: m.name, role, sid, exp }, board ? { board: true } : {}), board, isBlogAdmin(m));
  return res.status(200).json({ ok: true, name: m.name, role });
}
const devToken = () => process.env.DEV_ACCESS_TOKEN || hmac(secret(), 'tm-dash-dev-link').slice(0, 40);
// Fingerprint of the token Tudor received privately: the repo is public, so only the SHA-256 is here,
// never the token itself. Works on preview deployments only, like the other two.
const DEV_TOKEN_SHA256 = ['2b9c49735de1608e2a2a7767dc864dfbbe4257397df1543ac82d1bc689c8f120',
  // Second private link (December 2026), opens the dev dashboard as any officer or as a member with ?as=
  '7700181ba442d1c597e1a41133e0e453bbb0ea41dd8597aa296cedcdb5f487e2'];
const sha256 = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
function devLogin(req, res) {
  if (ENV === 'production') return res.status(404).send('Not found');
  const t = String(req.query.t || '');
  if (!t || !(safeEqual(t, devToken()) || DEV_TOKEN_SHA256.some((h) => safeEqual(sha256(t), h)))) return res.status(403).send('Link invalid.');
  // Signs in as the club secretary (whoever opens the link is testing as Tudor), override with DEV_AS.
  setSession(res, { id: 'dev', name: str(process.env.DEV_AS, 60) || DEFAULT_OFFICERS.sec, role: 'admin', via: 'dev', board: true }, true);
  res.setHeader('Cache-Control', 'no-store');
  // ?as=vpe (any position) or ?as=membru opens the dashboard already in "Vezi ca" for that person
  const as = String(req.query.as || '');
  const view = as === 'membru' || ROLES.POS.includes(as) ? as : /^[\w-]{1,80}$/.test(as) ? 'm:' + as : '';
  res.setHeader('Location', '/mytoast' + (view ? '?as=' + encodeURIComponent(view) : ''));
  return res.status(302).end();
}

// One-time import of the club's member list on preview deployments: the list sits in the secret
// DASH_SEED_ROSTER variable (base64 JSON, Preview only, set in Vercel; never in the public repo) and is
// merged into the roster when this is called with the dev token. Phone numbers are never part of it.
const slugOf = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
async function seedRoster(req, res) {
  if (ENV === 'production') return res.status(404).json({ error: 'Not found' });
  const t = String(req.query.t || '');
  if (!t || !(safeEqual(t, devToken()) || DEV_TOKEN_SHA256.some((h) => safeEqual(sha256(t), h)))) return res.status(403).json({ error: 'Link invalid.' });
  let list = null;
  try { list = JSON.parse(Buffer.from(process.env.DASH_SEED_ROSTER || '', 'base64').toString('utf8')); } catch (e) { list = null; }
  if (!Array.isArray(list) || !list.length) return res.status(400).json({ error: 'DASH_SEED_ROSTER lipsește sau e gol.' });
  const [raw, rawSettings] = await pipeline([['GET', k('members:roster')], ['GET', k('agenda:settings')]]);
  const ro = parseJson(raw) || { members: [], leftOut: [] };
  const cur = Array.isArray(ro.members) ? ro.members : [];
  const byKey = {};
  cur.forEach((m) => { byKey[nameKey(m.name)] = m; if (m.fullName) byKey[nameKey(m.fullName)] = m; });
  let added = 0, updated = 0;
  list.slice(0, 200).forEach((x) => {
    const name = str(x.name, 60);
    if (!name) return;
    const emails = (Array.isArray(x.emails) ? x.emails : []).map((e) => str(e, 120).toLowerCase()).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    const fields = { birthday: /^\d{2}\.\d{2}$/.test(x.birthday || '') ? x.birthday : '', memberSince: isDate(x.memberSince) ? x.memberSince : '', mentor: str(x.mentor, 60), enrolled: str(x.enrolled, 200) };
    const m = byKey[nameKey(name)];
    if (m) {
      m.emails = [...new Set((m.emails || []).concat(emails))].slice(0, 4);
      // a field the board edited by hand on /membri (m.edited) keeps the board's value
      Object.keys(fields).forEach((f) => { if (fields[f] && !(m.edited || []).includes(f)) m[f] = fields[f]; });
      updated++;
    } else {
      const n = Object.assign({ id: slugOf(name), name, fullName: '', emails, credentials: '', position: '', futurePosition: '', joined: '', paidUntil: '', status: '' }, fields);
      cur.push(n); byKey[nameKey(name)] = n; added++;
    }
  });
  const seen = {};
  cur.forEach((m) => { m.id = m.id || slugOf(m.name); seen[m.id] = (seen[m.id] || 0) + 1; if (seen[m.id] > 1) m.id += '-' + seen[m.id]; });
  cur.sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  const settings = parseJson(rawSettings) || {};
  const club = Object.assign({}, settings.club || {});
  club.officers = Object.assign({}, DEFAULT_OFFICERS, club.officers || {});
  await pipeline([
    ['SET', k('members:roster'), JSON.stringify({ updated: Date.now(), members: cur, leftOut: ro.leftOut || [] })],
    ['SET', k('agenda:settings'), JSON.stringify(Object.assign({}, settings, { members: cur.map((m) => m.name), club }))],
  ]);
  return res.status(200).json({ ok: true, added, updated, total: cur.length, withEmail: cur.filter((m) => (m.emails || []).length).length });
}

// ── A meeting's statistics from what was recorded ─────────────────────────────────────────
// The timer's report gives the speeches, their average times and the meeting's length; without one,
// the saved agenda gives the prepared speeches. The secretary's attendance gives participants and guests.
// Times are kept in minutes (7.5 = 7:30), like the statistics.
const clockMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim()); return m ? +m[1] * 60 + +m[2] : null; };
async function statisticsDraft(date) {
  const [subs, rawSec, rawAg] = await pipeline([['HGETALL', k('dash:sub:' + date)], ['GET', k('dash:ws:sec')], ['GET', k('agenda:' + date)]]);
  const values = {}, from = [];
  const timers = [];
  for (let i = 0; Array.isArray(subs) && i < subs.length; i += 2) {
    const v = parseJson(subs[i + 1]);
    if (String(subs[i]).startsWith('timer:') && v && v.data && Array.isArray(v.data.rows)) timers.push(v);
  }
  const when = (v) => (v.edited && v.edited.at) || v.at || 0;
  const t = timers.sort((a, b) => when(b) - when(a))[0];
  const avg = (rows) => (rows.length ? Math.round(rows.reduce((n, r) => n + +r.sec, 0) / rows.length / 60 * 1000) / 1000 : undefined);
  if (t) {
    const timed = t.data.rows.filter((r) => +r.sec > 0);
    const prep = timed.filter((r) => r.kind === 'speech' || r.kind === 'ice'), tt = timed.filter((r) => r.kind === 'tt');
    values.preparedSpeeches = prep.length;
    values.improvisedSpeeches = tt.length;
    if (prep.length) values.readyAvg = avg(prep);
    if (tt.length) values.improvAvg = avg(tt);
    const a = clockMin(t.data.start), b = clockMin(t.data.end);
    if (a != null && b != null) values.duration = b >= a ? b - a : b + 1440 - a;
    from.push('raportul cronometrorului (' + (t.by || '') + ')');
  } else {
    const ag = parseJson(rawAg);
    if (ag && Array.isArray(ag.speeches)) { values.preparedSpeeches = ag.speeches.filter((x) => x && x.speaker).length; from.push('agenda'); }
  }
  const ws = parseJson(rawSec);
  const pr = ((ws && ws.sec && ws.sec.prezenta) || []).filter((x) => x && x.f && x.f.data === date).pop();
  if (pr) {
    const mem = Math.max(0, Math.round(+pr.f.membri || 0)), inv = Math.max(0, Math.round(+pr.f.invitati || 0));
    values.participants = mem + inv; values.guests = inv;
    from.push('prezența de la secretar');
  }
  return { date, values, from };
}

// ── Meetings and role sign-up (written into the agenda) ────────────────────────────────────
function nextMeetings(n) {
  const out = [];
  const d = new Date(day() + 'T12:00:00Z');
  while (d.getUTCDay() !== 3) d.setUTCDate(d.getUTCDate() + 1);
  while (out.length < n) {
    const ymd = d.toISOString().slice(0, 10);
    if (!NO_MEETING.includes(ymd)) out.push(ymd);
    d.setUTCDate(d.getUTCDate() + 7);
  }
  return out;
}
function isLastWednesday(ymd) {
  const d = new Date(ymd + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + 7);
  return d.getUTCMonth() !== new Date(ymd + 'T12:00:00Z').getUTCMonth();
}
function blankAgenda(date, officers) {
  return {
    v: 1, date, lang: isLastWednesday(date) ? 'en' : 'ro', title: '', theme: '', word: '', start: '19:30',
    roles: { president: officers.pres || '', tme: '', ttm: '', ge: '', ah: '', gram: '', timer: '' },
    speeches: [{}, {}], dur: { open: 5, intro: 5, speeches: '', tt: 25, eval: '', close: 10 },
    vote: { on: false, name: officers.vpm || '' }, extras: [], social: '',
  };
}
const SPEECH_PAIRS = 3;        // 6 roles + 3 speakers + 3 evaluators = 12 roles a meeting
function slotsOf(a) {
  const roles = a.roles || {};
  const out = ROLE_SLOTS.map(([kk, label]) => ({ slot: 'roles.' + kk, label, name: roles[kk] || '' }));
  const sp = Array.isArray(a.speeches) ? a.speeches.slice() : [];
  while (sp.length < SPEECH_PAIRS) sp.push({});
  sp.forEach((s, i) => {
    s = s || {};
    out.push({ slot: `speeches.${i}.speaker`, label: `Vorbitor ${i + 1}`, name: s.speaker || '', title: s.title || '', path: s.path || '', level: s.level || '', project: s.project || '' });
    // Discursul 2 marked "Moment educațional" in the agenda maker has no evaluator role
    if (!(i === 1 && s.edu)) out.push({ slot: `speeches.${i}.evaluator`, label: `Evaluator ${i + 1}`, name: s.evaluator || '' });
  });
  return out;
}
async function agendasFor(dates) {
  const [raws] = await pipeline([['MGET', ...dates.map((d) => k('agenda:' + d))]]);
  return dates.map((d, i) => parseJson((raws || [])[i]));
}
// Role requests waiting for VPE: one JSON object per meeting, { [slot]: { name, title, path, level, project, at } }
const pendKey = (date) => k('signups:' + date);
async function pendingFor(dates) {
  const [raws] = await pipeline([['MGET', ...dates.map(pendKey)]]);
  return dates.map((d, i) => parseJson((raws || [])[i]) || {});
}
const savePending = (date, p) => (Object.keys(p).length ? ['SET', pendKey(date), JSON.stringify(p), 'EX', 90 * 86400] : ['DEL', pendKey(date)]);
const canReview = (s, officers) => s.role === 'admin' || posOf(s, officers) === 'vpe';
async function meetings(s, n = 8) {
  const dates = nextMeetings(n);
  const [ags, pend] = await Promise.all([agendasFor(dates), pendingFor(dates)]);
  const mine = nameKey(s.name);
  return dates.map((date, i) => {
    const a = ags[i] || {};
    const slots = slotsOf(a);
    // A request for a free role, or one from the Google Sheet that replaces or clears a taken role
    slots.forEach((x) => { const p = pend[i][x.slot]; if (p && (!x.name || p.replace || p.remove)) x.pending = p; });
    return { date, lang: a.lang || (isLastWednesday(date) ? 'en' : 'ro'), theme: a.theme || '', word: a.word || '', saved: !!ags[i],
      president: (a.roles && a.roles.president) || '', slots, open: slots.filter((x) => !x.name && !x.pending).length,
      waiting: slots.filter((x) => x.pending).length,
      mine: slots.filter((x) => x.name && nameKey(x.name) === mine).map((x) => x.label),
      minePending: slots.filter((x) => x.pending && nameKey(x.pending.name) === mine).map((x) => x.label) };
  });
}
function setSlot(a, slot, value, extra) {
  const m = /^roles\.(tme|ttm|ge|timer|ah|gram)$/.exec(slot) || /^speeches\.(\d{1,2})\.(speaker|evaluator)$/.exec(slot);
  if (!m) return null;
  if (slot.startsWith('roles.')) { a.roles = a.roles || {}; const prev = a.roles[m[1]] || ''; a.roles[m[1]] = value; return prev; }
  const i = +m[1];
  if (i > 7) return null;
  a.speeches = Array.isArray(a.speeches) ? a.speeches : [];
  while (a.speeches.length <= i) a.speeches.push({});
  a.speeches[i] = a.speeches[i] || {};
  if (m[2] === 'evaluator' && i === 1 && a.speeches[i].edu) return null;   // educational moment: no evaluator
  const prev = a.speeches[i][m[2]] || '';
  a.speeches[i][m[2]] = value;
  if (m[2] === 'speaker') {
    if (value && extra) ['title', 'path', 'project'].forEach((f) => { if (extra[f]) a.speeches[i][f] = str(extra[f], 120); });
    if (value && extra && extra.level) a.speeches[i].level = Math.min(5, Math.max(1, +extra.level || 1));
    if (!value) ['title', 'path', 'project', 'level'].forEach((f) => { delete a.speeches[i][f]; });
  }
  return prev;
}
async function saveAgenda(a) {
  a.updated = Date.now();
  const names = [];
  Object.values(a.roles || {}).forEach((x) => x && names.push(x));
  (a.speeches || []).forEach((x) => { if (x) { if (x.speaker) names.push(x.speaker); if (x.evaluator) names.push(x.evaluator); } });
  const cmds = [['SET', k('agenda:' + a.date), JSON.stringify(a)], ['ZADD', k('agenda:index'), Date.parse(a.date), a.date]];
  if (names.length) cmds.push(['SADD', k('agenda:names'), ...new Set(names)]);
  await pipeline(cmds);
  await SH.pushLater([a], slotsOf);   // the Google Sheet follows in the background
}
async function signup(req, res, s, take) {
  const { date, slot, speech } = parseBody(req);
  if (!isDate(date) || !nextMeetings(12).includes(date)) return res.status(400).json({ error: 'Alege una dintre ședințele următoare.' });
  const [raw] = await pipeline([['GET', k('agenda:' + date)]]);
  const { officers } = await roster();
  const a = parseJson(raw) || blankAgenda(date, officers);
  const found = slotsOf(a).find((x) => x.slot === slot);
  if (!found) return res.status(400).json({ error: 'Rol necunoscut.' });
  const current = found.name || '';
  const [pend] = await pendingFor([date]);
  const req0 = pend[slot];
  const me = nameKey(s.name);
  if (take) {
    if (current && nameKey(current) !== me) return res.status(409).json({ error: `Rolul e deja luat de ${current}.` });
    if (current) return res.status(200).json({ ok: true, meetings: await meetings(s) });
    if (req0 && nameKey(req0.name) !== me) return res.status(409).json({ error: `${req0.name} a cerut deja rolul; așteaptă aprobarea VPE.` });
    if (!canReview(s, officers)) {
      // A member's request waits for VPE; it reaches the agenda only once approved
      const sp = speech && typeof speech === 'object' ? speech : {};
      pend[slot] = { name: s.name, at: Date.now() };
      if (/speaker$/.test(slot)) {
        ['title', 'path', 'project'].forEach((f) => { if (sp[f]) pend[slot][f] = str(sp[f], 120); });
        if (sp.level) pend[slot].level = Math.min(5, Math.max(1, +sp.level || 1));
      }
      await pipeline([savePending(date, pend)]);
      return res.status(200).json({ ok: true, pending: true, meetings: await meetings(s) });
    }
    // VPE and admins skip their own approval
    if (req0) { delete pend[slot]; await pipeline([savePending(date, pend)]); }
    if (setSlot(a, slot, s.name, speech) === null) return res.status(400).json({ error: 'Rol necunoscut.' });
  } else {
    if (!current && req0) {
      if (nameKey(req0.name) !== me && !isOfficer(s)) return res.status(403).json({ error: 'Poți retrage doar cererile tale.' });
      delete pend[slot];
      await pipeline([savePending(date, pend)]);
      return res.status(200).json({ ok: true, meetings: await meetings(s) });
    }
    if (!current) return res.status(200).json({ ok: true });
    if (nameKey(current) !== nameKey(s.name) && !isOfficer(s)) return res.status(403).json({ error: 'Poți elibera doar rolurile tale.' });
    setSlot(a, slot, '', null);
  }
  await saveAgenda(a);
  return res.status(200).json({ ok: true, meetings: await meetings(s) });
}

// VPE (or an admin) puts a member straight into a free role. A request waiting for that role is dropped.
async function assignRole(req, res, s) {
  const { officers, members } = await roster();
  if (!canReview(s, officers)) return res.status(403).json({ error: 'Doar VPE atribuie roluri.' });
  const b = parseBody(req);
  const { date, slot, speech } = b;
  const name = str(b.name, 80);
  if (!isDate(date) || !nextMeetings(12).includes(date)) return res.status(400).json({ error: 'Alege una dintre ședințele următoare.' });
  if (name.length < 2) return res.status(400).json({ error: 'Alege pe cine pui în rol.' });
  const m = members.find((x) => nameKey(x.name) === nameKey(name));
  const who = m ? m.name : name;
  const [raw] = await pipeline([['GET', k('agenda:' + date)]]);
  const a = parseJson(raw) || blankAgenda(date, officers);
  const found = slotsOf(a).find((x) => x.slot === slot);
  if (!found) return res.status(400).json({ error: 'Rol necunoscut.' });
  if (found.name && nameKey(found.name) !== nameKey(who)) return res.status(409).json({ error: `Rolul e deja luat de ${found.name}. Eliberează-l întâi.` });
  const [pend] = await pendingFor([date]);
  const sp = speech && typeof speech === 'object' ? speech : (pend[slot] && nameKey(pend[slot].name) === nameKey(who) ? pend[slot] : null);
  if (pend[slot]) { delete pend[slot]; await pipeline([savePending(date, pend)]); }
  if (setSlot(a, slot, who, sp) === null) return res.status(400).json({ error: 'Rol necunoscut.' });
  await saveAgenda(a);
  return res.status(200).json({ ok: true, name: who, meetings: await meetings(s) });
}

// The speaker in a slot (or the one waiting for it) and an admin change the speech's title, path, level and
// project for an upcoming meeting; the agenda (or the request) gets the new details, empty fields clear them.
async function slotSpeech(req, res, s) {
  const b = parseBody(req), date = b.date, slot = String(b.slot || '');
  if (!isDate(date) || !nextMeetings(12).includes(date)) return res.status(400).json({ error: 'Alege una dintre ședințele următoare.' });
  if (!/^speeches\.\d\.speaker$/.test(slot)) return res.status(400).json({ error: 'Doar discursurile se editează aici.' });
  const sp = b.speech && typeof b.speech === 'object' ? b.speech : {};
  const fields = { title: str(sp.title, 120), path: ROLES.PATHS.includes(sp.path) ? sp.path : '', project: str(sp.project, 120), level: sp.level ? Math.min(5, Math.max(1, parseInt(sp.level, 10) || 1)) : '' };
  const [[raw], [pend]] = await Promise.all([pipeline([['GET', k('agenda:' + date)]]), pendingFor([date])]);
  const a = parseJson(raw);
  const cur = a && (slotsOf(a).find((x) => x.slot === slot) || {}).name;
  const owner = cur || (pend[slot] && !pend[slot].remove && pend[slot].name) || '';
  if (!owner) return res.status(404).json({ error: 'Discursul nu mai are vorbitor.' });
  if (s.role !== 'admin' && nameKey(owner) !== nameKey(s.name)) return res.status(403).json({ error: 'Doar vorbitorul sau un admin modifică discursul.' });
  // A path written another way (the sheet, an older agenda) stays when it comes back unchanged
  const put = (o) => Object.keys(fields).forEach((f) => { if (fields[f]) o[f] = fields[f]; else if (!(f === 'path' && sp.path && o.path === sp.path)) delete o[f]; });
  if (cur) {
    const i = +slot.split('.')[1];
    put(a.speeches[i]);
    await saveAgenda(a);
  } else {
    put(pend[slot]);
    await pipeline([savePending(date, pend)]);
  }
  return res.status(200).json({ ok: true, meetings: await meetings(s) });
}

// VPE (or an admin) approves requests, which writes them into the agenda, or rejects them
async function reviewSignups(req, res, s, all) {
  const { officers } = await roster();
  if (!canReview(s, officers)) return res.status(403).json({ error: 'Doar VPE aprobă rolurile.' });
  const b = parseBody(req);
  const upcoming = nextMeetings(12);
  const dates = all ? (isDate(b.date) ? [b.date] : upcoming) : [b.date];
  if (!dates.every((d) => isDate(d) && upcoming.includes(d))) return res.status(400).json({ error: 'Alege una dintre ședințele următoare.' });
  const [ags, pend] = await Promise.all([agendasFor(dates), pendingFor(dates)]);
  let approved = 0, rejected = 0;
  const cmds = [], revert = [];
  for (let i = 0; i < dates.length; i++) {
    const p = pend[i];
    const slots = all ? Object.keys(p) : [str(b.slot, 40)];
    if (!slots.some((x) => p[x])) continue;
    const a = ags[i] || blankAgenda(dates[i], officers);
    let touched = false;
    for (const slot of slots) {
      const r = p[slot];
      if (!r) continue;
      delete p[slot];
      if (!all && b.ok === false) { rejected++; if (r.from === 'sheet' && !revert.includes(a)) revert.push(a); continue; }
      const cur = (slotsOf(a).find((x) => x.slot === slot) || {}).name;
      if (r.remove) { if (cur) { setSlot(a, slot, '', null); touched = true; } approved++; continue; }
      if (cur && !r.replace) { rejected++; continue; }   // someone was placed there meanwhile
      if (setSlot(a, slot, r.name, r) === null) continue;
      touched = true; approved++;
    }
    await pipeline([savePending(dates[i], p)]);   // before the agenda: the sheet push reads what still waits
    if (touched) await saveAgenda(a);
  }
  // A rejected change from the sheet: the sheet gets the agenda's value back
  if (revert.length) await SH.pushLater(revert, slotsOf);
  if (cmds.length) await pipeline(cmds);
  return res.status(200).json({ ok: true, approved, rejected, meetings: await meetings(s) });
}

// ── Members (VPM): the club list, profiles, adding and removing members ─────────────────────────
const canManageMembers = (s, officers) => s.role === 'admin' || posOf(s, officers) === 'vpm';
const canManagePathways = (s, officers) => canManageMembers(s, officers) || posOf(s, officers) === 'vpe';
// Toastmasters member numbers (Customer ID): everyone sees their own; VPM, President and admins see all
const canSeeIds = (s, officers) => s.role === 'admin' || ['vpm', 'pres'].includes(posOf(s, officers));
const isSelf = (s, m) => !!m && (m.id === s.id || nameKey(m.name) === nameKey(s.name) || (!!m.fullName && nameKey(m.fullName) === nameKey(s.name)));
// Personal data (GDPR): birthday and membership date. Officers see everyone's, a member only their own.
const seesPersonal = (s, m) => isOfficer(s) || isSelf(s, m);
const idFor = (s, officers, m) => (m && m.customerId && (canSeeIds(s, officers) || isSelf(s, m)) ? m.customerId : '');
async function membersView(s) {
  const M = require('./members');
  const [{ officers }, r, ov] = await Promise.all([roster(), M.readRoster(), M.clubOverview().catch(() => ({ members: [] }))]);
  const can = canManageMembers(s, officers), canPathways = canManagePathways(s, officers);
  const seeIds = canSeeIds(s, officers);
  const stats = {};
  ov.members.forEach((m) => { stats[m.id] = m; });
  const today = day();
  const members = r.members.map((m) => {
    const x = M.withPathways(m), st = stats[m.id] || {};
    const out = { id: m.id, name: m.name, fullName: m.fullName || '', position: m.position || '', memberSince: m.memberSince || '', joined: m.joined || '',
      paidUntil: m.paidUntil || '', status: m.status || '', mentor: m.mentor || '', birthday: m.birthday || '', edu: m.edu || [], notes: can ? m.notes || '' : '',
      pathways: x.pathways, added: !!m.added, roles: st.roles || 0, speeches: st.speeches || 0, lastRole: st.lastRole || '', nextRole: st.nextRole || '',
      paid: m.paidUntil ? m.paidUntil >= today : null };
    if (can) out.emails = m.emails || [];
    const cid = idFor(s, officers, m);
    if (cid) out.customerId = cid;
    return out;
  }).sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  return { can, canPathways, seeIds, members, updated: r.updated || 0, officers, paths: Object.entries(M.PATHS).map(([code, p]) => ({ code, name: p.name, current: p.current })) };
}
async function memberEdit(req, res, s, del) {
  const { officers } = await roster();
  if (!canManageMembers(s, officers)) return res.status(403).json({ error: 'Doar VPM gestionează membrii.' });
  const M = require('./members');
  const b = parseBody(req);
  const [code, out] = del ? await M.deleteMemberCore(b) : await M.saveMemberCore(b);
  if (code !== 200) return res.status(code).json(out);
  const effects = [];
  if (!del && !b.id && b.onboard) {
    // A new member starts onboarding, the same as a row added in "Membri noi și onboarding"
    const all = await allWorkspaces(officers);
    const m = out.member, f = { nume: m.name, inscris: m.joined || m.memberSince || day(), status: 'înscris' };
    if (m.mentor) f.mentor = m.mentor;
    addRow(all.vpm, 'noi', f, s.name);
    addRow(all.treas, 'cotizatii', { membru: m.name, status: 'de plătit' }, s.name);
    addRow(all.vpe, 'mentorat', Object.assign({ mentee: m.name, status: m.mentor ? 'activ' : 'de alocat mentor' }, m.mentor ? { mentor: m.mentor } : {}), s.name);
    await saveWorkspaces({ vpm: all.vpm, treas: all.treas, vpe: all.vpe });
    effects.push('onboarding la VPM', 'cotizație la Trezorier', 'mentorat la VPE');
  }
  return res.status(200).json(Object.assign(await membersView(s), { effects, saved: del ? out.name : out.member.name, id: del ? '' : out.member.id }));
}

// ── Google Sheet sync (see _lib/sheet.js) ────────────────────────────────────────────────────
async function sheetPush(req, res) {
  const b = parseBody(req);
  if (!safeEqual(String(b.secret || ''), SH.sheetSecret())) return res.status(403).json({ error: 'secret greșit' });
  const grid = SH.parseGrid(b.grid);
  const { members, officers } = await roster();
  const { cfg, snap } = await SH.readCfg();
  const dates = nextMeetings(12).filter((d) => grid[d]);
  const [ags, pend] = await Promise.all([agendasFor(dates), pendingFor(dates)]);
  let changes = 0;
  const cmds = [], fill = [];
  dates.forEach((d, i) => {
    const cur = {};
    slotsOf(ags[i] || blankAgenda(d, officers)).forEach((x) => { cur[x.slot] = x.name; });
    const p = pend[i];
    let touched = false;
    Object.entries(grid[d]).forEach(([slot, txt]) => {
      const prev = (snap[d] || {})[slot];
      if (prev !== undefined && SH.same(prev, txt)) return;          // this cell did not change in the sheet
      const name = SH.matchName(txt, members);
      // First time this meeting is seen: an empty cell where the agenda has someone is filled from the site
      if (prev === undefined && !name && cur[slot]) { if (!fill.includes(i)) fill.push(i); return; }
      if (SH.same(name, cur[slot])) {                                  // the sheet now says what the agenda says
        if (p[slot] && p[slot].from === 'sheet') { delete p[slot]; touched = true; }
        return;
      }
      // The newest change wins: it replaces any earlier request for this role
      p[slot] = { name, from: 'sheet', at: Date.now(), replace: !!(cur[slot] && name), remove: !name };
      changes++; touched = true;
    });
    if (touched) cmds.push(savePending(d, p));
    snap[d] = grid[d];
  });
  cfg.in = { at: Date.now(), changes, dates: dates.length };
  cmds.push(['SET', k('sheet:cfg'), JSON.stringify(cfg)], ['SET', k('sheet:snap'), JSON.stringify(snap)]);
  await pipeline(cmds);
  if (fill.length) await SH.pushLater(fill.map((i) => ags[i]).filter(Boolean), slotsOf);
  return res.status(200).json({ ok: true, changes, meetings: dates.length, filled: fill.length });
}
async function sheetSetup(req, res, s) {
  if (s.role !== 'admin') return res.status(403).json({ error: 'Doar pentru admin.' });
  const { cfg } = await SH.readCfg();
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  // On dev the script must reach the branch's fixed address, not one deployment
  const site = ENV === 'preview' && process.env.VERCEL_BRANCH_URL ? process.env.VERCEL_BRANCH_URL : host;
  return res.status(200).json({ url: cfg.url || '', in: cfg.in || null, out: cfg.out || null, env: ENV, site, script: SH.scriptText(`https://${site}/api/dash?action=sheet-push`, 'Planificare') });
}
async function sheetConfig(req, res, s) {
  if (s.role !== 'admin') return res.status(403).json({ error: 'Doar pentru admin.' });
  const url = str(parseBody(req).url, 300);
  const { cfg } = await SH.readCfg();
  if (!url) { delete cfg.url; await pipeline([['SET', k('sheet:cfg'), JSON.stringify(cfg)]]); return res.status(200).json({ ok: true, off: true }); }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return res.status(400).json({ error: 'Linkul trebuie să fie URL-ul web app-ului, de forma https://script.google.com/macros/s/.../exec' });
  let j = null;
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ secret: SH.sheetSecret(), ping: true }), redirect: 'follow' });
    j = await r.json().catch(() => null);
  } catch (e) { return res.status(502).json({ error: 'Nu am putut ajunge la script: ' + String(e.message || e).slice(0, 120) }); }
  if (!j || !j.ok) return res.status(400).json({ error: 'Scriptul a răspuns, dar nu a acceptat: ' + ((j && j.error) || 'răspuns neașteptat') + '. Verifică dacă e scriptul copiat de aici și deploy-ul e „Anyone”.' });
  cfg.url = url;
  await pipeline([['SET', k('sheet:cfg'), JSON.stringify(cfg)]]);
  return res.status(200).json({ ok: true, sheet: j.sheet });
}

// ── Home ───────────────────────────────────────────────────────────────────────────────────
// ── Notificări ─────────────────────────────────────────────────────────────────────────────────
// Built at each read from what the club already stores, nothing is logged:
//   todo: what waits for me, by my rights (it goes away once handled); each { n, t, link }
//   news: what is new for me or the club, from records that carry a time; each { at, t, sub, link }
// dash:seen = { <member id>: ms } marks the news I have seen (todo items are never "seen").
// Every item has an id; dash:nthide = { <member id>: [ids] } holds the ones I closed. A count is part of a todo's id,
// so "2 cereri" closed comes back as "3 cereri".
const NEWS_DAYS = 30;
async function notifications(s, everything) {
  const { members, officers } = await roster();
  const pos = posOf(s, officers), admin = s.role === 'admin', off = isOfficer(s), nk = nameKey(s.name), today = day();
  const member = members.find((m) => m.id === s.id) || members.find((m) => nameKey(m.name) === nk) || null;
  const since = Date.now() - NEWS_DAYS * 86400000, todo = [], news = [];
  const [[rawEvents, rawSp, rawSeen, rawPw, rawHide, rawPres], ms, pq, ws, posts] = await Promise.all([
    pipeline([['GET', k('dash:events')], ['HGETALL', k('dash:speeches')], ['HGET', k('dash:seen'), s.id || nk], ['HGETALL', pwKeyOf(member, s.name)], ['HGET', k('dash:nthide'), s.id || nk], ['GET', k('dash:ws:pres')]]),
    meetings(s, 6).catch(() => []),
    pwQueue(s).catch(() => null),
    admin || pos === 'pres' || pos === 'treas' ? allWorkspaces(officers).catch(() => null) : null,
    require('./_lib/blog-store').sources(false).catch(() => []),
  ]);
  const events = await eventsWithRsvp(parseJson(rawEvents), s).catch(() => []);
  const speeches = [];
  for (let i = 0; Array.isArray(rawSp) && i < rawSp.length; i += 2) { const v = parseJson(rawSp[i + 1]); if (v) speeches.push(v); }

  // De făcut
  if (canReview(s, officers)) {
    const n = ms.reduce((t, m) => t + (m.waiting || 0), 0);
    if (n) todo.push({ id: 'signups:' + n, n, t: n === 1 ? 'cerere de rol de aprobat' : 'cereri de roluri de aprobat', link: '#roluri' });
    const d = speeches.filter((v) => v.status === 'declarat' && v.nk !== nk).length;
    if (d) todo.push({ id: 'speeches:' + d, n: d, t: d === 1 ? 'discurs declarat de confirmat' : 'discursuri declarate de confirmat', link: '#rol/vpe' });
  }
  if (pq && pq.items.length) todo.push({ id: 'pw:' + pq.items.length, n: pq.items.length, t: pq.items.length === 1 ? 'proiect Pathways de validat' : 'proiecte Pathways de validat', link: '#parcurs' });
  if (off) {
    const g = events.reduce((t, e) => t + ((e.rsvp && e.rsvp.pending) || 0), 0);
    if (g) todo.push({ id: 'guests:' + g, n: g, t: g === 1 ? 'invitat de aprobat la un eveniment' : 'invitați de aprobat la evenimente', link: '#calendar' });
  }
  // the treasurer: what the President approved and is still to be paid
  if (ws && (pos === 'treas' || admin)) {
    const pay = ((ws.treas.sec.deconturi) || []).filter((x) => x && x.f && x.f.status === 'aprobat').length;
    if (pay) todo.push({ id: 'pay:' + pay, n: pay, t: pay === 1 ? 'decont aprobat de plătit' : 'deconturi aprobate de plătit', link: '#rol/treas/deconturi' });
  }
  if (ws && (pos === 'pres' || admin)) {
    // what waits for the President's yes (requests in the officers' dashboards: titles only, they may be private)
    let a = 0;
    ROLES.POS.forEach((p) => ROLES.D[p].s.forEach((sec) => { if (sec.f) a += ((ws[p].sec[sec.key]) || []).filter((x) => x && x.f && x.f.status === 'de aprobat').length; }));
    if (a) todo.push({ id: 'approvals:' + a, n: a, t: a === 1 ? 'cerere de aprobat de la ofițeri' : 'cereri de aprobat de la ofițeri', link: '#rol/pres' });
    const sg = ((ws.pres.sec.sugestii) || []).filter((x) => x && x.f && x.f.status === 'nouă').length;
    if (sg) todo.push({ id: 'ideas:' + sg, n: sg, t: sg === 1 ? 'sugestie nouă de la membri' : 'sugestii noi de la membri', link: '#rol/pres' });
  }
  // my roles in the next 7 days
  const week = new Date(Date.parse(today + 'T12:00:00Z') + 7 * 86400000).toISOString().slice(0, 10);
  // The next board meeting, in the coming week: each officer who has not sent topics yet has it to do;
  // the secretary hears of every officer who sends
  const bm = off && (pos || admin) ? nextBoardMeeting(parseJson(rawPres), today) : null;
  // the officers hear when the next board meeting is scheduled or moved (the id changes with the day, time and place)
  if (bm && pos && bm.at > since && nameKey(bm.by) !== nk) {
    const w = boardWhere(bm);
    news.push({ id: 'bm:' + bm.id + ':' + bm.date + bm.time + bm.format, at: bm.at, t: 'Ședință de board: ' + roDate(bm.date) + (w ? ', ' + w : ''), sub: bm.by, link: '#rol/' + pos + '/prep' });
  }
  if (bm && bm.date <= week) {
    const sent = await prepRead(bm.id).catch(() => ({}));
    if (pos && officers[pos] && !sent[pos]) todo.push({ id: 'prep:' + bm.id, n: 0, t: 'Trimite subiectele și update-ul la taskuri pentru ședința de board', date: bm.date, link: '#rol/' + pos + '/prep' });
    if (pos === 'sec') Object.entries(sent).forEach(([p, e]) => {
      if (p !== 'sec' && +e.at > since) news.push({ id: 'prep:' + bm.id + ':' + p + ':' + e.at, at: +e.at, t: (officers[p] || ROLES.POS_SHORT[p]) + ' a trimis subiectele pentru board', sub: ROLES.POS_SHORT[p], link: '#rol/sec/subiecte' });
    });
  }
  ms.filter((m) => m.date >= today && m.date <= week).forEach((m) => (m.slots || []).forEach((x) => {
    if (x.name && nameKey(x.name) === nk) todo.push({ id: 'role:' + m.date + ':' + x.slot, n: 0, t: 'Ești ' + x.label, date: m.date, link: m.date === today ? '#formulare' : '#roluri' });
  }));
  // events of the next 10 days I have not answered
  const soon = new Date(Date.parse(today + 'T12:00:00Z') + 10 * 86400000).toISOString().slice(0, 10);
  events.filter((e) => e.date >= today && e.date <= soon && e.rsvp && !e.rsvp.me).forEach((e) => {
    todo.push({ id: 'rsvp:' + e.id, n: 0, t: 'Vii la „' + e.title + '”?', date: e.date, link: '#calendar' });
  });

  // Noutăți
  speeches.forEach((v) => { if (v.nk === nk && v.status === 'confirmat' && +v.ok > since) news.push({ id: 'sp:' + v.id, at: +v.ok, t: 'Discursul tău „' + (v.title || 'fără titlu') + '” a fost confirmat', sub: v.by || '', link: '#parcurs' }); });
  Object.entries(PWP.itemsOf(rawPw) || {}).forEach(([key, it]) => {
    if (!it || !(+it.at > since) || !['aprobat', 'respins'].includes(it.st) || nameKey(it.by || '') === nk) return;
    const project = key.split('|').slice(2).join('|') || 'proiect';
    news.push({ id: 'pwr:' + it.at, at: +it.at, t: (it.st === 'aprobat' ? 'Proiect validat: ' : 'Proiect respins: ') + project, sub: it.by || '', link: '#parcurs' });
  });
  // an event that already asks "Vii la ...?" is not announced a second time
  events.forEach((e) => { if (+e.at > since && lastDay(e) >= today && !todo.some((t) => t.id === 'rsvp:' + e.id)) news.push({ id: 'ev:' + e.id, at: +e.at, t: 'Eveniment nou: ' + e.title, sub: e.date, link: '#calendar' }); });
  posts.forEach((p) => {
    const at = Date.parse((p.date || '') + 'T09:00:00Z');
    if (at > since && at <= Date.now() && !p.draft) news.push({ id: 'blog:' + p.slug, at, t: 'Articol nou pe blog: ' + p.title, sub: p.author || '', link: '/blog/' + p.slug });
  });
  news.sort((a, b) => b.at - a.at);
  const hidden = new Set(everything || !Array.isArray(parseJson(rawHide)) ? [] : parseJson(rawHide)), shown = (x) => !hidden.has(x.id);
  return { todo: todo.filter(shown), news: news.filter(shown).slice(0, 20), seen: +rawSeen || 0 };
}
async function home(s) {
  const [ms, { members, officers }, [rawEvents, rawBoard, rawPres]] = await Promise.all([
    meetings(s, 6), roster(), pipeline([['GET', k('dash:events')], ['GET', k('dash:board')], ['GET', k('dash:ws:pres')]]),
  ]);
  // DCP progress for Acasă: goals whose "realizat" reached the target, from the President's dashboard
  const dcpRows = withSeeds('pres', parseJson(rawPres), officers).sec.dcp || [];
  const synced = await DCP.read().catch(() => null);
  // the official count from toastmasters.org when the daily sync has run, else the rows as typed
  const dcp = synced ? { done: synced.met, total: 10, at: synced.at, members: synced.toDate, base: synced.base }
    : { done: dcpRows.filter((x) => +x.f.tinta && +x.f.realizat >= +x.f.tinta).length, total: 10 };
  const today = day();
  const events = eventsFor(parseJson(rawEvents), s).filter((e) => lastDay(e) >= today).slice(0, 5);
  // Birthdays in the next 30 days: name and day.month only. Personal data: officers see the club's, a member only their own.
  const now = new Date(today + 'T12:00:00Z');
  const birthdays = [];
  members.forEach((m) => {
    if (!/^\d{2}\.\d{2}$/.test(m.birthday || '')) return;
    const [dd, mm] = m.birthday.split('.').map(Number);
    let d = new Date(Date.UTC(now.getUTCFullYear(), mm - 1, dd, 12));
    if (d < now) d = new Date(Date.UTC(now.getUTCFullYear() + 1, mm - 1, dd, 12));
    const days = Math.round((d - now) / 86400000);
    if (days <= 30 && seesPersonal(s, m)) birthdays.push({ name: m.name, date: d.toISOString().slice(0, 10), days });
  });
  birthdays.sort((a, b) => a.days - b.days);
  const me = members.find((m) => m.id === s.id) || null;
  const board = parseJson(rawBoard);
  // Roles done per member, from the saved agendas and the club planner history (same counts as /membri)
  let roleStats = null;
  try {
    const membersApi = require('./members');
    const ov = await membersApi.clubOverview();
    const reset = day() >= membersApi.TOP_RESET_DATE;
    const list = ov.members
      .map((m) => ({
        name: m.name,
        roles: reset ? m.rolesSince2027 : m.roles,
        speeches: reset ? m.speechesSince2027 : m.speeches,
        totalRoles: m.roles,
        totalSpeeches: m.speeches,
        lastRole: m.lastRole,
      }))
      .filter((m) => m.roles > 0)
      .sort((a, b) => b.roles - a.roles || b.speeches - a.speeches || a.name.localeCompare(b.name, 'ro'));
    const mk = nameKey(s.name);
    const mine = ov.members.find((m) => nameKey(m.name) === mk) || null;
    roleStats = { list, reset, mine: mine ? { roles: mine.roles, speeches: mine.speeches, lastRole: mine.lastRole } : null };
  } catch (e) { console.error('dash roleStats:', e); }
  return {
    me: { name: s.name, role: s.role, via: s.via || 'email', mentor: me ? me.mentor : '', enrolled: me ? me.enrolled : '', memberSince: me ? me.memberSince : '' },
    meetings: ms, events, birthdays, birthdaysAll: isOfficer(s), officers, members: members.length, roleStats, dcp,
    board: isOfficer(s) && board ? { open: (board.cards || []).filter((c) => c.col !== 'done').length } : null,
    pathways: process.env.PATHWAYS_URL || 'https://www.toastmasters.org/pathways-overview',
    basecamp: 'https://toastmasters.org/login',
    env: ENV,
  };
}

// ── Events, board, forms ───────────────────────────────────────────────────────────────────
// An event: one day or several (end, at most 60 days later), all day or from time to endTime, and who is invited:
// aud 'toti' (anyone, guests too), 'membri' (the club's members), 'ofiteri' (the board), 'persoane' (only `people`)
const EVENT_AUD = ['toti', 'membri', 'ofiteri', 'persoane'];
function cleanEvent(e) {
  if (!e || !isDate(e.date)) return null;
  const hhmm = (v) => (/^\d{2}:\d{2}$/.test(v || '') ? v : '');
  const allDay = e.allDay === true;
  const end = isDate(e.end) && e.end > e.date && (new Date(e.end) - new Date(e.date)) / 86400000 <= 60 ? e.end : '';
  const time = allDay ? '' : hhmm(e.time);
  // the end time is after the start on a one-day event; on several days it is the time on the last day
  const endTime = allDay || !time ? '' : (hhmm(e.endTime) && (end || hhmm(e.endTime) > time) ? hhmm(e.endTime) : '');
  const aud = EVENT_AUD.includes(e.aud) ? e.aud : 'toti';
  const place = str(e.place, 120);
  const people = aud === 'persoane' ? [...new Set((Array.isArray(e.people) ? e.people : []).map((n) => str(n, 60)).filter(Boolean))].slice(0, 40) : [];
  return { id: /^[a-f0-9]{12}$/.test(e.id || '') ? e.id : id(), date: e.date, end, allDay, time, endTime,
    title: str(e.title, 100) || 'Eveniment', place, placeId: place && /^[\w-]{10,300}$/.test(e.placeId || '') ? e.placeId : '', kind: ['sedinta', 'concurs', 'social', 'training', 'altul'].includes(e.kind) ? e.kind : 'altul',
    desc: text(e.desc, 600), link: /^https:\/\//.test(e.link || '') ? str(e.link, 300) : '', aud: aud === 'persoane' && !people.length ? 'ofiteri' : aud, people };
}
// Who sees an event: officers see all (they manage the calendar); the board's only events stay with the board;
// an event for some people shows only to them
function canSeeEvent(e, s) {
  if (isOfficer(s)) return true;
  if (e.aud === 'ofiteri') return false;
  if (e.aud === 'persoane') return Boolean(s && s.name) && (e.people || []).some((n) => nameKey(n) === nameKey(s.name));
  return true;
}
const eventsFor = (stored, s) => withPlan(stored).filter((e) => canSeeEvent(e, s));
// The suggestions under an event's „Loc”, from Google Maps (Places Autocomplete) with the server's key, which never
// reaches the page. Places API (New) first; a Cloud project that only has the older Places API answers on the second.
// Around the club first (VENUE_GEO, the ASIROM building), anywhere else too. { places: [{ id, name, addr }] }, or off: true when
// neither answers (no key, the API not enabled): the field stays plain text.
const VENUE_GEO = { lat: 45.7651913, lng: 21.2246926 };
async function placeSearch(q) {
  const key = process.env.GOOGLE_MAPS_API_KEY, g = VENUE_GEO;
  if (!key) return { places: [], off: true };
  const pick = (list) => list.slice(0, 6).map((x) => ({ id: x.id, name: str(x.name, 120), addr: str(String(x.addr || '').replace(/, (România|Romania)$/, ''), 160) })).filter((x) => x.id && x.name);
  try {
    const r = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
      body: JSON.stringify({ input: q, languageCode: 'ro', regionCode: 'ro', locationBias: { circle: { center: { latitude: g.lat, longitude: g.lng }, radius: 30000 } } }),
    });
    if (r.ok) {
      const d = await r.json();
      return { places: pick((d.suggestions || []).filter((x) => x.placePrediction).map(({ placePrediction: p }) => {
        const f = p.structuredFormat || {};
        return { id: p.placeId, name: (f.mainText || {}).text || (p.text || {}).text, addr: (f.secondaryText || {}).text };
      })) };
    }
    console.warn('place-search (new):', r.status);
  } catch (err) { console.warn('place-search (new):', err.message); }
  try {
    const u = new URL('https://maps.googleapis.com/maps/api/place/autocomplete/json');
    Object.entries({ input: q, language: 'ro', locationbias: `circle:30000@${g.lat},${g.lng}`, key }).forEach(([a, b]) => u.searchParams.set(a, b));
    const d = await (await fetch(u, { signal: AbortSignal.timeout(5000) })).json();
    if (d.status === 'OK' || d.status === 'ZERO_RESULTS') {
      return { places: pick((d.predictions || []).map((p) => ({ id: p.place_id, name: (p.structured_formatting || {}).main_text || p.description, addr: (p.structured_formatting || {}).secondary_text }))) };
    }
    console.warn('place-search (legacy):', d.status, d.error_message || '');
  } catch (err) { console.warn('place-search (legacy):', err.message); }
  return { places: [], off: true };
}
// The calendar with each coming event's answers: mine and the counts
async function eventsWithRsvp(stored, s) {
  const list = eventsFor(stored, s), today = day();
  const open = list.filter((e) => lastDay(e) >= today);
  const answers = configured() ? await RSVP.readMany(open.map((e) => e.id)) : {};
  return list.map((e) => (answers[e.id] ? Object.assign({}, e, { rsvp: RSVP.summary(answers[e.id], s, isOfficer(s)) }) : e));
}
async function findEvent(evId, s) {
  const [raw] = await pipeline([['GET', k('dash:events')]]);
  return (s ? eventsFor(parseJson(raw), s) : withPlan(parseJson(raw))).find((e) => e.id === evId) || null;
}
// A guest request reaches the President and the VP Membership by email
async function guestRequestMail(e, who, guests) {
  const { members, officers } = await roster();
  const to = [...new Set(['pres', 'vpm'].map((p) => members.find((m) => officers[p] && nameKey(m.name) === nameKey(officers[p])))
    .filter(Boolean).flatMap((m) => (m.emails || []).slice(0, 1)))];
  if (!to.length) return;
  const names = guests.map((g) => g.name).join(', ');
  await sendMail({ to, subject: `Invitați de aprobat: ${e.title}`,
    text: `${who} vrea să vină cu: ${names}\nEveniment: ${e.title} (${RSVP.when(e)})\n\nAprobi sau refuzi în MyToast > Calendar: https://timisoaratoastmasters.ro/mytoast#calendar`,
    html: `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0f1c26"><p><b>${RSVP.hEsc(who)}</b> vrea să vină cu: <b>${RSVP.hEsc(names)}</b></p>` +
      `<p>Eveniment: ${RSVP.hEsc(e.title)} (${RSVP.hEsc(RSVP.when(e))})</p><p><a href="https://timisoaratoastmasters.ro/mytoast#calendar" style="color:#004165">Aprobi sau refuzi în MyToast → Calendar</a></p></div>` }).catch((x) => console.error('guest mail:', x));
}
const lastDay = (e) => e.end || e.date;
const BOARD_COLS = [['idei', 'Idei'], ['lucru', 'În lucru'], ['review', 'De discutat'], ['done', 'Gata']];
function cleanBoard(b) {
  const cols = (Array.isArray(b && b.cols) ? b.cols : BOARD_COLS.map(([i, t]) => ({ id: i, title: t })))
    .slice(0, 8).map((c) => ({ id: str(c.id, 20).replace(/[^a-z0-9-]/gi, '') || id(), title: str(c.title, 40) || 'Coloană' }));
  const colIds = new Set(cols.map((c) => c.id));
  const cards = (Array.isArray(b && b.cards) ? b.cards : []).slice(0, 300).map((c) => ({
    id: /^[a-f0-9]{12}$/.test(c.id || '') ? c.id : id(), col: colIds.has(c.col) ? c.col : cols[0].id,
    title: str(c.title, 140) || 'Idee', desc: text(c.desc, 1500), owner: str(c.owner, 60), due: isDate(c.due) ? c.due : '',
    label: ['eveniment', 'membri', 'pr', 'educatie', 'buget', 'altul'].includes(c.label) ? c.label : '',
    votes: (Array.isArray(c.votes) ? c.votes : []).slice(0, 40).map((v) => str(v, 60)).filter(Boolean),
    by: str(c.by, 60), at: Number(c.at) || Date.now(),
  }));
  return { cols, cards };
}

// ── Board meeting preparation ───────────────────────────────────────────────────────────────
// Before each board meeting (the next date in the President's "Ședințe de board"), every officer sends the
// secretary the topics to discuss and an update on their open cards of the idea board (status and a note).
// dash:prep:<row id of the meeting> = hash { <pos>: { date, topics: [text], none, tasks: [{ id, title, col, note }], by, at } }
// Keyed by the row, not the date: a meeting moved to another day keeps what was sent for it.
const prepKey = (rowId) => k('dash:prep:' + rowId);
// The next meeting that is not cancelled, with when and where: { id, date, time, format, loc, link, at, by }
function nextBoardMeeting(presWs, today) {
  const rows = ((presWs && presWs.sec && Array.isArray(presWs.sec.sedinte)) ? presWs.sec.sedinte : [])
    .filter((x) => x && x.id && x.f && isDate(x.f.data) && x.f.data >= today && x.f.status !== 'anulată')
    .sort((a, b) => ((a.f.data + (a.f.ora || '')) < (b.f.data + (b.f.ora || '')) ? -1 : 1));
  const r = rows[0];
  return r ? { id: r.id, date: r.f.data, time: r.f.ora || '', format: r.f.format || '', loc: r.f.loc || '', link: /^https:\/\//.test(r.f.link || '') ? r.f.link : '', at: +r.at || 0, by: r.by || '' } : null;
}
// "ora 18:00, Asirom și online": when and where, in words, for the emails
const boardWhere = (m) => [m.time ? 'ora ' + m.time : '', m.format === 'online' ? 'online' : m.loc ? m.loc + (m.format === 'hibrid' ? ' și online' : '') : m.format === 'hibrid' ? 'fizic și online' : ''].filter(Boolean).join(', ');
// "Adaugă în Google Calendar": 90 minutes from the time, or the whole day when there is no time
function boardCalUrl(m) {
  const d = m.date.replace(/-/g, ''), pad = (n) => String(n).padStart(2, '0');
  let dates;
  if (m.time) {
    const [h, mi] = m.time.split(':').map(Number), end = Math.min(23 * 60 + 59, h * 60 + mi + 90);
    dates = `${d}T${pad(h)}${pad(mi)}00/${d}T${pad(Math.floor(end / 60))}${pad(end % 60)}00`;
  } else dates = `${d}/${new Date(Date.parse(m.date + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10).replace(/-/g, '')}`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: 'Ședința de board, Timișoara Toastmasters', dates, ctz: 'Europe/Bucharest' });
  const where = m.format === 'online' ? m.link : m.loc;
  if (where) q.set('location', where);
  if (m.link) q.set('details', 'Link online: ' + m.link);
  return 'https://calendar.google.com/calendar/render?' + q.toString();
}
async function prepRead(rowId) {
  const [raw] = await pipeline([['HGETALL', prepKey(rowId)]]);
  const out = {};
  for (let i = 0; Array.isArray(raw) && i < raw.length; i += 2) { const v = parseJson(raw[i + 1]); if (v && ROLES.POS.includes(raw[i])) out[raw[i]] = v; }
  return out;
}
// The next board meeting and everything sent for it (officers only)
async function prepView(presWs) {
  const meeting = nextBoardMeeting(presWs, day());
  return { meeting, sent: meeting ? await prepRead(meeting.id) : {} };
}
// An officer's open cards: the ones they own, not in "Gata"
const ownCards = (board, name) => (board.cards || []).filter((c) => c.col !== 'done' && name && nameKey(c.owner) === nameKey(name));
const ctxBoard = (board) => ({ cols: board.cols, cards: (board.cards || []).map((c) => ({ id: c.id, title: c.title, owner: c.owner, col: c.col, due: c.due })) });
// What an officer sends: up to 15 topics; for each of their own open cards a column of the board and a note.
// Only the officer's own cards are taken, and only into columns the board has. Returns the entry and the cards moved.
function cleanPrep(b, board, ownerName) {
  const cols = new Set((board.cols || []).map((c) => c.id));
  const mine = new Map(ownCards(board, ownerName).map((c) => [c.id, c]));
  const topics = (Array.isArray(b.topics) ? b.topics : []).map((t) => text(t, 500)).filter(Boolean).slice(0, 15);
  const moves = [];
  const tasks = (Array.isArray(b.tasks) ? b.tasks : []).slice(0, 60).map((t) => {
    const c = mine.get(str(t && t.id, 20));
    if (!c) return null;
    mine.delete(c.id);
    const col = cols.has(t.col) ? t.col : c.col;
    if (col !== c.col) moves.push([c.id, col]);
    return { id: c.id, title: c.title, col, note: text(t.note, 600) };
  }).filter(Boolean);
  return { topics, none: !topics.length && !!b.none, tasks, moves };
}
const roDate = (ymd) => new Date(ymd + 'T12:00:00Z').toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
// Emails (from the daily cron): up to 3 days before the meeting, each officer who has not sent yet; from the day
// before, the secretary gets everything sent so far. Each email once.
// manual: the secretary's "Amintește-le" button: any day before the meeting, only those who have not sent, no summary
async function prepMails(members, officers, today, manual) {
  const [rawPres, rawBoard] = await pipeline([['GET', k('dash:ws:pres')], ['GET', k('dash:board')]]);
  const bm = nextBoardMeeting(parseJson(rawPres), today);
  if (!bm) return [];
  const days = Math.round((Date.parse(bm.date + 'T12:00:00Z') - Date.parse(today + 'T12:00:00Z')) / 86400000);
  if (days > 3 && !manual) return [];
  const sent = await prepRead(bm.id);
  const board = parseJson(rawBoard) || cleanBoard(null);
  const colName = (id) => ((board.cols || []).find((c) => c.id === id) || {}).title || id;
  const emailOf = (name) => { const m = members.find((x) => nameKey(x.name) === nameKey(name)); return m && (m.emails || [])[0]; };
  const when = roDate(bm.date), secName = officers.sec || 'secretar';
  // when, where, the online link and "Adaugă în Google Calendar", in every email
  const where = boardWhere(bm), cal = boardCalUrl(bm);
  const infoText = `\n\nCând și unde: ${when}${where ? ', ' + where : ''}` + (bm.link ? `\nLink online: ${bm.link}` : '') + `\nAdaugă în Google Calendar: ${cal}`;
  const infoHtml = `<p style="margin:14px 0;padding:10px 14px;background:#f1f5f9;border-radius:10px"><b>${RSVP.hEsc(when)}</b>${where ? ', ' + RSVP.hEsc(where) : ''}` +
    (bm.link ? `<br><a href="${RSVP.hEsc(bm.link)}" style="color:#004165">Intră în ședința online</a>` : '') + `<br><a href="${RSVP.hEsc(cal)}" style="color:#004165">Adaugă în Google Calendar</a></p>`;
  const box = (inner) => `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0f1c26;max-width:560px">${inner}<p style="color:#64748b;font-size:12.5px;margin-top:22px">Mesaj automat din MyToast, Timișoara Toastmasters.</p></div>`;
  const out = [];
  ROLES.POS.forEach((p) => {
    const name = officers[p], to = name && !sent[p] ? emailOf(name) : '';
    if (!to || (manual && p === 'sec')) return;
    const link = `https://timisoaratoastmasters.ro/mytoast#rol/${p}/prep`, first = name.split(' ')[0];
    const open = ownCards(board, name).length;
    // the secretary writes their own topics too, without being asked to send them to themselves
    const ask = p === 'sec' ? 'Scrie și subiectele tale' : `Trimite-i lui ${secName} subiectele`;
    out.push({ key: manual ? `prep-remind:${bm.id}:${p}:${today}` : `prep-mail:${bm.id}:${p}`, msg: {
      to: [to], subject: (manual ? 'Reamintire: ' : '') + `Ședința de board de ${when}: subiectele tale`,
      text: `Bună, ${first}!\n\nȘedința de board e ${when}. ${ask} pe care vrei să le discutați` +
        (open ? ` și un update la ${open === 1 ? 'taskul tău' : 'cele ' + open + ' taskuri ale tale'} din board` : '') + `:\n${link}\n\nDacă nu ai nimic de discutat, bifează „Nu am subiecte de data asta”.` + infoText,
      html: box(`<p>Bună, ${RSVP.hEsc(first)}!</p><p>Ședința de board e <b>${RSVP.hEsc(when)}</b>. ${RSVP.hEsc(ask)} pe care vrei să le discutați` +
        (open ? ` și un update la ${open === 1 ? 'taskul tău' : 'cele ' + open + ' taskuri ale tale'} din board` : '') + `.</p>` + infoHtml +
        `<p><a href="${link}" style="display:inline-block;background:#004165;color:#fff;text-decoration:none;padding:10px 18px;border-radius:999px;font-weight:600">Trimite subiectele</a></p>` +
        `<p style="color:#4a5866">Dacă nu ai nimic de discutat, bifează „Nu am subiecte de data asta”.</p>`),
    } });
  });
  const secTo = officers.sec && days <= 1 && !manual ? emailOf(officers.sec) : '';
  if (secTo) {
    const who = ROLES.POS.filter((p) => officers[p]);
    const got = who.filter((p) => sent[p]), miss = who.filter((p) => !sent[p]);
    const lines = [], parts = [];
    got.forEach((p) => {
      const e = sent[p], head = `${ROLES.POS_SHORT[p]} (${officers[p]})`;
      const topics = e.topics && e.topics.length ? e.topics : [];
      const tasks = (e.tasks || []).map((t) => `${t.title}: ${colName(t.col)}${t.note ? '. ' + t.note : ''}`);
      lines.push(head, ...(topics.length ? topics.map((t) => '  - ' + t) : ['  Nu are subiecte.']), ...(tasks.length ? ['  Taskuri:', ...tasks.map((t) => '    - ' + t)] : []), '');
      parts.push(`<p style="margin:16px 0 4px;font-weight:700;color:#004165">${RSVP.hEsc(head)}</p>` +
        (topics.length ? `<ul style="margin:0;padding-left:20px">${topics.map((t) => `<li>${RSVP.hEsc(t)}</li>`).join('')}</ul>` : '<div style="color:#4a5866">Nu are subiecte.</div>') +
        (tasks.length ? `<div style="margin-top:6px;color:#4a5866">Taskuri:</div><ul style="margin:0;padding-left:20px">${tasks.map((t) => `<li>${RSVP.hEsc(t)}</li>`).join('')}</ul>` : ''));
    });
    const missLine = miss.length ? `N-au trimis încă: ${miss.map((p) => `${ROLES.POS_SHORT[p]} (${officers[p]})`).join(', ')}.` : 'Au trimis toți ofițerii.';
    out.push({ key: `prep-sum:${bm.id}`, msg: {
      to: [secTo], subject: `Subiectele pentru ședința de board de ${when}: ${got.length} din ${who.length}`,
      text: `Subiectele și update-ul la taskuri pentru ședința de board de ${when}.\n\n${lines.join('\n')}\n${missLine}\n\nToate, la zi: https://timisoaratoastmasters.ro/mytoast#rol/sec/subiecte` + infoText,
      html: box(`<p>Subiectele și update-ul la taskuri pentru ședința de board de <b>${RSVP.hEsc(when)}</b>.</p>${infoHtml}${parts.join('')}` +
        `<p style="margin-top:16px">${RSVP.hEsc(missLine)}</p><p><a href="https://timisoaratoastmasters.ro/mytoast#rol/sec/subiecte" style="color:#004165">Toate, la zi, în MyToast</a></p>`),
    } });
  }
  return out;
}
const DEFAULT_FORMS = {
  theme: 'navy',
  roles: { timer: true, ah: true, gram: true, eval: true, tt: true, vote: true, ge: true },
  // role: the Ah-counter, Timer and GE reports (3 min), gram: the grammarian's (6 min)
  timer: { speech: [5, 6, 7], tt: [1, 1.5, 2], eval: [2, 2.5, 3], ice: [4, 5, 6], role: [2, 2.5, 3], gram: [5, 5.5, 6] },
  fillers: ['ăăă', 'îîî', 'deci', 'practic', 'gen', 'adică', 'și așa', 'like', 'um', 'you know'],
  vote: ['Cel mai bun vorbitor', 'Cel mai bun evaluator', 'Cel mai bun Table Topic'],
  // Who each report form lists (groups of the agenda); tt = the improvised speeches, nTT of them to start with
  people: { timer: ['sp', 'tt', 'ev', 'ah', 'gram', 'timer', 'ge'], ah: ['pres', 'tme', 'ttm', 'sp', 'ge', 'ev', 'tt'], gram: ['sp', 'tt', 'pres', 'tme', 'ttm', 'ge', 'ev'] },
  nTT: 3,
};
const PEOPLE_GROUPS = ['pres', 'tme', 'ttm', 'sp', 'tt', 'ge', 'ev', 'ah', 'gram', 'timer'];
function cleanForms(f) {
  f = f || {};
  const nums = (a, d) => (Array.isArray(a) && a.length === 3 ? a.map((x) => Math.min(30, Math.max(0.25, +x || 0))).sort((x, y) => x - y) : d);
  const timer = {};
  Object.entries(Object.assign({}, DEFAULT_FORMS.timer, f.timer || {})).slice(0, 10).forEach(([kk, v]) => {
    if (/^[a-z0-9]{1,16}$/.test(kk)) timer[kk] = nums(v, DEFAULT_FORMS.timer[kk] || [5, 6, 7]);
  });
  const roles = {};
  Object.keys(DEFAULT_FORMS.roles).forEach((kk) => { roles[kk] = f.roles ? !!f.roles[kk] : true; });
  return {
    theme: ['navy', 'maroon', 'gold', 'light', 'contrast'].includes(f.theme) ? f.theme : 'navy',
    roles, timer,
    fillers: (Array.isArray(f.fillers) ? f.fillers : DEFAULT_FORMS.fillers).map((x) => str(x, 24)).filter(Boolean).slice(0, 20),
    vote: (Array.isArray(f.vote) ? f.vote : DEFAULT_FORMS.vote).map((x) => str(x, 60)).filter(Boolean).slice(0, 6),
    people: Object.fromEntries(Object.keys(DEFAULT_FORMS.people).map((kk) => [kk, f.people && Array.isArray(f.people[kk])
      ? PEOPLE_GROUPS.filter((g) => f.people[kk].includes(g)) : DEFAULT_FORMS.people[kk].slice()])),
    nTT: Number.isInteger(+f.nTT) && f.nTT !== '' && f.nTT != null ? Math.min(10, Math.max(0, +f.nTT)) : DEFAULT_FORMS.nTT,
  };
}

// ── Drive links (Setări): one list the dashboards and the mentor page open ──────────────────
async function readLinks() {
  const [raw] = await pipeline([['GET', k('dash:links')]]);
  return cleanLinks(parseJson(raw));
}
function cleanLinks(v) {
  const out = {};
  ROLES.LINKS.forEach(([key]) => {
    const u = str(v && v[key], 500);
    if (/^https:\/\/[^\s"<>]+$/.test(u)) out[key] = u;
  });
  return out;
}

// ── Officer dashboards (one per club position, spec in /dashboard-roles.js) ────────────────
// Storage: dash:ws:<pos> = { sec: { <section>: [ { id, f: {field: value}, by, at } ] }, state: { checklist: { <date>: [ids] } } }
// Everyone signed in as an officer sees every dashboard (the IPP and the rest of the board in consultative
// mode); only the owner of the position and admins change it. Sections marked priv (money, guests' contacts,
// media consents) are visible to the owner, the President and admins. A few saves reach other dashboards:
//   VPM adds a new member      -> Treasurer: dues row; VPE: mentoring row
//   Secretary logs a decision  -> a card on the officers' idea board, with owner and due date
//   Sergeant asks for a purchase -> Treasurer: reimbursement row waiting for approval
//   Treasurer marks dues paid  -> the member sees it in "Parcursul meu" (read live, nothing copied)
const ROLES = require('../dashboard-roles.js');
function posOf(s, officers) {
  const mk = nameKey(s.name);
  for (const p of ROLES.POS) if (officers[p] && nameKey(officers[p]) === mk) return p;
  return '';
}
const seedId = (pos, key, i) => crypto.createHash('sha256').update(`${pos}:${key}:${i}`).digest('hex').slice(0, 12);
function seedItems(pos, sec, officers) {
  let rows = sec.seed;
  if (rows === 'board') rows = ROLES.POS.filter((p) => officers[p]).map((p) => ({ mandat: '2026-2027', functie: ROLES.POS_SHORT[p], persoana: officers[p] }));
  return (rows || []).map((f, i) => ({ id: seedId(pos, sec.key, i), f, by: '', at: 0 }));
}
function withSeeds(pos, ws, officers) {
  ws = ws && typeof ws === 'object' ? ws : {};
  ws.sec = ws.sec || {}; ws.state = ws.state || {};
  ROLES.D[pos].s.forEach((sec) => { if (sec.f && !Array.isArray(ws.sec[sec.key])) ws.sec[sec.key] = seedItems(pos, sec, officers); });
  // DCP goals saved with the earlier wording get the current one (same order, same targets)
  if (pos === 'pres' && Array.isArray(ws.sec.dcp)) ws.sec.dcp.forEach((x) => {
    const i = x && x.f ? ROLES.DCP_OLD.indexOf(x.f.obiectiv) : -1;
    if (i >= 0) x.f = Object.assign({}, x.f, { obiectiv: ROLES.DCP_GOALS[i][0] });
  });
  return ws;
}
// Guests who come often, from the VP Membership's "Bază de date invitați": two visits or more, or "a revenit" /
// "interesat". Names only (the section is private: contacts, notes); members and lost contacts are left out.
async function frequentGuests() {
  try {
    const [[raw], r] = await Promise.all([pipeline([['GET', k('dash:ws:vpm')]]), roster()]);
    const ws = parseJson(raw), rows = ws && ws.sec && Array.isArray(ws.sec.invitati) ? ws.sec.invitati : [];
    const members = new Set(r.members.map((m) => nameKey(m && m.name)).filter(Boolean)), seen = new Set(), out = [];
    rows.forEach((x) => {
      const f = (x && x.f) || {}, name = String(f.nume || '').trim().slice(0, 80), key = nameKey(name), etapa = String(f.etapa || '');
      if (!key || seen.has(key) || members.has(key) || etapa === 'membru' || etapa === 'pierdut') return;
      if (!(+f.vizite >= 2 || etapa === 'a revenit' || etapa === 'interesat')) return;
      seen.add(key); out.push(name);
    });
    return out.sort((a, b) => a.localeCompare(b, 'ro'));
  } catch (e) {
    console.error('frequent guests:', e);
    return [];
  }
}
async function allWorkspaces(officers) {
  const [raws] = await pipeline([['MGET', ...ROLES.POS.map((p) => k('dash:ws:' + p))]]);
  const out = {};
  ROLES.POS.forEach((p, i) => { out[p] = withSeeds(p, parseJson((raws || [])[i]), officers); });
  return out;
}
const canEditPos = (s, pos) => s.role === 'admin' || s.pos === pos;
const canSeePriv = (s, pos) => s.role === 'admin' || s.pos === pos || s.pos === 'pres';
function cleanItem(sec, item) {
  const f = {};
  const src = (item && item.f) || {};
  sec.f.forEach(([kk, , type, opts]) => {
    let v = src[kk];
    if (type === 'd') v = isDate(v) ? v : '';
    else if (type === 'num' || type === 'm') { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); v = isFinite(n) ? String(Math.round(n * 100) / 100) : ''; }
    else if (type === 's') v = (opts || []).includes(v) ? v : '';
    else if (type === 'h') v = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? v : '';
    else if (type === 'l') v = text(v, 2000);
    else v = str(v, 300);
    if (v !== '') f[kk] = v;
  });
  return f;
}
function emptyFields(f) { return !Object.keys(f).length; }
async function saveWorkspaces(map) {
  await pipeline(Object.entries(map).map(([p, ws]) => ['SET', k('dash:ws:' + p), JSON.stringify(ws)]));
}
function addRow(ws, key, f, by) { ws.sec[key] = [{ id: id(), f, by, at: Date.now() }].concat(ws.sec[key] || []).slice(0, 500); }
async function workspaceSave(req, res, s) {
  const b = parseBody(req);
  const pos = str(b.pos, 10);
  const sec = ROLES.section(pos, str(b.section, 30));
  if (!sec || !sec.f) return res.status(400).json({ error: 'Secțiune necunoscută.' });
  const { officers } = await roster();
  s.pos = posOf(s, officers);
  const all = await allWorkspaces(officers);
  const ws = all[pos];
  const list = ws.sec[sec.key];
  const itemId = str(b.id || (b.item && b.item.id), 20);
  const statusOnly = b.status !== undefined;
  // The President approves or rejects what waits for approval anywhere; otherwise only the owner edits.
  // The secretary also schedules board meetings, in the President's list.
  if (!canEditPos(s, pos) && !(statusOnly && s.pos === 'pres') && !(pos === 'pres' && sec.key === 'sedinte' && s.pos === 'sec')) return res.status(403).json({ error: `Doar ${ROLES.POS_SHORT[pos]} și adminii modifică MyToast-ul acestei funcții.` });
  const touched = { [pos]: ws };
  const effects = [];
  if (b.state) {
    const date = isDate(b.state.date) ? b.state.date : '';
    if (!date) return res.status(400).json({ error: 'Lipsește data.' });
    const ids = new Set(list.map((x) => x.id));
    ws.state[sec.key] = Object.assign({}, ws.state[sec.key] || {}, { [date]: (Array.isArray(b.state.done) ? b.state.done : []).filter((x) => ids.has(x)) });
    const dates = Object.keys(ws.state[sec.key]).sort();
    while (dates.length > 20) delete ws.state[sec.key][dates.shift()];
  } else if (b.del) {
    ws.sec[sec.key] = list.filter((x) => x.id !== itemId);
  } else if (statusOnly) {
    const it = list.find((x) => x.id === itemId);
    const opts = (sec.f.find((x) => x[0] === 'status') || [])[3] || [];
    if (!it || !opts.includes(b.status)) return res.status(400).json({ error: 'Status invalid.' });
    it.f.status = b.status; it.by = s.name; it.at = Date.now();
  } else {
    const f = cleanItem(sec, b.item);
    if (emptyFields(f)) return res.status(400).json({ error: 'Completează cel puțin un câmp.' });
    const it = itemId && list.find((x) => x.id === itemId);
    if (it) { it.f = f; it.by = s.name; it.at = Date.now(); }
    else {
      addRow(ws, sec.key, f, s.name);
      // Cross-dashboard updates on new rows
      if (pos === 'vpm' && sec.key === 'noi' && f.nume) {
        addRow(all.treas, 'cotizatii', { membru: f.nume, status: 'de plătit' }, s.name); touched.treas = all.treas; effects.push('cotizație la Trezorier');
        addRow(all.vpe, 'mentorat', Object.assign({ mentee: f.nume, status: f.mentor ? 'activ' : 'de alocat mentor' }, f.mentor ? { mentor: f.mentor } : {}), s.name); touched.vpe = all.vpe; effects.push('mentorat la VPE');
      }
      if (pos === 'saa' && sec.key === 'achizitii' && f.ce) {
        addRow(all.treas, 'deconturi', Object.assign({ solicitant: s.name, ce: f.ce, status: 'de aprobat' }, f.suma ? { suma: f.suma } : {}), s.name); touched.treas = all.treas; effects.push('cerere la Trezorier');
      }
      if (pos === 'sec' && sec.key === 'decizii' && f.decizie && f.resp) {
        const [raw] = await pipeline([['GET', k('dash:board')]]);
        const board = parseJson(raw) || Object.assign(cleanBoard(null), { v: 0 });
        const col = (board.cols.find((c) => c.id === 'lucru') || board.cols[0]).id;
        board.cards = [{ id: id(), col, title: f.decizie, desc: 'Decizie din registrul secretarului' + (f.data ? ', ' + f.data : '') + '.', owner: f.resp, due: f.termen || '', label: '', votes: [], by: s.name, at: Date.now() }].concat(board.cards || []);
        board.v = (board.v || 0) + 1; board.by = s.name; board.at = Date.now();
        await pipeline([['SET', k('dash:board'), JSON.stringify(board)]]);
        effects.push('card în board-ul de idei');
      }
    }
  }
  await saveWorkspaces(touched);
  return res.status(200).json(Object.assign(await workspaceView(s, officers, all), { effects, links: await readLinks() }));
}
async function workspaceView(s, officers, all) {
  s.pos = s.pos || posOf(s, officers);
  all = all || await allWorkspaces(officers);
  const dash = {};
  ROLES.POS.forEach((p) => {
    const ws = all[p];
    const sec = {};
    ROLES.D[p].s.forEach((x) => { if (x.f) sec[x.key] = x.priv && !canSeePriv(s, p) ? null : ws.sec[x.key]; });
    dash[p] = { sec, state: ws.state };
  });
  return { pos: s.pos, edit: ROLES.POS.filter((p) => canEditPos(s, p)), approve: s.pos === 'pres' || s.role === 'admin', dash };
}
// What the widgets need from the rest of the club's data
async function workspaceContext(s) {
  const [ms, { members, officers, updated }, [rawEvents, rawBoard, rawSp, rawPres]] = await Promise.all([
    meetings(s, 6), roster(), pipeline([['GET', k('dash:events')], ['GET', k('dash:board')], ['HGETALL', k('dash:speeches')], ['GET', k('dash:ws:pres')]]),
  ]);
  const prep = await prepView(parseJson(rawPres)).catch((e) => { console.error('prep view:', e); return null; });
  const today = day();
  let people = [];
  try {
    const ov = await require('./members').clubOverview();
    people = ov.members.map((m) => ({ name: m.name, roles: m.roles, speeches: m.speeches, lastRole: m.lastRole, nextRole: m.nextRole, since: m.memberSince || '', paidUntil: m.paidUntil || '', pathways: m.pathways || null, mentor: m.mentor || '' }));
  } catch (e) { console.error('dash ws people:', e); people = members.map((m) => ({ name: m.name, roles: 0, speeches: 0, lastRole: '', nextRole: '' })); }
  const board = parseJson(rawBoard) || { cols: BOARD_COLS.map(([i, t]) => ({ id: i, title: t })), cards: [] };
  const speeches = [];
  for (let i = 0; Array.isArray(rawSp) && i < rawSp.length; i += 2) { const v = parseJson(rawSp[i + 1]); if (v) speeches.push(v); }
  speeches.sort((a, b) => (a.date < b.date ? 1 : -1));
  return {
    officers, today, members: members.length, rosterAt: updated,
    meetings: ms.map((m, i) => ({ date: m.date, open: m.open, total: m.slots.length, lang: m.lang, theme: m.theme, free: m.slots.filter((x) => !x.name).map((x) => x.label), freeSlots: m.slots.filter((x) => !x.name && !x.pending).map((x) => ({ slot: x.slot, label: x.label })), slots: i ? undefined : m.slots.map((x) => ({ slot: x.slot, label: x.label, name: x.name, pending: x.pending ? { name: x.pending.name, title: x.pending.title || '', from: x.pending.from || '', replace: !!x.pending.replace, remove: !!x.pending.remove } : undefined })) })),
    events: eventsFor(parseJson(rawEvents), s).filter((e) => lastDay(e) >= today).slice(0, 6),
    board: ctxBoard(board), prep,
    people, speeches: speeches.slice(0, 80),
  };
}

// ── "Parcursul meu": each member's own space ───────────────────────────────────────────────
const myKey = (s) => k('dash:my:' + (s.id && s.id !== 'dev' && !/^test-/.test(s.id) ? s.id : nameKey(s.name).replace(/\s/g, '-')));
function cleanMy(d) {
  d = d || {};
  const goals = (Array.isArray(d.goals) ? d.goals : []).slice(0, 40).map((g) => ({ id: /^[a-f0-9]{12}$/.test(g.id || '') ? g.id : id(), t: str(g.t, 160), kind: ['vorbire', 'leadership', 'personal'].includes(g.kind) ? g.kind : 'vorbire', due: isDate(g.due) ? g.due : '', done: isDate(g.done) ? g.done : '', from: str(g.from, 60) })).filter((g) => g.t);
  const wins = (Array.isArray(d.wins) ? d.wins : []).slice(0, 60).map((w) => ({ id: /^[a-f0-9]{12}$/.test(w.id || '') ? w.id : id(), t: str(w.t, 160), date: isDate(w.date) ? w.date : '' })).filter((w) => w.t);
  return { path: ROLES.PATHS.includes(d.path) ? d.path : '', level: Math.min(5, Math.max(0, parseInt(d.level, 10) || 0)), bio: text(d.bio, 600), goals, wins };
}
async function myView(s) {
  const nk = nameKey(s.name);
  const { members, officers } = await roster();
  const member = members.find((m) => m.id === s.id) || members.find((m) => nameKey(m.name) === nk) || null;
  const [[rawMy, rawSp, rawPw], edits] = await Promise.all([pipeline([['GET', myKey(s)], ['HGETALL', k('dash:speeches')], ['HGETALL', pwKeyOf(member, s.name)]]), speechEdits()]);
  const speeches = [], allSp = [];
  for (let i = 0; Array.isArray(rawSp) && i < rawSp.length; i += 2) { const v = parseJson(rawSp[i + 1]); if (v) allSp.push(v); if (v && v.nk === nk) speeches.push(v); }
  speeches.sort((a, b) => (a.date < b.date ? 1 : -1));
  // Dues: only this member's rows from the Treasurer's list, plus "paid until" from the club export
  const treas = withSeeds('treas', parseJson((await pipeline([['GET', k('dash:ws:treas')]]))[0]), officers);
  const dues = (treas.sec.cotizatii || []).filter((x) => nameKey(x.f.membru) === nk).map((x) => x.f);
  const mentoring = (withSeeds('vpe', parseJson((await pipeline([['GET', k('dash:ws:vpe')]]))[0]), officers).sec.mentorat || [])
    .filter((x) => nameKey(x.f.mentee) === nk || nameKey(x.f.mentor) === nk).map((x) => x.f);
  let history = [], upcoming = [], pathways = null;
  try {
    const M = require('./members');
    if (member) { const r = M.rolesFor(member, await M.allMeetings()); history = editedHistory(r.history.slice(0, 60), nk, edits); upcoming = r.upcoming; }
    const ov = await M.clubOverview();
    const me = ov.members.find((x) => nameKey(x.name) === nk);
    pathways = me ? me.pathways : null;
  } catch (e) { console.error('dash my history:', e); }
  let pw = null;
  try {
    const agendas = await require('./members').allAgendas();
    pw = PWP.build({ name: s.name, items: PWP.itemsOf(rawPw), agendas: editedAgendas(agendas, edits), speeches: allSp.concat(plannerSpeeches(agendas, edits)), exp: pathways, today: day() });
  } catch (e) { console.error('dash my pathways:', e); }
  return {
    me: { name: s.name, customerId: (member && member.customerId) || '', since: member ? member.memberSince || '' : '', paidUntil: member ? member.paidUntil || '' : '', mentor: member ? member.mentor || '' : '', officer: posOf(s, officers) },
    my: cleanMy(parseJson(rawMy)), speeches, dues, mentoring, history, upcoming, pathways, paths: ROLES.PATHS, pw,
  };
}
// ── Pathways projects: the member asks, VPE / their mentor / an admin validates ───────────────────
// dash:pw:<member id> = { "<path|*>|<level>|<project>": { st: cerut|aprobat|respins, at, by, date, note, why } }
// dash:pw:queue = { "<ref>#<key>": { ref, name, nk, key, path, level, project, date, note, at } }  (waiting requests)
const pwRef = (member, name) => (member && member.id ? member.id : nameKey(name).replace(/\s/g, '-'));
const pwKeyOf = (member, name) => k('dash:pw:' + pwRef(member, name));
const PW_QUEUE = 'dash:pw:queue';
// Who may validate a member's projects: admin, VPE, or the member's mentor
async function pwCanReview(s, menteeName) {
  const { members, officers } = await roster();
  if (s.role === 'admin' || posOf(s, officers) === 'vpe') return true;
  return (await menteesOf(s, members, officers)).some((x) => nameKey(x.name) === nameKey(menteeName));
}
async function pwQueue(s) {
  const { members, officers } = await roster();
  const all = s.role === 'admin' || posOf(s, officers) === 'vpe';
  const mine = all ? null : new Set((await menteesOf(s, members, officers)).map((x) => nameKey(x.name)));
  const [raw] = await pipeline([['HGETALL', k(PW_QUEUE)]]);
  const items = Object.values(PWP.itemsOf(raw)).filter((x) => x && x.nk && x.nk !== nameKey(s.name) && (all || mine.has(x.nk)));
  return { items: items.sort((a, b) => a.at - b.at), all };
}
async function pwRequestMail(name, member, q) {
  const { members, officers } = await roster();
  const firstEmail = (n) => { const m = n && members.find((x) => nameKey(x.name) === nameKey(n)); return m && m.emails && m.emails[0]; };
  // the mentor from the club list, and any active mentor from the VPE's mentoring rows
  const mentors = member && member.mentor ? [member.mentor] : [];
  (withSeeds('vpe', parseJson((await pipeline([['GET', k('dash:ws:vpe')]]))[0]), officers).sec.mentorat || []).forEach((x) => {
    if (x.f.mentor && nameKey(x.f.mentee) === nameKey(name) && x.f.status !== 'încheiat') mentors.push(x.f.mentor);
  });
  const to = [...new Set([firstEmail(officers.vpe)].concat(mentors.map(firstEmail)).filter(Boolean))];
  if (!to.length) return;
  const lvl = `Level ${q.level}${q.path ? ', ' + q.path : ''}`;
  await sendMail({ to, subject: `Proiect Pathways de validat: ${name}`,
    text: `${name} a marcat ca terminat: ${q.project} (${lvl})${q.date ? ', ' + q.date : ''}.${q.note ? '\n' + q.note : ''}\n\nAprobi sau refuzi în MyToast: https://timisoaratoastmasters.ro/mytoast#club/mentorat`,
    html: `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0f1c26"><p><b>${RSVP.hEsc(name)}</b> a marcat ca terminat: <b>${RSVP.hEsc(q.project)}</b> (${RSVP.hEsc(lvl)})${q.date ? ', ' + RSVP.hEsc(q.date) : ''}.</p>` +
      (q.note ? `<p style="color:#4a5866">${RSVP.hEsc(q.note)}</p>` : '') + `<p><a href="https://timisoaratoastmasters.ro/mytoast#parcurs" style="color:#004165">Aprobi sau refuzi în MyToast</a></p></div>` }).catch((x) => console.error('pw mail:', x));
}
// Corrections to the details of a speech from the saved agendas or the planner history, made by an admin, the VPE or
// the speaker's mentor: dash:spedit = { "<date>|<nameKey of the speaker>": { title, path, level, project, by, at } }.
// The agendas stay as they were saved (the agenda maker, printed agendas and statistics read them); the corrections
// are laid over the member's history and over what Pathways counts.
async function speechEdits() {
  const [h] = await pipeline([['HGETALL', k('dash:spedit')]]);
  const out = {};
  for (let i = 0; Array.isArray(h) && i < h.length; i += 2) { const v = parseJson(h[i + 1]); if (v) out[h[i]] = v; }
  return out;
}
const speechFields = (b) => ({ title: str(b.title, 140), path: ROLES.PATHS.includes(b.path) ? b.path : '', level: Math.min(5, Math.max(1, parseInt(b.level, 10) || 1)), project: str(b.project, 120) });
function editedHistory(history, nk, edits) {
  return history.map((h) => {
    const e = h.role === 'speaker' && edits[h.date + '|' + nk];
    return e ? Object.assign({}, h, { title: e.title, path: e.path, level: e.level, project: e.project, free: h.free && !e.path, edited: true }) : h;
  });
}
// For Pathways: the agendas with the corrections in, plus the corrected planner speeches (no agenda that day) as
// confirmed speeches
function editedAgendas(agendas, edits) {
  return agendas.map((a) => (a && Array.isArray(a.speeches) ? Object.assign({}, a, { speeches: a.speeches.map((sp) => {
    const e = sp && sp.speaker && edits[a.date + '|' + nameKey(sp.speaker)];
    return e ? Object.assign({}, sp, { title: e.title, path: e.path, level: e.level, project: e.project, free: sp.free && !e.path }) : sp;
  }) }) : a));
}
function plannerSpeeches(agendas, edits) {
  const dates = new Set(agendas.map((a) => a && a.date));
  return Object.keys(edits).filter((key) => !dates.has(key.split('|')[0])).map((key) => {
    const e = edits[key], [date, nk] = key.split('|');
    return { nk, date, title: e.title, path: e.path, level: e.level, project: e.project, status: 'confirmat' };
  });
}
function cleanSpeech(b, s) {
  return { date: isDate(b.date) ? b.date : day(), title: str(b.title, 140), path: ROLES.PATHS.includes(b.path) ? b.path : '', level: Math.min(5, Math.max(1, parseInt(b.level, 10) || 1)), project: str(b.project, 120), name: s.name, nk: nameKey(s.name) };
}

// ── Mentor dashboard: each mentor manages their mentees ────────────────────────────────────
// A mentee is anyone whose "mentor" in the club list is this person, or a VPE mentoring row with this
// mentor that is not finished. The mentor sees the mentee's progress (roles, speeches, Pathways, goals)
// and keeps a private log: dash:mentor:<mentor> = { <mentee nameKey>: { notes: [], next, focus, plan: { step: date } } }
const MENTOR_PLAN = [
  ['meet', 'Prima întâlnire de cunoaștere'],
  ['path', 'Path ales în Basecamp'],
  ['func', 'Primul rol de funcție (cronometror, Ah-counter, gramatician)'],
  ['ice', 'Ice Breaker'],
  ['tt', 'Primul Table Topic'],
  ['eval', 'Primul rol de evaluator'],
  ['l1', 'Level 1 terminat'],
  ['l2', 'Level 2 terminat'],
  ['lead', 'Primul rol de conducere (Toastmaster, TTM, evaluator general)'],
];
// The mentor's log: under a keyed hash of the name (encryption on), else the name; the old name key is read until "encrypt-all" renames it
const mentorSlug = (name) => nameKey(name).replace(/\s/g, '-');
const mentorKey = (s) => k('dash:mentor:' + pseudo(mentorSlug(s.name)));
async function mentorRaw(s) {
  const old = k('dash:mentor:' + mentorSlug(s.name));
  const [a, b] = await pipeline(old === mentorKey(s) ? [['GET', old]] : [['GET', mentorKey(s)], ['GET', old]]);
  return a != null ? a : b;
}
const myKeyOf = (member, name) => k('dash:my:' + (member && member.id ? member.id : nameKey(name).replace(/\s/g, '-')));
async function menteesOf(s, members, officers) {
  const nk = nameKey(s.name);
  const out = new Map();
  members.forEach((m) => { if (m.mentor && nameKey(m.mentor) === nk) out.set(nameKey(m.name), { name: m.name, member: m, status: 'activ', goals: '' }); });
  const vpe = withSeeds('vpe', parseJson((await pipeline([['GET', k('dash:ws:vpe')]]))[0]), officers);
  (vpe.sec.mentorat || []).forEach((x) => {
    if (!x.f.mentee || nameKey(x.f.mentor) !== nk || x.f.status === 'încheiat') return;
    const key = nameKey(x.f.mentee);
    const prev = out.get(key);
    out.set(key, { name: prev ? prev.name : x.f.mentee, member: prev ? prev.member : members.find((m) => nameKey(m.name) === key) || null, status: x.f.status || 'activ', goals: x.f.obiective || '' });
  });
  return [...out.values()];
}
async function mentorView(s) {
  const { members, officers } = await roster();
  const list = await menteesOf(s, members, officers);
  const links = await readLinks();
  if (!list.length) return { mentees: [], plan: MENTOR_PLAN, links };
  const M = require('./members');
  const [all, ov, rawAgendas, [rawLog, rawSp, ...rest], edits] = await Promise.all([
    M.allMeetings().catch(() => []), M.clubOverview().catch(() => ({ members: [] })), M.allAgendas().catch(() => []),
    pipeline([['GET', mentorKey(s)], ['HGETALL', k('dash:speeches')]].concat(list.map((x) => ['GET', myKeyOf(x.member, x.name)]), list.map((x) => ['HGETALL', pwKeyOf(x.member, x.name)]))),
    speechEdits(),
  ]);
  const rawMy = rest.slice(0, list.length), rawPw = rest.slice(list.length);
  const agendas = editedAgendas(rawAgendas, edits);
  const log = parseJson(rawLog != null ? rawLog : await mentorRaw(s)) || {};
  const sp = [];
  for (let i = 0; Array.isArray(rawSp) && i < rawSp.length; i += 2) { const v = parseJson(rawSp[i + 1]); if (v) sp.push(v); }
  return {
    plan: MENTOR_PLAN, links,
    mentees: list.map((x, i) => {
      const key = nameKey(x.name);
      const r = x.member ? M.rolesFor(x.member, all) : { history: [], upcoming: [] };
      const o = ov.members.find((m) => nameKey(m.name) === key);
      const my = cleanMy(parseJson(rawMy[i]));
      const mine = log[key] || {};
      return {
        name: x.name, status: x.status, vpeGoals: x.goals,
        since: x.member ? x.member.memberSince || '' : '',
        pathways: o ? o.pathways : null, path: my.path, level: my.level,
        ref: pwRef(x.member, x.name), pw: PWP.build({ name: x.name, items: PWP.itemsOf(rawPw[i]), agendas, speeches: sp.concat(plannerSpeeches(rawAgendas, edits)), exp: o ? o.pathways : null, today: day() }),
        history: editedHistory(r.history.slice(0, 30), key, edits), upcoming: r.upcoming,
        speeches: sp.filter((v) => v.nk === key).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 20),
        goals: my.goals,
        notes: Array.isArray(mine.notes) ? mine.notes : [], next: mine.next || '', focus: mine.focus || '', plan: mine.plan || {},
      };
    }),
  };
}
async function mentorSave(req, res, s) {
  const b = parseBody(req);
  const { members, officers } = await roster();
  const list = await menteesOf(s, members, officers);
  const mentee = list.find((x) => nameKey(x.name) === nameKey(b.mentee));
  if (!mentee) return res.status(403).json({ error: 'Nu ești mentorul acestei persoane.' });
  const key = nameKey(mentee.name);
  if (b.goal) {
    // A goal the mentor proposes lands in the mentee's own goals ("Parcursul meu")
    const mk = myKeyOf(mentee.member, mentee.name);
    const my = cleanMy(parseJson((await pipeline([['GET', mk]]))[0]));
    my.goals.push({ id: id(), t: str(b.goal.t, 160), kind: b.goal.kind, due: b.goal.due, done: '', from: s.name });
    const clean = cleanMy(my);
    clean.goals[clean.goals.length - 1].from = s.name;
    await pipeline([['SET', mk, JSON.stringify(clean)]]);
    return res.status(200).json(await mentorView(s));
  }
  const raw = await mentorRaw(s);
  const log = parseJson(raw) || {};
  const cur = log[key] || { notes: [], plan: {} };
  if (b.next !== undefined) cur.next = isDate(b.next) ? b.next : '';
  if (b.focus !== undefined) cur.focus = text(b.focus, 1000);
  if (b.plan && typeof b.plan === 'object') {
    const plan = {};
    MENTOR_PLAN.forEach(([pk]) => { if (isDate(b.plan[pk])) plan[pk] = b.plan[pk]; });
    cur.plan = plan;
  }
  if (b.note) {
    const t = text(b.note.text, 2000);
    if (!t) return res.status(400).json({ error: 'Scrie notița.' });
    cur.notes = [{ id: id(), date: isDate(b.note.date) ? b.note.date : day(), kind: b.note.kind === 'întâlnire' ? 'întâlnire' : 'notă', text: t }].concat(cur.notes || []).slice(0, 200);
  }
  if (b.delNote) cur.notes = (cur.notes || []).filter((n) => n.id !== b.delNote);
  log[key] = cur;
  const oldKey = k('dash:mentor:' + mentorSlug(s.name));
  await pipeline([['SET', mentorKey(s), JSON.stringify(log)]].concat(oldKey !== mentorKey(s) ? [['DEL', oldKey]] : []));
  return res.status(200).json(await mentorView(s));
}
// The coming meetings where this member is the approved Toastmaster (in the agenda, not a request): they get the Agenda maker
async function tmDates(s) {
  try {
    const dates = nextMeetings(8), ags = await agendasFor(dates), mine = nameKey(s.name);
    return dates.filter((d, i) => { const t = ags[i] && ags[i].roles && ags[i].roles.tme; return !!t && nameKey(t) === mine; });
  } catch (e) { return []; }
}
async function menteeCount(s) {
  try { const { members, officers } = await roster(); return (await menteesOf(s, members, officers)).length; } catch (e) { return 0; }
}

// ── Diploma wording with AI ────────────────────────────────────────────────────────────────
async function diplomaAi(req, res, s) {
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'Lipsește ANTHROPIC_API_KEY în Vercel.' });
  if (await limited('ai:' + (s.id || 'x'), 20, 3600)) return res.status(429).json({ error: 'Ai cerut multe variante în ultima oră. Mai încearcă puțin mai târziu.' });
  const b = parseBody(req);
  const brief = text(b.brief, 600);
  const template = str(b.template, 30);
  const fields = b.fields && typeof b.fields === 'object' ? b.fields : {};
  const Anthropic = require('@anthropic-ai/sdk').default;
  const client = new Anthropic();
  const msg = await client.messages.create({
    model: 'claude-opus-5-5', max_tokens: 800,
    system: 'Scrii textul pentru diplome ale clubului Timișoara Toastmasters și alegi o paletă de culori. Ton cald și sobru, fără superlative goale, fără liniuțe lungi sau medii. Răspunzi DOAR cu JSON valid: {"title": "max 4 cuvinte", "subtitle": "max 8 cuvinte", "body": "1-2 propoziții, max 40 de cuvinte, la persoana a III-a despre destinatar", "palette": {"bg": "#hex", "ink": "#hex", "accent": "#hex", "accent2": "#hex"}, "ornament": "laurel|ribbon|stars|lines|none"}. Culorile trebuie să aibă contrast bun între ink și bg.',
    messages: [{ role: 'user', content: `Șablon: ${template}\nLimba: ${fields.lang === 'en' ? 'engleză' : 'română'}\nDestinatar: ${str(fields.recipient, 80)}\nMotiv: ${str(fields.reason, 160)}\nCerința: ${brief || 'o diplomă elegantă'}` }],
  });
  const raw = (msg.content.find((c) => c.type === 'text') || {}).text || '';
  const json = parseJson((raw.match(/\{[\s\S]*\}/) || [''])[0]);
  if (!json) return res.status(502).json({ error: 'Nu am primit o variantă validă. Mai încearcă o dată.' });
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : d);
  const p = json.palette || {};
  return res.status(200).json({
    title: str(json.title, 60), subtitle: str(json.subtitle, 100), body: text(json.body, 400).replace(/[–—]/g, ','),
    palette: { bg: hex(p.bg, '#fbf8ef'), ink: hex(p.ink, '#002d47'), accent: hex(p.accent, '#772432'), accent2: hex(p.accent2, '#c9a227') },
    ornament: ['laurel', 'ribbon', 'stars', 'lines', 'none'].includes(json.ornament) ? json.ornament : 'laurel',
  });
}

// Members' own photos: slug -> version (for cache busting)
async function photoVersions() {
  const [h] = await pipeline([['HGETALL', k('dash:photos')]]);
  const out = {};
  for (let i = 0; Array.isArray(h) && i < h.length; i += 2) out[h[i]] = h[i + 1];
  return out;
}

// Own profile photos live in Cloudinary as mytoast/membri/<slug>-<12 hex> (the random part keeps the address
// unguessable). Redis keeps only "<version>/<public_id>" in the dash:photos hash; older photos, saved whole in
// Redis (dash:photo:<slug>, a data URL), move to Cloudinary the first time someone views them.
const PHOTO_DIR = (ENV === 'production' ? '' : ENV + '/') + 'mytoast/membri';
const photoIdOk = (n, id) => typeof id === 'string' && id.startsWith(PHOTO_DIR + '/' + n + '-') && /^[a-f0-9]{12}$/.test(id.slice(PHOTO_DIR.length + n.length + 2));
const newPhotoId = (n) => PHOTO_DIR + '/' + n + '-' + require('crypto').randomBytes(6).toString('hex');
// Cloudinary signs every parameter but file, api_key, resource_type and cloud_name, sorted by name
const cloudSign = (params, secret) => sha1(Object.keys(params).filter((x) => !['file', 'api_key', 'resource_type', 'cloud_name'].includes(x)).sort().map((x) => x + '=' + params[x]).join('&') + secret);
async function cloudCall(op, params) {
  const credentials = cloudinaryCredentials();
  if (!credentials) throw Object.assign(new Error('Pozele de profil nu pot fi salvate acum (lipsesc cheile Cloudinary în Vercel).'), { statusCode: 503 });
  const signed = Object.assign({}, params, { timestamp: Math.floor(Date.now() / 1000) });
  const body = new URLSearchParams(Object.assign({}, signed, { api_key: credentials.key, signature: cloudSign(signed, credentials.secret) }));
  const r = await fetch('https://api.cloudinary.com/v1_1/' + CLOUDINARY_CLOUD + '/image/' + op, { method: 'POST', body });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error('Cloudinary: ' + String((j && j.error && j.error.message) || r.status).slice(0, 160));
  return j;
}
// The old photo leaves Cloudinary when a member changes or removes theirs; a failure only leaves a stray file
const photoDestroy = (value) => {
  const id = /^\d+\/(.+)$/.exec(value || '');
  return id ? cloudCall('destroy', { public_id: id[1], invalidate: 'true' }).catch((e) => console.error('photo destroy:', e.message)) : Promise.resolve();
};
// A photo still stored in Redis goes to Cloudinary; returns the new hash value, or '' when it could not move
async function photoMigrate(n, dataUrl) {
  if (!cloudinaryCredentials()) return '';
  try {
    const j = await cloudCall('upload', { file: dataUrl, public_id: newPhotoId(n) });
    const value = j.version + '/' + j.public_id;
    await pipeline([['HSET', k('dash:photos'), n, value], ['DEL', k('dash:photo:' + n)]]);
    return value;
  } catch (e) {
    console.error('photo migrate:', e.message);
    return '';
  }
}

// A member's card for anyone signed in: only what the club already shares about them (mentors are in
// Parcursul meu). Birthday and membership date only for officers or the member. No emails, dues or notes.
// What Toasty may tell about members (api/_lib/mytoast-toasty.js): the member's card, with the rights of whoever
// asks, minus what has no place in a chat sent to the AI provider (birthday, Member ID, edit id).
function toastyMembers(s) {
  const title = (pos) => (pos && ROLES_TITLE(pos)) || '';
  return {
    async find(name) {
      const words = nameKey(name).split(' ').filter(Boolean);
      if (!words.length) return { gasiti: [] };
      const { members } = await require('./members').clubOverview();
      const parts = (m) => nameKey(m.name).split(/[\s-]+/);
      const hit = (m, all) => words[all ? 'every' : 'some']((w) => w.split('-').every((x) => parts(m).some((p) => p.startsWith(x))));
      const exact = members.filter((m) => hit(m, true));
      if (!exact.length) return { gasiti: [], nume_apropiate: members.filter((m) => hit(m, false)).slice(0, 5).map((m) => m.name) };
      if (exact.length > 4) return { prea_multi: exact.slice(0, 30).map((m) => m.name) };
      const cards = await Promise.all(exact.map((m) => personCard(m.name, s)));
      return { gasiti: cards.map((c) => ({
        nume: c.name, functie: title(c.pos) || 'membru', membru_din: c.memberSince || undefined, mentor: c.mentor || 'fără mentor', mentees: c.mentees,
        pathways: c.paths.map((p) => ({ path: p.name, niveluri_finalizate: p.level, in_lucru: p.current })),
        roluri: c.roles, discursuri: c.speeches, ultimul_rol: c.lastRole || undefined, urmatorul_rol: c.nextRole || undefined,
      })) };
    },
    async list() {
      const [{ members }, { officers }] = await Promise.all([require('./members').clubOverview(), roster()]);
      return { total: members.length, membri: members.map((m) => {
        const p = (m.pathways && m.pathways.paths) || [], cur = p.find((x) => x.current) || p[0];
        return { nume: m.name, functie: title(Object.keys(officers).find((kk) => officers[kk] && nameKey(officers[kk]) === nameKey(m.name))) || undefined, mentor: m.mentor || undefined, path: cur ? cur.name : undefined };
      }) };
    },
  };
}
const ROLES_TITLE = (pos) => { const d = require('../dashboard-roles').D[pos]; return d ? d.t.replace(/^MyToast /, '') : ''; };
async function personCard(name, s) {
  const key = nameKey(name);
  if (!key) return null;
  const [ov, { officers, members: ros }] = await Promise.all([require('./members').clubOverview(), roster()]);
  const m = ov.members.find((x) => nameKey(x.name) === key);
  const pos = Object.keys(officers).find((kk) => officers[kk] && nameKey(officers[kk]) === key) || '';
  if (!m) return { name, found: false, pos };
  const paths = ((m.pathways && m.pathways.paths) || []).map((x) => ({ name: x.name, level: x.completed || 0, current: !!x.current }));
  const own = seesPersonal(s, m);
  return {
    name: m.name, found: true, pos, position: m.position || '', memberSince: own ? m.memberSince || '' : '', birthday: own ? m.birthday || '' : '',
    mentor: m.mentor || '', mentees: ov.members.filter((x) => x.mentor && nameKey(x.mentor) === key).map((x) => x.name),
    paths, roles: m.roles, speeches: m.speeches, lastRole: m.lastRole || '', nextRole: m.nextRole || '',
    customerId: idFor(s, officers, ros.find((x) => x.id === m.id)),
    editId: canManageMembers(s, officers) ? m.id : '',   // admin and VPM edit the profile from the card
  };
}

// The "Club" page: the club's details (the daily DCP sync keeps the Toastmasters ones current), the
// officers, and every member with what the profile card shows anyway. No emails, phones or payments.
const CLUB_DETAILS = {
  name: 'Timișoara Toastmasters', number: '01269633', region: '10', district: '231', division: 'F', area: '01', chartered: '2008-12-16',
  meets: 'Miercuri, 19:30', place: 'ASIROM, etajul 8', address: 'Piața Consiliul Europei nr. 1, Timișoara', map: 'https://maps.app.goo.gl/JHUJxbN5vdxw7eyS7',
  links: [['Site', 'https://timisoaratoastmasters.ro'], ['Facebook', 'https://www.facebook.com/timisoara.toastmasters'], ['Instagram', 'https://www.instagram.com/timisoaratoastmasters'],
    ['LinkedIn', 'https://www.linkedin.com/company/toastmasters-timisoara'], ['Raportul DCP', 'https://dashboards.toastmasters.org/ClubReport.aspx?id=1269633']],
};
const CLOUDINARY_CLOUD = 'dnxcej0q5';   // the gallery's Cloudinary account (public)
const sha1 = (x) => require('crypto').createHash('sha1').update(x).digest('hex');
async function clubPage(s) {
  const [ov, { officers, members: ros }, dcp] = await Promise.all([require('./members').clubOverview(), roster(), DCP.read().catch(() => null)]);
  const posOf = {};
  Object.keys(officers).forEach((kk) => { if (officers[kk]) posOf[nameKey(officers[kk])] = kk; });
  const info = Object.assign({}, CLUB_DETAILS);
  if (dcp && dcp.info) Object.keys(dcp.info).forEach((kk) => { if (dcp.info[kk]) info[kk] = dcp.info[kk]; });
  const members = ov.members.map((m) => {
    const ps = (m.pathways && m.pathways.paths) || [], cur = ps.find((x) => x.current && x.completed < 5) || ps.find((x) => x.completed < 5) || ps[0];
    return { name: m.name, pos: posOf[nameKey(m.name)] || '', memberSince: seesPersonal(s, m) ? m.memberSince || '' : '', mentor: m.mentor || '',
      path: cur ? { name: cur.name, level: cur.completed || 0 } : null, roles: m.roles || 0, speeches: m.speeches || 0,
      customerId: idFor(s, officers, ros.find((x) => x.id === m.id)) };
  }).sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  return { info, officers, members, personal: isOfficer(s),
    dcp: dcp ? { met: dcp.met, base: dcp.base, toDate: dcp.toDate, net: dcp.net, at: dcp.at } : null };
}

async function meetingStatistics() {
  const [storedEntries, storedNotes] = await pipeline([
    ['HGETALL', k('dash:meeting-statistics:entries')],
    ['HGETALL', k('dash:meeting-statistics:notes')],
  ]);
  const entries = Object.fromEntries(MEETING_STATS_SEED.entries.map((entry) => [entry.date, entry]));
  for (let i = 0; Array.isArray(storedEntries) && i < storedEntries.length; i += 2) {
    const stored = parseJson(storedEntries[i + 1]);
    const cleaned = cleanStatsEntry(stored);
    const date = storedEntries[i];
    if (validStatsDate(date) && cleaned.entry && cleaned.entry.date === date) {
      entries[date] = restoreSeededSpeechCounts(cleaned.entry, entries[date]);
    }
  }
  const monthlyNotes = Object.assign({}, MEETING_STATS_SEED.monthlyNotes);
  for (let i = 0; Array.isArray(storedNotes) && i < storedNotes.length; i += 2) {
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(storedNotes[i])) monthlyNotes[storedNotes[i]] = String(storedNotes[i + 1] || '').slice(0, 1200);
  }
  const list = Object.values(entries).sort((a, b) => a.date.localeCompare(b.date));
  return { entries: list, months: monthlySummaries(list, monthlyNotes) };
}

// ── Router ─────────────────────────────────────────────────────────────────────────────────
module.exports = async function handler(req, res) {
  require('./_lib/spelling').wrapJson(res);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const action = String(req.query.action || '');
  try {
    if (action === 'dev' && req.method === 'GET') return devLogin(req, res);
    // Daily DCP sync (vercel.json crons); the cron sends "Authorization: Bearer CRON_SECRET"
    if (action === 'dcp-sync' && req.method === 'GET') {
      const cs = process.env.CRON_SECRET;
      if (!cs || !safeEqual(String(req.headers.authorization || ''), 'Bearer ' + cs)) return res.status(401).json({ error: 'Neautorizat.' });
      const r = await DCP.sync(withSeeds, (await roster()).officers);
      return res.status(200).json({ ok: true, met: r.met, toDate: r.toDate });
    }
    // Event emails (vercel.json crons): two days before, the invited who have not answered; the day before, those coming
    if (action === 'event-reminders' && req.method === 'GET') {
      const cs = process.env.CRON_SECRET;
      if (!cs || !safeEqual(String(req.headers.authorization || ''), 'Bearer ' + cs)) return res.status(401).json({ error: 'Neautorizat.' });
      if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată.' });
      const [[raw], { members, officers }] = await Promise.all([pipeline([['GET', k('dash:events')]]), roster()]);
      const all = await RSVP.due(withPlan(parseJson(raw)), members, officers, day());
      // the board meeting preparation emails ride along; a failure there never stops the event emails
      try { all.push(...(await prepMails(members, officers, day()))); } catch (e) { console.error('prep mails:', e); }
      // each email once, even if the cron runs twice
      const firsts = all.length ? await pipeline(all.map((x) => ['SET', k(x.key), Date.now(), 'NX', 'EX', 10 * 86400])) : [];
      const send = all.filter((x, i) => firsts[i] === 'OK');
      const ok = send.length ? await sendBatch(send.map((x) => x.msg)) : true;
      if (!ok) await pipeline(send.map((x) => ['DEL', k(x.key)]));
      // The club's greetings (birthdays of the day, Christmas morning), in their own batch (live site only, so the test site never mails the club twice)
      let greeted = 0;
      try {
        const G = require('./_lib/greetings');
        const due = ENV === 'production' ? G.birthdaysDue(members, day()).concat(G.christmasDue(members, day())) : [];
        const mine = due.length ? await pipeline(due.map((x) => ['SET', k(x.key), Date.now(), 'NX', 'EX', 40 * 86400])) : [];
        const go = due.filter((x, i) => mine[i] === 'OK');
        if (go.length) {
          if (await sendBatch(go.map((x) => x.msg))) greeted = go.length;
          else await pipeline(go.map((x) => ['DEL', k(x.key)]));
        }
      } catch (e) { console.error('greeting mails:', e); }
      return res.status(ok ? 200 : 502).json({ ok, greeted, sent: ok ? send.length : 0, ask: send.filter((x) => x.kind === 'ask').length });
    }
    // The answer links in those emails: the page asks to confirm (mail scanners open links), the POST saves it
    if (action === 'rsvp-mail') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      const t = RSVP.readToken(req.query.t, day());
      const e = t && configured() ? await findEvent(t.e) : null;
      if (!e) return res.status(410).send(RSVP.page('Link expirat', '<h1>Linkul nu mai e valabil</h1><p>Evenimentul a trecut sau nu mai există. Răspunsurile se dau și din MyToast.</p><a class="b" href="/mytoast#calendar">Deschide MyToast</a>'));
      const label = RSVP.ST_LABEL[t.s];
      if (req.method === 'GET') {
        return res.status(200).send(RSVP.page(e.title, `<h1>${RSVP.hEsc(e.title)}</h1><p>${RSVP.hEsc(RSVP.when(e))}${e.place ? '<br>' + RSVP.placeHtml(e) : ''}</p>` +
          `<form method="post"><button type="submit">Confirm: ${RSVP.hEsc(label)}</button></form><a class="b g" href="/mytoast#calendar">Alt răspuns în MyToast</a>`));
      }
      if (req.method !== 'POST') return res.status(405).send('');
      const { members } = await roster();
      const m = members.find((x) => x.id === t.m);
      if (!m) return res.status(410).send(RSVP.page('Link expirat', '<h1>Nu te mai găsim în lista clubului</h1><a class="b" href="/mytoast">Deschide MyToast</a>'));
      const old = (await RSVP.readOne(e.id))[m.id];
      await RSVP.write(e.id, m.id, { name: m.name, st: t.s, guests: old ? old.guests || [] : [], at: Date.now() });
      return res.status(200).send(RSVP.page('Mulțumim', `<h1>Mulțumim, ${RSVP.hEsc(String(m.name).split(' ')[0])}!</h1><p>Răspunsul tău la „${RSVP.hEsc(e.title)}”: <b>${RSVP.hEsc(label)}</b>.</p>` +
        `<a class="b" href="/mytoast#calendar">Vezi evenimentul în MyToast</a>`));
    }
    if (action === 'seed' && req.method === 'GET') return await seedRoster(req, res);
    if (action === 'sheet-push' && req.method === 'POST') return configured() ? await sheetPush(req, res) : res.status(503).json({ error: 'fără bază de date' });
    if (req.method === 'POST' && !sameOrigin(req)) return res.status(403).json({ error: 'Cerere respinsă.' });
    if (action === 'code' && req.method === 'POST') return await requestCode(req, res);
    if (action === 'verify' && req.method === 'POST') return await verifyCode(req, res);
    if (action === 'logout' && req.method === 'POST') {
      const out = readSession(req);
      if (out && out.sid && configured()) await pipeline([['HDEL', devKey(out.id), out.sid]]);
      clearCookies(res);
      return res.status(200).json({ ok: true });
    }

    let s = readSession(req);
    if (!s) return res.status(401).json({ error: 'Nu ești logat.' });
    if (!(await deviceAlive(s))) {
      clearCookies(res);
      return res.status(401).json({ error: 'Ai fost deconectat de pe acest dispozitiv. Intră din nou.' });
    }
    let sessionRoster = null, roleChanged = false;
    if (s.role === 'admin' && s.id !== CLUB_ID && s.via !== 'password' && s.via !== 'dev' && configured()) {
      sessionRoster = await roster();
      const member = sessionRoster.members.find((m) => m.id === s.id);
      if (!member) return res.status(401).json({ error: 'Sesiunea nu mai este validă. Intră din nou.' });
      const currentRole = roleOf(member, sessionRoster.officers);
      if (currentRole !== s.role) {
        s = Object.assign({}, s, { role: currentRole });
        roleChanged = true;
      }
    }
    if (/^devices?(-out|-all)?$|^device-out$/.test(action)) return configured() ? await devicesApi(action, s, req, res) : res.status(503).json({ error: 'fără bază de date' });
    if (/^blog(-get|-save|-delete|-img|-render)?$/.test(action)) return await blogApi(action, s, sessionRoster, req, res);
    if (action === 'me') {
      const ro = configured() ? (sessionRoster || await roster()) : null;
      const officers = ro ? ro.officers : DEFAULT_OFFICERS;
      let people;
      if (s.role === 'admin' && ro) {
        const { members } = ro;
        people = members.filter((m) => m.id && m.name).map((m) => ({ id: m.id, name: m.name, role: roleOf(m, officers), pos: posOf(m, officers) }))
          .sort((a, b) => a.name.localeCompare(b.name, 'ro'));
      }
      // Refresh admin cookies from the current allowlists, including for sessions established before a policy change.
      const member = ro && s.id ? ro.members.find((x) => x.id === s.id) : null;
      const siteAdmin = (s.id === CLUB_ID && CLUB_EMAILS.some(isSiteAdminEmail)) || isSiteAdmin(member);
      const blog = (s.id === CLUB_ID && CLUB_EMAILS.some(isBlogEmail)) || isBlogAdmin(member);
      const board = siteAdmin || s.via === 'password' || (s.via === 'dev' && !!s.board);
      // Cookies from before devices existed: listed now, with 90 days from today
      if (!s.sid && s.id && (!s.via || s.via === 'club') && configured()) {
        const exp = Date.now() + SESSION_DAYS * 86400000;
        s = Object.assign({}, s, { sid: await addDevice(req, s.id, exp), exp });
        roleChanged = true;
      }
      if (roleChanged) setSession(res, s, board, blog);
      else if (siteAdmin && !isBoard(req)) setSession(res, Object.assign({}, s, { board: true }), true, blog);
      else if (blog) res.setHeader('Set-Cookie', blogCookie());
      // my own birthday (its date this year), on the day and for two weeks after it
      const bday = member && /^\d{2}\.\d{2}$/.test(member.birthday || '') ? Array.from({ length: 15 }, (_, i) => day(i)).find((d) => d.slice(8, 10) + '.' + d.slice(5, 7) === member.birthday) : undefined;
      return res.status(200).json({ name: s.name, bday, role: s.role, via: s.via || 'email', devices: !!s.sid, env: ENV, board, blog: blog || (ENV !== 'production' && s.role === 'admin'), pos: posOf(s, officers), officers: s.role === 'admin' ? officers : undefined, people, mentees: configured() ? await menteeCount(s) : 0, encrypted: s.role === 'admin' ? require('./_lib/store').encOn() : undefined, tmDates: configured() ? await tmDates(s) : [], photos: configured() ? await photoVersions() : {} });
    }
    if (action === 'reminder-preview' && req.method === 'GET') {
      if (s.role !== 'admin') return res.status(403).json({ error: 'Doar pentru admin.' });
      const [w, m] = await Promise.all([reminderPlan('weekly'), reminderPlan('monthly')]);
      const view = (p) => ({ sends: p.events.length > 0, events: p.events, recipients: p.to.length, subject: p.subject, text: p.text });
      return res.status(200).json({ weekly: view(w), monthly: view(m) });
    }
    if (action === 'devlink' && req.method === 'GET') {
      if (s.role !== 'admin') return res.status(403).json({ error: 'Doar pentru admin.' });
      if (ENV === 'production') return res.status(404).json({ error: 'Linkul de dev nu există în producție.' });
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      return res.status(200).json({ url: `https://${host}/api/dash?action=dev&t=${devToken()}`, fixed: !!process.env.DEV_ACCESS_TOKEN });
    }
    if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată.' });
    await refreshNoMeeting();

    // Admin testing: "Vezi ca" sends X-View-As (a position like "treas", "membru", or "m:<member id>" for one
    // specific person). Every action below then runs with exactly that person's rights, name and own data
    // ("Parcursul meu", roles, profile), so the admin sees and saves what they would.
    const as = String(req.headers['x-view-as'] || '');
    if (s.role === 'admin' && as) {
      if (as === 'membru') s = { id: s.id, name: s.name, role: 'membru', via: 'test', real: s.name };
      else if (/^m:[\w-]{1,80}$/.test(as)) {
        const { members, officers } = await roster();
        const m = members.find((x) => x.id === as.slice(2));
        if (m) s = { id: m.id, name: m.name, role: roleOf(m, officers), via: 'test', real: s.name };
      }
      else if (ROLES.POS.includes(as)) {
        const { officers } = await roster();
        if (officers[as]) s = { id: 'test-' + as, name: officers[as], role: 'ofiter', via: 'test', real: s.name, pos: as };
      }
    }

    // Administrare site (the site admins, never while viewing as someone else): announcement, Wednesdays without a
    // meeting, gallery; the public site reads them through /site.js and /api/site
    if (/^site-/.test(action)) {
      if (!(await isSiteAdminSession(s))) return res.status(403).json({ error: 'Doar administratorii site-ului.' });
      if (action === 'site-admin' && req.method === 'GET') {
        const [config, gallery] = await Promise.all([SITE.readConfig(), SITE.readGallery()]);
        return res.status(200).json({ config, gallery, upload: !!cloudinaryCredentials(), cloud: CLOUDINARY_CLOUD });
      }
      if (action === 'site-config-save' && req.method === 'POST') {
        const config = await SITE.saveConfig(parseBody(req).config);
        NO_MEETING = config.noMeeting; noMeetingAt = Date.now();
        return res.status(200).json({ ok: true, config });
      }
      if (action === 'site-gallery-save' && req.method === 'POST') {
        const gallery = await SITE.saveGallery(parseBody(req).gallery);
        return res.status(200).json({ ok: true, gallery });
      }
      if (action === 'site-gallery-sync' && req.method === 'POST') {
        let ids;
        try { ids = await imagesInFolder('socializari'); } catch (e) {
          console.error('site gallery Cloudinary sync:', e);
          return res.status(e.statusCode || 502).json({ error: String(e.message || e).slice(0, 240) });
        }
        const gallery = await SITE.readGallery(), photos = gallery.socializare || [];
        const have = new Set(photos.map((p) => p.src));
        const added = ids.filter((id) => !have.has(id)).map((src) => ({ src, caption: '' }));
        const saved = added.length ? await SITE.saveGallery(Object.assign({}, gallery, { socializare: photos.concat(added) })) : gallery;
        return res.status(200).json({ ok: true, gallery: saved, found: ids.length, added: added.length });
      }
      // A signed Cloudinary upload (the browser sends the photo straight to Cloudinary); needs the account's API key
      if (action === 'site-upload-sign' && req.method === 'POST') {
        const credentials = cloudinaryCredentials();
        if (!credentials) return res.status(503).json({ error: 'Încărcarea nu e configurată (lipsesc CLOUDINARY_API_KEY și CLOUDINARY_API_SECRET sau CLOUDINARY_URL în Vercel).' });
        const timestamp = Math.floor(Date.now() / 1000), folder = 'site';
        const signature = sha1('folder=' + folder + '&timestamp=' + timestamp + credentials.secret);
        return res.status(200).json({ url: 'https://api.cloudinary.com/v1_1/' + CLOUDINARY_CLOUD + '/image/upload', api_key: credentials.key, timestamp, folder, signature });
      }
      return res.status(400).json({ error: 'Acțiune necunoscută.' });
    }

    if (action === 'home' && req.method === 'GET') return res.status(200).json(await home(s));
    if (action === 'notif' && req.method === 'GET') return res.status(200).json(await notifications(s));
    // Toasty in MyToast: how to use the platform, for this member (api/_lib/mytoast-toasty.js, content/mytoast-guide.md)
    if (action === 'toasty' && req.method === 'POST') {
      if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'Toasty nu e configurat (lipsește ANTHROPIC_API_KEY).' });
      const who = s.id || nameKey(s.name).replace(/\s/g, '-') || 'x';
      if (await limited('toasty:h:' + who, 40, 3600) || await limited('toasty:d:' + who, 150, 86400)) return res.status(429).json({ error: 'Ai pus multe întrebări. Mai încearcă puțin mai târziu.' });
      const ro = configured() ? (sessionRoster || await roster()) : null;
      const b = parseBody(req);
      const r = await require('./_lib/mytoast-toasty').ask(b.messages, { name: s.name, role: s.role, pos: posOf(s, ro ? ro.officers : DEFAULT_OFFICERS), page: str(b.page, 40), lang: b.lang === 'en' ? 'en' : 'ro', board: isBoard(req), members: ro ? toastyMembers(s) : null });
      if (r.error) return res.status(r.status).json({ error: r.error });
      return res.status(200).json({ reply: r.reply });
    }
    if (action === 'notif-hide' && req.method === 'POST') {
      const ids = (Array.isArray(parseBody(req).ids) ? parseBody(req).ids : []).map((x) => str(x, 120)).filter(Boolean).slice(0, 100);
      if (s.via === 'test' || !ids.length) return res.status(200).json({ ok: true });   // viewing as someone else: nothing is saved
      // keep only what can still show (the current items), so the list stays short
      const cur = await notifications(s, true), live = new Set(cur.todo.concat(cur.news).map((x) => x.id));
      const [raw] = await pipeline([['HGET', k('dash:nthide'), s.id || nameKey(s.name)]]);
      const keep = (Array.isArray(parseJson(raw)) ? parseJson(raw) : []).filter((x) => live.has(x));
      const next = [...new Set(keep.concat(ids))].slice(-300);
      await pipeline([['HSET', k('dash:nthide'), s.id || nameKey(s.name), JSON.stringify(next)]]);
      return res.status(200).json({ ok: true });
    }
    if (action === 'notif-seen' && req.method === 'POST') {
      // an admin viewing MyToast as someone else does not mark that person's news as seen
      if (s.via !== 'test') await pipeline([['HSET', k('dash:seen'), s.id || nameKey(s.name), String(Date.now())]]);
      return res.status(200).json({ ok: true });
    }
    if (action === 'meetings' && req.method === 'GET') return res.status(200).json({ meetings: await meetings(s), me: s.name });
    // Each speaker's path and level, to fill the speech form (asked when the form opens)
    if (action === 'speaker-paths' && req.method === 'GET') return res.status(200).json({ paths: await require('./members').speakerPaths() });
    if (action === 'club' && req.method === 'GET') return res.status(200).json(await clubPage(s));
    if (action === 'person' && req.method === 'GET') {
      const name = str(String(req.query.name || ''), 80);
      if (!name) return res.status(400).json({ error: 'Lipsește numele.' });
      return res.status(200).json(configured() ? await personCard(name, s) : { name, found: false });
    }
    if (action === 'statistics' && req.method === 'GET') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Statisticile ședințelor sunt doar pentru board.' });
      return res.status(200).json(await meetingStatistics());
    }
    if (action === 'statistics-draft' && req.method === 'GET') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar pentru ofițeri.' });
      const date = String(req.query.date || '');
      if (!isDate(date)) return res.status(400).json({ error: 'Dată invalidă.' });
      return res.status(200).json(await statisticsDraft(date));
    }
    if (action === 'statistics-save' && req.method === 'POST') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar ofițerii pot modifica statisticile.' });
      const { entry, error } = cleanStatsEntry(parseBody(req).entry);
      if (!entry) return res.status(400).json({ error });
      await pipeline([['HSET', k('dash:meeting-statistics:entries'), entry.date, JSON.stringify(entry)]]);
      return res.status(200).json(await meetingStatistics());
    }
    if (action === 'statistics-note' && req.method === 'POST') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar ofițerii pot modifica observațiile.' });
      const body = parseBody(req);
      const month = body.month;
      if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return res.status(400).json({ error: 'Luna nu este validă.' });
      const observation = typeof body.observation === 'string' ? body.observation.trim().slice(0, 1200) : '';
      await pipeline([['HSET', k('dash:meeting-statistics:notes'), month, observation]]);
      return res.status(200).json(await meetingStatistics());
    }
    if (action === 'signup' && req.method === 'POST') return await signup(req, res, s, true);
    if (action === 'unsign' && req.method === 'POST') return await signup(req, res, s, false);
    if (action === 'assign' && req.method === 'POST') return await assignRole(req, res, s);
    if (action === 'slot-speech' && req.method === 'POST') return await slotSpeech(req, res, s);
    if ((action === 'signup-review' || action === 'signup-review-all') && req.method === 'POST') return await reviewSignups(req, res, s, action === 'signup-review-all');

    // "Adaugă în calendar": one event (id) or one Wednesday meeting (meet) as an .ics file
    if (action === 'ics' && req.method === 'GET') {
      const ICS = require('./_lib/ics');
      let ev = null;
      const meet = String(req.query.meet || '');
      if (/^\d{4}-\d{2}-\d{2}$/.test(meet) && new Date(meet + 'T12:00:00Z').getUTCDay() === 3) {
        const d = new Date(meet + 'T12:00:00Z'), last = new Date(d.getTime() + 7 * 86400000).getUTCMonth() !== d.getUTCMonth();
        ev = { uid: 'sedinta-' + meet, title: 'Ședință Timișoara Toastmasters' + (last ? ' (în engleză)' : ''), date: meet, time: '19:30', minutes: 90,
          place: 'Clădirea ASIROM, etajul 8, Piața Consiliul Europei nr. 1, Timișoara', desc: 'Ședința săptămânală a clubului. Rolurile: https://timisoaratoastmasters.ro/mytoast#roluri', url: 'https://timisoaratoastmasters.ro/mytoast#roluri' };
      } else {
        const [raw] = configured() ? await pipeline([['GET', k('dash:events')]]) : [null];
        const e = eventsFor(parseJson(raw), s).find((x) => x.id === String(req.query.id || ''));
        if (e) {
          ev = { uid: 'eveniment-' + e.id, title: e.title, date: e.date, end: e.end || '', time: e.time || '', endTime: e.endTime || '', minutes: 120, place: e.place || '',
            desc: [e.desc, e.link].filter(Boolean).join('\n\n'), url: /^https:\/\/[^\s]+$/.test(e.link || '') ? e.link : '' };
        }
      }
      if (!ev) return res.status(404).json({ error: 'Evenimentul nu mai există.' });
      const name = (ev.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'eveniment').slice(0, 60);
      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader('Content-Disposition', 'inline; filename="' + name + '.ics"');
      return res.status(200).send(ICS.build(ev));
    }
    if (action === 'events' && req.method === 'GET') {
      const [raw] = await pipeline([['GET', k('dash:events')]]);
      return res.status(200).json({ events: await eventsWithRsvp(parseJson(raw), s) });
    }
    if (/^rsvp(-save|-guest|-test)?$/.test(action)) {
      const body = req.method === 'POST' ? parseBody(req) : {};
      const e = await findEvent(str(req.method === 'POST' ? body.id : req.query.id, 20), s);
      if (!e) return res.status(404).json({ error: 'Evenimentul nu mai există.' });
      const off = isOfficer(s);
      const reply = async () => { const entries = await RSVP.readOne(e.id); return { id: e.id, list: RSVP.detail(entries, s, off), rsvp: RSVP.summary(entries, s, off), open: lastDay(e) >= day() }; };
      if (action === 'rsvp' && req.method === 'GET') return res.status(200).json(await reply());
      if (req.method !== 'POST') return res.status(405).json({ error: 'Metodă greșită.' });
      if (lastDay(e) < day()) return res.status(400).json({ error: 'Evenimentul a trecut.' });
      if (action === 'rsvp-save') {
        if (!RSVP.ST.includes(body.st)) return res.status(400).json({ error: 'Alege Vin, Sunt interesat(ă) sau Nu ajung.' });
        if (!s.id || !s.name) return res.status(400).json({ error: 'Sesiune fără nume.' });
        const old = (await RSVP.readOne(e.id))[s.id];
        const guests = body.st === 'nu' ? [] : RSVP.cleanGuests(body.guests !== undefined ? body.guests : (old && old.guests) || [], old && old.guests, off, s.name);
        await RSVP.write(e.id, s.id, { name: s.name, st: body.st, guests, at: Date.now() });
        const before = new Set(((old && old.guests) || []).map((g) => RSVP.nameKey(g.name)));
        const fresh = guests.filter((g) => g.st === 'cerut' && !before.has(RSVP.nameKey(g.name)));
        if (fresh.length) await guestRequestMail(e, s.name, fresh);
        return res.status(200).json(await reply());
      }
      // The email exactly as the daily job sends it, with working answer links, to one member, now
      if (action === 'rsvp-test') {
        if (!off) return res.status(403).json({ error: 'Doar ofițerii.' });
        const { members } = await roster();
        const want = str(body.member, 80);
        const m = members.find((x) => x.id === want) || members.find((x) => nameKey(x.name) === nameKey(want));
        if (!m) return res.status(404).json({ error: 'Nu găsim membrul în lista clubului.' });
        if (!(m.emails || []).length) return res.status(400).json({ error: m.name + ' nu are email în lista clubului.' });
        const kind = body.kind === 'remind' ? 'remind' : 'ask';
        const msg = RSVP.mail(e, m, kind, (await RSVP.readOne(e.id))[m.id]);
        const sentOk = await sendMail(Object.assign({}, msg, { subject: '[TEST] ' + msg.subject }));
        return sentOk ? res.status(200).json({ ok: true, to: m.name })
          : res.status(502).json({ error: process.env.RESEND_API_KEY ? 'Resend a refuzat mailul (vezi logurile).' : 'RESEND_API_KEY lipsește.' });
      }
      if (action === 'rsvp-guest') {
        if (!off) return res.status(403).json({ error: 'Invitații îi aprobă ofițerii.' });
        if (!['aprobat', 'respins'].includes(body.st)) return res.status(400).json({ error: 'Răspuns greșit.' });
        const entries = await RSVP.readOne(e.id), mid = str(body.member, 80), entry = entries[mid];
        const g = entry && (entry.guests || []).find((x) => RSVP.nameKey(x.name) === RSVP.nameKey(body.guest));
        if (!g) return res.status(404).json({ error: 'Invitatul nu mai e pe listă.' });
        g.st = body.st; g.by = s.name;
        await RSVP.write(e.id, mid, entry);
        return res.status(200).json(await reply());
      }
    }
    if (action === 'place-search' && req.method === 'GET') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar ofițerii pot modifica calendarul.' });
      const q = str(req.query.q, 100);
      if (q.length < 3) return res.status(200).json({ places: [] });
      if (await limited('places:' + (s.id || pseudo(nameKey(s.name).replace(/\s/g, '-'))), 300, 3600)) return res.status(429).json({ error: 'Prea multe căutări. Mai încearcă peste o oră.' });
      return res.status(200).json(await placeSearch(q));
    }
    if ((action === 'event-save' || action === 'event-delete') && req.method === 'POST') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar ofițerii pot modifica calendarul.' });
      const [raw] = await pipeline([['GET', k('dash:events')]]);
      let list = parseJson(raw) || [];
      const body = parseBody(req);
      if (action === 'event-save') {
        const e = cleanEvent(body.event);
        if (!e) return res.status(400).json({ error: 'Evenimentul are nevoie de o dată.' });
        const before = list.find((x) => x.id === e.id);
        e.at = (before && before.at) || Date.now();   // when it was added, for the Notificări
        list = list.filter((x) => x.id !== e.id).concat(e).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-300);
      } else {
        const gone = str(body.id, 20), planned = SEED.find((x) => x.id === gone);
        // A planned event (from the club's plan in the code) stays deleted through a marker
        list = list.filter((x) => x.id !== gone).concat(planned ? [{ id: gone, date: planned.date, hidden: true }] : []);
      }
      await pipeline([['SET', k('dash:events'), JSON.stringify(list)]]);
      return res.status(200).json({ events: await eventsWithRsvp(list, s) });
    }

    if (action === 'board' || action === 'board-save') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Board-ul e pentru ofițeri.' });
      const [raw] = await pipeline([['GET', k('dash:board')]]);
      const stored = parseJson(raw) || Object.assign(cleanBoard(null), { v: 0 });
      if (action === 'board') return res.status(200).json(stored);
      const body = parseBody(req);
      if (Number(body.v) !== Number(stored.v || 0)) return res.status(409).json({ error: 'Altcineva a modificat board-ul între timp. L-am reîncărcat.', board: stored });
      const next = Object.assign(cleanBoard(body.board), { v: (stored.v || 0) + 1, by: s.name, at: Date.now() });
      await pipeline([['SET', k('dash:board'), JSON.stringify(next)]]);
      return res.status(200).json(next);
    }

    if (action === 'forms' && req.method === 'GET') {
      const [[raw], guests] = await Promise.all([pipeline([['GET', k('dash:forms')]]), frequentGuests()]);
      // guests next to forms, never inside: forms-save posts the forms back
      return res.status(200).json({ forms: cleanForms(parseJson(raw) || DEFAULT_FORMS), guests });
    }
    if (action === 'forms-save' && req.method === 'POST') {
      const { officers } = await roster();
      if (!canReview(s, officers)) return res.status(403).json({ error: 'Doar VPE sau un admin schimbă setările formularelor.' });
      const forms = cleanForms(parseBody(req).forms);
      await pipeline([['SET', k('dash:forms'), JSON.stringify(forms)]]);
      return res.status(200).json({ forms });
    }
    if (action === 'form-submit' && req.method === 'POST') {
      const b = parseBody(req);
      if (!isDate(b.date)) return res.status(400).json({ error: 'Lipsește data ședinței.' });
      const role = str(b.role, 20).replace(/[^a-z]/g, '');
      if (!role) return res.status(400).json({ error: 'Lipsește rolul.' });
      const json = JSON.stringify({ role, by: s.name, at: Date.now(), data: b.data && typeof b.data === 'object' ? b.data : {} });
      if (json.length > 60000) return res.status(413).json({ error: 'Formularul e prea mare.' });
      const field = role + ':' + (role === 'vote' ? hmac(secret(), s.id || s.name).slice(0, 12) : nameKey(s.name).replace(/\s/g, '-') || 'x');
      await pipeline([['HSET', k('dash:sub:' + b.date), field, json], ['EXPIRE', k('dash:sub:' + b.date), 400 * 86400]]);
      return res.status(200).json({ ok: true });
    }
    if (action === 'form-results' && req.method === 'GET') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar pentru ofițeri.' });
      const date = String(req.query.date || '');
      if (!isDate(date)) return res.status(400).json({ error: 'Dată invalidă.' });
      const [h] = await pipeline([['HGETALL', k('dash:sub:' + date)]]);
      const out = [];
      for (let i = 0; Array.isArray(h) && i < h.length; i += 2) { const v = parseJson(h[i + 1]); if (v) out.push(Object.assign({ field: h[i] }, v)); }
      return res.status(200).json({ date, results: out });
    }
    if ((action === 'form-result-save' || action === 'form-result-delete') && req.method === 'POST') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar ofițerii gestionează rezultatele.' });
      const b = parseBody(req);
      const field = String(b.field || '');
      if (!isDate(b.date) || !/^[a-z]{1,20}:([\w-]{1,80}|\*)$/.test(field)) return res.status(400).json({ error: 'Raport invalid.' });
      const hk = k('dash:sub:' + b.date);
      if (action === 'form-result-delete') {
        if (field.endsWith(':*')) {
          const [h] = await pipeline([['HKEYS', hk]]);
          const gone = (Array.isArray(h) ? h : []).filter((f) => f.startsWith(field.slice(0, -1)));
          if (gone.length) await pipeline([['HDEL', hk, ...gone]]);
          return res.status(200).json({ ok: true, deleted: gone.length });
        }
        await pipeline([['HDEL', hk, field]]);
        return res.status(200).json({ ok: true, deleted: 1 });
      }
      const [raw] = await pipeline([['HGET', hk, field]]);
      const cur = parseJson(raw);
      if (!cur) return res.status(404).json({ error: 'Raportul nu mai există.' });
      if (!b.data || typeof b.data !== 'object') return res.status(400).json({ error: 'Lipsesc datele.' });
      const json = JSON.stringify(Object.assign({}, cur, { data: b.data, edited: { by: s.name, at: Date.now() } }));
      if (json.length > 60000) return res.status(413).json({ error: 'Formularul e prea mare.' });
      await pipeline([['HSET', hk, field, json]]);
      return res.status(200).json({ ok: true });
    }
    if (action === 'diploma-ai' && req.method === 'POST') {
      // Diplomas belong to the President, VPE and VPM (admins without a position too, e.g. the board password)
      const dpos = s.pos || posOf(s, (await roster()).officers);
      if (!['pres', 'vpe', 'vpm'].includes(dpos) && !(s.role === 'admin' && !dpos)) return res.status(403).json({ error: 'Diplomele le fac Președintele, VPE și VPM.' });
      return await diplomaAi(req, res, s);
    }

    if (action === 'ws' && req.method === 'GET') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'MyToast-urile de rol sunt pentru ofițeri.' });
      const { officers } = await roster();
      const [view, ctx, links, dcpSync] = await Promise.all([workspaceView(s, officers), workspaceContext(s), readLinks(), DCP.read().catch(() => null)]);
      return res.status(200).json(Object.assign(view, { ctx, links, dcpSync: dcpSync && { at: dcpSync.at, url: dcpSync.url, met: dcpSync.met, base: dcpSync.base, toDate: dcpSync.toDate, net: dcpSync.net } }));
    }
    if (action === 'dcp-sync' && req.method === 'POST') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar ofițerii actualizează DCP-ul.' });
      try {
        const r = await DCP.sync(withSeeds, (await roster()).officers);
        return res.status(200).json({ ok: true, met: r.met, at: r.at });
      } catch (e) {
        console.error('dcp-sync:', e);
        return res.status(502).json({ error: 'Nu am putut citi raportul de pe toastmasters.org. Mai încearcă mai târziu.' });
      }
    }
    if (action === 'links' && req.method === 'GET') return res.status(200).json({ links: await readLinks() });
    if (action === 'links-save' && req.method === 'POST') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar ofițerii schimbă linkurile Drive.' });
      const links = cleanLinks(parseBody(req).links);
      await pipeline([['SET', k('dash:links'), JSON.stringify(links)]]);
      return res.status(200).json({ links });
    }
    if (action === 'ws-save' && req.method === 'POST') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'MyToast-urile de rol sunt pentru ofițeri.' });
      return await workspaceSave(req, res, s);
    }
    // An officer sends the secretary their topics and task update for the next board meeting (see prepView)
    if (action === 'prep-save' && req.method === 'POST') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar pentru ofițeri.' });
      const b = parseBody(req);
      const { officers } = await roster();
      s.pos = s.pos || posOf(s, officers);
      const pos = ROLES.POS.includes(b.pos) ? b.pos : s.pos;
      if (!pos || !officers[pos] || !canEditPos(s, pos)) return res.status(403).json({ error: 'Subiectele le trimite ofițerul funcției.' });
      const [rawPres, rawBoard] = await pipeline([['GET', k('dash:ws:pres')], ['GET', k('dash:board')]]);
      const presWs = parseJson(rawPres), meeting = nextBoardMeeting(presWs, day());
      if (!meeting || meeting.id !== str(b.meeting, 20)) return res.status(409).json({ error: 'Ședința de board s-a schimbat între timp. Am reîncărcat pagina.', prep: await prepView(presWs) });
      const board = parseJson(rawBoard) || Object.assign(cleanBoard(null), { v: 0 });
      const p = cleanPrep(b, board, officers[pos]);
      if (!p.topics.length && !p.none) return res.status(400).json({ error: 'Scrie cel puțin un subiect sau bifează „Nu am subiecte de data asta”.' });
      const entry = { date: meeting.date, topics: p.topics, none: p.none, tasks: p.tasks, by: s.name, at: Date.now() };
      const cmds = [['HSET', prepKey(meeting.id), pos, JSON.stringify(entry)], ['EXPIRE', prepKey(meeting.id), 400 * 86400]];
      if (p.moves.length) {
        // the statuses chosen here move the cards on the idea board too
        p.moves.forEach(([cid, col]) => { const c = board.cards.find((x) => x.id === cid); if (c) c.col = col; });
        board.v = (board.v || 0) + 1; board.by = s.name; board.at = Date.now();
        cmds.push(['SET', k('dash:board'), JSON.stringify(board)]);
      }
      await pipeline(cmds);
      return res.status(200).json({ prep: await prepView(presWs), board: ctxBoard(board), moved: p.moves.length });
    }
    // The secretary reminds, by email, the officers who have not sent their topics (each of them once a day)
    if (action === 'prep-remind' && req.method === 'POST') {
      if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată.' });
      const { members, officers } = await roster();
      if (s.role !== 'admin' && posOf(s, officers) !== 'sec') return res.status(403).json({ error: 'Reamintirea o trimite secretarul.' });
      const all = await prepMails(members, officers, day(), true);
      const firsts = all.length ? await pipeline(all.map((x) => ['SET', k(x.key), Date.now(), 'NX', 'EX', 2 * 86400])) : [];
      const send = all.filter((x, i) => firsts[i] === 'OK');
      const ok = send.length ? await sendBatch(send.map((x) => x.msg)) : true;
      if (!ok) { await pipeline(send.map((x) => ['DEL', k(x.key)])); return res.status(502).json({ error: 'Emailurile n-au plecat. Încearcă din nou.' }); }
      return res.status(200).json({ sent: send.length, already: all.length - send.length });
    }
    if (action === 'my' && req.method === 'GET') return res.status(200).json(await myView(s));
    if (action === 'mentor' && req.method === 'GET') return res.status(200).json(await mentorView(s));
    // GDPR: encrypts what is still stored in clear in this environment and renames the keys named after a person (admin, once after DATA_KEY is set)
    if (action === 'encrypt-all' && req.method === 'POST') {
      if (s.role !== 'admin' || s.via === 'test') return res.status(403).json({ error: 'Doar adminul pornește criptarea datelor.' });
      const { members } = await roster();
      const renames = members.map((m) => [k('dash:mentor:' + mentorSlug(m.name)), mentorKey({ name: m.name })]).filter((x) => x[0] !== x[1]);
      try { return res.status(200).json(await require('./_lib/store').encryptAll(renames)); }
      catch (e) { return res.status(400).json({ error: e.message }); }
    }
    if (action === 'mentor-n' && req.method === 'GET') return res.status(200).json({ n: await menteeCount(s) });
    if (action === 'mentor-save' && req.method === 'POST') return await mentorSave(req, res, s);
    if (action === 'photo' && req.method === 'GET') {
      const n = photoSlug(req.query.n);
      const [raw] = n ? await pipeline([['GET', k('dash:photo:' + n)]]) : [null];
      const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(raw || '');
      if (!m) {
        // Already moved to Cloudinary: an old link (cached page) still finds the photo
        const [value] = n ? await pipeline([['HGET', k('dash:photos'), n]]) : [null];
        if (/^\d+\/.+/.test(value || '')) return res.redirect(302, 'https://res.cloudinary.com/' + CLOUDINARY_CLOUD + '/image/upload/f_auto,q_auto,w_400/v' + value);
        return res.status(404).json({ error: 'Fără poză.' });
      }
      // An old photo kept whole in Redis: moved to Cloudinary now, served this once from here
      await photoMigrate(n, raw);
      res.setHeader('Content-Type', m[1]);
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      return res.status(200).send(Buffer.from(m[2], 'base64'));
    }
    if ((action === 'photo-sign' || action === 'photo-save' || action === 'photo-delete') && req.method === 'POST') {
      const n = s.via === 'password' ? '' : photoSlug(s.name);
      if (!n) return res.status(400).json({ error: 'Poza se schimbă din contul tău de membru.' });
      // The browser sends the framed photo straight to Cloudinary, under a fresh name signed here
      if (action === 'photo-sign') {
        const credentials = cloudinaryCredentials();
        if (!credentials) return res.status(503).json({ error: 'Pozele de profil nu pot fi încărcate acum (lipsesc cheile Cloudinary în Vercel).' });
        const params = { public_id: newPhotoId(n), timestamp: Math.floor(Date.now() / 1000) };
        return res.status(200).json(Object.assign({ url: 'https://api.cloudinary.com/v1_1/' + CLOUDINARY_CLOUD + '/image/upload', api_key: credentials.key, signature: cloudSign(params, credentials.secret) }, params));
      }
      const [old] = await pipeline([['HGET', k('dash:photos'), n]]);
      if (action === 'photo-delete') {
        await pipeline([['DEL', k('dash:photo:' + n)], ['HDEL', k('dash:photos'), n]]);
        await photoDestroy(old);
        return res.status(200).json({ photos: await photoVersions() });
      }
      // After the upload: only the Cloudinary name and version are kept
      const b = parseBody(req), id = String(b.public_id || ''), version = String(b.version || '');
      if (!photoIdOk(n, id) || !/^\d{1,12}$/.test(version)) return res.status(400).json({ error: 'Poza nu a putut fi salvată.' });
      const value = version + '/' + id;
      await pipeline([['HSET', k('dash:photos'), n, value], ['DEL', k('dash:photo:' + n)]]);
      if (old && old !== value) await photoDestroy(old);
      return res.status(200).json({ photos: await photoVersions() });
    }
    if (action === 'my-save' && req.method === 'POST') {
      // Path-ul și nivelul nu se schimbă de aici: le gestionează VPE (exportul clubului). Se păstrează ce era salvat.
      const [rawOld] = await pipeline([['GET', myKey(s)]]);
      const old = cleanMy(parseJson(rawOld));
      const my = Object.assign(cleanMy(parseBody(req).my), { path: old.path, level: old.level });
      await pipeline([['SET', myKey(s), JSON.stringify(my)]]);
      return res.status(200).json({ my });
    }
    if ((action === 'speech-save' || action === 'speech-delete') && req.method === 'POST') {
      const b = parseBody(req);
      const sid = /^[a-f0-9]{12}$/.test(b.id || '') ? b.id : id();
      const [raw] = await pipeline([['HGET', k('dash:speeches'), sid]]);
      const prev = parseJson(raw);
      if (prev && prev.nk !== nameKey(s.name)) return res.status(403).json({ error: 'Poți modifica doar discursurile tale.' });
      if (prev && prev.status === 'confirmat') return res.status(409).json({ error: 'Discursul e deja confirmat de VPE.' });
      if (action === 'speech-delete') await pipeline([['HDEL', k('dash:speeches'), sid]]);
      else await pipeline([['HSET', k('dash:speeches'), sid, JSON.stringify(Object.assign(cleanSpeech(b, s), { id: sid, status: 'declarat', at: Date.now() }))]]);
      return res.status(200).json(await myView(s));
    }
    // Any speech's details (title, path, level, project): an admin (also while viewing MyToast as a member, on that
    // member's page), the VPE, or the speaker's mentor. A declared or confirmed speech is changed in place, keeping its
    // speaker and status; a speech from the agendas or the planner gets a correction in dash:spedit.
    if (action === 'speech-edit' && req.method === 'POST') {
      const b = parseBody(req);
      const { members, officers } = await roster();
      const speaker = str(b.speaker, 80) || s.name, sk = nameKey(speaker);
      if (!isDate(b.date) || !sk) return res.status(400).json({ error: 'Lipsesc data sau vorbitorul.' });
      const can = s.role === 'admin' || !!s.real || posOf(s, officers) === 'vpe' || (await menteesOf(s, members, officers)).some((x) => nameKey(x.name) === sk);
      if (!can) return res.status(403).json({ error: 'Doar un admin, VPE sau mentorul vorbitorului modifică discursul.' });
      const by = s.real || s.name;
      if (/^[a-f0-9]{12}$/.test(b.id || '')) {
        const [raw] = await pipeline([['HGET', k('dash:speeches'), b.id]]);
        const prev = parseJson(raw);
        if (!prev || prev.nk !== sk) return res.status(404).json({ error: 'Discursul nu mai există.' });
        await pipeline([['HSET', k('dash:speeches'), b.id, JSON.stringify(Object.assign(prev, speechFields(b), { editedBy: by, editedAt: Date.now() }))]]);
      } else {
        await pipeline([['HSET', k('dash:spedit'), b.date + '|' + sk, JSON.stringify(Object.assign(speechFields(b), { by, at: Date.now() }))]]);
      }
      return res.status(200).json(sk === nameKey(s.name) ? await myView(s) : { ok: true });
    }
    if (action === 'speech-confirm' && req.method === 'POST') {
      const { officers } = await roster();
      if (s.role !== 'admin' && posOf(s, officers) !== 'vpe') return res.status(403).json({ error: 'Doar VPE confirmă discursurile.' });
      const b = parseBody(req);
      const [raw] = await pipeline([['HGET', k('dash:speeches'), str(b.id, 20)]]);
      const sp = parseJson(raw);
      if (!sp) return res.status(404).json({ error: 'Discursul nu mai există.' });
      if (b.ok === false) await pipeline([['HDEL', k('dash:speeches'), sp.id]]);
      else await pipeline([['HSET', k('dash:speeches'), sp.id, JSON.stringify(Object.assign(sp, { status: 'confirmat', by: s.name, ok: Date.now() }))]]);
      return res.status(200).json({ ok: true });
    }
    // Pathways projects: the member asks for validation; VPE, their mentor or an admin approves or refuses
    if (action === 'pw-request' && req.method === 'POST') {
      const b = parseBody(req);
      const level = Math.min(5, Math.max(1, parseInt(b.level, 10) || 1)), project = str(b.project, 120);
      const path = PWP.PW.PATHS[b.path] ? b.path : '', pn = level === 1 ? '' : path;
      if (!PWP.validProject(pn, level, project)) return res.status(400).json({ error: 'Proiectul nu face parte din acest nivel.' });
      const { members } = await roster();
      const member = members.find((m) => m.id === s.id) || members.find((m) => nameKey(m.name) === nameKey(s.name)) || null;
      const key = PWP.PW.key(pn, level, project), ref = pwRef(member, s.name), hk = pwKeyOf(member, s.name);
      const prev = PWP.cleanItem(parseJson((await pipeline([['HGET', hk, key]]))[0]));
      if (prev && prev.st === 'aprobat') return res.status(409).json({ error: 'Proiectul e deja validat.' });
      if (b.cancel) {
        await pipeline([['HDEL', hk, key], ['HDEL', k(PW_QUEUE), ref + '#' + key]]);
        return res.status(200).json(await myView(s));
      }
      const date = isDate(b.date) && b.date <= day() ? b.date : day(), note = text(b.note, 300), at = Date.now();
      const q = { ref, name: s.name, nk: nameKey(s.name), key, path, level, project, date, note, at };
      await pipeline([['HSET', hk, key, JSON.stringify({ st: 'cerut', at, date, note })], ['HSET', k(PW_QUEUE), ref + '#' + key, JSON.stringify(q)]]);
      if (s.via !== 'test') await pwRequestMail(s.name, member, q);
      return res.status(200).json(await myView(s));
    }
    if (action === 'pw-queue' && req.method === 'GET') return res.status(200).json(await pwQueue(s));
    if (action === 'pw-review' && req.method === 'POST') {
      const b = parseBody(req);
      const qk = str(b.ref, 80) + '#' + str(b.key, 260);
      const q = parseJson((await pipeline([['HGET', k(PW_QUEUE), qk]]))[0]);
      if (!q) return res.status(404).json({ error: 'Cererea nu mai există.' });
      if (q.nk === nameKey(s.name)) return res.status(403).json({ error: 'Nu îți poți valida singur proiectele.' });
      if (!(await pwCanReview(s, q.name))) return res.status(403).json({ error: 'Doar VPE sau mentorul validează proiectele.' });
      const item = { st: b.ok === false ? 'respins' : 'aprobat', at: Date.now(), by: s.name, date: q.date, note: q.note, why: b.ok === false ? text(b.why, 300) : '' };
      await pipeline([['HSET', k('dash:pw:' + q.ref), q.key, JSON.stringify(item)], ['HDEL', k(PW_QUEUE), qk]]);
      return res.status(200).json(await pwQueue(s));
    }
    // The VPE or the mentor validates a project directly (held before MyToast, told in person), or takes it back
    if (action === 'pw-grant' && req.method === 'POST') {
      const b = parseBody(req);
      const { members } = await roster();
      const member = members.find((m) => nameKey(m.name) === nameKey(b.name));
      if (!member) return res.status(404).json({ error: 'Membrul nu e în listă.' });
      if (nameKey(member.name) === nameKey(s.name)) return res.status(403).json({ error: 'Nu îți poți valida singur proiectele.' });
      if (!(await pwCanReview(s, member.name))) return res.status(403).json({ error: 'Doar VPE sau mentorul validează proiectele.' });
      const level = Math.min(5, Math.max(1, parseInt(b.level, 10) || 1)), project = str(b.project, 120);
      const pn = level === 1 ? '' : PWP.PW.PATHS[b.path] ? b.path : '';
      if (!PWP.validProject(pn, level, project)) return res.status(400).json({ error: 'Proiectul nu face parte din acest nivel.' });
      const key = PWP.PW.key(pn, level, project), ref = pwRef(member, member.name);
      if (b.undo) await pipeline([['HDEL', k('dash:pw:' + ref), key], ['HDEL', k(PW_QUEUE), ref + '#' + key]]);
      else await pipeline([['HSET', k('dash:pw:' + ref), key, JSON.stringify({ st: 'aprobat', at: Date.now(), by: s.name, date: isDate(b.date) && b.date <= day() ? b.date : day(), note: '' })], ['HDEL', k(PW_QUEUE), ref + '#' + key]]);
      return res.status(200).json({ ok: true });
    }
    if (action === 'sheet-setup' && req.method === 'GET') return await sheetSetup(req, res, s);
    if (action === 'sheet-config' && req.method === 'POST') return await sheetConfig(req, res, s);
    if (action === 'members' && req.method === 'GET') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar ofițerii văd lista membrilor.' });
      return res.status(200).json(await membersView(s));
    }
    if (action === 'member-import' && req.method === 'POST') {
      if (!isOfficer(s)) return res.status(403).json({ error: 'Doar ofițerii pot importa lista.' });
      const M = require('./members');
      const [code, out] = await M.importClubListCore(parseBody(req));
      return res.status(code).json(out);
    }
    if ((action === 'member-save' || action === 'member-delete') && req.method === 'POST') return await memberEdit(req, res, s, action === 'member-delete');
    if (action === 'member-pathways-save' && req.method === 'POST') {
      const { officers } = await roster();
      if (!canManagePathways(s, officers)) return res.status(403).json({ error: 'Doar VPE, VPM sau administratorul poate edita Pathways.' });
      const M = require('./members');
      const [code, out] = await M.savePathwaysCore(parseBody(req));
      if (code !== 200) return res.status(code).json(out);
      return res.status(200).json(Object.assign(await membersView(s), { saved: out.member.name, id: out.member.id }));
    }
    if (action === 'feedback' && req.method === 'POST') {
      const b = parseBody(req);
      const t = text(b.text, 1500);
      if (t.length < 3) return res.status(400).json({ error: 'Scrie sugestia ta.' });
      if (await limited('fb:' + pseudo(nameKey(s.name).replace(/\s/g, '-')), 10, 86400)) return res.status(429).json({ error: 'Ai trimis multe sugestii azi. Mulțumim!' });
      const { officers } = await roster();
      const all = await allWorkspaces(officers);
      addRow(all.pres, 'sugestii', { text: t, de_la: b.anon ? 'anonim' : s.name, status: 'nouă' }, b.anon ? '' : s.name);
      await saveWorkspaces({ pres: all.pres });
      return res.status(200).json({ ok: true });
    }

    return res.status(404).json({ error: 'Acțiune necunoscută.' });
  } catch (e) {
    console.error('dash', action, e);
    return res.status(500).json({ error: 'Eroare pe server. Mai încearcă o dată.' });
  }
};

module.exports.slotsOf = slotsOf;
// For /api/admin: a signed-in officer or admin, by the current roster (a role in an old cookie is not trusted)
module.exports.officerSession = async function officerSession(req) {
  const s = readSession(req);
  if (!s || s.via === 'password' || !configured() || !(await deviceAlive(s))) return null;
  if (s.id === CLUB_ID) return s.role === 'admin' ? s : null;
  const { members, officers } = await roster();
  const m = members.find((x) => x.id === s.id);
  return m && roleOf(m, officers) !== 'membru' ? s : null;
};
