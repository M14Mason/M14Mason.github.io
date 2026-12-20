'use strict';
/* Offline field guide.
   1) Built-in Marin / North Bay list (works with zero signal, the first time).
   2) Offline Region Pack: every species iNaturalist has recorded within ~60 km, saved to the phone. */

/* common | scientific | group | flags (d = dangerous, t = toxic, r = rare or protected, n = mostly at night) | note */
F.CATALOG_RAW = `
American black bear|Ursus americanus|Mammalia|dr|Very rare in Marin: occasional wanderers from Sonoma and Napa have turned up in recent years. Never run; make noise and back away.
Mountain lion|Puma concolor|Mammalia|dn|Lives across Marin's open space, including hills around Novato. Most active dawn, dusk and night. Face it, look big, never run.
Coyote|Canis latrans|Mammalia|n|Returned to Marin in the 2000s and now common. Yips and group howls at night. Keep pets in at dusk.
Bobcat|Lynx rufus|Mammalia|n|Common in Marin grasslands, often seen in daylight hunting gophers. Screams during winter breeding season.
Gray fox|Urocyon cinereoargenteus|Mammalia|n|Native fox that climbs trees. Hoarse barks and screams at night.
Red fox|Vulpes vulpes|Mammalia|n|Non-native in the lowlands; threatens marsh birds.
Raccoon|Procyon lotor|Mammalia|n|Chitters, growls and purrs near creeks and trash.
Striped skunk|Mephitis mephitis|Mammalia|n|Stamps and hisses before spraying. Back away slowly.
Virginia opossum|Didelphis virginiana|Mammalia|n|Hisses and plays dead. Harmless.
Columbian black-tailed deer|Odocoileus hemionus columbianus|Mammalia||Very common. Loud whooshing snort when alarmed. Bucks can be aggressive in fall rut; does defend fawns in spring.
Tule elk|Cervus canadensis nannodes|Mammalia|r|Lives at Point Reyes. Bulls bugle loudly in the fall rut. Stay 75+ ft away.
North American river otter|Lontra canadensis|Mammalia||Back in Marin creeks, lagoons and the Bay. Chirps and squeals.
Harbor seal|Phoca vitulina|Mammalia|r|Hauls out on Bay and coast sandbars. Stay 300 ft away (federal law).
California sea lion|Zalophus californianus|Mammalia||Loud barking along the coast and Bay.
Northern elephant seal|Mirounga angustirostris|Mammalia|r|Point Reyes colony, deep gurgling roars in winter.
American badger|Taxidea taxus|Mammalia|r|Rare in Marin grasslands; large burrows.
Long-tailed weasel|Neogale frenata|Mammalia||Fast predator of gophers in ranch grassland.
American mink|Neogale vison|Mammalia|r|Rare along creeks and marshes.
Ringtail|Bassariscus astutus|Mammalia|nr|Shy relative of raccoons in rocky wooded canyons.
Brush rabbit|Sylvilagus bachmani|Mammalia||Small rabbit that stays near coyote brush thickets.
Black-tailed jackrabbit|Lepus californicus|Mammalia||Big ears, long legs, zigzag runs across pastures.
Western gray squirrel|Sciurus griseus|Mammalia||Native squirrel of oak and bay woods.
Eastern fox squirrel|Sciurus niger|Mammalia||Non-native orange-bellied squirrel in towns.
California ground squirrel|Otospermophilus beecheyi|Mammalia||Chirping alarm calls when a hawk or snake is near.
Botta's pocket gopher|Thomomys bottae|Mammalia||Fan-shaped dirt mounds are the sign.
Dusky-footed woodrat|Neotoma fuscipes|Mammalia|n|Builds big stick houses under oaks and bay trees.
Deer mouse|Peromyscus maniculatus|Mammalia|dn|Can carry hantavirus. Never sweep droppings dry; soak them with disinfectant first.
Salt marsh harvest mouse|Reithrodontomys raviventris|Mammalia|r|Federally endangered; lives only in Bay salt marshes like those near Novato.
Mountain beaver|Aplodontia rufa|Mammalia|r|Rare burrowing rodent at Point Reyes.
Broad-footed mole|Scapanus latimanus|Mammalia||Raised tunnel ridges in lawns.
Mexican free-tailed bat|Tadarida brasiliensis|Mammalia|dn|Never handle bats; a bite or scratch needs rabies care.
Big brown bat|Eptesicus fuscus|Mammalia|dn|Common around buildings. Do not touch.
Pallid bat|Antrozous pallidus|Mammalia|nr|Hunts beetles and crickets on the ground.
Hoary bat|Lasiurus cinereus|Mammalia|n|Large frosted-looking tree bat.
Townsend's big-eared bat|Corynorhinus townsendii|Mammalia|nr|Species of special concern; huge ears.
Great horned owl|Bubo virginianus|Aves|n|Deep "hoo-h'HOO-hoo-hoo" at night. Most common big owl.
Barn owl|Tyto alba|Aves|n|Long eerie shriek or hiss, often mistaken for a person screaming. Ranches use nest boxes for rodent control.
Western screech-owl|Megascops kennicottii|Aves|n|Bouncing-ball series of hoots that speed up.
Northern spotted owl|Strix occidentalis caurina|Aves|nr|Federally threatened. Marin has one of the densest populations. Barking hoots in dense forest. Do not call or disturb.
Northern pygmy-owl|Glaucidium gnoma|Aves|r|Tiny owl with a steady "toot" call, often by day.
Red-tailed hawk|Buteo jamaicensis|Aves||The movie "eagle scream" is actually this hawk.
Red-shouldered hawk|Buteo lineatus|Aves||Loud repeated "kee-ah" near creeks and oaks.
Cooper's hawk|Accipiter cooperii|Aves||Hunts birds at feeders.
White-tailed kite|Elanus leucurus|Aves||White hawk that hovers over grassland.
Northern harrier|Circus hudsonius|Aves||Glides low over marshes with a white rump patch.
American kestrel|Falco sparverius|Aves||Small falcon, "killy-killy" call.
Peregrine falcon|Falco peregrinus|Aves||Fastest bird; cliffs and bridges.
Osprey|Pandion haliaetus|Aves||Fish hawk; high whistled calls over lagoons.
Bald eagle|Haliaeetus leucocephalus|Aves|r|Now nests around Marin reservoirs.
Golden eagle|Aquila chrysaetos|Aves|r|Protected. Open ridges and grasslands.
Turkey vulture|Cathartes aura|Aves||Soars in a wobbly V; silent except hisses.
California quail|Callipepla californica|Aves||"Chi-ca-go" call; state bird.
Wild turkey|Meleagris gallopavo|Aves||Introduced and common; gobbles in spring.
Band-tailed pigeon|Patagioenas fasciata|Aves||Owl-like coos in oak woods.
Mourning dove|Zenaida macroura|Aves||Soft "who-OO-oo-oo"; wings whistle on takeoff.
Anna's hummingbird|Calypte anna|Aves||Males sing scratchy songs and dive with a loud chirp.
Allen's hummingbird|Selasphorus sasin|Aves||Orange hummer; buzzing dives in spring.
Acorn woodpecker|Melanerpes formicivorus|Aves||"Waka-waka" calls; granary trees full of acorns.
Nuttall's woodpecker|Dryobates nuttallii|Aves||Rattling call in oaks and willows.
Downy woodpecker|Dryobates pubescens|Aves||
Pileated woodpecker|Dryocopus pileatus|Aves||Crow-sized; loud wild laugh in redwood and Douglas-fir forest.
Northern flicker|Colaptes auratus|Aves||Loud "kleeer" and long "wick-wick-wick".
Belted kingfisher|Megaceryle alcyon|Aves||Loud rattle along creeks.
Black phoebe|Sayornis nigricans|Aves||"Fee-bee" near water and barns.
Steller's jay|Cyanocitta stelleri|Aves||Crested dark jay of the forest; mimics red-shouldered hawks.
California scrub-jay|Aphelocoma californica|Aves||Harsh scolding "shreep" calls.
American crow|Corvus brachyrhynchos|Aves||
Common raven|Corvus corax|Aves||Deep croaks and gurgles; wedge-shaped tail.
Chestnut-backed chickadee|Poecile rufescens|Aves||
Oak titmouse|Baeolophus inornatus|Aves||
Bushtit|Psaltriparus minimus|Aves||Flocks of tiny gray birds twittering constantly.
Wrentit|Chamaea fasciata|Aves||Bouncing-ball song from inside coyote brush; heard more than seen.
Bewick's wren|Thryomanes bewickii|Aves||
Pacific wren|Troglodytes pacificus|Aves||Tiny bird with a very long bubbly song in shady creeks.
California towhee|Melozone crissalis|Aves||Sharp metallic "chink" calls.
Spotted towhee|Pipilo maculatus|Aves||Cat-like "mew" call; scratches leaf litter.
Song sparrow|Melospiza melodia|Aves||
White-crowned sparrow|Zonotrichia leucophrys|Aves||Whistled song; year-round on the coast.
Golden-crowned sparrow|Zonotrichia atricapilla|Aves||Winter visitor singing "oh dear me".
Dark-eyed junco|Junco hyemalis|Aves||
House finch|Haemorhous mexicanus|Aves||
Lesser goldfinch|Spinus psaltria|Aves||
American robin|Turdus migratorius|Aves||
Varied thrush|Ixoreus naevius|Aves||Eerie single-pitch whistles in winter woods.
Hermit thrush|Catharus guttatus|Aves||
Swainson's thrush|Catharus ustulatus|Aves||Spiraling flute song on summer evenings.
Northern mockingbird|Mimus polyglottos|Aves||Copies other birds and car alarms; sings all night in spring.
Western bluebird|Sialia mexicana|Aves||
Cedar waxwing|Bombycilla cedrorum|Aves||High thin whistles from flocks.
Yellow-rumped warbler|Setophaga coronata|Aves||
Red-winged blackbird|Agelaius phoeniceus|Aves||"Konk-la-ree" from marsh cattails.
California Ridgway's rail|Rallus obsoletus obsoletus|Aves|r|Federally endangered marsh bird; loud clattering calls at dusk.
Great blue heron|Ardea herodias|Aves||Harsh croak when flushed.
Great egret|Ardea alba|Aves||
Snowy egret|Egretta thula|Aves||
Black-crowned night heron|Nycticorax nycticorax|Aves|n|Barking "quok" overhead at night.
Mallard|Anas platyrhynchos|Aves||
Canada goose|Branta canadensis|Aves||
Killdeer|Charadrius vociferus|Aves||Screams "kill-deer"; fakes a broken wing near its nest.
Northern Pacific rattlesnake|Crotalus oreganus oreganus|Reptilia|d|Marin's only venomous snake. Common on warm grassy and rocky slopes. Buzzing rattle sounds like a sprinkler or cicada.
Pacific gopher snake|Pituophis catenifer catenifer|Reptilia||Harmless. Hisses loudly and shakes its tail to mimic a rattlesnake.
California kingsnake|Lampropeltis californiae|Reptilia||Harmless. Eats rattlesnakes.
Coast garter snake|Thamnophis elegans terrestris|Reptilia||Harmless, may musk if grabbed.
Western racer|Coluber constrictor mormon|Reptilia||Fast, harmless.
Ring-necked snake|Diadophis punctatus|Reptilia||Small, harmless; flashes a red-orange belly.
Sharp-tailed snake|Contia tenuis|Reptilia||Tiny, harmless slug eater.
Northern rubber boa|Charina bottae|Reptilia|n|Gentle, slow, rubbery.
Western fence lizard|Sceloporus occidentalis|Reptilia||Blue belly; push-ups on rocks. Its blood helps kill Lyme bacteria in ticks.
Western skink|Plestiodon skiltonianus|Reptilia||Bright blue tail in young.
Southern alligator lizard|Elgaria multicarinata|Reptilia||Bites hard if handled.
Northern alligator lizard|Elgaria coerulea|Reptilia||
Northwestern pond turtle|Actinemys marmorata|Reptilia|r|Rare native turtle of ponds and creeks.
Red-eared slider|Trachemys scripta elegans|Reptilia||Invasive released pet turtle.
Sierran treefrog|Pseudacris sierra|Amphibia|n|The classic "ribbit" from movies. Loud choruses after winter rain.
California red-legged frog|Rana draytonii|Amphibia|rn|Federally threatened, the Mark Twain jumping frog. Quiet stuttering calls underwater.
American bullfrog|Lithobates catesbeianus|Amphibia|n|Invasive. Deep "jug-o-rum" bass calls.
Western toad|Anaxyrus boreas|Amphibia|n|Soft chirps like a baby chick.
California newt|Taricha torosa|Amphibia|d|Orange belly. Skin toxin (tetrodotoxin) can kill if swallowed. Wash hands after touching; keep dogs away.
Rough-skinned newt|Taricha granulosa|Amphibia|d|Very toxic skin; never eat or mouth. Crosses trails on rainy nights.
California giant salamander|Dicamptodon ensatus|Amphibia|r|Large salamander that can bark or rattle.
Ensatina|Ensatina eschscholtzii|Amphibia||Under logs after rain.
Arboreal salamander|Aneides lugubris|Amphibia|n|Can squeak.
California slender salamander|Batrachoseps attenuatus|Amphibia||Worm-like, under logs.
Coho salmon|Oncorhynchus kisutch|Actinopterygii|r|Endangered run in Lagunitas Creek, spawning in winter.
Steelhead|Oncorhynchus mykiss irideus|Actinopterygii|r|Threatened sea-run trout in Marin creeks.
Banana slug|Ariolimax columbianus|Mollusca||Yellow slug of redwood forests.
Western black-legged tick|Ixodes pacificus|Arachnida|d|Carries Lyme disease in Marin. Tuck pants in, check after brush walks.
Pacific coast tick|Dermacentor occidentalis|Arachnida|d|Most common tick on grassy trails.
Western black widow|Latrodectus hesperus|Arachnida|d|Red hourglass underneath. Gloves for woodpiles.
Western yellowjacket|Vespula pensylvanica|Insecta|d|Ground nests explode out when stepped on in late summer. Walk away fast.
Western honey bee|Apis mellifera|Insecta|d|Swarms are usually calm; leave them alone.
Monarch|Danaus plexippus|Insecta|r|Overwinters at Bolinas and Stinson Beach groves.
Mission blue butterfly|Icaricia icarioides missionensis|Insecta|r|Federally endangered; lupines on the Marin Headlands.
Pipevine swallowtail|Battus philenor|Insecta||Black-blue butterfly; toxic to predators.
California sister|Adelpha californica|Insecta||
Field crickets|Gryllus|Insecta|n|Steady night chirping; faster chirps mean warmer air.
Jerusalem cricket|Stenopelmatus|Insecta|n|Big-headed "potato bug"; can bite.
Coast live oak|Quercus agrifolia|Plantae||Holly-like curled leaves. Sudden Oak Death is widespread in Marin; clean boots between sites.
Valley oak|Quercus lobata|Plantae||Huge deep-lobed oak of valleys.
California black oak|Quercus kelloggii|Plantae||
Tanoak|Notholithocarpus densiflorus|Plantae||Hit hardest by Sudden Oak Death.
California bay laurel|Umbellularia californica|Plantae||Strong spicy leaf smell; spreads Sudden Oak Death.
Coast redwood|Sequoia sempervirens|Plantae||
Douglas-fir|Pseudotsuga menziesii|Plantae||
Pacific madrone|Arbutus menziesii|Plantae||Peeling red bark.
California buckeye|Aesculus californica|Plantae|t|Nuts and leaves are toxic.
Bigleaf maple|Acer macrophyllum|Plantae||
Toyon|Heteromeles arbutifolia|Plantae||Red winter berries ("Hollywood" namesake).
Coyote brush|Baccharis pilularis|Plantae||Most common shrub on Marin hills.
Common manzanita|Arctostaphylos manzanita|Plantae||Smooth red bark.
Blue blossom|Ceanothus thyrsiflorus|Plantae||
Poison oak|Toxicodendron diversilobum|Plantae|dt|Everywhere in Marin. Leaves of three, red in fall; bare sticks in winter still cause rash.
California sagebrush|Artemisia californica|Plantae||Strong sage smell.
Sticky monkeyflower|Diplacus aurantiacus|Plantae||
California poppy|Eschscholzia californica|Plantae||
Douglas iris|Iris douglasiana|Plantae||
French broom|Genista monspessulana|Plantae|t|Invasive yellow-flowered shrub; seeds toxic, big fire fuel.
Himalayan blackberry|Rubus armeniacus|Plantae||Invasive thorny thickets.
California blackberry|Rubus ursinus|Plantae||
Stinging nettle|Urtica dioica|Plantae|d|
Poison hemlock|Conium maculatum|Plantae|dt|Purple-blotched stems. Deadly if eaten; looks like wild carrot or fennel.
Fennel|Foeniculum vulgare|Plantae||Invasive; licorice smell (hemlock has none).
Yellow star-thistle|Centaurea solstitialis|Plantae|d|Invasive spiny weed; toxic to horses.
Western sword fern|Polystichum munitum|Plantae||
Redwood sorrel|Oxalis oregana|Plantae||
Miner's lettuce|Claytonia perfoliata|Plantae||
Death cap|Amanita phalloides|Fungi|dt|Common under Marin oaks in fall and winter. Deadly. Never eat wild mushrooms without an expert.
Western destroying angel|Amanita ocreata|Fungi|dt|All-white and deadly; spring under oaks.
California golden chanterelle|Cantharellus californicus|Fungi||
Turkey tail|Trametes versicolor|Fungi||
Domestic dog|Canis familiaris|Mammalia||
Domestic cat|Felis catus|Mammalia||
Horse|Equus caballus|Mammalia||
Cattle|Bos taurus|Mammalia||
Domestic chicken|Gallus gallus domesticus|Aves||
`;

