// Uneltele din /admin folosesc tema și stilul alese în MyToast (meniul de setări):
// tm-theme = light / dark (altfel setarea sistemului), tm-skin = glass (implicit) / classic. Minimalist, Modern și Retro există doar în MyToast: aici devin Clasic.
// Se încarcă sincron în <head>, înainte de prima pictare, ca pagina să nu clipească.
(function () {
  var d = document.documentElement, t = null, k = null;
  function skin(v) { return !v || v === 'glass' ? 'glass' : 'classic'; }
  try { t = localStorage.getItem('tm-theme'); k = localStorage.getItem('tm-skin'); } catch (e) {}
  if (t !== 'dark' && t !== 'light') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  d.setAttribute('data-theme', t);
  d.setAttribute('data-skin', skin(k));
  // Schimbată în MyToast din alt tab: pagina se actualizează pe loc
  window.addEventListener('storage', function (e) {
    if (e.key === 'tm-theme' && (e.newValue === 'dark' || e.newValue === 'light')) d.setAttribute('data-theme', e.newValue);
    if (e.key === 'tm-skin') d.setAttribute('data-skin', skin(e.newValue));
  });
})();
