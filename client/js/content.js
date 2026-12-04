/* =====================================================================
   CONTENT: everything collectible, buyable, plantable or talkable.
   To add something new, add one entry here; the game picks it up.
   ===================================================================== */
import { range } from './util.js';
const ALL='all';
// v1.63: items can also be made up on demand (custom furniture, whose whole design is in its id: see custom-core.js).
// A resolver gets any id that isn't defined yet and may define it.
const RESOLVERS = [];
export const ITEMS = new Proxy({}, { get(t, k){
  if (k==='__resolve') return fn => RESOLVERS.push(fn);
  if (typeof k==='string' && !(k in t) && RESOLVERS.length) for (const f of RESOLVERS){ const it=f(k); if (it) return it; }
  return t[k]; } });
export function def(id, o){ ITEMS[id] = Object.assign({ id, stack: 30 }, o); return ITEMS[id]; }

/* Rarity: weight used when rolling spawns. Higher = more common. */
export function rarityLabel(w){ return w>=5?'Common':w>=3?'Uncommon':w>=1.5?'Rare':w>=0.8?'Very rare':'Legendary'; }
export const RARITY_COLORS = { 'Common':'#8b6b50', 'Uncommon':'#4f9a3a', 'Rare':'#2f7fc0', 'Very rare':'#8a4fc0', 'Legendary':'#d08a10' };

/* ---------- Fruit (one native fruit per island; palms give coconuts). Fruit can be planted to grow a fruit tree. ---------- */
def('apple',  {name:'Apple',  kind:'fruit', price:100, plant:'fruittree', model:{t:'fruit', c:0xe2483d}});
def('pear',   {name:'Pear',   kind:'fruit', price:100, plant:'fruittree', model:{t:'fruit', c:0xc9d65a, pear:true}});
def('peach',  {name:'Peach',  kind:'fruit', price:100, plant:'fruittree', model:{t:'fruit', c:0xffb08a}});
def('orange', {name:'Orange', kind:'fruit', price:100, plant:'fruittree', model:{t:'fruit', c:0xf59a2f}});
def('plum',   {name:'Plum',   kind:'fruit', price:100, plant:'fruittree', model:{t:'fruit', c:0x8a4fa8}});
def('cherry', {name:'Cherries',kind:'fruit',price:100, plant:'fruittree', model:{t:'fruit', c:0xc8202a, cherry:true}});
def('lemon',  {name:'Lemon',  kind:'fruit', price:100, plant:'fruittree', model:{t:'fruit', c:0xf5dc40, pear:true}});
def('coconut',{name:'Coconut',kind:'fruit', price:150, plant:'palm', model:{t:'fruit', c:0x8a5a35, big:true}});
// Fruit that isn't native to the island sells for more (New Horizons pays 5x; ours is 2.5x because fruit is easier to farm here)
export const FOREIGN_FRUIT_PRICE = 250;
export const FRUIT_REGROW_DAYS = 3;   // a picked tree grows fruit again after this many days (New Horizons: 3)
export const NATIVE_FRUITS = ['apple','pear','peach','orange','plum','cherry','lemon'];

/* ---------- Materials ---------- */
def('wood',     {name:'Wood',           kind:'material', price:20,  model:{t:'log'}});   // v1.39: halved (was 60); v1.48: 20 (was 30), so fish and bugs clearly out-earn chopping
// v1.77 each kind of tree gives its own wood, from palest and cheapest to darkest and dearest. Oak, maple and cherry blossom
// still give plain Wood. Any recipe, favor or order that asks for wood takes any of them (countItem/removeItem in main.js).
def('birchwood', {name:'Birch Wood',     kind:'material', price:14,  model:{t:'log', c:0xece6da, e:0xfaf3e2}});
def('pinewood',  {name:'Pine Wood',      kind:'material', price:17,  model:{t:'log', c:0x8e6038, e:0xf2dcae}});
def('palmwood',  {name:'Coconut Wood',   kind:'material', price:24,  model:{t:'log', c:0xa88458, e:0xc89c6a}});
def('fruitwood', {name:'Fruit Wood',     kind:'material', price:28,  model:{t:'log', c:0x5e3a2a, e:0xb07a58}});
export const WOOD_KINDS = ['birchwood','pinewood','wood','palmwood','fruitwood'];   // cheapest first: a recipe that asks for wood uses these up in this order
export const treeWood = type => { const t=String(type||'').replace(/\d+$/,''); return t==='birch' ? 'birchwood' : (t==='pine' || t==='cedar') ? 'pinewood' : t==='palm' ? 'palmwood' : t==='fruittree' ? 'fruitwood' : 'wood'; };
def('softwood', {name:'Driftwood Branch',kind:'material', price:20, model:{t:'branch'}});
def('stone',    {name:'Stone',          kind:'material', price:75,  model:{t:'stone'}});
def('clay',     {name:'Clay',           kind:'material', price:100, model:{t:'clay'}});
def('honey',    {name:'Honey Jar',      kind:'material', price:220, model:{t:'honey'}});   // v1.26: from the beehives
// v1.26: boat tickets to a named island. Found now and then: a thank-you from a favor, a rare dig, a gift from a best friend.
export const TICKET_THEMES = { orchard:['Orchard Isle',0xe2483d], bloom:['Bloom Isle',0xf08ab0], frost:['Frost Isle',0x9ad0f0], moonlit:['Moonlit Isle',0x5a4a9a],
  coral:['Coral Atoll',0xf0907a], fossil:['Fossil Bluffs',0xb8a07a], shipwreck:['Shipwreck Cove',0x6a8aa0], castaway:['Castaway Isle',0x7ab04a] };
for (const [th,[nm,c]] of Object.entries(TICKET_THEMES)) def('ticket_'+th, { name:'Ticket to '+nm, kind:'ticket', price:800, stack:5, theme:th, model:{ t:'ticket', c } });
def('iron',     {name:'Iron Nugget',    kind:'material', price:375, model:{t:'iron'}});
def('weed',     {name:'Clump of Weeds', kind:'material', price:10,  model:{t:'weed'}});
def('stump',    {name:'Tree Stump',     kind:'material', price:180, stack:10, model:{t:'stump'}});   // dug up with a shovel; woodworkers turn it into stump furniture
// v1.37 island stories: planks from Bramble's workshop, coral for the reef in Cay Bay (models in reef.js)
def('plank',    {name:'Plank',          kind:'material', price:300, model:{t:'plank'}, desc:'Sawn pine from Bramble\'s workshop. Boats, bridges and big builds need them.'});
def('fitting',  {name:'Iron Fitting',   kind:'material', price:900, model:{t:'fitting'}, desc:'Forged iron hinges and brackets. Big boats need them. Pemberton\'s forge on Hollow Crags makes them from iron.'});
/* ---------- v1.38 story things ----------
   Relics: old things from the sunken land, found on trip islands once Wendell has asked for them. They can't be sold, gifted,
   mailed or traded (so they can't be farmed through friends), but a storage chest holds them fine. */
const relic = (id, name, s, desc) => def(id, { name, kind:'relic', price:0, stack:5, noSell:true, noGift:true, model:{t:'relic', s}, desc });
relic('relic_acorn',     'Heartwood Acorn',    'acorn',     'An acorn as big as a plum, warm in your hand. Something in it is still growing, very slowly.');
relic('relic_leystone',  'Sunken Ley Stone',   'leystone',  'A sea-smoothed stone with a rune that glows when you face the old land.');
relic('relic_frostpine', 'Frostpine Cone',     'frostpine', 'A pine cone covered in frost that never melts. It smells like a forest in January.');
relic('relic_amber',     'Amber Sliver',       'amber',     'A shard of old amber with a fern frond caught inside, from before the island had a name.');
relic('relic_moonsap',   'Moonsap Vial',       'moonsap',   'Silvery sap from a tree that only grows by moonlight. It glows a little brighter at night.');
relic('relic_coralcrown','Living Coral Crown', 'coralcrown','A ring of every coral on the reef, grown together around a pearl. Still alive.');
relic('relic_starglass', 'Starglass Shard',    'starglass', 'A sliver of glass that fell out of the sky. Stars move inside it, even in daylight.');   // v1.41: only rare and legendary isles, and moonlit ones, hold one
def('lampframe', {name:'Lamp Frame',     kind:'material', price:0, stack:1, noSell:true, noGift:true, model:{t:'lampframe'}, desc:'An iron and brass frame for the lighthouse lamp, made at the workshop.'});
def('cutting',   {name:'Coral Cutting',  kind:'coral', price:0, stack:20, noSell:true, noGift:true, model:{t:'cutting'}, desc:'A cutting from a full-grown coral in Cay Bay, for Thistle\'s Reef Hall.'});
def('teacake',   {name:'Honey Tea Cake', kind:'food', price:650, stack:10, model:{t:'teacake'}, desc:'One of Mabel\'s tea cakes, sticky with honey from Hollis\'s hives.'});
/* ---------- v1.39 story things (models in story3.js). story:true keeps them out of every shop pool and island seed pool. ---------- */
def('sailcloth', {name:'Sailcloth',      kind:'material', price:400, buy:1500, stack:10, story:true, model:{t:'sailcloth'}, desc:'Heavy canvas for sails. Fennick sometimes has a bolt on his cart, and old wrecks have it rolled up in their holds.'});
def('millsails', {name:'Windmill Sails', kind:'material', price:0, stack:1, noSell:true, noGift:true, story:true, model:{t:'millsails'}, desc:'Four new sails for the old windmill on Clover Meadow, made at the workshop.'});
def('flour',     {name:'Flour',          kind:'food', price:150, stack:30, story:true, model:{t:'flour'}, desc:'Stone-ground flour from Barley\'s mill on Clover Meadow. Mabel bakes with it.'});
def('bread',     {name:'Country Loaf',   kind:'food', price:260, buy:520, stack:10, story:true, model:{t:'bread'}, desc:'A crusty loaf baked from Barley\'s flour.'});
def('bathsalts', {name:'Herb Bath Salts', kind:'material', price:300, stack:20, story:true, model:{t:'bathsalts'}, desc:'Sprig\'s mix of sea salt, dried flowers and garden herbs, for Tobin\'s bathhouse.'});
def('crowbar',   {name:'Crowbar',        kind:'material', price:0, stack:1, noSell:true, noGift:true, story:true, model:{t:'crowbar'}, desc:'A heavy iron bar from Pemberton\'s forge, for prying open a wreck\'s hold.'});
def('oldlens',   {name:'Old Lens Pieces', kind:'material', price:0, stack:1, noSell:true, noGift:true, story:true, model:{t:'oldlens'}, desc:'Curved pieces of the old keepers\' lighthouse lens, gathered from the lamp room. Marlo can grind a new lens from them.'});
def('porthole',  {name:'Brass Porthole',  kind:'material', price:0, stack:3, noSell:true, noGift:true, story:true, model:{t:'porthole'}, desc:'A green old brass porthole off the Saltwren, washed up on the beach. Marlo wants three for a diving bell.'});
def('shiplantern',{name:'Saltwren Lantern',kind:'material', price:0, stack:1, noSell:true, noGift:true, story:true, model:{t:'shiplantern'}, desc:'The wreck\'s own sea lantern, found in the hold. Marlo can fit a lens into it.'});
def('wrecklens', {name:'Lantern Lens',   kind:'material', price:0, stack:1, noSell:true, noGift:true, story:true, model:{t:'wrecklens'}, desc:'A thick glass lens from Marlo that throws a lantern\'s light a long way through dark water.'});
def('bellframe', {name:'Diving Bell Frame', kind:'material', price:0, stack:1, noSell:true, noGift:true, story:true, model:{t:'bellframe'}, desc:'A stout timber frame from the workshop, to hang Hazel\'s diving bell from.'});
def('chartpiece',{name:'Treasure Chart Piece', kind:'relic', price:0, stack:4, noSell:true, noGift:true, story:true, model:{t:'chartpiece'}, desc:'A torn corner of an old sea chart, inked with a compass rose. Hazel says there are four.'});
/* ---------- v1.41 story things (models in story4.js) ---------- */
def('nookshelves',{name:'Reading Nook Shelves', kind:'material', price:0, stack:1, noSell:true, noGift:true, story:true, model:{t:'nookshelves'}, desc:'Built-in shelves and a window seat from the workshop, for the reading nook at Thistle\'s museum.'});
def('racesign',  {name:'Race Course Sign', kind:'material', price:0, stack:1, noSell:true, noGift:true, story:true, model:{t:'racesign'}, desc:'A painted start-and-finish sign for the island bike race, made at the workshop.'});
def('candyapple',{name:'Candy Apple',    kind:'food', price:120, buy:300, stack:10, story:true, model:{t:'candyapple'}, desc:'A crisp apple in a shell of red sugar, from a festival stall.'});
def('festpie',   {name:'Festival Hand Pie', kind:'food', price:200, buy:480, stack:10, story:true, model:{t:'festpie'}, desc:'A warm little pie with fruit inside, from a festival stall.'});
// v1.131 goods from the business improvements (improve.js): Russet's cider press, the farmhand's crocks and oven
def('cider',     {name:'Cider',          kind:'food', price:400, stack:10, story:true, model:{t:'furn', b:'imp_cider'}, desc:'Pressed by Russet from your own fruit, three pieces to a bottle. The tea room pays more for it.'});
def('agedcider', {name:'Aged Cider',     kind:'food', price:800, stack:10, story:true, model:{t:'furn', b:'imp_agedcider'}, desc:'Cider that rested a week in Russet\'s oak barrels.'});
def('pickles',   {name:'Jar of Pickles', kind:'food', price:450, stack:10, story:true, model:{t:'furn', b:'imp_pickles'}, desc:'Three of your vegetables, pickled in the farmhand\'s crocks.'});
def('farmpie',   {name:'Farm Pie',       kind:'food', price:1200, stack:10, story:true, model:{t:'furn', b:'imp_farmpie'}, desc:'Baked in the farm oven from six of your crops.'});
// Perfect fruit from Russet's sorting table: worth twice the fruit it came from (main.js entryPrice)
for (const f of ['apple','pear','peach','orange','plum','cherry','lemon']) def('perfect_'+f, { name:'Perfect '+f[0].toUpperCase()+f.slice(1), kind:'fruit', perfect:true, of:f, price:200, stack:10, story:true, model:{t:'furn', b:'imp_perfect_'+f}, desc:'Set aside by Russet at his sorting table. Worth twice as much as an ordinary one.' });
export const CORAL_KINDS = ['brain','staghorn','fan','table'];
export const CORAL_NAMES = { brain:'Brain', staghorn:'Staghorn', fan:'Sea Fan', table:'Table' };
for (const k of CORAL_KINDS){
  def('frag_'+k,    { name:`${CORAL_NAMES[k]} Coral Fragment`, kind:'coral', price:40, model:{t:'coralfrag', k}, desc:'A broken piece of coral, washed up on the beach. Pretty, but brittle. Worth a few clams.' });
  def('starter_'+k, { name:`${CORAL_NAMES[k]} Coral Starter`,  kind:'coral', price:150, stack:20, model:{t:'coralstarter', k}, desc:'A young coral on a little clay plug, ready to go back to the reef. Row out to the cays and drop it on the old rubble.' }); }

/* ---------- Beach finds ---------- */
def('scallop',   {name:'Scallop',      kind:'shell', price:60,  rarity:5,   model:{t:'shell', s:'scallop', c:0xf5b9a0}});
def('cowrie',    {name:'Cowrie',       kind:'shell', price:40,  rarity:6,   model:{t:'shell', s:'cowrie', c:0xf3e2c4}});
def('conch',     {name:'Spiral Conch', kind:'shell', price:180, rarity:2.5, model:{t:'shell', s:'conch', c:0xf2c6a8}});
def('sanddollar',{name:'Sand Dollar',  kind:'shell', price:120, rarity:3,   model:{t:'shell', s:'disc', c:0xe9dcc0}});
def('starfish',  {name:'Starfish',     kind:'shell', price:150, rarity:3,   model:{t:'shell', s:'star', c:0xf08a5a}});
def('coral',     {name:'Pink Coral',   kind:'shell', price:500, rarity:1,   model:{t:'shell', s:'coral', c:0xf27a9a}});
def('seaglass',  {name:'Sea Glass',    kind:'shell', price:220, rarity:2,   model:{t:'shell', s:'glass', c:0x7ad8b0}});
def('pearl',     {name:'Pearl Oyster', kind:'shell', price:1200,rarity:0.4, model:{t:'shell', s:'pearl', c:0x9aa3ad}});

/* ---------- Fossils (dig cracks with a shovel) ---------- */
def('ammonite', {name:'Spiral Ammonite',   kind:'fossil', price:700,  rarity:4, model:{t:'fossil', s:'spiral'}});
def('trilobite',{name:'Tiny Trilobite',    kind:'fossil', price:600,  rarity:4, model:{t:'fossil', s:'bug'}});
def('fern',     {name:'Fern Imprint',      kind:'fossil', price:550,  rarity:5, model:{t:'fossil', s:'leaf'}});
def('sharktooth',{name:'Shark Tooth',      kind:'fossil', price:900,  rarity:3, model:{t:'fossil', s:'tooth'}});
def('amber',    {name:'Amber Drop',        kind:'fossil', price:1200, rarity:2, model:{t:'fossil', s:'amber'}});
def('urchin',   {name:'Sea Urchin Fossil', kind:'fossil', price:650,  rarity:4, model:{t:'fossil', s:'urchin'}});
def('claw',     {name:'Raptor Claw',       kind:'fossil', price:1500, rarity:1.5, model:{t:'fossil', s:'claw'}});
def('sealily',  {name:'Sea Lily Fossil',   kind:'fossil', price:800,  rarity:3, model:{t:'fossil', s:'lily'}});
def('wingfossil',{name:'Dragonfly Wing Fossil',kind:'fossil',price:1100,rarity:2, model:{t:'fossil', s:'wing'}});
def('tusk',     {name:'Mammoth Tusk',      kind:'fossil', price:1800, rarity:1, model:{t:'fossil', s:'tusk'}});
def('dinoegg',  {name:'Dino Egg',          kind:'fossil', price:2500, rarity:0.6, model:{t:'fossil', s:'egg'}});
/* v1.65 wave 2: 69 more fossils (each has its own model in fossils2.js). Kept at rarity 1.5 or more so they share the
   ordinary dig odds; the Very rare and Legendary slots stay with the Mammoth Tusk and the Dino Egg. */
def('orthocone',    {name:'Straight Shell',          kind:'fossil', price:420,  rarity:5, model:{t:'fossil', s:'orthocone'}});
def('belemnite',    {name:'Belemnite',               kind:'fossil', price:380,  rarity:5, model:{t:'fossil', s:'belemnite'}});
def('brachiopod',   {name:'Lamp Shell',              kind:'fossil', price:340,  rarity:5, model:{t:'fossil', s:'brachiopod'}});
def('fossilscallop',{name:'Stone Scallop',           kind:'fossil', price:360,  rarity:5, model:{t:'fossil', s:'fossilscallop'}});
def('gryphaea',     {name:'Devil\'s Toenail',        kind:'fossil', price:400,  rarity:5, model:{t:'fossil', s:'gryphaea'}});
def('turritella',   {name:'Turret Snail',            kind:'fossil', price:380,  rarity:5, model:{t:'fossil', s:'turritella'}});
def('moonsnail',    {name:'Moon Snail',              kind:'fossil', price:420,  rarity:5, model:{t:'fossil', s:'moonsnail'}});
def('horncoral',    {name:'Horn Coral',              kind:'fossil', price:400,  rarity:5, model:{t:'fossil', s:'horncoral'}});
def('chaincoral',   {name:'Chain Coral',             kind:'fossil', price:450,  rarity:5, model:{t:'fossil', s:'chaincoral'}});
def('honeycomb',    {name:'Honeycomb Coral',         kind:'fossil', price:450,  rarity:5, model:{t:'fossil', s:'honeycomb'}});
def('graptolite',   {name:'Graptolite',              kind:'fossil', price:480,  rarity:5, model:{t:'fossil', s:'graptolite'}});
def('ginkgo',       {name:'Ginkgo Leaf',             kind:'fossil', price:450,  rarity:5, model:{t:'fossil', s:'ginkgo'}});
def('horsetail',    {name:'Horsetail Stem',          kind:'fossil', price:380,  rarity:5, model:{t:'fossil', s:'horsetail'}});
def('scalebark',    {name:'Scale Tree Bark',         kind:'fossil', price:420,  rarity:5, model:{t:'fossil', s:'scalebark'}});
def('petrifiedwood',{name:'Petrified Wood',          kind:'fossil', price:500,  rarity:5, model:{t:'fossil', s:'petrifiedwood'}});
def('mapleleaf',    {name:'Maple Leaf Print',        kind:'fossil', price:460,  rarity:5, model:{t:'fossil', s:'mapleleaf'}});
def('herring',      {name:'Stone Herring',           kind:'fossil', price:520,  rarity:5, model:{t:'fossil', s:'herring'}});
def('sharkvert',    {name:'Shark Vertebrae',         kind:'fossil', price:480,  rarity:5, model:{t:'fossil', s:'sharkvert'}});
def('coprolite',    {name:'Coprolite',               kind:'fossil', price:300,  rarity:5, model:{t:'fossil', s:'coprolite'}});
def('ripplerock',   {name:'Ripple Rock',             kind:'fossil', price:320,  rarity:5, model:{t:'fossil', s:'ripplerock'}});
def('stromatolite', {name:'Stromatolite',            kind:'fossil', price:400,  rarity:5, model:{t:'fossil', s:'stromatolite'}});
def('dinorib',      {name:'Dino Rib',                kind:'fossil', price:550,  rarity:5, model:{t:'fossil', s:'dinorib'}});
def('nautilus',     {name:'Chambered Nautilus',      kind:'fossil', price:750,  rarity:4, model:{t:'fossil', s:'nautilus'}});
def('hookammonite', {name:'Hook Ammonite',           kind:'fossil', price:800,  rarity:4, model:{t:'fossil', s:'hookammonite'}});
def('brittlestar',  {name:'Brittle Star',            kind:'fossil', price:700,  rarity:4, model:{t:'fossil', s:'brittlestar'}});
def('blastoid',     {name:'Stone Bud',               kind:'fossil', price:650,  rarity:4, model:{t:'fossil', s:'blastoid'}});
def('vasesponge',   {name:'Vase Sponge',             kind:'fossil', price:650,  rarity:4, model:{t:'fossil', s:'vasesponge'}});
def('cycadcone',    {name:'Cycad Cone',              kind:'fossil', price:700,  rarity:4, model:{t:'fossil', s:'cycadcone'}});
def('palmfrond',    {name:'Palm Frond',              kind:'fossil', price:750,  rarity:4, model:{t:'fossil', s:'palmfrond'}});
def('fossilshrimp', {name:'Stone Shrimp',            kind:'fossil', price:800,  rarity:4, model:{t:'fossil', s:'fossilshrimp'}});
def('stonecrab',    {name:'Crab in a Nodule',        kind:'fossil', price:850,  rarity:4, model:{t:'fossil', s:'stonecrab'}});
def('rolledtrilo',  {name:'Rolled Trilobite',        kind:'fossil', price:750,  rarity:4, model:{t:'fossil', s:'rolledtrilo'}});
def('fossilflower', {name:'Stone Flower',            kind:'fossil', price:900,  rarity:4, model:{t:'fossil', s:'fossilflower'}});
def('roachfossil',  {name:'Ancient Roach',           kind:'fossil', price:700,  rarity:4, model:{t:'fossil', s:'roachfossil'}});
def('neckvertebra', {name:'Long Neck Bone',          kind:'fossil', price:850,  rarity:4, model:{t:'fossil', s:'neckvertebra'}});
def('dinoprint',    {name:'Three Toe Track',         kind:'fossil', price:900,  rarity:4, model:{t:'fossil', s:'dinoprint'}});
def('fossilfrog',   {name:'Stone Frog',              kind:'fossil', price:800,  rarity:4, model:{t:'fossil', s:'fossilfrog'}});
def('jellyfish',    {name:'Jellyfish Print',         kind:'fossil', price:1100, rarity:3, model:{t:'fossil', s:'jellyfish'}});
def('lacecoral',    {name:'Lace Coral',              kind:'fossil', price:950,  rarity:3, model:{t:'fossil', s:'lacecoral'}});
def('eurypterid',   {name:'Sea Scorpion',            kind:'fossil', price:1200, rarity:3, model:{t:'fossil', s:'eurypterid'}});
def('spinytrilo',   {name:'Thorny Trilobite',        kind:'fossil', price:1100, rarity:3, model:{t:'fossil', s:'spinytrilo'}});
def('raytooth',     {name:'Ray Tooth Plate',         kind:'fossil', price:950,  rarity:3, model:{t:'fossil', s:'raytooth'}});
def('seaturtle',    {name:'Stone Sea Turtle',        kind:'fossil', price:1300, rarity:3, model:{t:'fossil', s:'seaturtle'}});
def('fossilspider', {name:'Stone Spider',            kind:'fossil', price:1100, rarity:3, model:{t:'fossil', s:'fossilspider'}});
def('fossilsnake',  {name:'Stone Snake',             kind:'fossil', price:1200, rarity:3, model:{t:'fossil', s:'fossilsnake'}});
def('fossilfeather',{name:'Fossil Feather',          kind:'fossil', price:1300, rarity:3, model:{t:'fossil', s:'fossilfeather'}});
def('mammothmolar', {name:'Mammoth Molar',           kind:'fossil', price:1100, rarity:3, model:{t:'fossil', s:'mammothmolar'}});
def('glyptodon',    {name:'Glyptodon Shell',         kind:'fossil', price:1400, rarity:3, model:{t:'fossil', s:'glyptodon'}});
def('stegoplate',   {name:'Stego Plate',             kind:'fossil', price:1500, rarity:3, model:{t:'fossil', s:'stegoplate'}});
def('clubtail',     {name:'Tail Club',               kind:'fossil', price:1500, rarity:3, model:{t:'fossil', s:'clubtail'}});
def('sailspine',    {name:'Sail Spines',             kind:'fossil', price:1400, rarity:3, model:{t:'fossil', s:'sailspine'}});
def('plesioflipper',{name:'Long Neck Flipper',       kind:'fossil', price:1300, rarity:3, model:{t:'fossil', s:'plesioflipper'}});
def('armorfish',    {name:'Armored Fish Head',       kind:'fossil', price:1400, rarity:3, model:{t:'fossil', s:'armorfish'}});
def('opalclam',     {name:'Opal Clam',               kind:'fossil', price:1800, rarity:2, model:{t:'fossil', s:'opalclam'}});
def('amberbee',     {name:'Bee in Amber',            kind:'fossil', price:1800, rarity:2, model:{t:'fossil', s:'amberbee'}});
def('amberlizard',  {name:'Lizard in Amber',         kind:'fossil', price:2400, rarity:2, model:{t:'fossil', s:'amberlizard'}});
def('arthropleura', {name:'Coal Age Millipede',      kind:'fossil', price:2000, rarity:2, model:{t:'fossil', s:'arthropleura'}});
def('ichthyosaur',  {name:'Fish Lizard',             kind:'fossil', price:2200, rarity:2, model:{t:'fossil', s:'ichthyosaur'}});
def('mosasaurjaw',  {name:'Mosasaur Jaw',            kind:'fossil', price:2200, rarity:2, model:{t:'fossil', s:'mosasaurjaw'}});
def('domeskull',    {name:'Dome Head Skull',         kind:'fossil', price:1800, rarity:2, model:{t:'fossil', s:'domeskull'}});
def('duckbillskull',{name:'Crested Duckbill Skull',  kind:'fossil', price:2200, rarity:2, model:{t:'fossil', s:'duckbillskull'}});
def('pteroskull',   {name:'Pterosaur Skull',         kind:'fossil', price:2400, rarity:2, model:{t:'fossil', s:'pteroskull'}});
def('femur',        {name:'Giant Thigh Bone',        kind:'fossil', price:2000, rarity:2, model:{t:'fossil', s:'femur'}});
def('dawnhorse',    {name:'Dawn Horse',              kind:'fossil', price:2200, rarity:2, model:{t:'fossil', s:'dawnhorse'}});
def('cavebear',     {name:'Cave Bear Skull',         kind:'fossil', price:2000, rarity:2, model:{t:'fossil', s:'cavebear'}});
def('sabertooth',   {name:'Saber Cat Skull',         kind:'fossil', price:2600, rarity:2, model:{t:'fossil', s:'sabertooth'}});
def('trexskull',    {name:'Tyrant Skull',            kind:'fossil', price:4000, rarity:1.5, model:{t:'fossil', s:'trexskull'}});
def('trikeskull',   {name:'Three Horn Skull',        kind:'fossil', price:3500, rarity:1.5, model:{t:'fossil', s:'trikeskull'}});
def('firstbird',    {name:'First Bird',              kind:'fossil', price:3600, rarity:1.5, model:{t:'fossil', s:'firstbird'}});

