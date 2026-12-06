#!/usr/bin/env node
// Blueprint kit: command-line access to blueprint.json for Claude Code (Node 18+, no dependencies).
// Usage: node bp.mjs help
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const FILE = process.env.BLUEPRINT_FILE || 'blueprint.json';
const uid = () => Math.random().toString(36).slice(2, 10);
const die = m => { console.error('Error: ' + m); process.exit(1); };
if (!existsSync(FILE)) die(`${FILE} not found. Run this inside your blueprint-data repo.`);
const db = JSON.parse(readFileSync(FILE, 'utf8'));
if (!Array.isArray(db.projects)) die('blueprint.json has no projects list.');
const [cmd = 'help', ...args] = process.argv.slice(2);
const LABEL = { yellow: 'Fact', blue: 'Insight', orange: 'Risk', purple: 'Question', green: 'Idea', pink: 'Other', white: 'Plain' };

function findProject(q) {
  if (!q) return db.projects.find(p => p.id === db.activeProjectId) || db.projects[0];
  const s = q.toLowerCase();
  return db.projects.find(p => p.id === q) || db.projects.find(p => p.name.toLowerCase() === s) || db.projects.find(p => p.name.toLowerCase().includes(s)) || die(`No project matching "${q}".`);
}
const sections = p => p.items.filter(i => i.type === 'section');
const curPhase = p => p.phases.find(f => f.id === p.currentPhaseId) || p.phases[0];
function findSection(p, title) { const t = String(title || '').toLowerCase(); return sections(p).find(s => s.title.toLowerCase() === t) || sections(p).find(s => s.title.toLowerCase().startsWith(t)); }
function ensureSection(p, title, color = 'green') {
  if (!title) return null; let s = findSection(p, title); if (s) return s;
  const bottom = p.items.reduce((m, i) => Math.max(m, i.y + i.h), 0);
  s = { id: uid(), type: 'section', title, color: title === 'Deliverables' ? 'purple' : color, x: 0, y: bottom + 180, w: 840, h: 400 }; p.items.push(s); return s;
}
function place(p, s, w, h) {
  if (!s) { const right = p.items.reduce((m, i) => Math.max(m, i.x + i.w), 0); return { x: right + 120, y: 0, w, h }; }
  const kids = p.items.filter(i => i.sec === s.id); const pad = 40, gap = 30;
  const ov = (a, b) => a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;
  for (let y = pad; y < s.h + 4000; y += 20) for (let x = pad; x <= Math.max(pad, s.w - pad - w); x += 20) {
    const r = { x: s.x + x, y: s.y + y, w, h };
    if (!kids.some(k => ov(r, k))) { if (y + h + pad > s.h) s.h = y + h + pad; return r; }
  }
  return { x: s.x + pad, y: s.y + s.h, w, h };
}
const size = t => { const n = t.length; return n < 50 ? 190 : n < 120 ? 220 : n < 200 ? 250 : 280; };
function apply(p, o, refs = {}) {
  const ph = curPhase(p); ph.tasks = ph.tasks || []; const ref = r => refs[r] || (p.items.find(i => i.id === r) ? r : null);
  switch (o.op) {
    case 'add_note': { const s = ensureSection(p, o.section); const z = size(o.text); const it = { id: uid(), type: 'sticky', text: String(o.text), color: LABEL[o.color] ? o.color : 'yellow', ...place(p, s, z, z), sec: s ? s.id : null }; p.items.push(it); if (o.ref) refs[o.ref] = it.id; return it.id; }
    case 'add_doc': { const s = ensureSection(p, o.section || (o.deliverable ? 'Deliverables' : null)); const h = Math.min(1100, Math.max(260, 150 + String(o.body).split('\n').length * 30)); const it = { id: uid(), type: 'doc', title: String(o.title), body: String(o.body), ...(o.deliverable ? { deliverable: true } : {}), ...place(p, s, 600, h), sec: s ? s.id : null }; p.items.push(it); if (o.ref) refs[o.ref] = it.id; return it.id; }
    case 'add_page': { const s = ensureSection(p, o.section || 'Deliverables'); const it = { id: uid(), type: 'page', title: String(o.title), html: String(o.html), ...place(p, s, 520, 680), sec: s ? s.id : null }; p.items.push(it); return it.id; }
    case 'add_link': { const s = ensureSection(p, o.section); const it = { id: uid(), type: 'link', url: String(o.url), title: String(o.title || o.url), ...place(p, s, 320, 110), sec: s ? s.id : null }; p.items.push(it); return it.id; }
    case 'add_section': return ensureSection(p, o.title, o.color).id;
    case 'edit_item': { const it = p.items.find(i => i.id === o.id) || die('No item ' + o.id); for (const k of ['text', 'title', 'body', 'html', 'url', 'color', 'caption']) if (o[k] !== undefined) it[k] = o[k]; return it.id; }
    case 'move_item': { const it = p.items.find(i => i.id === o.id) || die('No item ' + o.id); const s = ensureSection(p, o.section); Object.assign(it, place(p, s, it.w, it.h), { sec: s.id }); return it.id; }
    case 'delete_item': { p.items = p.items.filter(i => i.id !== o.id); p.edges = (p.edges || []).filter(e => e.from !== o.id && e.to !== o.id); return o.id; }
    case 'connect': { const a = ref(o.from), b = ref(o.to); if (!a || !b) die('connect needs existing ids'); (p.edges = p.edges || []).push({ id: uid(), from: a, to: b, ...(o.label ? { label: o.label } : {}) }); return 'edge'; }
    case 'park': return apply(p, { op: 'add_note', section: 'Parking lot', text: o.text, color: 'purple', ref: o.ref }, refs);
    case 'add_task': { const t = { id: uid(), text: String(o.text), done: false, who: o.who === 'ai' ? 'ai' : 'you' }; ph.tasks.push(t); return t.id; }
    case 'complete_task': { const t = ph.tasks.find(x => x.id === o.id) || die('No task ' + o.id); t.done = true; return t.id; }
    case 'set_tasks': { ph.tasks = ph.tasks.filter(t => t.done).concat(o.tasks.map(t => ({ id: uid(), text: String(t.text), done: false, who: t.who === 'ai' ? 'ai' : 'you' }))); return 'tasks'; }
    default: die('Unknown op ' + o.op);
  }
}
function save(p) { p.updatedAt = Date.now(); db.savedAt = Date.now(); writeFileSync(FILE, JSON.stringify(db, null, 1)); }
function board(p) {
  const out = [`# ${p.name}`, p.idea ? `Idea: ${p.idea}` : '', p.goal ? `Goal: ${p.goal}` : '', '', '## Roadmap'];
  p.phases.forEach(f => { out.push(`- ${f.done ? '[x]' : f.id === p.currentPhaseId ? '[>]' : '[ ]'} ${f.title}: ${f.desc}`); (f.tasks || []).forEach(t => out.push(`    - [${t.done ? 'x' : ' '}] (${t.who}) ${t.text} {${t.id}}`)); });
  const pos = (a, b) => (a.y - b.y) || (a.x - b.x);
  for (const s of sections(p).sort(pos)) {
    out.push('', `## ${s.title} {${s.id}}`);
    for (const k of p.items.filter(i => i.sec === s.id && i.type !== 'section').sort(pos)) out.push(`- {${k.id}} ${k.type === 'sticky' ? `(${LABEL[k.color] || 'Note'}) ${k.text.replace(/\n/g, ' ')}` : k.type === 'doc' ? `Doc "${k.title}"` : k.type === 'page' ? `Page "${k.title}"` : k.type === 'link' ? `Link ${k.title} <${k.url}>` : `Photo ${k.caption || ''}`}`);
  }
  return out.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}

