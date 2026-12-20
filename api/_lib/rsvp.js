// Answers to the club's calendar events (MyToast > Calendar), and the reminder emails.
//   dash:rsvp:<event id>   hash  member id -> { name, st, guests: [{ name, st, by }], at }
//     st: 'vin' (coming) | 'poate' (interested, maybe) | 'nu' (can't make it)
//     a guest a member brings waits for an officer: 'cerut' -> 'aprobat' | 'respins'; an officer's own guests are approved
// Emails (Vercel Cron, daily): two days before, the invited members who have not answered are asked, with one-click
// links; the day before, those coming or maybe coming get a reminder. Each email at most once per event and day.
// The one-click links carry a signed token (event, member, answer) valid until the event's last day; the link opens a
// page with a confirm button, so mail scanners that open links do not answer for anyone.
const { pipeline, k, hmac, secret } = require('./store');

const ST = ['vin', 'poate', 'nu'];
const ST_LABEL = { vin: 'Vin', poate: 'Sunt interesat(ă)', nu: 'Nu ajung' };
const GUESTS_MAX = 5;
const parseJson = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const str = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const nameKey = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1).sort().join(' ');
const lastDay = (e) => e.end || e.date;
const pairs = (arr) => { const o = {}; if (Array.isArray(arr)) for (let i = 0; i < arr.length; i += 2) o[arr[i]] = arr[i + 1]; return o; };

// The answers of some events: { eventId: { memberId: entry } }
async function readMany(ids) {
  if (!ids.length) return {};
  const out = await pipeline(ids.map((id) => ['HGETALL', k('dash:rsvp:' + id)]));
  const map = {};
  ids.forEach((id, i) => {
    const raw = out[i] && !Array.isArray(out[i]) && typeof out[i] === 'object' ? out[i] : pairs(out[i]);
    map[id] = {};
    Object.keys(raw).forEach((m) => { const v = parseJson(raw[m]); if (v && ST.includes(v.st)) map[id][m] = v; });
  });
  return map;
}
const readOne = async (id) => (await readMany([id]))[id] || {};
const write = (evId, memberId, entry) => pipeline([['HSET', k('dash:rsvp:' + evId), memberId, JSON.stringify(entry)]]);

// The member's guests: names kept from before keep their status; new ones wait for an officer (approved when an officer adds them)
function cleanGuests(input, old, officer, by) {
  const prev = {};
  (old || []).forEach((g) => { prev[nameKey(g.name)] = g; });
  const seen = new Set();
  return (Array.isArray(input) ? input : []).map((g) => str(typeof g === 'string' ? g : g && g.name, 60)).filter((n) => {
    const key = nameKey(n);
    if (!n || !key || seen.has(key)) return false;
    seen.add(key); return true;
  }).slice(0, GUESTS_MAX).map((n) => {
    const p = prev[nameKey(n)];
    return p ? { name: n, st: p.st, by: p.by || '' } : { name: n, st: officer ? 'aprobat' : 'cerut', by: officer ? by : '' };
  });
}

// What the calendar shows for an event: my answer and the counts (approved guests count as coming)
function summary(entries, s, officer) {
  const list = Object.values(entries || {});
  const mine = (entries || {})[s.id] || null;
  const guests = (st) => list.reduce((n, e) => n + (e.st === 'nu' ? 0 : (e.guests || []).filter((g) => g.st === st).length), 0);
  return {
    me: mine ? mine.st : '', vin: list.filter((e) => e.st === 'vin').length, poate: list.filter((e) => e.st === 'poate').length,
    nu: list.filter((e) => e.st === 'nu').length, guests: guests('aprobat'), pending: officer ? guests('cerut') : 0,
  };
}
// The list in the event's window: everyone sees who answered; guests: officers see all with their status,
// members the approved ones and their own
function detail(entries, s, officer) {
  return Object.keys(entries || {}).map((mid) => {
    const e = entries[mid], own = mid === s.id;
    const guests = e.st === 'nu' ? [] : (e.guests || []).filter((g) => officer || own || g.st === 'aprobat');
    return Object.assign({ name: e.name, st: e.st, guests, at: e.at || 0 }, officer ? { member: mid } : {}, own ? { mine: true } : {});
  }).sort((a, b) => ST.indexOf(a.st) - ST.indexOf(b.st) || a.name.localeCompare(b.name, 'ro'));
}