/* ---------- Fish ----------
   where: sea | river | pond.  size: S M L XL (shadow).  hours [start,end) wrap past midnight.
   len: [min,max] cm.  k: weight factor (grams = k * cm^3).  m: model shape. */
const fish = (id, name, price, where, size, months, hours, rarity, len, k, m) =>
  def(id, { name, kind:'fish', price, where, size, months, hours, rarity, len, k, stack:1, model:Object.assign({t:'fish'}, m) });
// Sea
fish('minnow','Sand Minnow',120,'sea','S',ALL,null,6,[5,12],0.011,{c:0xb9c4c9,c2:0xe8eef0,l:0.7});
fish('silverbream','Silver Bream',220,'sea','M',ALL,null,5,[18,40],0.014,{c:0x9fb4c8,c2:0xeef4f8,l:0.9});
fish('sardine','Moon Sardine',260,'sea','S',ALL,[19,5],4,[12,24],0.009,{c:0x9fb2d8,c2:0xf4f6ff,l:0.75});
fish('coraldart','Coral Dart',300,'sea','S',range(4,10),[9,17],4,[8,16],0.012,{c:0xf2894a,c2:0xffffff,l:0.7});
fish('mackerel','Harbor Mackerel',400,'sea','M',range(6,11),null,4,[25,45],0.011,{c:0x3f7f8a,c2:0xcfe6e0,l:1.0});
fish('flounder','Sand Flounder',450,'sea','M',ALL,null,3.5,[20,50],0.012,{c:0xb8a27a,c2:0xe8dcc0,l:0.9,s:'flat'});
fish('snapper','Amber Snapper',500,'sea','M',range(9,12),null,3,[30,70],0.015,{c:0xd9663f,c2:0xffd2a8,l:1.0});
fish('puffer','Puffer Plum',650,'sea','S',[7,8,9],null,2,[10,25],0.03,{c:0xd8c25a,c2:0xfff3c0,l:0.6,s:'puff'});
fish('eel','Ribbon Eel',900,'sea','L',range(5,10),[16,9],2,[60,140],0.0015,{c:0x5c6b3f,c2:0xb8c27a,l:1.6,s:'eel'});
fish('cod','Frost Cod',700,'sea','L',[11,12,1,2,3],null,3,[40,90],0.012,{c:0x8aa0ae,c2:0xe6eef2,l:1.2});
fish('squid','Glass Squid',800,'sea','M',[11,12,1,2,3,4],[18,6],2,[15,40],0.01,{c:0xe8d8f0,c2:0xffffff,l:0.9,s:'squid'});
fish('octopus','Reef Octopus',1100,'sea','M',ALL,[17,7],1.6,[30,90],0.012,{c:0xd8604a,c2:0xf0a090,l:0.9,s:'octo'});
fish('lanternfish','Lantern Fish',1300,'sea','S',ALL,[20,4],1.3,[6,15],0.01,{c:0x3a3f6a,c2:0xffe08a,l:0.7,glow:true});
fish('seahorse','Seahorse',1100,'sea','S',range(4,11),null,1.2,[8,20],0.004,{c:0xf0b040,c2:0xffe0a0,l:0.6,s:'horse'});
fish('barrel','Old Barrelfish',1500,'sea','XL',ALL,[16,8],1,[80,160],0.013,{c:0x6b5a4a,c2:0xc9b49a,l:1.6});
fish('ray','Dawn Ray',2500,'sea','XL',range(4,11),[4,9],0.6,[80,200],0.006,{c:0x7a8fb0,c2:0xf0d8c8,l:1.4,s:'ray'});
fish('sunfish','Ocean Sunfish',4000,'sea','XL',[7,8,9],[9,16],0.4,[100,250],0.03,{c:0x9aa8b4,c2:0xdfe6ec,l:1.4,s:'sun'});
fish('shark','Tide Shark',8000,'sea','XL',[6,7,8,9],[16,4],0.25,[150,350],0.006,{c:0x6a7a8a,c2:0xe8eef2,l:1.8,s:'shark'});
// v1.37 Cay Bay: reef fish that only live in the bay once its reef grows back. Each coral kind brings two species.
// Worth about double a sea fish of the same rarity, as a reward for the long job of restoring the reef.
fish('wrasse','Sunset Wrasse',650,'bay','S',ALL,null,5.5,[10,25],0.012,{c:0xf0703f,c2:0xffd25a,l:0.8});
fish('goby','Lantern Goby',550,'bay','S',ALL,null,6,[4,9],0.014,{c:0xf2dc5a,c2:0xfff4d0,l:0.55});
fish('blenny','Fan Blenny',600,'bay','S',ALL,null,5,[6,12],0.012,{c:0x6a4ad0,c2:0xf2c040,l:0.6});
fish('bannerfin','Bannerfin',1800,'bay','M',ALL,[6,20],3.5,[15,25],0.02,{c:0xf6f2e2,c2:0xf6dc50,l:0.9});
fish('velvetray','Velvet Ray',2000,'bay','L',ALL,null,3,[50,110],0.006,{c:0x34385a,c2:0xf0f0f8,l:1.3,s:'ray'});
fish('parrotfish','Reef Parrotfish',2200,'bay','M',ALL,[5,19],3,[30,60],0.016,{c:0x2fbca0,c2:0xf47ab8,l:1.0});
fish('grouper','Coral Grouper',6000,'bay','L',ALL,null,1.6,[50,100],0.018,{c:0xd8463a,c2:0xf2a070,l:1.3});
fish('goldseahorse','Gilded Seahorse',30000,'bay','S',ALL,null,0.9,[8,18],0.004,{c:0xf8c830,c2:0xfff0a0,l:0.6,s:'horse'});
export const CORAL_FISH = { brain:['wrasse','grouper'], staghorn:['goby','bannerfin'], fan:['blenny','velvetray'], table:['parrotfish','goldseahorse'] };
// v1.38 night-only bay fish: they come out once the lighthouse on Lantern Bluff is lit again and the reef is Schooling or better
fish('cardinal','Moonlight Cardinalfish',900,'bay','S',ALL,[19,5],4,[6,12],0.012,{c:0xe8503a,c2:0xffc8a8,l:0.6});
fish('flashlight','Flashlight Fish',4200,'bay','S',ALL,[20,4],1.4,[8,14],0.01,{c:0x1a1e2e,c2:0x4a5068,l:0.65});
export const NIGHT_BAY = ['cardinal','flashlight'];
// River
fish('dace','River Dace',140,'river','S',ALL,null,6,[8,18],0.011,{c:0xa8b4a0,c2:0xeef0e0,l:0.7});
fish('loach','Pebble Loach',200,'river','S',ALL,null,5,[8,16],0.007,{c:0x9a8a6a,c2:0xd8ccb0,l:0.8,s:'eel'});
fish('carp','Copper Carp',300,'river','L',ALL,null,4.5,[30,70],0.016,{c:0xb8803a,c2:0xf0d8a0,l:1.1});
fish('smelt','Sweet Smelt',350,'river','S',[3,4,5],null,4,[10,20],0.008,{c:0xc8d8d0,c2:0xffffff,l:0.75});
fish('trout','Speckled Trout',450,'river','M',range(3,11),[4,19],3.5,[20,55],0.012,{c:0x7a9a6a,c2:0xf0c8b0,l:1.0});
fish('darter','Rainbow Darter',600,'river','S',range(4,9),[9,16],2.5,[5,9],0.01,{c:0x4a8ad8,c2:0xf08a4a,l:0.6});
fish('catfish','Willow Catfish',800,'river','L',ALL,[16,9],2.5,[40,100],0.011,{c:0x5a5a4a,c2:0xb8b090,l:1.3,s:'cat'});
fish('salmon','Salmon Runner',900,'river','L',[9,10,11],null,2.5,[50,90],0.012,{c:0xc86a5a,c2:0xf8c0a8,l:1.2});
fish('pike','River Pike',1800,'river','L',[9,10,11,12,1,2],null,1.2,[50,120],0.009,{c:0x6a8a4a,c2:0xd8e0b0,l:1.5});
fish('char','Golden Char',3000,'river','M',[10,11,12,1,2,3],[4,8],0.6,[30,60],0.012,{c:0xe0b040,c2:0xfff0b0,l:1.0});
// Pond
fish('tadpole','Tadpole',100,'pond','S',[3,4,5,6,7],null,5,[2,5],0.05,{c:0x3a3a2a,c2:0x6a6a4a,l:0.4,s:'tad'});
fish('bluegill','Bluegill',200,'pond','S',ALL,[9,16],5,[10,22],0.02,{c:0x5a86b8,c2:0xd8e4a0,l:0.8});
fish('crayfish','Crayfish',220,'pond','S',range(4,9),null,4,[6,14],0.03,{c:0xc0402a,c2:0xe8805a,l:0.6,s:'cray'});
fish('killifish','Pond Killifish',260,'pond','S',ALL,null,4,[3,6],0.012,{c:0xd8a04a,c2:0xf8e0a0,l:0.5});
fish('goldfish','Lily Goldfish',1300,'pond','S',ALL,null,1.5,[5,15],0.02,{c:0xf08a20,c2:0xffd080,l:0.6});
fish('turtle','Mud Turtle',1200,'pond','M',range(5,10),[6,18],1.5,[15,30],0.09,{c:0x5a6a3a,c2:0xa8a070,l:0.8,s:'turtle'});
fish('mooncarp','Moon Carp',1600,'pond','M',ALL,[19,5],1.5,[30,60],0.016,{c:0xd8dcf0,c2:0xffffff,l:1.0});
fish('koi','Pond Koi',4000,'pond','M',ALL,null,0.5,[30,70],0.016,{c:0xffffff,c2:0xe8502a,l:1.1,s:'koi'});

/* ---------- Bugs ----------
   where: air (flies around) | flower (sits on flowers) | trunk (on tree trunks) | ground | beach | pond.
   len in mm. weather:'rain' = only when raining. */
const bug = (id, name, price, where, months, hours, rarity, len, k, m, weather) =>
  def(id, { name, kind:'bug', price, where, months, hours, rarity, len, k, weather, stack:1, model:Object.assign({t:'bug'}, m) });
bug('moth','Meadow Moth',120,'air',range(3,11),[19,4],5,[25,40],0.00004,{c:0xeae4d4,c2:0xc9bfa8,w:'moth'});
bug('sunwing','Sunwing Butterfly',160,'air',range(3,9),[7,17],5,[40,60],0.00002,{c:0xffe066,c2:0x3a3a3a,w:'fly'});
bug('ember','Ember Butterfly',220,'air',[9,10,11],[7,17],5,[40,60],0.00002,{c:0xf08a3c,c2:0x5a2a1a,w:'fly'});
bug('bluebell','Bluebell Butterfly',260,'air',[4,5,6],[8,16],3,[35,50],0.00002,{c:0x6fa8ff,c2:0x223355,w:'fly'});
bug('peacock','Peacock Butterfly',450,'air',[3,4,5,6],[8,17],2.5,[50,60],0.00002,{c:0xb83a3a,c2:0x4a6ad8,w:'fly'});
bug('swallowtail','Emerald Swallowtail',900,'air',[6,7,8],[8,16],1.5,[70,100],0.00002,{c:0x2ab070,c2:0x1a2a2a,w:'fly'});
bug('wanderer','Wanderer Butterfly',700,'air',[9,10,11],[8,16],2,[80,100],0.00002,{c:0xf09020,c2:0x2a1a10,w:'fly'});
bug('leafdancer','Leaf Dancer',300,'air',[10,11,12],[9,17],3,[30,45],0.00003,{c:0xc98a3c,c2:0x7a4a1a,w:'fly'});
bug('dragonfly','Dusk Dragonfly',280,'air',range(5,10),[15,20],3,[50,70],0.00003,{c:0x4fb0a0,c2:0xd8f0ff,w:'dragon'});
bug('damselfly','Ribbon Damselfly',350,'air',range(5,9),[8,17],3,[30,45],0.00002,{c:0x3a7ad8,c2:0xd8f0ff,w:'dragon'});
bug('snowmoth','Snowflake Moth',350,'air',[12,1,2],[16,23],4,[20,35],0.00004,{c:0xffffff,c2:0xbfd8ff,w:'moth'});
bug('frostmoth','Frost Moth',500,'air',[11,12,1,2],[18,6],3,[20,30],0.00004,{c:0xd8e8f8,c2:0x8aa8c8,w:'moth'});
bug('rainwing','Rainwing',500,'air',range(3,11),null,3,[40,55],0.00002,{c:0x5fc0d8,c2:0x204050,w:'fly'},'rain');
bug('starmoth','Star Moth',1200,'air',ALL,[22,4],1.2,[40,60],0.00004,{c:0x2a2f5a,c2:0xffe9a0,w:'moth',glow:true});
bug('glowbug','Glowbug',400,'air',[6,7,8],[19,4],3,[10,18],0.0001,{c:0x4a4a2a,c2:0xd8ff6a,w:'beetle',glow:true});
bug('lunamoth','Luna Moth',1800,'air',range(4,8),[21,3],0.8,[80,110],0.00003,{c:0xb8f0c0,c2:0xe8ffe8,w:'moth'});
bug('owlmoth','Great Owl Moth',2600,'air',range(6,9),[20,4],0.6,[120,160],0.00003,{c:0x8a6a4a,c2:0xe8d8b0,w:'moth'});
bug('bee','Honeybee',200,'flower',range(3,10),[8,17],4,[12,16],0.00008,{c:0xf0c030,c2:0x2a2010,w:'bee'});
bug('bumblebee','Bumblebee',300,'flower',range(4,9),[8,17],3,[15,25],0.0001,{c:0xf8d040,c2:0x1a1a1a,w:'bee',fat:true});
bug('ladybug','Ladybug',200,'flower',[3,4,5,6,10,11],[8,17],4,[5,9],0.0002,{c:0xe0302a,c2:0x1a1a1a,w:'lady'});
bug('mantis','Garden Mantis',450,'flower',range(3,11),[8,17],2.5,[60,90],0.00003,{c:0x7ac04a,c2:0xb8e080,w:'mantis'});
bug('orchidmantis','Orchid Mantis',2400,'flower',range(6,10),[8,17],0.6,[25,60],0.00003,{c:0xf8d0e8,c2:0xffffff,w:'mantis'});
bug('cicada','Song Cicada',300,'trunk',[7,8],[8,17],4,[30,45],0.00008,{c:0x5a6a3a,c2:0xd0e0d8,w:'cicada'});
bug('barkbeetle','Bark Beetle',150,'trunk',ALL,null,4,[5,12],0.0002,{c:0x4a3020,c2:0x6a4a30,w:'beetle'});
bug('treecricket','Tree Cricket',300,'trunk',range(8,11),[17,5],4,[12,20],0.0001,{c:0x9ac06a,c2:0xd8f0a0,w:'hopper'});
bug('walkingstick','Walking Stick',600,'trunk',range(7,11),[4,19],2,[70,120],0.00002,{c:0x8a7a4a,c2:0xa89a6a,w:'stick'});
bug('stag','Stag Beetle',2000,'trunk',[6,7,8],[19,4],0.8,[40,80],0.0001,{c:0x3a2a1a,c2:0x6a4a2a,w:'stag'});
bug('rhino','Rhino Beetle',1500,'trunk',range(6,9),[19,4],1,[50,80],0.0001,{c:0x2a1a10,c2:0x5a3a20,w:'rhino'});
bug('grasshopper','Grasshopper',160,'ground',range(7,11),[8,17],5,[30,55],0.00005,{c:0x7ab040,c2:0xb8d880,w:'hopper'});
bug('cricket','Field Cricket',130,'ground',[9,10,11],[17,6],5,[15,25],0.00006,{c:0x2a2018,c2:0x4a3a28,w:'hopper'});
bug('pillbug','Pill Bug',250,'ground',ALL,[17,8],3.5,[8,15],0.0003,{c:0x6a6a70,c2:0x8a8a90,w:'pill'});
bug('snail','Garden Snail',250,'ground',range(3,12),null,4,[20,35],0.0004,{c:0xc8a070,c2:0xb8b0a0,w:'snail'},'rain');
bug('fiddler','Fiddler Crab',300,'beach',range(4,10),[8,18],4,[15,30],0.0004,{c:0xe0602a,c2:0xf0d0a0,w:'crab'});
bug('hermit','Hermit Crab',1000,'beach',ALL,[19,8],2,[20,40],0.0004,{c:0xe08a6a,c2:0xf2c6a8,w:'hermit'});
bug('sandhopper','Sand Hopper',220,'beach',ALL,[18,6],4,[10,20],0.00008,{c:0xd8c8a0,c2:0xb8a880,w:'hopper'});
bug('skater','Pond Skater',140,'pond',range(5,9),[8,19],4,[10,16],0.00002,{c:0x3a3a3a,c2:0x6a6a6a,w:'skater'});
// v1.39 glade bugs: they only come out at night in Lumi's firefly glade, and only when it's dark, still and in bloom enough for them (main.js gladeStage)
bug('gladefly','Glade Firefly',600,'glade',range(4,10),[19,4],4,[10,16],0.0001,{c:0x3a3a20,c2:0xc8ff6a,w:'beetle',glow:true});
bug('bluespark','Blue Spark',1400,'glade',range(4,10),[20,3],2.5,[8,14],0.0001,{c:0x22284a,c2:0x7ad8ff,w:'beetle',glow:true});
bug('mossglow','Moss Glowmoth',2400,'glade',range(3,11),[20,4],1.6,[30,50],0.00004,{c:0x4a6a3a,c2:0xb8ffa0,w:'moth',glow:true});
bug('starlantern','Starlantern Beetle',5200,'glade',range(5,9),[21,3],0.6,[20,36],0.0001,{c:0x2a1a3a,c2:0xffe9a0,w:'beetle',glow:true});
// v1.41 Starfall Isle bugs: they live only on the floating isle above Hollow Crags, where it is always night (main.js skyBugOK)
bug('stardrifter','Sky Drifter',1800,'starfall',ALL,null,3,[30,48],0.0001,{c:0x2a2a5a,c2:0xd8e4ff,w:'moth',glow:true});
bug('cometbeetle','Comet Beetle',3600,'starfall',ALL,null,1.6,[18,30],0.0001,{c:0x1a1a3a,c2:0x9ad8ff,w:'beetle',glow:true});
bug('nebulamoth','Nebula Moth',7200,'starfall',ALL,null,0.5,[60,90],0.00004,{c:0x5a3a8a,c2:0xf0a8ff,w:'moth',glow:true});

/* ---------- v1.52 wave 1: 54 more fish and 57 more bugs ----------
   Every one has its own model (critters2.js, picked by model.x). New places they can live:
   where:'isle' with isle:<kind> (water:'sea' for fish, move:<air|flower|trunk|ground|beach|pond> for bugs) = only on or around that isle.
   where:'trip' with trip:[themes] (water:<sea|river|pond|any> or move) = only on those trip islands.
   Bay fish with reef:N only show once the Cay Bay reef has reached stage N (they are not coral fish, so Reef Hall doesn't wait for them). */
export const ISLE_NAMES = { meadow:'Clover Meadow', pines:'Old Pinewood', dunes:'Sandpiper Dunes', bluff:'Lantern Bluff', crags:'Hollow Crags', starfall:'Starfall Isle' };
const TRIP_NAMES = { frost:'Frost Isle', moonlit:'Moonlit Isle', castaway:'Castaway Isle', coral:'Coral Atoll', fossil:'Fossil Bluffs', shipwreck:'Shipwreck Cove', bloom:'Bloom Isle', orchard:'Orchard Isle' };
const WHERE_TEXT = { bay:'Cay Bay', sea:'Sea', river:'River', pond:'Pond', air:'Flying', flower:'On flowers', trunk:'On tree trunks', ground:'On the ground', beach:'On the beach', glade:'In Lumi\'s glade', starfall:'On Starfall Isle' };
const MOVE_TEXT = { air:'flying', flower:'on flowers', trunk:'on tree trunks', ground:'on the ground', beach:'on the beach', pond:'by the water' };
export function whereText(it){
  if (!it) return '';
  if (it.where==='isle'){ const n=ISLE_NAMES[it.isle]||'an isle'; return it.kind==='fish' ? 'Sea off '+n : n+', '+(MOVE_TEXT[it.move]||'around'); }
  if (it.where==='trip'){ const n=(it.trip||[]).map(t=>TRIP_NAMES[t]||t).join(' or ')+' trips'; return it.kind==='fish' ? n+' ('+({ sea:'sea', river:'river', pond:'pond' }[it.water]||'any water')+')' : n+', '+(MOVE_TEXT[it.move]||'around'); }
  if (it.where==='bay' && it.reef) return 'Cay Bay, once the reef is back';
  return WHERE_TEXT[it.where]||it.where; }
