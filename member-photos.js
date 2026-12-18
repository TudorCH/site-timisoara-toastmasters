// Members' profile photos, used by /membri and /dashboard. Each file is "Profile Pictures/membri/<slug>.webp",
// a 400x400 crop, where <slug> is the club name without diacritics (e.g. "Anca Bâc" -> anca-bac). Only names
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
  // Finds the photo for a name as written anywhere (agenda, roster, forms): exact slug first, then first + last
  // word, so "Adriana M. Stamatin", "Stamatin Adriana" or "Ionut Cornean" still match their file.
  // Photos members uploaded themselves in MyToast: slug -> "<version>/<public_id>" in Cloudinary (or an older version id)
  var OWN = {};
  var has = function (s) { return HAVE.indexOf(s) !== -1 || Object.prototype.hasOwnProperty.call(OWN, s); };
  var find = function (name, only) {
    var ok = only || has;
    var s = slug(name);
    if (!s) return '';
    if (ok(s)) return s;
    var w = s.split('-');
    if (w.length < 2) return '';
    var tries = [w[0] + '-' + w[w.length - 1], w[w.length - 1] + '-' + w[0]];
    for (var i = 0; i < tries.length; i++) if (ok(tries[i])) return tries[i];
    return '';
  };
  var url = function (name) {
    var s = find(name);
    if (!s) return '';
    if (!OWN[s]) return '/Profile%20Pictures/membri/' + s + '.webp';
    // "<version>/<public_id>": a photo in Cloudinary; anything else is an older one still served by /api/dash
    return /^\d+\/[\w\/-]+$/.test(OWN[s]) ? 'https://res.cloudinary.com/dnxcej0q5/image/upload/f_auto,q_auto,w_400/v' + OWN[s]
      : '/api/dash?action=photo&n=' + s + '&v=' + encodeURIComponent(OWN[s]);
  };
  window.TM_PHOTOS = {
    url: url,
    slug: slug,
    // The club's own file for a name, ignoring a photo the member uploaded
    clubUrl: function (name) { var s = find(name, function (x) { return HAVE.indexOf(x) !== -1; }); return s ? '/Profile%20Pictures/membri/' + s + '.webp' : ''; },
    setOwn: function (map) { OWN = map && typeof map === 'object' ? map : {}; },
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
