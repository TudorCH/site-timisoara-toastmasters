// Pathways progress, project by project. Three sources, strongest first:
//   1. a project the member asked to validate and the VPE, their mentor or an admin approved (dash:pw:<ref>)
//   2. a speech held in a past club meeting (saved agenda) or declared and confirmed by VPE (dash:speeches)
//   3. the levels the club export says are completed (Basecamp, imported by VPE): all their projects count
// A request that is waiting or was refused shows as such until one of the above proves the project.
const PW = require('../../pathways-data.js');

const nameKey = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1).sort().join(' ');
const ST = ['cerut', 'aprobat', 'respins'];

function cleanItem(x) {
  if (!x || !ST.includes(x.st)) return null;
  return { st: x.st, at: Number(x.at) || 0, by: String(x.by || '').slice(0, 60), date: /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') ? x.date : '', note: String(x.note || '').slice(0, 300), why: String(x.why || '').slice(0, 300) };
}
// The level's project list for a path name; level 1 for any path (or none)
function levelOf(pathName, level) {
  const p = PW.PATHS[pathName];
  if (p) return p.levels[level - 1] || null;
  return level === 1 ? PW.L1 : null;
}
function validProject(pathName, level, project) {
  const lv = levelOf(pathName, level);
  return !!lv && (pathName === '' ? level === 1 : !!PW.PATHS[pathName]) && lv.required.concat(lv.electives).includes(project);
}

// items: { "<path|*>|<level>|<project>": item }, agendas: saved agendas, speeches: dash:speeches values of everyone,
// exp: { paths: [{ name, completed }] } from the club export. Returns the paths with their levels and projects.
function build({ name, items, agendas, speeches, exp, today }) {
  const nk = nameKey(name);
  const proof = {}; // key -> { src, date, title }
  const usedPaths = new Set();
  const prove = (pathName, level, project, src, date, title) => {
    level = Math.min(5, Math.max(1, parseInt(level, 10) || 1));
    if (!PW.PATHS[pathName] && level !== 1) return;
    const p = PW.match(PW.PATHS[pathName] ? pathName : '', level, project);
    if (!p) return;
    if (PW.PATHS[pathName]) usedPaths.add(pathName);
    const key = PW.key(pathName, level, p);
    if (!proof[key] || proof[key].date > date) proof[key] = { src, date, title: String(title || '').slice(0, 140) };
  };
  (agendas || []).forEach((a) => {
    if (!a || !a.date || a.date >= today) return;
    (a.speeches || []).forEach((sp) => {
      if (sp && !sp.free && sp.speaker && nameKey(sp.speaker) === nk) prove(sp.path, sp.level, sp.project, 'agenda', a.date, sp.title);
    });
  });
  (speeches || []).forEach((v) => { if (v && v.nk === nk && v.status === 'confirmat' && v.date <= today) prove(v.path, v.level, v.project, 'discurs', v.date, v.title); });

  // tiDone: levels the export says are done on a current path; retired: the same on a path Toastmasters retired
  // (Effective Coaching, Innovative Planning, ...), whose projects past Level 1 are not listed here
  const tiDone = {}, retired = {};
  ((exp && exp.paths) || []).forEach((p) => {
    const done = Math.max(0, Math.min(5, +p.completed || 0)), pn = String((p && p.name) || '').slice(0, 60);
    if (PW.PATHS[pn]) { tiDone[pn] = done; usedPaths.add(pn); } else if (pn) retired[pn] = Math.max(done, retired[pn] || 0);
  });
  Object.keys(items || {}).forEach((key) => { const pn = key.split('|')[0]; if (PW.PATHS[pn]) usedPaths.add(pn); });
  // the export's paths first, in its order (it lists the one in progress first), then the others
  const fromExp = [...new Set(((exp && exp.paths) || []).map((p) => String((p && p.name) || '').slice(0, 60)).filter((n) => n in tiDone || n in retired))];
  const order = fromExp.concat([...usedPaths].filter((n) => !fromExp.includes(n)).sort());
  const names = order.length ? order : [''];
  const tiL1 = Math.max(0, ...Object.values(tiDone), ...Object.values(retired)) >= 1;

  const paths = names.map((pathName) => {
    const def = PW.PATHS[pathName];
    const old = !def && pathName in retired;
    const lvls = def ? def.levels : old ? [PW.L1, null, null, null, null] : [PW.L1];
    const levels = lvls.map((lv, i) => {
      const n = i + 1;
      // a retired path past Level 1: only what the export says
      if (!lv) return { n, title: '', choose: 0, projects: [], done: 0, need: 0, complete: retired[pathName] >= n, flat: true };
      const ti = n === 1 ? tiL1 : (tiDone[pathName] || 0) >= n;
      const one = (project, req) => {
        const key = PW.key(pathName, n, project), it = cleanItem(items && items[key]), pr = proof[key];
        const o = { p: project, req, key, st: '', src: '', date: '', by: '', note: '', why: '' };
        if (it && it.st === 'aprobat') Object.assign(o, { st: 'aprobat', src: 'aprobat', date: it.date || '', by: it.by, note: it.note });
        else if (pr) Object.assign(o, { st: 'aprobat', src: pr.src, date: pr.date, note: pr.title });
        else if (ti) Object.assign(o, { st: 'aprobat', src: 'ti' });
        else if (it) Object.assign(o, { st: it.st, src: 'cerere', date: it.date, by: it.by, note: it.note, why: it.why });
        return o;
      };
      const projects = lv.required.map((p) => one(p, true)).concat(lv.electives.map((p) => one(p, false)));
      const reqDone = projects.filter((x) => x.req && x.st === 'aprobat').length;
      const elDone = projects.filter((x) => !x.req && x.st === 'aprobat').length;
      const need = lv.required.length + lv.choose;
      const done = Math.min(need, reqDone + Math.min(elDone, lv.choose));
      return { n, title: lv.title, choose: lv.choose, projects, done, need, complete: ti || done >= need };
    });
    const completed = levels.filter((l) => l.complete).length;
    const cur = levels.find((l) => !l.complete);
    return { name: pathName, code: def ? def.code : '', levels, completed, current: cur ? cur.n : 0, retired: old || undefined };
  });
  const pending = Object.keys(items || {}).filter((key) => { const it = cleanItem(items[key]); return it && it.st === 'cerut'; }).length;
  return { paths, pending };
}
// Upstash HGETALL: flat [field, value, ...] -> { field: parsed }
function itemsOf(raw) {
  const out = {};
  for (let i = 0; Array.isArray(raw) && i < raw.length; i += 2) { try { out[raw[i]] = JSON.parse(raw[i + 1]); } catch (e) { /* skip */ } }
  return out;
}
module.exports = { build, itemsOf, cleanItem, validProject, levelOf, nameKey, PW };