const isleFish = (isle, f) => Object.assign(f, { isle, water:'sea' });
const tripFish = (trip, water, f) => Object.assign(f, { trip, water });
const reefFish = (reef, f) => Object.assign(f, { reef });
const isleBug = (isle, move, b) => Object.assign(b, { isle, move });
const tripBug = (trip, move, b) => Object.assign(b, { trip, move });
const X = (c, c2, l, o={}) => Object.assign({ x:1, c, c2, l }, o);
// Sea
fish('needlefish','Needlefish',180,'sea','S',range(5,10),[6,18],5,[30,60],0.002,X(0x5a92b0,0xeaf4f8,1.0));
fish('gardeneel','Garden Eel',260,'sea','S',range(4,10),[7,18],4.5,[30,50],0.002,X(0xf0e6d0,0xe8dcc0,0.7));
fish('sole','Fringed Sole',300,'sea','M',ALL,null,4,[20,40],0.011,X(0x8a7556,0xf2ead8,0.9));
fish('flyingfish','Glider Fish',340,'sea','S',range(5,9),[8,18],4,[18,30],0.01,X(0x2f5f9a,0xe2ecf6,0.8));
fish('butterflyfish','Eyespot Butterflyfish',380,'sea','S',range(5,10),[7,17],4,[10,18],0.02,X(0xf6d24a,0xffffff,0.7));
fish('searobin','Sea Robin',450,'sea','M',range(3,8),null,3.2,[20,40],0.012,X(0xb8543a,0xf6dcc8,0.9));
fish('boxfish','Yellow Boxfish',600,'sea','S',range(5,10),[8,17],2.2,[8,18],0.04,X(0xf2cf28,0x2a2a2a,0.6));
fish('cuttlefish','Cuttlefish',750,'sea','M',ALL,[6,20],2.4,[15,40],0.02,X(0xa8806a,0xf0e2d6,0.9));
fish('lionfish','Ruffle Lionfish',1100,'sea','M',range(6,11),[16,6],1.6,[20,38],0.015,X(0xc8442e,0xfff2e6,0.9));
fish('mantisshrimp','Peacock Mantis Shrimp',1200,'sea','S',range(4,10),[7,17],1.2,[8,18],0.03,X(0x2fae7a,0xf0603a,0.6));
fish('angler','Deep Angler',1400,'sea','M',[11,12,1,2,3],[20,4],0.9,[20,50],0.03,X(0x3a2e2a,0x6a5048,0.8));
fish('swordfish','Broadbill Swordfish',2800,'sea','XL',range(6,9),[5,18],0.8,[150,300],0.007,X(0x2c4a6a,0xe6ecf2,1.7));
fish('frilledshark','Frilled Shark',2600,'sea','L',[12,1,2,3],[20,5],0.85,[100,200],0.004,X(0x5a4a44,0x8a786e,1.5));
fish('oarfish','Ribbon Oarfish',5000,'sea','XL',[12,1,2],[21,4],0.35,[300,600],0.0008,X(0xd8dee6,0xe8384a,1.9));
fish('hammerhead','Hammerhead',6500,'sea','XL',range(7,10),[17,5],0.3,[200,400],0.006,X(0x6e7c86,0xeef2f4,1.8));
// River
fish('sculpin','Bullhead Sculpin',180,'river','S',ALL,null,5,[6,15],0.015,X(0x6a5e40,0xd8ccaa,0.7));
fish('hatchetfish','Hatchetfish',360,'river','S',ALL,[17,5],4,[3,6],0.02,X(0xb8c2c8,0xf4f8fa,0.5));
fish('mudskipper','Mudskipper',420,'river','S',range(5,9),[8,17],3.5,[8,18],0.012,X(0x7a6a50,0xd8cfb8,0.7));
fish('lamprey','Brook Lamprey',500,'river','M',[3,4,5,6],[19,5],3,[15,30],0.002,X(0x6a6052,0xc8beaa,1.0));
fish('piranha','Red-belly Piranha',700,'river','S',range(6,9),[9,17],2.2,[15,30],0.03,X(0x7a848a,0xd8402a,0.7));
fish('grayling','Sail Grayling',900,'river','M',[3,4,5,9,10],[5,10],1.8,[25,45],0.012,X(0x7a8494,0xe6e2ea,1.0));
fish('paddlefish','Paddlefish',1600,'river','L',range(4,7),null,0.9,[80,150],0.008,X(0x5c6a74,0xe2e6e8,1.5));
fish('arowana','Jade Arowana',2400,'river','L',range(6,9),[8,16],0.8,[60,90],0.01,X(0x4a9a6a,0xdff0d8,1.4));
fish('sturgeon','Old Sturgeon',4200,'river','XL',[4,5,6,9,10],[4,9],0.5,[100,250],0.009,X(0x5a5448,0xd8d2c0,1.7));
// Pond
fish('frog','Pond Frog',150,'pond','S',range(4,9),null,5.5,[5,10],0.06,X(0x5a9a3a,0xe8e8b0,0.5));
fish('stickleback','Stickleback',160,'pond','S',range(3,10),null,5,[4,8],0.01,X(0x6a7a4a,0xd84a3a,0.5));
fish('glassfish','Glass Perchlet',500,'pond','S',ALL,[19,5],3,[4,8],0.012,X(0xd8e8e0,0xf8fcff,0.55));
fish('angelfish','Pond Angelfish',650,'pond','S',range(4,10),[8,17],2.4,[8,15],0.02,X(0xe8e4d8,0x2a2a2a,0.6));
fish('betta','Veiltail Betta',800,'pond','S',ALL,[9,18],2,[5,8],0.02,X(0x2a3ac8,0xd8304a,0.55));
fish('elephantnose','Elephantnose',1100,'pond','S',range(5,9),[18,4],1.5,[15,25],0.01,X(0x3a3036,0xd8d0c8,0.75));
fish('lungfish','Lungfish',1200,'pond','L',range(6,9),[16,8],1.3,[60,120],0.008,X(0x6a6248,0xc8b890,1.4));
fish('axolotl','Axolotl',2600,'pond','S',[12,1,2,3],[18,6],0.6,[15,25],0.02,X(0xf4c4c8,0xd8506a,0.7));
// Cay Bay (once the reef has grown back far enough)
reefFish(2, fish('triggerfish','Picasso Triggerfish',1300,'bay','S',ALL,[7,18],4,[15,25],0.02,X(0xeadfc8,0x2a5ab8,0.7)));
reefFish(2, fish('mandarin','Mandarin Dragonet',2600,'bay','S',ALL,[17,22],2,[5,8],0.02,X(0x2a6ad8,0xf0802a,0.5)));
reefFish(3, fish('lobster','Spiny Lobster',1500,'bay','M',ALL,[18,6],3,[25,45],0.02,X(0xb84a2a,0xf2c890,0.9)));
reefFish(3, fish('pinecone','Pinecone Fish',1900,'bay','S',ALL,[19,5],2.5,[8,14],0.025,X(0xf0c040,0x6a3a10,0.6)));
reefFish(4, fish('seadragon','Leafy Seadragon',9000,'bay','S',ALL,null,0.7,[20,35],0.004,X(0xc8a040,0x8aa84a,0.8)));
reefFish(6, fish('whaleshark','Whale Shark',40000,'bay','XL',[5,6,7,8],null,0.25,[400,1000],0.003,X(0x3e5468,0xeef2f4,2.0)));
// The isles: only in the sea right around that isle
isleFish('meadow', fish('batfish','Red-lipped Batfish',1400,'isle','S',range(4,10),[7,18],1.5,[15,25],0.03,X(0xa89a86,0xe0343a,0.6)));
isleFish('dunes', fish('moray','Spotted Moray',1300,'isle','L',ALL,[17,7],2,[60,120],0.003,X(0xe8dca8,0xd8c890,1.5)));
isleFish('dunes', fish('stargazer','Stargazer',1600,'isle','M',range(4,10),[19,5],1.4,[20,35],0.02,X(0x8a8a7a,0xf0ece0,0.8)));
isleFish('pines', fish('ratfish','Ghost Ratfish',1800,'isle','M',[9,10,11,12,1,2,3],[18,6],1.2,[40,80],0.006,X(0xa8a4b4,0xe8e4f0,1.2)));
isleFish('bluff', fish('lumpsucker','Lumpsucker',700,'isle','S',[11,12,1,2,3,4],null,3,[10,20],0.05,X(0x6a9a5a,0xd8e0a0,0.6)));
isleFish('bluff', fish('wolffish','Wolffish',2200,'isle','L',[10,11,12,1,2,3],null,1.2,[60,120],0.009,X(0x6a7078,0xc8ccd0,1.4)));
isleFish('crags', fish('blindfish','Hollow Blindfish',900,'isle','S',ALL,null,3,[6,12],0.012,X(0xf4c8c4,0xfff0ee,0.6)));
isleFish('crags', fish('coelacanth','Coelacanth',9500,'isle','XL',ALL,[20,4],0.3,[100,180],0.012,X(0x2a3a5a,0x8a9ab8,1.7)));
// Trip islands
tripFish(['castaway'],'any', fish('foureyes','Four-eyed Fish',1200,'trip','S',ALL,[7,18],3,[15,30],0.01,X(0xa8a278,0xece8d0,0.8)));
tripFish(['coral'],'sea', fish('unicornfish','Unicornfish',1500,'trip','M',ALL,[6,18],3,[30,50],0.016,X(0x7a8a9a,0xd8e0e8,1.0)));
tripFish(['frost'],'any', fish('icefish','Icefish',1700,'trip','M',ALL,null,2.5,[25,50],0.008,X(0xe8eef2,0xffffff,1.1)));
tripFish(['fossil'],'any', fish('bichir','Dragon Bichir',2000,'trip','M',ALL,null,2,[30,60],0.008,X(0x6a6a3a,0xd8d0a0,1.2)));
tripFish(['moonlit'],'sea', fish('viperfish','Viperfish',2400,'trip','S',ALL,null,1.6,[20,35],0.006,X(0x2a3448,0x7a8aa8,0.8)));
tripFish(['coral'],'sea', fish('humphead','Humphead Wrasse',3800,'trip','XL',ALL,[7,17],1,[100,200],0.016,X(0x3a8a8a,0x9ad0b0,1.5)));
tripFish(['moonlit'],'sea', fish('gulper','Gulper Eel',6000,'trip','L',ALL,null,0.5,[60,100],0.001,X(0x1a1a24,0x3a3448,1.4)));
tripFish(['shipwreck'],'sea', fish('barreleye','Barreleye',7000,'trip','S',ALL,null,0.4,[10,16],0.01,X(0x3a4048,0x9aa0a8,0.7)));
export const BAY_MORE = ['triggerfish','mandarin','lobster','pinecone','seadragon','whaleshark'];

// Flying
bug('cranefly','Crane Fly',130,'air',range(4,10),[16,22],5.5,[15,30],0.00001,X(0x8a7a5a,0xd8d0c0,0.8,{w2:'cranefly'}));
bug('skipper','Skipper',140,'air',range(5,9),[8,18],5.5,[12,20],0.00003,X(0xd89030,0x5a3a18,0.6,{w2:'skipper'}));
bug('hoverfly','Hoverfly',180,'air',range(4,9),[9,17],5,[10,14],0.00004,X(0xf0c030,0x1a1a1a,0.6,{w2:'hoverfly'}));
bug('mayfly','Mayfly',200,'air',[5,6],[16,21],4.5,[10,25],0.00001,X(0xe8d8a8,0xf8f4e8,0.7,{w2:'mayfly'}));
bug('comma','Comma Butterfly',240,'air',range(3,10),[8,17],4,[25,35],0.00002,X(0xd87a2a,0x3a2210,0.8,{w2:'comma'}));
bug('lacewing','Green Lacewing',260,'air',range(5,9),[19,1],4,[10,20],0.00001,X(0x7ad85a,0xd8ffd0,0.7,{w2:'lacewing'}));
bug('hairstreak','Hairstreak',300,'air',range(5,8),[9,16],3.5,[15,25],0.00002,X(0x8a96a8,0xf06a2a,0.6,{w2:'hairstreak'}));
bug('paperwasp','Paper Wasp',380,'air',range(5,9),[9,17],3.2,[15,25],0.00004,X(0x3a2a1a,0xf0c020,0.7,{w2:'paperwasp'}));
bug('longwing','Zebra Longwing',420,'air',range(5,10),[9,17],3,[35,50],0.00002,X(0x1a1a1a,0xfff2b0,0.9,{w2:'longwing'}));
bug('rosymaple','Rosy Maple Moth',450,'air',range(5,8),[20,3],2.8,[30,45],0.00004,X(0xf08ab0,0xf8e060,0.8,{w2:'rosymaple'}));
bug('robberfly','Robber Fly',550,'air',range(6,9),[9,17],2.4,[20,35],0.00004,X(0x5a4a3a,0xd8c8a0,0.8,{w2:'robberfly'}));
bug('glasswing','Glasswing Butterfly',700,'air',range(4,9),[8,16],2,[25,35],0.00002,X(0x3a2418,0xf07a3a,0.8,{w2:'glasswing'}));
bug('hawkmoth','Hummingbird Hawk Moth',1400,'air',range(6,9),[8,17],1.2,[40,50],0.0001,X(0x7a6a5a,0xe8803a,0.8,{w2:'hawkmoth'}));
bug('morpho','Blue Morpho',3000,'air',[6,7,8],[9,15],0.5,[100,140],0.00002,X(0x2a7af0,0x1a1410,1.2,{w2:'morpho'}));
// On flowers
bug('weevil','Acorn Weevil',250,'flower',range(5,10),[9,17],4,[8,14],0.0002,X(0x8a5a30,0xc89a60,0.6,{w2:'weevil'}));
bug('crabspider','Crab Spider',330,'flower',range(4,9),[8,17],3.6,[6,10],0.0002,X(0xf8f0a0,0xe85a7a,0.6,{w2:'crabspider'}));
bug('chafer','Flower Chafer',400,'flower',range(5,8),[9,17],3,[15,25],0.0002,X(0x3ab05a,0xd8c040,0.7,{w2:'chafer'}));
bug('assassin','Assassin Bug',520,'flower',range(6,10),[9,17],2.5,[15,25],0.00005,X(0x3a2a20,0xe84a2a,0.7,{w2:'assassin'}));
bug('treehopper','Thorn Treehopper',900,'flower',range(6,9),[8,17],1.8,[8,12],0.0002,X(0x7a9a3a,0xe8d04a,0.6,{w2:'treehopper'}));
bug('tortoisebeetle','Golden Tortoise Beetle',1600,'flower',range(6,8),[9,15],1,[6,10],0.0002,X(0xf0c030,0xfff2c0,0.6,{w2:'tortoisebeetle'}));
// On tree trunks
bug('jewelbeetle','Jewel Beetle',900,'trunk',range(6,9),[9,16],1.8,[25,40],0.0001,X(0x2aa080,0xd83a8a,0.8,{w2:'jewelbeetle'}));
bug('treesnail','Candy Tree Snail',1100,'trunk',ALL,null,1.5,[30,45],0.0004,X(0xf8e8c0,0xe85a8a,0.8,{w2:'treesnail'}),'rain');
bug('leafinsect','Leaf Insect',1300,'trunk',range(6,10),null,1.2,[60,90],0.00003,X(0x6ab04a,0xa8d870,0.9,{w2:'leafinsect'}));
// On the ground
bug('earwig','Earwig',150,'ground',ALL,[19,6],5,[10,20],0.0001,X(0x6a3a20,0xc8904a,0.7,{w2:'earwig'}));
bug('leafcutter','Leafcutter Ant',180,'ground',range(4,10),[8,18],5.2,[8,14],0.0001,X(0x8a3a1a,0x6ab04a,0.6,{w2:'leafcutter'}));
bug('dungbeetle','Dung Beetle',220,'ground',range(5,9),[8,18],4.5,[15,25],0.0002,X(0x1a1a1a,0x7a5a3a,0.7,{w2:'dungbeetle'}));
bug('centipede','Stone Centipede',280,'ground',ALL,[18,6],3.8,[30,60],0.00005,X(0xa84a1a,0xf0a050,0.9,{w2:'centipede'}));
bug('tigerbeetle','Tiger Beetle',350,'ground',range(4,9),[9,16],3.4,[10,16],0.0001,X(0x2ab05a,0xfff0d0,0.7,{w2:'tigerbeetle'}));
bug('molecricket','Mole Cricket',450,'ground',range(4,8),[19,4],2.8,[30,45],0.0001,X(0x7a5a3a,0xc8a070,0.8,{w2:'molecricket'}));
bug('millipede','Giant Millipede',600,'ground',range(4,10),null,2.5,[80,150],0.0001,X(0x3a2a24,0xe0602a,1.0,{w2:'millipede'}),'rain');
bug('velvetant','Velvet Ant',750,'ground',range(6,9),[10,17],1.9,[15,25],0.0001,X(0xe8402a,0x1a1a1a,0.6,{w2:'velvetant'}));
bug('peacockspider','Peacock Spider',1800,'ground',range(4,7),[9,16],0.9,[4,6],0.0002,X(0x2a2a3a,0x3ad0d8,0.6,{w2:'peacockspider'}));
bug('tarantula','Red-knee Tarantula',3600,'ground',range(6,10),[20,4],0.55,[60,90],0.0002,X(0x2a2420,0xe8602a,1.0,{w2:'tarantula'}));
// Beach and pond
bug('horseshoe','Horseshoe Crab',900,'beach',range(5,8),[19,5],1.7,[150,500],0.0002,X(0x6a5a3a,0xb8a070,1.2,{w2:'horseshoe'}));
bug('divingbeetle','Diving Beetle',420,'pond',range(4,10),null,3,[25,35],0.0002,X(0x2a3020,0xd8b040,0.7,{w2:'divingbeetle'}));
bug('waterscorpion','Water Scorpion',650,'pond',range(5,9),[9,18],2.2,[30,45],0.00005,X(0x6a5a3a,0x9a8a60,0.9,{w2:'waterscorpion'}));
// The isles
isleBug('meadow','flower', bug('spittlebug','Spittlebug',300,'isle',range(4,7),null,4,[5,10],0.0002,X(0x6aa83a,0xf8f8f0,0.6,{w2:'spittlebug'})));
isleBug('meadow','air', bug('cuckoowasp','Cuckoo Wasp',1500,'isle',range(5,8),[9,16],1.3,[8,12],0.0001,X(0x2ad0b0,0xd83a8a,0.6,{w2:'cuckoowasp'})));
isleBug('pines','trunk', bug('longhorn','Longhorn Beetle',1100,'isle',range(6,9),[18,4],1.6,[30,50],0.0001,X(0x1a1a20,0xe8e8f0,0.9,{w2:'longhorn'})));
isleBug('pines','trunk', bug('mosskatydid','Moss Katydid',1800,'isle',ALL,[19,5],0.9,[40,60],0.00005,X(0x5a7a3a,0x9ac06a,0.9,{w2:'mosskatydid'})));
isleBug('dunes','ground', bug('antlion','Antlion',700,'isle',ALL,null,2.5,[8,15],0.0002,X(0x9a8460,0xd8c8a0,0.6,{w2:'antlion'})));
isleBug('dunes','beach', bug('molecrab','Mole Crab',400,'isle',range(5,10),null,3.6,[20,35],0.0003,X(0xd8ccb0,0xf8f0e0,0.7,{w2:'molecrab'})));
isleBug('bluff','air', bug('tigermoth','Garden Tiger Moth',650,'isle',range(6,8),[20,4],2.5,[45,65],0.00004,X(0x6a4a2a,0xf07a2a,0.9,{w2:'tigermoth'})));
isleBug('bluff','trunk', bug('lanternfly','Lanternfly',1600,'isle',range(7,10),[19,4],1.3,[40,70],0.00005,X(0x6a7a4a,0xe8302a,0.9,{w2:'lanternfly', glow:true})));
isleBug('crags','ground', bug('cavecricket','Cave Cricket',500,'isle',ALL,null,3.2,[15,30],0.00008,X(0xb8a080,0xe8dcc8,0.8,{w2:'cavecricket'})));
isleBug('crags','ground', bug('scorpion','Rock Scorpion',1400,'isle',ALL,[19,5],1.4,[40,80],0.0002,X(0x5a4a30,0xa8905a,0.9,{w2:'scorpion'})));
isleBug('crags','trunk', bug('atlasbeetle','Atlas Beetle',4800,'isle',range(6,9),[19,4],0.5,[60,110],0.0001,X(0x2a3a20,0x8a9a50,1.1,{w2:'atlasbeetle'})));
bug('plumemoth','Star Plume Moth',2400,'starfall',ALL,null,2,[20,30],0.00002,X(0xe8e4ff,0x9ad8ff,0.8,{w2:'plumemoth', glow:true}));
bug('ribbonmoth','Ribbontail Moth',4200,'starfall',ALL,null,1,[60,90],0.00003,X(0x3a2a6a,0xffd88a,1.0,{w2:'ribbonmoth', glow:true}));
// Trip islands
tripBug(['orchard'],'flower', bug('shieldbug','Shield Bug',500,'trip',ALL,[8,18],4,[10,15],0.0002,X(0x5a8a3a,0xe8c03a,0.6,{w2:'shieldbug'})));
tripBug(['bloom'],'air', bug('beefly','Bee Fly',700,'trip',ALL,[8,17],3.5,[8,12],0.0001,X(0xd8b070,0x3a2a1a,0.6,{w2:'beefly'})));
tripBug(['castaway'],'trunk', bug('giraffeweevil','Giraffe Weevil',1200,'trip',ALL,[8,18],2.2,[20,25],0.0001,X(0x1a1a1a,0xd8302a,0.8,{w2:'giraffeweevil'})));
tripBug(['fossil'],'air', bug('scorpionfly','Scorpionfly',1300,'trip',ALL,[8,18],2.5,[15,25],0.00003,X(0xf0b030,0x3a2a1a,0.7,{w2:'scorpionfly'})));
tripBug(['moonlit'],'ground', bug('glowworm','Moonlit Glow-worm',1500,'trip',ALL,null,2.5,[15,25],0.0001,X(0x3a3428,0xd8ff7a,0.6,{w2:'glowworm', glow:true})));
tripBug(['frost'],'ground', bug('icecrawler','Ice Crawler',1900,'trip',ALL,null,2,[20,30],0.00005,X(0xe8e8d8,0xa8c8e0,0.7,{w2:'icecrawler'})));
tripBug(['castaway'],'air', bug('atlasmoth','Atlas Moth',2800,'trip',ALL,[19,5],1,[200,250],0.00003,X(0xa8402a,0xf0d8b0,1.4,{w2:'atlasmoth'})));
tripBug(['castaway'],'air', bug('birdwing','Golden Birdwing',6500,'trip',ALL,[8,16],0.45,[150,200],0.00002,X(0x1a1a14,0xf8d030,1.4,{w2:'birdwing'})));

/* ---------- Plants ----------
   ptype: flower | shrub | tree.  days: days to fully grow.  bloom: months a shrub flowers. */
export const PLANTS = {
  tulip:     { name:'Tulip',     ptype:'flower', days:3, colors:[0xe8403a,0xf8d040,0xf8a0c0,0xffffff,0x8a4ac0], shape:'cup' },
  rose:      { name:'Rose',      ptype:'flower', days:4, colors:[0xd8202a,0xf8b0c0,0xffffff,0xf8d860,0x3a1a2a], shape:'rose' },
  daisy:     { name:'Daisy',     ptype:'flower', days:2, colors:[0xffffff,0xf8e8a0], shape:'daisy' },
  sunflower: { name:'Sunflower', ptype:'flower', days:4, colors:[0xf8c020], shape:'sun' },
  lily:      { name:'Lily',      ptype:'flower', days:3, colors:[0xffffff,0xf8a060,0xf8c0d0], shape:'star' },
  pansy:     { name:'Pansy',     ptype:'flower', days:2, colors:[0x6a4ac0,0xf8d040,0xe0503a,0xffffff], shape:'flat' },
  cosmos:    { name:'Cosmos',    ptype:'flower', days:3, colors:[0xf890c0,0xffffff,0xd8304a,0xf8b040], shape:'daisy' },
  hyacinth:  { name:'Hyacinth',  ptype:'flower', days:3, colors:[0x6a7ae0,0xf0a0d0,0xffffff], shape:'spike' },
  poppy:     { name:'Poppy',     ptype:'flower', days:2, colors:[0xe8302a,0xf8a030,0xffffff], shape:'cup' },
  lavender:  { name:'Lavender',  ptype:'flower', days:3, colors:[0x9a7ad8], shape:'lav' },
  bellflower:{ name:'Bellflower',ptype:'flower', days:3, colors:[0x5a7ae0,0xffffff], shape:'bell' },
  marigold:  { name:'Marigold',  ptype:'flower', days:2, colors:[0xf8a020,0xf8d040], shape:'pom' },
  // v1.39 night bloomers for Lumi's firefly glade: Sprig sells the seeds once Lumi has asked. They open at dusk.
  moonflower:{ name:'Moonflower', ptype:'flower', days:3, colors:[0xf8f8ff,0xe8e0ff], shape:'cup', story:true, night:true },
  primrose:  { name:'Evening Primrose', ptype:'flower', days:2, colors:[0xf8f0a0,0xf8d8e8], shape:'cup', story:true, night:true },
  hydrangea: { name:'Hydrangea', ptype:'shrub', days:4, bloom:[6,7], colors:[0x7a9ae8,0xf0a0c8] },
  azalea:    { name:'Azalea',    ptype:'shrub', days:4, bloom:[4,5], colors:[0xf060a0,0xffffff] },
  boxwood:   { name:'Boxwood',   ptype:'shrub', days:3, bloom:[], colors:[] },
  holly:     { name:'Holly',     ptype:'shrub', days:4, bloom:[11,12,1,2], colors:[0xd0202a], berries:true },
  hibiscus:  { name:'Hibiscus',  ptype:'shrub', days:4, bloom:[7,8,9], colors:[0xe8304a,0xf8e040] },
  camellia:  { name:'Camellia',  ptype:'shrub', days:4, bloom:[1,2,3], colors:[0xe8406a,0xffffff] },
  lilac:     { name:'Lilac',     ptype:'shrub', days:4, bloom:[4,5], colors:[0xb88ae0] },
  rosebush:  { name:'Rose Bush', ptype:'shrub', days:4, bloom:[5,6,7,8,9,10], colors:[0xd8202a,0xf8b0c0] },
  oak:       { name:'Oak',          ptype:'tree', days:5 },
  birch:     { name:'Birch',        ptype:'tree', days:5 },
  maple:     { name:'Maple',        ptype:'tree', days:5 },
  blossom:   { name:'Cherry Blossom',ptype:'tree', days:5 },
  cedar:     { name:'Cedar',        ptype:'tree', days:5 },
  pine:      { name:'Pine',         ptype:'tree', days:5 },
  palm:      { name:'Palm',         ptype:'tree', days:5, sand:true },
  fruittree: { name:'Fruit Tree',   ptype:'tree', days:5 },
};
for (const [id,p] of Object.entries(PLANTS)){
  if (p.ptype==='flower'){
    def(id, { name:p.name, kind:'flower', price:80, model:{t:'flower', sp:id} });
    def(id+'_seeds', { name:p.name+' Seeds', kind:'seed', plant:id, price:60, buy:240, model:{t:'seed', sp:id} });
  } else if (p.ptype==='shrub') def(id+'_start', { name:p.name+' Start', kind:'sapling', plant:id, price:70, buy:280, model:{t:'start', sp:id} });
  else if (id!=='fruittree' && id!=='palm') def(id+'_sapling', { name:p.name+' Sapling', kind:'sapling', plant:id, price:160, buy:640, model:{t:'sapling', sp:id} });
}
for (const id of ['moonflower','primrose']){ ITEMS[id].story=true; ITEMS[id+'_seeds'].story=true; ITEMS[id].price=160; }   // v1.39
def('palm_sapling', { name:'Palm Sapling', kind:'sapling', plant:'palm', price:160, buy:640, model:{t:'sapling', sp:'palm'} });

