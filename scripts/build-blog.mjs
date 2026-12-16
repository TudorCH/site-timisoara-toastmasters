// Generează blogul din content/blog/*.md:
//   blog-posts.json    lista, rezerva pentru /blog dacă /api/blog nu răspunde
//   blog/<slug>.html   doar cu --drafts, ca previzualizare locală
// Pe site, /blog/<slug>, lista și sitemap-blog.xml vin din /api/blog: articolele de aici plus cele scrise
// sau modificate din MyToast (salvate în baza de date). Build-ul verifică totuși fiecare articol.
// Șablonul și randarea sunt în api/_lib/blog-render.js, comune cu /api/blog.
// Rulează la fiecare deploy (npm run build). `--drafts` include și articolele cu draft: true.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import matter from 'gray-matter';
import { marked } from 'marked';

const require = createRequire(import.meta.url);
const { ROOT, CATS, fromMatter, normalize, byDate, articlePage, listItem } = require('../api/_lib/blog-render.js');

const SRC = path.join(ROOT, 'content', 'blog');
const OUT = path.join(ROOT, 'blog');
const WITH_DRAFTS = process.argv.includes('--drafts');

function readPosts() {
  if (!fs.existsSync(SRC)) return [];
  return fs.readdirSync(SRC).filter(f => f.endsWith('.md')).map(f => {
    const { data, content } = matter(fs.readFileSync(path.join(SRC, f), 'utf8'));
    for (const k of ['title', 'date', 'category']) {
      if (!data[k]) throw new Error(`${f}: lipsește câmpul obligatoriu "${k}"`);
    }
    if (!CATS[data.category]) throw new Error(`${f}: categorie necunoscută "${data.category}" (${Object.keys(CATS).join(', ')})`);
    const src = fromMatter(f, data, content);
    return normalize(src, marked.parse(src.body));
  }).filter(p => WITH_DRAFTS || !p.draft).sort(byDate);
}

function main() {
  const posts = readPosts();
  const tpl = fs.readFileSync(path.join(ROOT, 'blog.html'), 'utf8');

  // Article pages are rendered by /api/blog at /blog/<slug>. Static copies would stay reachable at
  // /blog/<slug>.html with the old text after an edit or a hide, so they are only written for --drafts
  // (a local preview).
  fs.rmSync(OUT, { recursive: true, force: true });
  if (WITH_DRAFTS) {
    fs.mkdirSync(OUT, { recursive: true });
    for (const p of posts) fs.writeFileSync(path.join(OUT, `${p.slug}.html`), articlePage(tpl, p));
  }
  fs.writeFileSync(path.join(ROOT, 'blog-posts.json'), JSON.stringify(posts.map(listItem), null, 1));
  // sitemap-blog.xml: served by /api/blog (vercel.json), so it lists the articles written in MyToast too
  fs.rmSync(path.join(ROOT, 'sitemap-blog.xml'), { force: true });

  console.log(`blog: ${posts.length} articol(e)${WITH_DRAFTS ? ' (cu ciorne)' : ''}`);
}

main();
