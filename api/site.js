// Public, cached reads of what the site admins change in MyToast (Administrare site):
//   GET /site.js                        (rewrite of ?action=js) window.TM_SITE = { noMeeting, announcement } and the
//                                       announcement card; loaded by the public pages before their meeting dates
//   GET ?action=config                  the same as JSON
//   GET ?action=gallery                 the albums of /galerie
// The CDN keeps each answer 30 s and serves the previous one while it refreshes, so a change shows within a minute.
const { day } = require('./_lib/store');
const S = require('./_lib/site-store');
const { imagesInFolder } = require('./_lib/cloudinary-folder');

const CACHE = 'public, max-age=0, s-maxage=30, stale-while-revalidate=86400';
const SOCIAL_CACHE_MS = 5 * 60 * 1000;
let socialCache = { ids: [], at: 0 }, socialRequest = null;

function socialFolderImages() {
  if (socialCache.at && Date.now() - socialCache.at < SOCIAL_CACHE_MS) return Promise.resolve(socialCache.ids);
  if (!socialRequest) {
    socialRequest = imagesInFolder('socializari').then((ids) => {
      socialCache = { ids, at: Date.now() };
      return ids;
    }).finally(() => { socialRequest = null; });
  }
  return socialRequest;
}

// The announcement: a small card at the bottom of the page, shown after the cookie choice, closed for good with ✕
function banner(a) {
  if (!a) return '';
  return `
(function () {
  var A = window.TM_SITE.announcement, KEY = 'tm-ann-' + A.id;
  if (/^.(mytoast|dashboard|admin)/.test(location.pathname)) return;   // the public pages only
  try { if (localStorage.getItem(KEY)) return; } catch (e) {}
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function show() {
    if (document.getElementById('tm-ann')) return;
    var st = document.createElement('style');
    st.textContent = '#tm-ann{position:fixed;left:50%;bottom:24px;transform:translate(-50%,16px);opacity:0;z-index:9990;width:calc(100% - 48px);max-width:560px;box-sizing:border-box;' +
      'display:flex;align-items:center;gap:12px;padding:12px 12px 12px 16px;border-radius:18px;font:500 14px/1.45 Inter,sans-serif;color:#fff;' +
      'background:rgba(0,45,71,.82);-webkit-backdrop-filter:blur(18px) saturate(140%);backdrop-filter:blur(18px) saturate(140%);border:1px solid rgba(242,223,116,.35);' +
      'box-shadow:0 18px 44px rgba(0,0,0,.35);transition:opacity .35s ease,transform .35s ease}' +
      '#tm-ann.in{opacity:1;transform:translate(-50%,0)}#tm-ann .t{flex:1;min-width:0}' +
      '#tm-ann a{color:#F2DF74;font-weight:700;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}' +
      '#tm-ann .i{flex-shrink:0;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:rgba(242,223,116,.14);color:#F2DF74}' +
      '#tm-ann button{flex-shrink:0;width:32px;height:32px;border:0;border-radius:10px;background:rgba(255,255,255,.08);color:#fff;font-size:16px;cursor:pointer}' +
      '#tm-ann button:hover{background:rgba(255,255,255,.16)}' +
      '@media (max-width:700px){#tm-ann{left:12px;right:84px;width:auto;max-width:none;transform:translateY(16px);bottom:calc(14px + env(safe-area-inset-bottom,0px))}#tm-ann.in{transform:none}}';
    document.head.appendChild(st);
    var el = document.createElement('div');
    el.id = 'tm-ann'; el.setAttribute('role', 'status');
    el.innerHTML = '<span class="i" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l18-7v16L3 13v-2zM11.6 16.8a3 3 0 11-5.8-1.6"/></svg></span>' +
      '<span class="t">' + esc(A.text) + (A.link ? ' <a href="' + esc(A.link) + '"' + (/^https?:/.test(A.link) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(A.linkText || 'Detalii') + ' →</a>' : '') + '</span>' +
      '<button type="button" aria-label="Închide anunțul">✕</button>';
    el.querySelector('button').onclick = function () { try { localStorage.setItem(KEY, '1'); } catch (e) {} el.classList.remove('in'); setTimeout(function () { el.remove(); }, 400); };
    document.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); });
  }
  // after the cookie choice (its card sits at the same place on phones)
  function ready() {
    var b = document.body;
    if (!b.classList.contains('tm-consent-open') && !document.getElementById('tm-bar')) return setTimeout(show, 900);
    new MutationObserver(function (m, o) { if (!b.classList.contains('tm-consent-open') && !document.getElementById('tm-bar')) { o.disconnect(); setTimeout(show, 600); } })
      .observe(b, { attributes: true, childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Doar citire.' });
  const action = String(req.query.action || '');
  try {
    if (action === 'js' || action === 'config') {
      const pub = S.publicConfig(await S.readConfig(), day());
      res.setHeader('Cache-Control', CACHE);
      if (action === 'config') return res.status(200).json(pub);
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      return res.status(200).send('window.TM_SITE=' + JSON.stringify(pub).replace(/</g, '\\u003c') + ';' + banner(pub.announcement));
    }
    if (action === 'gallery') {
      const g = await S.readGallery();
      let folderIds = socialCache.ids;
      let folderStatus = 'unknown';
      try { folderIds = await socialFolderImages(); } catch (e) {
        console.error('site gallery social folder:', e);
        folderStatus = e.code === 'CLOUDINARY_CONFIG_MISSING' ? 'unconfigured' : 'error';
        if (e.code !== 'CLOUDINARY_CONFIG_MISSING' && !socialCache.at) throw e;
      }
      if (folderStatus === 'unknown') folderStatus = folderIds.length ? 'loaded' : 'empty';
      const socializare = (g.socializare || []).slice(), seen = new Set(socializare.map((p) => p.src));
      // A photo from the folder that is already in a meeting or event album (e.g. the Miele special meeting, kept in
      // Socializari/Miele) belongs to that album only, not to Socializare as well
      const bare = (src) => String(src || '').replace(/\.(jpe?g|png|webp)$/i, '');
      const inAlbums = new Set();
      [].concat(g.sedinte || [], g.concursuri || []).forEach((album) => {
        [album.cover, album.moment].concat(album.stack || [], (album.photos || []).map((p) => p && p.src)).forEach((src) => { if (src) inAlbums.add(bare(src)); });
      });
      folderIds.forEach((src) => { if (!seen.has(src) && !inAlbums.has(bare(src))) { socializare.push({ src, caption: '' }); seen.add(src); } });
      res.setHeader('X-Social-Folder-Status', folderStatus);
      res.setHeader('X-Social-Folder-Images', String(folderIds.length));
      res.setHeader('Cache-Control', CACHE);
      return res.status(200).json({ sedinte: g.sedinte, concursuri: g.concursuri, socializare });
    }
    return res.status(400).json({ error: 'Acțiune necunoscută.' });
  } catch (e) {
    console.error('site:', e);
    // The pages keep working with their own defaults
    if (action === 'js') { res.setHeader('Content-Type', 'application/javascript; charset=utf-8'); return res.status(200).send('window.TM_SITE=null;'); }
    return res.status(500).json({ error: 'Eroare.' });
  }
};
