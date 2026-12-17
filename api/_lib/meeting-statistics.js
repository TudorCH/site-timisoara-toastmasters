const SEED = {
  entries: [
    { date: '2026-07-01', speeches: 13, duration: 97, readyAvg: 6, improvAvg: 1.37, participants: 25, guests: 6, energy: 10, engagement: 10, quality: 10, notes: 'De trimis inainte fisele evaluatorilor' },
    { date: '2026-07-08', speeches: 13, duration: 95, readyAvg: 6, improvAvg: 1.54, participants: 21, guests: 4, energy: 8, engagement: 8, quality: 9, notes: '' },
    { date: '2026-07-15', speeches: 12, duration: 91, readyAvg: 6.49, improvAvg: 1.4, participants: 17, guests: 2, energy: 8, engagement: 10, quality: 9, notes: 'Evaluatorii sa se pregătească mai bine (adica daca ai scris vino cu foaie)' },
    { date: '2026-07-22', speeches: 14, duration: 100, readyAvg: 7.3, improvAvg: 1.4, participants: 23, guests: 8, energy: 7, engagement: 9, quality: 9, notes: 'Sa se faca agenda mai din timp mai ales daca toate rolurile sunt ocupate' },
    { date: '2026-07-29', speeches: 9, duration: 92, readyAvg: 7.5, improvAvg: 1.5, participants: 20, guests: 6, energy: 7, engagement: 6, quality: 7, notes: 'Sa facem in asa fel încât sa fim mult mai la subiect' },
    { date: '2026-08-05', speeches: 10, duration: 120, readyAvg: 7.15, improvAvg: 1.5, participants: 30, guests: 9, energy: 10, engagement: 10, quality: 9, notes: '' },
    { date: '2026-08-12', speeches: 10, duration: 96, readyAvg: 9.12, improvAvg: 2, participants: 20, guests: 4, energy: 10, engagement: 8, quality: 8, notes: 'vibe bun, energizerul a fost puțin prea intens pt unii oameni, subiecte faine tt, moment educational bun.' },
    { date: '2026-08-19', speeches: 14, duration: 95, readyAvg: 7.5, improvAvg: 1.3, participants: 22, guests: 8, energy: 7, engagement: 8, quality: 9, notes: '' },
    { date: '2026-08-26', speeches: 9, duration: 100, readyAvg: 8, improvAvg: 1.6, participants: 26, guests: 9, energy: 8, engagement: 9, quality: 8, notes: '' },
    { date: '2026-09-02', speeches: 15, duration: 114, readyAvg: 6.1, improvAvg: 1.5, participants: 15, guests: 4, energy: 8, engagement: 8, quality: 8, notes: '' },
    { date: '2026-09-09', speeches: 9, duration: 103, readyAvg: 10.1, improvAvg: 1.6, participants: 16, guests: 11, energy: 7, engagement: 9, quality: 8, notes: 'dorința crescuta de a vorbi' },
    { date: '2026-09-16', speeches: 12, duration: 100, readyAvg: 7, improvAvg: 1.7, participants: 17, guests: 4, energy: 9, engagement: 8, quality: 9, notes: '' },
    { date: '2026-09-23', speeches: 12, duration: 100, readyAvg: 7, improvAvg: 1.5, participants: 33, guests: 13, energy: 10, engagement: 9, quality: 9, notes: '' },
    { date: '2026-09-30', speeches: 7, duration: 140, readyAvg: 10, improvAvg: 1.6, participants: 17, guests: 3, energy: 8, engagement: 8, quality: 8, notes: '' },
    { date: '2026-10-07', speeches: 11, duration: 85, readyAvg: 8, improvAvg: 1.8, participants: 25, guests: 6, energy: 8, engagement: 7, quality: 9, notes: '' },
    { date: '2026-10-14', speeches: 9, duration: 97, readyAvg: 7, improvAvg: 1.5, participants: 25, guests: 5, energy: 8, engagement: 7, quality: 9, notes: '' },
    { date: '2026-10-21', speeches: 10, duration: 100, readyAvg: 8.3, improvAvg: 1.7, participants: 26, guests: 4, energy: 9, engagement: 8, quality: 8, notes: '' },
    { date: '2026-10-28', speeches: 20, duration: 100, readyAvg: 8, improvAvg: 1.6, participants: 28, guests: 2, energy: 10, engagement: 10, quality: 7, notes: 'atentie la cuvintele folosite, GE sa stie cum sa prezinte rolurile' },
    { date: '2026-11-04', speeches: 10, duration: 160, readyAvg: 8, improvAvg: 2, participants: 21, guests: 4, energy: 8, engagement: 10, quality: 10, notes: 'timpul enorm depasit' },
    { date: '2026-11-11', speeches: 8, duration: 130, readyAvg: 7.2, improvAvg: 1.3, participants: 35, guests: 15, energy: 9, engagement: 10, quality: 10, notes: '' },
    { date: '2026-11-18', speeches: 11, duration: 130, readyAvg: 6, improvAvg: 1.45, participants: 32, guests: 9, energy: 7, engagement: 8, quality: 9, notes: 'atentie la limbaj' },
    { date: '2026-11-25', speeches: 8, duration: 110, readyAvg: 7, improvAvg: 2, participants: 21, guests: 3, energy: 8, engagement: 10, quality: 8, notes: '' },
  ],
  monthlyNotes: {
    '2026-07': 'Rolurile sa fie mai bine executate (la evaluari)',
    '2026-08': 'Rolurile sa fie mai bine executate (la evaluari)',
    '2026-09': 'energizerul mai criticat, sa se simta mai inclusi',
    '2026-10': 'sedintele tematice au intrat bine, workshopuri foarte apreciate',
    '2026-11': 'grija la limbaj, discursuri la prosecco a fost vedeta. (debate reusit)',
  },
};

