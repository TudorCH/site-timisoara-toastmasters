// "Loc" in the event editor: places to pick from a map, near Timișoara.
// Google Maps first (Places API (New), Text Search, with GOOGLE_MAPS_API_KEY, the same key as Toasty's routes;
// the key needs "Places API (New)" turned on in Google Cloud). If Google has no key or refuses, OpenStreetMap
// (Photon, komoot) answers instead, so the search always works.
//   search(q) -> { places: [{ name, address, lat, lng, gid? }], src: 'google' | 'osm' }

const TM = { lat: 45.7537, lng: 21.2257 };   // Timișoara, the centre the results lean towards
const round = (n) => Math.round(n * 1e6) / 1e6;

async function google(q) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location',
      },
      body: JSON.stringify({
        textQuery: q, languageCode: 'ro', regionCode: 'RO', pageSize: 6,
        locationBias: { circle: { center: { latitude: TM.lat, longitude: TM.lng }, radius: 30000 } },
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) { console.warn('places: google', r.status, (await r.text()).slice(0, 300)); return null; }
    const d = await r.json();
    return (d.places || []).filter((p) => p.location).map((p) => ({
      name: (p.displayName && p.displayName.text) || '', address: (p.formattedAddress || '').replace(/, Rom[aâ]nia$/i, ''),
      lat: round(p.location.latitude), lng: round(p.location.longitude), gid: p.id,
    }));
  } catch (e) { console.warn('places: google', e.message); return null; }
}

async function osm(q) {
  const u = new URL('https://photon.komoot.io/api/');
  u.searchParams.set('q', q); u.searchParams.set('limit', '6');
  u.searchParams.set('lat', TM.lat); u.searchParams.set('lon', TM.lng);
  const r = await fetch(u, { headers: { 'User-Agent': 'MyToast (timisoaratoastmasters.ro)' }, signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('Căutarea pe hartă nu răspunde acum.');
  const d = await r.json();
  return (d.features || []).map((f) => {
    const p = f.properties || {}, c = (f.geometry && f.geometry.coordinates) || [];
    const street = [p.street, p.housenumber].filter(Boolean).join(' ');
    const name = p.name || street;
    const address = [street !== name ? street : '', p.district, p.city || p.county, p.country !== 'România' ? p.country : ''].filter(Boolean).join(', ');
    return { name: name || address, address, lat: round(c[1]), lng: round(c[0]) };
  }).filter((x) => x.name && isFinite(x.lat) && isFinite(x.lng));
}

async function search(q) {
  const g = await google(q);
  if (g && g.length) return { places: g, src: 'google' };
  return { places: await osm(q), src: 'osm' };
}

// The place picked on the map, as stored with an event (or null)
function cleanGeo(g) {
  if (!g || typeof g !== 'object') return null;
  const lat = Number(g.lat), lng = Number(g.lng);
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const out = { lat: round(lat), lng: round(lng) };
  if (typeof g.gid === 'string' && /^[A-Za-z0-9_-]{10,300}$/.test(g.gid)) out.gid = g.gid;
  return out;
}

module.exports = { search, cleanGeo };