/* ---------- Furniture ----------
   b = builder in models.js. r = footprint radius. shop: 'stall' daily stock, 'rare' peddler only. indoor/outdoor are both fine. */
const furn = (id, name, buy, r, o={}) => def(id, Object.assign({ name, kind:'furniture', buy, price:Math.round(buy/4), r, shop:'stall', stack:5, model:{t:'furn', b:o.b||id} }, o));
// v1.13 rarity: every shop piece has a rarity weight (same scale as fish and bugs, see rarityLabel).
// Shops roll their daily stock by rarity, so commons show up most days and very rare pieces only now and then.
export const FR = { c:8, u:4, r:1.8, v:1, l:0.5 };
const C={rarity:FR.c}, U={rarity:FR.u}, R={rarity:FR.r}, V={rarity:FR.v};
furn('stool','Stump Stool',400,0.45,C);
furn('bench','Log Bench',900,0.9,C);
furn('table','Round Garden Table',1100,0.75,U);
furn('plant','Potted Fern',500,0.4,C);
furn('monstera','Potted Monstera',900,0.45,U);
furn('lantern','Garden Lantern',1200,0.35,{glow:true,...U});
furn('crate','Fruit Crate',600,0.5,C);
furn('planter','Flower Planter',800,0.7,C);
furn('blanket','Picnic Blanket',700,0.9,{flat:true,...C});
furn('birdbath','Stone Birdbath',1500,0.5,U);
furn('signpost','Wooden Signpost',450,0.3,C);
// v1.116 fences: one piece fills one side of one garden-grid square (or one square corner to corner). Make them, or buy them from Pemberton.
furn('fence','Rustic Fence',40,0.45,{stack:50,shop:'fence',fence:'rustic',...C});
furn('fence_picket','Picket Fence',60,0.45,{stack:50,shop:'fence',fence:'picket',...C});
furn('fence_stone','Stone Wall',70,0.45,{stack:50,shop:'fence',fence:'stone',...C});
furn('fence_hedge','Boxwood Hedge',90,0.45,{stack:50,shop:'fence',fence:'hedge',...C});
furn('mailbox','Mailbox',700,0.3,C);
furn('bed','Cozy Bed',2500,1.0,U);
furn('bookshelf','Bookshelf',1800,0.7,U);
furn('rug','Round Rug',1200,1.1,{flat:true,...U});
furn('armchair','Armchair',1500,0.6,U);
furn('floorlamp','Floor Lamp',1300,0.35,{glow:true,...U});
furn('dresser','Dresser',1600,0.65,U);
furn('chest','Storage Chest',2400,0.55,{shop:'home',stack:1,store:true,...C});   // v1.19: holds items; Pemberton always has one
furn('desk','Writing Desk',1700,0.75,U);
furn('stove','Wood Stove',3000,0.6,{glow:true,...U});
furn('pumpkin','Harvest Pumpkin',650,0.5,{months:[9,10,11],...C});
furn('snowbuddy','Snow Buddy',650,0.5,{months:[12,1,2],...C});
// v1.13 new everyday pieces
furn('wickerbasket','Wicker Basket',450,0.4,C);
furn('bookstack','Stack of Books',500,0.35,C);
furn('cactus','Potted Cactus',450,0.35,C);
furn('ottoman','Knit Ottoman',800,0.45,C);
furn('sidetable','Side Table',900,0.4,C);
furn('tulipvase','Tulip Vase',550,0.3,C);
furn('rocker','Rocking Chair',2400,0.6,U);
furn('gramophone','Gramophone',3400,0.5,U);
furn('hammock','Hammock',3600,1.3,U);
furn('easel','Painter\'s Easel',2800,0.55,U);
furn('birdfeeder','Bird Feeder',1900,0.4,U);
// Rare and very rare: they still turn up at Pemberton's, just not often
furn('grandfather','Grandfather Clock',5200,0.5,R);
furn('piano','Upright Piano',12000,0.8,R);
furn('shipbottle','Ship in a Bottle',6500,0.4,R);
furn('orrery','Brass Orrery',9500,0.5,R);
furn('musicbox','Carousel Music Box',8200,0.45,R);
furn('tiffany','Stained Glass Lamp',7200,0.4,{glow:true,...R});
furn('crystalball','Crystal Ball',26000,0.45,{glow:true,...V});
furn('harp','Gilded Harp',34000,0.55,V);
furn('beaconlamp','Lighthouse Lamp',29000,0.5,{glow:true,...V});
// v1.38 story furniture: workshop commissions, forge ironwork and the Reef Hall's little tank (shop:'story' keeps them out of every shop's stock)
furn('fourposter','Four-Poster Bed',14000,1.15,{shop:'story',stack:1});
furn('boatshelf','Boat Bookcase',9000,0.8,{shop:'story',stack:1});
furn('longtable','Long Table',8000,1.5,{shop:'story',stack:1});
furn('reeftank','Reef Tank',22000,0.75,{shop:'story',glow:true,stack:1});
// v1.39 story furniture: Lumi's glow jar, salvage from Hazel's wreck, and keepsakes the trade-route towns send by post
furn('glowjar','Glow Jar',3200,0.3,{shop:'story',glow:true});
furn('helmwheel','Captain\'s Helm',9000,0.6,{shop:'story',stack:1,salvage:'deck'});
furn('figurehead','Mermaid Figurehead',16000,0.6,{shop:'story',stack:1,salvage:'deck'});
furn('seachest','Sea Chest',7000,0.6,{shop:'story',stack:1,salvage:'hold'});
furn('shiplantern','Ship\'s Lantern',5000,0.35,{shop:'story',glow:true,salvage:'hold'});
furn('captaindesk','Captain\'s Desk',15000,0.8,{shop:'story',stack:1,salvage:'cabin'});
furn('shipglobe','Captain\'s Globe',11000,0.45,{shop:'story',stack:1,salvage:'cabin'});
furn('treasurechest','Treasure Chest',28000,0.6,{shop:'story',glow:true,stack:1,salvage:'vault'});
furn('shipbell','Ship\'s Bell',12000,0.45,{shop:'story',stack:1,salvage:'vault'});
furn('dryingrack','Fish Drying Rack',4200,0.7,{shop:'story',route:'hamlet'});
furn('abbeybell','Abbey Hand Bell',5200,0.35,{shop:'story',route:'monastery'});
furn('circusdrum','Circus Drum',4800,0.45,{shop:'story',route:'circus'});
furn('minilight','Little Lighthouse',6500,0.4,{shop:'story',glow:true,route:'lighthouse'});
furn('smugglerlamp','Smuggler\'s Lamp',5600,0.35,{shop:'story',glow:true,route:'smugglers'});
furn('noticeboard','Village Noticeboard',3800,0.6,{shop:'story',route:'board'});
furn('ironlantern','Iron Lantern',4800,0.4,{shop:'story',glow:true});
furn('irongate','Iron Gate',6000,1.3,{shop:'story'});
furn('weathervane','Weathervane',5200,0.4,{shop:'story'});
// v1.41 the charter, the Driftwood Festival (stall goods and Clementine's keepsakes), the race cup and the flower show ribbon
furn('charterplaque','Island Charter',9000,0.5,{shop:'story',stack:1});
furn('festbunting','Festival Bunting',1800,0.9,{shop:'story'});
furn('paperstar','Paper Star Lantern',2400,0.35,{shop:'story',glow:true});
furn('fishkite','Fish Kite',2200,0.5,{shop:'story'});
furn('pinwheel','Pinwheel Stand',1400,0.3,{shop:'story'});
furn('fest_spring','Blossom Festival Lantern',6000,0.4,{shop:'story',glow:true,stack:1});
furn('fest_summer','Summer Festival Drum',6000,0.45,{shop:'story',stack:1});
furn('fest_autumn','Harvest Festival Wreath',6000,0.45,{shop:'story',stack:1});
furn('fest_winter','Winter Festival Snow Globe',6000,0.35,{shop:'story',glow:true,stack:1});
// v1.113 the holidays: in Pemberton's stock in December and January (more of them in December), in the presents that turn up
// around the island in December, and at the winter festival's stalls. holiday:true marks them for all three.
const HOL={ months:[12,1], holiday:true };
furn('holidaylights','Holiday Lights',1200,0.65,{glow:true,...HOL,...C});
furn('wreath','Holly Wreath',900,0.35,{...HOL,...C});
furn('presentpile','Pile of Presents',1100,0.55,{...HOL,...C});
furn('candycanelamp','Candy Cane Lamp',1600,0.35,{glow:true,...HOL,...U});
furn('pottedpine','Little Holiday Pine',1400,0.35,{glow:true,...HOL,...U});
furn('nutcracker','Toy Soldier',1800,0.3,{...HOL,...U});
furn('menorah','Brass Menorah',2200,0.25,{glow:true,...HOL,...U});
furn('gingerbread','Gingerbread House',3200,0.5,{glow:true,...HOL,...R});
furn('holidaytree','Holiday Tree',4800,0.8,{glow:true,...HOL,...R});
furn('icelantern','Ice Lantern',3600,0.35,{glow:true,...HOL,...R});
furn('sleigh','Wooden Sleigh',8000,0.95,{...HOL,...V});
furn('cocoacart','Hot Cocoa Cart',7500,0.8,{...HOL,...V});
furn('racecup','Island Race Cup',12000,0.4,{shop:'story',stack:1});
furn('showribbon','Flower Show Rosette',5000,0.4,{shop:'story',stack:1});
// Fennick's cart
furn('umbrella','Beach Umbrella',2200,0.5,{shop:'rare',...R});
furn('campfire','Cozy Campfire',2800,0.8,{shop:'rare',glow:true,...R});
furn('windchime','Shell Wind Chime',2000,0.35,{shop:'rare',...R});
furn('telescope','Brass Telescope',4200,0.5,{shop:'rare',...R});
furn('birdcage','Golden Birdcage',30000,0.45,{shop:'rare',...V});
// Crafted only (shop:'craft' keeps them out of the stall and peddler)
furn('workbench','Workbench',1600,0.75,{shop:'craft'});
furn('logpile','Log Pile',500,0.7,{shop:'craft'});
furn('birdhouse','Birdhouse',800,0.3,{shop:'craft'});
furn('driftchair','Driftwood Chair',1100,0.5,{shop:'craft'});
furn('arbor','Driftwood Arbor',2400,1.0,{shop:'craft'});
furn('planterbox','Planter Box',900,0.6,{shop:'craft'});
// Stump woodworking: every piece needs a stump you dug up yourself
furn('stumpstool','Mossy Stump Seat',700,0.4,{shop:'craft'});
furn('stumptable','Stump Side Table',1400,0.55,{shop:'craft'});
furn('stumpplanter','Hollow Stump Planter',1500,0.5,{shop:'craft'});
furn('stumplamp','Mushroom Stump Lamp',2600,0.45,{shop:'craft',glow:true});
furn('stumpbench','Split Stump Bench',2400,0.9,{shop:'craft'});
// v1.14 party game prizes (never sold in shops)
furn('bonkcup','Bonk Ball Cup',4000,0.4,{shop:'party',rarity:FR.r});
furn('crowncup','Crown Keeper Cup',4000,0.4,{shop:'party',rarity:FR.r});
furn('rowcup','Rowboat Race Cup',4000,0.4,{shop:'party',rarity:FR.r});
furn('bikecup','Bike Race Cup',4000,0.4,{shop:'party',rarity:FR.r});
furn('leakycup','Leaky Rowboat Cup',4000,0.4,{shop:'party',rarity:FR.r});
furn('fishcup','Fishing Tournament Cup',4000,0.4,{shop:'party',rarity:FR.r});
furn('bugcup','Bug Tournament Cup',4000,0.4,{shop:'party',rarity:FR.r});
furn('hoopcup','Bonk-sket-ball Cup',4000,0.4,{shop:'party',rarity:FR.r});   // v1.90
furn('molecup','Bonk-a-mole Cup',4000,0.4,{shop:'party',rarity:FR.r});

/* ---------- v1.13 Rare woodworking ----------
   Showpiece furniture. You need the plan (found, never bought in a shop except from Fennick now and then)
   and rare ingredients that only turn up by chance while doing ordinary island things. */
const RM = (id, name, price, how, o={}) => def(id, Object.assign({ name, kind:'material', price, rarity:FR.v, stack:10, rare:true, how, model:{t:'rare', s:id} }, o));
RM('heartwood',  'Heartwood',    2500, 'Now and then when you chop wood, more often when a tree comes down');
RM('goldsap',    'Golden Sap',   2500, 'Now and then when you shake a tree (once per tree a day)');
RM('starstone',  'Starstone',    3000, 'Now and then when you hit rocks, more often at night');
RM('moonpearl',  'Moonpearl',    3000, 'Now and then with a catch, or washed up on the beach');
RM('glimmermoss','Glimmer Moss', 2000, 'Grows on old stumps: sometimes comes up when you dig one out, or with weeds at night');
// v1.59 not a woodworking ingredient: a gem to keep or sell. Only the rocks on Hollow Crags give one.
RM('emerald',    'Emerald',      2500, 'Only from the rocks on Hollow Crags: about 1 hit in 50', { desc:'A clear green emerald from the crags. Very rare, and worth keeping.' });
const legend = (id, name, buy, r, o={}) => furn(id, name, buy, r, Object.assign({ shop:'craft', rarity:FR.l, legendary:true, glow:true, stack:1 }, o));
legend('lanterntree',  'Heartwood Lantern Tree', 90000, 0.75);
legend('pearlfountain','Moonpearl Fountain',    110000, 1.0);
legend('armillary',    'Celestial Armillary',   100000, 0.6);
legend('saplamp',      'Golden Sap Lamp',        80000, 0.45);
legend('grotto',       'Glimmer Grotto',        120000, 1.0);
legend('wishwell',     'Wishing Well',          130000, 0.9);
export const RARE_WORK = [
  { id:'lanterntree',   mats:{ heartwood:3, glimmermoss:2, goldsap:1, wood:12 } },
  { id:'pearlfountain', mats:{ moonpearl:3, starstone:1, stone:12, clay:4 } },
  { id:'armillary',     mats:{ starstone:3, goldsap:1, iron:6 } },
  { id:'saplamp',       mats:{ goldsap:3, heartwood:1, iron:3 } },
  { id:'grotto',        mats:{ glimmermoss:3, starstone:2, moonpearl:1, stone:10 } },
  { id:'wishwell',      mats:{ heartwood:2, moonpearl:2, goldsap:1, stone:10, wood:4 } },
];
// One plan item per showpiece. Plans are learned the moment you pick one up, so you never hold duplicates.
for (const r of RARE_WORK){ r.plan='plan_'+r.id; def(r.plan, { name:'Plan: '+ITEMS[r.id].name, kind:'plan', learns:r.id, price:6000, rarity:FR.l, stack:1, model:{t:'plan', of:r.id} }); }
// How often rare things turn up (chance per action). Potions double the matching ones.
// v1.19: cut hard. Rare ingredients are "very rare" (under 0.5% per ordinary action) and plans are legendary
// (roughly one dug up in 1,000 digs, one in a bottle about once a year, Fennick has one about once a month).
export const RARE_ODDS = { chop:0.003, fell:0.012, shake:0.004, rock:0.003, rockNight:0.005, catch:0.003, stump:0.02, weedNight:0.004,
  beachPearl:0.01, digPlan:0.001, bottlePlan:0.003, peddlerPlan:0.08 };
export const PLAN_PRICE = 45000;   // Fennick's price for a plan

/* ---------- Woodworking ----------
   No random recipe drops: every plan is visible from the start, with its unlock shown.
   unlock = how many DIFFERENT things you've made, so variety opens plans, not spamming fences. out = how many one craft makes. */
export const WOODWORK = [
  { id:'stool',      mats:{ wood:3 },              unlock:0 },
  { id:'fence',      mats:{ wood:2 },   out:3,     unlock:0 },
  { id:'fence_picket', mats:{ wood:2, softwood:1 }, out:3, unlock:2 },   // v1.116
  { id:'fence_stone',  mats:{ stone:1 },  out:2,     unlock:2 },
  { id:'logpile',    mats:{ wood:5 },              unlock:0 },
  { id:'signpost',   mats:{ wood:2, softwood:1 },  unlock:0 },
  { id:'workbench',  mats:{ wood:6, iron:1 },      unlock:0 },
  { id:'birdhouse',  mats:{ wood:3, softwood:2 },  unlock:2 },
  { id:'crate',      mats:{ wood:4, softwood:2 },  unlock:2 },
  { id:'bench',      mats:{ wood:6 },              unlock:2 },
  { id:'planterbox', mats:{ wood:5, clay:1 },      unlock:5 },
  { id:'driftchair', mats:{ softwood:6, wood:2 },  unlock:5 },
  { id:'table',      mats:{ wood:6, iron:1 },      unlock:5 },
  { id:'bookshelf',  mats:{ wood:8, iron:1 },      unlock:8 },
  { id:'desk',       mats:{ wood:8, iron:2 },      unlock:8 },
  { id:'dresser',    mats:{ wood:8, iron:2 },      unlock:11 },
  { id:'chest',      mats:{ wood:8, iron:2 },      unlock:2 },
  { id:'arbor',      mats:{ softwood:10, wood:4 }, unlock:11 },
  { id:'stumpstool', mats:{ stump:1 },             unlock:0 },
  { id:'stumptable', mats:{ stump:1, wood:3 },     unlock:2 },
  { id:'stumpplanter',mats:{ stump:1, clay:1, weed:3 }, unlock:5 },
  { id:'stumpbench', mats:{ stump:2, wood:4 },     unlock:5 },
  { id:'stumplamp',  mats:{ stump:1, iron:1, softwood:2 }, unlock:8 },
];

/* ---------- Tools ----------
   Each tool has tiers. uses = durability. Golden tiers need you to prove yourself first (req).
   forever:true = Heirloom tier, never breaks. */
export const TOOLS = {
  net:    { name:'Net',          does:'Catch bugs', stat:'bugs', tiers:[
    { name:'Flimsy Net',   cost:400,   uses:30,  bonus:0 },
    { name:'Sturdy Net',   cost:2500,  uses:90,  bonus:0.12, req:{ tool:0, desc:'Own a Flimsy Net first' } },
    { name:'Golden Net',   cost:20000, uses:500, bonus:0.25, req:{ tool:1, stat:40, desc:'Catch 40 bugs' } },
    { name:'Heirloom Net', cost:50000, uses:0, forever:true, bonus:0.25, req:{ tool:2, stat:120, desc:'Own a Golden Net and catch 120 bugs' } } ] },
  rod:    { name:'Fishing Rod',  does:'Catch fish', stat:'fish', tiers:[
    { name:'Flimsy Rod',   cost:400,   uses:30,  bonus:0 },
    { name:'Sturdy Rod',   cost:2500,  uses:90,  bonus:0.12, req:{ tool:0, desc:'Own a Flimsy Rod first' } },
    { name:'Golden Rod',   cost:20000, uses:500, bonus:0.25, req:{ tool:1, stat:40, desc:'Catch 40 fish' } },
    { name:'Heirloom Rod', cost:50000, uses:0, forever:true, bonus:0.25, req:{ tool:2, stat:120, desc:'Own a Golden Rod and catch 120 fish' } } ] },
  shovel: { name:'Shovel',       does:'Dig fossils, plant saplings, dig up plants and stumps', stat:'dug', tiers:[
    { name:'Flimsy Shovel',cost:500,   uses:30,  bonus:0 },
    { name:'Sturdy Shovel',cost:2500,  uses:90,  bonus:0.15, req:{ tool:0, desc:'Own a Flimsy Shovel first' } },
    { name:'Golden Shovel',cost:20000, uses:500, bonus:0.3, req:{ tool:1, stat:30, desc:'Dig up 30 things' } },
    { name:'Heirloom Shovel',cost:50000, uses:0, forever:true, bonus:0.3, req:{ tool:2, stat:100, desc:'Own a Golden Shovel and dig up 100 things' } } ] },
  axe:    { name:'Axe',          does:'Chop wood. Sturdy and Golden axes can cut trees down', stat:'chopped', tiers:[
    { name:'Flimsy Axe',   cost:600,   uses:30,  bonus:0, nofell:true },
    { name:'Sturdy Axe',   cost:3000,  uses:90,  bonus:0, req:{ tool:0, desc:'Own a Flimsy Axe first' } },
    { name:'Golden Axe',   cost:20000, uses:500, bonus:1, req:{ tool:1, stat:60, desc:'Chop 60 times' } },
    { name:'Heirloom Axe', cost:50000, uses:0, forever:true, bonus:1, req:{ tool:2, stat:180, desc:'Own a Golden Axe and chop 180 times' } } ] },
  can:    { name:'Watering Can', does:'Water plants so they grow faster', stat:'watered', tiers:[
    { name:'Watering Can', cost:500,   uses:40,  bonus:0 },
    { name:'Golden Can',   cost:20000, uses:500, bonus:1, req:{ tool:0, stat:40, desc:'Water 40 times' } },
    { name:'Heirloom Can', cost:40000, uses:0, forever:true, bonus:1, req:{ tool:1, stat:120, desc:'Own a Golden Can and water 120 times' } } ] },
};

/* ---------- Backpacks: each one is harder to get ---------- */
export const BASE_SLOTS = 20;
export const BACKPACKS = [
  { name:'Canvas Backpack',       slots:30, cost:5000 },
  { name:'Explorer Pack',         slots:40, cost:30000,  req:{ caught:25, desc:'Catch 25 fish or bugs' } },
  { name:'Voyager Pack',          slots:50, cost:100000,  req:{ caught:80, discovered:60, desc:'Catch 80 critters and discover 60 items' } },
  { name:'Grand Expedition Pack', slots:60, cost:200000, req:{ caught:200, discovered:110, bestFriends:3, desc:'Catch 200 critters, discover 110 items and become best friends with 3 islanders' } },
];

/* ---------- Home upgrades (pay into the Island Board at your own pace). room = interior size [w,d] ---------- */
export const HOUSE_LEVELS = [
  { name:'Camping Tent',  cost:0,     room:[6,6] },
  { name:'Cozy Cottage',  cost:1500,  room:[8,7] },
  { name:'Seaside House', cost:8000,  room:[10,9] },
  { name:'Grand Manor',   cost:30000, room:[13,11] },
];

/* ---------- Residents ----------
   ears: long | round | cat | goat | mouse | deer | sheep.  loves/likes: item kinds for gift reactions.
   homeHours: extra hours they spend indoors (they always sleep at home 11pm to 6am).
   room: interior. items are [builder, x, z, rotation] relative to room center. */
