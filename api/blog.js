// The public blog, read at request time: the articles in content/blog/*.md plus the ones written or changed
// in MyToast (Redis, see _lib/blog-store.js). Writing happens in /api/dash (blog admins only).
//   GET ?action=list               the list read by /blog (published only)
//   GET ?action=page&slug=SLUG     an article's page   (vercel.json: /blog/:slug)
//   GET ?action=sitemap            sitemap-blog.xml    (vercel.json: /sitemap-blog.xml)
//   GET ?action=img&id=ID          an image uploaded in the editor
const fs = require('fs');
const path = require('path');
const B = require('./_lib/blog-store');
const R = require('./_lib/blog-render');

// Short shared cache: a change made in MyToast shows on the site within seconds
const PUBLIC = 'public, max-age=0, s-maxage=10, stale-while-revalidate=30';

function notFound(res) {
  let page = '<!DOCTYPE html><meta charset="utf-8"><title>Articol negăsit</title><p>Articolul nu există. <a href="/blog">Toate articolele</a></p>';
  try {
    // Shown at /blog/<slug>: the page's relative paths become absolute
    page = fs.readFileSync(path.join(R.ROOT, '404.html'), 'utf8').replace(/(\s(?:href|src))="(?![a-z][a-z0-9+.-]*:|\/|#)([^"]*)"/gi, '$1="/$2"');
  } catch { /* the short page above */ }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', PUBLIC);
  return res.status(404).send(page);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).json({ error: 'Metodă nepermisă.' });
  const action = String(req.query.action || '');
  try {
    if (action === 'list') {
      const posts = await Promise.all((await B.sources(false)).map(B.render));
      res.setHeader('Cache-Control', PUBLIC);
      return res.status(200).json(posts.map(R.listItem));
    }
    if (action === 'page') {
      const src = await B.source(R.slugify(req.query.slug), false);
      if (!src) return notFound(res);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', PUBLIC);
      return res.status(200).send(R.articlePage(B.template(), await B.render(src)));
    }
    if (action === 'sitemap') {
      const posts = await B.sources(false);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600');
      return res.status(200).send(R.sitemapXml(posts));
    }
    if (action === 'img') {
      const img = await B.image(req.query.id);
      if (!img) return res.status(404).json({ error: 'Imagine negăsită.' });
      res.setHeader('Content-Type', img.type);
      // An image never changes under its id
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.status(200).send(img.data);
    }
    return res.status(400).json({ error: 'Acțiune necunoscută.' });
  } catch (e) {
    console.error('blog:', e.message);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({ error: 'Blogul nu a putut fi încărcat.' });
  }
};
