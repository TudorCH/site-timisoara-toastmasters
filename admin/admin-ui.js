// Uneltele din /admin folosesc tema și stilul alese în MyToast (meniul de setări):
// tm-theme = light / dark (altfel setarea sistemului), tm-skin = glass (implicit) / classic.
// Se încarcă sincron în <head>, înainte de prima pictare, ca pagina să nu clipească.
(function () {
  var d = document.documentElement, t = null, k = null;
  try { t = localStorage.getItem('tm-theme'); k = localStorage.getItem('tm-skin'); } catch (e) {}
  if (t !== 'dark' && t !== 'light') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  d.setAttribute('data-theme', t);
  d.setAttribute('data-skin', k === 'classic' ? 'classic' : 'glass');
  // Schimbată în MyToast din alt tab: pagina se actualizează pe loc
  window.addEventListener('storage', function (e) {
    if (e.key === 'tm-theme' && (e.newValue === 'dark' || e.newValue === 'light')) d.setAttribute('data-theme', e.newValue);
    if (e.key === 'tm-skin') d.setAttribute('data-skin', e.newValue === 'classic' ? 'classic' : 'glass');
  });
})();
// The club's name (club.config.js, loaded just before this file) on the page's brand and in its title
(function () {
  var C = window.CLUB_CONFIG;
  if (!C) return;
  if (/ \| /.test(document.title)) document.title = document.title.replace(/ \| .*$/, ' | ' + C.name);
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-club-name]').forEach(function (el) { el.textContent = C.name; });
  });
})();
