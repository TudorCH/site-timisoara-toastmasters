// Email reminders for the VP Membership and the VP Public Relations (Vercel Cron, see vercel.json):
//   Sundays: birthdays in the coming Monday-Sunday, only when there are any.
//   1st of the month: who reaches N years in the club this month (from "membru din", else the join date).
// Sent to REMINDER_TO (comma-separated), else to the emails of the two from the roster.
// The cron calls them with "Authorization: Bearer CRON_SECRET"; each period is sent at most once.
const { configured, pipeline, k, day } = require('./store');
const { safeEqual } = require('./auth');

const parseJson = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const nameKey = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1).sort().join(' ');

async function sendMail(msg) {
  msg = Object.assign({}, msg, require('./spelling').fixDeep({ subject: msg.subject, text: msg.text, html: msg.html }));
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  // RESEND_FROM, else the FROM_EMAIL the contact form already uses (a bare address gets the club's name)
  const raw = process.env.RESEND_FROM || process.env.FROM_EMAIL || 'onboarding@resend.dev';
  const from = /</.test(raw) ? raw : `Timișoara Toastmasters <${raw.trim()}>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({ from }, msg)),
  });
  if (!r.ok) console.error('resend:', r.status, await r.text().catch(() => ''));
  return r.ok;
}
// Several personal emails in one call (Resend batch, at most 100 each); true when Resend took them
async function sendBatch(msgs) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !msgs.length) return false;
  const raw = process.env.RESEND_FROM || process.env.FROM_EMAIL || 'onboarding@resend.dev';
  const from = /</.test(raw) ? raw : `Timișoara Toastmasters <${raw.trim()}>`;
  const fix = require('./spelling').fixDeep;
  for (let i = 0; i < msgs.length; i += 100) {
    const body = msgs.slice(i, i + 100).map((m) => Object.assign({ from }, m, fix({ subject: m.subject, text: m.text, html: m.html })));
    const r = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!r.ok) { console.error('resend batch:', r.status, await r.text().catch(() => '')); return false; }
  }
  return true;
}

const RO_DAYS = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
const RO_MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const utc = (ymd) => new Date(ymd + 'T12:00:00Z');
const roDay = (ymd) => { const d = utc(ymd); return `${RO_DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${RO_MONTHS[d.getUTCMonth()]}`; };
const yrs = (n) => (n === 1 ? '1 an' : n < 20 ? `${n} ani` : `${n} de ani`);

function weekAhead(today) {
  const d = utc(today);
  do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== 1);
  const out = [];
  for (let i = 0; i < 7; i++) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  return out;
}
const byDate = (a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.name.localeCompare(b.name, 'ro'));
function birthdaysIn(members, days) {
  const out = [];
  members.forEach((m) => {
    if (!/^\d{2}\.\d{2}$/.test(m.birthday || '')) return;
    const [dd, mm] = m.birthday.split('.');
    const hit = days.find((x) => x.slice(5) === `${mm}-${dd}`);
    if (hit) out.push({ date: hit, name: m.name });
  });
  return out.sort(byDate);
}
function anniversariesIn(members, ym) {
  const [y, mo] = ym.split('-');
  const out = [];
  members.forEach((m) => {
    const since = isDate(m.memberSince) ? m.memberSince : isDate(m.joined) ? m.joined : '';
    if (!since || since.slice(5, 7) !== mo) return;
    const years = +y - +since.slice(0, 4);
    if (years >= 1) out.push({ date: `${y}-${since.slice(5)}`, name: m.name, years, since });
  });
  return out.sort(byDate);
}

// The roster, the VP Membership and the VP Public Relations: from the agenda settings, else the club position in the roster
// (for VPPR, else the name MyToast itself starts with, DEFAULT_OFFICERS in api/dash.js)
async function club() {
  const [raw, rawSettings] = await pipeline([['GET', k('members:roster')], ['GET', k('agenda:settings')]]);
  const r = parseJson(raw) || {};
  const members = Array.isArray(r.members) ? r.members : [];
  const settings = parseJson(rawSettings) || {};
  const named = settings.club && settings.club.officers && settings.club.officers.vpm;
  const vpm = (named && members.find((m) => nameKey(m.name) === nameKey(named)))
    || members.find((m) => /membership/i.test(m.position || '')) || null;
  const byName = (n) => (n && members.find((m) => nameKey(m.name) === nameKey(n))) || null;
  const vppr = byName(settings.club && settings.club.officers && settings.club.officers.vppr)
    || members.find((m) => /public relations|\bpr\b/i.test(m.position || '')) || byName('Lavinia Borza');
  return { members, vpmName: named || (vpm && vpm.name) || '', vpm, vppr };
}
function recipients(vpm, vppr) {
  const to = (process.env.REMINDER_TO || '').split(/[\s,;]+/).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  return to.length ? to : [...new Set([vpm, vppr].flatMap((m) => ((m && m.emails) || []).slice(0, 2)))];
}

const hEsc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function mailBody(hi, intro, groups) {
  const foot = 'Mesaj automat de pe site-ul Timișoara Toastmasters.';
  const text = [hi, '', intro, '', ...groups.map((g) => `${g.t}\n${g.lines.map((l) => '  ' + l).join('\n')}`), '', foot].join('\n');
  const html = `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0f1c26;max-width:560px">
<p>${hEsc(hi)}</p><p>${hEsc(intro)}</p>
${groups.map((g) => `<p style="margin:16px 0 4px;font-weight:700;color:#004165">${hEsc(g.t)}</p>${g.lines.map((l) => `<div style="padding:2px 0">${hEsc(l)}</div>`).join('')}`).join('')}
<p style="color:#64748b;font-size:12.5px;margin-top:22px">${foot}</p></div>`;
  return { text, html };
}

// kind: 'weekly' (birthdays of the coming week) or 'monthly' (club anniversaries of this month)
// extra: members added only for this plan (the test email uses one when there is no real event)
async function reminderPlan(kind, today = day(), extra = []) {
  const c = await club();
  const { vpmName, vpm, vppr } = c;
  const members = c.members.concat(extra);
  const to = recipients(vpm, vppr);
  const firsts = [...new Set([vpmName, vppr && (vppr.emails || []).length ? vppr.name : ''].filter(Boolean))].map((n) => n.split(' ')[0]);
  const hi = `Bună${firsts.length ? ', ' + firsts.join(' și ') : ''}!`;
  const groupsOf = (events, line) => [...new Set(events.map((e) => e.date))]
    .map((d) => ({ t: roDay(d), lines: events.filter((e) => e.date === d).map(line) }));
  if (kind === 'monthly') {
    const ym = today.slice(0, 7), month = RO_MONTHS[+ym.slice(5) - 1];
    const events = anniversariesIn(members, ym);
    const n = events.length;
    const subject = `Aniversări în club în ${month}: ${n} ${n === 1 ? 'membru' : 'membri'}`;
    return Object.assign({ key: 'reminder:month:' + ym, events, to, subject },
      // one group for the whole month: "membru din" counts by month, the day carries no meaning
      mailBody(hi, `Iată cine împlinește ani în club în ${month}.`, n ? [{ t: month.charAt(0).toUpperCase() + month.slice(1), lines: events.map((e) => `🎉 ${e.name}, ${yrs(e.years)} în club`) }] : []));
  }
  const days = weekAhead(today);
  const events = birthdaysIn(members, days);
  const d0 = utc(days[0]), d6 = utc(days[6]);
  const range = d0.getUTCMonth() === d6.getUTCMonth() ? `${d0.getUTCDate()}-${d6.getUTCDate()} ${RO_MONTHS[d6.getUTCMonth()]}`
    : `${d0.getUTCDate()} ${RO_MONTHS[d0.getUTCMonth()]} - ${d6.getUTCDate()} ${RO_MONTHS[d6.getUTCMonth()]}`;
  const n = events.length;
  const subject = `Zile de naștere ${range}: ${n} ${n === 1 ? 'membru' : 'membri'}`;
  return Object.assign({ key: 'reminder:week:' + days[0], days, events, to, subject },
    mailBody(hi, `Iată cine are zi de naștere săptămâna viitoare (${range}).`, groupsOf(events, (e) => `🎂 ${e.name}`)));
}

async function sendReminder(req, res, kind) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(String(req.headers.authorization || ''), `Bearer ${secret}`)) return res.status(401).json({ error: 'Neautorizat.' });
  if (!configured()) return res.status(503).json({ error: 'Baza de date nu e conectată.' });
  const plan = await reminderPlan(kind);
  if (!plan.events.length) return res.status(200).json({ ok: true, skipped: 'nothing this time' });   // no email when there is no one
  if (!plan.to.length) { console.error('reminder: no recipient (REMINDER_TO or the VPM email)'); return res.status(500).json({ error: 'Niciun destinatar.' }); }
  // Once per period, even if the cron is retried
  const [first] = await pipeline([['SET', k(plan.key), Date.now(), 'NX', 'EX', 40 * 86400]]);
  if (first !== 'OK') return res.status(200).json({ ok: true, skipped: 'already sent' });
  const ok = await sendMail({ to: plan.to, subject: plan.subject, text: plan.text, html: plan.html });
  if (!ok) await pipeline([['DEL', k(plan.key)]]);
  return res.status(ok ? 200 : 502).json({ ok, events: plan.events.length });
}

// Board test (/admin/membri): sends the email now, through Resend, to the same recipients, marked [TEST].
// Real data when there is any; else one example line, so the email always has content.
async function sendTest(kind) {
  kind = kind === 'monthly' ? 'monthly' : 'weekly';
  const today = day();
  let plan = await reminderPlan(kind, today);
  let example = false;
  if (!plan.events.length) {
    example = true;
    const ex = kind === 'monthly'
      ? { name: 'Membru (exemplu)', memberSince: `${+today.slice(0, 4) - 2}-${today.slice(5, 7)}-15` }
      : (() => { const d = weekAhead(today)[1]; return { name: 'Membru (exemplu)', birthday: `${d.slice(8, 10)}.${d.slice(5, 7)}` }; })();
    plan = await reminderPlan(kind, today, [ex]);
  }
  if (!plan.to.length) return { ok: false, error: 'Niciun destinatar: setează REMINDER_TO sau emailul VP Membership în listă.' };
  const note = example ? 'Acesta e un mail de test. Nu e nimic real de anunțat acum, așa că e un exemplu.' : 'Acesta e un mail de test, cu datele reale de acum.';
  const ok = await sendMail({
    to: plan.to, subject: '[TEST] ' + plan.subject,
    text: note + '\n\n' + plan.text,
    html: `<p style="font-family:Arial,sans-serif;font-size:13px;color:#806400;background:#fff8e1;padding:8px 12px;border-radius:8px">${hEsc(note)}</p>` + plan.html,
  });
  return ok ? { ok: true, recipients: plan.to.length, events: example ? 0 : plan.events.length, subject: '[TEST] ' + plan.subject }
    : { ok: false, error: process.env.RESEND_API_KEY ? 'Resend a refuzat mailul (vezi logurile).' : 'RESEND_API_KEY lipsește.' };
}

module.exports = { sendMail, sendBatch, reminderPlan, sendReminder, sendTest, weekAhead, birthdaysIn, anniversariesIn };
