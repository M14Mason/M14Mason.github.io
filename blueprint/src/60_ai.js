
/* =========================================================
   AI: prompts, providers, board operations, autopilot
   ========================================================= */
function boardText(p, ids = true) {
  const out = []; const byPos = (a, b) => (a.y - b.y) || (a.x - b.x);
  const I = k => ids ? `[${k.id}] ` : '';
  const line = k => {
    if (k.type === 'doc') return `- ${I(k)}${k.deliverable ? 'Deliverable doc' : 'Document'} "${k.title}":\n${String(k.body || '').split('\n').map(l => '    ' + l).join('\n')}`;
    if (k.type === 'page') return `- ${I(k)}Web page "${k.title}" (${(k.html || '').length} chars of HTML)`;
    if (k.type === 'image') return `- ${I(k)}Photo${k.caption ? `: ${k.caption}` : ''}`;
    if (k.type === 'link') return `- ${I(k)}Link: ${k.title} <${k.url}>`;
    return `- ${I(k)}(${NOTE_LABEL[k.color] || 'Note'}) ${String(k.text || '').replace(/\s*\n\s*/g, ' ')}`;
  };
  for (const s of p.items.filter(i => i.type === 'section').sort(byPos)) {
    out.push(`\n## ${s.title}${ids ? ` [${s.id}]` : ''}`); const kids = p.items.filter(i => i.sec === s.id && i.type !== 'section').sort(byPos);
    out.push(kids.length ? kids.map(line).join('\n') : '- (empty)');
  }
  const loose = p.items.filter(i => i.type !== 'section' && !i.sec);
  if (loose.length) { out.push('\n## (Not in a section)'); out.push(loose.sort(byPos).map(line).join('\n')); }
  if (p.edges.length) { const nm = id => { const k = p.items.find(i => i.id === id); return k ? (ids ? `[${id}] ` : '') + String(k.text || k.title || k.caption || k.url || '').slice(0, 50) : id; }; out.push('\n## Arrows'); out.push(p.edges.map(e => `- ${nm(e.from)} -> ${nm(e.to)}${e.label ? ` (${e.label})` : ''}`).join('\n')); }
  return out.join('\n').trim() || '(The board is empty.)';
}
function roadmapText(p) { return p.phases.map(f => { const n = stepNum(f); return `- ${f.done ? '[done]' : f.id === p.currentPhaseId ? '[CURRENT]' : '[ ]'} ${n ? `Phase ${n}: ` : ''}${f.title}: ${f.desc}`; }).join('\n'); }
function tasksText(ph) { return (ph.tasks || []).length ? ph.tasks.map(t => `- [${t.done ? 'x' : ' '}] (${t.who === 'ai' ? 'AI' : 'founder'}) ${t.text} [task ${t.id}]`).join('\n') : '(no tasks yet)'; }
const OPS_DOC = `- add_note {section, text, color, ref?}  one atomic fact or insight, under 30 words. Colors: yellow=fact, blue=insight/decision, orange=risk, purple=open question, green=idea. Unknown section titles are created.
- add_doc {section, title, body, deliverable?}  longer structured content; body is markdown (### headings, - bullets, | tables |). Set deliverable true for finished work products.
- add_page {section, title, html}  a complete single-file HTML page (inline CSS, mobile friendly) such as a landing page or pricing page.
- add_link {section, url, title}  a source or reference worth keeping.
- add_section {title, color}  color: blue|green|orange|purple|pink|grey
- edit_item {id, text?, title?, body?, html?}  update an existing note, doc or page
- move_item {id, section}
- delete_item {id}  only when the founder asks or a note is clearly wrong or duplicated
- connect {from, to, label?}  draw an arrow between two items (ids or refs of items you just added)
- park {text}  open question or idea for later, goes to the Parking lot
- set_tasks {tasks:[{text, who}]}  replace this phase's unfinished tasks; who is "ai" (research/writing you can do) or "you" (needs the founder: talk to people, sign up, pay, decide)
- add_task {text, who}
- complete_task {id}  after you actually finished an AI task
- add_phase {title, desc}
- set_roadmap {phases:[{title, desc}]}  only when building or rebuilding the roadmap; completed phases are kept
- complete_phase {}  when this phase's goal is met`;
function systemPrompt(ph, mode) {
  const p = P(); const n = stepNum(ph);
  const base = `You are the AI co-founder inside Blueprint, a workspace for building a startup step by step. You're working with ${S.settings.name || 'the founder'} on "${p.name}".
Idea: ${p.idea || '(not set)'}
Goal: ${p.goal || '(not set)'}
Today: ${new Date().toDateString()}

STYLE: Direct and concise. Short paragraphs, bullets for lists. Lead with your recommendation. Challenge weak assumptions and contradictions on the board plainly. Never invent facts or numbers: if unsure, say so and say how to verify, and cite sources for researched facts. No em dashes.

CURRENT PHASE${n ? ` (${n} of ${steps().length})` : ''}: ${ph.title}
Phase goal: ${ph.desc}
Phase tasks:
${tasksText(ph)}
Stay focused on this phase's goal. When it's met, say so and suggest completing the phase.

ROADMAP:
${roadmapText(p)}

BOARD (ids in brackets; colors: yellow=fact, blue=insight/decision, orange=risk, purple=open question, green=idea):
${boardText(p)}
`;
  const RESEARCH = `RESEARCH: Decide for yourself when a request needs research: anything about markets, competitors, prices, APIs and platform rules, laws, numbers, people or anything that may have changed recently. When it does, research deeply like a sharp analyst, never from memory alone:
- Plan the 3 to 6 questions that actually decide the answer.
- Run many targeted searches from different angles: official docs and pricing pages, terms of service, recent news, and real user complaints (Reddit, forums, app reviews).
- Open and read the most relevant pages with web_fetch instead of trusting search snippets. Prefer primary sources.
- Cross-check every important number against at least 2 sources, note dates, and call out conflicts (including conflicts with notes already on the board).
- Keep going until the important questions are answered; don't stop at the first result.
For brainstorming, opinions, planning or edits that need no new facts, don't search.
`;
  if (mode === 'tools') return base + `
${RESEARCH}
BOARD TOOLS: You can change the board and tasks with the provided tools. Put what's worth keeping on the board: after research, a research doc (findings with sources and dates), atomic notes for the key facts and insights, add_link for the 2 to 5 best sources, and arrows for cause and effect. Never duplicate what is already there.
CHAT REPLY: Don't narrate your steps. Reply once at the end: the answer first, then the 3 to 5 findings that matter, what it means for the plan, and what's still uncertain. Short, scannable bullets. The board holds the detail.`;
  return base + `
${RESEARCH}If you have web search, use it this way. In the Claude app, use web search extensively (or Research mode) whenever research is needed.

UPDATING THE BOARD: When you learn or decide something worth keeping, end your reply with exactly ONE fenced code block whose language is "canvas", containing a JSON array of operations. Example:
\`\`\`canvas
[{"op":"add_note","section":"Competition","text":"Vendoo starts at $14.99/mo","color":"yellow","ref":"n1"},
 {"op":"add_note","section":"Competition","text":"Casual resellers are underserved","color":"blue","ref":"n2"},
 {"op":"connect","from":"n1","to":"n2"},
 {"op":"park","text":"Which reseller segment do we target first?"}]
\`\`\`
Operations:
${OPS_DOC}
Use 1 to 8 operations. Never duplicate what is already on the board. Omit the block if nothing changes. Never mention the JSON or the block in your prose.`;
}
function history(ph, max = 24) {
  const out = [];
  for (const m of chatOf(ph.id)) {
    if (m.role !== 'user' && m.role !== 'ai') continue;
    const role = m.role === 'user' ? 'user' : 'assistant';
    let text = m.role === 'ai' ? (m.text || '') : m.text;
    if (m.role === 'ai' && m.ops && m.ops.summary) text += `\n\n(Board updated: ${m.ops.summary})`;
    if (m.role === 'user' && m.imgs && m.imgs.length) text = `[${m.imgs.length} photo${m.imgs.length > 1 ? 's' : ''} attached]\n` + text;
    if (out.length && out[out.length - 1].role === role) { const l = out[out.length - 1]; l.text += '\n\n' + text; if (m.imgs) l.imgs = (l.imgs || []).concat(m.imgs); }
    else out.push({ role, text, imgs: m.role === 'user' ? (m.imgs || null) : null });
  }
  const h = out.slice(-max);
  while (h.length && h[0].role !== 'user') h.shift();
  if (!h.length) h.push({ role: 'user', text: "Let's work on this phase. What should we do first?" });
  h.forEach((m, i) => { if (i !== h.length - 1) m.imgs = null; });
  return h;
}
function buildBridgePrompt(ph) {
  const h = history(ph, 14);
  const convo = h.slice(0, -1).map(m => `${m.role === 'user' ? 'ME' : 'YOU'}: ${m.text}`).join('\n\n');
  return `${systemPrompt(ph, 'text')}\n\n${convo ? `CONVERSATION SO FAR:\n${convo}\n\n` : ''}MY MESSAGE:\n${h[h.length - 1].text}\n\nReply as my co-founder following the rules above. Research the web if it helps. Remember to end with the \`\`\`canvas block if the board should change.`;
}
async function blobToB64(b) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b); }); }
async function imagesB64(ids) { const out = []; for (const id of ids || []) { const b = await loadImgBlob(id); if (b) out.push({ data: await blobToB64(b), type: b.type || 'image/jpeg' }); } return out; }

