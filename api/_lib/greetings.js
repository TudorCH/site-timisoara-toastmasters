// Greeting emails: Christmas for the whole club (sent once, by the daily cron, on CHRISTMAS_DAY) and the birthday
// card (each member, on the day, by the same cron). All of them are from the club, never from one person.
const { hEsc } = require('./rsvp');
const SITE = 'https://timisoaratoastmasters.ro';
const CHRISTMAS_DAY = '2026-12-25';   // a new year needs a new date here, so nothing goes out by surprise

const firstName = (m) => String((m && m.name) || '').trim().split(/\s+/)[0] || '';
// Tables and inline styles only: email clients ignore the rest
function card(o) {
  const p = (t) => `<p style="margin:0 0 16px">${hEsc(t)}</p>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${o.page}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border-radius:18px;overflow:hidden;font-family:Inter,Arial,sans-serif">
<tr><td align="center" bgcolor="${o.head}" style="background:${o.head};padding:34px 24px 30px">
<div style="font-size:44px;line-height:1.2">${o.icon}</div>
<div style="margin-top:12px;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:1.25;font-weight:700;color:#ffffff">${hEsc(o.title)}</div>
</td></tr>
<tr><td style="height:5px;line-height:5px;font-size:0;background:${o.line}">&nbsp;</td></tr>
<tr><td style="padding:28px 30px 12px;font-size:16px;line-height:1.6;color:#22303a">${p(o.hi)}${o.body.map(p).join('')}
<p style="margin:22px 0 16px">${o.sign.map(hEsc).join('<br>')}</p></td></tr>
${o.link ? `<tr><td align="center" style="padding:4px 30px 28px"><a href="${o.link[1]}" style="display:inline-block;background:${o.head};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 24px;border-radius:999px">${hEsc(o.link[0])}</a></td></tr>` : ''}
</table></td></tr></table>`;
}
const msg = (to, subject, o) => ({ to, subject, html: card(o), text: [o.hi, ...o.body, o.sign.join('\n'), ...(o.link ? [`${o.link[0]}: ${o.link[1]}`] : [])].join('\n\n') });

function christmas(m) {
  const f = firstName(m);
  return msg((m.emails || []).slice(0, 1), `Crăciun fericit${f ? ', ' + f : ''}! 🎄`, {
    page: '#f5f0e6', head: '#146b47', line: '#c8102e', icon: '🎄', title: 'Crăciun fericit!',
    hi: `Dragă ${f || 'coleg de club'},`,
    body: ['Îți dorim un Crăciun liniștit, cu oameni dragi aproape, mâncare bună și povești spuse pe îndelete, fără cronometru și fără cartonaș roșu.',
      'Îți mulțumim că faci parte din clubul nostru. Discursurile, rolurile și aplauzele tale fac din serile de miercuri un loc în care ne întoarcem cu drag.',
      'Odihnește-te, bucură-te de sărbătoare și ne revedem cu povești noi.'],
    sign: ['Cu drag,', 'Timișoara Toastmasters'], link: ['Deschide MyToast', SITE + '/mytoast'],
  });
}
function birthday(m) {
  const f = firstName(m);
  return msg((m.emails || []).slice(0, 1), `La mulți ani${f ? ', ' + f : ''}! 🎂`, {
    page: '#eef3f7', head: '#004165', line: '#f2df74', icon: '🎂', title: `La mulți ani${f ? ', ' + f : ''}!`,
    hi: `Dragă ${f || 'coleg de club'},`,
    body: ['Astăzi scena e a ta, iar aplauzele sunt toate pentru tine.',
      'Îți dorim un an cu sănătate, cu oameni buni alături și cu multe momente pe care să le povestești cu zâmbetul pe buze. Să ai curaj pentru planurile mari și răgaz pentru bucuriile mici.',
      'Azi nu te cronometrează nimeni, așa că sărbătorește cât vrei!'],
    sign: ['Cu drag,', 'Timișoara Toastmasters'],
  });
}
// What the cron sends today: one email per member with an address, each under its own once-only key
const christmasDue = (members, today) => (today !== CHRISTMAS_DAY ? [] : members.filter((m) => m.id && (m.emails || []).length)
  .map((m) => ({ kind: 'christmas', key: `greet:xmas:${today.slice(0, 4)}:${m.id}`, msg: christmas(m) })));

// Birthdays are kept as DD.MM; 29 February is greeted on the 28th when the year has no 29th
function birthdaysDue(members, today) {
  const [y, mm, dd] = today.split('-'), leap = new Date(Date.UTC(+y, 1, 29)).getUTCMonth() === 1;
  const days = [`${dd}.${mm}`].concat(mm === '02' && dd === '28' && !leap ? ['29.02'] : []);
  return members.filter((m) => m.id && (m.emails || []).length && days.includes(m.birthday))
    .map((m) => ({ kind: 'birthday', key: `greet:bday:${y}:${m.id}`, msg: birthday(m) }));
}

module.exports = { christmas, birthday, christmasDue, birthdaysDue, CHRISTMAS_DAY };
