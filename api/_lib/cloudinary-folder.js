const CLOUDINARY_CLOUD = 'dnxcej0q5';

async function imagesInFolder(folder) {
  const key = process.env.CLOUDINARY_API_KEY, secret = process.env.CLOUDINARY_API_SECRET;
  if (!key || !secret) {
    const e = new Error('Sincronizarea Cloudinary nu este configurată. Adăugați CLOUDINARY_API_KEY și CLOUDINARY_API_SECRET în Vercel.');
    e.statusCode = 503;
    e.code = 'CLOUDINARY_CONFIG_MISSING';
    throw e;
  }
  const ids = [], seen = new Set();
  let cursor = '', pages = 0;
  do {
    const params = new URLSearchParams({ asset_folder: folder, max_results: '500', direction: 'asc' });
    if (cursor) params.set('next_cursor', cursor);
    const response = await fetch('https://api.cloudinary.com/v1_1/' + CLOUDINARY_CLOUD + '/resources/by_asset_folder?' + params.toString(), {
      headers: { Authorization: 'Basic ' + Buffer.from(key + ':' + secret).toString('base64') },
    });
    let data;
    try { data = await response.json(); } catch (e) { data = null; }
    if (!response.ok) {
      const message = data && data.error && data.error.message;
      const e = new Error('Cloudinary: ' + String(message || 'cererea a eșuat (' + response.status + ').').slice(0, 180));
      e.statusCode = response.status === 401 || response.status === 429 ? 503 : 502;
      throw e;
    }
    if (!data || !Array.isArray(data.resources)) throw new Error('Cloudinary a returnat un răspuns neașteptat.');
    data.resources.forEach((asset) => {
      if (asset && asset.resource_type === 'image' && typeof asset.public_id === 'string' && asset.public_id && !seen.has(asset.public_id)) {
        seen.add(asset.public_id);
        ids.push(asset.public_id);
      }
    });
    cursor = data.next_cursor || '';
    pages++;
  } while (cursor && pages < 10);
  if (cursor) throw new Error('Folderul conține mai mult de 5.000 de resurse; sincronizarea a fost oprită.');
  return ids;
}

module.exports = { imagesInFolder };
