/* Blueprint seed: Mason's Resell OS board, roadmap and chats, transcribed from his Buildpad screenshots (Dec 2026).
   Delete this file (and its <script> tag) to ship the app with no personal data. */
window.BLUEPRINT_SEED = function () {
  const id = () => Math.random().toString(36).slice(2, 10);
  const items = [];
  const sec = (title, color, x, y, w, h) => { const s = { id: id(), type: 'section', title, color, x, y, w, h }; items.push(s); return s; };
  const note = (s, color, x, y, w, h, text) => items.push({ id: id(), type: 'sticky', color, x: s.x + x, y: s.y + y, w, h, sec: s.id, text });
  const doc = (s, x, y, w, h, title, body) => items.push({ id: id(), type: 'doc', x: s.x + x, y: s.y + y, w, h, sec: s.id, title, body });

  const core = sec('Resell OS', 'blue', 0, 0, 780, 700);
  note(core, 'blue', 40, 40, 234, 234, '**Goal:** Make first revenue by reaching 10 paying subscribers.');
  note(core, 'yellow', 312, 40, 234, 234, 'Two modes: sourcing assistant while thrifting, and listing and sales manager after buying.');
  note(core, 'yellow', 585, 40, 156, 156, 'Connects marketplaces like eBay, Facebook Marketplace and OfferUp.');
  note(core, 'yellow', 585, 235, 110, 110, 'Currently just an idea, nothing built yet.');
  note(core, 'yellow', 40, 312, 156, 156, 'Aims to automate repetitive tasks so resellers spend more time sourcing and selling.');
  note(core, 'yellow', 312, 312, 156, 156, 'Sourcing mode: upload photo in store, AI identifies item, estimates resale value, scores demand and sell speed, calculates profit vs asking price.');
  note(core, 'blue', 585, 382, 156, 156, 'Crosslisting is a premium add-on, not the core. Free plan is restrictive. Core value is making the first listing fast.');
  note(core, 'blue', 234, 507, 156, 156, 'Pricing model: free tier plus a paid upgrade.');

  const prob = sec('Problem and customers', 'green', 920, 0, 1250, 700);
  note(prob, 'yellow', 40, 40, 250, 280, 'Creating listings across multiple marketplaces is the most painful part of reselling.');
  note(prob, 'yellow', 40, 360, 250, 280, 'Mom has hundreds of unlisted items. She tries to photograph everything before listing anything, so the task never feels small enough to start.');
  note(prob, 'yellow', 330, 40, 190, 190, 'Target users are a mix of thrifters and secondhand resellers, not one narrow segment yet.');
  note(prob, 'yellow', 330, 270, 190, 190, 'When she does list, she uses one platform, not all three. Crosslisting is not her current habit or pain.');
  note(prob, 'yellow', 560, 40, 132, 132, "The founder's mother regularly experiences this problem and inspired the idea.");
  note(prob, 'yellow', 560, 212, 132, 132, 'Pricing is hard when starting out, easy with experience. AI price suggestions matter more for new resellers than experienced ones.');
  note(prob, 'yellow', 732, 40, 190, 190, 'Mom gets some photos done but stops before listing. Something after photos is also a barrier.');
  note(prob, 'blue', 962, 40, 250, 280, 'The real problem is activation energy, not crosslisting. Make listing one item fast enough to start and the backlog becomes manageable.');

  const founder = sec('Founder', 'orange', 0, 860, 660, 320);
  note(founder, 'yellow', 40, 40, 234, 234, 'Knows how to build and has heavy experience in AI and building with it.');
  note(founder, 'yellow', 312, 40, 110, 110, "Doesn't resell personally, learns the problem through their mother.");
  note(founder, 'yellow', 460, 40, 156, 156, 'Can dedicate several hours a day to the business.');

  const res = sec('Resources', 'orange', 800, 860, 314, 320);
  note(res, 'yellow', 40, 40, 234, 234, 'Budget to get started is under $100.');

  const comp = sec('Competition', 'green', 0, 1340, 1630, 940);
  note(comp, 'yellow', 40, 40, 280, 280, "Existing tools include Vendoo, List Perfectly and Crosslist. The founder hasn't researched them yet.");
  note(comp, 'orange', 350, 40, 280, 280, 'Facebook Marketplace has no public API for listing tools. Competitors use browser automation, which is a grey area and can get users banned.');
  note(comp, 'orange', 40, 360, 280, 280, 'OfferUp explicitly prohibits third-party listing apps in its ToS. No public API exists. Browser automation used by competitors is a ToS violation.');
  note(comp, 'yellow', 350, 360, 280, 280, 'Safe official APIs: eBay, Etsy, Depop, Facebook US. Poshmark, Mercari and OfferUp have no public API and competitors use browser automation that violates ToS.');
  doc(comp, 670, 40, 620, 860, 'Competitor overview',
`### Vendoo
- Pricing: $14.99 / $29.99 / $59.99 per month (free plan: 5 items)
- ~81,000 total users, estimated $5M/year revenue
- AI listing enhancement locked behind the $29.99 Growth tier
- Most complained about: auto-delist failures, marketplace sync breaking (especially Mercari), glitchy inventory matching, slow support

### List Perfectly
- Pricing: $29 / $49 / $69 / $99+ per month
- ~10,000 users, estimated $1.3M/year revenue
- Crosslisting requires desktop browser extension, not fully mobile
- Auto Delist requires computer to stay on and running
- Most complained about: bugs, slow support, hidden limitations, feeling misled by marketing

### Crosslist
- Pricing: $29.99 / $34.99 / $39.99 / $44.99 per month; AI is a $4.99 add-on
- ~50,000 users, revenue undisclosed
- Unlimited background removal on all plans
- Most complained about: missing fields when bulk posting across marketplaces, size/image cropping errors, inventory never staying accurate`);
  note(comp, 'yellow', 1330, 40, 260, 260, 'All three tools are built for high-volume resellers listing in batches. Nobody is building for the casual reseller who struggles to list their first item.');
  note(comp, 'blue', 1330, 340, 260, 260, "No tool has a free starting point. Vendoo dropped its free plan in 2026. Every competitor starts at $14.99–$29/month. This is Resell OS's opening.");

  const park = sec('Parking lot', 'pink', 1760, 1340, 360, 720);
  note(park, 'blue', 40, 40, 280, 280, 'All three tools are well-known in reseller circles but built for experienced, high-volume sellers. Resell OS targets the unaware, casual reseller they ignore.');
  note(park, 'purple', 40, 380, 280, 280, 'Which specific type of reseller should be the first target user?');

  const P = (title, desc, kind, icon, done) => ({ id: id(), title, desc, kind, icon, done: !!done });
  const phases = [
    P('Build roadmap', 'We turn the Resell OS idea into a step by step roadmap to first revenue.', 'setup', 'plus', true),
    P("Mom's listing workflow", "We map exactly how your mom lists today, step by step, and where she stops.", 'step', 'checklist', true),
    P('Crosslisting competitors', 'We know what Vendoo, List Perfectly, Crosslist and others offer, what they charge, and where resellers complain most.', 'step', 'binoculars'),
    P('Marketplace access check', 'We know what eBay, Facebook Marketplace and OfferUp actually allow for automated listing and what that means for Resell OS.', 'step', 'plug'),
    P('Wedge and MVP scope', "We decide Resell OS's angle against existing crosslisters and the smallest AI listing product worth building first.", 'step', 'target'),
    P('Waitlist landing page', 'We put a live Resell OS landing page online that pitches our listing angle and collects waitlist signups.', 'step', 'window'),
    P('Reseller conversations', "We talk with resellers from your mom's circle and online communities to test the listing pain and fill the waitlist.", 'step', 'chat'),
    P('Free vs paid pricing', "We set what's free and what's paid in Resell OS and the monthly price, based on competitors and reseller feedback.", 'step', 'tag'),
    P('Build the listing MVP', 'We build a working Resell OS MVP that turns item details and photos into marketplace-ready listings, on a sub-$100 budget.', 'step', 'code'),
    P('Beta with real resellers', 'Your mom and waitlist resellers use the MVP on real items, and we fix what blocks them from relying on it.', 'step', 'flask'),
    P('Payments and paid plan', 'We get checkout and the paid tier working in Resell OS so users can actually subscribe.', 'step', 'card'),
    P('First 10 subscribers', 'We convert beta users and the waitlist into paying customers and reach 10 paying Resell OS subscribers.', 'step', 'rocket'),
    P('Plan next phases', 'We take stock of where the project stands and map out the phases that come next.', 'next', 'plus'),
  ];
  const t0 = Date.now();
  const m = (role, text, mins) => ({ id: id(), role, text, ts: t0 - mins * 60000 });
  const chats = {};
  chats[phases[0].id] = [
    m('ai', 'Roadmap is set: 11 phases from understanding how your mom lists today to your first 10 paying subscribers. The goal and constraints (under $100, several hours a day) are on the board.', 3000),
  ];
  chats[phases[1].id] = [
    m('ai', "Key finding: **the real problem is activation energy, not crosslisting.** Your mom photographs everything before listing anything, so the backlog never feels small enough to start, and she stalls again after photos. When she does list, she uses one platform.\n\nThat moves Resell OS's core value to *making one listing fast*. Crosslisting becomes a premium add-on. Findings are in Problem and customers.", 1500),
  ];
  chats[phases[2].id] = [
    m('ai', "Vendoo, List Perfectly and Crosslist all target high-volume resellers. List Perfectly's crosslisting relies on the browser extension. And one reseller confirmed being permanently banned from Facebook Marketplace after bulk-crosslisting 1,200 eBay listings at once. Vendoo themselves acknowledge \"Facebook Listing Jail\" and tell users to list in a human-like way.\n\nI also checked the broader marketplace picture: Poshmark, Mercari, Depop and Etsy. The competitor overview, API access notes and the opening for Resell OS are on the canvas.", 40),
    m('ai', "**Two notes on the board disagree. Verify before Phase 4:**\n- **Vendoo free plan:** the overview doc says \"free plan: 5 items\", but the blue note says Vendoo dropped its free plan in 2026.\n- **Facebook:** one note says Facebook Marketplace has no public API for listing tools, another lists \"Facebook US\" as a safe official API.\n\nWhichever is wrong changes your wedge, so settle it in the Marketplace access check.", 1),
  ];
  return {
    id: id(), name: 'Resell OS', emoji: '',
    idea: 'AI reselling assistant: a sourcing helper while thrifting, plus fast listing and sales management after buying.',
    goal: 'First revenue: 10 paying subscribers.',
    createdAt: t0 - 4 * 86400000, updatedAt: t0,
    phases, currentPhaseId: phases[2].id, chats, items, view: null, seed: 1,
  };
};

