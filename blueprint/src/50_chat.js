
/* =========================================================
   BOTTOM BAR + CHAT SHEET
   ========================================================= */
function initials(n) { return (n || 'Me').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
function stepNum(ph) { const i = steps().indexOf(ph); return i >= 0 ? i + 1 : null; }
const PROVIDER_LABEL = { bridge: 'Claude app (free, uses your plan)', gemini: 'Gemini API', anthropic: 'Claude API', openai: 'OpenRouter / OpenAI' };
function renderBar() {
  const ph = viewPhase(); if (!ph) return;
  $('#avatar').textContent = initials(S.settings.name);
  $('#barTitle').textContent = ph.title;
  const n = stepNum(ph);
  const b = $('#badge'); b.className = 'badge' + (ph.done ? ' done' : '');
  b.innerHTML = `<i>${icon(ph.done ? 'check' : phaseIcon(ph), 26, 2.4)}</i>${n ? `<span>${n}</span>` : ''}`;
  const st = S.sync; const dot = st.enabled ? `<span class="syncdot ${st.status === 'ok' ? 'ok' : st.status === 'busy' ? 'busy' : st.status === 'err' ? 'err' : ''}" title="Sync: ${esc(st.status)}"></span>` : '';
  $('#projChip').innerHTML = `${icon('left', 18)}<span>${esc(P().name)}</span>${dot}`;
  $('#modeTxt').textContent = 'AI: ' + PROVIDER_LABEL[S.settings.provider] + (S.settings.provider === 'anthropic' ? ' · ' + S.settings.models.anthropic.replace(/^claude-/, '') : '');
}
function openSheet(focus) {
  ui.sheetOpen = true; $('#sheet').classList.add('open'); $('#scrim').classList.add('on'); document.body.classList.add('sheet-open'); setVH();
  renderChat(); if (focus) setTimeout(() => $('#cin').focus(), 340);
}
function closeSheet() { ui.sheetOpen = false; $('#sheet').classList.remove('open'); $('#scrim').classList.remove('on'); document.body.classList.remove('sheet-open'); $('#cin').blur(); setVH(); }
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

/* ---------- phase card: tasks, autopilot, deliverables ---------- */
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
function renderPhaseCard() {
  const ph = viewPhase(), card = $('#phcard'); if (!card) return;
  const n = stepNum(ph); const isCur = ph.id === P().currentPhaseId; const tasks = ph.tasks || [];
  const done = tasks.filter(t => t.done).length;
  card.className = 'phcard' + (ph.done ? ' done' : '');
  card.innerHTML = `<div class="phk">${ph.done ? 'COMPLETED' : (n ? `PHASE ${n} OF ${steps().length}` : ph.kind === 'setup' ? 'GETTING STARTED' : 'NEXT CHAPTER')}${!isCur && !ph.done ? ' · NOT YOUR CURRENT PHASE' : ''}</div>
    <div class="pht">${esc(ph.title)}</div><div class="phd">${esc(ph.desc)}</div>
    <div class="phbtns">${ph.done ? `<button class="b3 sm" data-pc="reopen">Reopen</button>` : `<button class="b3 sm green" data-pc="done">${icon('check', 16, 2.6)}Complete phase</button>`}
    <button class="b3 sm" data-pc="map">${icon('map', 16)}Roadmap</button></div>
    <div class="tasks"><div class="tasks-h"><span>TASKS${tasks.length ? ` · ${done}/${tasks.length}` : ''}</span><button class="lnk" data-pc="plan">${tasks.length ? 'Re-plan with AI' : 'Plan with AI'}</button></div>
    ${tasks.map(t => `<div class="t ${t.done ? 'done' : ''}" data-task="${t.id}"><button class="ck ${t.done ? 'on' : ''}" data-pc="tog" aria-label="Toggle task">${t.done ? icon('check', 15, 3) : ''}</button><div class="tx">${inline(t.text)}</div><button class="who ${t.who === 'ai' ? 'ai' : ''}" data-pc="who" title="Who does it">${t.who === 'ai' ? 'AI' : 'YOU'}</button><button class="tdel" data-pc="tdel" aria-label="Delete task">${icon('x', 15)}</button></div>`).join('')}
    <div class="addt"><input id="newTask" placeholder="Add a task" enterkeyhint="done"><button class="b3 sm" data-pc="add">Add</button></div></div>
    <div class="deliv">${delivsFor(ph).map(([t, k]) => `<button data-pc="deliv" data-d="${esc(t)}" data-k="${k}">${icon(k === 'page' ? 'globe' : 'gift', 15)}${esc(t)}</button>`).join('')}</div>`;
}
$('#msgs').addEventListener('click', e => {
  const b = e.target.closest('[data-pc]'); if (!b) return; const ph = viewPhase(); const act = b.dataset.pc;
  const tid = b.closest('[data-task]')?.dataset.task; const t = tid && (ph.tasks || []).find(x => x.id === tid);
  if (act === 'done') completePhase(ph.id);
  else if (act === 'reopen') mutate(() => { ph.done = false; });
  else if (act === 'map') openRoadmap();
  else if (act === 'plan') planTasks(ph);
  else if (act === 'tog' && t) { mutate(() => { t.done = !t.done; }); haptic(); }
  else if (act === 'who' && t) mutate(() => { t.who = t.who === 'ai' ? 'you' : 'ai'; });
  else if (act === 'tdel' && t) mutate(() => { ph.tasks = ph.tasks.filter(x => x !== t); });
  else if (act === 'add') addTaskFromInput();
  else if (act === 'deliv') makeDeliverable(ph, b.dataset.d, b.dataset.k);
});
$('#msgs').addEventListener('keydown', e => { if (e.target.id === 'newTask' && e.key === 'Enter') { e.preventDefault(); addTaskFromInput(); } });
function addTaskFromInput() {
  const i = $('#newTask'); const v = i && i.value.trim(); if (!v) return; const ph = viewPhase();
  mutate(() => { ph.tasks.push({ id: uid(), text: v, done: false, who: 'you' }); });
  setTimeout(() => $('#newTask') && $('#newTask').focus(), 30);
}
function renderStrip() {
  const ph = viewPhase(); const tasks = ph.tasks || []; const done = tasks.filter(t => t.done).length; const aiLeft = tasks.filter(t => !t.done && t.who === 'ai').length;
  const running = ui.auto && ui.auto.ph === ph.id;
  $('#astrip').innerHTML = `<button class="auto ${running ? 'on' : ''}" data-s="auto">${icon(running ? 'stop' : 'bolt', 15)}${running ? 'Stop autopilot' : 'Autopilot' + (aiLeft ? ` · ${aiLeft} AI task${aiLeft > 1 ? 's' : ''}` : '')}</button>
    <button data-s="tasks">${icon('checklist', 15)}Tasks${tasks.length ? ` ${done}/${tasks.length}` : ''}</button>
    <button data-s="deliv">${icon('gift', 15)}Deliverable</button>
    ${ph.done ? '' : `<button data-s="done">${icon('check', 15)}Complete</button>`}`;
}
$('#astrip').addEventListener('click', e => {
  const b = e.target.closest('[data-s]'); if (!b) return; const ph = viewPhase();
  if (b.dataset.s === 'auto') { if (ui.auto) stopAll(); else autopilot(ph.id); }
  else if (b.dataset.s === 'tasks') { $('#msgs').scrollTo({ top: 0, behavior: 'smooth' }); }
  else if (b.dataset.s === 'done') completePhase(ph.id);
  else if (b.dataset.s === 'deliv') { const r = b.getBoundingClientRect(); menu(r.left + 110, r.top - 60 - delivsFor(ph).length * 46, delivsFor(ph).map(([t, k]) => [icon(k === 'page' ? 'globe' : 'gift') + esc(t), () => makeDeliverable(ph, t, k)]).concat([[icon('edit') + 'Something else…', () => { cin.value = 'Create a deliverable for this phase: '; autosize(); focusEnd(cin); }]])); }
});

/* ---------- chat rendering ---------- */
const chatOf = pid => { const p = P(); return (p.chats[pid] = p.chats[pid] || []); };
function renderChat() {
  const ph = viewPhase(); const list = chatOf(ph.id); const box = $('#msgs');
  let h = '<div id="phcard"></div>';
  for (const m of list) h += msgHtml(m);
  if (ui.live && ui.live.phId === ph.id) h += '<div class="msg ai" id="liveMsg"></div>';
  else if (ui.busy) h += '<div class="typing" id="typing"><i></i><i></i><i></i></div>';
  box.innerHTML = h; renderPhaseCard(); renderStrip(); updateLive();
  const sugg = list.filter(m => m.role === 'user').length === 0 && !ui.busy ? suggestions(ph) : [];
  $('#sugg').innerHTML = sugg.map(s => `<button>${esc(s)}</button>`).join('');
  $('#sugg').classList.toggle('hide', !sugg.length);
  box.scrollTop = box.scrollHeight;
  renderAttach(); updSend();
}
function suggestions(ph) {
  if (ph.kind === 'setup') return ['Build my roadmap', 'What should my first 3 phases be?', 'Poke holes in this idea'];
  if (ph.kind === 'next') return ['Where does the project stand?', 'Plan the next 5 phases'];
  return ['What should we do in this phase?', 'Poke holes in my plan', 'What am I missing?', 'Summarize the board'];
}
const actHtml = a => `<div class="act${a.run ? ' run' : ''}">${icon(a.ic || 'sparkle', 16)}<span>${esc(a.v)}</span></div>`;
function partsHtml(parts) { return parts.map(x => x.t === 'act' ? actHtml(x) : md(x.v)).join(''); }
function imgsHtml(ids) { return ids && ids.length ? `<div class="mimgs">${ids.map(id => `<img data-img="${id}" src="${imgURL(id) || ''}" alt="">`).join('')}</div>` : ''; }
function msgHtml(m) {
  if (m.role === 'user') {
    if (m.auto) return `<div class="autopill"><span>${icon('bolt', 14)}${esc(m.label || 'Autopilot')}</span></div>`;
    return `${imgsHtml(m.imgs)}<div class="msg user">${md(m.text)}</div>`;
  }
  if (m.role === 'error') return `<div class="msg err" data-m="${m.id}"><b>${m.stopped ? 'Stopped.' : "Couldn't reach the AI."}</b>${m.text ? '<br>' + esc(m.text) : ''}<div style="margin-top:8px"><button class="lnk" data-act="retry" data-m="${m.id}">Retry</button> · <button class="lnk" data-act="settings">AI settings</button></div></div>`;
  if (m.role === 'bridge') return bridgeHtml(m);
  let extra = '';
  if (m.ops && m.ops.ids && m.ops.ids.length) extra += `<span class="chip">${icon('sparkle', 14)}<span class="cs">${esc(m.ops.summary)}</span><button data-act="view" data-m="${m.id}">View</button>${ui.opSnaps.has(m.id) && !m.ops.undone ? `<button data-act="undoops" data-m="${m.id}">Undo</button>` : ''}</span>`;
  else if (m.ops && m.ops.summary) extra += `<span class="chip">${icon('sparkle', 14)}<span class="cs">${esc(m.ops.summary)}</span></span>`;
  if (m.complete && !viewPhase().done) extra += `<span class="chip"><button data-act="complete">Mark this phase complete</button></span>`;
  if (m.sources && m.sources.length) extra += `<div class="srcs"><b>Sources</b>${m.sources.slice(0, 8).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>`).join('')}</div>`;
  if (m.usage) extra += `<div class="usage">${fmtK(m.usage.in)} in · ${fmtK(m.usage.out)} out${m.usage.cacheRead ? ` · ${fmtK(m.usage.cacheRead)} cached` : ''}</div>`;
  return `<div class="msg ai">${m.parts ? partsHtml(m.parts) : md(m.text)}${extra}</div>`;
}
let liveRaf = 0;
function updateLive() {
  if (liveRaf) return;
  liveRaf = requestAnimationFrame(() => {
    liveRaf = 0; const el = $('#liveMsg'); if (!el || !ui.live) return;
    const box = $('#msgs'); const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    el.innerHTML = partsHtml(ui.live.parts) + (ui.live.parts.length && ui.live.parts[ui.live.parts.length - 1].t === 'text' ? '<span class="cursor"></span>' : '') + (!ui.live.parts.length ? '<div class="typing"><i></i><i></i><i></i></div>' : '');
    if (atBottom) box.scrollTop = box.scrollHeight;
  });
}
function bridgeHtml(m) {
  return `<div class="bridge" data-m="${m.id}"><b>${icon('sparkle', 16)} Ask Claude (free with your plan)</b>
    <ol><li>Tap <b>Copy prompt &amp; open Claude</b>, paste it there and send.</li><li>Copy Claude's whole reply.</li><li>Come back and tap <b>Paste reply</b>.</li></ol>
    ${m.hasImgs ? '<p style="margin:0 0 8px;color:var(--ink2)">Attach your photo in Claude too. Photos can\'t travel through the clipboard prompt.</p>' : ''}
    <div class="row"><button class="b3 sm blue" data-act="bcopy">${icon('copy', 16)}Copy prompt &amp; open Claude</button><button class="b3 sm" data-act="bpaste">${icon('clip', 16)}Paste reply</button></div>
    <textarea placeholder="Or paste Claude's reply here, then tap Use reply" data-bt></textarea>
    <div class="row"><button class="b3 sm green" data-act="buse">Use reply</button><button class="b3 sm" data-act="bcancel">Cancel</button></div></div>`;
}
$('#msgs').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act; const ph = viewPhase(); const list = chatOf(ph.id);
  const mid = b.dataset.m || b.closest('[data-m]')?.dataset.m; const m = list.find(x => x.id === mid);
  if (act === 'view' && m) { const ids = m.ops.ids.filter(getItem); if (ids.length) { if (innerWidth < 900) closeSheet(); setTimeout(() => focusItems(ids), innerWidth < 900 ? 280 : 0); } else toast('Those items are no longer on the board'); }
  else if (act === 'undoops' && m) { const s = ui.opSnaps.get(m.id); if (s) { pushUndo(); restoreSnap(s); ui.opSnaps.delete(m.id); m.ops.undone = true; m.ops.summary += ' (undone)'; afterChange(); renderChat(); } }
  else if (act === 'complete') completePhase(ph.id);
  else if (act === 'settings') openSettings();
  else if (act === 'retry' && m) { list.splice(list.indexOf(m), 1); save(); if ([...list].reverse().find(x => x.role === 'user')) runAI(ph.id); else renderChat(); }
  else if (act === 'bcopy') { const prompt = buildBridgePrompt(ph); copyText(prompt).then(() => toast('Prompt copied. Paste it into Claude.')); window.open('https://claude.ai/new', '_blank', 'noopener'); }
  else if (act === 'bpaste') {
    try { const t = await navigator.clipboard.readText(); if (t && t.trim()) useBridgeReply(ph, m, t); else toast('Clipboard is empty. Paste into the box instead.'); }
    catch (_) { toast('Paste into the box below, then tap Use reply'); b.closest('.bridge').querySelector('[data-bt]').focus(); }
  }
  else if (act === 'buse') { const t = b.closest('.bridge').querySelector('[data-bt]').value; if (t.trim()) useBridgeReply(ph, m, t); else toast('Paste the reply first'); }
  else if (act === 'bcancel') { list.splice(list.indexOf(m), 1); save(); renderChat(); }
});
$('#sugg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.textContent); });

/* ---------- composer ---------- */
const cin = $('#cin');
function autosize() { cin.style.height = 'auto'; cin.style.height = Math.min(cin.scrollHeight, 160) + 'px'; updSend(); }
function updSend() {
  const btn = $('#bSend');
  if (ui.busy || ui.auto) { btn.disabled = false; btn.classList.add('stop'); btn.innerHTML = icon('stop', 18); btn.title = 'Stop'; }
  else { btn.classList.remove('stop'); btn.innerHTML = icon('send', 20, 2.6); btn.title = 'Send'; btn.disabled = !cin.value.trim() && !ui.attach.length; }
}
function renderAttach() {
  $('#attachRow').innerHTML = ui.attach.map((a, i) => `<div class="th"><img src="${imgURL(a) || ''}" data-img="${a}" alt=""><button data-rm="${i}" aria-label="Remove">${icon('x', 12, 3)}</button></div>`).join('');
}
$('#attachRow').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { ui.attach.splice(+b.dataset.rm, 1); renderAttach(); updSend(); } });
$('#bAttach').onclick = () => pickPhotos(async files => { for (const f of files.slice(0, 4)) { try { const { id } = await storeImage(f); ui.attach.push(id); } catch (_) {} } renderAttach(); updSend(); });
cin.addEventListener('input', autosize);
cin.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !COARSE && !e.isComposing) { e.preventDefault(); if (!ui.busy) send(cin.value); } });
$('#bSend').onclick = () => { if (ui.busy || ui.auto) stopAll(); else send(cin.value); };
$('#modeBtn').onclick = openSettings;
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
    rec.onresult = ev => { let txt = ''; for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript; cin.value = base + txt; autosize(); };
    rec.onend = () => { rec = null; btn.classList.remove('rec'); btn.innerHTML = icon('mic', 20); };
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