export const RESIDENTS = [
  { id:'pippa', acc:['flower'], top:'overalls', name:'Pippa', species:'rabbit', ears:'long', fur:0xf2dccb, muzzle:0xfff3e8, shirt:0xf6d04d, cheek:0xf5a3a3, home:[18,12], voice:620,
    personality:'cheerful', catch:'hop-hop', loves:['fruit','flower'], likes:['bug','shell'], homeHours:[[12,13]],
    room:{ floor:0xe8c49a, wall:0xfff0c8, pattern:'dots', accent:0xf6a04d, items:[['bed',-2,-2,0],['rug',0,0.5,0],['plant',2.4,-2.4,0],['table',1.6,0.6,0],['stool',2.6,1.4,0],['floorlamp',-2.6,0.8,0],['planter',0,-2.6,0]] } },
  { id:'bramble', acc:['scarf'], accC:0x5aae6a, name:'Bramble', species:'bear', ears:'round', fur:0x9a6b4a, muzzle:0xd9b48f, shirt:0xb5523b, cheek:0xd98a7a, home:[-30,6], voice:240,
    personality:'gruff', catch:'hrmph', loves:['fish','material'], likes:['fruit','furniture'], homeHours:[[6,8],[17,18]],
    room:{ floor:0x9a6a40, wall:0xd8c0a0, pattern:'stripe', accent:0x7a3a2a, items:[['bed',-2,-2,0],['stove',2.2,-2.4,0],['armchair',1.4,0,-0.6],['crate',-2.6,1,0],['bookshelf',0,-2.7,0],['rug',0,0.6,0]] } },
  { id:'lumi', acc:['beret'], accC:0x6a4aa8, name:'Lumi', species:'cat', ears:'cat', fur:0xc9b8e6, muzzle:0xf2ecff, shirt:0x5fbdb7, cheek:0xf0a0c8, home:[4,24], voice:470,
    personality:'dreamy', catch:'mrrm', loves:['shell','fossil'], likes:['bug','flower'], homeHours:[[14,16]],
    room:{ floor:0xc8b8d8, wall:0xe8e0f8, pattern:'dots', accent:0x8a6ac0, items:[['bed',-2,-2,0],['telescope',2.2,-2.2,-0.6],['rug',0,0.5,0],['monstera',-2.6,1.2,0],['desk',2.2,0.6,-Math.PI/2],['floorlamp',2.6,-0.8,0]] } },
  { id:'otis', acc:['headband'], accC:0xe2483d, name:'Otis', species:'goat', ears:'goat', fur:0xe8e0d0, muzzle:0xfff8f0, shirt:0x3a7ad8, cheek:0xf0a0a0, home:[32,-8], voice:380,
    personality:'sporty', catch:'let\'s go', loves:['fish','bug'], likes:['fruit','material'], homeHours:[[13,14]],
    room:{ floor:0xb8b8b8, wall:0xd8e8f0, pattern:'stripe', accent:0x3a7ad8, items:[['bed',-2,-2,0],['bench',1.8,-2.4,0],['crate',2.6,1,0],['rug',0,0.5,0],['plant',-2.6,1,0],['dresser',0,-2.6,0]] } },
  { id:'mabel', acc:['apron'], accC:0xf8e8f0, name:'Mabel', species:'mouse', ears:'mouse', fur:0xb8a8a0, muzzle:0xf0e4dc, shirt:0xe88aa8, cheek:0xf5a3b3, home:[-8,-42], voice:700,
    personality:'caring', catch:'dear', loves:['flower','fruit'], likes:['shell','furniture'], homeHours:[[9,11],[16,17]],
    room:{ floor:0xd8a878, wall:0xfff0f0, pattern:'check', accent:0xe88aa8, items:[['bed',-2,-2,0],['table',1.2,0,0],['stool',2.2,0.4,0],['stool',0.4,0.8,0],['stove',2.4,-2.4,0],['planter',-2.6,0.6,Math.PI/2],['rug',-0.4,1,0]] } },
  { id:'juniper', acc:['pearls'], name:'Juniper', species:'deer', ears:'deer', fur:0xc8905a, muzzle:0xf8e8d8, shirt:0x2a5a4a, cheek:0xf0a090, home:[-30,-30], voice:540,
    personality:'elegant', catch:'darling', loves:['furniture','fossil'], likes:['flower','shell'], homeHours:[[10,12]],
    room:{ floor:0x6a4a3a, wall:0xe8f0e0, pattern:'stripe', accent:0x2a5a4a, items:[['bed',-2,-2,0],['bookshelf',1.6,-2.7,0],['armchair',2,0.2,-0.8],['floorlamp',2.8,-1,0],['rug',0,0.6,0],['monstera',-2.6,1,0],['birdbath',-0.2,-2.4,0]] } },
  { id:'clover', acc:['glasses'], top:'stripe', name:'Clover', species:'sheep', ears:'sheep', fur:0xfafafa, muzzle:0xf0e0d0, shirt:0x9ac06a, cheek:0xf5b0b0, home:[16,-30], voice:420,
    personality:'lazy', catch:'mmbaa', loves:['fruit','fish'], likes:['flower','furniture'], homeHours:[[11,14]],
    room:{ floor:0xc8a878, wall:0xf8f0d8, pattern:'check', accent:0x9ac06a, items:[['bed',-2,-2,0],['blanket',1.2,0.4,0.3],['crate',2.6,-2.2,0],['crate',2.6,-1.3,0.4],['armchair',-1.6,0.8,0.7],['plant',2.6,1.4,0]] } },  // v1.26: five more islanders who can move in. Their homes are picked on each island when they book a plot (see townNewDay).
  { id:'hazel', acc:['flower'], accC:0xf08ab0, name:'Hazel', species:'squirrel', ears:'round', fur:0xc8803a, muzzle:0xfff0dc, shirt:0x6ac0d8, cheek:0xf5a3a3, home:null, voice:600,
    personality:'cheerful', catch:'yippee', loves:['bug','flower'], likes:['fruit','shell'], homeHours:[[11,12]],
    room:{ floor:0xd8b088, wall:0xfff6e0, pattern:'dots', accent:0x6ac0d8, items:[['bed',-2,-2,0],['rug',0,0.5,0],['planter',2.4,-2.4,0],['table',1.4,0.8,0],['stool',2.4,1.4,0],['floorlamp',-2.6,1,0]] } },
  { id:'tobin', acc:['headband'], accC:0x3ab06a, name:'Tobin', species:'dog', ears:'round', fur:0xd8b48a, muzzle:0xfff4e4, shirt:0xe28a2a, cheek:0xf0a0a0, home:null, voice:360,
    personality:'sporty', catch:'hup hup', loves:['fish','material'], likes:['bug','fruit'], homeHours:[[12,13]],
    room:{ floor:0xb8a080, wall:0xe8f0f4, pattern:'stripe', accent:0xe28a2a, items:[['bed',-2,-2,0],['bench',1.8,-2.4,0],['crate',2.6,1,0],['rug',0,0.5,0],['plant',-2.6,1,0]] } },
  { id:'wren', acc:['beret'], accC:0x3a6ab0, name:'Wren', species:'fox', ears:'cat', fur:0xe8a070, muzzle:0xfff8f0, shirt:0xb8a0d8, cheek:0xf0a0c8, home:null, voice:560,
    personality:'dreamy', catch:'tralee', loves:['shell','flower'], likes:['fossil','bug'], homeHours:[[15,17]],
    room:{ floor:0xb8c8d8, wall:0xeef0fa, pattern:'dots', accent:0x7a8ad8, items:[['bed',-2,-2,0],['telescope',2.2,-2.2,-0.6],['rug',0,0.5,0],['monstera',-2.6,1.2,0],['desk',2.2,0.6,-Math.PI/2]] } },
  { id:'barley', acc:['scarf'], accC:0xc8a040, name:'Barley', species:'bear', ears:'round', fur:0x7a6a5a, muzzle:0xc8b8a0, shirt:0x4a6a4a, cheek:0xd98a7a, home:null, voice:250,
    personality:'gruff', catch:'harrumph', loves:['material','furniture'], likes:['fish','fruit'], homeHours:[[6,8],[18,19]],
    room:{ floor:0x8a6a48, wall:0xd8c8a8, pattern:'stripe', accent:0x4a6a4a, items:[['bed',-2,-2,0],['stove',2.2,-2.4,0],['armchair',1.4,0,-0.6],['bookshelf',0,-2.7,0],['crate',-2.6,1,0]] } },
  { id:'marigold', acc:['apron'], accC:0xfff0d0, name:'Marigold', species:'hedgehog', ears:'round', fur:0xa88a70, muzzle:0xf8ece0, shirt:0xf0b84a, cheek:0xf5a3b3, home:null, voice:680,
    personality:'caring', catch:'sweetpea', loves:['fruit','flower'], likes:['shell','furniture'], homeHours:[[8,10],[16,17]],
    room:{ floor:0xd8a878, wall:0xfff4e8, pattern:'check', accent:0xf0b84a, items:[['bed',-2,-2,0],['table',1.2,0,0],['stool',2.2,0.4,0],['stove',2.4,-2.4,0],['planter',-2.6,0.6,Math.PI/2],['rug',-0.4,1,0]] } },
];
export const ORIGINAL_RESIDENTS = ['pippa','bramble','lumi','otis','mabel','juniper','clover'];

/* ---------- Dialogue by personality ----------
   {p}=player name, {c}=catchphrase, {item}=gift name, {isle}=island name */
export const DIALOGUE = {
  cheerful: {
    morning:['Good morning, {p}! The air smells like adventure today, {c}!','Up early too? We are basically sunrise twins, {c}!'],
    day:['Oh! {p}! I was JUST thinking about you, {c}!','Hiii, {p}! Isn\'t {isle} the best island ever, {c}?'],
    evening:['The sky is going all peachy. Isn\'t that the best, {c}?'],
    night:['Ooh, a night walk? I love it when the stars come out, {c}!'],
    rain:['Puddles! Puddles everywhere, {c}! Best. Day. Ever.'], snow:['Snow! We should make snow buddies, {c}!'],
    home:['You came to visit! Make yourself at home, {c}!','Welcome to my burrow! Well, house. But it FEELS like a burrow, {c}.'],
    chat:['I tried counting all the flowers on the island. I got to 41 and then saw a butterfly.','If you find a really shiny shell, would you show me? I promise I will only stare at it a little.','I think the island hums at night. Have you heard it?','Bramble pretends to be grumpy, but he waved at a seagull yesterday. I saw it!','I want to plant a whole row of fruit trees someday. A fruit tunnel, {c}!','Otis challenged me to a race. I lost, but I found a ladybug, so who really won?'],
    again:['Hehe, talking to you twice in one day? Lucky me, {c}!','I am going to go look for ladybugs. Wanna race? Kidding, you would win.'],
    love:['For ME?! A {item}! I am going to treasure it forever and ever, {c}!'], like:['Ooh, a {item}! Thank you, {p}!'], meh:['Oh! A {item}. That is... very thoughtful, {c}!'],
    returnGift:['Wait wait wait, I have something for you too! Here!'], best:['You are my best friend on the whole island, {p}. Do not tell the butterflies.'],
    sleep:['Zzz... hop... hop... mmm... carrots...'],
  },
  gruff: {
    morning:['Mornin\'. You\'re up early. ...Good. {c}.'], day:['Oh. It\'s you, {p}. Fine weather for working, {c}.','Hm. Don\'t trample the grass. It\'s trying its best.'],
    evening:['Sun\'s going down. Don\'t stay out too late, {c}.'], night:['What are you doing up? ...Not that I care. Watch your step, {c}.'],
    rain:['Rain\'s good for the trees. Don\'t tell anyone I said something nice, {c}.'], snow:['Snow. Cold. Fine. I like it, {c}.'],
    home:['Wipe your feet. ...Fine, come in. {c}.','You found my place. Don\'t touch the stove.'],
    chat:['Fixed the wobbly plank on the dock. Somebody had to.','Pippa keeps leaving flowers on my porch. I put them in water. So they don\'t go to waste.','A good stick is hard to find. You find a good stick, you hold onto it.','Fish bite better near dawn and dusk. Not that I\'m giving you tips.','Get yourself a real axe. A flimsy one won\'t take a tree down.','Mabel brought me soup. I didn\'t ask. It was good soup.'],
    again:['We already talked. I\'m not a talking machine, {c}.','...Still here? Go catch a fish or something.'],
    love:['...This is a really good {item}. You didn\'t have to. Thanks, {c}.'], like:['Huh. A {item}. I\'ll find a spot for it.'], meh:['A {item}. ...Okay. I\'ll take it, {c}.'],
    returnGift:['Here. I made too many of these. Take one before I change my mind.'], best:['You\'re... alright, {p}. More than alright. {c}.'],
    sleep:['Snrrrk... {c}... five more minutes...'],
  },
  dreamy: {
    morning:['The morning light is all soft and gold today, {c}. Did you notice?'], day:['Oh, hello, {p}. I was listening to the waves. They have opinions, {c}.','Do you ever feel like the island is smiling? I do, {c}.'],
    evening:['This is my favorite hour. Everything glows a little, {c}.'], night:['The stars are out. I like to think they watch the island back, {c}.'],
    rain:['Rain is just the sky telling a very long story, {c}.'], snow:['Every snowflake is a tiny letter from the clouds, {c}.'],
    home:['Oh, you found my little nest. I was just looking at the stars, {c}.'],
    chat:['I dreamed the island was a big sleepy turtle. I hope it\'s comfortable.','Every shell is a tiny house someone moved out of. Isn\'t that sweet?','I found a fossil once that looked like a spiral staircase.','Do you think fish dream? I think they dream about being birds.','I\'m writing a poem about Bramble. It\'s mostly about his eyebrows.','Moths at night are just butterflies who like secrets.'],
    again:['We could just sit here a while, {c}. Quiet is nice too.','Mm. I\'m still thinking about what you said earlier, {p}. Or what I imagined you said.'],
    love:['A {item}... it\'s beautiful. I\'ll keep it by my window, {c}.'], like:['Oh, a {item}. That\'s lovely, {p}.'], meh:['A {item}. Hmm. I\'ll find a meaning for it, {c}.'],
    returnGift:['I was saving this for someone. I think it was you.'], best:['When I think of this island, I think of you, {p}.'],
    sleep:['...{c}... floating... zzz...'],
  },
  sporty: {
    morning:['Morning, {p}! Already did my laps around the island, {c}!','Rise and shine! Muscles don\'t build themselves, {c}!'], day:['Hey hey, {p}! Wanna do some stretches? No? Next time, {c}!','Perfect weather for a jog, {c}!'],
    evening:['Cooldown time. Very important. Never skip the cooldown, {c}.'], night:['Night run? Respect, {p}. Respect, {c}.'],
    rain:['Running in the rain builds character, {c}!'], snow:['Snow sprints! Great for the calves, {c}!'],
    home:['Welcome to the training center! Also my house. Same thing, {c}!'],
    chat:['I tried to carry a whole rock home yesterday. The rock won.','Catching bugs is basically cardio if you do it right.','Bramble says he doesn\'t exercise, but have you seen him chop wood? Power, {c}!','Big fish give the best workout. Reel hard, {p}!','Fun fact: I can do 40 push-ups. Unfun fact: I counted wrong. It was 14.','A sturdy net is like good shoes. Worth every clam.'],
    again:['Back for more? I like the energy, {c}!','Talk later, I gotta hydrate.'],
    love:['A {item}?! This is champion-tier, {p}! {c}!'], like:['Nice, a {item}! Thanks, teammate!'], meh:['A {item}... okay, I\'ll lift it as a weight, {c}.'],
    returnGift:['Team spirit! Here, take this!'], best:['You\'re my best training partner, {p}. Always, {c}.'],
    sleep:['Zzz... one more rep... zzz...'],
  },
  caring: {
    morning:['Good morning, {p}! Did you eat breakfast? You need your energy, {c}.'], day:['Oh, {p}, there you are. Wear a hat, the sun is strong today, {c}.','Have you been drinking water? Good. Good, {c}.'],
    evening:['Getting chilly. Don\'t forget a sweater, {c}.'], night:['Out this late? Be careful by the water, {c}.'],
    rain:['Come here, you\'re soaked! Dry off when you get home, {c}.'], snow:['Bundle up, {c}! Mittens and everything.'],
    home:['Come in, come in! I just made tea. Sit anywhere, {c}.','My door is always open for you, {c}.'],
    chat:['I knitted Bramble a scarf. He says he hates it. He wears it every day.','Lumi forgets to eat when she\'s stargazing. I leave muffins on her porch.','If you plant flowers, water them every day. They notice, {c}.','Clover napped through lunch again. I brought her a sandwich.','You\'re doing a wonderful job with the island, {p}. Really.','A full bag is a happy bag, but a bigger backpack is even happier.'],
    again:['Back again? I love the company, {c}.','Don\'t forget to rest, {p}. Resting is important too.'],
    love:['Oh, {p}, a {item}! You shouldn\'t have. I adore it, {c}.'], like:['A {item}, how lovely. Thank you, {c}.'], meh:['A {item}! It\'s the thought that counts, {c}.'],
    returnGift:['I made you something. Take it, take it.'], best:['You\'re like family to me, {p}. You know that, {c}?'],
    sleep:['Zzz... did everyone... eat... zzz...'],
  },
  elegant: {
    morning:['Good morning, {p}. The dew is simply exquisite today, {c}.'], day:['Ah, {p}. Lovely to see you looking so... outdoorsy, {c}.','The light today is very flattering, {c}.'],
    evening:['The golden hour, {c}. Everyone looks better in it. Even Bramble.'], night:['A moonlit stroll. How terribly romantic, {c}.'],
    rain:['Rain. My fur will be impossible, {c}.'], snow:['Snow does make everything look rather expensive, {c}.'],
    home:['Welcome to my humble home, {c}. Well. Not that humble.'],
    chat:['Fossils are the antiques of the earth, {c}. I collect them, naturally.','I rearranged my furniture four times this week. It\'s nearly right.','Otis invited me jogging. I declined. Gracefully.','A garden should look effortless. That takes a great deal of effort.','I adore a good bookshelf. It says you think, {c}.','Have you considered a lantern by your door? Lighting is everything.'],
    again:['Twice in a day? I\'m flattered, {c}.','I must go, darling. Places to be. Mostly my armchair.'],
    love:['A {item}. Oh, {p}, you have taste. I\'m impressed, {c}.'], like:['A {item}. Charming. Thank you, {c}.'], meh:['A {item}. How... rustic, {c}.'],
    returnGift:['Something for you, darling. Do display it properly.'], best:['You\'re my dearest friend, {p}. Don\'t let it go to your head, {c}.'],
    sleep:['Zzz... beauty sleep... do not disturb... zzz...'],
  },
  lazy: {
    morning:['Mmm, morning already? Wake me at lunch, {c}...'], day:['Oh hey, {p}. I was thinking about snacks. Still am, {c}.','Is it nap time? It feels like nap time, {c}.'],
    evening:['Dinner time is my favorite time. Then dessert time, {c}.'], night:['Midnight snack run? I\'m in, {c}.'],
    rain:['Rain is nature\'s way of saying stay inside and eat, {c}.'], snow:['Snow looks like sugar. I tried it. It\'s not, {c}.'],
    home:['Oh! Visitors! Sorry about the crates. They\'re full of snacks, {c}.'],
    chat:['I planted an apple tree so I can nap under it AND eat. Efficiency, {c}.','Otis keeps asking me to jog. I keep saying maybe. Maybe means no.','The best fish is a cooked fish. Just saying.','Mabel makes the best soup. I go over every day. By accident.','I found a fossil once. I used it as a pillow.','Do you think clouds taste like marshmallows? I need to know.'],
    again:['More talking? Okay, but I\'m lying down for it, {c}.','Zzz... oh! Sorry. Hi again.'],
    love:['A {item}! Is it edible? Doesn\'t matter, I love it, {c}!'], like:['A {item}, nice. Thanks, {p}.'], meh:['A {item}. Can I nap on it? Maybe, {c}.'],
    returnGift:['Here, I found this under my bed. It\'s yours now.'], best:['You\'re my favorite person to nap near, {p}. That\'s a big deal, {c}.'],
    sleep:['Zzzzz... more pie... zzzzz...'],
  },
};

export const PEDDLER = { name:'Fennick', greet:'Ribbit-ho, traveler! I wash up wherever the tide takes me. Today, that\'s here! Care to browse my rare finds?', voice:330 };

/* Events: small things that happen on certain days or times. */
export const EVENTS = [
  { id:'lantern-night', name:'Lantern Night', active:(d,h)=>d.getDay()===6 && (h>=18 || h<1), notice:'Lantern Night: paper lanterns drift over the sea on Saturday evenings.' },
];

/* =====================================================================
   v0.5 CONTENT: shops run by islanders, museum, home builder options
   ===================================================================== */

/* ---------- New shop furniture (tier = shop investment tier needed before it shows up in stock) ---------- */
// Tidepool Aquarium Supply
furn('fishtank','Little Fish Tank',1800,0.5,{shop:'aquarium',tier:0,...C});
furn('lifering','Life Ring Stand',900,0.4,{shop:'aquarium',tier:0,...C});
furn('anchor','Old Anchor',1500,0.55,{shop:'aquarium',tier:0,...C});
furn('shipwheel','Ship\'s Wheel',2400,0.5,{shop:'aquarium',tier:1,...U});
furn('buoylamp','Buoy Lamp',2000,0.4,{shop:'aquarium',tier:1,glow:true,...U});
furn('corallamp','Coral Lamp',3200,0.4,{shop:'aquarium',tier:2,glow:true,...R});
furn('bigtank','Grand Aquarium',9000,1.0,{shop:'aquarium',tier:3,...R});
// Sprig's Bug & Bloom
furn('terrarium','Bug Terrarium',1600,0.45,{shop:'garden',tier:0,...C});
furn('skep','Straw Bee Skep',1400,0.45,{shop:'garden',tier:0,...C});
furn('gnome','Garden Gnome',900,0.35,{shop:'garden',tier:0,...C});
furn('butterflyframe','Butterfly Frame',2200,0.45,{shop:'garden',tier:1,...U});
furn('mothlamp','Moth Lantern',2000,0.35,{shop:'garden',tier:1,glow:true,...U});
furn('rosearch','Rose Arch',3500,1.0,{shop:'garden',tier:2,...R});
furn('fountain','Garden Fountain',8000,1.0,{shop:'garden',tier:3,...R});
// Museum thank-you gifts (never sold)
furn('globe','Antique Globe',3000,0.45,{shop:'gift'});
furn('skeleton','Mini Dino Skeleton',6000,0.8,{shop:'gift'});
furn('statue','Explorer Statue',9000,0.6,{shop:'gift'});
// Mossby's gift
def('mossby_acorn',{ name:'Mossby\'s Acorn', kind:'sapling', plant:'oak', price:50, buy:0, model:{t:'sapling', sp:'oak'} });

/* ---------- Shops: each run by an islander. Skyrim-style: the general store buys anything at the standard price,
   specialists pay more for what they love and won't touch the rest. Investing (later in the game) upgrades them. ---------- */
export const SHOPS = {
  general:{ id:'general', name:'Pemberton\'s General Store', keeper:'pemberton', buys:null, hours:null,
    sell:[1.0,1.03,1.06,1.1], discount:[0,0.05,0.1,0.15], slots:[4,5,6,8],   // v1.36: thinner stock (was 6/8/10/12)
    tiers:['Market Stall','Corner Shop','General Store','Grand Emporium'],
    perks:['', 'One more furniture slot, rare pieces a little more often, 5% off, +3% when you sell', 'One more slot, rare pieces almost twice as often, very rare twice as often, 10% off, +6% when you sell', 'Two more slots, rare pieces over twice as often, very rare 3x as often, 15% off, +10% when you sell'] },
  aquarium:{ id:'aquarium', name:'Tidepool Aquarium Supply', keeper:'marlo', buys:['fish'], hours:[8,22],
    sell:[1.2,1.3,1.4,1.5], discount:[0,0.05,0.1,0.15], slots:[2,3,3,4],   // v1.36 (was 3/4/5/6)
    tiers:['Bait Shack','Aquarium Supply','Tidepool Aquarium','Grand Aquarium Hall'],
    perks:['', 'Fish sell for 130%, ship\'s wheels and buoy lamps', 'Fish sell for 140%, coral lamps', 'Fish sell for 150%, the Grand Aquarium'] },
  // v1.126: Sprig buys bugs and anything that grows: flowers, seeds, saplings and starts, crops, herbs, berries, fruit, weeds.
  // buys holds item kinds or single item ids. v1.127: her Sell all button (sellAll) takes bugs, flowers and crops (vegetables,
  // fruit, berries, herbs) but never seed packets, saplings, shrub starts or weeds, so it can't sell what you mean to plant.
  garden:{ id:'garden', name:'Sprig\'s Bug & Bloom', keeper:'sprig', buys:['bug','flower','seed','sapling','veg','herb','berry','fruit','weed'],
    buysName:'bugs and plants', sellAll:['bug','flower','veg','fruit','berry','herb'], sellAllName:'bugs, flowers and crops', hours:[8,22],
    sell:[1.2,1.3,1.4,1.5], discount:[0,0.05,0.1,0.15], slots:[2,3,4,5],   // v1.36 (was 4/5/6/8)
    tiers:['Seed Cart','Bug & Bloom','Bug & Bloom Greenhouse','Botanical Conservatory'],
    perks:['', 'Bugs and plants sell for 130%, saplings and moth lanterns', 'Bugs and plants sell for 140%, rose arches', 'Bugs and plants sell for 150%, garden fountains'] },
};
// Investing opens once you have a real house and you've done this much trade at the shop (buying plus selling).
export const INVEST = { cost:[0,70000,140000,280000], trade:50000, open:20000 };   // v1.131 cheaper tiers: the improvements between them cost clams too (improve-core.js). open: trade before "Need a hand?" starts

export const KEEPERS = {
  pemberton:{ id:'pemberton', acc:['beanie'], accC:0xf0c040, top:'overalls',  name:'Pemberton', species:'bear', ears:'round', fur:0x8a8a92, muzzle:0xf4f0ea, shirt:0x6a8a4a, cheek:0xe0a0a0, voice:300, stripe:true,
    greet:['Ah, a customer! Pemberton\'s buys anything and everything, friend. Fair prices, no fuss.','Morning! Or afternoon. Shopkeepers lose track. What can I do for you?'],
    night:['Shop\'s on the honor system after dark. Leave clams in the jar. I trust you.'],
    lock:'Tell you what. Keep doing business with me, and one of these days I might let you buy a share of the place.',
    invest:['A partner! Ha! I\'ll knock out the back wall this week.','You\'re a fine investor. I\'ve ordered fancier stock.','Grand Emporium! My grandmother would weep. Happy tears.'] },
  marlo:{ id:'marlo', acc:['beanie'], accC:0x2f8ac0,  name:'Marlo', species:'otter', ears:'round', fur:0x9a6a48, muzzle:0xe8d4bc, shirt:0x2f8ac0, cheek:0xf0a090, voice:560,
    greet:['Ahoy! Fish, tanks, salty knick-knacks. I pay top clam for anything with fins.','Welcome aboard! Bring me fish and I\'ll pay better than Pemberton ever will.'],
    refuse:'Sorry, mate, I only deal in fish. Pemberton\'s General Store takes everything else.',
    closed:'Closed. Tidepool Aquarium Supply opens at 8 AM.',
    lock:'Someday, once we know each other better, maybe you\'ll back a bigger shop?',
    invest:['You\'re backing me? Splash! I\'ll put up an awning and stock ship\'s wheels!','More tanks! More coral! You won\'t regret it.','A Grand Aquarium Hall! I\'m going to cry into a bucket.'] },
  sprig:{ id:'sprig', acc:['vest'], accC:0x3a5a8a,  name:'Sprig', species:'fox', ears:'cat', fur:0xe8803a, muzzle:0xfff4e8, shirt:0x7cb85a, cheek:0xf5a3a3, voice:640,
    greet:['Hi hi! Bugs and blooms, that\'s my whole world. I pay extra for bugs and for anything that grows!','Psst. I just got a terrarium in. It\'s beautiful. Want to see?'],
    refuse:'Oh, I only buy bugs and things that grow! Pemberton takes the rest.',
    closed:'Closed for the night. Bug & Bloom opens at 8 AM. (Shh, the beetles are sleeping.)',
    lock:'Keep coming by! One day I\'d love a partner to help me grow!',
    invest:['A partner! I\'ll build a little greenhouse!','More glass, more plants, more bugs! Thank you!','A conservatory. A whole conservatory. I need to sit down.'] },
  clementine:{ id:'clementine', acc:['bow'], accC:0xf08aa8,  name:'Clementine', species:'hedgehog', ears:'round', fur:0xa88a6a, muzzle:0xf4e6d4, shirt:0xe8a040, cheek:0xf0a0a0, voice:520,
    greet:['Town business, town business! What can I do for you?','Good to see you! The island is growing every day.','Oh! Hello! I was just sorting the mail by smell. Long story.'],
    first:['Oh, you must be the new face everyone is talking about! I\'m Clementine. I run the town.','Well, I run the tent. It\'s a very official tent.','The island\'s big projects come through me. Chip in a few clams and we\'ll turn this tent into a proper town hall! Nobody new will move here until the town looks like a town.','I also do home loans. When you\'re ready to move out of your tent, come talk to me.'] },
  thistle:{ id:'thistle', acc:['glasses'],  name:'Professor Thistle', species:'tortoise', ears:'none', fur:0x9ab07a, muzzle:0xd8e0b8, shirt:0x8a6a4a, cheek:0xe0b0a0, voice:200,
    greet:['Ah, welcome, welcome. Slowly now. Everything in here is very old. Including me.','Hello again! Have you brought something for the collection?'],
    night:['Mm? Oh. I was resting my eyes. The museum never closes. Neither do I, apparently.'],
    first:['A visitor! How marvelous. I am Professor Thistle, curator of this very empty museum.','Fish, bugs, fossils, beach finds. Bring me one of each kind and I will put it on display for the whole island.','Each donation is shown in here for good. Do come back often. I will be right here. I do not move quickly.'] },
};

