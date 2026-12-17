// The club's event plan for 2026-2027 (Robert's "calendar 2026-2027 events" sheet), shown in the MyToast
// calendar next to the events officers add there. An officer who edits one saves a copy in the database,
// which then wins; deleting one leaves a marker so it stays gone. A day that already has an event
// added by hand skips the planned one, so nothing shows twice.
const crypto = require('crypto');

// [date, kind, title, who, place, note]   kind: sedinta | concurs | social | training | altul
const PLAN = [
  ['2026-07-19', 'social', 'Finala Cupei Mondiale', 'Robert și Tudor', 'Acasă la Sorin'],
  ['2026-08-01', 'social', 'Grătar', 'Ionuț'],
  ['2026-08-08', 'social', 'Seară de poker', 'Daniel'],
  ['2026-08-22', 'sedinta', 'Ședință comună cu Miele', 'Robert'],
  ['2026-09-02', 'sedinta', 'Prezentarea site-ului Timișoara Toastmasters', 'Tudor'],
  ['2026-09-19', 'training', 'Workshop de jurizare', 'Adriana'],
  ['2026-10-03', 'concurs', 'Concursul de club: discursuri umoristice și Table Topics'],
  ['2026-10-13', 'training', 'Speaker support', 'Olga Lancea'],
  ['2026-10-14', 'sedinta', 'Moment educațional: „DON\'T” la roluri', 'Andrada'],
  ['2026-10-16', 'social', 'Seară de film', 'Bianca'],
  ['2026-10-17', 'concurs', 'Concursul de arie: discursuri umoristice și Table Topics'],
  ['2026-10-21', 'sedinta', 'Ședința „Celebrăm Toastmasters International”', 'Robert'],
  ['2026-10-24', 'training', 'Workshop „Cum să vorbești în fața unei camere / social media”', 'Lavinia și Sorin', '', 'De văzut: și o întâlnire de mentorat?'],
  ['2026-10-28', 'sedinta', 'Ședință specială cu directorul de arie + Halloween', 'Adriana'],
  ['2026-11-04', 'sedinta', 'Moment educațional', 'Olga'],
  ['2026-11-07', 'concurs', 'Concurs (ziua 1)'],
  ['2026-11-08', 'concurs', 'Concurs (ziua 2)'],
  ['2026-11-14', 'training', 'Workshop de dezbateri (Debate)'],
  ['2026-11-15', 'training', 'Workshop „Cum vorbești în fața unei echipe”'],
  ['2026-11-18', 'sedinta', 'Ședință de dezbateri (Debate)'],
  ['2026-11-21', 'social', 'Discuții la prosecco', 'Lavinia'],
  ['2026-11-26', 'altul', 'Ghidul mentorului'],
  ['2026-12-02', 'sedinta', 'Ședință tematică de Ziua României', '', '', 'Poate și ședință comună cu un club din București.'],
  ['2026-12-16', 'social', 'Majoratul Timișoara Toastmasters: 18 ani'],
  ['2027-01-16', 'training', 'Workshop de negociere', 'Mihaela Cristina'],
  ['2027-01-23', 'social', 'Trivia', 'Robert'],
  ['2027-02-13', 'social', 'Trivia Time'],
  ['2027-02-20', 'sedinta', 'Ședință comună cu Tunisia'],
  ['2027-03-17', 'sedinta', 'Ruleta de discursuri', 'Robert'],
  ['2027-03-20', 'social', 'Echinox: Treasure Hunt', 'Sergiu Spătar'],
  ['2027-04-15', 'sedinta', 'Ședință comună cu India'],
  ['2027-06-05', 'sedinta', 'Ședință comună cu Szeged'],
];

// Stable ids (12 hex characters, like the ones the calendar makes) so an edit replaces the planned event
const SEED = PLAN.map(([date, kind, title, who, place, note]) => ({
  id: crypto.createHash('sha256').update('club-plan:' + date + ':' + title).digest('hex').slice(0, 12),
  date, end: '', allDay: false, time: '', endTime: '', title, place: place || '', kind, aud: 'toti', people: [],
  desc: [who ? 'Organizează: ' + who + '.' : '', note || ''].filter(Boolean).join(' '), link: '', plan: true,
}));
const SEED_IDS = new Set(SEED.map((e) => e.id));

// stored: the list from the database (may hold { id, hidden: true } markers for deleted planned events)
function withPlan(stored) {
  const list = Array.isArray(stored) ? stored : [];
  const taken = new Set(list.map((e) => e.id));
  // every day an event added by hand covers (all of a several-day one)
  const days = new Set();
  list.filter((e) => !e.hidden).forEach((e) => {
    for (let d = new Date(e.date + 'T12:00:00Z'), n = 0; n <= 60 && d.toISOString().slice(0, 10) <= (e.end || e.date); d.setUTCDate(d.getUTCDate() + 1), n++) days.add(d.toISOString().slice(0, 10));
  });
  return list.filter((e) => !e.hidden)
    .concat(SEED.filter((e) => !taken.has(e.id) && !days.has(e.date)))
    .sort((a, b) => (a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1));
}

module.exports = { SEED, SEED_IDS, withPlan };