F.guide = {
  pack: null, q: '', group: 'all', builtin: null,
  GROUP_WORD: { Mammalia: 'mammal', Aves: 'bird', Reptilia: 'reptile', Amphibia: 'amphibian', Insecta: 'insect', Arachnida: 'arachnid', Plantae: 'plant', Fungi: 'mushroom', Mollusca: 'mollusk', Actinopterygii: 'fish' },
  parse() {
    if (this.builtin) return this.builtin;
    this.builtin = F.CATALOG_RAW.trim().split('\n').map(l => {
      const [common, name, group, flags = '', note = ''] = l.split('|');
      return { common, name, group, flags, note, builtin: true };
    });
    return this.builtin;
  },
  async load() {
    this.parse();
    this.pack = await F.db.get('pack').catch(() => null);
  },
  /* merged list: pack species with built-in notes/flags attached by scientific name */
  all() {
    const b = this.parse(), byName = new Map(b.map(x => [x.name, x]));
    if (!this.pack) return b;
    const out = this.pack.species.map(s => {
      const k = byName.get(s.name) || [...byName.values()].find(x => s.name.startsWith(x.name + ' '));
      return { ...s, flags: k?.flags || '', note: k?.note || '' };
    });
    const have = new Set(out.map(s => s.name));
    b.forEach(x => { if (!have.has(x.name)) out.push(x); });
    return out;
  },
  /* download every recorded species within ~60 km, by group, with thumbnails cached for offline */
  async downloadPack(progress) {
    const c = F.center(), groups = ['Mammalia', 'Aves', 'Reptilia', 'Amphibia', 'Insecta', 'Arachnida', 'Plantae', 'Fungi', 'Mollusca', 'Actinopterygii'];
    const species = [];
    for (const [i, g] of groups.entries()) {
      progress(`Species list: ${this.GROUP_WORD[g]}s (${i + 1}/${groups.length})`);
      for (let page = 1; page <= (g === 'Insecta' || g === 'Plantae' ? 3 : 2); page++) {
        const d = await F.fetchJSON(`${F.cfg.inat}/observations/species_counts?lat=${c[1]}&lng=${c[0]}&radius=60&iconic_taxa=${g}&per_page=500&page=${page}`, 30000);
        (d.results || []).forEach(r => species.push({ id: r.taxon.id, name: r.taxon.name, common: r.taxon.preferred_common_name || '', group: g, count: r.count, photo: r.taxon.default_photo?.square_url || '' }));
        if ((d.results || []).length < 500) break;
        await new Promise(r => setTimeout(r, 1100)); /* be polite to iNaturalist's rate limit */
      }
      await new Promise(r => setTimeout(r, 600));
    }
    /* soundscape list: species near you that people have recorded audio of */
    progress('Finding species with recorded sounds…');
    const snd = await F.fetchJSON(`${F.cfg.inat}/observations/species_counts?lat=${c[1]}&lng=${c[0]}&radius=60&sounds=true&per_page=500`, 30000).catch(() => ({ results: [] }));
    const soundIds = new Set((snd.results || []).map(r => r.taxon.id));
    species.forEach(s => { s.hasSound = soundIds.has(s.id); });
    this.pack = { at: Date.now(), center: c, species };
    await F.db.set('pack', this.pack);
    /* cache thumbnails (service worker stores them) */
    const photos = species.map(s => s.photo).filter(Boolean);
    let done = 0;
    const worker = async () => { while (photos.length) { const u = photos.shift(); await fetch(u, { mode: 'cors' }).catch(() => {}); done++; if (done % 25 === 0) progress(`Saving photos ${done}/${species.length}`); } };
    await Promise.all(Array.from({ length: 6 }, worker));
    progress(`Done: ${species.length.toLocaleString()} species saved offline`);
    return species.length;
  },
  matches() {
    const q = this.q.trim().toLowerCase();
    return this.all().filter(s => (this.group === 'all' || (this.group === 'danger' ? s.flags.includes('d') : this.group === 'rare' ? s.flags.includes('r') : this.group === 'night' ? s.flags.includes('n') : s.group === this.group))
      && (!q || s.common.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)))
      .sort((a, b) => (b.flags.includes('d') - a.flags.includes('d')) || ((b.count || 0) - (a.count || 0)));
  },
  render(el) {
    const list = this.matches(), p = this.pack;
    const chips = [['all', 'All'], ['danger', 'Dangerous'], ['night', 'Night'], ['rare', 'Rare / protected'], ...F.wild.GROUPS.slice(1)];
    el.innerHTML = `
      <p class="mut" style="margin:0 0 6px">${p ? `${p.species.length.toLocaleString()} species saved offline for this region (${new Date(p.at).toLocaleDateString()}).` : 'Built-in list of Marin and North Bay species works offline. Download the region pack for every species ever recorded near you.'}</p>
      ${p ? '' : '<button class="btn pri" id="gPack">Download region pack</button>'}
      <input type="search" id="gQ" placeholder="Search ${p ? 'all ' + p.species.length.toLocaleString() : ''} species, e.g. bear, owl, oak" value="${F.esc(this.q)}" style="margin-top:8px">
      <div class="chips">${chips.map(([k, v]) => `<button class="chip ${this.group === k ? 'on' : ''}" data-g="${k}">${v}</button>`).join('')}</div>
      <div class="small">${list.length.toLocaleString()} matches</div>
      <div class="list" id="gList">${list.slice(0, 150).map((s, i) => `
        <div class="item" data-i="${i}">${s.photo ? `<img src="${F.esc(s.photo)}" alt="" loading="lazy">` : `<div class="ph" style="color:${F.wild.COLORS[s.group] || '#ccc'}">${F.esc((s.common || s.name)[0])}</div>`}
        <div class="tx"><b>${F.esc(s.common || s.name)}</b><i>${F.esc(s.name)}${s.note ? ' · ' + F.esc(s.note.slice(0, 70)) + (s.note.length > 70 ? '…' : '') : ''}</i></div>
        <div style="display:flex;flex-direction:column;gap:3px;align-items:flex-end">${s.flags.includes('d') ? '<span class="badge" style="background:#4a1d1d">danger</span>' : ''}${s.flags.includes('r') ? '<span class="badge" style="background:#1d334a">rare</span>' : ''}${s.hasSound ? '<span class="badge">sound</span>' : ''}</div></div>`).join('')}
        ${list.length > 150 ? '<div class="empty">Showing 150. Search to narrow down.</div>' : ''}</div>`;
    const gp = F.$('#gPack', el); if (gp) gp.onclick = () => F.tools.offlinePack();
    const q = F.$('#gQ', el);
    q.oninput = () => { this.q = q.value; clearTimeout(this._t); this._t = setTimeout(() => { const pos = q.selectionStart; this.render(el); const n = F.$('#gQ', el); n.focus(); n.setSelectionRange(pos, pos); }, 250); };
    F.$$('.chip', el).forEach(b => b.onclick = () => { this.group = b.dataset.g; this.render(el); });
    F.$$('#gList .item', el).forEach(it => it.onclick = () => this.open(list[+it.dataset.i]));
  },
  /* online: full iNaturalist guide. offline: built-in note + cached photo */
  async open(s) {
    if (s.id && navigator.onLine) return F.wild.guide(s.id, s);
    if (!s.id && navigator.onLine) {
      try {
        const d = await F.fetchJSON(`${F.cfg.inat}/taxa?q=${encodeURIComponent(s.name)}&per_page=1`);
        const t = d.results?.[0]; if (t) return F.wild.guide(t.id, s);
      } catch (e) { /* fall through to offline card */ }
    }
    const c = F.modal(`<div class="row between"><h3>${F.esc(s.common || s.name)}</h3><button class="btn sm" id="oClose">Close</button></div>
      ${s.photo ? `<img class="hero-photo" src="${F.esc(s.photo.replace('square', 'medium'))}" onerror="this.src='${F.esc(s.photo)}'" alt="">` : ''}
      <p><i>${F.esc(s.name)}</i> · ${F.esc(this.GROUP_WORD[s.group] || s.group)}</p>
      ${s.note ? `<p class="${s.flags.includes('d') ? 'warnline' : ''}">${F.esc(s.note)}</p>` : ''}
      ${s.count ? `<p class="small">${s.count.toLocaleString()} iNaturalist records within 60 km.</p>` : ''}
      <p class="small">Offline card. Full guide, photos and seasonality load when you have signal.</p>
      <div class="row"><button class="btn" id="oSnd">Sounds</button><button class="btn" id="oLog">Log a sighting</button></div>`);
    F.$('#oClose', c).onclick = F.closeModal;
    F.$('#oSnd', c).onclick = () => { F.closeModal(); F.sounds.open(s); };
    F.$('#oLog', c).onclick = () => { F.closeModal(); F.log.openForm('sight', null, { id: s.id || null, name: s.name, common: s.common, group: s.group }); };
  }
};