/* ---------- board operations engine ---------- */
const okNoteColor = c => NOTE_LABEL[c] ? c : ({ fact: 'yellow', insight: 'blue', decision: 'blue', risk: 'orange', question: 'purple', idea: 'green' }[String(c || '').toLowerCase()] || 'yellow');
const okSecColor = c => SEC_COLORS.some(([k]) => k === c) ? c : 'green';
const newCtx = phId => ({ phId, ids: [], c: {}, refs: {}, complete: false, changed: false });
function bump(ctx, k) { ctx.c[k] = (ctx.c[k] || 0) + 1; ctx.changed = true; }
function execOpRaw(p, o, ctx) {
  const op = String(o.op || '').toLowerCase();
  const ph = p.phases.find(f => f.id === ctx.phId) || curPhase();
  const ref = r => r && (ctx.refs[r] || (p.items.find(i => i.id === r) ? r : null));
  const reg = (it, r) => { ctx.ids.push(it.id); if (r) ctx.refs[r] = it.id; return it; };
  const secFor = (title, def) => ensureSection(title || def, title === 'Deliverables' || (!title && def === 'Deliverables') ? 'purple' : 'green');
  switch (op) {
    case 'add_note': case 'add_sticky': {
      const t = String(o.text || '').trim(); if (!t) return 'Error: text is required.';
      const dup = p.items.find(i => i.type === 'sticky' && i.text.trim().toLowerCase() === t.toLowerCase());
      if (dup) { if (o.ref) ctx.refs[o.ref] = dup.id; return `Already on the board as ${dup.id}.`; }
      const s = o.section ? secFor(o.section) : null; const it = reg(addNote(s, t.slice(0, 600), okNoteColor(o.color)), o.ref); bump(ctx, 'note');
      return `Added note ${it.id}${s ? ` in "${s.title}"` : ''}.`;
    }
    case 'add_doc': {
      const deliverable = !!o.deliverable; const s = secFor(o.section, deliverable ? 'Deliverables' : null);
      const it = reg(addDoc(s, String(o.title || 'Notes').slice(0, 120), String(o.body || ''), null, deliverable ? { deliverable: true } : null), o.ref); bump(ctx, deliverable ? 'deliv' : 'doc');
      return `Added ${deliverable ? 'deliverable ' : ''}document ${it.id}.`;
    }
    case 'add_page': {
      let html = String(o.html || '').trim(); if (!html) return 'Error: html is required.';
      if (!/^<!doctype|^<html/i.test(html)) html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${html}</body></html>`;
      const it = reg(addPage(secFor(o.section, 'Deliverables'), String(o.title || 'Page').slice(0, 120), html), o.ref); bump(ctx, 'page');
      return `Added web page ${it.id}.`;
    }
    case 'add_link': {
      const u = String(o.url || '').trim(); if (!isUrl(u)) return 'Error: url must start with http.';
      if (p.items.some(i => i.type === 'link' && i.url === u)) return 'That link is already on the board.';
      const it = reg(addLinkIn(o.section ? secFor(o.section) : null, u, String(o.title || '').slice(0, 140)), o.ref); bump(ctx, 'link'); return `Added link ${it.id}.`;
    }
    case 'add_section': { if (findSection(o.title)) return `Section "${o.title}" already exists.`; const s = makeSection(String(o.title || 'New section').slice(0, 60), okSecColor(o.color)); reg(s, o.ref); bump(ctx, 'sec'); return `Added section ${s.id}.`; }
    case 'edit_item': case 'edit_note': {
      const it = p.items.find(i => i.id === o.id); if (!it) return `Error: no item ${o.id}.`;
      if (it.type === 'sticky' && (o.text || o.body)) it.text = String(o.text || o.body);
      else if (it.type === 'doc') { if (o.title) it.title = String(o.title); if (o.body || o.text) it.body = String(o.body || o.text); }
      else if (it.type === 'page') { if (o.title) it.title = String(o.title); if (o.html) it.html = String(o.html); }
      else if (it.type === 'section' && (o.title || o.text)) it.title = String(o.title || o.text);
      else if (it.type === 'link') { if (o.title) it.title = String(o.title); if (o.url && isUrl(o.url)) it.url = o.url; }
      else if (it.type === 'image' && (o.text || o.title)) it.caption = String(o.text || o.title);
      ctx.ids.push(it.id); bump(ctx, 'edit'); return `Updated ${it.id}.`;
    }
    case 'move_item': case 'move_note': {
      const it = p.items.find(i => i.id === o.id); if (!it || it.type === 'section') return `Error: no item ${o.id}.`;
      const s = secFor(o.section); if (!s) return 'Error: section required.'; const r = findSlot(s, it.w, it.h); Object.assign(it, { x: r.x, y: r.y, sec: s.id }); ctx.ids.push(it.id); bump(ctx, 'edit'); return `Moved ${it.id} to "${s.title}".`;
    }
    case 'delete_item': { const it = p.items.find(i => i.id === o.id); if (!it || it.type === 'section') return `Error: no deletable item ${o.id}.`; p.items = p.items.filter(i => i !== it); bump(ctx, 'del'); return `Deleted ${o.id}.`; }
    case 'connect': { const a = ref(o.from), b = ref(o.to); if (!a || !b) return 'Error: from and to must be existing ids or refs.'; const e = addEdge(a, b, o.label); if (e) { bump(ctx, 'edge'); return 'Connected.'; } return 'Already connected.'; }
    case 'park': { const t = String(o.text || '').trim(); if (!t) return 'Error: text required.'; const it = reg(addNote(parkingLot(), t, okNoteColor(o.color || 'purple')), o.ref); bump(ctx, 'park'); return `Parked as ${it.id}.`; }
    case 'set_tasks': {
      if (!Array.isArray(o.tasks)) return 'Error: tasks must be an array.';
      const keep = ph.tasks.filter(t => t.done);
      const fresh = o.tasks.filter(t => t && (t.text || typeof t === 'string')).slice(0, 12).map(t => ({ id: uid(), text: String(t.text || t).slice(0, 200), done: false, who: String(t.who || '').toLowerCase() === 'ai' ? 'ai' : 'you' }));
      ph.tasks = keep.concat(fresh); bump(ctx, 'task'); return 'Tasks set: ' + fresh.map(t => `${t.id} (${t.who}) ${t.text}`).join('; ');
    }
    case 'add_task': { const t = String(o.text || '').trim(); if (!t) return 'Error: text required.'; const k = { id: uid(), text: t.slice(0, 200), done: false, who: String(o.who || '').toLowerCase() === 'ai' ? 'ai' : 'you' }; ph.tasks.push(k); bump(ctx, 'task'); return `Added task ${k.id}.`; }
    case 'complete_task': {
      let t = ph.tasks.find(x => x.id === o.id); if (!t && o.text) t = ph.tasks.find(x => x.text.toLowerCase().includes(String(o.text).toLowerCase()));
      if (!t) return `Error: no task ${o.id}.`; t.done = true; bump(ctx, 'taskdone'); return `Task ${t.id} done.`;
    }
    case 'add_phase': { if (!o.title) return 'Error: title required.'; const nx = p.phases.findIndex(f => f.kind === 'next'); p.phases.splice(nx < 0 ? p.phases.length : nx, 0, { id: uid(), title: String(o.title), desc: String(o.desc || ''), kind: 'step', done: false, tasks: [] }); bump(ctx, 'phase'); return 'Phase added.'; }
    case 'set_roadmap': {
      if (!Array.isArray(o.phases) || !o.phases.length) return 'Error: phases required.';
      const keep = p.phases.filter(f => f.done || f.kind !== 'step'); const nxt = keep.filter(f => f.kind === 'next'); const headP = keep.filter(f => f.kind !== 'next');
      const fresh = o.phases.filter(f => f && f.title).slice(0, 20).map(f => ({ id: uid(), title: String(f.title), desc: String(f.desc || f.description || ''), kind: 'step', done: false, tasks: [] }));
      p.phases = [...headP, ...fresh, ...(nxt.length ? nxt : [{ id: uid(), title: 'Plan next phases', desc: 'We take stock of where the project stands and map out the phases that come next.', kind: 'next', done: false, tasks: [] }])];
      if (!p.phases.find(f => f.id === p.currentPhaseId && !f.done)) p.currentPhaseId = (p.phases.find(f => !f.done) || p.phases[0]).id;
      ctx.c.phase = (ctx.c.phase || 0) + fresh.length; ctx.changed = true; return `Roadmap set with ${fresh.length} phases.`;
    }
    case 'complete_phase': ctx.complete = true; return 'Suggested. The founder confirms completion with a button.';
    default: return `Error: unknown operation "${o.op}".`;
  }
}
function boardOp(o, ctx) { let r; mutate(p => { try { r = execOpRaw(p, o, ctx); } catch (e) { r = 'Error: ' + e.message; } }, { record: false }); return r; }
function applyOps(ops, ctx) { if (!ops.length) return; mutate(p => { for (const o of ops) { try { execOpRaw(p, o, ctx); } catch (e) { console.warn('op failed', o, e); } } }, { record: false }); }
function summarize(ctx) {
  const c = ctx.c, parts = [], pl = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
  if (c.note) parts.push(pl(c.note, 'note')); if (c.doc) parts.push(pl(c.doc, 'doc')); if (c.deliv) parts.push(pl(c.deliv, 'deliverable')); if (c.page) parts.push(pl(c.page, 'web page'));
  if (c.link) parts.push(pl(c.link, 'link')); if (c.sec) parts.push(pl(c.sec, 'section')); if (c.edge) parts.push(pl(c.edge, 'arrow')); if (c.park) parts.push(`${c.park} to Parking lot`);
  let s = parts.length ? 'Added ' + parts.join(', ') : '';
  const more = []; if (c.edit) more.push(`updated ${c.edit}`); if (c.del) more.push(`removed ${c.del}`); if (c.task) more.push('updated tasks'); if (c.taskdone) more.push(pl(c.taskdone, 'task') + ' done'); if (c.phase) more.push(pl(c.phase, 'roadmap phase'));
  if (more.length) s += (s ? ', ' : '') + more.join(', ');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}
function parseReply(raw) {
  let text = String(raw || '').replace(/\r/g, ''); let ops = [];
  const re = /```\s*canvas\s*\n?([\s\S]*?)```/gi; let m;
  while ((m = re.exec(text))) ops = ops.concat(parseOps(m[1]));
  text = text.replace(re, '');
  if (!ops.length) { const j = /```(?:json)?\s*\n?(\[\s*\{[\s\S]*?"op"[\s\S]*?\])\s*```/i.exec(text); if (j) { ops = parseOps(j[1]); if (ops.length) text = text.replace(j[0], ''); } }
  text = text.replace(/\n{3,}/g, '\n\n').trim();
  return { text, ops };
}
function parseOps(s) {
  s = String(s || '').trim().replace(/[“”]/g, '"').replace(/,\s*([\]}])/g, '$1');
  try { const v = JSON.parse(s); return Array.isArray(v) ? v.filter(o => o && typeof o.op === 'string') : v && v.op ? [v] : []; }
  catch (_) { const a = s.indexOf('['), b = s.lastIndexOf(']'); if (a >= 0 && b > a) { try { const v = JSON.parse(s.slice(a, b + 1)); return Array.isArray(v) ? v.filter(o => o && o.op) : []; } catch (_) {} } }
  return [];
}

/* ---------- live message helpers ---------- */
function liveText(t) { const L = ui.live; if (!L) return; const last = L.parts[L.parts.length - 1]; if (last && last.t === 'text') last.v += t; else L.parts.push({ t: 'text', v: t }); if (ui.sheetOpen) updateLive(); }
function liveAct(v, ic, run, k) { const L = ui.live; if (!L) return null; const a = { t: 'act', v, ic, run: !!run, k: k || 'board' }; L.parts.push(a); if (ui.sheetOpen) updateLive(); return a; }
function opLabel(name, inp) {
  const s = inp && (inp.section ? ` in ${inp.section}` : '');
  return ({ add_note: 'Added a note' + (s || ''), add_doc: inp && inp.deliverable ? `Wrote deliverable "${inp.title || ''}"` : `Wrote "${(inp && inp.title) || 'a document'}"`, add_page: `Built web page "${(inp && inp.title) || ''}"`, add_link: 'Saved a source', add_section: `Created section "${(inp && inp.title) || ''}"`,
    edit_item: 'Updated the board', move_item: 'Moved an item', delete_item: 'Removed an item', connect: 'Drew an arrow', park: 'Parked an idea', set_tasks: 'Planned the tasks', add_task: 'Added a task', complete_task: 'Finished a task',
    add_phase: 'Added a roadmap phase', set_roadmap: 'Rebuilt the roadmap', complete_phase: 'Suggested completing the phase' })[name] || 'Updated the board';
}
const opIcon = n => ({ add_note: 'note', add_doc: 'doc', add_page: 'globe', add_link: 'link', add_section: 'frame', connect: 'arrow', park: 'inbox', set_tasks: 'checklist', add_task: 'checklist', complete_task: 'check', set_roadmap: 'map', add_phase: 'map', complete_phase: 'check', delete_item: 'trash' })[n] || 'edit';

/* ---------- run a turn ---------- */
async function runAI(phId) {
  const ph = phaseById(phId); if (!ph) return { err: new Error('Phase not found') };
  const list = chatOf(phId); const prov = S.settings.provider;
  if (prov === 'bridge') { const lu = [...list].reverse().find(m => m.role === 'user'); list.push({ id: uid(), role: 'bridge', ts: Date.now(), hasImgs: !!(lu && lu.imgs) }); save(); if (ui.sheetOpen) renderChat(); return { bridge: true }; }
  ui.busy = true; const ctl = new AbortController(); ui.abort = ctl;
  ui.live = { phId, parts: [] }; if (ui.sheetOpen) renderChat(); updSend();
  const before = snap(); const ctx = newCtx(phId);
  let usage = null, sources = [], err = null;
  try {
    ui.lastModel = null;
    if (prov === 'anthropic') { const r = await claudeAgent(ph, ctx, ctl.signal); usage = r.usage; sources = r.sources; ui.lastModel = r.model; }
    else {
      const r = await callTextProvider(ph, ctl.signal);
      const { text, ops } = parseReply(r.text); if (text) liveText(text);
      if (ops.length) applyOps(ops, ctx);
      sources = r.sources || []; usage = r.usage || null;
    }
  } catch (e) { err = e; }
  const live = ui.live; ui.live = null; ui.busy = false; ui.abort = null;
  const aborted = err && (err.name === 'AbortError' || ctl.signal.aborted);
  const parts = live.parts.map(x => x.t === 'act' ? { t: 'act', v: x.v, ic: x.ic, k: x.k } : x).filter(x => x.t !== 'text' || x.v.trim());
  let msg = null;
  if (parts.length || ctx.changed) {
    const text = parts.filter(x => x.t === 'text').map(x => x.v).join('\n\n').trim();
    msg = { id: uid(), role: 'ai', ts: Date.now(), parts: parts.length ? parts : [{ t: 'text', v: 'Done. I updated the board.' }], text: text || 'Done. I updated the board.', sources: dedupeSources(sources) };
    if (ui.lastModel) msg.model = ui.lastModel;
    if (usage) { msg.usage = usage; S.settings.usage.in += usage.in || 0; S.settings.usage.out += usage.out || 0; S.settings.usage.cacheRead += usage.cacheRead || 0; }
    if (ctx.changed) { const s = summarize(ctx); msg.ops = { summary: s || 'Updated the board', ids: ctx.ids.slice() }; ui.opSnaps.set(msg.id, before); undoStack.push({ pid: P().id, s: before }); redoStack.length = 0; updUndo(); }
    if (ctx.complete) msg.complete = true;
    list.push(msg);
  }
  if (err) list.push({ id: uid(), role: 'error', ts: Date.now(), stopped: !!aborted, text: aborted ? '' : String(err.message || err).slice(0, 500) });
  save();
  if (ui.sheetOpen && viewPhase().id === phId) renderChat();
  else if (msg && !ui.auto) toast('New reply in ' + ph.title, { action: 'Open', fn: () => { ui.viewPhaseId = phId; renderBar(); openSheet(); } });
  updSend(); if (ui.sheetOpen) renderStrip();
  if (msg && !err) haptic(6);
  return { msg, err, aborted };
}
function dedupeSources(list) { const seen = new Set(), out = []; const sorted = [...(list || [])].sort((a, b) => (b && b.read ? 1 : 0) - (a && a.read ? 1 : 0)); for (const s of sorted) { if (!s || !s.url || seen.has(s.url)) continue; seen.add(s.url); out.push({ url: s.url, title: s.title || domainOf(s.url), ...(s.read ? { read: true } : {}) }); } return out.slice(0, 20); }
function useBridgeReply(ph, m, raw) {
  const list = chatOf(ph.id); const i = list.indexOf(m); if (i >= 0) list.splice(i, 1);
  const { text, ops } = parseReply(raw); const before = snap(); const ctx = newCtx(ph.id);
  if (ops.length) applyOps(ops, ctx);
  const msg = { id: uid(), role: 'ai', ts: Date.now(), text: text || 'Done. I updated the board.' };
  if (ctx.changed) { msg.ops = { summary: summarize(ctx) || 'Updated the board', ids: ctx.ids.slice() }; ui.opSnaps.set(msg.id, before); undoStack.push({ pid: P().id, s: before }); redoStack.length = 0; updUndo(); }
  if (ctx.complete) msg.complete = true;
  list.push(msg); save(); renderChat();
}

/* ---------- model routing: Sonnet by default, Opus for high-stakes thinking ---------- */
const SONNET = 'claude-sonnet-5-5', OPUS = 'claude-opus-5-5';
const OPUS_WORDS = /\b(should (i|we)|decide|decision|which (one|option|segment|market|platform|customer|user)|choose|pick (one|between)|wedge|strategy|strategic|positioning|pricing|price point|poke holes|pressure.?test|devil'?s advocate|contradict|conflict|trade.?offs?|pivot|kill (it|the idea)|worth (it|building)|go.?no.?go|roadmap|mvp scope|business model|unit economics|first target|bet on)\b/i;
const OPUS_DELIVS = /One-page MVP spec|Wedge statement|Positioning statement|Pricing table|One-page plan|Platform access matrix/;
function pickModel(ph) {
  const set = (S.settings.models.anthropic || 'auto').trim();
  if (set !== 'auto') return set;
  const last = [...chatOf(ph.id)].reverse().find(m => m.role === 'user'); const t = last ? last.text : '';
  if (OPUS_DELIVS.test(t) || OPUS_WORDS.test(t)) return OPUS;
  if (ph.kind === 'setup' || ['target', 'tag'].includes(phaseIcon(ph))) return /Autopilot task|Plan this phase/.test(t) ? SONNET : OPUS;
  return SONNET;
}

/* ---------- Claude API: streaming agent with native tools ---------- */
const T = (name, description, props, required = []) => ({ name, description, input_schema: { type: 'object', properties: props, required } });
const str = d => ({ type: 'string', description: d });
const CLAUDE_TOOLS = [
  T('add_note', 'Add one atomic sticky note to the board.', { section: str('Section title; created if missing'), text: str('Under 30 words'), color: { type: 'string', enum: ['yellow', 'blue', 'orange', 'purple', 'green', 'pink'], description: 'yellow=fact, blue=insight/decision, orange=risk, purple=open question, green=idea' }, ref: str('Optional local name to use in connect') }, ['section', 'text', 'color']),
  T('add_doc', 'Add a longer markdown document (research, tables, plans). Set deliverable=true for finished work products.', { section: str('Section title'), title: str('Title'), body: str('Markdown body'), deliverable: { type: 'boolean' }, ref: str('Optional local name') }, ['title', 'body']),
  T('add_page', 'Add a complete single-file HTML page (inline CSS, mobile friendly, no external JS) such as a landing page.', { section: str('Section title, default Deliverables'), title: str('Title'), html: str('Full HTML document') }, ['title', 'html']),
  T('add_link', 'Save a source URL to the board as a link card.', { section: str('Section title'), url: str('https URL'), title: str('Readable title') }, ['url', 'title']),
  T('add_section', 'Create a new colored section.', { title: str('Title'), color: { type: 'string', enum: ['blue', 'green', 'orange', 'purple', 'pink', 'grey'] } }, ['title']),
  T('edit_item', 'Update an existing item by id (note text, doc title/body, page html).', { id: str('Item id'), text: str('New note text'), title: str('New title'), body: str('New doc body'), html: str('New page HTML') }, ['id']),
  T('move_item', 'Move an item into a section.', { id: str('Item id'), section: str('Section title') }, ['id', 'section']),
  T('delete_item', 'Delete an item. Only when the founder asks or it is clearly wrong or duplicated.', { id: str('Item id') }, ['id']),
  T('connect', 'Draw an arrow between two items to show cause/effect or dependency.', { from: str('Item id or ref'), to: str('Item id or ref'), label: str('Optional short label') }, ['from', 'to']),
  T('park', 'Put an open question or idea in the Parking lot.', { text: str('Text') }, ['text']),
  T('set_tasks', "Replace this phase's unfinished tasks.", { tasks: { type: 'array', items: { type: 'object', properties: { text: str('Concrete task'), who: { type: 'string', enum: ['ai', 'you'] } }, required: ['text', 'who'] } } }, ['tasks']),
  T('add_task', 'Add a task to this phase.', { text: str('Task'), who: { type: 'string', enum: ['ai', 'you'] } }, ['text', 'who']),
  T('complete_task', 'Mark an AI task done after actually doing it.', { id: str('Task id') }, ['id']),
  T('add_phase', 'Add a roadmap phase before "Plan next phases".', { title: str('Title'), desc: str('What done means') }, ['title', 'desc']),
  T('set_roadmap', 'Rebuild the roadmap (completed phases are kept).', { phases: { type: 'array', items: { type: 'object', properties: { title: str('Title'), desc: str('What done means') }, required: ['title', 'desc'] } } }, ['phases']),
  T('complete_phase', "Suggest that this phase's goal is met. The founder confirms.", {}, []),
];
async function claudeMessages(ph) {
  const h = history(ph); const msgs = [];
  for (const m of h) {
    if (m.role === 'user' && m.imgs && m.imgs.length) {
      const imgs = await imagesB64(m.imgs);
      msgs.push({ role: 'user', content: [...imgs.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })), { type: 'text', text: m.text }] });
    } else msgs.push({ role: m.role, content: m.text });
  }
  return msgs;
}
async function claudeAgent(ph, ctx, signal) {
  const st = S.settings, key = st.keys.anthropic;
  if (!key) throw new Error('Add your Anthropic API key in Settings > AI.');
  let model = pickModel(ph);
  let tools = CLAUDE_TOOLS.slice();
  if (st.searchA) tools.push({ type: 'web_search_20250305', name: 'web_search', max_uses: 10 }, { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 10, max_content_tokens: 12000 });
  let thinking = !ui.noThinking;
  const system = [{ type: 'text', text: systemPrompt(ph, 'tools'), cache_control: { type: 'ephemeral' } }];
  const messages = await claudeMessages(ph);
  const usage = { in: 0, out: 0, cacheRead: 0 }; const sources = [];
  for (let iter = 0; iter < 12; iter++) {
    let res;
    try { res = await claudeStream({ model, max_tokens: 16000, system, tools, messages, stream: true, ...(thinking ? { thinking: { type: 'adaptive' } } : {}) }, signal, sources); }
    catch (e) {
      if ((e.status === 404 || e.status === 400) && model !== SONNET && /model/i.test(e.message)) { model = SONNET; liveAct('Opus unavailable for this key, used Sonnet', 'x', false, 'note'); iter--; continue; }
      if (e.status === 400 && thinking && /thinking|adaptive/i.test(e.message)) { thinking = false; ui.noThinking = true; iter--; continue; }
      if (e.status === 400 && tools.some(t => t.type === 'web_fetch_20250910') && /fetch/i.test(e.message)) { tools = tools.filter(t => t.type !== 'web_fetch_20250910'); iter--; continue; }
      if (e.status === 400 && st.searchA && tools.some(t => t.type) && /search|tool/i.test(e.message)) { tools = tools.filter(t => !t.type); liveAct('Web research unavailable for this key, continuing without it', 'search', false, 'note'); iter--; continue; }
      throw e;
    }
    usage.in += res.usage.in; usage.out += res.usage.out; usage.cacheRead += res.usage.cacheRead;
    messages.push({ role: 'assistant', content: res.content.length ? res.content : [{ type: 'text', text: '.' }] });
    if (res.stop === 'tool_use') {
      const results = [];
      for (const b of res.content) if (b.type === 'tool_use') {
        const r = boardOp({ op: b.name, ...(b.input || {}) }, ctx);
        liveAct(/^Error/.test(r) ? `Couldn't ${opLabel(b.name, b.input).toLowerCase()}` : opLabel(b.name, b.input), opIcon(b.name), false, 'board');
        results.push({ type: 'tool_result', tool_use_id: b.id, content: String(r), ...(String(r).startsWith('Error') ? { is_error: true } : {}) });
      }
      if (!results.length) break;
      messages.push({ role: 'user', content: results });
      continue;
    }
    if (res.stop === 'pause_turn') continue;
    if (res.stop === 'max_tokens') liveAct('Reply hit the length limit', 'x', false, 'note');
    break;
  }
  return { usage, sources, model };
}
async function claudeStream(body, signal, sources) {
  const key = S.settings.keys.anthropic;
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(body) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); const e = new Error((j.error && j.error.message) || `Claude API error ${r.status}`); e.status = r.status; throw e; }
  const blocks = []; let stop = null; const usage = { in: 0, out: 0, cacheRead: 0 }; const acts = {};
  const handle = ev => {
    switch (ev.type) {
      case 'message_start': { const u = ev.message && ev.message.usage || {}; usage.in = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0); usage.cacheRead = u.cache_read_input_tokens || 0; usage.out = u.output_tokens || 0; break; }
      case 'content_block_start': {
        const b = { ...ev.content_block }; blocks[ev.index] = b;
        if (b.type === 'tool_use' || b.type === 'server_tool_use') { b._json = ''; }
        if (b.type === 'server_tool_use') acts[ev.index] = b.name === 'web_fetch' ? liveAct('Reading a page…', 'globe', true, 'fetch') : liveAct('Searching the web…', 'search', true, 'search');
        if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const x of b.content) if (x.url) sources.push({ url: x.url, title: x.title, seen: false });
        if (b.type === 'web_fetch_tool_result' && b.content && b.content.url) sources.push({ url: b.content.url, title: (b.content.content && b.content.content.title) || '', read: true });
        if (b.type === 'thinking') { b.thinking = b.thinking || ''; if (ui.live) { ui.live.thinking = true; if (ui.sheetOpen) updateLive(); } }
        if (b.type === 'text' && b.text) liveText(b.text);
        break;
      }
      case 'content_block_delta': {
        const b = blocks[ev.index]; const d = ev.delta || {}; if (!b) break;
        if (d.type === 'text_delta') { b.text = (b.text || '') + d.text; liveText(d.text); }
        else if (d.type === 'input_json_delta') b._json += d.partial_json || '';
        else if (d.type === 'thinking_delta') b.thinking = (b.thinking || '') + (d.thinking || '');
        else if (d.type === 'signature_delta') b.signature = (b.signature || '') + (d.signature || '');
        else if (d.type === 'citations_delta' && d.citation && d.citation.url) sources.push({ url: d.citation.url, title: d.citation.title });
        break;
      }
      case 'content_block_stop': {
        const b = blocks[ev.index]; if (!b) break;
        if (b._json !== undefined) { try { b.input = b._json ? JSON.parse(b._json) : (b.input || {}); } catch (_) { b.input = {}; } delete b._json; }
        if (b.type === 'thinking' && ui.live) { ui.live.thinking = false; if (ui.sheetOpen) updateLive(); }
        if (b.type === 'server_tool_use' && acts[ev.index]) { const a = acts[ev.index]; a.run = false; a.v = b.name === 'web_fetch' ? 'Read ' + (b.input && b.input.url ? domainOf(b.input.url) : 'a page') : 'Searched: ' + ((b.input && b.input.query) || 'the web'); if (ui.sheetOpen) updateLive(); }
        break;
      }
      case 'message_delta': stop = ev.delta && ev.delta.stop_reason || stop; if (ev.usage && ev.usage.output_tokens) usage.out = ev.usage.output_tokens; break;
      case 'error': { const e = new Error((ev.error && ev.error.message) || 'Stream error'); e.status = 500; throw e; }
    }
  };
  if (r.body && r.body.getReader) {
    const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let i; while ((i = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
        const data = chunk.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n'); if (!data) continue;
        let ev; try { ev = JSON.parse(data); } catch (_) { continue; } handle(ev);
      }
    }
  } else { const j = await r.json(); for (const b of j.content || []) { blocks.push(b); if (b.type === 'text') liveText(b.text); } stop = j.stop_reason; }
  const content = blocks.filter(Boolean).map(b => { const o = { ...b }; delete o._json; if (o.type === 'text') { delete o.citations; } return o; }).filter(b => b.type !== 'text' || b.text);
  return { content, stop, usage };
}