switch (cmd) {
  case 'list': for (const p of db.projects) console.log(`${p.id}  ${p.name}  (current: ${(curPhase(p) || {}).title})`); break;
  case 'board': console.log(board(findProject(args[0]))); break;
  case 'doc': { const p = findProject(args[1]); const d = p.items.find(i => i.id === args[0]) || die('No item ' + args[0]); console.log(d.type === 'page' ? d.html : `# ${d.title}\n\n${d.body}`); break; }
  case 'add-note': { const [proj, section, color, ...t] = args; const p = findProject(proj); console.log(apply(p, { op: 'add_note', section, color, text: t.join(' ') })); save(p); break; }
  case 'add-doc': { const [proj, section, title, file] = args; const p = findProject(proj); console.log(apply(p, { op: 'add_doc', section, title, body: readFileSync(file, 'utf8') })); save(p); break; }
  case 'ops': { const [proj, file] = args; const p = findProject(proj); const ops = JSON.parse(readFileSync(file || 0, 'utf8')); const refs = {}; for (const o of (Array.isArray(ops) ? ops : [ops])) console.log(o.op, '->', apply(p, o, refs)); save(p); break; }
  default:
    console.log(`Blueprint kit
  node bp.mjs list                                 projects
  node bp.mjs board [project]                      roadmap, tasks and board with ids
  node bp.mjs doc <itemId> [project]               print a document or page
  node bp.mjs add-note <project> <section> <color> <text...>
  node bp.mjs add-doc <project> <section> <title> <file.md>
  node bp.mjs ops <project> <ops.json | ->         apply a JSON array of operations (see CLAUDE.md)
Colors: yellow=fact, blue=insight, orange=risk, purple=question, green=idea`);
}