/* ---------- Museum: every fish, bug, fossil and beach find gets a display. Gifts at milestones. ---------- */
export const MUSEUM = { kinds:['fish','bug','fossil','shell'], gifts:[[10,'globe'],[30,'skeleton'],[60,'statue']] };

/* ---------- Home builder ----------
   The house is a set of rectangular rooms on a 20 x 20 grid, up to four floors high. Outside, each cell is 1.25 m; inside, 2.4 m (cozy logic).
   The island was laid out around the original 7 x 6 lot (LW x LD); the grid sits so that lot is its front middle (OX, OZ: the grid
   square at the lot's center), and the house can only grow onto land that is free (no water, paths, other buildings or steep drops).
   Floor squares are bought with a home loan from Clementine at the town hall (one loan open at a time), on every floor alike.
   The first 9 squares are the base-model house, 50,000 clams. Styles you already own are free to switch. */
export const BUILD = {
  GW:20, GD:20, LW:7, LD:6, OX:9.5, OZ:17, SHIFT:[6,14], EC:1.25, IC:2.4,
  cellCost:n => n<=9 ? (n===1?5560:5555) : n<=12 ? 12000 : n<=24 ? 25000 : 40000,   // first 9 squares add up to 50,000 (the base-model house)
  walls:[['siding','Siding'],['plank','Board & batten'],['shingle','Shingles'],['brick','Brick'],['stone','Stone'],['stucco','Stucco'],['log','Log cabin'],['timber','Half-timbered']],
  roofs:[['gable','Gable'],['steep','Steep gable'],['hip','Hip'],['shed','Lean-to'],['flat','Flat'],['thatch','Thatch'],['mossy','Mossy shingles'],['gambrel','Gambrel']],
  doors:[['plank','Plank'],['arched','Arched'],['glass','French'],['dutch','Dutch']],
  windows:[['square','Square'],['tall','Tall'],['round','Round'],['arched','Arched'],['wide','Picture']],
  founds:[['stone','Stone'],['brick','Brick'],['wood','Wood lattice'],['none','None']],
  porches:[['none','None'],['step','Steps'],['deck','Deck'],['covered','Covered porch'],['veranda','Wide veranda']],
  chimneys:[['none','None'],['brick','Brick'],['stone','Stone'],['crooked','Crooked stone'],['wonky','Wonky brick'],['pipe','Bent stovepipe']],
  stories:[[1,'One story'],[2,'Two stories'],[3,'Three stories'],[4,'Four stories']],
  shutters:[[false,'No shutters'],[true,'Shutters']], boxes:[[false,'No flower boxes'],[true,'Flower boxes']], lamps:[[false,'No lamps'],[true,'Door lamps']],
  lights:[['none','No porch light'],['lantern','Carriage lanterns'],['sconce','Brass sconces'],['hanging','Hanging lantern'],['post','Lamp posts'],['string','String lights']],
  trellises:[['none','No trellis'],['ivy','Ivy trellis'],['rose','Climbing roses'],['wisteria','Wisteria'],['pea','Sweet peas']],
  balconies:[['none','No balcony'],['wood','Wood balcony'],['iron','Iron balcony'],['flower','Flower balcony'],['juliet','Juliet balcony']],
  ceilings:[['bulb','Simple bulb'],['pendant','Glass pendant'],['paper','Paper lantern'],['bulbs','Hanging bulbs'],['chandelier','Brass chandelier']],
  sconces:[['none','No wall lights'],['brass','Brass sconces'],['candle','Candle sconces'],['iron','Iron lanterns']],
  accents:[['none','No accent light'],['cove','Picture-rail glow'],['spots','Gallery spotlights'],['fairy','Fairy lights']],
  floors:[['wood','Wood planks'],['parquet','Parquet'],['tile','Checker tile'],['stone','Flagstone'],['carpet','Carpet']],
  papers:[['plain','Plain'],['stripe','Stripes'],['dots','Dots'],['check','Check'],['wainscot','Wainscot'],['brick','Brick']],
  wallColors:[0xfff1d6,0xffffff,0xf6e0c8,0xe8d0b0,0xf2c9b0,0xf0b8b0,0xd8e8c8,0xbfe0d8,0xc8d8f0,0xd8c8e8,0xa8b8c8,0x8a6a50,0x5a6a7a,0x3a4a3a],
  roofColors:[0xe0745a,0xb5523b,0x7a9a5a,0x2a5a4a,0x4a7ad8,0x2a3a5a,0x9a7ab8,0xe88aa8,0xd8b04a,0x6a5a50,0x3a3a40,0xf0e8d8],
  trimColors:[0xffffff,0xf2ead8,0x8b5e3a,0x5a4030,0x3a3a40,0x6a9ad8,0x2a5a4a,0xb5523b],
  doorColors:[0x8a5a3a,0x5a3a2a,0xe2483d,0x2f6ab0,0x3a8a5a,0xf0c040,0xe88aa8,0xffffff,0x3a3a40,0x6ac0c0],
  floorColors:[0xc99a6a,0xe8c49a,0x9a6a40,0x6a4a3a,0xd8d0c0,0x8a9098,0xe0a090,0x8ab0d8,0x9ac08a,0xc0a0d0,0xf0e0c0],
};

/* =====================================================================
   v0.9 CONTENT: Wendell the wizard (potions, moving buildings, shaping land) and islanders' favors
   ===================================================================== */
/* Potions: drink from your bag. Each lasts 10 real minutes and makes rare finds of one kind much more likely. */
def('potion_fish', { name:'Angler\'s Draught', kind:'potion', price:400, buy:3000, luck:'fish', mins:10, stack:10, model:{t:'potion', c:0x3aa6d8}, desc:'Rare fish bite far more often for 10 minutes.' });
def('potion_bug',  { name:'Fluttercharm Tonic', kind:'potion', price:400, buy:3000, luck:'bug', mins:10, stack:10, model:{t:'potion', c:0x7cc35a}, desc:'Rare bugs show up far more often for 10 minutes.' });
def('potion_dig',  { name:'Diviner\'s Elixir', kind:'potion', price:400, buy:3000, luck:'dig', mins:10, stack:10, model:{t:'potion', c:0xd8a040}, desc:'Rare fossils and beach finds turn up far more often for 10 minutes, and dig spots hide more swatch books.' });
def('potion_star', { name:'Lucky Star Elixir', kind:'potion', price:1200, buy:8000, luck:'all', mins:10, stack:10, model:{t:'potion', c:0xc8a0f0}, desc:'All three luck charms at once, for 10 minutes.' });
export const POTIONS = ['potion_fish','potion_bug','potion_dig','potion_star'];
def('parcel', { name:'Neighbor\'s Parcel', kind:'quest', price:0, stack:1, model:{t:'parcel'} });

export const WIZARD = { id:'wendell', name:'Wendell', voice:260,
  first:['Ah! So YOU are the one who answered the starfish wish. Splendid.','I am Wendell. Wizard, retired. Mostly retired. Semi-retired.','I brew luck potions, and for a fee I can move buildings and reshape the very land. Island magic is fussy, though. It needs a well-loved island to work with.'],
  greet:['Mm? Oh, hello. Mind the cauldron, it bites.','Back again! The stars said you would be. Or was it the pigeons?','Potions, spells, unsolicited advice. What will it be?'],
  night:['The stars are out. My best working hours, truthfully.'],
  moveLock:'Moving whole buildings takes a lot of island magic. The island isn\'t ready for that yet. Grow it a little and ask me again.',
  landLock:'Shaping land is the hardest magic of all. Not yet, not yet. The island will tell me when it\'s ready.',
  cast:['Hocus... focus... TERRA-FIRMA-RE-FORMA!','A wiggle of the staff, a pinch of star dust, and...','Stand back. Further. A little further. Perfect.'] };
// Wizard services. Moving prices follow New Horizons (your house 30,000; anything else 50,000). Land work is per cell.
export const MAGIC = { moveHome:30000, moveOther:50000, raise:1500, lower:1500, water:2500, fill:2500,
  unlockMove:{ cells:16, shops:2 }, unlockLand:{ cells:24, shops:3 } };

/* Favors: islanders ask for small things. Rewards are clams plus a chance at something rare.
   Story favors unlock things on the island. */
export const STORY = {
  wizard:{ who:'lumi', need:[['starfish',2],['sanddollar',1]],
    ask:['I keep seeing little sparkles near the plaza at night, {c}. Like someone magic is looking for a place to live.','They say wizards can\'t resist a wish made on starfish. Could you bring me 2 starfish and a sand dollar? They wash up on the beach.'],
    done:['You found them! Okay, okay. I\'m making the wish right now, {c}...','...','Did you feel that? The ground went all tingly! Look over there!'],
    gask:['I keep seeing little sparkles near the plaza at night, {c}. Someone magic might be looking for a place to live.','They say a wizard can\'t resist a wish made on starfish. Could you bring me 2 starfish and a sand dollar from the beach?'],
    gdone:['You found them! Here goes, {c}...','...','Did you feel that? Look over there!'] },
  beacon:{ who:'otis', need:[['iron',3],['wood',10]],
    ask:['Hey {p}! Ever notice the beacon stone up on the Portal Station is dark, {c}?','Traveling merchants use it to find islands. Bring me 3 iron nuggets and 10 wood and I\'ll get it burning again!'],
    done:['Perfect! A few whacks with the hammer and... she\'s glowing, {c}!','Merchants will be able to find us through the portal now. Keep an eye out for a cart!'],
    gask:['{p}, the old beacon on the Portal Station has gone dark, {c}. Merchants use it to find islands.','If you brought me 3 iron nuggets and 10 wood, I think I could fix it.'],
    gdone:['There! It\'s glowing again, {c}.','Merchants should start coming through the portal every few days.'] },
  swatches:{ who:'juniper', need:[['fossil',1],['lantern',1]],
    ask:['Darling, your house deserves better finishes, {c}. I have a cousin in the paint trade.','Bring me any fossil and a Garden Lantern, and I\'ll have her send you a few of her sample books.'],
    done:['Exquisite. My cousin will be thrilled, {c}.','Here, these swatch books are yours. Do use them with restraint.'],
    gask:['Your house could use some new finishes, {c}. I know someone in the paint trade.','Bring me any fossil and a Garden Lantern, and I\'ll have them send you a few sample books.'],
    gdone:['Thank you, {c}! They\'ll be thrilled.','Here, these swatch books are yours now.'] },
};
// Things islanders ask for. kind:'item' = a specific item, kind:'kind' = anything of that kind.
export const FAVOR_ASKS = [
  { kind:'item', id:'wood', n:[5,10], line:'Could you bring me {n} wood? I\'m fixing a wobbly chair, {c}.' },
  { kind:'item', id:'softwood', n:[4,8], line:'I need {n} branches for a little project. Don\'t ask what it is yet, {c}!' },
  { kind:'item', id:'stone', n:[3,6], line:'I\'m building a rock garden. Could you bring me {n} stones, {c}?' },
  { kind:'item', id:'clay', n:[2,3], line:'I want to try pottery! Could you find me {n} clay, {c}?' },
  { kind:'item', id:'iron', n:[1,2], line:'My gate hinge snapped. Could you bring me {n} iron nugget{s}, {c}?' },
  { kind:'item', id:'native', n:[3,6], line:'I\'m baking a pie. Could you bring me {n} {item}, {c}?' },
  { kind:'item', id:'coconut', n:[2,3], line:'I have a coconut craving. {n} coconuts, please, {c}!' },
  { kind:'item', id:'weed', n:[5,8], line:'Odd request, but I need {n} clumps of weeds for compost, {c}.' },
  { kind:'kind', id:'fish', n:[1,2], line:'I\'d love {n} fish for dinner. Any kind, {c}!' },
  { kind:'kind', id:'bug', n:[1,2], line:'I\'m sketching bugs. Could you bring me {n} bug{s}? Any kind, {c}.' },
  { kind:'kind', id:'fossil', n:[1,1], line:'I\'ve always wanted a fossil for my shelf. Any fossil, {c}.' },
  { kind:'kind', id:'shell', n:[2,3], line:'Could you bring me {n} beach finds? I\'m making a mobile, {c}.' },
  { kind:'kind', id:'flower', n:[2,4], line:'My vase is empty. {n} flowers would brighten things up, {c}.' },
  { kind:'catch', id:'fish', n:[1,1], line:'Have you ever caught a {item}? I\'d love to see one up close, {c}.' },
  { kind:'catch', id:'bug', n:[1,1], line:'I keep hearing about the {item}. Could you catch me one, {c}?' },
  { kind:'deliver', n:[1,1], line:'Could you take this parcel to {to} for me? I promised I\'d send it today, {c}.' },
];

/* =====================================================================
   v1.0 CONTENT: farming, cooking, the sled, new neighbors, islanders' gifts
   ===================================================================== */
/* ---------- Vegetables and herbs: plant seeds on grass (no shovel), water them, harvest when ripe.
   regrow: after picking, the plant grows back (tomatoes and herbs). Otherwise you pull up the whole plant. ---------- */
export const CROPS = {
  tomato:  { name:'Tomato',   price:120, days:4, n:[2,4], regrow:true,  c:0xe2483d, herb:false },
  carrot:  { name:'Carrot',   price:110, days:3, n:[2,3], regrow:false, c:0xf08a2a },
  potato:  { name:'Potato',   price:100, days:4, n:[3,4], regrow:false, c:0xc8a070 },
  pumpkin: { name:'Pumpkin',  price:300, days:5, n:[1,2], regrow:false, c:0xf0902a },
  lettuce: { name:'Lettuce',  price:110, days:3, n:[1,2], regrow:false, c:0x9ad86a },
  onion:   { name:'Onion',    price:100, days:3, n:[2,3], regrow:false, c:0xe8d8b0 },
  basil:   { name:'Basil',    price:90,  days:2, n:[1,2], regrow:true,  c:0x4f9a3a, herb:true },
  mint:    { name:'Mint',     price:90,  days:2, n:[1,2], regrow:true,  c:0x7cd8a0, herb:true },
  rosemary:{ name:'Rosemary', price:100, days:3, n:[1,2], regrow:true,  c:0x6a8a6a, herb:true },
  // v1.8 berries: perennial, you pick the berries and the plant stays. regrowTo: the stage it drops back to after picking.
  strawberry:{ name:'Strawberries', price:80, days:3, n:[2,4], regrow:true, regrowTo:2, c:0xe0303a, berry:true },
  blueberry: { name:'Blueberries',  price:90, days:4, n:[3,5], regrow:true, regrowTo:2, c:0x4a5ab8, berry:true },
  raspberry: { name:'Raspberries',  price:90, days:4, n:[2,4], regrow:true, regrowTo:2, c:0xd8406a, berry:true },
};
// v1.39: wheat for Barley's mill (Sprig sells it once the mill has a stone), and three crops that only come by post on Wren's trade routes
Object.assign(CROPS, {
  wheat:   { name:'Wheat',    price:50,  days:3, n:[3,5], regrow:false, c:0xe0b860, story:true },
  chili:   { name:'Chili',    price:160, days:4, n:[2,4], regrow:true,  c:0xd8302a, story:true },
  melon:   { name:'Melon',    price:420, days:5, n:[1,2], regrow:false, c:0x8ac850, story:true },
  corn:    { name:'Sweetcorn',price:140, days:4, n:[2,3], regrow:false, c:0xf0d040, story:true },
});
for (const [id,c] of Object.entries(CROPS)){
  const pid='crop_'+id;   // the plant is crop_x, the harvest is x
  PLANTS[pid]={ name:c.name, ptype:'crop', days:c.days, colors:[c.c], crop:id };
  def(id, { name:c.name, kind:c.herb?'herb':c.berry?'berry':'veg', price:c.price, model:{t:'furn', b:'v_'+id} });
  // v1.8: crop seeds stack to 99 and sell for little, since every harvest gives some back
  def(id+'_seeds', { name:(c.berry?c.name.replace(/ies$/,'y').replace(/s$/,''):c.name)+(c.herb?' Starts':' Seeds'), kind:'seed', plant:pid, price:10, buy:c.herb?320:id==='wheat'?120:240, stack:99, model:{t:'seed', sp:pid} });
  if (c.story){ ITEMS[id].story=true; ITEMS[id+'_seeds'].story=true; PLANTS[pid].story=true; }
}
/* ---------- v1.8: island seeds ----------
   Every island has a few crops that grow wild there: cheap and always in stock at the shops, and their seed packets turn up
   on the ground every day. Which ones is random per island, weighted by the island's terrain. */
export const SEED_TERRAIN = {
  flat:        { lettuce:3, strawberry:3, tomato:3, carrot:2, pumpkin:2, basil:2, onion:1, potato:1, mint:1, blueberry:1, raspberry:1, rosemary:1 },
  hilly:       { potato:3, carrot:3, raspberry:3, blueberry:2, onion:2, pumpkin:2, tomato:1, lettuce:1, strawberry:1, mint:1, basil:1, rosemary:1 },
  mountainous: { potato:3, blueberry:3, rosemary:3, onion:2, carrot:2, raspberry:2, mint:2, lettuce:1, pumpkin:1, strawberry:1, tomato:1, basil:1 },
  cliffs:      { rosemary:3, mint:3, tomato:2, strawberry:2, onion:2, basil:2, carrot:1, potato:1, lettuce:1, blueberry:1, raspberry:1, pumpkin:1 },
};
export const ISLAND_SEED_N = 4, ISLAND_SEED_BUY = 30;
export function islandSeedPool(seed, terrain){
  let s=(seed^0x5eed5)>>>0; const r=()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const w=Object.entries(SEED_TERRAIN[terrain]||SEED_TERRAIN.flat), out=[];
  while (out.length<ISLAND_SEED_N && w.length){ const tot=w.reduce((a,[,v])=>a+v,0); let x=r()*tot, k=0; while (k<w.length-1 && (x-=w[k][1])>0) k++; out.push(w.splice(k,1)[0][0]+'_seeds'); }
  return out;
}
/* v1.29 wildflowers: each island has 3 flower species that grow wild in little clumps. Picking a clump takes it whole:
   you get the flower and 1 to 3 of its seeds. Bloom Isle has every species. */
export const WILDFLOWER_N = 3, WILDFLOWER_SEEDS = [1,3];
export function islandFlowerPool(seed){
  let s=(seed^0xf10e5)>>>0; const r=()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const all=Object.keys(PLANTS).filter(k=>PLANTS[k].ptype==='flower' && !PLANTS[k].story), out=[];
  while (out.length<WILDFLOWER_N && all.length) out.push(all.splice(Math.floor(r()*all.length),1)[0]);
  return out;
}
/* ---------- v1.8: gardens. Building one is free; fences and decorations cost clams. per = clams per fence piece (one side of one square). ---------- */
export const GARDEN_FENCES = {   // v1.116 style -> the fence item that builds it (per = that item's price)
  rustic: { name:'Rustic fence',   item:'fence' },
  picket: { name:'Picket fence',   item:'fence_picket' },
  stone:  { name:'Stone wall',     item:'fence_stone' },
  hedge:  { name:'Boxwood hedge',  item:'fence_hedge' },
};
export const GARDEN_DECOR = {
  sign:      { name:'Garden sign',     price:500,  blurb:'A painted sign by the gate.' },
  scarecrow: { name:'Scarecrow',       price:1200, blurb:'Keeps an eye on things.' },
  lanterns:  { name:'Corner lanterns', price:1600, blurb:'Glow on the corners at night. Needs a fence.' },
  arch:      { name:'Flower arch',     price:2000, blurb:'Climbing roses over the gate.' },
};
/* ---------- Cooking: every recipe is listed from the start. Cook at a Wood Stove (anything) or a campfire (simple things). ---------- */
export const RECIPES = [
  { id:'grilled_fish',  name:'Grilled Fish',       need:[['fish',1]],                              fire:true },
  { id:'baked_potato',  name:'Baked Potato',       need:[['potato',1]],                            fire:true },
  { id:'roast_carrots', name:'Herb Roasted Carrots',need:[['carrot',2],['rosemary',1]],            fire:true },
  { id:'mint_tea',      name:'Mint Tea',           need:[['mint',2]],                              fire:true },
  { id:'garden_salad',  name:'Garden Salad',       need:[['lettuce',1],['tomato',1],['carrot',1]] },
  { id:'tomato_soup',   name:'Tomato Basil Soup',  need:[['tomato',2],['basil',1]] },
  { id:'veg_stew',      name:'Vegetable Stew',     need:[['carrot',1],['potato',1],['onion',1]] },
  { id:'pumpkin_soup',  name:'Pumpkin Soup',       need:[['pumpkin',1],['onion',1]] },
  { id:'fish_chips',    name:'Fish & Chips',       need:[['fish',1],['potato',2]] },
  { id:'fruit_tart',    name:'Fruit Tart',         need:[['fruit',3]] },
  { id:'coconut_curry', name:'Coconut Curry',      need:[['coconut',1],['carrot',1],['onion',1]] },
  { id:'berry_tart',    name:'Berry Tart',         need:[['berry',4]] },
  { id:'berry_jam',     name:'Berry Jam',          need:[['berry',3],['mint',1]],                 fire:true },
];
const KIND_VALUE = { fish:200, fruit:120, berry:90 };
for (const r of RECIPES){
  const v=r.need.reduce((a,[id,n])=>a+(ITEMS[id]?ITEMS[id].price:KIND_VALUE[id]||100)*n,0);
  def(r.id, { name:r.name, kind:'food', price:Math.round((v*1.5+100)/10)*10, stack:10, model:{t:'furn', b:'d_'+r.id} });
}
def('sled', { name:'Wooden Sled', kind:'gear', price:500, buy:3000, stack:1, model:{t:'furn', b:'sled'} });
// a campfire is now something you can build yourself
WOODWORK.push({ id:'campfire', mats:{ stone:4, wood:3, softwood:2 }, unlock:2 });
/* v1.34 woodworking pace. You start knowing 4 plans. v1.50: making 3 of them (any 3, so a missing stump can't hold you up)
   and 10 things in all teaches 6 more (10 known). After that plans come three ways: a batch of WOOD_BATCH at each milestone,
   plans you find or buy (one Woodworking Plan item per piece, WOOD_PLAN_PRICE), and studying a piece you own
   (from a shop or found) at the workbench, once a day. WOOD_ORDER is the order milestone batches come in.
   v1.50 milestones count VARIETY, not volume: each different piece counts for up to WOOD_PER_KIND of the times you make it
   (making 3 fences counts 3; making 300 fences still counts 3). At most WOOD_MS_PER_DAY milestone batches a day. */
WOODWORK.push(
  { id:'sidetable',    mats:{ wood:4, softwood:2 } },
  { id:'birdfeeder',   mats:{ wood:3, softwood:2 } },
  { id:'mailbox',      mats:{ wood:3, iron:1 } },
  { id:'rocker',       mats:{ wood:8, softwood:4 } },
  { id:'easel',        mats:{ softwood:6, wood:2 } },
  { id:'pottingbench', mats:{ wood:8, clay:2 } },
  { id:'hammock',      mats:{ softwood:4, wood:4, weed:6 } },
  { id:'bed',          mats:{ wood:10, softwood:4 } },
  { id:'rodrack',      mats:{ wood:5, softwood:2 } },
  { id:'porchswing',   mats:{ wood:10, iron:2 } },
  { id:'flowercart',   mats:{ wood:8, iron:1, clay:1 } },
  { id:'grandfather',  mats:{ wood:12, iron:3 } } );
export const WOOD_START = ['stool','fence','logpile','stumpstool'];
export const WOOD_TEN = ['signpost','birdhouse','crate','bench','workbench','campfire'];
export const WOOD_ORDER = ['planterbox','stumptable','table','sidetable','driftchair','stumpbench','chest','birdfeeder','mailbox','bookshelf','desk','stumpplanter',
  'rodrack','dresser','arbor','rocker','easel','stumplamp','pottingbench','hammock','bed','porchswing','flowercart','grandfather'];