// ── One-click answers from the emails ──
const b64 = (s) => Buffer.from(s).toString('base64url');
function token(evId, memberId, st, until) {
  const p = b64(JSON.stringify({ e: evId, m: memberId, s: st, u: until }));
  return p + '.' + hmac(secret(), 'rsvp:' + p).slice(0, 32);
}
function readToken(t, today) {
  const [p, sig] = String(t || '').split('.');
  if (!p || !sig || sig !== hmac(secret(), 'rsvp:' + p).slice(0, 32)) return null;
  const v = parseJson(Buffer.from(p, 'base64url').toString());
  if (!v || !ST.includes(v.s) || !/^[a-f0-9]{12}$/.test(v.e || '') || !v.m || (v.u && v.u < today)) return null;
  return v;
}

const hEsc = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// The event's place on Google Maps: the exact place when it was picked from the suggestions (placeId), else a search
// for the text. None for an online event. The same link as mapsUrl in dashboard.js.
const mapsUrl = (e) => (!e.place || /\b(online|zoom|meet|teams)\b/i.test(e.place) ? ''
  : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.place) + (e.placeId ? '&query_place_id=' + encodeURIComponent(e.placeId) : ''));
const placeHtml = (e, style) => { const u = mapsUrl(e); return u ? `<a href="${hEsc(u)}"${style ? ` style="${style}"` : ''}>${hEsc(e.place)}</a>` : hEsc(e.place); };
// The small page the email links open: the answer to confirm, then the result
function page(title, body) {
  return `<!DOCTYPE html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${hEsc(title)} | Timișoara Toastmasters</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1b26;font:16px/1.5 Inter,Arial,sans-serif;color:#fff;padding:20px;box-sizing:border-box}
.c{max-width:440px;width:100%;background:#0f2a3b;border:1px solid rgba(242,223,116,.3);border-radius:20px;padding:26px}h1{font-size:21px;margin:0 0 6px}p{color:#cbd5e1;margin:6px 0 16px}
button,a.b{display:block;width:100%;box-sizing:border-box;text-align:center;padding:12px;border:0;border-radius:12px;background:#f2df74;color:#0b1b26;font:700 15px Inter,Arial,sans-serif;cursor:pointer;text-decoration:none;margin-top:8px}
a.g{background:transparent;color:#f2df74;border:1px solid rgba(242,223,116,.4)}</style></head><body><div class="c">${body}</div></body></html>`;
}

// ── Emails ──
const RO_DAYS = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
const RO_MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const roDay = (ymd) => { const d = new Date(ymd + 'T12:00:00Z'); return `${RO_DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${RO_MONTHS[d.getUTCMonth()]}`; };
const plusDays = (ymd, n) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const when = (e) => roDay(e.date) + (e.end ? ' – ' + roDay(e.end) : '') + (e.time && !e.allDay ? ', ora ' + e.time + (e.endTime ? '–' + e.endTime : '') : '');
const SITE = 'https://timisoaratoastmasters.ro';

