// Members' profile photos, used by /membri and /dashboard. Each file is "Profile Pictures/membri/<slug>.webp",
// a 400x400 crop, where <slug> is the club name without diacritics (e.g. "Anca Bac" -> anca-bac). Only names
// listed here get a photo, so members without one show their initials without a failed request.
(function () {
  var HAVE = [
    'adriana-stamatin', 'anca-bac', 'andrada-roman', 'andrei-hleba', 'bianca-teliban', 'casian-pera',
    'corina-thorsnes', 'david-duca', 'george-olteanu', 'ionut-cornean', 'isabela-boncila',
    'lavinia-borza', 'loredana-velica', 'lucian-corcodel', 'mihaela-bobei', 'mihaela-cristina',
    'olga-lancea', 'raul-nistor', 'rebeca-peca', 'robert-cernea', 'serban-blidariu', 'sergiu-foca',
    'sergiu-spatar', 'sorin-salistean', 'tudor-chiu', 'valentin-deleanu'
  ];
  var slug = function (s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  };
  var url = function (name) { var s = slug(name); return HAVE.indexOf(s) === -1 ? '' : '/Profile%20Pictures/membri/' + s + '.webp'; };
  window.TM_PHOTOS = {
    url: url,
    // <img> filling an avatar box, or '' when the member has no photo
    img: function (name) {
      var u = url(name);
      return u ? '<img src="' + u + '" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block" />' : '';
    },
    // Puts the photo (or the initials) into an avatar element
    fill: function (el, name, initials) {
      var h = this.img(name);
      if (h) { el.innerHTML = h; el.style.overflow = 'hidden'; } else { el.textContent = initials; el.style.overflow = ''; }
    }
  };
})();
