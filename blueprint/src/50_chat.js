
/* =========================================================
   BOTTOM BAR + CHAT SHEET (clean layout: slim phase row, one + button, folded research)
   ========================================================= */
function initials(n) { return (n || 'Me').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
function stepNum(ph) { const i = steps().indexOf(ph); return i >= 0 ? i + 1 : null; }
const PROVIDER_LABEL = { bridge: 'Claude app (free, uses your plan)', gemini: 'Gemini API', anthropic: 'Claude API', openai: 'OpenRouter / OpenAI' };
const HAS_MIC = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
function renderBar() {
  const ph = viewPhase(); if (!ph) return;
  $('#avatar').textContent = initials(S.settings.name);
  $('#barTitle').textContent = ph.title;
  const n = stepNum(ph);
  const b = $('#badge'); b.className = 'badge' + (ph.done ? ' done' : '');
  b.innerHTML = `<i>${icon(ph.done ? 'check' : phaseIcon(ph), 26, 2.4)}</i>${n ? `<span>${n}</span>` : ''}`;
  const st = S.sync; const dot = st.enabled ? `<span class="syncdot ${st.status === 'ok' ? 'ok' : st.status === 'busy' ? 'busy' : st.status === 'err' ? 'err' : ''}" title="Sync: ${esc(st.status)}"></span>` : '';
  $('#projChip').innerHTML = `${icon('left', 18)}<span>${esc(P().name)}</span>${dot}`;
}
function openSheet(focus) {
  ui.sheetOpen = true; $('#sheet').classList.add('open'); $('#scrim').classList.add('on'); document.body.classList.add('sheet-open'); setVH();
  renderChat(); if (focus) setTimeout(() => $('#cin').focus(), 340);
}
function closeSheet() { ui.sheetOpen = false; ui.phOpen = false; $('#sheet').classList.remove('open'); $('#scrim').classList.remove('on'); document.body.classList.remove('sheet-open'); $('#cin').blur(); setVH(); }
let swallowBarClick = false;
$('#bar').addEventListener('click', e => {
  if (swallowBarClick) { swallowBarClick = false; return; }
  if (e.target.closest('#avatar')) return openSettings();
  if (e.target.closest('#badge')) return openRoadmap();
  ui.sheetOpen ? closeSheet() : openSheet();
});
$('#scrim').addEventListener('click', closeSheet);
// drag the sheet with a finger: pull down to close, pull up to open
(() => {
  const bar = $('#bar'), sh = $('#sheet'); let d = null;
  bar.addEventListener('pointerdown', e => { if (innerWidth >= 900 || e.target.closest('#avatar,#badge')) return; d = { y0: e.clientY, dy: 0, moved: false, id: e.pointerId }; });
  addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return; d.dy = e.clientY - d.y0;
    if (!d.moved && Math.abs(d.dy) > 6) { d.moved = true; sh.style.transition = 'none'; }
    if (!d.moved) return;
    if (ui.sheetOpen) sh.style.transform = `translateY(${Math.max(0, d.dy)}px)`;
    else if (d.dy < 0) sh.style.height = `calc(var(--barH) + var(--safeB) + ${-d.dy}px)`;
  });
  const end = e => {
    if (!d || e.pointerId !== d.id) return; const m = d.moved, dy = d.dy; d = null;
    sh.style.transition = ''; sh.style.transform = ''; sh.style.height = '';
    if (!m) return;
    swallowBarClick = true; setTimeout(() => swallowBarClick = false, 350);
    if (ui.sheetOpen && dy > 90) closeSheet(); else if (!ui.sheetOpen && dy < -40) { openSheet(); haptic(); }
    setVH();
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
})();

