// Cum se scriu corect unele nume din club. În baza de date (lista importată, agendele vechi, istoricul)
// pot apărea încă fără diacritice; potrivirea numelor le ignoră oricum (nameKey), deci corectarea
// se face doar la afișare: în răspunsurile API și în emailuri. Lista de start e corectă în admin/club-data.js.
const FIX = [
  [/\bAnca Bac\b/g, 'Anca Bâc'], [/\bANCA BAC\b/g, 'ANCA BÂC'],
  [/\bBoncila\b/g, 'Boncilă'], [/\bBONCILA\b/g, 'BONCILĂ'],
];
const fixText = (s) => (typeof s === 'string' ? FIX.reduce((t, [re, to]) => t.replace(re, to), s) : s);
function fixDeep(v) {
  if (typeof v === 'string') return fixText(v);
  if (Array.isArray(v)) return v.map(fixDeep);
  if (v && typeof v === 'object' && v.constructor === Object) { const o = {}; for (const k of Object.keys(v)) o[k] = fixDeep(v[k]); return o; }
  return v;
}
// Orice res.json(...) al handlerului trece prin corectare
function wrapJson(res) {
  if (res.__spelling) return res;
  const json = res.json.bind(res);
  res.json = (body) => json(fixDeep(body));
  res.__spelling = true;
  return res;
}
module.exports = { fixText, fixDeep, wrapJson };
