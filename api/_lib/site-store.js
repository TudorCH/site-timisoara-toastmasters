// What the site admins (MyToast > Administrare site) change on the public site without a deploy:
//   site:config    { announcement, noMeeting, updated }   the announcement on every page and the Wednesdays
//                  without a meeting (winter break...), read by /site.js on the public pages and by MyToast
//   site:gallery   { sedinte, concursuri, socializare, updated }   the albums of /galerie (Cloudinary photo ids)
// Until they are saved once, the defaults below and content/gallery.json (shipped with the deploy) are used.
const fs = require('fs');
const path = require('path');
const { pipeline, k, configured } = require('./store');

const ROOT = path.join(__dirname, '..', '..');
const DEFAULT_NO_MEETING = ['2026-12-23', '2026-12-30', '2027-01-06'];   // winter break, back on 13 January 2027
const DEFAULT_CONFIG = { announcement: { on: false, text: '', link: '', linkText: '', until: '' }, noMeeting: DEFAULT_NO_MEETING, updated: 0 };

const parseJson = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v));
// Links: the site's own paths or https only
const cleanLink = (v) => { v = str(v, 300); return /^\/[\w\-./#?=&%]*$/.test(v) || /^https:\/\/[^\s"'<>]+$/i.test(v) ? v : ''; };

function cleanConfig(c) {
  c = c && typeof c === 'object' ? c : {};
  const a = c.announcement && typeof c.announcement === 'object' ? c.announcement : {};
  const noMeeting = (Array.isArray(c.noMeeting) ? c.noMeeting : []).filter(isDate)
    .filter((d) => new Date(d + 'T12:00:00Z').getUTCDay() === require('../../club.config.js').meeting.weekday).filter((d, i, all) => all.indexOf(d) === i).sort().slice(0, 60);
  return {
    announcement: { on: a.on === true, text: str(a.text, 220), link: cleanLink(a.link), linkText: str(a.linkText, 40), until: isDate(a.until) ? a.until : '' },
    noMeeting, updated: Number(c.updated) || 0,
  };
}
async function readConfig() {
  if (!configured()) return cleanConfig(DEFAULT_CONFIG);
  const [raw] = await pipeline([['GET', k('site:config')]]);
  const c = parseJson(raw);
  return cleanConfig(c || DEFAULT_CONFIG);
}
async function saveConfig(input) {
  const c = cleanConfig(input);
  c.updated = Date.now();
  await pipeline([['SET', k('site:config'), JSON.stringify(c)]]);
  return c;
}
// What the public pages get: the announcement only while it is on and not past its last day
function publicConfig(c, today) {
  const a = c.announcement;
  const live = a.on && a.text && (!a.until || a.until >= today);
  return { announcement: live ? { text: a.text, link: a.link, linkText: a.linkText, id: hash(a.text + a.link) } : null, noMeeting: c.noMeeting };
}
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };

// ── Gallery ──
const CATS = ['sedinte', 'concursuri', 'socializare'];
// A Cloudinary public id ("IMG_9474_v3hg0y", "folder/name") or a full https link
const cleanSrc = (v) => { v = str(v, 300); return /^https:\/\/[^\s"'<>]+$/i.test(v) || /^[\w\-./]{1,200}$/.test(v) ? v : ''; };
function cleanAlbum(x, cat) {
  if (!x || typeof x !== 'object') return null;
  const photos = (Array.isArray(x.photos) ? x.photos : []).slice(0, 400)
    .map((p) => (typeof p === 'string' ? { src: cleanSrc(p), caption: '' } : { src: cleanSrc(p && p.src), caption: str(p && p.caption, 160) }))
    .filter((p) => p.src);
  const title = str(x.title, 160);
  if (!title || !photos.length) return null;
  const pick = (v) => { v = cleanSrc(v); return v && photos.some((p) => p.src === v) ? v : ''; };
  const out = { title, date: str(x.date, 40), location: str(x.location, 60), cover: pick(x.cover) || photos[0].src, photos };
  if (cat === 'sedinte') {
    const stack = (Array.isArray(x.stack) ? x.stack : []).map(pick).filter(Boolean).slice(0, 2);
    if (stack.length) out.stack = stack;
    if (pick(x.moment)) out.moment = pick(x.moment);
  }
  if (cat === 'concursuri' && str(x.pill, 40)) out.pill = str(x.pill, 40);
  return out;
}
function cleanGallery(g) {
  g = g && typeof g === 'object' ? g : {};
  const out = { updated: Number(g.updated) || 0 };
  ['sedinte', 'concursuri'].forEach((c) => { out[c] = (Array.isArray(g[c]) ? g[c] : []).slice(0, 300).map((x) => cleanAlbum(x, c)).filter(Boolean); });
  out.socializare = (Array.isArray(g.socializare) ? g.socializare : []).slice(0, 400)
    .map((p) => ({ src: cleanSrc(p && p.src), caption: str(p && p.caption, 160) })).filter((p) => p.src);
  return out;
}
let seedGallery = null;
function gallerySeed() {
  if (!seedGallery) {
    try { seedGallery = cleanGallery(JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'gallery.json'), 'utf8'))); } catch (e) { seedGallery = cleanGallery({}); }
  }
  return seedGallery;
}
async function readGallery() {
  if (!configured()) return gallerySeed();
  const [raw] = await pipeline([['GET', k('site:gallery')]]);
  const g = parseJson(raw);
  return g ? cleanGallery(g) : gallerySeed();
}
async function saveGallery(input) {
  const g = cleanGallery(input);
  g.updated = Date.now();
  await pipeline([['SET', k('site:gallery'), JSON.stringify(g)]]);
  return g;
}

module.exports = { readConfig, saveConfig, publicConfig, readGallery, saveGallery, cleanGallery, DEFAULT_NO_MEETING, CATS };