/* ---------- phase row (slim) + drop-down panel: tasks, autopilot, deliverables ---------- */
const DELIVS = {
  checklist: [['Workflow map', 'doc'], ['Problem statement', 'doc']],
  binoculars: [['Competitor matrix', 'doc'], ['Positioning statement', 'doc']],
  plug: [['Platform access matrix', 'doc'], ['Risk register', 'doc']],
  target: [['One-page MVP spec', 'doc'], ['Wedge statement', 'doc']],
  window: [['Landing page', 'page'], ['Landing page copy', 'doc']],
  chat: [['Interview script', 'doc'], ['Outreach messages', 'doc']],
  tag: [['Pricing table', 'doc'], ['Pricing page', 'page']],
  code: [['Build plan', 'doc'], ['Screens and data model', 'doc']],
  flask: [['Beta test plan', 'doc'], ['Feedback survey', 'doc']],
  card: [['Payments setup checklist', 'doc']],
  rocket: [['Launch plan', 'doc'], ['Outreach messages', 'doc']],
  plus: [['One-page plan', 'doc']],
};
const delivsFor = ph => DELIVS[phaseIcon(ph)] || [['Phase summary', 'doc']];
function renderStrip() {
  const ph = viewPhase(); const tasks = ph.tasks || []; const done = tasks.filter(t => t.done).length;
  const running = ui.auto && ui.auto.ph === ph.id; const pct = tasks.length ? done / tasks.length * 100 : 0;
  const label = running ? `${icon('bolt', 15)}<b>Autopilot running</b>` : ph.done ? `${icon('check', 15, 2.6)}<b>Phase complete</b>` : tasks.length ? `<span class="pbar"><i style="width:${pct}%"></i></span><b>${done}/${tasks.length} tasks</b>` : `${icon('checklist', 15)}<b>Goal & tasks</b>`;
  $('#phrow').innerHTML = `<button class="phrow-main" data-pr="toggle">${label}<span class="phrow-sub">${esc(ph.desc)}</span>${icon(ui.phOpen ? 'up' : 'down', 18)}</button>${running ? `<button class="phrow-stop" data-pr="stop">Stop</button>` : ''}`;
  $('#phrow').classList.toggle('running', !!running);
  $('#phpanel').classList.toggle('hide', !ui.phOpen);
  if (ui.phOpen) renderPhaseCard();
}
function renderPhaseCard() {
  const ph = viewPhase(), card = $('#phpanel'); if (!card || !ui.phOpen) return;
  const n = stepNum(ph); const tasks = ph.tasks || []; const aiLeft = tasks.filter(t => !t.done && t.who === 'ai').length;
  card.innerHTML = `<div class="phk">${ph.done ? 'COMPLETED' : (n ? `PHASE ${n} OF ${steps().length}` : ph.kind === 'setup' ? 'GETTING STARTED' : 'NEXT CHAPTER')}</div>
    <div class="phd">${esc(ph.desc)}</div>
    <div class="tasks-h"><span>TASKS</span><button class="lnk" data-pc="plan">${tasks.length ? 'Re-plan with AI' : 'Plan with AI'}</button></div>
    ${tasks.map(t => `<div class="t ${t.done ? 'done' : ''}" data-task="${t.id}"><button class="ck ${t.done ? 'on' : ''}" data-pc="tog" aria-label="Toggle task">${t.done ? icon('check', 15, 3) : ''}</button><div class="tx">${inline(t.text)}</div><button class="who ${t.who === 'ai' ? 'ai' : ''}" data-pc="who" title="Who does it">${t.who === 'ai' ? 'AI' : 'YOU'}</button><button class="tdel" data-pc="tdel" aria-label="Delete task">${icon('x', 15)}</button></div>`).join('')}
    <div class="addt"><input id="newTask" placeholder="Add a task" enterkeyhint="done"><button class="b3 sm" data-pc="add">Add</button></div>
    <div class="phbtns"><button class="b3 sm" data-pc="auto">${icon('bolt', 16)}Autopilot${aiLeft ? ` (${aiLeft})` : ''}</button>${ph.done ? `<button class="b3 sm" data-pc="reopen">Reopen</button>` : `<button class="b3 sm green" data-pc="done">${icon('check', 16, 2.6)}Complete</button>`}<button class="b3 sm" data-pc="map">${icon('map', 16)}Roadmap</button></div>
    <div class="tasks-h" style="margin-top:14px"><span>MAKE A DELIVERABLE</span></div>
    <div class="deliv">${delivsFor(ph).map(([t, k]) => `<button data-pc="deliv" data-d="${esc(t)}" data-k="${k}">${icon(k === 'page' ? 'globe' : 'gift', 15)}${esc(t)}</button>`).join('')}</div>`;
}
$('#phrow').addEventListener('click', e => {
  const b = e.target.closest('[data-pr]'); if (!b) return;
  if (b.dataset.pr === 'stop') return stopAll();
  ui.phOpen = !ui.phOpen; renderStrip();
});
$('#phpanel').addEventListener('click', e => {
  const b = e.target.closest('[data-pc]'); if (!b) return; const ph = viewPhase(); const act = b.dataset.pc;
  const tid = b.closest('[data-task]')?.dataset.task; const t = tid && (ph.tasks || []).find(x => x.id === tid);
  const fold = () => { ui.phOpen = false; renderStrip(); };
  if (act === 'done') completePhase(ph.id);
  else if (act === 'reopen') mutate(() => { ph.done = false; });
  else if (act === 'map') openRoadmap();
  else if (act === 'plan') { fold(); planTasks(ph); }
  else if (act === 'auto') { fold(); autopilot(ph.id); }
  else if (act === 'tog' && t) { mutate(() => { t.done = !t.done; }); haptic(); }
  else if (act === 'who' && t) mutate(() => { t.who = t.who === 'ai' ? 'you' : 'ai'; });
  else if (act === 'tdel' && t) mutate(() => { ph.tasks = ph.tasks.filter(x => x !== t); });
  else if (act === 'add') addTaskFromInput();
  else if (act === 'deliv') { fold(); makeDeliverable(ph, b.dataset.d, b.dataset.k); }
});
$('#phpanel').addEventListener('keydown', e => { if (e.target.id === 'newTask' && e.key === 'Enter') { e.preventDefault(); addTaskFromInput(); } });
function addTaskFromInput() {
  const i = $('#newTask'); const v = i && i.value.trim(); if (!v) return; const ph = viewPhase();
  mutate(() => { ph.tasks.push({ id: uid(), text: v, done: false, who: 'you' }); });
  setTimeout(() => $('#newTask') && $('#newTask').focus(), 30);
}