const PREPARED_SPEECHES_BY_DATE = {
  '2026-07-01': 2, '2026-07-08': 1, '2026-07-15': 1, '2026-07-22': 1, '2026-07-29': 3,
  '2026-08-05': 3, '2026-08-12': 1, '2026-08-19': 2, '2026-08-26': 3,
  '2026-09-02': 0, '2026-09-09': 1, '2026-09-16': 1, '2026-09-23': 0, '2026-09-30': 2,
  '2026-10-07': 1, '2026-10-14': 2, '2026-10-21': 1, '2026-10-28': 3,
  '2026-11-04': 2, '2026-11-11': 2, '2026-11-18': 6, '2026-11-25': 2,
};
// Prepared counts come from speaker assignments; the existing total supplies the improv remainder.
SEED.entries.forEach((entry) => {
  const prepared = PREPARED_SPEECHES_BY_DATE[entry.date];
  if (prepared != null) {
    entry.preparedSpeeches = prepared;
    entry.improvisedSpeeches = entry.speeches - prepared;
  }
});

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FIELDS = {
  speeches: { min: 0, max: 100, integer: true },
  preparedSpeeches: { min: 0, max: 50, integer: true },
  improvisedSpeeches: { min: 0, max: 50, integer: true },
  duration: { min: 0, max: 300 },
  readyAvg: { min: 0, max: 30 },
  improvAvg: { min: 0, max: 30 },
  participants: { min: 0, max: 200, integer: true },
  guests: { min: 0, max: 200, integer: true },
  energy: { min: 1, max: 10, integer: true },
  engagement: { min: 1, max: 10, integer: true },
  quality: { min: 1, max: 10, integer: true },
};

function validDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function cleanEntry(input) {
  if (!input || typeof input !== 'object' || !validDate(input.date)) return { error: 'Alege o dată validă pentru ședință.' };
  const entry = { date: input.date };
  for (const [field, rules] of Object.entries(FIELDS)) {
    const raw = input[field];
    if (raw === '' || raw == null) { entry[field] = null; continue; }
    if (typeof raw !== 'string' && typeof raw !== 'number') return { error: 'Valoarea pentru „' + field + '” nu este validă.' };
    if (typeof raw === 'string' && !raw.trim()) { entry[field] = null; continue; }
    // average speech times may come as minutes:seconds ("7:30"); they are kept in minutes (7.5)
    const clock = typeof raw === 'string' && /Avg$/.test(field) ? /^(\d{1,2}):([0-5]\d)$/.exec(raw.trim()) : null;
    const value = clock ? Math.round((+clock[1] + +clock[2] / 60) * 1000) / 1000 : Number(raw);
    if (!Number.isFinite(value) || value < rules.min || value > rules.max || (rules.integer && !Number.isInteger(value))) {
      return { error: 'Valoarea pentru „' + field + '” nu este validă.' };
    }
    entry[field] = value;
  }
  const hasPrepared = entry.preparedSpeeches != null;
  const hasImprovised = entry.improvisedSpeeches != null;
  if (hasPrepared !== hasImprovised) return { error: 'Completează atât discursurile pregătite, cât și pe cele improvizate.' };
  if (hasPrepared) entry.speeches = entry.preparedSpeeches + entry.improvisedSpeeches;
  entry.notes = typeof input.notes === 'string' ? input.notes.trim().slice(0, 1200) : '';
  return { entry };
}

function restoreSeededSpeechCounts(entry, seeded) {
  if (!entry || !seeded || entry.preparedSpeeches != null || entry.improvisedSpeeches != null || !Number.isFinite(seeded.preparedSpeeches)) return entry;
  const total = Number.isFinite(entry.speeches) ? entry.speeches : seeded.speeches;
  if (!Number.isFinite(total) || total < seeded.preparedSpeeches) return entry;
  return Object.assign({}, entry, {
    speeches: total,
    preparedSpeeches: seeded.preparedSpeeches,
    improvisedSpeeches: total - seeded.preparedSpeeches,
  });
}

function monthlySummaries(entries, monthlyNotes) {
  const groups = {};
  (Array.isArray(entries) ? entries : []).forEach((entry) => {
    if (!entry || !validDate(entry.date)) return;
    const month = entry.date.slice(0, 7);
    (groups[month] = groups[month] || []).push(entry);
  });
  const months = Object.keys(groups).sort();
  const rows = months.map((month) => {
    const group = groups[month];
    const avg = (field) => {
      const values = group.map((x) => x[field]).filter((x) => Number.isFinite(x));
      return values.length ? values.reduce((sum, x) => sum + x, 0) / values.length : null;
    };
    return {
      month,
      participants: avg('participants'),
      guests: avg('guests'),
      speeches: avg('speeches'),
      preparedSpeeches: avg('preparedSpeeches'),
      improvisedSpeeches: avg('improvisedSpeeches'),
      quality: avg('quality'),
      duration: avg('duration'),
      status: null,
      observation: (monthlyNotes && monthlyNotes[month]) || '',
    };
  });
  const byMonth = Object.fromEntries(rows.map((row) => [row.month, row]));
  rows.forEach((row) => {
    const date = new Date(row.month + '-01T12:00:00Z');
    date.setUTCMonth(date.getUTCMonth() - 1);
    const previous = byMonth[date.toISOString().slice(0, 7)];
    // The month's trend: the average relative change of these indicators against the previous month.
    // Duration counts the other way: a longer meeting (running over time) is not an improvement.
    const fields = ['participants', 'guests', 'preparedSpeeches', 'improvisedSpeeches', 'quality', 'duration'];
    const lowerIsBetter = { duration: true };
    if (previous && fields.every((field) => row[field] != null && previous[field] != null && previous[field] !== 0)) {
      const total = fields.reduce((sum, field) => {
        const change = (row[field] - previous[field]) / previous[field];
        return sum + (lowerIsBetter[field] ? -change : change);
      }, 0);
      row.status = total / fields.length;
    }
  });
  return rows;
}

module.exports = { SEED, validDate, cleanEntry, restoreSeededSpeechCounts, monthlySummaries };