// Who is invited, as roster members with an email: everyone for 'toti'/'membri', the board, or the named people
function invited(e, members, officers) {
  const offKeys = new Set(Object.values(officers || {}).filter(Boolean).map(nameKey));
  return members.filter((m) => (m.emails || []).length && (
    e.aud === 'ofiteri' ? offKeys.has(nameKey(m.name))
      : e.aud === 'persoane' ? (e.people || []).some((n) => nameKey(n) === nameKey(m.name)) : true));
}
function mail(e, m, kind, entry) {
  const first = String(m.name || '').split(' ')[0];
  const until = lastDay(e);
  const link = (st) => `${SITE}/api/dash?action=rsvp-mail&t=${token(e.id, m.id, st, until)}`;
  const ask = kind === 'ask';
  const subject = ask ? `Vii la „${e.title}”? (${roDay(e.date)})` : `Mâine: ${e.title}`;
  const intro = ask ? 'Ești invitat(ă) la un eveniment al clubului. Ne spui dacă vii? Un click e de ajuns.'
    : `Îți amintim de evenimentul de mâine${entry && entry.st === 'poate' ? ', la care ai spus că ești interesat(ă)' : ''}.`;
  const guests = entry && (entry.guests || []).filter((g) => g.st === 'aprobat').map((g) => g.name);
  const lines = [['Când', when(e)], e.place ? ['Unde', e.place] : null, guests && guests.length ? ['Vin cu tine', guests.join(', ')] : null].filter(Boolean);
  const btn = (st, primary) => `<a href="${link(st)}" style="display:inline-block;margin:4px 6px 4px 0;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:700;${primary ? 'background:#f2df74;color:#0b1b26' : 'background:#eef2f6;color:#0f1c26'}">${ST_LABEL[st]}</a>`;
  const buttons = ask ? btn('vin', true) + btn('poate') + btn('nu')
    : (entry && entry.st === 'poate' ? btn('vin', true) : '') + btn('nu');
  const html = `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0f1c26;max-width:560px">
<p>Bună${first ? ', ' + hEsc(first) : ''}!</p><p>${hEsc(intro)}</p>
<p style="font-size:18px;font-weight:700;margin:18px 0 6px;color:#004165">${hEsc(e.title)}</p>
${lines.map(([a, b]) => `<div><span style="color:#64748b">${a}:</span> ${a === 'Unde' ? placeHtml(e, 'color:#004165') : hEsc(b)}</div>`).join('')}
${e.desc ? `<p style="white-space:pre-wrap;color:#334155">${hEsc(e.desc)}</p>` : ''}
<p style="margin-top:18px">${ask ? 'Răspunsul tău:' : 'Dacă s-a schimbat ceva:'}</p><div>${buttons}</div>
<p style="margin-top:16px"><a href="${SITE}/mytoast#calendar" style="color:#004165">Vezi evenimentul în MyToast</a> (acolo poți adăuga și invitați).</p>
<p style="color:#64748b;font-size:12.5px;margin-top:22px">Mesaj automat de la Timișoara Toastmasters. Primești mailuri doar pentru evenimentele la care ești invitat(ă); „Nu ajung” le oprește pentru acest eveniment.</p></div>`;
  const text = [`Bună${first ? ', ' + first : ''}!`, '', intro, '', e.title, ...lines.map(([a, b]) => `${a}: ${b}`), ...(mapsUrl(e) ? [`Hartă: ${mapsUrl(e)}`] : []), '',
    ...(ask ? ['vin', 'poate', 'nu'] : (entry && entry.st === 'poate' ? ['vin', 'nu'] : ['nu'])).map((st) => `${ST_LABEL[st]}: ${link(st)}`), '', `MyToast: ${SITE}/mytoast#calendar`].join('\n');
  return { to: m.emails.slice(0, 2), subject, html, text };
}
// The emails due today: { ask: two days before, to the invited without an answer; remind: the day before, to those coming }
async function due(events, members, officers, today) {
  const in1 = plusDays(today, 1), in2 = plusDays(today, 2);
  const list = events.filter((e) => e.date === in1 || e.date === in2);
  const answers = await readMany(list.map((e) => e.id));
  const out = [];
  list.forEach((e) => {
    const ans = answers[e.id] || {};
    const kind = e.date === in2 ? 'ask' : 'remind';
    const people = invited(e, members, officers);
    people.forEach((m) => {
      const entry = ans[m.id];
      if (kind === 'ask' ? entry : !entry || entry.st === 'nu') return;
      out.push({ e, m, kind, key: `rsvp:mail:${e.id}:${kind}:${m.id}`, msg: mail(e, m, kind, entry) });
    });
  });
  return out;
}

module.exports = { ST, ST_LABEL, readMany, readOne, write, cleanGuests, summary, detail, token, readToken, page, hEsc, mapsUrl, placeHtml, due, invited, mail, roDay, when, lastDay, nameKey };
