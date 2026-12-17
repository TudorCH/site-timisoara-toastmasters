// The club this site belongs to: names, numbers, addresses, accounts and the meeting schedule, in one place.
// Read by the server (require('../club.config.js')) and by the pages (<script src="/club.config.js">, then
// window.CLUB_CONFIG). For another club: change the values here, then the content listed in CLUB-SETUP.md.
//
// These are defaults. What the board saves in MyToast (the officers, the agenda's venue, the Wednesdays
// without a meeting, the club data the daily DCP sync reads) wins over them.
// No secrets here: the repository is public. Keys stay in Vercel's environment variables.
(function (root) {
  var C = {
    name: 'Timișoara Toastmasters',
    short: 'Timișoara',                       // the name without „Toastmasters”, over the side menu's „Toastmasters”
    city: 'Timișoara',
    nameAscii: 'Timisoara Toastmasters',      // where only plain letters are safe (calendar files)
    tagline: 'Where Leaders Are Made',
    number: '01269633',                       // the club number as Toastmasters writes it
    region: '10', district: '231', division: 'F', area: '01',
    chartered: '2008-12-16',

    // The site
    domain: 'timisoaratoastmasters.ro',
    vercelHost: 'site-timisoara-toastmasters1.vercel.app',   // the project's own address on Vercel
    timeZone: 'Europe/Bucharest',

    // Emails: the club's own address signs in to MyToast as admin; the sender when Vercel sets no RESEND_FROM / FROM_EMAIL
    clubEmails: ['toastmasterstimisoara1@gmail.com'],
    noreply: 'noreply@timisoaratoastmasters.ro',

    // The Cloudinary account of the gallery and the blog photos (public: it is in every image address)
    cloudinary: 'dnxcej0q5',

    // Meetings: every week on this day (0 Sunday … 3 Wednesday … 6 Saturday), at this hour, this long.
    // englishLast: the last meeting of the month is in English.
    // day: the weekday's name, as in „Ne vedem miercuri!”
    meeting: { weekday: 3, day: 'miercuri', time: '19:30', minutes: 90, englishLast: true },
    venue: {
      building: 'Clădirea ASIROM', floor: 'etajul 8',
      short: 'ASIROM, etajul 8',
      address: 'Piața Consiliul Europei nr. 1, Timișoara',
      map: 'https://maps.app.goo.gl/JHUJxbN5vdxw7eyS7',
      // the same, for the English pages of MyToast
      en: { short: 'ASIROM, 8th floor', full: 'ASIROM Building, 8th floor, Piața Consiliul Europei nr. 1, Timișoara' },
    },

    links: {
      facebook: 'https://www.facebook.com/timisoara.toastmasters',
      instagram: 'https://www.instagram.com/timisoaratoastmasters',
      linkedin: 'https://www.linkedin.com/company/toastmasters-timisoara',
    },

    // The board until the roster in the database says otherwise (pres, vpe, vpm, vppr, treas, saa, sec, ipp)
    officers: { pres: 'Robert Cernea', vpe: 'Olga Lancea', vpm: 'Ionuț Cornean', vppr: 'Lavinia Borza',
      treas: 'Mihaela Cristina', saa: 'Sergiu Spătar', sec: 'Tudor Chiu', ipp: 'Adriana Stamatin' },
  };
  C.site = 'https://' + C.domain;
  C.venue.place = C.venue.building + ', ' + C.venue.floor;            // Clădirea ASIROM, etajul 8
  C.venue.full = C.venue.place + ', ' + C.venue.address;
  var t = C.meeting.time.split(':'), end = +t[0] * 60 + +t[1] + C.meeting.minutes;
  C.meeting.end = String(Math.floor(end / 60) % 24).padStart(2, '0') + ':' + String(end % 60).padStart(2, '0');   // 21:00
  C.meeting.when = C.meeting.day.charAt(0).toUpperCase() + C.meeting.day.slice(1) + ', ' + C.meeting.time;          // Miercuri, 19:30
  C.id = String(+C.number);                   // the number without the leading zeros, as the DCP report wants it
  C.dcpUrl = 'https://dashboards.toastmasters.org/ClubReport.aspx?id=' + C.id;
  C.origins = [C.site, 'https://www.' + C.domain, 'https://' + C.vercelHost];

  if (typeof module === 'object' && module.exports) module.exports = C;
  else root.CLUB_CONFIG = C;
})(typeof window !== 'undefined' ? window : this);