/* ---------- chat rendering ---------- */
const chatOf = pid => { const p = P(); return (p.chats[pid] = p.chats[pid] || []); };
function renderChat() {
  const ph = viewPhase(); const list = chatOf(ph.id); const box = $('#msgs');
  let h = '';
  for (const m of list) h += msgHtml(m);
  if (ui.live && ui.live.phId === ph.id) h += '<div class="msg ai" id="liveMsg"></div>';
  else if (ui.busy) h += '<div class="typing" id="typing"><i></i><i></i><i></i></div>';
  if (!list.length && !ui.live) h += `<div class="empty-chat">${icon('sparkle', 22)}<b>${esc(ph.title)}</b><span>Ask anything about this phase. The AI researches when it needs facts and puts findings on the board.</span></div>`;
  box.innerHTML = h; renderStrip(); updateLive();
  const sugg = list.filter(m => m.role === 'user').length === 0 && !ui.busy ? suggestions(ph).slice(0, 3) : [];
  $('#sugg').innerHTML = sugg.map(s => `<button>${esc(s)}</button>`).join('');
  $('#sugg').classList.toggle('hide', !sugg.length);
  box.scrollTop = box.scrollHeight;
  renderAttach(); updSend();
}
function suggestions(ph) {
  if (ph.kind === 'setup') return ['Build my roadmap', 'Poke holes in this idea', 'What should my first 3 phases be?'];
  if (ph.kind === 'next') return ['Where does the project stand?', 'Plan the next 5 phases'];
  return ['What should we do in this phase?', 'Poke holes in my plan', 'What am I missing?'];
}
/* split a reply into the real answer and short "let me check…" narration that came before tool use */
function splitParts(parts) {
  const main = [], log = [];
  parts.forEach((x, i) => {
    if (x.t === 'act') { log.push(x); return; }
    const laterAct = parts.slice(i + 1).some(y => y.t === 'act' && y.k !== 'note');
    if (laterAct && x.v.trim().length < 180) log.push({ t: 'say', v: x.v.trim() }); else main.push(x.v);
  });
  return { main: main.join('\n\n').trim(), log };
}
function actCounts(log) { const c = { search: 0, fetch: 0, board: 0 }; for (const a of log) if (a.t === 'act' && c[a.k] !== undefined) c[a.k]++; return c; }
function actSummary(c) {
  const bits = []; if (c.search) bits.push(`${c.search} search${c.search > 1 ? 'es' : ''}`); if (c.fetch) bits.push(`${c.fetch} page${c.fetch > 1 ? 's' : ''} read`);
  return bits.length ? 'Researched · ' + bits.join(', ') : c.board ? 'Worked on the board' : 'Steps';
}
function logHtml(log) {
  if (!log.length) return '';
  const c = actCounts(log);
  return `<details class="acts"><summary>${icon(c.search || c.fetch ? 'search' : 'sparkle', 15)}<span>${actSummary(c)}</span>${icon('down', 14)}</summary><div class="actlist">${log.map(a => a.t === 'say' ? `<div class="say">${esc(a.v)}</div>` : `<div class="arow">${icon(a.ic || 'sparkle', 14)}<span>${esc(a.v)}</span></div>`).join('')}</div></details>`;
}
function imgsHtml(ids) { return ids && ids.length ? `<div class="mimgs">${ids.map(id => `<img data-img="${id}" src="${imgURL(id) || ''}" alt="">`).join('')}</div>` : ''; }
function msgHtml(m) {
  if (m.role === 'user') {
    if (m.auto) return `<div class="autopill"><span>${icon('bolt', 14)}${esc(m.label || 'Autopilot')}</span></div>`;
    return `${imgsHtml(m.imgs)}<div class="msg user">${md(m.text)}</div>`;
  }
  if (m.role === 'error') return `<div class="msg err" data-m="${m.id}">${m.stopped ? 'Stopped.' : esc(m.text || "Couldn't reach the AI.")} <button class="lnk" data-act="retry" data-m="${m.id}">Retry</button>${m.stopped ? '' : ` · <button class="lnk" data-act="settings">Settings</button>`}</div>`;
  if (m.role === 'bridge') return bridgeHtml(m);
  const { main, log } = m.parts ? splitParts(m.parts) : { main: m.text, log: [] };
  const foot = [];
  if (m.ops && m.ops.summary) foot.push(`<span class="ok">${icon('check', 14, 2.6)}${esc(m.ops.summary)}</span>${m.ops.ids && m.ops.ids.length ? `<button data-act="view" data-m="${m.id}">View</button>` : ''}${ui.opSnaps.has(m.id) && !m.ops.undone ? `<button data-act="undoops" data-m="${m.id}">Undo</button>` : ''}`);
  if (m.sources && m.sources.length) foot.push(`<button data-act="src" data-m="${m.id}">${icon('link', 13)}${m.sources.length} source${m.sources.length > 1 ? 's' : ''}</button>`);
  if (m.model && /opus/.test(m.model)) foot.push(`<span class="opus" title="Answered by Opus for a high-stakes question">${icon('sparkle', 13)}Opus</span>`);
  if (m.complete && !viewPhase().done) foot.push(`<button class="go" data-act="complete">${icon('check', 14, 2.6)}Complete phase</button>`);
  const srcs = m.sources && m.sources.length ? `<div class="srcs hide" data-src="${m.id}">${m.sources.slice(0, 12).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener"><img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domainOf(s.url))}&sz=32" alt="">${esc(s.title || domainOf(s.url))}<small>${esc(domainOf(s.url))}</small></a>`).join('')}</div>` : '';
  return `<div class="msg ai">${logHtml(log)}${md(main || (m.ops ? '' : m.text))}${foot.length ? `<div class="mfoot">${foot.join('')}</div>` : ''}${srcs}</div>`;
}
let liveRaf = 0;
function updateLive() {
  if (liveRaf) return;
  liveRaf = requestAnimationFrame(() => {
    liveRaf = 0; const el = $('#liveMsg'); if (!el || !ui.live) return;
    const box = $('#msgs'); const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const L = ui.live; const { main, log } = splitParts(L.parts); const c = actCounts(log);
    const running = [...L.parts].reverse().find(x => x.t === 'act' && x.run);
    const lastIsText = L.parts.length && L.parts[L.parts.length - 1].t === 'text' && main;
    let status = '';
    if (running) status = running.v; else if (L.thinking) status = 'Thinking…'; else if (!lastIsText) status = c.board && !c.search ? 'Updating the board…' : c.search || c.fetch ? 'Thinking it through…' : 'Thinking…';
    const counts = c.search || c.fetch ? `<small>${actSummary(c).replace('Researched · ', '')}</small>` : '';
    el.innerHTML = (status ? `<div class="lstat"><span class="spin"></span><span>${esc(status)}</span>${counts}</div>` : (counts ? `<div class="lstat done">${icon('search', 14)}<span>${actSummary(c)}</span></div>` : '')) + md(main) + (lastIsText ? '<span class="cursor"></span>' : '');
    if (atBottom) box.scrollTop = box.scrollHeight;
  });
}
function bridgeHtml(m) {
  return `<div class="bridge" data-m="${m.id}"><b>${icon('sparkle', 16)} Ask Claude (free with your plan)</b>
    <ol><li>Tap <b>Copy &amp; open Claude</b>, paste, send.</li><li>Copy Claude's whole reply.</li><li>Tap <b>Paste reply</b>.</li></ol>
    ${m.hasImgs ? '<p style="margin:0 0 8px;color:var(--ink2)">Attach your photo in Claude too.</p>' : ''}
    <div class="row"><button class="b3 sm blue" data-act="bcopy">${icon('copy', 16)}Copy &amp; open Claude</button><button class="b3 sm" data-act="bpaste">${icon('clip', 16)}Paste reply</button><button class="lnk" data-act="bcancel" style="margin-left:auto">Cancel</button></div>
    <details class="bmanual"><summary>Paste manually</summary><textarea placeholder="Paste Claude's reply here" data-bt></textarea><button class="b3 sm green" data-act="buse">Use reply</button></details></div>`;
}
$('#msgs').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act; const ph = viewPhase(); const list = chatOf(ph.id);
  const mid = b.dataset.m || b.closest('[data-m]')?.dataset.m; const m = list.find(x => x.id === mid);
  if (act === 'view' && m) { const ids = m.ops.ids.filter(getItem); if (ids.length) { if (innerWidth < 900) closeSheet(); setTimeout(() => focusItems(ids), innerWidth < 900 ? 280 : 0); } else toast('Those items are no longer on the board'); }
  else if (act === 'undoops' && m) { const s = ui.opSnaps.get(m.id); if (s) { pushUndo(); restoreSnap(s); ui.opSnaps.delete(m.id); m.ops.undone = true; m.ops.summary += ' (undone)'; afterChange(); renderChat(); } }
  else if (act === 'src') { const el = $(`[data-src="${mid}"]`); if (el) el.classList.toggle('hide'); }
  else if (act === 'complete') completePhase(ph.id);
  else if (act === 'settings') openSettings();
  else if (act === 'retry' && m) { list.splice(list.indexOf(m), 1); save(); if ([...list].reverse().find(x => x.role === 'user')) runAI(ph.id); else renderChat(); }
  else if (act === 'bcopy') { const prompt = buildBridgePrompt(ph); copyText(prompt).then(() => toast('Prompt copied. Paste it into Claude.')); window.open('https://claude.ai/new', '_blank', 'noopener'); }
  else if (act === 'bpaste') {
    try { const t = await navigator.clipboard.readText(); if (t && t.trim()) useBridgeReply(ph, m, t); else toast('Clipboard is empty. Use Paste manually.'); }
    catch (_) { const d = b.closest('.bridge').querySelector('details'); d.open = true; d.querySelector('[data-bt]').focus(); toast('Paste into the box, then tap Use reply'); }
  }
  else if (act === 'buse') { const t = b.closest('.bridge').querySelector('[data-bt]').value; if (t.trim()) useBridgeReply(ph, m, t); else toast('Paste the reply first'); }
  else if (act === 'bcancel') { list.splice(list.indexOf(m), 1); save(); renderChat(); }
});
$('#sugg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.textContent); });

/* ---------- composer: + menu, text, mic/send ---------- */
const cin = $('#cin');
function autosize() { cin.style.height = 'auto'; cin.style.height = Math.min(cin.scrollHeight, 160) + 'px'; updSend(); }
function updSend() {
  const btn = $('#bSend'), mic = $('#bMic'); const has = !!cin.value.trim() || ui.attach.length;
  if (ui.busy || ui.auto) { btn.classList.remove('hide'); btn.disabled = false; btn.classList.add('stop'); btn.innerHTML = icon('stop', 18); btn.title = 'Stop'; mic.classList.add('hide'); return; }
  btn.classList.remove('stop'); btn.innerHTML = icon('send', 20, 2.6); btn.title = 'Send'; btn.disabled = !has;
  const showMic = HAS_MIC && !has; mic.classList.toggle('hide', !showMic); btn.classList.toggle('hide', showMic);
}
function renderAttach() {
  $('#attachRow').innerHTML = ui.attach.map((a, i) => `<div class="th"><img src="${imgURL(a) || ''}" data-img="${a}" alt=""><button data-rm="${i}" aria-label="Remove">${icon('x', 12, 3)}</button></div>`).join('');
}
$('#attachRow').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { ui.attach.splice(+b.dataset.rm, 1); renderAttach(); updSend(); } });
function attachPhotos() { pickPhotos(async files => { for (const f of files.slice(0, 4)) { try { const { id } = await storeImage(f); ui.attach.push(id); } catch (_) {} } renderAttach(); updSend(); }); }
$('#bPlus').onclick = e => {
  const ph = viewPhase(); const r = e.currentTarget.getBoundingClientRect(); const aiLeft = (ph.tasks || []).filter(t => !t.done && t.who === 'ai').length;
  const items = [
    [icon('camera') + 'Add photo', attachPhotos],
    [icon('bolt') + 'Run autopilot' + (aiLeft ? ` (${aiLeft} AI task${aiLeft > 1 ? 's' : ''})` : ''), () => autopilot(ph.id)],
    [icon('checklist') + 'Tasks & goal', () => { ui.phOpen = true; renderStrip(); }],
    '-',
    ...delivsFor(ph).map(([t, k]) => [icon(k === 'page' ? 'globe' : 'gift') + esc(t), () => makeDeliverable(ph, t, k)]),
    '-',
    ...(ph.done ? [] : [[icon('check') + 'Complete phase', () => completePhase(ph.id)]]),
    [icon('sliders') + `AI: ${PROVIDER_LABEL[S.settings.provider].replace(/ \(.*\)/, '')}`, openSettings],
  ];
  menu(r.left + 110, r.top - 20 - items.length * 44, items);
};
cin.addEventListener('input', autosize);
cin.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !COARSE && !e.isComposing) { e.preventDefault(); if (!ui.busy) send(cin.value); } });
$('#bSend').onclick = () => { if (ui.busy || ui.auto) stopAll(); else send(cin.value); };
function stopAll() { if (ui.auto) ui.auto.stop = true; if (ui.abort) ui.abort.abort(); updSend(); renderStrip(); }
// voice dictation (Web Speech API; works in Safari and Chrome)
(() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; const btn = $('#bMic');
  if (!SR) { btn.classList.add('hide'); return; }
  btn.innerHTML = icon('mic', 20); let rec = null, base = '';
  btn.onclick = () => {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = true;
    base = cin.value ? cin.value.replace(/\s*$/, ' ') : '';
    rec.onresult = ev => { let txt = ''; for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript; cin.value = base + txt; autosize(); $('#bMic').classList.remove('hide'); };
    rec.onend = () => { rec = null; btn.classList.remove('rec'); btn.innerHTML = icon('mic', 20); updSend(); };
    rec.onerror = ev => { if (ev.error === 'not-allowed') toast('Microphone permission is off for this site.'); };
    try { rec.start(); btn.classList.add('rec'); btn.innerHTML = icon('stop', 16); haptic(); } catch (_) { rec = null; }
  };
})();
function askAbout(it) {
  let t = '';
  if (it.type === 'doc') t = `About the document "${it.title}": `;
  else if (it.type === 'page') t = `Revise the page "${it.title}" (id ${it.id}): `;
  else if (it.type === 'image') { t = it.caption ? `About this photo ("${it.caption}"): ` : 'About this photo: '; if (!ui.attach.includes(it.imgId)) ui.attach.push(it.imgId); }
  else if (it.type === 'link') t = `About ${it.url}: `;
  else t = `About this note: "${(it.text || '').replace(/\n/g, ' ')}"\n\n`;
  openSheet(); cin.value = t; autosize(); setTimeout(() => focusEnd(cin), 360);
}
function send(text, opts = {}) {
  text = String(text || '').trim(); if ((!text && !ui.attach.length) || ui.busy) return;
  const ph = (opts.phId && phaseById(opts.phId)) || viewPhase(); const list = chatOf(ph.id);
  for (let i = list.length - 1; i >= 0; i--) if (list[i].role === 'bridge') list.splice(i, 1);
  const msg = { id: uid(), role: 'user', text: text || 'What do you see in this photo?', ts: Date.now() };
  if (ui.attach.length && !opts.auto) { msg.imgs = ui.attach.slice(); ui.attach = []; }
  if (opts.auto) { msg.auto = true; msg.label = opts.label; }
  list.push(msg);
  if (!opts.auto) { cin.value = ''; autosize(); }
  save();
  if (!ui.sheetOpen) openSheet();
  return runAI(ph.id);
}
