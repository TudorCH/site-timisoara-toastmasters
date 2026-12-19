// One calendar event as an .ics file (RFC 5545), for "Adaugă în calendar" in MyToast. iPhone opens it straight
// in Calendar; Android, Outlook and desktop apps import it. Times are Bucharest time (with its time zone
// rules included, for Outlook); an event without a time is an all-day event.
//   { uid, title, date 'YYYY-MM-DD', end 'YYYY-MM-DD' | '' (last day), time 'HH:MM' | '', endTime 'HH:MM' | '', minutes, place, desc, url }
//   Without endTime a timed event lasts `minutes`.
const TZ = [
  'BEGIN:VTIMEZONE', 'TZID:Europe/Bucharest',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0300', 'TZNAME:EEST', 'DTSTART:19700329T030000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0300', 'TZOFFSETTO:+0200', 'TZNAME:EET', 'DTSTART:19701025T040000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE',
];
const text = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Lines longer than 75 bytes are folded (a space starts each continuation), without splitting a character
function fold(line) {
  const out = [];
  let cur = '', bytes = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (bytes + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; bytes = 0; }
    cur += ch; bytes += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const ymd = (d) => d.replace(/-/g, '');
function addMinutes(date, time, minutes) {
  const [y, mo, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, h, mi + minutes));
  const p = (n) => String(n).padStart(2, '0');
  return `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}T${p(t.getUTCHours())}${p(t.getUTCMinutes())}00`;
}
function nextDay(date) {
  const [y, mo, d] = date.split('-').map(Number), t = new Date(Date.UTC(y, mo - 1, d + 1));
  return t.toISOString().slice(0, 10).replace(/-/g, '');
}

function build(e) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const timed = /^\d{2}:\d{2}$/.test(e.time || '');
  const last = /^\d{4}-\d{2}-\d{2}$/.test(e.end || '') && e.end > e.date ? e.end : e.date;
  const endAt = /^\d{2}:\d{2}$/.test(e.endTime || '') ? addMinutes(last, e.endTime, 0)
    : last !== e.date ? addMinutes(last, '23:59', 0) : addMinutes(e.date, e.time || '00:00', e.minutes || 120);
  const when = timed
    ? [`DTSTART;TZID=Europe/Bucharest:${addMinutes(e.date, e.time, 0)}`, `DTEND;TZID=Europe/Bucharest:${endAt}`]
    : [`DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${nextDay(last)}`];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Timisoara Toastmasters//MyToast//RO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
    .concat(timed ? TZ : [])
    .concat(['BEGIN:VEVENT', `UID:${e.uid}@timisoaratoastmasters.ro`, `DTSTAMP:${stamp}`], when, [`SUMMARY:${text(e.title)}`])
    .concat(e.place ? [`LOCATION:${text(e.place)}`] : [])
    .concat(e.place && e.geo ? [`GEO:${e.geo.lat};${e.geo.lng}`] : [])
    .concat(e.desc ? [`DESCRIPTION:${text(e.desc)}`] : [])
    .concat(e.url ? [`URL:${e.url}`] : [])
    .concat(['END:VEVENT', 'END:VCALENDAR']);
  return lines.map(fold).join('\r\n') + '\r\n';
}

module.exports = { build };