// v1.50: milestones are variety points (was total things made: 25, 50, 100, 150, 250, 400, 600, 850, 1150, with 4 or 5 plans each).
// Each sits 6 points (two pieces made 3 times) below the most you could have from plans the milestones alone hand out,
// so you make nearly everything you know, a few times each, before more comes.
export const WOOD_TEN_KINDS = 3, WOOD_TEN_MADE = 10;   // different starting pieces made, and things made in all
export const WOOD_PER_KIND = 3;
export const WOOD_MILESTONES = [24, 33, 42, 51, 60, 69, 78, 87];
export const WOOD_BATCH = 3;
export const WOOD_MS_PER_DAY = 1;
export const WOOD_PLAN_PRICE = id => Math.round((1200 + ITEMS[id].price*3)/100)*100;
// (the Woodworking Plan items are made at the end of this file, once every furniture piece exists)
ITEMS.campfire.shop='rare';
// who loves a good meal
for (const R of RESIDENTS){ if (['lazy','caring'].includes(R.personality)) R.loves.push('food'); else R.likes.push('food'); }

/* ---------- A new neighbor's first hello ---------- */
export const ARRIVE = {
  cheerful:['Hi hi! I just moved in! Everything still smells like cardboard, {c}!','I\'m so happy to be here. Will you be my first friend on the island?'],
  gruff:['Hrm. You\'re the welcome committee? ...Fine. I just moved in.','Don\'t mind the boxes. I\'ll sort them. Eventually. {c}.'],
  dreamy:['Oh. Hello. I followed a shooting star here, and here I am, {c}.','My boxes are full of shells and old maps. I think I\'m going to like it here.'],
  sporty:['Hey! New neighbor here! Moved all my boxes in one trip, {c}!','This island has great jogging paths. We should race sometime!'],
  caring:['Oh, hello, dear! I just moved in. Have you eaten today, {c}?','I\'ll bake something once the oven is unpacked. You must come by.'],
  elegant:['Darling, I\'ve arrived. Do try to contain your excitement, {c}.','The house is small, but I have plans. Big plans. Wallpaper plans.'],
  lazy:['Oh hey. I just moved in. Moving is exhausting. Nap time, {c}.','If you need me, I\'ll be unpacking. Slowly. Very slowly.'],
};

/* ---------- Islanders' gifts: once they know you a little, neighbors share something useful.
   Not on day one: each has a day and friendship it waits for, and only one of these happens per day. ---------- */
export const MENTOR = [
  { who:'pippa', day:1, friend:3, give:[['tulip_seeds',3],['daisy_seeds',2]],
    lines:['{p}! I saved these for you, {c}! Tulip and daisy seeds!','Plant them by your door, and every morning they\'ll say hi to you. That\'s how flowers work. I\'m pretty sure.'] },
  { who:'mabel', day:2, friend:3, cook:true, give:[['tomato_seeds',3],['basil_seeds',2],['potato_seeds',2],['campfire',1]],
    lines:['{p}, dear, you look like you\'ve been living on fruit and nothing else, {c}.','Here. Seeds from my garden. Tomatoes, basil, potatoes. Plant them on grass and water them every day.','And take my old campfire. Grill a fish on it, or bake a potato. When you get a Wood Stove, you can make soups and stews too.','Every recipe I know is in your Cookbook now. Promise me you\'ll eat properly.'] },
  { who:'clover', day:3, friend:4, give:[['blanket',1],['native',3]],
    lines:['Mmm, {p}. I was going to nap on this, but then I thought... you need a nap more, {c}.','A picnic blanket. And some fruit. For snacks. During the nap. You\'re welcome.'] },
  { who:'lumi', day:4, friend:5, give:[['mothlamp',1],['potion_bug',1]],
    lines:['{p}, I made you something, {c}. A little lantern for the moths. They get lonely in the dark.','And this tonic... Wendell gave it to me, but I think the bugs would rather meet you.'] },
  { who:'otis', day:4, friend:4, winter:true, give:[['sled',1]],
    lines:['{p}! You know what snow means? SLED SEASON, {c}!','Here, take my spare sled. Hop on at the top of a hill and let gravity do the cardio!'] },
];

/* =====================================================================
   v1.19 CONTENT: wardrobe, 20 new furniture pieces, themed favors
   ===================================================================== */
import { OUTFITS_NEW, COLORS_NEW, ACCESSORIES } from './wardrobe-data.js';
/* ---------- Wardrobe: clothes go straight into your wardrobe (never your bag). Wear them from Menu > Change my look.
   shop:'clothes' = Pemberton's clothes rack (a few each day) and favors; shop:'favor' = only as a thank-you from an islander. */
const W_RAR = { c:8, u:4, r:1.8, v:1 };
const wear = (id, name, t, i, buy, r, shop='clothes') => def(id, { name, kind:'wear', wear:{ t, i }, price:0, buy, rarity:W_RAR[r], shop, stack:1, model:{ t:'wear', w:t, i } });
{ const O={ sailor:[2400,'u'], raincoat:[2800,'u'], cardigan:[2200,'c'], puffer:[3400,'u'], flannel:[1800,'c'], robe:[6000,'v','favor'], peacoat:[3800,'r'], pajamas:[1600,'c'], ruffle:[4200,'r'], varsity:[3600,'r','favor'],
    sundress:[2600,'c'], tutu:[3400,'u'], pinafore:[2800,'u'], skirtset:[2400,'c'], heartknit:[3000,'u'], gingham:[2600,'c'], princess:[7500,'r'] };
  OUTFITS_NEW.forEach((o,k)=>{ const [b,r,sh]=O[o.id]; wear('wo_'+o.id, o.name, 'outfit', 5+k, b, r, sh); });
  const CR={ Brick:'c', Mustard:'c', Sage:'c', Forest:'u', Navy:'u', Lavender:'u', Peach:'c', Mint:'c', Plum:'r', Cocoa:'c', Bubblegum:'c', Blush:'c', Cherry:'u' };
  COLORS_NEW.forEach(([c,n],k)=>{ const r=CR[n]; wear('wc_'+n.toLowerCase(), n+' dye', 'color', 10+k, r==='c'?800:r==='u'?1200:1800, r); });
  const A={ strawhat:[1400,'c'], sailorcap:[1800,'u'], pombeanie:[1200,'c'], wizardhat:[5000,'v','favor'], flowercrown:[2000,'u'], buckethat:[1500,'c'], tophat:[3200,'r'], anglercap:[2600,'u','favor'],
    ballcap:[1200,'c'], crown:[12000,'v','favor'], nightcap:[1600,'u'], roundspecs:[1600,'c'], shades:[1800,'u'], starshades:[2200,'u'], monocle:[4000,'r','favor'], goggles:[3000,'r'],
    pearls:[4800,'r'], puka:[1400,'c'], locket:[3600,'u'], bandana:[900,'c'], bowtie:[1100,'c'], longscarf:[1500,'c'], lei:[1600,'u'], moonstone:[4400,'r','favor'],
    rucksack:[3800,'u'], bwings:[9000,'v'], shellpack:[4200,'r'], cape:[5200,'r'], teddypack:[3600,'u','favor'], balloon:[1200,'c'],
    bow_pink:[900,'c'], bow_red:[900,'c'], bow_lav:[900,'c'], bow_mint:[900,'c'], bow_sky:[900,'c'], bow_white:[900,'c'], bow_dots:[1200,'u'], twinbows:[1400,'u'], bowband:[1500,'u'],
    heartshades:[1800,'u'], choker:[1200,'c'], neckbow:[1400,'u'], backbow:[2800,'r'] };
  ACCESSORIES.forEach(a=>{ const [b,r,sh]=A[a.id]; wear('wa_'+a.id, a.name, 'acc', a.id, b, r, sh); }); }
export const WEAR_IDS = Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='wear');

/* ---------- v1.19 furniture. shop:'favor' pieces only come as an islander's thank-you. ---------- */
furn('teaset','Tea Trolley',3200,0.55,U);
furn('knitbasket','Knitting Basket',1100,0.4,C);
furn('starlamp','Star Lamp',4800,0.4,{glow:true,...R});
furn('moonmobile','Moon Mobile',3600,0.45,{shop:'favor',rarity:FR.r});
furn('rodrack','Fishing Rod Rack',2600,0.55,{shop:'aquarium',tier:0,...C});
furn('carvebench','Whittling Bench',2800,0.7,{shop:'favor',rarity:FR.r});
furn('trampoline','Backyard Trampoline',6400,1.25,U);
furn('cloudbag','Cloud Beanbag',2200,0.6,U);
furn('eggchair','Hanging Egg Chair',7800,0.7,R);
furn('vanity','Vanity Table',5200,0.65,{glow:true,...R});
furn('candelabra','Silver Candelabra',3800,0.35,{glow:true,...U});
furn('flowercart','Flower Cart',4200,0.8,{shop:'garden',tier:1,...U});
furn('porchswing','Porch Swing',5600,1.1,R);
furn('pottingbench','Potting Bench',2400,0.7,{shop:'garden',tier:0,...C});
furn('ladybuglamp','Ladybug Lamp',2600,0.4,{shop:'garden',tier:1,glow:true,...U});
furn('divehelmet','Diving Helmet',6800,0.45,{shop:'aquarium',tier:1,...R});
furn('register','Brass Cash Register',5600,0.45,{shop:'favor',rarity:FR.r});
furn('mailsorter','Mail Sorting Shelf',3400,0.6,{shop:'favor',rarity:FR.r});
furn('curiocabinet','Curiosity Cabinet',9000,0.6,{shop:'favor',rarity:FR.v});
furn('cauldron','Bubbling Cauldron',8000,0.6,{shop:'favor',glow:true,rarity:FR.v});

/* ---------- v1.97 kitchen and living room furniture (Pemberton's daily stock, rolled by rarity like the rest) ---------- */
// kitchen
furn('kcounter','Butcher Block Counter',1200,0.62,C);
furn('kcabinet','Tiled Kitchen Counter',1100,0.62,C);
furn('ksink','Farmhouse Sink',2400,0.66,U);
furn('pumpsink','Copper Pump Sink',5800,0.6,{buyOnly:true,...R});
furn('range','Enamel Cook Range',3800,0.55,{glow:true,...U});
furn('breadoven','Brick Bread Oven',7400,0.7,{glow:true,buyOnly:true,...V});
furn('icebox','Retro Icebox',2900,0.45,U);
furn('pantry','Pantry Cupboard',2600,0.55,U);
furn('hutch','Dish Hutch',3200,0.62,U);
furn('potrack','Copper Pot Rack',2800,0.68,U);
furn('spicerack','Spice Shelf',750,0.38,C);
furn('kisland','Kitchen Island',3400,0.9,U);
furn('kstool','Counter Stool',650,0.28,C);
furn('kitchentable','Farmhouse Table',2600,0.95,U);
furn('kchair','Spindle Chair',750,0.32,C);
furn('churn','Butter Churn',950,0.3,C);
// living room and lounging
furn('sofa','Plush Sofa',3800,1.0,U);
furn('loveseat','Floral Loveseat',2200,0.75,C);
furn('chesterfield','Chesterfield Sofa',8800,1.0,{buyOnly:true,...R});
furn('recliner','Cozy Recliner',3400,0.6,U);
furn('wingback','Wingback Chair',2900,0.48,U);
furn('clubchair','Leather Club Chair',3100,0.52,U);
furn('chaise','Velvet Chaise Lounge',6200,0.9,{buyOnly:true,...R});
furn('daybed','Rattan Daybed',6800,1.05,{buyOnly:true,...V});
furn('sunlounger','Striped Sun Lounger',1400,0.95,C);
furn('deckchair','Canvas Deck Chair',900,0.4,C);
furn('adirondack','Adirondack Chair',1300,0.48,C);
furn('beanbag','Corduroy Beanbag',1100,0.5,C);
furn('pouf','Leather Pouf',700,0.32,C);
furn('coffeetable','Coffee Table',1200,0.62,C);
// v1.106 bathroom
furn('btoilet','Pull-Chain Toilet',1800,0.5,U);
furn('pedsink','Pedestal Sink',1100,0.42,C);
furn('bvanity','Washstand Vanity',2600,0.62,U);
furn('bathtub','Porcelain Bathtub',3400,0.95,U);
furn('shower','Glass Shower Stall',3600,0.62,U);
furn('towelrack','Towel Rack',600,0.42,C);
furn('bathmat','Fluffy Bath Mat',450,0.6,{flat:true,...C});
furn('bathshelf','Ladder Bath Shelf',900,0.4,C);
furn('hamper','Wicker Hamper',550,0.3,C);
furn('bmirror','Standing Mirror',1600,0.45,U);
furn('bathstool','Bath Stool',400,0.26,C);
furn('clawtub','Clawfoot Bathtub',8400,1.0,{buyOnly:true,...R});
furn('bathscreen','Stained Glass Screen',12000,0.75,{buyOnly:true,glow:true,...V});

/* Kitchen, living room and bathroom pieces you can make. None is known at the start: buy one from Pemberton and study it at a
   workbench (these can be studied any time, they don't use up the day's study), find or buy its Woodworking Plan, or get it in
   a milestone batch (they come after the older plans, cheapest first). Every one needs a Workbench.
   buyOnly pieces (a handful of rares and very rares) have no plan at all: Pemberton's shelf is the only way to get them, and
   they never turn up in treasure chests. */
export const HOME_WORK = [
  // kitchen
  { id:'kcounter',     mats:{ wood:4, stone:1, clay:1 } },
  { id:'kcabinet',     mats:{ wood:3, stone:1, clay:1 } },
  { id:'ksink',        mats:{ wood:4, clay:3, stone:1 } },
  { id:'range',        mats:{ iron:1, clay:2, stone:2, wood:2 } },
  { id:'icebox',       mats:{ wood:6, iron:1, clay:1 } },
  { id:'pantry',       mats:{ wood:6, softwood:2, iron:1 } },
  { id:'hutch',        mats:{ wood:8, clay:1, iron:1 } },
  { id:'potrack',      mats:{ wood:4, iron:1, clay:1 } },
  { id:'spicerack',    mats:{ wood:3, clay:1 } },
  { id:'kisland',      mats:{ wood:12, stone:3, clay:1 } },
  { id:'kstool',       mats:{ wood:4, softwood:2 } },
  { id:'kitchentable', mats:{ wood:8, iron:1 } },
  { id:'kchair',       mats:{ wood:5, softwood:2 } },
  { id:'churn',        mats:{ wood:5, clay:1 } },
  // living room
  { id:'sofa',         mats:{ wood:8, weed:12, iron:1 } },
  { id:'loveseat',     mats:{ wood:2, weed:6, iron:1 } },
  { id:'recliner',     mats:{ wood:6, weed:10, iron:1 } },
  { id:'wingback',     mats:{ wood:6, weed:8, iron:1 } },
  { id:'clubchair',    mats:{ wood:5, weed:8, iron:1 } },
  { id:'sunlounger',   mats:{ wood:6, softwood:4, weed:6 } },
  { id:'deckchair',    mats:{ wood:4, softwood:3, weed:4 } },
  { id:'adirondack',   mats:{ wood:10, softwood:4 } },
  { id:'beanbag',      mats:{ weed:12, softwood:4 } },
  { id:'pouf',         mats:{ weed:8, wood:2, softwood:1 } },
  { id:'coffeetable',  mats:{ wood:10, softwood:2 } },
  // bathroom
  { id:'btoilet',      mats:{ clay:3, wood:2 } },
  { id:'pedsink',      mats:{ clay:2, wood:1 } },
  { id:'bvanity',      mats:{ wood:6, clay:2, stone:2 } },
  { id:'bathtub',      mats:{ clay:3, iron:1, wood:2 } },
  { id:'shower',       mats:{ stone:2, clay:2, iron:1 } },
  { id:'towelrack',    mats:{ wood:3, softwood:2, weed:4 } },
  { id:'bathmat',      mats:{ weed:10 } },
  { id:'bathshelf',    mats:{ wood:6, softwood:2, weed:2 } },
  { id:'hamper',       mats:{ softwood:3, weed:5 } },
  { id:'bmirror',      mats:{ wood:4, seaglass:1 } },
  { id:'bathstool',    mats:{ wood:3, softwood:1 } },
];
export const HOME_SET = HOME_WORK.map(r=>r.id);
WOODWORK.push(...HOME_WORK);
// milestone batches hand them out after the older plans, cheapest first, with a milestone for every 3 (same 9-point spacing)
WOOD_ORDER.push(...HOME_WORK.map(r=>r.id).sort((a,b)=>ITEMS[a].buy-ITEMS[b].buy || a.localeCompare(b)));
while (WOOD_MILESTONES.length*WOOD_BATCH < WOOD_ORDER.length) WOOD_MILESTONES.push(WOOD_MILESTONES[WOOD_MILESTONES.length-1]+9);

/* ---------- Themed favors (v1.19) ----------
   Every islander, shopkeeper, Clementine, Professor Thistle and Wendell asks for things that fit who they are, and pays you
   back with something on theme. A favor is put together from: an opener, one of their asks, and a gift from their list.
   Ask types: item (a specific item; 'native' = this island's fruit), kind (anything of a kind), catch (a specific in-season
   critter), cook (a specific dish), deliver (a parcel to a neighbor), do (go do something n times; counted after you agree).
   do events: bug, bugnight, fish, chop, dig, water, plant, harvest, fruit, shell, weed, cook, craft, donate, sold, talk, gift, place, potion */
