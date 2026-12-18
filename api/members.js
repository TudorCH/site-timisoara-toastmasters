// Club members for the member dashboard (/membri) and the roster import (/admin/membri).
//   GET  ?action=roster               the stored roster, with Pathways read from the credentials
//   POST ?action=import { members, leftOut, syncAgenda }   replaces the roster (board only)
//   GET  ?action=profile&id=<id>      one member: profile, Pathways, roles from saved agendas
//   GET  ?action=club                 club overview: members (no emails), agendas, roles per member
//   POST ?action=save { id?, member }  edits one member's profile (or adds a member when id is empty)
//   POST ?action=delete { id }         removes a member
//   POST ?action=fill { field, items: [{ id, value }] }   sets one field for many members (from Excel)
//   GET  ?action=weekly-reminder       Vercel Cron, Sundays: birthdays of the coming week (only if any)
//   GET  ?action=monthly-reminder      Vercel Cron, 1st of the month: who reaches N years in the club
//   POST ?action=reminder-test { kind }   board: sends one of them now, marked [TEST]
//   GET  ?action=history               what the role history from the club planner holds (dates, count); &full=1 the whole file
//   POST ?action=history { meetings }   adds / replaces meetings from the club planner (who had which role),
//                                       for the years before the agenda builder; a saved agenda wins on its date
// A field the board edited by hand is remembered (member.edited), so the next import of the
// toastmasters.org export does not overwrite it. An empty cell in the export (mentor, birthday, path, dates)
// keeps the saved value, and emails add up; position, dues and status follow the export.
// Only these fields are stored: name, emails, credentials, club position, membership dates and status,
// mentor, birthday (day.month), the paths the club sheet lists, the board's own Pathways entries and
// short board notes. Phones and addresses never reach the
// server (the import page drops them in the browser).
// Until members can log in, everything here needs the board session (tm_admin cookie).
const { configured, pipeline, k, day } = require('./_lib/store');
const { isAuthed, sameOrigin, parseBody } = require('./_lib/auth');
const { PATHS, pathwaysFor } = require('./_lib/pathways');
const { sendReminder, sendTest } = require('./_lib/reminders');

const ROSTER = 'members:roster';
const HISTORY = 'roles:history';   // { updated, meetings: [{ date, lang, theme, roles: [{ name, role, n?, kind? }] }] }
const PLAN_ROLES = new Set(['tme', 'ttm', 'ge', 'ah', 'gram', 'timer', 'greeter', 'speaker', 'edu', 'evaluator']);
const MAX_MEETINGS = 600;
const MAX_MEMBERS = 200;
const TOP_RESET_DATE = '2027-01-01';
// Club positions in the export → officer keys of the agenda ("Immediate Past President" is not in the export)
const POSITIONS = [
  [/past president/i, 'ipp'], [/president/i, 'pres'], [/education/i, 'vpe'], [/membership/i, 'vpm'], [/public relations|\bpr\b/i, 'vppr'],
  [/treasurer/i, 'treas'], [/secretary/i, 'sec'], [/sergeant/i, 'saa'],
];