/* One-time data updates. Each runs once per project (marker stored in project.patches, so it syncs). */
window.BLUEPRINT_PATCHES = [{
  id: '2026-12-06-crosslisting-research',
  match: p => /Resell OS/.test(p.name) && p.items.some(i => i.type === 'doc' && i.title === 'Competitor overview'),
  apply(p, A) {
    const comp = A.section('Competition');
    // 1. Competitor overview: add Flyp + Nifty, fix Vendoo free plan, Crosslist API use
    const doc = A.find('Competitor overview');
    if (doc) A.edit(doc, { h: 1420, body:
`### Vendoo
- Pricing: $14.99 / $29.99 / $59.99 per month. Dropped its US free plan in early 2026; 14-day trial needs a credit card
- ~81,000 registered users, estimated $5M/year revenue
- AI listing enhancement locked behind the $29.99 Growth tier
- Moved Depop to Depop's official Selling API in July 2026
- Complaints: auto-delist failures, marketplace sync breaking (especially Mercari), glitchy inventory matching, slow support

### List Perfectly
- Pricing: $29 / $49 / $69 / $99+ per month
- ~10,000 users, estimated $1.3M/year revenue
- Crosslisting requires a desktop browser extension, not fully mobile
- Auto Delist requires the computer to stay on and running
- Complaints: bugs, slow support, hidden limitations, feeling misled by marketing

### Crosslist
- Pricing: $29.99 / $34.99 / $39.99 / $44.99 per month; AI is a $4.99 add-on
- ~50,000 users, revenue undisclosed
- Unlimited background removal on all plans
- Official APIs where available (including Facebook Marketplace US), browser extension elsewhere
- Complaints: missing fields when bulk posting, size/image cropping errors, inventory never staying accurate

### Flyp
- Free for 100 days with no credit card, then $9/month flat: no tiers, limits or add-ons
- ~50,000 Chrome extension installs
- Desktop and Chrome only, US only
- Praised for price and simplicity; resellers treat it as a stepping stone and upgrade when reliability becomes a problem

### Nifty
- Crosslisting $39.99 / $59.99 per month; bundle with automation $69.99 / $89.99
- The premium, most reliable option: where resellers go after Vendoo or Flyp frustrate them
- Mobile app, reliable auto-delist with email alerts, AI listing generator that usually gets categories right
- Complaints: AI enters wrong sizes across platforms` });
    if (doc && comp) A.grow(comp, doc);
    A.edit(A.find('Existing tools include'), { text: 'Main tools: Vendoo, List Perfectly, Crosslist, Flyp and Nifty. Nifty is the premium, most reliable pick; Flyp is the cheap starter.' });
    const opening = A.find('No tool has a free starting point');
    A.edit(opening, { text: 'Only Flyp has a no-card start (100 days free, then $9/mo, desktop only). Every other tool needs a card and starts at $14.99 to $39.99/mo.' });
    A.note('Competition', 'orange', 'Auto-delist is unreliable in every tool: items marked delisted stay live, items marked crosslisted were never posted.');
    A.note('Competition', 'orange', 'When a marketplace changes its API, tools break and leave hundreds of broken listings to fix by hand. Support is slow.');
    A.note('Competition', 'yellow', 'Bulk posting still means opening listings one by one to fix fields that differ per platform.');
    const nobody = A.note('Competition', 'blue', "Flyp is closest on price but is desktop-only crosslisting. Nobody solves activation energy: getting someone with a pile of items to list the first one.");
    // 2. Marketplace access section
    const ma = A.section('Marketplace access', 'orange', { x: 2260, y: 1340, w: 1360, h: 980 });
    A.doc('Marketplace access', 'Marketplace API access', `### Safe to build on (official APIs)
| Marketplace | Access | Notes |
|---|---|---|
| eBay | Official Developers Program, full listing API | Cleanest to build on |
| Etsy | Open public API, commercial access after review | Clean to build on |
| Depop | Official Selling API, private, on request | Vendoo switched to it July 2026 |
| Facebook Marketplace US | Official API (Crosslist uses it) | Non-US needs extensions; bulk crosslisting has caused permanent bans |

### ToS risk (no public API, tools use browser extensions)
| Marketplace | Rule |
|---|---|
| Poshmark | Integrated Selling only for large sellers via Rithum; guidelines prohibit unauthorized automation |
| Mercari US | ToS prohibits bots and automated means; has its own import from eBay, Poshmark and Depop |
| OfferUp | ToS bans third-party apps without prior written consent |
| Grailed, Whatnot | No public API |`, { h: 880 });
    const safe = A.find('Safe official APIs');
    A.edit(safe, { text: 'Safe to build on: eBay, Etsy, Depop (with approval) and Facebook Marketplace US. Poshmark, Mercari, OfferUp, Grailed and Whatnot all carry ToS risk.', color: 'blue' });
    A.move(safe, ma);
    const fb = A.find('Facebook Marketplace has no public API');
    A.edit(fb, { text: 'Facebook Marketplace US has an official API (Crosslist uses it). Outside the US tools use extensions. Bulk crosslisting has gotten resellers permanently banned.' });
    A.move(fb, ma);
    A.move(A.find('OfferUp explicitly prohibits'), ma);
    A.note('Marketplace access', 'orange', 'Poshmark and Mercari prohibit automation. Every crosslister reaches them through browser extensions that break the rules.');
    const mercari = A.note('Marketplace access', 'green', "Idea: Mercari's own import tool pulls listings from eBay, Poshmark and Depop, so an eBay-first app can still reach Mercari with zero automation risk.");
    // 3. Pricing signal + open question
    const pay = A.note('Problem and customers', 'yellow', 'Untested: Mom would likely pay about $10 to $15/month for faster, easier listing.');
    const q = A.note('Parking lot', 'purple', 'eBay only at launch, or eBay + Etsy from day one? Decide in Wedge and MVP scope.');
    // tidy Competition into clean columns now that the API notes moved out
    if (comp) {
      const L = [[A.find('Main tools'), 40, 40], [A.find('Auto-delist is unreliable'), 350, 40], [A.find('When a marketplace changes'), 40, 360], [A.find('Bulk posting still'), 350, 360],
        [A.find('All three tools are built'), 1330, 40], [opening, 1330, 340], [nobody, 1330, 640]];
      for (const [it, x, y] of L) if (it) A.edit(it, { x: comp.x + x, y: comp.y + y, w: it.w > 260 && x < 1000 ? 280 : 260, h: it.w > 260 && x < 1000 ? 280 : 260, sec: comp.id });
      if (doc) A.edit(doc, { x: comp.x + 670, y: comp.y + 40 });
      A.edit(comp, { w: 1630, h: 1500 });
    }
    A.edge(safe, q, 'feeds'); A.edge(mercari, q); A.edge(pay, opening, 'below all but Flyp');
    A.task('Wedge and MVP scope', 'Decide: launch with eBay only, or eBay + Etsy', 'you');
    A.task('Reseller conversations', "Ask Mom and 3 resellers what they'd pay; test the $10 to $15 guess", 'you');
    A.chat('Crosslisting competitors', `**Research merged into the board.**
- Added **Flyp** and **Nifty** to the competitor overview.
- Resolved both contradictions: Vendoo did drop its US free plan (early 2026), and Facebook Marketplace US has an official API (Crosslist uses it).
- New **Marketplace access** section with the full API matrix. Safe: eBay, Etsy, Depop (approval), Facebook US. Risky: Poshmark, Mercari, OfferUp, Grailed, Whatnot.

**One correction:** the research said no tool has a free start, but Flyp is free for 100 days with no card, then $9/mo. Your edge isn't price. It's activation energy on mobile: getting a casual seller to list the first item.

Open question parked for the Wedge phase: eBay only, or eBay + Etsy.`);
  },
}, {
  // Undo the unapproved concierge pivot (phase3-5-validation + phase7-conversations) on boards that got it.
  id: '2026-12-06-revert-pivot',
  match: p => (p.patches || []).some(x => x === '2026-12-06-phase3-5-validation' || x === '2026-12-06-phase7-conversations'),
  apply(p) {
    const notes = ['**Verdict: pivot.**', 'Core feature is now free:', 'Both Facebook Marketplace and eBay require', 'Real pain is labor', 'The simulation and AI interviews are NOT', '**Warning:** "we sell it for you"', 'Demand is real: people post', 'Going rate is 30 to 40%', 'Closest model: Sella', 'Answered: Facebook Marketplace + eBay (Mom already', 'Answered: first customer is not resellers'];
    const docs = ['Demand research', 'AI customer interviews (simulated)', 'Business simulation results', 'MVP spec: AI concierge', 'Interview script (10 people)', 'Outreach messages'];
    const kill = new Set(p.items.filter(i => (i.type === 'doc' && docs.includes(i.title)) || (i.text && notes.some(n => i.text.startsWith(n)))).map(i => i.id));
    for (const s of p.items.filter(i => i.type === 'section' && (i.title === 'Validation' || i.title === 'Customer evidence')))
      if (!p.items.some(i => i.sec === s.id && !kill.has(i.id))) kill.add(s.id);
    p.items = p.items.filter(i => !kill.has(i.id));
    const ids = new Set(p.items.map(i => i.id)); p.edges = (p.edges || []).filter(e => ids.has(e.from) && ids.has(e.to));
    const pilot = p.phases.find(f => f.title === 'Concierge pilot');
    if (pilot) { p.phases = p.phases.filter(f => f !== pilot); delete p.chats[pilot.id]; }
    for (const t of ['Crosslisting competitors', 'Marketplace access check', 'Wedge and MVP scope']) { const f = p.phases.find(x => x.title === t); if (f) f.done = false; }
    const rc = p.phases.find(f => f.title === 'Customer conversations' || f.title === 'Reseller conversations');
    if (rc) {
      Object.assign(rc, { title: 'Reseller conversations', desc: "We talk with resellers from your mom's circle and online communities to test the listing pain and fill the waitlist." });
      const added = ['Research real demand, competitors and commission rates', 'Write interview script and outreach messages', "Talk to 10 people (Mom's circle first) using the script", 'Mom posts the outreach message in 2 local groups', 'Log every person as hot, warm or cold'];
      rc.tasks = (rc.tasks || []).filter(t => !added.includes(t.text));
      const old = "Ask Mom and 3 resellers what they'd pay; test the $10 to $15 guess";
      if (!rc.tasks.some(t => t.text === old)) rc.tasks.push({ id: 't_' + Math.random().toString(36).slice(2, 10), text: old, done: false, who: 'you' });
    }
    const pre = ['**Phase closed.**', '**Phase closed. Bad news', '**Decision: pivot', '**Research part done', '**Start here.** Goal: 3 paid jobs'];
    for (const k of Object.keys(p.chats)) p.chats[k] = p.chats[k].filter(m => !pre.some(x => String(m.text).startsWith(x)));
    const cc = p.phases.find(f => f.title === 'Crosslisting competitors'); if (cc) p.currentPhaseId = cc.id;
    p.patches = p.patches.filter(x => x !== '2026-12-06-phase3-5-validation' && x !== '2026-12-06-phase7-conversations');
  },
}, {
  // Phases 3-5 and 7 re-run inside Mason's original model (AI app, free tier + paid, 10 subscribers). Wedge approved by Mason: both modes.
  id: '2026-12-06-rerun-app-model',
  match: p => /Resell OS/.test(p.name) && p.phases.some(f => f.title === 'Wedge and MVP scope') && !(p.patches || []).includes('2026-12-06-phase3-5-validation'),
  apply(p, A) {
    const ph = t => p.phases.find(f => f.title === t);
    const below = (title, color, w, h) => { const ss = p.items.filter(i => i.type === 'section'); const b = Math.max(0, ...ss.map(i => i.y + i.h)); return A.section(title, color, { x: Math.min(0, ...ss.map(i => i.x)), y: b + 200, w, h }); };
    // Phase 3: competitors
    const freeAI = A.note('Competition', 'orange', 'Biggest competitor is now free and built in: Facebook Marketplace (Meta AI listings, Mar 2026; Seller app, Jul 2026) and eBay (magical listing) both turn photos into listings.');
    const beat = A.note('Competition', 'blue', 'So Resell OS must win on what those tools skip: what to list first, clearing a backlog, profit and value checks while sourcing, and tracking sales across FB + eBay.');
    A.edge(freeAI, beat, 'means');
    // Phase 4: marketplace access
    const fb = A.note('Marketplace access', 'orange', 'Facebook posting is partner-only (Crosslist got access Nov 2026). Resell OS: one-tap copy + open Facebook. Apply for partner access later.');
    const eb = A.note('Marketplace access', 'green', 'eBay: official Sell API lets Resell OS post listings directly. Sold-price data (Marketplace Insights) is restricted, so price from active listings + AI web search.');
    const age = A.note('Marketplace access', 'orange', 'Risk: Facebook Marketplace, eBay and Stripe require adults (18+). Mom or a parent owns the seller accounts and the Stripe account.');
    A.edge(fb, beat); A.edge(eb, beat);
    // Phase 5: wedge (Mason chose: both modes)
    below('Wedge and MVP', 'blue', 2300, 900);
    const pick = A.note('Wedge and MVP', 'blue', "**Mason's decision:** launch with both modes, sourcing + listing, as originally planned. Free tier + paid upgrade. Goal unchanged: 10 paying subscribers.");
    A.doc('Wedge and MVP', 'Wedge options compared', `**Simulated 10,000 years per option.** Same channels for all: Mom's circle, reseller groups, ~8k video views/month. Assumed lifetime free-to-paid: 2 to 4.4%.

| Option | 10 subs by month 6 | by month 12 | Paid subs at month 12 |
|---|---|---|---|
| **Both modes (chosen)** | 14% | 66% | 11 |
| Listing only (backlog) | 18% | 62% | 10 |
| Sourcing only | 5% | 33% | 7 |
| Crosslister | 2% | 17% | 5 |

### Biggest lever: video reach (both modes)
| Views/month | by month 6 | by month 12 |
|---|---|---|
| 8k | 15% | 67% |
| 16k | 33% | 85% |
| 32k | 62% | 96% |
| 64k | 85% | 99% |

**Read this right:** inputs are assumptions, not data. The simulation says reach matters most. It doesn't prove anyone will pay.`, { h: 820 });
    A.doc('Wedge and MVP', 'MVP spec: both modes', `### Sourcing mode (in the store)
- Snap a photo: AI identifies the item, estimates resale value from active listings + web search, rates demand.
- Shows profit vs the price tag. Buy / skip.
- Bought items go straight into the listing queue.

### Listing mode (at home)
- **Photo dump:** add all photos at once, AI groups them into items.
- AI drafts listings for Facebook Marketplace and eBay (title, description, price).
- **Daily 5:** a short queue so the backlog never feels too big to start.
- eBay: post via official API. Facebook: one tap copies the listing and opens Facebook.
- Sold tracker across both platforms.

### Mom's categories first
Clothes, shoes, bags, home goods and decor, collectibles, toys, media.

### Budget (under $100)
- Hosting: GitHub Pages or Vercel free tier.
- AI: Claude API, about $0.01 to $0.05 per item.
- eBay developer account: free.

### Not in MVP
Auto-posting to Facebook (partner-only), Poshmark/Mercari (no API, rules ban automation).

### Risks
- Two modes is more to build: about 1 extra month in the simulation.
- Free built-in AI in FB + eBay covers basic listing, so the queue, sourcing and tracker must be clearly better.
- Accounts and payments must be in a parent's name (18+).`, { h: 1000 });
    A.doc('Wedge and MVP', 'AI reseller interviews (simulated)', `**Simulated by AI from the research. Not real people.** Use them to sharpen the real interviews.

### Mom (casual seller, hundreds of items)
"I photograph everything, then never list. Meta's AI helps once I start, but I don't start."
- Wants: daily 5, photo dump. Would try free; pays if it clears the backlog.

### Weekend thrifter (side hustle)
"In the store I guess. If an app told me profit in 5 seconds, I'd use it every trip."
- Wants: sourcing mode. Most likely to pay monthly.

### One-time declutterer
"I'd use it for a month and cancel."
- Churn risk. Free tier user.

### Full-time reseller
"I already pay for Vendoo."
- Not the target.

**Pattern:** sourcing keeps people subscribed, listing gets them in the door. Supports both modes.`, { h: 820 });
    A.edge(beat, pick, 'shapes');
    // Parking lot answers (from Mason)
    const a1 = A.note('Parking lot', 'green', "Answered by Mason: Facebook Marketplace + eBay at launch (Mom sells on FB and wants eBay). Etsy later if needed.");
    A.edge(A.find('eBay only at launch'), a1, 'answered');
    for (const t of ['Crosslisting competitors', 'Marketplace access check', 'Wedge and MVP scope']) { const f = ph(t); if (f) f.done = true; }
    const nxt = ph('Waitlist landing page'); if (nxt) p.currentPhaseId = nxt.id;
    A.chat('Crosslisting competitors', '**Phase done.** Biggest new competitor: free AI listing built into Facebook and eBay. Resell OS has to win on what they skip: what to list first, backlog, sourcing profit, tracking.');
    A.chat('Marketplace access check', `**Phase done.**
- eBay: post directly via official API.
- Facebook: partner-only posting, so one-tap copy + open Facebook.
- **18+ rule:** Mom or a parent owns seller and Stripe accounts.`);
    A.chat('Wedge and MVP scope', `**Phase done. Your decision: both modes, as planned.**
- Simulated odds of 10 paying subs: 14% by month 6, 66% by month 12 at ~8k video views/month.
- Biggest lever is reach: 32k views/month raises it to 62% by month 6.
- MVP spec is on the board.`);
    // Phase 7: reseller conversations kit (AI part)
    below('Reseller conversations kit', 'green', 1400, 900);
    A.doc('Reseller conversations kit', 'Interview script', `**Rule:** ask about what they did, not "would you". 15 minutes each. Talk to Mom + 3 resellers first, then 6 more.

1. Walk me through the last time you listed something. Where did you get stuck?
2. How many items are waiting to be listed right now? How long have they waited?
3. In a store, how do you decide what to buy? Ever been wrong?
4. What tools or apps do you pay for now? How much?
5. Have you tried Facebook's or eBay's AI listing? What was missing?
6. **Test:** show the MVP spec. "Want early access?" Do they join the waitlist?
7. **Price test:** "$10 to $15 a month after a free tier. Too high, fair, cheap?"

### Score
- **Hot:** joins waitlist + would pay $10+.
- **Warm:** joins, unsure on price.
- **Cold:** happy with current tools.`, { h: 760 });
    A.doc('Reseller conversations kit', 'Waitlist outreach messages', `### FB reseller groups / Reddit (check each group's self-promo rules)
"Building a free app for casual resellers: snap a photo in the store to see profit, and clear your listing backlog 5 items a day for Facebook + eBay. Looking for 10 people to try it early and tell me what sucks. Comment or DM."

### Mom's circle (text)
"My son is building an app to make listing on Facebook and eBay way faster. Would you test it free and give feedback?"

### Note
The waitlist page (phase 6) should go live first so every message has a link.`, { h: 560 });
    const rc = ph('Reseller conversations');
    if (rc) {
      A.task('Reseller conversations', 'Research where resellers gather and write the interview script', 'ai');
      A.task('Reseller conversations', 'Write waitlist outreach messages', 'ai');
      for (const t of rc.tasks) if (t.who === 'ai') t.done = true;
      A.task('Reseller conversations', 'Interview 10 people with the script (Mom + 3 resellers first)', 'you');
      A.task('Reseller conversations', 'Post outreach in 3 groups once the waitlist page is live', 'you');
      A.chat('Reseller conversations', `**Prep done. The interviews are yours.**
- Interview script and outreach messages are on the board.
- Pass: 5 of 10 join the waitlist and 3 say $10+/month is fair.
- Launch the waitlist page (phase 6) first so posts have a link.`);
    }
  },
}];