/* ---------- other providers (text protocol) ---------- */
async function callTextProvider(ph, signal, testOnly) {
  const st = S.settings, prov = st.provider;
  const sys = testOnly ? 'Reply with the single word OK.' : systemPrompt(ph, 'text');
  const msgs = testOnly ? [{ role: 'user', text: 'ping' }] : history(ph);
  const lastImgs = !testOnly && msgs[msgs.length - 1].imgs ? await imagesB64(msgs[msgs.length - 1].imgs) : [];
  try {
    if (prov === 'gemini') {
      const key = st.keys.gemini; if (!key) throw new Error('Add your Gemini API key in Settings > AI.');
      const model = (st.models.gemini || 'gemini-flash-latest').trim();
      const contents = msgs.map((m, i) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [...(i === msgs.length - 1 ? lastImgs.map(im => ({ inline_data: { mime_type: im.type, data: im.data } })) : []), { text: m.text }] }));
      const body = { systemInstruction: { parts: [{ text: sys }] }, contents, generationConfig: { temperature: 0.6, maxOutputTokens: 8192 } };
      const go = async withSearch => {
        const b = withSearch ? { ...body, tools: [{ google_search: {} }] } : body;
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(b) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { const e = new Error((j.error && j.error.message) || `Gemini error ${r.status}`); e.status = r.status; throw e; }
        return j;
      };
      let j;
      try { j = await go(st.searchG && !testOnly); }
      catch (e) { if (st.searchG && !testOnly && e.status && e.status !== 401 && e.status !== 403 && e.name !== 'AbortError') j = await go(false); else throw e; }
      const c = (j.candidates || [])[0];
      if (!c) throw new Error((j.promptFeedback && j.promptFeedback.blockReason) ? 'Blocked: ' + j.promptFeedback.blockReason : 'Empty reply from Gemini.');
      const text = ((c.content && c.content.parts) || []).map(p => p.text || '').join('').trim();
      if (!text) throw new Error('Empty reply from Gemini' + (c.finishReason ? ` (${c.finishReason})` : '') + '.');
      const sources = ((c.groundingMetadata && c.groundingMetadata.groundingChunks) || []).map(g => g.web).filter(Boolean).map(w => ({ url: w.uri, title: w.title }));
      const u = j.usageMetadata || {};
      return { text, sources, usage: { in: u.promptTokenCount || 0, out: u.candidatesTokenCount || 0, cacheRead: u.cachedContentTokenCount || 0 } };
    }
    if (prov === 'openai') {
      const key = st.keys.openai; if (!key) throw new Error('Add your API key in Settings > AI.');
      const base = (st.openaiBase || 'https://openrouter.ai/api/v1').replace(/\/+$/, '');
      const om = msgs.map((m, i) => (i === msgs.length - 1 && lastImgs.length) ? { role: m.role, content: [...lastImgs.map(im => ({ type: 'image_url', image_url: { url: `data:${im.type};base64,${im.data}` } })), { type: 'text', text: m.text }] } : { role: m.role, content: m.text });
      const r = await fetch(base + '/chat/completions', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key, 'HTTP-Referer': location.origin, 'X-Title': 'Blueprint' }, body: JSON.stringify({ model: (st.models.openai || '').trim(), messages: [{ role: 'system', content: sys }, ...om], temperature: 0.6 }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || `API error ${r.status}`);
      const text = (((j.choices || [])[0] || {}).message || {}).content || ''; if (!String(text).trim()) throw new Error('Empty reply.');
      const u = j.usage || {};
      return { text: String(text).trim(), sources: [], usage: { in: u.prompt_tokens || 0, out: u.completion_tokens || 0, cacheRead: 0 } };
    }
    throw new Error('No AI provider selected.');
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    if (e instanceof TypeError) throw new Error('Network error. Check your connection, key or base URL. (' + e.message + ')');
    throw e;
  }
}
async function testAI() {
  const st = S.settings; const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 30000);
  try {
    if (st.provider === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-api-key': st.keys.anthropic, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: st.models.anthropic === 'auto' ? SONNET : st.models.anthropic, max_tokens: 5, messages: [{ role: 'user', content: 'Reply OK' }] }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error((j.error && j.error.message) || `Error ${r.status}`); return true;
    }
    await callTextProvider(viewPhase(), ctl.signal, true); return true;
  } finally { clearTimeout(to); }
}