const A=(t,id,n,line,o={})=>Object.assign({ t, id, n, line }, o);
export const FAVOR_THEMES = {
  pippa:{ open:['Pippa is bouncing on her toes.','Ooh! {p}! Perfect timing, {c}!','I have the BEST idea and I need your help, {c}!'],
    asks:[ A('kind','flower',[3,5],'I\'m making flower crowns for everyone on the island! Could you bring me {n} flowers?'),
      A('do','bug',[3,5],'I want to count every bug on the island! Catch {n} bugs for my tally? You can keep them, I just want the number!'),
      A('item','native',[4,6],'Fruit tunnel planning meeting! I need {n} {item} as snacks. Very important.'),
      A('do','plant',[2,3],'Could you plant {n} things somewhere on the island? Flowers, trees, anything! More color!'),
      A('catch','bug',[1,1],'I saw a {item} in my dreams last night. Could you catch one so I know it\'s real?'),
      A('do','water',[5,8],'The flowers look thirsty! Could you water {n} plants for me?'),
      A('do','fruit',[6,10],'I\'m drying fruit for winter! Pick up {n} pieces of fruit from around the island?'),
      A('deliver',null,[1,1],'Could you take this to {to}? It\'s a surprise! Don\'t peek!'),
      A('kind','berry',[3,5],'Berry pancakes! I need {n} berries. Any kind!') ],
    gifts:['wa_flowercrown','porchswing','flowercart','ladybuglamp','wo_ruffle','wc_peach','wa_lei','wa_bwings','wa_balloon','tulipvase'],
    thanks:['YOU are the best, {c}! Here, I want you to have this!','Yay yay yay! Okay, okay, this is for you, {c}!'] },
  bramble:{ open:['Bramble grunts.','Hrm. You. Got a minute, {c}?','...Don\'t make a big deal out of this, {c}.'],
    asks:[ A('item','wood',[6,10],'Firewood\'s low. Bring me {n} wood. Winter doesn\'t wait.'),
      A('item','softwood',[4,6],'I\'m whittling. Need {n} branches. Straight ones, if you can.'),
      A('item','stone',[4,6],'Dock post needs a stone footing. {n} stones.'),
      A('item','iron',[1,2],'Hinge on my shed rusted through. {n} iron nugget{s}.'),
      A('do','chop',[6,10],'Chop {n} pieces of wood. Good for the arms. ...And I need kindling.'),
      A('do','fish',[2,4],'Catch {n} fish. Any kind. Keep them. I want to see if you have the patience.'),
      A('catch','fish',[1,1],'There\'s a {item} out there that keeps stealing my bait. Catch it.'),
      A('do','craft',[1,2],'Make {n} thing{s} at a workbench. Hands should know how to make things.'),
      A('kind','fish',[1,1],'Bring me a fish for supper. Any fish.') ],
    gifts:['carvebench','rodrack','wa_bandana','wo_flannel','wc_brick','wc_forest','wa_buckethat','logpile','wa_rucksack','stumpstool'],
    thanks:['...Good work. Take this. I mean it.','Hrm. Thanks. Here. Don\'t mention it, {c}.'] },
  lumi:{ open:['Lumi is gazing at nothing in particular.','Oh... {p}. I was hoping you\'d drift by, {c}.','The stars told me you\'d help with this, {c}.'],
    asks:[ A('kind','shell',[2,4],'I\'m writing a poem about the tide. I need {n} beach finds to read it to.'),
      A('kind','fossil',[1,1],'Could you bring me a fossil? I want to hold something older than the moon\'s stories.'),
      A('do','bugnight',[2,3],'Moths only come out at night. Could you catch {n} bugs after dark? I want to know they\'re safe.'),
      A('do','dig',[2,3],'Something is sleeping under the island. Dig up {n} cracks and see if it\'s awake?'),
      A('catch','fish',[1,1],'Do you think a {item} dreams? Catch one and we can ask it.'),
      A('do','shell',[3,5],'Walk the beach and pick up {n} beach finds. The sand likes to be visited.'),
      A('kind','flower',[2,3],'Could you bring me {n} flowers? I want to press them into my star book.'),
      A('do','donate',[1,2],'Professor Thistle\'s museum feels lonely. Could you donate {n} thing{s} to it?') ],
    gifts:['starlamp','moonmobile','wa_moonstone','wa_starshades','wa_cape','wc_lavender','wc_navy','telescope','wo_pajamas','wa_nightcap'],
    thanks:['You did it. The island feels a little brighter, {c}. This is for you.','Thank you... here. It was always meant to be yours, {c}.'] },
  otis:{ open:['Otis is doing lunges.','{p}! Perfect! I need a teammate, {c}!','Okay okay okay, challenge time, {c}!'],
    asks:[ A('do','bug',[4,6],'Bug sprint! Catch {n} bugs, go go go!'),
      A('do','fish',[3,5],'Reel training! Catch {n} fish. Big ones build big arms!'),
      A('do','chop',[8,12],'Chopping is the best workout. Do {n} chops, {c}!'),
      A('item','coconut',[2,3],'Post-workout coconut water! Bring me {n} coconuts!'),
      A('do','talk',[3,4],'Team spirit! Go say hi to {n} neighbors today!'),
      A('catch','bug',[1,1],'I raced a {item} yesterday and LOST. Catch one so I can study its technique!'),
      A('do','water',[6,8],'Watering can curls! Water {n} plants!'),
      A('item','native',[4,4],'Fruit is fuel! Bring me {n} {item}!') ],
    gifts:['trampoline','wo_varsity','wa_ballcap','wa_shades','wc_navy','wc_mustard','wo_puffer','wa_goggles','bench'],
    thanks:['That\'s a personal best, {c}! Here, your trophy!','Teamwork! You earned this, {c}!'] },
  mabel:{ open:['Mabel dusts flour off her paws.','Oh, {p}, dear! Do you have a moment, {c}?','I\'m in a bit of a pickle, {c}.'],
    asks:[ A('kind','veg',[2,4],'I\'m making soup for the whole island. Could you bring me {n} vegetables?'),
      A('kind','herb',[2,3],'My tea tin is empty. {n} herbs would be lovely.'),
      A('cook',null,[1,1],'Would you make me a {item}? I want to see if your cooking is as good as mine!'),
      A('do','cook',[1,2],'Cook {n} meal{s} for yourself, please. I worry you don\'t eat.'),
      A('do','harvest',[3,5],'Pick {n} things from a garden, dear. Fresh food is happy food.'),
      A('item','native',[3,5],'Pie season! Bring me {n} {item}.'),
      A('deliver',null,[1,1],'Could you run this soup over to {to}? It\'s still warm!'),
      A('do','water',[4,6],'Water {n} plants for me? My knees aren\'t what they were.') ],
    gifts:['teaset','knitbasket','wo_cardigan','wc_sage','wc_peach','wa_longscarf','wa_roundspecs','wickerbasket','ottoman'],
    thanks:['Oh, bless you, {c}. Here, take this. I insist.','You\'re a treasure, {p}. This is for you, {c}.'] },
  juniper:{ open:['Juniper sighs, beautifully.','Darling. I have a small request, {c}.','{p}, you have taste. I need it, {c}.'],
    asks:[ A('kind','fossil',[1,1],'My mantelpiece is bare. A fossil, darling. Any fossil.'),
      A('kind','furniture',[1,1],'I\'m redecorating. Bring me a piece of furniture. Surprise me.'),
      A('item','clay',[2,3],'I\'m trying sculpture. {n} clay, please. Fine clay.'),
      A('do','donate',[1,2],'A cultured island needs a cultured museum. Donate {n} piece{s} to Professor Thistle.'),
      A('do','sold',[5,8],'Clutter is the enemy of elegance. Sell {n} things you don\'t need, darling.'),
      A('catch','fish',[1,1],'I want a {item} for a still life. Bring me one.'),
      A('kind','flower',[4,6],'An arrangement for my foyer. {n} flowers, darling.'),
      A('do','place',[2,3],'Place {n} pieces of furniture, darling. Your home should say something.') ],
    gifts:['eggchair','vanity','candelabra','wa_pearls','wa_tophat','wo_peacoat','wc_plum','wa_locket','wa_crown','tiffany'],
    thanks:['Exquisite, {c}. A token of my appreciation.','You never disappoint, darling. This is yours.'] },
  clover:{ open:['Clover yawns.','Mmm, {p}... could you do me a teensy favor, {c}?','I would do this myself, but... nap, {c}.'],
    asks:[ A('kind','food',[1,1],'Snack emergency. Bring me something you cooked. Anything.'),
      A('item','native',[4,6],'I\'m out of {item}. Bring me {n}? I\'ll be right here. Lying down.'),
      A('item','coconut',[2,2],'Coconuts. Two of them. One for each paw.'),
      A('do','fruit',[5,8],'Pick up {n} pieces of fruit so I don\'t have to. You\'re a hero.'),
      A('kind','berry',[3,5],'{n} berries. For a pie I\'m thinking about making. Someday.'),
      A('do','weed',[4,6],'The weeds by my house are noisy. Pull {n} of them, please.'),
      A('cook',null,[1,1],'Have you ever made {item}? I\'d really like one. For the science of snacks.'),
      A('kind','fish',[1,1],'Grilled fish sounds good. Bring me any fish.') ],
    gifts:['cloudbag','hammock','wa_nightcap','wo_pajamas','wa_teddypack','wc_mint','wc_cocoa','blanket','ottoman'],
    thanks:['You did all that? I\'m tired just thinking about it. Here, {c}.','Mmm, perfect. This is for you. Don\'t wake me, {c}.'] },
  hazel:{ open:['Hazel is fizzing with excitement.','{p}! {p}! Got a sec, {c}?','Oh good, it\'s you! I need a hand, {c}!'],
    asks:[ A('kind','flower',[3,5],'I\'m making a flower garland for my door! Could you bring me {n} flowers?'),
      A('do','bug',[3,5],'Bug parade! Catch {n} bugs so I can cheer for them!'),
      A('item','native',[3,5],'I\'m baking a surprise! I need {n} {item}. Shh!'),
      A('do','plant',[2,3],'More color! Plant {n} things anywhere on the island!'),
      A('catch','bug',[1,1],'Have you ever seen a {item}? I have to see one up close!'),
      A('deliver',null,[1,1],'Could you take this to {to}? It\'s a thank-you card!'),
      A('kind','shell',[2,3],'I\'m decorating my windowsill. {n} beach finds, please!') ],
    gifts:['wa_flowercrown','flowercart','ladybuglamp','wc_peach','wa_balloon','tulipvase','porchswing'],
    thanks:['You\'re amazing, {c}! This is for you!','Yippee! Here, here, take this, {c}!'] },
  tobin:{ open:['Tobin is jogging in place.','{p}! Just the teammate I needed, {c}!','Ready for a challenge, {c}?'],
    asks:[ A('do','fish',[3,5],'Fishing drills! Catch {n} fish, any kind!'),
      A('do','chop',[6,10],'Chop {n} pieces of wood. Builds the shoulders!'),
      A('item','wood',[5,8],'I\'m building a pull-up bar. {n} wood, please!'),
      A('item','coconut',[2,3],'Recovery drink time! Bring me {n} coconuts!'),
      A('do','talk',[3,4],'Team spirit! Say hi to {n} neighbors today!'),
      A('catch','fish',[1,1],'A {item} beat me in a staring contest. Catch it so I can try again!'),
      A('kind','fish',[1,1],'Protein! Bring me a fish. Any fish!') ],
    gifts:['trampoline','wa_ballcap','wa_shades','wo_varsity','wc_mustard','bench','wa_goggles'],
    thanks:['Great hustle, {c}! You earned this!','Team player of the week, {c}! Here!'] },
  wren:{ open:['Wren is humming to the clouds.','Oh... {p}. You found me, {c}.','I had a little dream about you, {c}. You were helping me.'],
    asks:[ A('kind','shell',[2,4],'I\'m building a wind chime out of beach finds. {n} would be perfect.'),
      A('kind','fossil',[1,1],'Could you bring me a fossil? I want to hear what it remembers.'),
      A('do','bugnight',[2,3],'Catch {n} bugs after dark? I want to know who\'s awake at night.'),
      A('do','shell',[3,5],'Walk the beach and pick up {n} beach finds. The waves left them for someone.'),
      A('kind','flower',[2,4],'Could you bring me {n} flowers? I\'m painting them.'),
      A('catch','fish',[1,1],'I wonder what a {item} thinks about. Could you catch one?') ],
    gifts:['starlamp','moonmobile','wa_moonstone','wa_cape','wc_lavender','telescope','wa_nightcap'],
    thanks:['Thank you... this is for you, {c}.','The island hums a little louder now, {c}. Here.'] },
  barley:{ open:['Barley grunts.','Hrm. You there. Got a minute, {c}?','...I need a hand. Don\'t make it weird, {c}.'],
    asks:[ A('item','wood',[6,10],'Shed roof\'s leaking. Bring me {n} wood.'),
      A('item','stone',[4,6],'Need {n} stones for a garden wall.'),
      A('item','iron',[1,2],'My kettle handle snapped. {n} iron nugget{s}.'),
      A('do','craft',[1,2],'Make {n} thing{s} at a workbench. Hands should stay busy.'),
      A('do','chop',[6,10],'Chop {n} pieces of wood. I\'ll know if you don\'t.'),
      A('kind','furniture',[1,1],'Bring me a piece of furniture. Something sturdy.'),
      A('kind','fish',[1,1],'Supper. One fish. Any fish.') ],
    gifts:['carvebench','logpile','stumpstool','wa_bandana','wo_flannel','wc_forest','wa_rucksack'],
    thanks:['Hrm. Good. Take this.','...Thanks. Here. Don\'t mention it, {c}.'] },
  marigold:{ open:['Marigold is wiping her paws on her apron.','Oh, {p}, sweetpea! Have you a moment, {c}?','Could I trouble you for something, {c}?'],
    asks:[ A('kind','fruit',[3,5],'I\'m making jam for the whole island. {n} pieces of fruit, please!'),
      A('kind','veg',[2,4],'Stew night! Could you bring me {n} vegetables?'),
      A('cook',null,[1,1],'Would you cook me a {item}? I\'d love to taste your cooking.'),
      A('do','water',[4,6],'Water {n} plants for me? The garden\'s thirsty and so am I.'),
      A('kind','flower',[3,4],'{n} flowers for my kitchen table, please. It looks so bare.'),
      A('deliver',null,[1,1],'Could you run this pie over to {to}? Still warm!') ],
    gifts:['teaset','knitbasket','wo_cardigan','wc_peach','wa_longscarf','wickerbasket','ottoman'],
    thanks:['Oh, bless you, {c}. This is for you.','You\'re a dear, {p}. Take this, {c}.'] },
  pemberton:{ c:'friend', open:['Pemberton leans over the counter.','Psst. Partner. I\'ve got a job for you, {c}.','Business is business, {c}. And I need a hand.'],
    asks:[ A('do','sold',[6,10],'Shelves are looking bare. Sell me {n} things, any things!'),
      A('item','wood',[6,8],'I\'m building new shelves. {n} wood, please.'),
      A('kind','shell',[3,5],'Visitors love beach trinkets. Bring me {n} beach finds to stock.'),
      A('item','clay',[2,3],'Grandma\'s old jar cracked. I need {n} clay to fix it up.'),
      A('item','iron',[1,2],'The cash drawer is jammed. {n} iron nugget{s} should sort it.'),
      A('deliver',null,[1,1],'Special order for {to}. Could you deliver it? I\'d go myself, but the shop.'),
      A('kind','fruit',[4,6],'Fruit stand idea! Bring me {n} pieces of fruit, any kind.') ],
    gifts:['register','crate','wickerbasket','wa_bowtie','wa_buckethat','wo_flannel','wc_mustard','wc_brick','bookstack'],
    thanks:['Pleasure doing business, {c}! Here, on the house.','Ha! Grandma would approve. Take this, {c}.'] },
  marlo:{ c:'mate', open:['Marlo flips a shell coin.','Ahoy, {p}! Got a job for a sharp angler, {c}.','Splash! You\'re just who I needed, {c}.'],
    asks:[ A('do','fish',[3,6],'The tanks need livening up! Catch {n} fish. Keep \'em, I just want to see your form!'),
      A('catch','fish',[1,1],'A customer wants a {item}. Catch one for me?'),
      A('kind','fish',[2,2],'Restock time! Bring me {n} fish, any kind.'),
      A('kind','shell',[3,3],'I\'m decorating a new tank. {n} beach finds for the gravel, please!'),
      A('do','shell',[4,6],'Comb the beach for me. Pick up {n} beach finds.'),
      A('item','stone',[3,5],'I need {n} stones for a tidepool display.') ],
    gifts:['divehelmet','rodrack','wa_anglercap','wo_sailor','wa_sailorcap','wa_shellpack','wa_puka','wc_navy','wo_raincoat','shipwheel'],
    thanks:['Fair winds, {c}! Here\'s something from the back room.','Ha! You\'re a natural. Take this, {c}.'] },
  sprig:{ c:'hi hi', open:['Sprig is peering into a jar.','Oh! Oh! {p}! Can you help me with a little science, {c}?','Psst. The beetles say you\'re reliable, {c}.'],
    asks:[ A('do','bug',[3,6],'I\'m surveying the bug population! Catch {n} bugs for my count!'),
      A('catch','bug',[1,1],'I need a {item} for my terrarium notes. Could you catch one?'),
      A('kind','flower',[3,6],'Cross-pollination experiment! Bring me {n} flowers!'),
      A('do','plant',[2,4],'Plant {n} things anywhere on the island. Bees need options!'),
      A('do','water',[6,8],'Water {n} plants. Hydrated plants, happy bugs!'),
      A('do','weed',[3,6],'Pull {n} weeds for my compost heap, please!'),
      A('kind','bug',[1,2],'I\'m sketching wing patterns. Bring me {n} bug{s}?') ],
    gifts:['pottingbench','ladybuglamp','flowercart','wa_bwings','wa_strawhat','wc_sage','wc_mint','wa_flowercrown','terrarium','butterflyframe'],
    thanks:['For science, and for you! Thank you, {c}!','You\'re amazing! Here, this is yours, {c}.'] },
  clementine:{ c:'neighbor', open:['Clementine shuffles a stack of papers.','Town business! Official town business, {c}!','Oh good, {p}! The town needs you, {c}.'],
    asks:[ A('deliver',null,[1,1],'Official mail for {to}! Could you deliver it? The postal service is short-staffed. It\'s just me.'),
      A('do','talk',[3,5],'Community outreach! Say hello to {n} islanders today.'),
      A('do','weed',[5,8],'The plaza needs tidying. Pull {n} weeds, would you?'),
      A('do','plant',[2,4],'Beautification project! Plant {n} things around town.'),
      A('item','wood',[5,8],'The notice board needs repairs. {n} wood, please!'),
      A('do','gift',[1,2],'Neighborly kindness week! Give {n} gift{s} to islanders.'),
      A('kind','flower',[3,5],'Flowers for the town hall! {n} would be lovely.') ],
    gifts:['mailsorter','signpost','mailbox','wa_bowtie','wa_roundspecs','wo_cardigan','wc_peach','bench','wa_locket'],
    thanks:['On behalf of the whole town, thank you, {c}! Here!','Splendid civic work! This is for you, {c}.'] },
  thistle:{ c:'my dear', open:['Professor Thistle adjusts his glasses. Slowly.','Ah. {p}. I have a scholarly request, {c}.','Mm. Yes. A task for a curious mind, {c}.'],
    asks:[ A('do','donate',[1,3],'The collection grows slowly. Like me. Could you donate {n} new thing{s}?'),
      A('kind','fossil',[1,1],'I would like to study a fossil at my desk. Any one will do.'),
      A('do','dig',[3,5],'Field work! Dig up {n} cracks around the island. Science demands it.'),
      A('catch','fish',[1,1],'I\'m writing a paper on the {item}. A specimen would be most helpful.'),
      A('catch','bug',[1,1],'My notes on the {item} are incomplete. Could you catch one?'),
      A('kind','shell',[2,3],'Beach finds tell us about the currents. Bring me {n}, please.') ],
    gifts:['curiocabinet','globe','wa_monocle','wa_roundspecs','wo_peacoat','wc_cocoa','bookshelf','wa_bowtie','orrery'],
    thanks:['Fascinating work. Truly. Please accept this, {c}.','For the advancement of knowledge, and for you. Here, {c}.'] },
  wendell:{ c:'by my beard', open:['Wendell stirs the air with his staff.','Ah! The stars said you\'d come. They lie a lot, but not today, {c}.','A small errand, apprentice. Ahem. Friend, {c}.'],
    asks:[ A('item','clay',[2,3],'I need {n} clay for new potion bottles. The old ones keep exploding.'),
      A('kind','shell',[2,4],'Ground seashell is a fine catalyst. {n} beach finds, please.'),
      A('do','bugnight',[2,3],'Night bugs carry moonlight on their wings. Catch {n} after dark.'),
      A('item','weed',[4,6],'Weeds! Lovely, magical weeds. {n} of them.'),
      A('kind','fossil',[1,1],'Old bones, old magic. Bring me a fossil.'),
      A('do','potion',[1,1],'Test one of my potions for me. Drink {n}, and tell no one if you grow a tail.'),
      A('item','iron',[1,2],'The cauldron has a crack. {n} iron nugget{s}, quickly!'),
      A('catch','fish',[1,1],'One scale from a {item} is just what this spell needs.') ],
    gifts:['cauldron','candelabra','crystalball','wa_wizardhat','wo_robe','wa_cape','wa_moonstone','wc_plum','wc_lavender','starlamp'],
    thanks:['Splendid! Ahem. Your reward, as foretold, {c}.','Hocus pocus, a gift for you! I just handed it to you, but it\'s still magic, {c}.'] },
};
// "do" tasks: what to tell the player ({n} and {s} are filled in) and what each step is worth in clams
export const DO_TASKS = { bug:['Catch {n} bug{s}',250], bugnight:['Catch {n} bug{s} after dark',320], fish:['Catch {n} fish',300], chop:['Chop wood {n} time{s}',60], dig:['Dig up {n} crack{s}',200],
  water:['Water {n} plant{s}',60], plant:['Plant {n} thing{s}',150], harvest:['Harvest {n} crop{s}',100], fruit:['Pick up {n} piece{s} of fruit',110], shell:['Pick up {n} beach find{s}',110],
  weed:['Pull {n} weed{s}',50], cook:['Cook {n} meal{s}',300], craft:['Make {n} thing{s} at a workbench',400], donate:['Donate {n} thing{s} to the museum',600], sold:['Sell {n} thing{s}',60],
  talk:['Say hello to {n} neighbor{s}',90], gift:['Give {n} gift{s} to islanders',300], place:['Place {n} piece{s} of furniture',150], potion:['Drink {n} potion{s}',1500] };

/* =====================================================================
   v1.27 CONTENT: pen pal letters and trip finds.
   LETTERS are the only letters anyone can send (no free text). The server checks letter ids against this list
   when a letter is mailed to a friend, so keep the ids stable. {to} = who it's for, {p} = sender, {isle} = sender's island.
   ===================================================================== */
export const LETTERS = {
  hello:  { label:'Just saying hi',     text:['Dear {to},','Just a little note to say hello! Things are cozy over on {isle}. I hope your days are going nicely too.','Your pen pal, {p}'] },
  thanks: { label:'Thank you',          text:['Dear {to},','Thank you for being so kind. It really stayed with me, and I wanted you to know.','Gratefully, {p}'] },
  miss:   { label:'I miss you',         text:['Dear {to},','It\'s been a while and I keep thinking about our chats. I hope we see each other again soon.','Missing you, {p}'] },
  found:  { label:'Guess what I found', text:['Dear {to},','Guess what I found today! I thought of you right away, so I had to write.','Excitedly, {p}'] },
  visit:  { label:'Come visit',         text:['Dear {to},','If you ever find yourself sailing past {isle}, come say hi. The door\'s always open.','Hoping to see you, {p}'] },
  weather:{ label:'How\'s the weather', text:['Dear {to},','How\'s the weather out your way? Here it\'s the kind of day that makes you want to sit outside and do nothing at all.','Lazily, {p}'] },
  cheer:  { label:'Cheer up',           text:['Dear {to},','Just in case today was a long one: you\'re doing great. Really.','Cheering for you, {p}'] },
  gift:   { label:'A little something', text:['Dear {to},','I tucked a little something in with this letter. I hope it makes you smile.','Warmly, {p}'] },
  // v1.55: sent by the server when a friend invites you over from their Friends tab. sys letters can't be picked or mailed by players.
  invited:{ label:'You\'re invited', sys:true, text:['Dear {to},','I just invited you over to {isle}! Open Friends and tap Visit next to my island, or step through my arch in the Portal Station, whenever you like.','See you soon, {p}'] },
  // sent by the server when someone invites you by your exact name. Accept it in the mailbox to become friends.
  friendinvite:{ label:'An invitation', sys:true, text:['Dear {to},','Would you like to be friends? Come and visit me on {isle} whenever you like.','Hoping to see you, {p}'] },
};
export const LETTER_IDS = Object.keys(LETTERS).filter(k => !LETTERS[k].sys);

// The lighthouse keeper's thank-you (only found on boat trips)
furn('beaconlamp','Lighthouse Lantern',8000,0.4,{ b:'lantern', shop:'trip', rarity:FR.r, glow:true });
// A torn page in a bottle (opened where you find it, never kept in the bag)
def('bottle_note', { name:'Message in a Bottle', kind:'note', price:0, stack:1, model:{ t:'ticket', c:0xc8a060 } });

/* v1.48: what a crafted piece sells for follows what went into it.
   A piece made only from things you can gather all day (wood, branches, stone, weeds) sells for about its materials
   plus 15%, so crafting is a small bonus on top of chopping, not a money machine (3 fences from 2 wood paid 225).
   A piece that needs anything scarcer (iron, clay, stumps, planks, rare finds) keeps its old price, and never sells
   for less than its materials plus 15%. */
export const MASS_MATS = ['wood','softwood','stone','weed'];
export const CRAFT_MARKUP = 1.15;
export const matsValue = r => Object.entries(r.mats).reduce((a,[m,n])=>a+(ITEMS[m]?ITEMS[m].price:0)*n, 0) / (r.out||1);
export function repriceCraft(r){ const it=ITEMS[r.id]; if (!it || it.legendary) return;
  const v=matsValue(r)*CRAFT_MARKUP, mass=Object.keys(r.mats).every(m=>MASS_MATS.includes(m));
  it.price = mass ? Math.max(5, Math.round(v/5)*5) : Math.max(it.price, Math.round(v/10)*10); }
for (const r of WOODWORK) repriceCraft(r);

// v1.34: one Woodworking Plan item per piece that isn't a starting plan
for (const r of WOODWORK){ if (WOOD_START.includes(r.id) || WOOD_TEN.includes(r.id) || !ITEMS[r.id]) continue;
  def('wplan_'+r.id, { name:'Woodworking Plan: '+ITEMS[r.id].name, kind:'plan', learns:r.id, wood:true, price:Math.round(ITEMS[r.id].price*0.6/10)*10+100, rarity:FR.r, stack:1, model:{t:'plan', of:r.id} }); }

/* =====================================================================
   v1.44 SHOP REWARDS: what the top two tiers of each shop unlock, and the fishing tip-offs.
   Builders for every piece and flower here are in shoprare-models.js; the game side is in shoprare.js.
   ===================================================================== */
// Pemberton's back room (General Store and Grand Emporium): one piece a week, sold nowhere else
furn('jukebox','Seashell Jukebox',32000,0.5,{ shop:'backroom', glow:true, stack:1, ...V });
furn('sewingmachine','Treadle Sewing Machine',18000,0.55,{ shop:'backroom', stack:1, ...V });
furn('cuckooclock','Cuckoo Clock',22000,0.4,{ shop:'backroom', stack:1, ...V });
furn('steamtrunk','Steamer Trunk',16000,0.6,{ shop:'backroom', stack:1, ...V });
furn('pennyfarthing','Penny-Farthing',24000,0.7,{ shop:'backroom', stack:1, ...V });
furn('chesstable','Marble Chess Table',20000,0.55,{ shop:'backroom', stack:1, ...V });
furn('typewriter','Old Typewriter',15000,0.45,{ shop:'backroom', stack:1, ...V });
furn('hourglass','Grand Hourglass',28000,0.45,{ shop:'backroom', glow:true, stack:1, ...V });
export const BACKROOM = { ids:['jukebox','sewingmachine','cuckooclock','steamtrunk','pennyfarthing','chesstable','typewriter','hourglass'],
  minTier:99, planOdds:[0.25,0.25,0.25,0.5] };   // v1.131 the back room opens with Pemberton's Back Room Door improvement, not a tier   // chance each week that a rare woodworking plan is in the back room too, by General Store tier
// Marlo's rare shelf: one piece a day at Tidepool Aquarium (tier 3 of 4), two a day at the Grand Aquarium Hall
furn('jellylamp','Jellyfish Lamp',6500,0.4,{ shop:'aquarium', tier:2, special:true, glow:true, ...R });
furn('seahorsetank','Seahorse Column Tank',8800,0.45,{ shop:'aquarium', tier:2, special:true, ...R });
furn('nautiluslamp','Nautilus Shell Lamp',5800,0.4,{ shop:'aquarium', tier:2, special:true, glow:true, ...R });
furn('kelptank','Kelp Forest Tank',18000,1.0,{ shop:'aquarium', tier:3, special:true, ...V });
furn('portholetank','Porthole Aquarium',14000,0.55,{ shop:'aquarium', tier:3, special:true, ...V });
furn('octolamp','Octopus Lamp',12000,0.45,{ shop:'aquarium', tier:3, special:true, glow:true, ...V });
// Sprig's rare seeds: rare flower colors and a hybrid at the Greenhouse (tier 3 of 4); two more hybrids and a glowing night plant at the Conservatory
// sprig = shop tier that sells it, fk = color | hybrid | glow. story:true keeps them out of wildflowers and the everyday seed shelf.
const SPRIG_RARE = {
  bluerose:    { name:'Blue Rose',        days:4, colors:[0x4a7ae8], c2:0xc8dcff, shape:'bluerose',   sprig:2, fk:'color',  price:200, buy:900 },
  blacktulip:  { name:'Black Tulip',      days:3, colors:[0x2a1a30], c2:0x8a3a6a, shape:'blacktulip', sprig:2, fk:'color',  price:200, buy:900 },
  jadehyacinth:{ name:'Jade Hyacinth',    days:3, tall:0.5, colors:[0x3ac08a], c2:0xe8fff4, shape:'jadespike',  sprig:2, fk:'color',  price:200, buy:900 },
  rainbowpansy:{ name:'Rainbow Pansy',    days:2, colors:[0xe8503a,0xf8c030,0x5ac06a,0x4a7ae8,0x9a5ad8], shape:'rainbow', sprig:2, fk:'color', price:220, buy:1000 },
  starbell:    { name:'Starbell',         days:3, colors:[0x7a8af0], c2:0xffffff, shape:'starbell',   sprig:2, fk:'hybrid', price:260, buy:1200, of:'Bellflower and Lily' },
  sunburst:    { name:'Sunburst Daisy',   days:3, colors:[0xf8d040], c2:0xf06a2a, shape:'sunburst',   sprig:3, fk:'hybrid', price:320, buy:1500, of:'Daisy and Marigold' },
  peppermint:  { name:'Peppermint Poppy', days:2, colors:[0xffffff], c2:0xe8303a, shape:'peppermint', sprig:3, fk:'hybrid', price:320, buy:1500, of:'Poppy and Tulip' },
  lanternbloom:{ name:'Lantern Bloom',    days:4, tall:0.62, colors:[0x9af0ff], c2:0x3a6a8a, shape:'lantern',    sprig:3, fk:'glow',   price:400, buy:2000, night:true },
};
for (const [id,p] of Object.entries(SPRIG_RARE)){
  PLANTS[id] = Object.assign({ ptype:'flower', story:true }, p);
  def(id, { name:p.name, kind:'flower', price:p.price, story:true, sprig:p.sprig, fk:p.fk, glow:p.fk==='glow'||undefined, model:{t:'flower', sp:id} });
  def(id+'_seeds', { name:p.name+' Seeds', kind:'seed', plant:id, price:Math.round(p.buy/4), buy:p.buy, story:true, sprig:p.sprig, fk:p.fk, model:{t:'seed', sp:id} });
}
export const SPRIG_RARE_IDS = Object.keys(SPRIG_RARE);
// How many of the special things are on the shelf each day, by shop tier (index = tier 0..3)
export const RARE_SHELF = { aquarium:[0,0,0,1], garden:[0,0,1,2] };   // v1.131 plus the Rare Shelf, Deep Tank, Potting Bench and Rare Seed Table improvements
// Fishing tip-offs. Marlo's get sharper with Marlo's shop tier, Gill's with his boat (none, Rowboat... up to his best).
// Each day each of them has a fish tip and a fast tip, each in one named stretch of water (shoprare.js, zones in main.js).
// swap: chance a new shadow in the fish tip's water becomes the tipped fish while it's biting, by rarity.
// fast: in the fast tip's water fish come rate x as often (and near more at once), swim speed x faster with no dithering, are want more
//   likely to take the bait, and nibble at most nib times first. near: how close (units) counts as being at a tip's water for those.
// bias: share of new shadows put inside a tip's water while you're near it. quote: chance a top-level tip names an islander who saw it.
export const TIPS = { minRarity:0.8, maxRarity:3.5, swap:{ 'Uncommon':0.25, 'Rare':0.18, 'Very rare':0.12 },
  fast:{ rate:3, near:1, speed:2.2, want:0.25, nib:2 }, near:12, bias:0.6, quote:0.6 };   // tip fish: uncommon to very rare (no commons, no legendaries)
