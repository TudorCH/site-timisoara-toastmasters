// Blog posts at runtime: the articles in content/blog/*.md (shipped with the deploy, vercel.json includeFiles)
// with the ones written or changed in MyToast on top. Those live in Redis, so publishing needs no GitHub and no
// redeploy.
//   blog:posts         hash slug -> a post's source as JSON (same fields as the .md files, body in markdown),
//                      or { slug, hidden: true } for an article from the repo that was deleted in MyToast
//   blog:img:<id>      an image uploaded in the editor (data URL), served by /api/blog?action=img&id=<id>
// A post saved in MyToast wins over the .md file with the same slug.
const fs = require('fs');
const path = require('path');
const { pipeline, k, configured } = require('./store');
const R = require('./blog-render');

const SRC = path.join(R.ROOT, 'content', 'blog');
const KEY = () => k('blog:posts');
const IMG_MAX = 450 * 1024;   // a data URL; the editor sends webp around 150-300 KB

let seedCache = null;
function seeds() {
  if (seedCache) return seedCache;
  const matter = require('gray-matter');
  const out = {};
  if (fs.existsSync(SRC)) {
    for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.md'))) {
      const { data, content } = matter(fs.readFileSync(path.join(SRC, f), 'utf8'));
      const s = R.fromMatter(f, data, content);
      if (s.title && s.date && R.CATS[s.category]) out[s.slug] = s;
    }
  }
  seedCache = out;
  return out;
}

async function stored() {
  if (!configured()) return {};
  const [h] = await pipeline([['HGETALL', KEY()]]);
  const out = {};
  for (let i = 0; Array.isArray(h) && i < h.length; i += 2) {
    try { const v = JSON.parse(h[i + 1]); if (v && v.slug === h[i]) out[h[i]] = v; } catch { /* skip a broken entry */ }
  }
  return out;
}

// Every post's source. origin: 'repo' (a .md file) or 'mytoast'; edited: a repo article changed in MyToast.
// With all: drafts and hidden repo articles too (the editor's list).
async function sources(all) {
  const base = seeds(), out = [];
  let db = {};
  // The editor (all) needs the database; the public site falls back to the repo's articles if it is down
  try { db = await stored(); } catch (e) { if (all) throw e; console.error('blog: database unavailable, repo articles only:', e.message); }
  const slugs = new Set(Object.keys(base).concat(Object.keys(db)));
  for (const slug of slugs) {
    const d = db[slug], b = base[slug];
    if (d && d.hidden) {
      if (all && b) out.push(Object.assign({}, b, { origin: 'repo', hidden: true }));
      continue;
    }
    const s = d || b;
    if (!s || (!all && s.draft)) continue;
    out.push(Object.assign({}, s, { origin: b ? 'repo' : 'mytoast', edited: !!(b && d) }));
  }
  return out.sort(R.byDate);
}
async function source(slug, all) {
  return (await sources(all)).find((s) => s.slug === slug) || null;
}

let markedP = null;
async function toHtml(md) {
  // marked is an ES module: imported once, works from CommonJS on any Node version
  if (!markedP) markedP = import('marked').then((m) => m.marked);
  return (await markedP).parse(String(md || ''));
}
async function render(src) { return R.normalize(src, await toHtml(src.body)); }

let tplCache = null;
function template() {
  if (!tplCache) tplCache = fs.readFileSync(path.join(R.ROOT, 'blog.html'), 'utf8');
  return tplCache;
}

// ── Writes (MyToast, blog admins only: checked by the caller) ─────────────────────────────
const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
function clean(input, slug) {
  const p = input || {};
  const date = clip(p.date, 10);
  const out = {
    slug,
    title: clip(p.title, 200),
    date,
    category: clip(p.category, 40),
    author: clip(p.author, 120),
    author_photo: clip(p.author_photo, 500),
    cover: clip(p.cover, 500),
    excerpt: clip(p.excerpt, 600),
    featured: !!p.featured,
    draft: !!p.draft,
    title_en: clip(p.title_en, 200),
    excerpt_en: clip(p.excerpt_en, 600),
    order: Math.max(0, Math.min(99, Number(p.order) || 0)),
    body: String(p.body == null ? '' : p.body).replace(/\r\n/g, '\n').slice(0, 200000),
  };
  if (!out.title) return { error: 'Articolul are nevoie de un titlu.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(date))) return { error: 'Data nu e validă.' };
  if (!R.CATS[out.category]) return { error: 'Alege o categorie.' };
  if (!out.body.trim()) return { error: 'Articolul nu are conținut.' };
  // Covers and photos: a link (https), a path on this site or a Cloudinary ID. No javascript: or data: URLs.
  for (const f of ['cover', 'author_photo']) {
    if (out[f] && !/^(https:\/\/|\/(?!\/))[^\s"'<>]*$|^[\w-]+(\/[\w.-]+)*$/.test(out[f])) return { error: 'Link de imagine nevalid.' };
  }
  return { post: out };
}

// slug: the post being edited, or '' for a new one (its slug comes from the title, unique)
async function save(input, slug, by) {
  const all = await sources(true);
  let s = R.slugify(slug || '');
  const existing = s ? all.find((x) => x.slug === s) : null;
  if (s && !existing) return { status: 404, error: 'Articolul nu mai există.' };
  if (!s) {
    const base = R.slugify(input && input.title).slice(0, 80) || 'articol';
    const taken = new Set(all.map((x) => x.slug));
    s = base;
    for (let i = 2; taken.has(s); i++) s = base + '-' + i;
  }
  const c = clean(input, s);
  if (c.error) return { status: 400, error: c.error };
  const post = Object.assign(c.post, { updated: Date.now(), by: clip(by, 120) });
  await pipeline([['HSET', KEY(), s, JSON.stringify(post)]]);
  return { post: Object.assign({}, post, { origin: seeds()[s] ? 'repo' : 'mytoast', edited: !!seeds()[s] }) };
}

// A post written in MyToast goes away; a repo article is hidden (it can be brought back). revert: a repo
// article changed in MyToast goes back to its .md version, a hidden one is shown again.
async function remove(slug, revert) {
  const s = R.slugify(slug || '');
  if (!s) return { status: 400, error: 'Lipsește articolul.' };
  const fromRepo = !!seeds()[s];
  if (revert || !fromRepo) await pipeline([['HDEL', KEY(), s]]);
  else await pipeline([['HSET', KEY(), s, JSON.stringify({ slug: s, hidden: true, updated: Date.now() })]]);
  return { ok: true };
}

async function saveImage(img) {
  img = String(img || '');
  if (!/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(img)) return { status: 400, error: 'Imaginea nu a putut fi citită.' };
  if (img.length > IMG_MAX) return { status: 413, error: 'Imaginea e prea mare.' };
  const id = require('crypto').randomBytes(9).toString('hex');
  await pipeline([['SET', k('blog:img:' + id), img]]);
  return { url: '/api/blog?action=img&id=' + id };
}
async function image(id) {
  if (!/^[a-f0-9]{18}$/.test(String(id || ''))) return null;
  const [raw] = await pipeline([['GET', k('blog:img:' + id)]]);
  const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(raw || '');
  return m ? { type: m[1], data: Buffer.from(m[2], 'base64') } : null;
}

module.exports = { sources, source, render, toHtml, template, save, remove, saveImage, image };