/* ---------- tasks, deliverables, autopilot ---------- */
const PLAN_PROMPT = 'Plan this phase: set 3 to 7 concrete tasks with set_tasks. Mark who="ai" for research, analysis and writing you can do yourself, and who="you" for things only the founder can do (talk to people, sign up for accounts, spend money, make the final call). Then explain the plan in 2 to 4 sentences.';
function planTasks(ph) { if (ui.busy) return; ui.viewPhaseId = ph.id; send(PLAN_PROMPT, { auto: true, label: 'Planning tasks', phId: ph.id }); }
function makeDeliverable(ph, title, kind) {
  if (ui.busy) { toast('Wait for the current reply to finish'); return; }
  const how = kind === 'page'
    ? `Build it as a complete, polished, mobile-friendly single-file HTML page (inline CSS, no external scripts, real copy based on the board, a clear call to action) and save it with add_page in section "Deliverables".`
    : `Write it as a complete, ready-to-use document with add_doc (deliverable: true) in section "Deliverables". Base it on facts from the board and mark assumptions clearly.`;
  send(`Create the deliverable "${title}" for this phase. ${how} Then summarize it in 2 sentences and say what I should do with it.`, { auto: true, label: 'Deliverable: ' + title, phId: ph.id });
}
async function autopilot(phId) {
  if (ui.busy || ui.auto) return;
  const ph0 = phaseById(phId); if (!ph0) return;
  if (S.settings.provider === 'anthropic' && !ui.autoOk) {
    if (!await confirmBox('Run autopilot?', `Autopilot runs up to 9 Claude API turns on your key (${S.settings.models.anthropic === 'auto' ? 'Auto: Sonnet, Opus for big decisions' : S.settings.models.anthropic.replace(/^claude-/, '')}), each including the whole board. That costs real money. You can stop it any time.`, 'Run autopilot')) return;
    ui.autoOk = true;
  }
  ui.viewPhaseId = phId; renderBar(); if (!ui.sheetOpen) openSheet();
  if (S.settings.provider === 'bridge') {
    const t = ph0.tasks.filter(x => !x.done && x.who === 'ai');
    send(`Autopilot: ${ph0.tasks.length ? 'do every unfinished AI task below in this one reply' : 'plan this phase with set_tasks (who "ai" or "you"), then do every AI task in this same reply'}. Research thoroughly, put concrete findings on the board, and mark each finished task with complete_task.${t.length ? '\n' + t.map(x => `- ${x.text} [task ${x.id}]`).join('\n') : ''}`, { auto: true, label: 'Autopilot', phId });
    return;
  }
  ui.auto = { ph: phId, stop: false }; renderStrip(); updSend();
  let did = 0; const tried = new Set();
  try {
    if (!ph0.tasks.length) { const r = await send(PLAN_PROMPT, { auto: true, label: 'Autopilot: planning tasks', phId }); if (!r || r.err) return; }
    for (let i = 0; i < 8; i++) {
      if (!ui.auto || ui.auto.stop) break;
      const ph = phaseById(phId); if (!ph) break;
      const t = ph.tasks.find(x => !x.done && x.who === 'ai' && !tried.has(x.id)); if (!t) break;
      tried.add(t.id);
      const r = await send(`Autopilot task: "${t.text}" (task id ${t.id}). Do it now: research as needed, put concrete findings on the board (notes, docs, links, arrows), then call complete_task with id ${t.id}. Keep the chat reply to 2 to 3 sentences.`, { auto: true, label: 'Autopilot: ' + t.text, phId });
      if (!r || r.err) break;
      if (phaseById(phId)?.tasks.find(x => x.id === t.id)?.done) did++;
    }
  } finally {
    const stopped = ui.auto && ui.auto.stop; ui.auto = null; if (ui.sheetOpen) { renderStrip(); renderPhaseCard(); } updSend();
    const ph = phaseById(phId); const yours = ph ? ph.tasks.filter(x => !x.done && x.who !== 'ai').length : 0;
    toast(`${stopped ? 'Autopilot stopped' : 'Autopilot finished'}: ${did} task${did === 1 ? '' : 's'} done${yours ? `, ${yours} need${yours === 1 ? 's' : ''} you` : ''}.`, { ms: 6000 });
  }
}
