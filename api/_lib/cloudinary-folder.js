const CLOUDINARY_CLOUD = require('../../club.config.js').cloudinary;

function cloudinaryCredentials() {
  const key = process.env.CLOUDINARY_API_KEY, secret = process.env.CLOUDINARY_API_SECRET;
  if (key && secret) return { key, secret };
  if (process.env.CLOUDINARY_URL) {
    try {
      const url = new URL(process.env.CLOUDINARY_URL);
      if (url.protocol === 'cloudinary:' && url.hostname === CLOUDINARY_CLOUD && url.username && url.password) {
        return { key: decodeURIComponent(url.username), secret: decodeURIComponent(url.password) };
      }
    } catch (e) {
      return null;
    }
  }
  return null;
}

async function cloudinaryGet(path, query, credentials) {
  const params = new URLSearchParams(Object.assign({ max_results: '500' }, query));
  const response = await fetch('https://api.cloudinary.com/v1_1/' + CLOUDINARY_CLOUD + path + '?' + params.toString(), {
    headers: { Authorization: 'Basic ' + Buffer.from(credentials.key + ':' + credentials.secret).toString('base64') },
  });
  let data;
  try { data = await response.json(); } catch (e) { data = null; }
  if (!response.ok) {
    const message = data && data.error && data.error.message;
    const e = new Error('Cloudinary: ' + String(message || 'cererea a eșuat (' + response.status + ').').slice(0, 180));
    e.statusCode = response.status === 401 || response.status === 429 ? 503 : 502;
    throw e;
  }
  if (!data || !Array.isArray(data.resources || data.folders)) throw new Error('Cloudinary a returnat un răspuns neașteptat.');
  return data;
}

async function allPages(path, query, property, credentials) {
  const values = [], params = Object.assign({}, query);
  let cursor = '', pages = 0;
  do {
    if (cursor) params.next_cursor = cursor;
    const data = await cloudinaryGet(path, params, credentials);
    values.push.apply(values, data[property]);
    cursor = data.next_cursor || '';
    pages++;
  } while (cursor && pages < 10);
  if (cursor) throw new Error('Folderul conține mai mult de 5.000 de resurse; sincronizarea a fost oprită.');
  return values;
}

async function imagesInFolder(folder) {
  const credentials = cloudinaryCredentials();
  if (!credentials) {
    const e = new Error('Sincronizarea Cloudinary nu este configurată. Adăugați CLOUDINARY_API_KEY și CLOUDINARY_API_SECRET sau CLOUDINARY_URL în Vercel.');
    e.statusCode = 503;
    e.code = 'CLOUDINARY_CONFIG_MISSING';
    throw e;
  }
  const folders = [folder], queued = new Set(folders), visited = new Set(), ids = [], seen = new Set();
  while (folders.length) {
    const current = folders.shift();
    if (visited.has(current)) continue;
    visited.add(current);

    const resources = await allPages('/resources/by_asset_folder', { asset_folder: current, direction: 'asc' }, 'resources', credentials);
    resources.forEach((asset) => {
      if (asset && asset.resource_type === 'image' && typeof asset.public_id === 'string' && asset.public_id && !seen.has(asset.public_id)) {
        seen.add(asset.public_id);
        ids.push(asset.public_id);
      }
    });
    if (ids.length > 5000) throw new Error('Folderul conține mai mult de 5.000 de imagini; sincronizarea a fost oprită.');

    const subfolders = await allPages('/folders/' + current.split('/').map(encodeURIComponent).join('/'), {}, 'folders', credentials);
    subfolders.forEach((subfolder) => {
      if (subfolder && typeof subfolder.path === 'string' && subfolder.path && !queued.has(subfolder.path)) {
        queued.add(subfolder.path);
        if (queued.size > 100) throw new Error('Folderul socializari conține prea multe subfoldere; sincronizarea a fost oprită.');
        folders.push(subfolder.path);
      }
    });
  }
  return ids;
}

module.exports = { imagesInFolder, cloudinaryCredentials };
