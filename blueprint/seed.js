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
  id: '2026-12-06-phase3-5-validation',
  match: p => /Resell OS/.test(p.name) && p.phases.some(f => f.title === 'Wedge and MVP scope'),
  apply(p, A) {
    const ph = t => p.phases.find(f => f.title === t);
    const secs = p.items.filter(i => i.type === 'section');
    const bottom = Math.max(0, ...secs.map(i => i.y + i.h));
    A.section('Validation', 'purple', { x: Math.min(0, ...secs.map(i => i.x)), y: bottom + 200, w: 2700, h: 1200 });
    const verdict = A.note('Validation', 'blue', '**Verdict: pivot.** The $9.99 listing app fails the simulation (0.4% chance of 10 subscribers in a year). An AI-powered "we sell it for you" service for local households passes: 10 clients in about 3 months.');
    const dead = A.note('Validation', 'orange', 'Core feature is now free: Facebook Marketplace (Meta AI, Mar 2026; Seller app, Jul 2026) and eBay (magical listing) both turn photos into listings. "Make a listing fast" is no longer a product.');
    const age = A.note('Validation', 'orange', 'Both Facebook Marketplace and eBay require sellers to be 18+. Mom must be the seller of record. Mason runs photos, AI listings and messages.');
    const pain = A.note('Validation', 'yellow', 'Real pain is labor, not writing: photos, messages, flakes, lowballers, pickups. Organizers tell people to donate because selling is not worth their time.');
    const fake = A.note('Validation', 'purple', 'The simulation and AI interviews are NOT validation. They only tell us which real test to run. The concierge pilot is the real test.');
    A.doc('Validation', 'Demand research', `### Market
- US secondhand apparel: **$30B in 2025, +13%/yr** (ThredUp 2026 Resale Report). Global projected $393B by 2030.
- Households hold roughly **$2,000 to $5,000** of unused sellable stuff (blog surveys, weak sources, treat as rough).

### What changed in 2026
- **Facebook Marketplace:** Meta AI drafts listings from photos with local price suggestions (Mar 2026). Standalone Seller app with AI + bulk listing (Jul 2026).
- **eBay:** magical listing turns photos into listings; bulk listing in Seller Hub.
- **Facebook posting API:** partner-only. Crosslist got official access (Nov 18, 2026). A solo dev cannot auto-post without breaking rules.

### What people actually complain about
- Time: photographing, describing, answering messages.
- Flakes, no-shows, lowballers, strangers at the door.
- Advice everywhere: "if it's not worth your time, donate it."

### So what
Free AI already writes the listing. Nobody does the **work** for you. The gap is a service, not software.`, { h: 760 });
    A.doc('Validation', 'AI customer interviews (simulated)', `**Simulated by AI from the research. Not real people. Use only to write the real interview script.**

### 1. Mom (casual FB seller, hundreds of items)
"I'd use Meta's AI to write it. The problem is I never get around to the photos and the messages."
- Would pay for an app? No. Would split profits with Mason? Yes.

### 2. Busy family in Rancho Santa Fe (no time, nice stuff)
"I'd rather donate than deal with buyers. If someone took it away and sent me 70%, done."
- Pays with a commission, not a subscription.

### 3. Downsizing retiree
"I don't trust apps. I'd trust a local family I can call."
- Wants a person, a written agreement, pickup.

### 4. Side-hustle reseller (thrifts for profit)
"I already use Vendoo or Flyp, plus eBay's AI. Why switch?"
- Not your customer. High-volume tools already serve her.

### Pattern
3 of 4 would pay for **done-for-you selling**. 0 of 4 would pay $9.99/mo for another listing app.`, { h: 860 });
    A.doc('Validation', 'Business simulation results', `**Monte Carlo, 10,000 simulated years per path.** Every input is a range of assumptions.

### Path A: $9.99/mo listing app
- Chance of 10 paying subs by month 6: **0.02%**
- By month 12: **0.4%**
- Median paying subs at month 12: **1** (90th pct: 4)
- Needs about 15% free-to-paid just to get a 12% shot by month 6. Typical apps: 2 to 5%.

### Path B: AI concierge, 30% commission (Mom + Mason)
| | Base case | Pessimistic |
|---|---|---|
| 10 clients by month 3 | 68% | 36% |
| 10 clients by month 6 | 99.6% | 91% |
| 12-month revenue (median) | $20.5k | $6.2k |
| Revenue range (10th to 90th) | $12.9k to $31.6k | $3.1k to $10.8k |
| Effective pay per hour | $34 | $13 |

### The one number that decides it
How many local people who see the offer actually ask. Modeled 0.3% to 2.5%. **The pilot measures it for real.**

Not modeled: eBay fees (about 13%, paid from sale), Mason's school schedule, bad items.`, { h: 860 });
    A.doc('Validation', 'MVP spec: AI concierge', `### Offer
"We sell your stuff on Facebook Marketplace and eBay. You keep 70%. We pick it up."
- Items worth $25+. Unsold after 60 days: returned or donated (client picks).

### Who does what
- **Mom:** seller of record (18+ rule), handles pickups and buyer meetups.
- **Mason:** photos, AI listings, pricing, messages, tracker.
- Never meet buyers alone. Public spots or porch pickup only.

### Internal tool (build first, $0 to $20/mo)
- Phone web app: snap photos, Claude writes title, description and price for FB and eBay.
- Copy to Facebook (or use Meta AI). eBay via official API later.
- Tracker per client: item, status, sold price, payout owed.

### Not building now
Crosslisting automation, FB auto-posting (partner-only), subscriptions.

### Pilot pass/fail (30 days)
- Pass: 3 paid jobs from 3 local posts, 50%+ sold in 45 days, $20+/hr.
- Fail: 0 to 1 jobs after 30 days. Then kill or rethink.

### Legal
- California treats the consignee as the retailer: likely needs a **free seller's permit**. Confirm with a parent or tax pro.
- One-page written agreement per client.`, { h: 900 });
    const q1 = A.find('eBay only at launch');
    const a1 = A.note('Parking lot', 'green', 'Answered: Facebook Marketplace + eBay (Mom already sells on FB). Etsy dropped: her items are not handmade or vintage-focused.');
    const a2 = A.note('Parking lot', 'green', 'Answered: first customer is not resellers. It is busy local households with decent stuff and no time to sell it.');
    A.edge(q1, a1, 'answered'); A.edge(A.find('Which specific type'), a2, 'answered');
    A.edge(A.find('The real problem is activation energy'), pain, 'confirmed');
    A.edge(dead, verdict, 'why'); A.edge(pain, verdict); A.edge(age, verdict, 'shapes');
    for (const t of ['Crosslisting competitors', 'Marketplace access check', 'Wedge and MVP scope']) { const f = ph(t); if (f) f.done = true; }
    let pilot = ph('Concierge pilot');
    if (!pilot) {
      pilot = { id: 'ph_' + Math.random().toString(36).slice(2, 10), title: 'Concierge pilot', desc: 'We run 3 real "we sell it for you" jobs in 30 days to prove people will pay before building more software.', kind: 'step', icon: 'flask', done: false, tasks: [] };
      const w = p.phases.indexOf(ph('Wedge and MVP scope')); p.phases.splice(w + 1, 0, pilot);
    }
    p.currentPhaseId = pilot.id;
    A.task('Concierge pilot', 'Agree with Mom: she is seller of record, profit split, pickup rules', 'you');
    A.task('Concierge pilot', 'Draft the offer post and one-page client agreement', 'ai');
    A.task('Concierge pilot', 'Post the offer in 3 local groups (FB, Nextdoor); count every inquiry', 'you');
    A.task("Concierge pilot", "Run Mom's own backlog as job zero; time every item", 'you');
    A.task('Concierge pilot', 'Track sell-through, sale price and minutes per item for each job', 'you');
    A.task('Concierge pilot', "Check the California seller's permit with a parent or tax pro", 'you');
    A.chat('Crosslisting competitors', '**Phase closed.** Competitor research is complete. The bigger threat turned out to be the marketplaces themselves (see Marketplace access check).');
    A.chat('Marketplace access check', `**Phase closed. Bad news for the original plan.**
- Facebook and eBay now turn photos into listings for free with built-in AI.
- Facebook posting is partner-only. You can't auto-post.
- Both require sellers to be **18+**, so Mom must own the accounts.`);
    A.chat('Wedge and MVP scope', `**Decision: pivot from app to AI-powered service.**
- Simulated 10,000 years of each path. The $9.99 app hits 10 subscribers 0.4% of the time. The concierge hits 10 clients by month 6 in 91 to 99.6% of runs.
- MVP: Mom + you sell local households' stuff on FB + eBay for 30%, using an internal Claude listing tool.
- **Simulations aren't validation.** Next phase is the real test: 3 paid jobs in 30 days.`);
    A.chat('Concierge pilot', `**Start here.** Goal: 3 paid jobs in 30 days.
- Pass: 3 jobs, 50%+ sold in 45 days, $20+/hr.
- Fail: 0 to 1 jobs. Then kill it or rethink.
Ask me to draft the offer post first.`);
  },
}, {
  id: '2026-12-06-phase7-conversations',
  match: p => /Resell OS/.test(p.name) && p.phases.some(f => f.title === 'Reseller conversations' || f.title === 'Customer conversations'),
  apply(p, A) {
    const f = p.phases.find(x => x.title === 'Reseller conversations' || x.title === 'Customer conversations');
    Object.assign(f, { title: 'Customer conversations', desc: "We talk with 10 local households (Mom's circle first) about stuff they want gone, and ask 3 to hand items over." });
    f.tasks = (f.tasks || []).filter(t => !/Ask Mom and 3 resellers/.test(t.text));
    const secs = p.items.filter(i => i.type === 'section');
    const bottom = Math.max(0, ...secs.map(i => i.y + i.h));
    A.section('Customer evidence', 'green', { x: Math.min(0, ...secs.map(i => i.x)), y: bottom + 200, w: 2000, h: 1100 });
    const grave = A.note('Customer evidence', 'orange', '**Warning:** "we sell it for you" startups keep dying when they try to scale: eBay drop-off stores, eBay Valet (shut 2015), Sold, Gone. Works as a local side business, not a venture-scale startup.');
    const real = A.note('Customer evidence', 'green', 'Demand is real: people post on eBay forums and Airtasker asking someone to sell their stuff, often "too busy," with piles of clothes, kitchen items and collectibles.');
    const price = A.note('Customer evidence', 'yellow', 'Going rate is 30 to 40% commission. eBay\'s own consignment partner keeps 40% plus $15 per item under $300. Our 30% is cheap: raise to 35% with a $10 minimum per item.');
    const sella = A.note('Customer evidence', 'blue', 'Closest model: Sella (Portland/Dallas), $5.99 per item flat + 20 cents/day. Nobody like this in San Diego north county that we found, only stores and estate sales.');
    A.doc('Customer evidence', 'Interview script (10 people)', `**Rule:** ask about the past, not "would you". Opinions lie, behavior doesn't.

1. When did you last get rid of a pile of stuff? What did you do with it?
2. What's sitting in your house that you meant to sell? How long has it been there?
3. Have you tried selling it yourself? Where did you stop?
4. Ever paid for help with stuff (consignment, estate sale, junk haul)? What did it cost?
5. **The real test:** "We can pick up 10 items this week. You keep 65%." Do they book a pickup?

### Score each person
- **Hot:** books a pickup. Counts toward the 3 pilot jobs.
- **Warm:** has a pile, says "maybe later".
- **Cold:** donates everything, no interest.

Pass: 3 of 10 hot.`, { h: 760 });
    A.doc('Customer evidence', 'Outreach messages', `### Local FB group / Nextdoor (posted by Mom)
"Have stuff you keep meaning to sell? My son and I will photograph, list and sell it for you on Facebook Marketplace and eBay. We pick up, you keep 65%. Unsold items come back or get donated, your choice. Message me if you want a free look."

### Text to friends and neighbors
"Hey! Mason and I started helping people sell stuff they don't use (clothes, decor, collectibles). We do everything and you keep 65%. Anything sitting in your garage or closet? Happy to come take a look."

### Safety
- Mom handles every buyer meetup.
- Pickups from clients' homes: always with a parent.`, { h: 640 });
    A.edge(real, grave, 'but'); A.edge(price, A.find('**Verdict: pivot.**'), 'update the 30%');
    A.task('Customer conversations', 'Research real demand, competitors and commission rates', 'ai');
    A.task('Customer conversations', 'Write interview script and outreach messages', 'ai');
    for (const t of f.tasks) if (t.who === 'ai') t.done = true;
    A.task('Customer conversations', "Talk to 10 people (Mom's circle first) using the script", 'you');
    A.task('Customer conversations', 'Mom posts the outreach message in 2 local groups', 'you');
    A.task('Customer conversations', 'Log every person as hot, warm or cold', 'you');
    A.chat('Customer conversations', `**Research part done. The talking part is yours.**
- **Demand is real:** people publicly ask for someone to sell their stuff.
- **Price:** going rate is 30 to 40%. Raise ours to 35% with a $10 minimum per item.
- **Warning:** "sell it for you" startups keep failing when they try to scale. Treat this as a profitable local side business first.
- **Next:** script + outreach messages are on the board. Pass = 3 of 10 people book a pickup.`);
  },
}];