const str = (v, max = 120) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const isoDate = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '');
const parseJson = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
// Name key that ignores diacritics, case, initials and word order ("Cornean Ionut" = "Ionuț Cornean")
const nameKey = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1).sort().join(' ');
const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function cleanMember(m) {
  if (!m || typeof m !== 'object') return null;
  const name = str(m.name, 60);
  if (!name) return null;
  const emails = (Array.isArray(m.emails) ? m.emails : []).map((e) => str(e, 120).toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  return {
    id: slug(name), name, fullName: str(m.fullName, 80), emails: [...new Set(emails)].slice(0, 4),
    // Toastmasters' member number ("Customer ID" in the club export): the member and VPM / President / admins see it
    customerId: cleanCustomerId(m.customerId),
    credentials: str(m.credentials, 60), position: str(m.position, 60), futurePosition: str(m.futurePosition, 60),
    memberSince: isoDate(m.memberSince), joined: isoDate(m.joined), paidUntil: isoDate(m.paidUntil),
    status: str(m.status, 30), mentor: str(m.mentor, 60), enrolled: str(m.enrolled, 200),
    birthday: cleanBirthday(m.birthday),
    edu: cleanEdu(m.edu), notes: str(m.notes, 1000),
    edited: (Array.isArray(m.edited) ? m.edited : []).filter((f) => EDITABLE.includes(f)),
    // srcKey: the name as the export spells it, so a member renamed here is still found on the next import;
    // added: put in by hand on the dashboard, not by the export
    srcKey: /^[a-z -]{2,80}$/.test(m.srcKey || '') ? m.srcKey : '', added: m.added === true,
  };
}
// "PN-01234567" as the export writes it (the digits alone are accepted too)
const cleanCustomerId = (v) => { const m = /^(PN-?)?(\d{4,12})$/i.exec(String(v || '').trim()); return m ? (m[1] ? 'PN-' : '') + m[2] : ''; };
const cleanBirthday = (v) => {
  const x = /^(\d{2})\.(\d{2})$/.exec(v || '');
  return x && +x[1] >= 1 && +x[1] <= 31 && +x[2] >= 1 && +x[2] <= 12 ? v : '';
};
// The board's Pathways entries: [{ code: 'PI', completed: 2 }], one per path
const cleanEdu = (v) => {
  const seen = {};
  return (Array.isArray(v) ? v : []).filter((e) => e && PATHS[e.code] && !seen[e.code] && (seen[e.code] = 1))
    .slice(0, 11).map((e) => ({ code: e.code, completed: Math.max(0, Math.min(5, Math.round(+e.completed || 0))) }));
};
// Fields the board can edit on a profile (the rest comes only from the export)
const EDITABLE = ['name', 'fullName', 'emails', 'customerId', 'position', 'memberSince', 'joined', 'paidUntil', 'mentor', 'birthday', 'edu', 'notes'];
const withPathways = (m) => Object.assign({}, m, { pathways: pathwaysFor(m.credentials, m.enrolled, m.edu) });

async function readRoster() {
  const [raw] = await pipeline([['GET', k(ROSTER)]]);
  return parseJson(raw) || { updated: 0, members: [] };
}

// All saved agendas, oldest first.
async function allAgendas() {
  const [dates] = await pipeline([['ZRANGE', k('agenda:index'), 0, -1]]);
  if (!dates || !dates.length) return [];
  const [raws] = await pipeline([['MGET', ...dates.map((d) => k('agenda:' + d))]]);
  return (raws || []).map(parseJson).filter((a) => a && a.date).sort((x, y) => (x.date < y.date ? -1 : 1));
}
// What a speaker's next speech probably is, for the agenda maker and the role sign-up: the path and level of
// their latest Pathways speech in the saved agendas, else the path they follow per the club export / their
// profile (the level after the last one completed). Keyed by nameKey; the forms keep it editable.
// agendas: saved agendas oldest first (read here when not given).
async function speakerPaths(agendas) {
  const [ro, ags] = await Promise.all([readRoster(), agendas ? Promise.resolve(agendas) : allAgendas()]);
  const out = {};
  (ro.members || []).forEach((m) => {
    const ps = pathwaysFor(m.credentials, m.enrolled, m.edu).paths.filter((p) => p.completed < 5);
    const p = ps.find((x) => x.current) || ps[0];
    if (p && m.name) out[nameKey(m.name)] = { path: p.name, level: Math.max(1, p.completed + 1), done: p.completed };
  });
  ags.forEach((a) => (a.speeches || []).forEach((sp) => {
    if (!sp || !sp.speaker || sp.free || !sp.path) return;
    const key = nameKey(sp.speaker), prev = out[key];
    // a level completed since (board's entry) moves the suggestion up
    const floor = prev && prev.path === sp.path && prev.done ? prev.done + 1 : 1;
    out[key] = { path: String(sp.path).slice(0, 80), level: Math.min(5, Math.max(+sp.level || 1, floor)), done: prev && prev.path === sp.path ? prev.done : 0 };
  }));
  Object.keys(out).forEach((key) => { delete out[key].done; });
  return out;
}
// The role history imported from the club planner
async function readHistory() {
  const [raw] = await pipeline([['GET', k(HISTORY)]]);
  const h = parseJson(raw);
  return h && Array.isArray(h.meetings) ? h : { updated: 0, meetings: [] };
}
function cleanMeeting(m) {
  if (!m || !isoDate(m.date)) return null;
  const roles = (Array.isArray(m.roles) ? m.roles : []).slice(0, 40).map((r) => {
    const name = str(r && r.name, 60), role = String((r && r.role) || '');
    if (!name || !PLAN_ROLES.has(role)) return null;
    const out = { name, role };
    const n = Math.floor(+r.n);
    if (n >= 1 && n <= 8 && (role === 'speaker' || role === 'evaluator' || role === 'edu')) out.n = n;
    if (r.kind === 'icebreaker') out.kind = 'icebreaker';
    return out;
  }).filter(Boolean);
  return roles.length ? { date: m.date, lang: m.lang === 'en' ? 'en' : 'ro', theme: str(m.theme, 80), roles } : null;
}
// Roles of one planner meeting in the same shape as rolesIn(); evaluator N evaluated speaker N
function rolesInPlan(m) {
  const sp = {};
  m.roles.forEach((r) => { if (r.role === 'speaker' && r.n) sp[r.n] = sp[r.n] ? sp[r.n] + ', ' + r.name : r.name; });
  return m.roles.map((r) => [r.name,
    r.role === 'speaker' ? { role: 'speaker', title: '', path: '', level: null, project: '', kind: r.kind || '', plan: true }
      : r.role === 'evaluator' ? { role: 'evaluator', n: r.n || null, of: (r.n && sp[r.n]) || '', plan: true }
        : { role: r.role, plan: true }]);
}
// Saved agendas plus the planner history, oldest first, as { date, lang, roles: [[name, item]] }.
// A date that has a saved agenda takes it from the agenda.
async function allMeetings(agendas) {
  const [ags, h] = await Promise.all([agendas ? Promise.resolve(agendas) : allAgendas(), readHistory()]);
  const have = new Set(ags.map((a) => a.date));
  const out = ags.map((a) => ({ date: a.date, lang: a.lang || 'ro', roles: rolesIn(a) }));
  h.meetings.forEach((m) => { if (!have.has(m.date)) out.push({ date: m.date, lang: m.lang || 'ro', roles: rolesInPlan(m) }); });
  return out.sort((x, y) => (x.date < y.date ? -1 : 1));
}
async function saveHistory(req, res) {
  const body = parseBody(req);
  const incoming = (Array.isArray(body.meetings) ? body.meetings : []).slice(0, MAX_MEETINGS).map(cleanMeeting).filter(Boolean);
  if (!incoming.length) return res.status(400).json({ error: 'Fișierul nu are nicio ședință cu roluri.' });
  const h = await readHistory();
  const byDate = {};
  h.meetings.forEach((m) => { byDate[m.date] = m; });
  incoming.forEach((m) => { byDate[m.date] = m; });   // a date imported again is replaced
  const meetings = Object.values(byDate).sort((x, y) => (x.date < y.date ? -1 : 1)).slice(-MAX_MEETINGS);
  await pipeline([['SET', k(HISTORY), JSON.stringify({ updated: Date.now(), meetings })]]);
  return res.status(200).json(Object.assign({ ok: true, added: incoming.length }, historyInfo({ meetings })));
}
function historyInfo(h) {
  const ms = h.meetings;
  return { updated: h.updated || 0, meetings: ms.length, roles: ms.reduce((s, m) => s + m.roles.length, 0), from: ms.length ? ms[0].date : '', to: ms.length ? ms[ms.length - 1].date : '' };
}

// Every role in one agenda, as [person name, item]
function rolesIn(a) {
  const out = [];
  Object.entries(a.roles || {}).forEach(([role, n]) => { if (n) out.push([n, { role }]); });
  (a.speeches || []).forEach((s, i) => {
    if (!s) return;
    if (s.speaker) out.push([s.speaker, s.free
      ? { role: 'speaker', title: str(s.title), free: true, path: '', level: null, project: '' }   // free speech, outside Pathways
      : { role: 'speaker', title: str(s.title), path: str(s.path), level: +s.level || null, project: str(s.project) }]);
    if (s.evaluator) out.push([s.evaluator, { role: 'evaluator', n: i + 1, of: str(s.speaker, 60) }]);
  });
  if (a.vote && a.vote.on && a.vote.name) out.push([a.vote.name, { role: 'vote' }]);
  return out;
}
// Every role a member had in the saved agendas and the planner history: past ones as history, today and later as upcoming.
function rolesFor(member, meetings) {
  const keys = new Set([member.name, member.fullName].filter(Boolean).map(nameKey));
  const today = day();
  const history = [], upcoming = [];
  meetings.forEach((a) => a.roles.forEach(([n, it]) => {
    if (keys.has(nameKey(n))) (a.date >= today ? upcoming : history).push(Object.assign({ date: a.date, lang: a.lang || 'ro' }, it));
  }));
  history.reverse();
  return { history, upcoming };
}

// Club overview for the dashboard: members (no emails), agendas, and per member how many roles
// they had and when the last one was, so the VP Education sees who hasn't had a role lately.
async function clubOverview() {
  const [r, agendas] = await Promise.all([readRoster(), allAgendas()]);
  const meetings = await allMeetings(agendas);
  const today = day();
  const byKey = {};
  const members = r.members.map((m) => {
    const out = { id: m.id, name: m.name, position: m.position, memberSince: m.memberSince, paidUntil: m.paidUntil,
      birthday: m.birthday, mentor: m.mentor, pathways: pathwaysFor(m.credentials, m.enrolled, m.edu),
      roles: 0, speeches: 0, rolesSince2027: 0, speechesSince2027: 0, lastRole: '', nextRole: '' };
    [m.name, m.fullName].filter(Boolean).forEach((n) => { byKey[nameKey(n)] = out; });
    return out;
  });
  meetings.forEach((a) => a.roles.forEach(([n, it]) => {
    const m = byKey[nameKey(n)];
    if (!m) return;
    if (a.date < today) {
      m.roles++;
      if (it.role === 'speaker') m.speeches++;
      if (a.date >= TOP_RESET_DATE) {
        m.rolesSince2027++;
        if (it.role === 'speaker') m.speechesSince2027++;
      }
      if (a.date > m.lastRole) m.lastRole = a.date;
    }
    else if (!m.nextRole || a.date < m.nextRole) m.nextRole = a.date;
  }));
  const list = agendas.map((a) => {
    const roles = rolesIn(a);
    const filled = Object.values(a.roles || {}).filter(Boolean).length;
    return { date: a.date, lang: a.lang || 'ro', title: str(a.title), theme: str(a.theme), word: str(a.word), speeches: (a.speeches || []).length,
      rolesFilled: filled, rolesTotal: Object.keys(a.roles || {}).length || 7, people: roles.map(([n, it]) => ({ name: n, role: it.role, n: it.n || null })) };
  });
  return { updated: r.updated, members, agendas: list.reverse() };
}

async function importRoster(req, res) {
  const [code, out] = await importRosterCore(parseBody(req));
  return res.status(code).json(out);
}
async function importRosterCore(body) {
  const list = (Array.isArray(body.members) ? body.members : []).slice(0, MAX_MEMBERS).map(cleanMember).filter(Boolean);
  if (!list.length) return [400, { error: 'Lista de membri e goală.' }];
  // What the board typed on a profile survives a new import: hand-edited fields (the name included) keep
  // their value, the member keeps their id (links to the profile keep working), and the board-only
  // fields (Pathways entries, notes) are carried over. Members added by hand stay unless the export has them.
  const old = await readRoster();
  const prev = Object.create(null), matched = new Set(), renamed = [];
  // The member number matches first (a renamed member is still found), then the names
  old.members.forEach((m) => { [m.customerId && '#' + m.customerId, m.srcKey, nameKey(m.name), m.fullName && nameKey(m.fullName)].filter(Boolean).forEach((x) => { if (!prev[x]) prev[x] = m; }); });
  list.forEach((m) => {
    m.srcKey = nameKey(m.fullName || m.name);
    const o = (m.customerId && prev['#' + m.customerId]) || prev[m.srcKey] || prev[nameKey(m.name)] || (m.fullName && prev[nameKey(m.fullName)]);
    if (!o || matched.has(o)) return;
    matched.add(o);
    m.id = o.id;
    const exportId = m.customerId;
    (o.edited || []).forEach((f) => { m[f] = o[f]; });
    if (o.name !== m.name) renamed.push([o.name, m.name]);
    // the member number in the export is the official one: it wins over one typed by hand
    if (exportId) m.customerId = exportId;
    if (!m.edu.length && o.edu) m.edu = o.edu;
    if (!m.notes && o.notes) m.notes = o.notes;
    if (!m.customerId && o.customerId) m.customerId = o.customerId;
    // The Toastmasters export has no mentor, birthday or path, and may miss a date: an empty cell keeps what
    // was saved (from the club sheet or typed in). Position, dues and status still follow the export, where
    // empty means something (no position any more).
    ['mentor', 'birthday', 'enrolled', 'memberSince', 'joined', 'fullName', 'credentials'].forEach((f) => { if (!m[f] && o[f]) m[f] = o[f]; });
    // Emails add up: the ones saved before (club sheet, profile) stay, the export's are added
    m.emails = [...new Set((o.emails || []).concat(m.emails))].slice(0, 4);
    m.edited = (o.edited || []).slice();
  });
  old.members.forEach((o) => { if (o.added && !matched.has(o) && list.length < MAX_MEMBERS) list.push(o); });
  // Two people can't share an id; a second "Ana Pop" becomes "ana-pop-2"
  const seen = {};
  list.forEach((m) => { seen[m.id] = (seen[m.id] || 0) + 1; if (seen[m.id] > 1) m.id += '-' + seen[m.id]; });
  list.sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  // Export names the board left out, so the next import starts with them unticked (name keys only)
  const leftOut = (Array.isArray(body.leftOut) ? body.leftOut : []).filter((x) => typeof x === 'string' && /^[a-z -]{2,80}$/.test(x)).slice(0, MAX_MEMBERS);
  const roster = { updated: Date.now(), members: list, leftOut };
  const cmds = [['SET', k(ROSTER), JSON.stringify(roster)]];

  // Keep the agenda builder's members list and board in step with the roster
  let officers = null;
  if (body.syncAgenda) {
    const [rawSettings] = await pipeline([['GET', k('agenda:settings')]]);
    const settings = parseJson(rawSettings) || {};
    const club = Object.assign({}, settings.club || {});
    officers = Object.assign({}, club.officers || {});
    list.forEach((m) => { const hit = POSITIONS.find(([re]) => re.test(m.position)); if (hit) officers[hit[1]] = m.name; });
    club.officers = officers;
    cmds.push(['SET', k('agenda:settings'), JSON.stringify(Object.assign({}, settings, { members: list.map((m) => m.name), club }))]);
  }
  await pipeline(cmds);
  if (renamed.length) await renameInHistory(renamed);
  return [200, { ok: true, count: list.length, officers }];
}
// Dashboard officers merge a club-sheet import without exposing existing member emails to the browser.
// An email is a MyToast login, so this import never adds one to a member who already has an email and
// never reuses an email another member has: otherwise an officer could sign in as someone else (an admin
// included). Club positions come only from the Toastmasters export (board import in /admin), so they are
// not taken from this file either: they would rewrite the officers of the agenda.
async function importClubListCore(body) {
  const incoming = (Array.isArray(body.members) ? body.members : []).slice(0, MAX_MEMBERS).map(cleanMember).filter(Boolean);
  if (!incoming.length) return [400, { error: 'Lista de membri e goală.' }];
  const old = await readRoster(), merged = old.members.map((m) => Object.assign({}, m, { emails: (m.emails || []).slice() }));
  const byKey = Object.create(null), taken = new Set();
  merged.forEach((m) => {
    if (m.customerId) byKey['#' + m.customerId] = m;
    [m.name, m.fullName].filter(Boolean).forEach((n) => { byKey[nameKey(n)] = byKey[nameKey(n)] || m; });
    m.emails.forEach((e) => taken.add(e));
  });
  let skippedEmails = 0;
  incoming.forEach((m) => {
    const fresh = (m.emails || []).filter((e) => !taken.has(e));
    const hit = (m.customerId && byKey['#' + m.customerId]) || byKey[nameKey(m.name)] || (m.fullName && byKey[nameKey(m.fullName)]);
    if (!hit) {
      skippedEmails += (m.emails || []).length - fresh.length;
      Object.assign(m, { emails: fresh, position: '', futurePosition: '' });
      fresh.forEach((e) => taken.add(e));
      merged.push(m);
      [m.name, m.fullName].filter(Boolean).forEach((n) => { byKey[nameKey(n)] = m; });
      return;
    }
    if (!hit.emails.length) {
      hit.emails = fresh;
      fresh.forEach((e) => taken.add(e));
      skippedEmails += (m.emails || []).length - fresh.length;
    } else {
      skippedEmails += (m.emails || []).filter((e) => !hit.emails.includes(e)).length;
    }
    ['birthday', 'mentor', 'memberSince', 'enrolled', 'customerId'].forEach((field) => { if (m[field]) hit[field] = m[field]; });
  });
  const [code, out] = await importRosterCore({ members: merged, leftOut: old.leftOut || [], syncAgenda: true });
  return [code, code === 200 ? Object.assign(out, { skippedEmails }) : out];
}

// The agenda builder's list of members follows the roster
async function syncAgendaMembers(list) {
  const [rawSettings] = await pipeline([['GET', k('agenda:settings')]]);
  const settings = parseJson(rawSettings);
  if (!settings) return;
  settings.members = list.map((m) => m.name);
  await pipeline([['SET', k('agenda:settings'), JSON.stringify(settings)]]);
}
async function writeRoster(r) {
  r.updated = Date.now();
  r.members.sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  await pipeline([['SET', k(ROSTER), JSON.stringify(r)]]);
}

// Saves one profile. Only the editable fields change; each one changed is remembered as edited.
async function saveMember(req, res) {
  const [code, out] = await saveMemberCore(parseBody(req));
  return res.status(code).json(out);
}
// Shared with the club dashboard (VPM): returns [http status, json]
async function saveMemberCore(body) {
  const input = body.member && typeof body.member === 'object' ? body.member : {};
  const r = await readRoster();
  const id = str(body.id, 80);
  const i = id ? r.members.findIndex((x) => x.id === id) : -1;
  if (id && i < 0) return [404, { error: 'Membrul nu există.' }];
  if (!id && r.members.length >= MAX_MEMBERS) return [400, { error: 'Lista e plină.' }];
  const before = i >= 0 ? r.members[i] : cleanMember({ name: input.name });
  if (!before) return [400, { error: 'Scrie numele membrului.' }];
  const next = Object.assign({}, before);
  const edited = new Set(before.edited || []);
  EDITABLE.forEach((f) => {
    if (!(f in input)) return;
    const val = cleanMember(Object.assign({}, before, { [f]: input[f] }))[f];
    const typed = typeof input[f] === 'string' ? input[f].trim() : input[f];
    if (typed && (val === '' || (Array.isArray(val) && !val.length && Array.isArray(typed) && typed.length))) return; // not valid: keep what was there
    if (JSON.stringify(val) !== JSON.stringify(before[f]) || i < 0) { next[f] = val; edited.add(f); }
  });
  if (!next.name) return [400, { error: 'Numele nu poate fi gol.' }];
  const dupe = r.members.find((x, k2) => k2 !== i && nameKey(x.name) === nameKey(next.name));
  if (dupe) return [409, { error: 'Există deja un membru cu numele ' + dupe.name + '.' }];
  if ('customerId' in input && String(input.customerId || '').trim() && !cleanCustomerId(input.customerId)) return [400, { error: 'Member ID-ul arată ca PN-12345678 (sau doar cifrele).' }];
  const sameId = next.customerId && r.members.find((x, k2) => k2 !== i && x.customerId && x.customerId.replace(/\D/g, '') === next.customerId.replace(/\D/g, ''));
  if (sameId) return [409, { error: 'Member ID-ul ' + next.customerId + ' e deja la ' + sameId.name + '.' }];
  next.edited = [...edited];
  if (i < 0) {
    // a new member: an id that no one else has
    let nid = slug(next.name), n = 1;
    while (r.members.some((x) => x.id === nid)) nid = slug(next.name) + '-' + (++n);
    next.id = nid;
    next.added = true;
    r.members.push(next);
  } else {
    // a renamed member keeps their id, so links to the profile keep working; mentees follow the new name
    if (before.name !== next.name) r.members.forEach((x) => { if (x.mentor === before.name) x.mentor = next.name; });
    r.members[i] = next;
  }
  await writeRoster(r);
  if (i >= 0 && before.name !== next.name) await renameInHistory([[before.name, next.name]]);
  if (i < 0 || before.name !== next.name) await syncAgendaMembers(r.members);
  return [200, { ok: true, member: withPathways(next) }];
}

async function savePathwaysCore(body) {
  if (!Array.isArray(body.edu)) return [400, { error: 'Trimite lista Pathways a membrului.' }];
  const r = await readRoster();
  const member = r.members.find((x) => x.id === str(body.id, 80));
  if (!member) return [404, { error: 'Membrul nu există.' }];
  const next = Object.assign({}, member, { edu: cleanEdu(body.edu) });
  next.edited = [...new Set([...(member.edited || []), 'edu'])];
  r.members[r.members.indexOf(member)] = next;
  await writeRoster(r);
  return [200, { ok: true, member: withPathways(next) }];
}

// The planner history keeps names; a renamed member takes their roles along. pairs: [[old name, new name]]
async function renameInHistory(pairs) {
  const h = await readHistory();
  const to = {};
  pairs.forEach(([a, b]) => { to[nameKey(a)] = b; });
  let changed = 0;
  h.meetings.forEach((m) => m.roles.forEach((r) => { const n = to[nameKey(r.name)]; if (n && n !== r.name) { r.name = n; changed++; } }));
  if (changed) await pipeline([['SET', k(HISTORY), JSON.stringify(h)]]);
}

async function deleteMember(req, res) {
  const [code, out] = await deleteMemberCore(parseBody(req));
  return res.status(code).json(out);
}
async function deleteMemberCore(body) {
  const r = await readRoster();
  const m = r.members.find((x) => x.id === str(body.id, 80));
  if (!m) return [404, { error: 'Membrul nu există.' }];
  r.members = r.members.filter((x) => x !== m);
  r.members.forEach((x) => { if (x.mentor === m.name) x.mentor = ''; });
  // the next import starts with them unticked, like the ones left out on import
  r.leftOut = [...new Set([...(r.leftOut || []), nameKey(m.fullName || m.name)])].slice(0, MAX_MEMBERS);
  await writeRoster(r);
  await syncAgendaMembers(r.members);
  return [200, { ok: true, name: m.name }];
}

// One field for many members at once (a column pasted from Excel, matched to members in the browser)
const FILLABLE = ['memberSince', 'joined', 'paidUntil', 'birthday', 'mentor'];
async function fillField(req, res) {
  const body = parseBody(req);
  const field = String(body.field || '');
  if (!FILLABLE.includes(field)) return res.status(400).json({ error: 'Câmp necunoscut.' });
  const items = (Array.isArray(body.items) ? body.items : []).slice(0, MAX_MEMBERS);
  const r = await readRoster();
  let changed = 0;
  items.forEach((it) => {
    const m = r.members.find((x) => x.id === str(it && it.id, 80));
    if (!m) return;
    const val = cleanMember(Object.assign({}, m, { [field]: it.value }))[field];
    if (!val || val === m[field]) return;
    m[field] = val;
    m.edited = [...new Set([...(m.edited || []), field])];
    changed++;
  });
  if (changed) await writeRoster(r);
  return res.status(200).json({ ok: true, changed });
}

module.exports = async function handler(req, res) {
  require('./_lib/spelling').wrapJson(res);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const action = req.query.action;
  try {
    // Vercel Cron (Bearer CRON_SECRET): birthdays of the coming week, club anniversaries of the month
    if (action === 'weekly-reminder' && req.method === 'GET') return await sendReminder(req, res, 'weekly');
    if (action === 'monthly-reminder' && req.method === 'GET') return await sendReminder(req, res, 'monthly');
    if (req.method === 'POST' && !sameOrigin(req)) return res.status(403).json({ error: 'Origine invalidă.' });
    if (!isAuthed(req)) return res.status(401).json({ error: 'Neautentificat.' });
    if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată.' });

    if (action === 'roster' && req.method === 'GET') {
      const r = await readRoster();
      return res.status(200).json({ updated: r.updated, members: r.members.map(withPathways), leftOut: r.leftOut || [] });
    }
    if (action === 'import' && req.method === 'POST') return await importRoster(req, res);
    if (action === 'reminder-test' && req.method === 'POST') {
      const r = await sendTest(parseBody(req).kind);
      return res.status(r.ok ? 200 : 502).json(r);
    }
    if (action === 'club' && req.method === 'GET') return res.status(200).json(await clubOverview());
    if (action === 'save' && req.method === 'POST') return await saveMember(req, res);
    if (action === 'delete' && req.method === 'POST') return await deleteMember(req, res);
    if (action === 'fill' && req.method === 'POST') return await fillField(req, res);
    if (action === 'history' && req.method === 'GET') {
      const h = await readHistory();
      // ?full=1: the whole history as the same file the import takes, to move it to another deployment
      if (req.query.full === '1') return res.status(200).json({ kind: 'tm-roles-history', meetings: h.meetings });
      return res.status(200).json(historyInfo(h));
    }
    if (action === 'history' && req.method === 'POST') return await saveHistory(req, res);
    if (action === 'profile' && req.method === 'GET') {
      const r = await readRoster();
      const m = r.members.find((x) => x.id === String(req.query.id || ''));
      if (!m) return res.status(404).json({ error: 'Membrul nu există.' });
      const roles = rolesFor(m, await allMeetings());
      return res.status(200).json({ member: withPathways(m), history: roles.history, upcoming: roles.upcoming });
    }
    return res.status(400).json({ error: 'Acțiune necunoscută.' });
  } catch (err) {
    console.error('members:', err);
    return res.status(500).json({ error: 'Eroare server: ' + err.message });
  }
};
// The dashboard home reuses the club overview for the role counts (saved agendas + planner history)
module.exports.clubOverview = clubOverview;
module.exports.TOP_RESET_DATE = TOP_RESET_DATE;
module.exports.saveMemberCore = saveMemberCore;
module.exports.savePathwaysCore = savePathwaysCore;
module.exports.deleteMemberCore = deleteMemberCore;
module.exports.importClubListCore = importClubListCore;
module.exports.readRoster = readRoster;
module.exports.withPathways = withPathways;
module.exports.PATHS = PATHS;
module.exports.allMeetings = allMeetings;
module.exports.rolesFor = rolesFor;
module.exports.speakerPaths = speakerPaths;
module.exports.nameKey = nameKey;
module.exports.allAgendas = allAgendas;
