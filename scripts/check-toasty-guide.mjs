// Checks that Toasty's MyToast guide (content/mytoast-guide.md) keeps up with the code. Runs with every build
// (npm run build) and only warns: it never stops a deploy.
//   1. every page in ROUTES (dashboard.js) and every link under Unelte is named in the guide
//   2. with git history at hand (locally; Vercel's clone may not have it): MyToast changed after the guide did
// What Toasty reads on its own from the code (api/_lib/mytoast-toasty.js) needs no check: the menu and the
// officers' sections reach it with the next deploy. The guide is what explains them.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const GUIDE = 'content/mytoast-guide.md';
const UI = ['dashboard.js', 'dashboard.html', 'dashboard-roles.js', 'dashboard-reports.js', 'role-info.js', 'admin'];
const warn = [];

try {
  const guide = fs.readFileSync(path.join(ROOT, GUIDE), 'utf8');
  const src = fs.readFileSync(path.join(ROOT, 'dashboard.js'), 'utf8');
  const at = src.indexOf('var ROUTES = [');
  const routes = [...src.slice(at, src.indexOf('];', at)).matchAll(/\{ id: '([\w-]+)', t: '([^']+)'/g)];
  for (const [, id, t] of routes) if (!guide.includes('#' + id) && !guide.includes(t)) warn.push(`pagina „${t}” (#${id}) nu apare în ghid`);
  const nav = src.slice(src.indexOf('function renderNav'), src.indexOf('function openSheet'));
  for (const [, t] of nav.matchAll(/svg\('\w+'\) \+ '([^<']+)<\/a>/g)) if (!guide.includes(t)) warn.push(`unealta „${t}” nu apare în ghid`);
} catch (e) {
  warn.push('nu am putut citi ghidul sau dashboard.js: ' + e.message);
}

try {
  const last = (paths) => Number(execSync(`git log -1 --format=%ct -- ${paths.join(' ')}`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 0);
  const ui = last(UI), g = last([GUIDE]);
  if (ui && g && ui > g) warn.push(`MyToast s-a schimbat (${new Date(ui * 1000).toISOString().slice(0, 10)}) după ultima actualizare a ghidului (${new Date(g * 1000).toISOString().slice(0, 10)}). Dacă schimbarea se vede pentru membri, trece-o în ${GUIDE}.`);
} catch { /* no git history here */ }

if (warn.length) console.warn('Toasty, ghidul MyToast:\n' + warn.map((w) => '  - ' + w).join('\n'));
else console.log('Toasty, ghidul MyToast: la zi.');
