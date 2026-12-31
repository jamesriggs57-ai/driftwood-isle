/* =====================================================================
   DRIFTWOOD ISLE WIKI: the hand-written guide pages.
   Item lists, prices, rarities and seasons are NOT written here: the catalog pages read them live from
   client/js/content.js (see wiki.js), so they are always current. This file holds everything else.

   KEEP THIS UP TO DATE. Whenever a game change touches something a player would look up (a new character,
   quest step, unlock requirement, price that lives in main.js, island type, odds, feature), update the matching
   page here in the same commit. See CLAUDE.md at the repo root.
   This is a player's guide: state how the game works now, matter of fact. No version numbers, no "was X",
   no "since v1.xx", no notes about old saves, no changelog.

   Each page: { id, group, title, html }. A page may also have data:'<table id>' to append a live table
   built in wiki.js. Writing rules: plain words, no em dashes, no emoji, only facts the code supports.
   ===================================================================== */


import { BIZ } from '../js/improve-core.js';
import { FARM_TIERS_WIKI } from './guide-data.js';

const tip = s => `<div class="tip"><b>Tip</b> ${s}</div>`;
// the improvement tables come from the same data the game uses (client/js/improve-core.js)
const EARN_TEXT = { trade60k:'60,000 clams of trade at the store', rarebuys15:'Buy 15 rare or better pieces from Pemberton', shares10:'Collect your shop shares 10 times',
  allshops3:'All three shops at their top tier', pb5:'Catch 5 fish bigger than your best of that fish', nightfish50:'Sell Marlo 50 fish between 8pm and 5am', reefThriving:'The reef reaches Thriving',
  bugs50:'Sell Sprig 50 bugs', nurse3:'Sprig\'s coral practice reaches its third step', showWon:'Win the flower show', picked150:'Russet picks 150 trees', isles3:'Russet picks on 3 of Wendell\'s isles',
  fruit1000:'Russet picks 1,000 pieces of fruit for you', harvest300:'Harvest 300 crops yourself', mill:'Barley\'s mill is grinding', stand30:'The farm stand has run for 30 days' };
const fmtN = n => n.toLocaleString('en-US');
function impTables(biz){ const B=BIZ[biz]; let h='';
  B.stages.forEach((st,i)=>{ const head = i<B.tierNames.length-1 ? `Before the ${B.tierNames[i+1]}` : `After the ${B.tierNames[B.tierNames.length-1]}`;
    h+=`<h4>${head}</h4><table class="t"><tr><th>Kind</th><th>Improvement</th><th>Cost or what it takes</th><th>What it does</th></tr>`;
    for (const sl of st){
      if (sl.type==='pick') sl.opts.forEach((o,k)=>{ h+=`<tr><td>${k?'or':'Pick one'}</td><td>${o.name}</td><td>${fmtN(o.cost)}</td><td>${o.effect}</td></tr>`; });
      else h+=`<tr><td>${{ buy:'Pay', ask:'Bring', earn:'Earned' }[sl.type]}</td><td>${sl.name}</td><td>${sl.type==='buy' ? fmtN(sl.cost) : sl.type==='ask' ? sl.needText[0].toUpperCase()+sl.needText.slice(1) : EARN_TEXT[sl.earn]||''}</td><td>${sl.effect}</td></tr>`; }
    h+='</table>'; });
  return h; }

const note = s => `<div class="note">${s}</div>`;
const steps = a => `<ol class="steps">${a.map(s=>`<li>${s}</li>`).join('')}</ol>`;

/* [id, full name, short tab label, one line for the home page] */
export const GROUPS = [
  ['start', 'Getting started', 'Start', 'Controls, clams, time and your first days'],
  ['island', 'Life on your island', 'Island', 'House, town, shops, tools, crafting and gardening'],
  ['magic', 'Wendell and new land', 'Wendell', 'The wizard, his isles and relics'],
  ['away', 'Trips, friends and mail', 'Trips & friends', 'Boat trips, island types, pen pals, visiting friends'],
  ['money', 'Income and investing', 'Money', 'Passive income and thank-you stakes'],
  ['stories', 'Island stories (quests)', 'Stories', 'Every islander\'s dream, step by step'],
  ['catalog', 'Catalog', 'Catalog', 'Every fish, bug, fossil, plant, item and piece of furniture'],
  ['done', 'Completing the game', '100%', 'The full checklist'],
];

export const PAGES = [

/* ============================== GETTING STARTED ============================== */
{ id:'welcome', group:'start', title:'Welcome to Driftwood Isle', html:`
<p>Driftwood Isle is a cozy island life game you play in the browser at <a href="../">vinatix.com</a>. You arrive with a tent, a few neighbors and a lot of open beach. From there you fish, catch bugs, dig fossils, grow gardens, build a house, fill a museum, grow a town, and eventually help every islander chase a dream of their own.</p>
<p>Catalog pages (fish, bugs, furniture and so on) are read straight from the game's own data, so their prices and seasons always match the game.</p>
<h3>Your first days</h3>
${steps([
 'Pick up what is lying around: branches, fruit, beach finds. Shake trees for fruit and sometimes a surprise.',
 'Buy a Flimsy tool or two from <b>Pemberton</b> at the general store (axe, shovel, net, rod, watering can).',
 'Sell to the right shop. Pemberton buys anything at the standard price; <b>Marlo</b> (Tidepool) pays more for fish and <b>Sprig</b> (Bug &amp; Bloom) pays more for bugs and anything that grows.',
 'Talk to everyone every day. Friendship opens favors, gifts, conversations and later the island stories.',
 'Visit <b>Clementine</b> at the town tent. She can loan you a base-model house (50,000 clams, no interest, pay back any time).',
 'Bring your first fish, bug, fossil and beach find to <b>Professor Thistle</b> at the museum.',
 'Chip in to turn the town tent into a Town Hall. Nobody new moves in until it is built.'])}
${tip('Everything unlocks quietly. Characters hint at what they want in their own words; there are no checklists. This guide spells it out.')}
`},

{ id:'controls', group:'start', title:'Controls', html:`
<h3>Computer</h3>
<table class="t"><tr><th>Key</th><th>Does</th></tr>
<tr><td>W A S D</td><td>Walk</td></tr><tr><td>E or Enter</td><td>Use, talk, pick up</td></tr>
<tr><td>Space</td><td>Swing your tool (chop, dig, cast, catch, water)</td></tr><tr><td>Q</td><td>Switch tool</td></tr>
<tr><td>B</td><td>Bike</td></tr><tr><td>G</td><td>Sled (winter)</td></tr><tr><td>I</td><td>Bag</td></tr><tr><td>Z / C</td><td>Turn the camera</td></tr><tr><td>N</td><td>Turn the camera back to north</td></tr><tr><td>Hold Shift, or X</td><td>Sneak: walk slowly so bugs don't notice you. X turns it on and off.</td></tr></table>
<p><b>Sneaking up on bugs.</b> A bug may fly or run off when you come close at a normal walk. Sneaking (hold Shift, or press X) slows you to 40% speed and you crouch a little; while you sneak, bugs never notice you, even when you clicked on one to walk to it. Standing still never scares them either. On a phone, push the joystick only a little to creep up the same way.</p>
<p><b>Sitting and lying down.</b> Tap a chair, stool, bath stool, toilet, bench, armchair, sofa, loveseat, recliner, deck chair, rocking chair, ottoman, pouf, beanbag, porch swing, hanging egg chair or picnic blanket and pick Sit to sit on it, facing away from its back (on a stool or other seat with no back, you face away from where you were standing). Beds, the hammock, the chaise lounge, the daybed and the sun lounger offer Lie down instead. Tap a table and pick Sit at the table to sit on the closest seat beside it, facing the table; the option only shows when a seat is next to it. Chairs and beds you design work the same way. Walking, tapping somewhere else, Swing or the Act button (E on a computer) gets you up again. When you visit a friend, tapping a seat sits you down straight away. Friends see you sitting too.</p>
<p>Drag to look around. Clicking the ground walks you there (turn it off in Menu &gt; Controls). Every key can be changed in Menu &gt; Controls.</p>
<p>Clicking one thing a tree or rock dropped (fruit, branches, wood, stone, clay, iron, and any rare find, plan or scroll from it) picks up everything else that same tree or rock dropped, as long as it fits in your bag. Pieces still falling go straight into your bag when they land. Pressing E picks up one thing at a time. Beach finds and things you dropped yourself are always picked up one at a time.</p>
<h3>Phone and tablet</h3>
<p>A joystick sits bottom left. The green <b>Act</b> button uses and talks; the orange <b>Swing</b> button shows whenever you hold a tool. You can switch to tap-to-walk and resize or move the controls in Menu &gt; Controls; the choice is remembered on that device.</p>
<p>Tapping one thing a tree or rock dropped picks up the rest of that drop too, the same as clicking on a computer. The Act button picks up one at a time.</p>
<p>Twist two fingers on the screen to turn the camera.</p>
<h3>Point and click</h3>
<p>Menu &gt; Controls &gt; <b>Point and click</b> (off at first) plays more like a classic point and click game. It is kept on that device only.</p>
<ul>
<li><b>Every option at once.</b> Right-click a thing on a computer, or touch and hold it on a phone, for a menu of everything you can do to it with any tool you own: a grown tree offers Shake and Chop, for example. Pick one and you walk over and get out the right tool yourself. Touching and holding open ground still walks you there in tap-to-walk.</li>
<li><b>Hold the Act or Swing button</b> for the same menu, for whatever the Act button would use right now. A quick tap still does the usual thing.</li>
<li><b>Hover</b> (computer). Pointing at a thing shows what a click does there, and how many other options it has.</li>
<li><b>Chop and Hit keep going.</b> A click that chops a tree keeps chopping until it falls (a flimsy axe stops once the wood is gone, since it can't fell). A click that hits a rock keeps hitting until it's tapped out for the day.</li>
<li><b>Queue.</b> Shift+click (computer), or "Add to queue" in the menu, lines jobs up and you walk from one to the next, with no limit on how many. A pill at the bottom shows what you're doing and how many jobs are left, with a Stop button.</li>
<li><b>Everything near.</b> "<i>Pick up everything near</i>", "<i>Pull everything near</i>" and the like take every one of the same kind of thing that takes the same action, and keep going: anything within about 14 m of you, then within 14 m of each of those, so a spread-out pile is one job, and things that drop while you work are picked up too. Picking things up stops when your bag is full. <b>Chop</b> and <b>Dig up</b> only go as far as 14 m from the thing you chose, so they can't clear the island. You start with the thing you chose, then always go to the nearest one left.</li>
<li><b>Shake and collect fruit.</b> On a tree that still has fruit, "<i>Shake and collect fruit here</i>" shakes it and puts the fruit straight in your bag, along with any fruit already lying under it. "<i>Shake and collect fruit on the island</i>" does that to every tree with fruit left, trees you planted included, until there are none left or your bag is full. You walk round garden fences and in and out through the gate. It starts with the tree you chose, then always goes to the nearest tree left with fruit, measured from the tree you just shook, so you work through the trees around you before heading anywhere else. A tree that's close in a straight line but a long way round (over a pond, behind a house) counts as far. You finish the island or isle you're on before crossing a bridge to one of Wendell's isles. If you can't get to a tree, it's tried again once the others are done. Trees that are already bare are skipped.</li>
<li>Walking with the keys or the joystick, or a plain click on something else, clears the queue.</li>
</ul>
<h3>The camera</h3>
<p>The camera turns all the way round, outdoors and indoors, and stays wherever you leave it. Walking always goes by the camera: push up and you walk away from it. Once the camera is turned off north, a small compass shows under the map button with its red tip pointing north; tap it (or press N) and the camera swings back to north.</p>
<p>Going into a building starts you at the room's usual view. Coming back out gives you the angle you had before, unless that would put the building between you and the camera; then it turns just far enough to see you at the door. The lighthouse stairs work the same way. After a spell or a story scene, the camera eases back to the angle you had.</p>
<p><b>Camera follows you</b> (Menu &gt; Controls, off at first). Outdoors, the camera stays locked directly behind your head, however fast you turn, standing still or walking. Dragging, two-finger turning or the turn keys let you look round while you hold them; let go and the camera snaps straight back behind you. While you keep pushing the joystick or holding a walk key you keep going the way you first pushed, even as the camera turns with you; let go and push again to steer by the new view.</p>
<p>The top bar keeps Bike, Build (near home), Bag and More. Book, Craft, Sled, Friends and Menu are under More.</p>
<h3>Graphics</h3>
<p>Menu &gt; Graphics is <b>Low</b> or <b>High</b>, and every device starts on Low. The choice is kept on that device only, so a phone can stay on Low while a computer runs High.</p>
<table class="t"><tr><th></th><th>Low</th><th>High</th></tr>
<tr><td>Resolution</td><td>The screen's own pixel size</td><td>Up to 1.5 times the screen's pixel size on sharp screens</td></tr>
<tr><td>Shadows</td><td>None</td><td>The sun casts shadows</td></tr>
<tr><td>Grass and clover</td><td>Half as thick</td><td>Full</td></tr>
<tr><td>Grass and flowers drawn out to</td><td>60 m</td><td>85 m</td></tr>
<tr><td>Clouds</td><td>Half as many</td><td>All</td></tr>
<tr><td>Rain and snow</td><td>Half the drops and flakes</td><td>Full</td></tr>
<tr><td>Dust, splashes and chimney smoke</td><td>Half as much</td><td>Full</td></tr>
<tr><td>Sea waves</td><td>Move 15 times a second</td><td>Move 30 times a second</td></tr></table>
<p>The game draws at most 30 frames a second on either setting.</p>
${tip('If the island stutters or your phone gets warm, stay on Low. Switch to High for sharper looks on a strong computer or tablet.')}
`},

{ id:'clams', group:'start', title:'Clams and selling', html:`
<p>Clams are the island's money. They can never be sent or traded between players.</p>
<h3>Where to sell</h3>
<table class="t"><tr><th>Shop</th><th>Buys</th><th>Rate</th></tr>
<tr><td>Pemberton's General Store</td><td>Anything</td><td>100%, up to 110% as you invest</td></tr>
<tr><td>Tidepool (Marlo)</td><td>Fish only</td><td>120%, up to 150% as you invest</td></tr>
<tr><td>Bug &amp; Bloom (Sprig)</td><td>Bugs and anything that grows: flowers, seeds, saplings and shrub starts, vegetables, herbs, berries, fruit and weeds</td><td>120%, up to 150% as you invest</td></tr>
<tr><td>Mabel's Tea Room (story)</td><td>Fruit, vegetables, herbs, berries, honey</td><td>150%</td></tr></table>
<h3>Selling several things at once</h3>
<p>In a shop's Sell tab, tap one thing to see what it's worth with <b>Sell 1</b> and <b>Sell all</b> buttons. Tap more things and each gets a green tick in its top-right corner: the bottom bar shows how many you picked and what they come to, and <b>Sell for</b> sells them all in one go. Picking several sells the whole stack of each. Tap a picked thing again to unpick it, or <b>Clear</b> to start over. Something a shop won't buy can't join the pile (Marlo won't take a bug), and anything that can't be sold stays out too. Marlo and Sprig also have a sell-all button. Marlo's sells every fish in your bag. Sprig's sells every bug, flower and crop (vegetables, fruit, berries and herbs), and leaves your seeds, saplings, shrub starts and weeds alone so you don't sell what you mean to plant. Fruit counts as a crop, so put any fruit you mean to plant in a chest first.</p>
<p>Once it opens, the tea room pays 150% for fruit, vegetables, herbs and berries: as much as Sprig at her top tier, and more before that.</p>
<p>A small brown check in an icon's top-left corner means that fish, bug, fossil or beach find is already in the museum, so it's safe to sell. No check means the museum doesn't have one yet.</p>
<p>The tea room works the same way: tap rows to pick them, or <b>Pick all</b>, then sell them together.</p>
<p>To see what something is worth, hover over it in your bag or in a storage chest with a mouse. On a phone, tap it in your bag, or press and hold it (in your bag or in a chest) and the note fades a moment after you let go. It shows the most any shop pays for it today (with your shop upgrades and the size of a catch counted) and who pays that. Story items say they can't be sold.</p>
<h3>The fruit market</h3>
<p>Selling lots of one fruit floods the market, and the price of that fruit drops for a while. Every shop and the tea room share the same market, so selling somewhere else doesn't help.</p>
<ul>
<li>The first 30 or so pieces of a fruit sell at the full price.</li>
<li>After that each piece pays a little less than the one before. A big pile is priced piece by piece, and the total in the Sell button already counts the drop.</li>
<li>The price never falls below 30% of normal.</li>
<li>Other fruit count half. Selling a pile of pears lowers the price of peaches a bit too, but not as much as pears.</li>
<li>A Perfect fruit counts as two of its fruit.</li>
<li>The market recovers on its own: half the drop is gone after a day, and most of it by the time your trees have fruit again 3 days later.</li>
<li>Pemberton, Sprig and the tea room tell you when they've had a lot of one fruit and what they can pay for it now, and again once it's back to full price.</li>
<li>Cider, honey, crops and everything else aren't part of the market. Russet's cider press is a good way to use fruit while the price is low.</li></ul>
<table class="t"><tr><th>Foreign fruit sold at once (tea room)</th><th>About</th></tr>
<tr><td>45 of one kind</td><td>16,400 (full price 16,875)</td></tr>
<tr><td>120 of one kind</td><td>34,900 (45,000)</td></tr>
<tr><td>300 of one kind</td><td>66,000 (112,500)</td></tr>
<tr><td>300, 100 each of 3 kinds</td><td>72,700 (112,500)</td></tr></table>
<h3>Good money makers</h3>
<ul>
<li><b>Foreign fruit.</b> Your island has one native fruit. Other fruit sells for 250 each (native 100, coconut 150). Plant foreign fruit you bring back from trips and orchards pay for themselves. Lots of one fruit sells for less for a while (see The fruit market above), so planting a few kinds helps.</li>
<li><b>Rare fish and bugs</b>, sold to Marlo and Sprig rather than Pemberton.</li>
<li><b>Cooking.</b> Dishes sell for about 1.5x their ingredients plus a bit.</li>
<li><b>Cay Bay fish</b> once the reef is growing: about double a sea fish of the same rarity.</li>
<li><b>Passive income and stakes</b> later on (see Income).</li></ul>
${note('Guest mode caps your wallet at 10,000 clams. Make an account to lift it.')}
`},

{ id:'time', group:'start', title:'Time, seasons and weather', html:`
<p>The island runs on real time, taken from the server (changing your phone's clock does nothing). Days reset overnight: fruit, dig spots, beach finds, shop stock and favors refresh, and builders finish projects.</p>
<p>Seasons follow the real month, and many fish and bugs only appear in certain months and hours (see the Fish and Bugs catalog). Some bugs only come out in the rain. Trees turn in autumn, and in winter their leaves dry to brown but stay on; snow brings out the sled.</p>
<h3>Events</h3>
<ul><li><b>Lantern Night</b>: paper lanterns drift over the sea on Saturday evenings.</li></ul>
`},

{ id:'guest', group:'start', title:'Guest mode vs an account', html:`
<table class="t"><tr><th></th><th>Guest</th><th>Account</th></tr>
<tr><td>Saved</td><td>In this browser only</td><td>On the server, any device</td></tr>
<tr><td>Island</td><td>Pick Village, Spread out or Highlands</td><td>Island maker: terrain (Flat, Hilly, Mountainous, Cliffs) and town (Dense, Suburbs, Spread out)</td></tr>
<tr><td>Wallet</td><td>Up to 10,000</td><td>No cap</td></tr>
<tr><td>Finds</td><td>Common and uncommon only</td><td>Everything</td></tr>
<tr><td>House</td><td>Up to 12 squares, fewer styles</td><td>Up to 20 x 20, four floors</td></tr>
<tr><td>Friends, trips, loans, income</td><td>No</td><td>Yes</td></tr></table>
<p>Sign in with an emailed 6-digit code, no password. The same account works for every game on vinatix.com, so signing in or out of one does it for all of them. Making an account can carry your guest island over, or start fresh in the island maker. Hilly, mountainous and cliff islands get a waterfall.</p>
<h3>Saving</h3>
<p>An account island saves online as you play. On your own it saves about once a minute (every 30 seconds on a visit or boat trip). With someone else on the island it saves a couple of seconds after each change, so everyone sees the same island. It also saves right away when you switch apps, close the game, travel, trade, send mail or open a gift. Every change is kept in your browser straight away too, so if the game closes before it saves, you carry on from where you were the next time you open it on that device, as long as the island wasn't saved from another device in between.</p>
<h3>Playing on more than one device</h3>
<p>An account island is the same on every device. If you play on one device while the game is still open on another, the other one notices when you go back to it or when it next tries to save: it shows a short note, saves nothing, and reloads your newest save. Anything done in that older tab after you switched is not kept, so your progress on the device you were really playing on is never undone.</p>
<h3>Playing offline</h3>
<p>Open the game once with a connection and it keeps a copy of itself on your device. After that it opens with no connection too, including from an icon on your home screen (in Safari: Share, then Add to Home Screen).</p>
<p>Offline, a guest island plays as normal. An account island opens from the copy last saved on that device, with a note that you're offline. Everything you do is kept on the device and saved online on its own once you're connected again, without reopening the game. Friends, visits, mail and the island maker need a connection. If you play the same account on another device while this one is offline, the other device's save wins and the offline changes are not kept.</p>
<h3>Loading</h3>
<p>When you open the game, a loading screen shows while it signs you in and builds your island, then you go straight in. The name and island boxes only appear when you're starting a brand new island. Boat trips, visits to a friend and sailing home show a <b>Sailing to</b> screen with the island's name instead, and drop you onto the island when it's ready. If loading takes longer than 25 seconds, a <b>Reload</b> button appears.</p>
<p>In the island maker, <b>Reroll</b> makes a whole new island, not the same one turned round: the shape of the coast (bays and headlands), where the hills and the river's spring are, where the shops and houses go, and which way Wendell's isles will rise. The preview shows the island as it will be, with the far shore.</p>
`},

/* ============================== ISLAND LIFE ============================== */
{ id:'house', group:'island', title:'Your house', html:`
<h3>Getting a house</h3>
<p>You start in a tent. Clementine (town tent or town hall) loans you a <b>base-model house</b>: one 3 x 3 room, 9 floor squares, for 50,000 clams. It is built on the spot. No interest and no due date; pay any amount at the town hall.</p>
<h3>Growing it</h3>
<p>Draw new rooms in the builder (Build button near home). New floor squares go on a new loan, on any floor. Rules:</p>
<ul><li>One loan at a time: pay it off before borrowing again.</li>
<li>Each loan covers at most 9 new squares.</li>
<li>Squares get pricier as the house grows:</li></ul>
<table class="t"><tr><th>Square number</th><th>Price each</th></tr>
<tr><td>1 to 9</td><td>about 5,555 (50,000 total)</td></tr><tr><td>10 to 12</td><td>12,000</td></tr>
<tr><td>13 to 24</td><td>25,000</td></tr><tr><td>25 and up</td><td>40,000</td></tr></table>
<p>The grid is 20 x 20, up to four floors. Upper floors need a Height style (Two, Three or Four stories). The house only grows onto free land; water, paths, slopes and other buildings are shaded out. Layout changes cost a 50-clam remodel fee each (undoing a change is free). Roof direction, moss, trellises and lighting are free.</p>
<h3>Doors and inside walls</h3>
<p>In the builder's <b>Doors &amp; walls</b> tool, tap the wall between two rooms to switch it between a doorway, open (no wall) and a solid wall. Tap a front-facing outside wall to move the front door.</p>
<p>You can also put walls inside a single room, along the grid's dotted lines, to close off a corner, a closet or a hallway. A room split this way keeps its one roof. Tap a dotted line for a wall, tap it again for a wall with a doorway, and a third time to take it out. Press and drag along a line to put up (or take down) a long wall in one go. Every square has to stay reachable from the front door (or from the stairs on upper floors), so the builder won't let you seal a space off. Inside walls count toward the remodel fee as one change for every 4 squares of wall. When a room moves, its inside walls move with it.</p>
<h3>Styles</h3>
<p>Walls, roofs, doors, windows, porches, foundations, chimneys, floors, wallpaper and add-ons are <b>owned</b> styles. Switching between ones you own is free. Get new ones from:</p>
<ul><li>Pemberton's <b>Home Goods</b> rack (3 new things a day, more as the store grows). "Try it on" previews it on your house.</li>
<li><b>Swatch books</b> from digging and neighbor gifts, and Juniper's swatch favor (any fossil plus a Garden Lantern).</li>
<li>The <b>paint mixer</b> (22,500, sometimes on the rack) lets you mix any color.</li></ul>
<p>Once you own Mossy shingles you can paint moss onto any roof. Each room has a free light with brightness and warmth sliders; ceiling lights, sconces and accent lights are bought.</p>
<h3>Rugs</h3>
<p>Rugs and picnic blankets lie flat, so you can place them under furniture: a rug can go down beneath a table or bed that's already there, and furniture can go on top of a rug. Only walls, buildings and fences stop a rug. Overlapping rugs stack, with the newest on top.</p>
<h3>Storage</h3>
<p>The <b>Storage Chest</b> holds 40 stacks. Pemberton stocks it about half the days (2,400), or make it at the workbench (8 wood, 2 iron).</p>
<p>The bag and every chest have a <b>Sort</b> button. It groups things by kind (materials first, then seeds, crops, food, fish, bugs, fossils, furniture and so on), puts them in name order and tops up part stacks of the same thing. Things with their own details, like a bug's size, stay as they are. The Wooden Crate is decoration and holds nothing.</p>
<p>Every icon in your bag, a storage chest and a shop's Sell tab has the thing's name under it, cut short with ... if it runs past two lines. Plans and scrolls show <b>Plan:</b> or <b>Scroll:</b> and what they're for, and boat tickets show just the island they go to. The full name is in the bottom bar when you tap it, and in the note when you hover or press and hold.</p>
<p>A chest set right beside a crafting spot feeds it. See <a href="#tables">Crafting tables</a>.</p>
`},

{ id:'town', group:'island', title:'The town and Clementine', html:`
<p>Clementine the hedgehog runs the town from a tent near the plaza. Chip in clams to upgrade it; builders work overnight.</p>
<table class="t"><tr><th>Tier</th><th>Cost</th><th>Needs</th><th>Opens</th></tr>
<tr><td>Town Tent</td><td>Start</td><td></td><td>Home loans</td></tr>
<tr><td>Town Hall</td><td>60,000</td><td>A house of your own</td><td>New islanders, a fountain, flower beds and benches in the plaza, passive income characters, many stories, a bigger Driftwood Festival</td></tr>
<tr><td>Grand Town Hall</td><td>220,000</td><td>Museum outgrows its cottage, one shop backed</td><td>A two-tier fountain and lanterns in the plaza, Old Pinewood (with other conditions), a bigger Driftwood Festival</td></tr></table>
<p>See <a href="#events">The plaza, the festival and the holidays</a> for what the plaza and the festival look like at each tier.</p>
<h3>Islanders moving in and out</h3>
<ul><li>New islands start with <b>Pippa, Bramble and Mabel</b>.</li>
<li>Nobody moves in while the town is a tent. After the Town Hall, newcomers come about a week apart: nobody new for 5 days after the last arrival, then a 40% chance each day, until 10 live there. A "Moving in!" sign and boxes appear the day before. A keeper turning up (see Passive income) also resets the 5 days.</li>
<li>Who comes: Lumi, Otis, Clover and Juniper first, in that order. Then Barley, Wren, Tobin, Hazel and Marigold, in that order (anyone among them whose dream has already stirred jumps ahead), so their stories start one at a time. Anyone else after that.</li>
<li>Ask someone to leave with Chat, "Ever think about moving?", "You, off the island". They pack overnight. At least 5 always stay, and anyone who left won't come back for 30 days.</li>
<li>Good pen pals from trip towns can be invited to move in (see Pen pals).</li>
<li><b>Where a newcomer builds:</b> on dry, fairly flat ground on the old part of the island, with room around it. Never on a path, garden, fence, bridge or water, and never on a building, the room a shop, the museum or the hall needs to grow, another islander's house or plot, a passive income character's spot, or a story place (the hot spring and its steaming ground, the firefly glade, the tea room, post office, Reef Hall, antiques shop, reading room, race arch, flower show table and coral tank), even one that isn't built yet.</li>
<li>An empty plot is checked again the day someone books it and the day they move in. If furniture, a plant or anything else has gone down on it, or the island changed around it while they were away, the house goes up at the nearest spot that fits instead.</li>
<li>If an islander's house or plot ever ends up on top of something (the hot spring, a garden, water, another house), it moves to the nearest spot that fits when the island loads, and a note says who moved.</li></ul>
<p>Clementine also runs every big building project in the island stories (the workshop, tea room, post office, bathhouse).</p>
<h3>Talking to Clementine</h3>
<ul><li><b>Town projects</b> is always first: chip in, hand over materials and start the builders for the hall and every story project.</li>
<li>Below it, only what has something to do today: a favor, <b>A house?</b> before you have one, <b>Pay my loan</b> (with what's left) while you owe her, the charter once it's ready, the lamps by the glade, pen pals and Island news.</li>
<li>When someone is moving in, or the money for the next hall is all in and the island is ready for it, she tells you as you walk up, once a day.</li>
<li><b>Chat</b>, "How's the town?" says who's moving in next, and once the Town Hall is up, what she'd want to see before a charter.</li></ul>
<h3>Inside the town hall</h3>
<p>The tent has no inside, so Clementine works out front. Once the Town Hall is built you walk in and find her at her desk (the same goes for the Charter Hall). Inside:</p>
<ul><li><b>Island Records</b> board: islanders, museum donations, shops backed, things found, achievements and best friends. Read it for the island stories so far and a shortcut to Town projects.</li>
<li><b>Our islanders</b>: a portrait of everyone who lives here. Look at it for each islander's friendship hearts.</li>
<li>A table with a <b>map of the island</b> (Look opens the full map), and benches for town meetings.</li>
<li>The <b>Grand Town Hall</b> is bigger, with columns, two chandeliers, a grandfather clock and a trophy case that gets a prize for every 10 achievements (up to 8).</li></ul>
`},

{ id:'farshore', group:'island', title:'The far shore', html:`
<p>Your island reaches further out to sea all the way round: about half as much land again, left wild.</p>
<ul><li><b>How far</b>: the coast moves out by different amounts in different places, so the island keeps its own shape with a gentle wobble. On average that is about 11 metres on a Village, Spread out or Highlands island (often 8 to 14 metres) and about 16 metres on an island from the island maker (often 11 to 20 metres). The wobble is picked once for each island and never changes.</li>
<li><b>What grows there</b>: up to 6 low hills (kept away from the dock, the river mouth and the directions Wendell's isles rise), grass and wild flowers, trees, fruit trees of your island's fruit, palms along the beach, and a few rocks to hit.</li>
<li><b>What turns up</b>: bugs, dig spots, weeds and beach finds, like anywhere else on the island.</li>
<li><b>The dock and the river</b>: the dock sits out on the new beach, at the end of a straight path. The river runs on through the new land to the sea.</li>
<li><b>What doesn't</b>: no other paths, and nobody moves in out there. New islanders' houses, the keepers and the town's buildings all go on the old part of the island.</li>
<li>It's still yours to use: place furniture, plant, have Wendell move a building out there, or shape the land.</li></ul>
`},

{ id:'islanders', group:'island', title:'Islanders and friendship', data:'residents', html:`
<p>There are 12 islanders who can live on your island. Each has a personality, things they love and like as gifts, their own lines, and three little branching conversations that raise friendship (each comes up at most once every 21 days).</p>
<h3>Friendship</h3>
<ul><li>Talk daily and give gifts. A gift of a kind they love counts most. One gift each a day: the Give a gift option goes away once you've given one.</li>
<li><b>Chat</b> holds everything you can say: how it's going, questions about them, the island and their neighbors, "Ever think about moving?" and "Want to redecorate?".</li>
<li><b>5+</b>: under "Ever think about moving?", "Your house, somewhere else on the island" lets you talk them into moving their house, and "Want to redecorate?" appears. Pick the argument that suits their personality. A wrong guess means neither comes up again until tomorrow. Each is once a week, and hidden while they're waiting.</li>
<li><b>10+</b>: they can be a <b>helper</b> on a story project, and Pemberton's forge apprentice.</li>
<li><b>15+ (best friends)</b>: they agree to anything, and sometimes give you a boat ticket. The biggest backpack needs 3 best friends.</li></ul>
<p>Islanders are home about a third of their waking hours and always sleep at home from 11pm to 6am.</p>
<h3>What they say</h3>
<p>Each islander has their own hellos and chat lines, and what they say depends on the time of day, the weather, whether you've dropped in at their house and how good friends you are. Friends (5+) and best friends (15+) hear things nobody else does. They also remember what they've said lately, so the same line doesn't come round again soon. Talk of festivals, the holidays and the island's stories is mixed in now and then.</p>
<p>The shopkeepers, Clementine, Professor Thistle and Wendell have a <b>Chat</b> too, with small talk and questions about themselves, their work, and tips. The first chat with each of them each day is worth a little goodwill.</p>
<p>The folk around the island have their own hellos as well: Gill, Hollis, Russet, Skipper Wick and Fennick. Gill, Hollis, Russet and Skipper Wick also have a <b>Chat</b> (Wick has different things to say on a trip island). Gill, Hollis and Russet open up more once you've funded them, and more again at their top tier.</p>
${tip('Holding an axe or shovel, swing at an islander and they go flying like a ragdoll. Harmless, no effect on friendship.')}
`},

{ id:'favors', group:'island', title:'Favors and the Island Board', html:`
<p>Islanders, the shopkeepers, Clementine, Thistle and Wendell ask for things that fit who they are (Bramble wants firewood and fish, Lumi wants beach finds and night bugs, Juniper wants fossils and furniture, Pemberton wants you to sell to him). Up to 4 favors at a time, listed on the Island Board. Some are "do" favors that count what you do after agreeing (catch 5 bugs, water 6 plants).</p>
<p>Rewards: clams, friendship, and a thank-you gift from that character's list (furniture or clothes, some favor-only), sometimes a potion, a swatch book, foreign fruit or a boat ticket (about 4%).</p>
<h3>Story favors that unlock things</h3>
<table class="t"><tr><th>Favor</th><th>Bring</th><th>Unlocks</th></tr>
<tr><td>Lumi's wish (sparkles near the plaza)</td><td>2 starfish, 1 sand dollar</td><td>Wendell's wizard tower</td></tr>
<tr><td>Otis and the dark beacon</td><td>3 iron nuggets, 10 wood</td><td>Lights the Portal Station beacon: Fennick's cart starts visiting</td></tr>
<tr><td>Juniper's paint cousin</td><td>Any fossil, a Garden Lantern</td><td>Swatch books (house styles)</td></tr></table>
${note('If the islander a story favor was written for doesn\'t live on your island, another islander takes it over.')}
<h3>Handing things over</h3>
<p>A favor that names one thing (5 apples, a Sea Bass) takes exactly that. A favor or story favor that asks for a kind of thing (2 beach finds, a fish, any fossil, some fruit), or for wood when you carry more than one kind, opens a list of everything in your bag that fits so you pick which ones to give. The cheapest are picked to start with, and anything the museum doesn't have yet is marked and picked last. Tap a single item to switch it between Giving and Keep, or use + and - on a stack. Tapping one when you've already picked enough swaps it for your earliest pick. Hand them over once you've picked exactly the right number, or choose Not yet to keep everything. If everything that fits is the same thing, or you have only just enough, it's handed over without the list.</p>
<h3>The Stories tab</h3>
<p>The Collection Book opens on its Stories tab, the first of its tabs. It lists your open favors and every island story that has started, each with a title, one line on what it's about and your next step, with how many you have where that counts (for example: Revive the Reef. Bring fish back to Cay Bay by growing coral with Sprig. Next: Bring Sprig 3 coral fragments from the beach). Favors you can hand over now have a green border. Steps follow what the islanders tell you, and a story only shows up once someone has brought it up. Finished stories are under Show finished stories.</p>
<p>The Island Board also shows achievements (160 of them, hidden until earned) and an "Island stories" page with one line per open dream.</p>
`},

{ id:'museum', group:'island', title:'The museum', html:`
<p>Professor Thistle the tortoise takes one of every fish, bug, fossil and beach find. Each donation is displayed for good.</p>
<p>Once a species is in the museum, its icon in your bag, a shop's Sell tab and your storage chest gets a small brown check in the top-left corner. No check means Thistle doesn't have one yet.</p>
<h3>The three rooms</h3>
<p>The museum is three rooms. You walk into the entrance hall, where Professor Thistle keeps a desk by the door, the beach finds sit in a case in front of you and the fossils fill the back of the room. A doorway on the left leads to the Aquarium (fish) and one on the right to the Insectarium (bugs). Walk through a doorway to go to the other room, and back through the Entrance Hall doorway to return. You leave the museum by the front door of the entrance hall.</p>
<p>Each wing is a long gallery with its tanks down both walls and benches down the middle. The first tank is straight ahead as you walk in, then they alternate between the far wall and the near one. A wing's tanks are set up the first time you walk in, so they may fill in over a moment.</p>
<h3>How it grows</h3>
<p>It starts small: a fish tank in the Aquarium, a bug terrarium in the Insectarium (20 spaces each), 2 pedestals for big fossils, a glass case of 8 for the other fossils and a 4-space case of beach finds. It only grows when something is full.</p>
<p>Fish and bugs are kept together by group. A tank holds as many whole groups as fit in its 20 spaces. Its sign names the group it holds, or both groups when it holds two ("Pond &amp; Marsh and River Run"), or says Island Waters (fish) or Island Critters (bugs) when it holds three or more. Fish groups: Pond &amp; Marsh, River Run, Coastal Shallows, Cay Bay Reef, Sandy Shallows, Reef Wonders, Rapids &amp; Riverbed, Lily Pool, Isles &amp; Far Shores, The Deep, Reef &amp; Open Ocean. Bug groups: Butterfly Garden, Garden &amp; Pond, Woodland &amp; Shore, Butterfly House, Flies, Wasps &amp; Lacewings, Beetle Hall, Creepy Crawlies, Hoppers, Mimics &amp; Shore, Moon Moths, Moths &amp; Night Lights.</p>
<p>When a section runs out of room, the builders add space that night:</p>
<ul><li>Fish or bugs: another tank once the groups you have donated no longer fit whole in the tanks there are. The builders move groups between tanks so each group stays together. Until they come, a group that doesn't fit whole is spread over the free spaces.</li>
<li>Big fossils (the 16 skulls, the Mammoth Tusk, the Dino Egg and the like): two more pedestals, in rows at the back.</li>
<li>Other fossils: another glass case of 8. A case is named for the theme most of its fossils share: Shells of the Old Sea, Clams and Corals, Stars and Sea Lilies, Trilobites and Crawlers, Ancient Plants, Fish and Swimmers, Amber and Small Wonders, or Dinosaurs and Ice Age. A case holding more than one theme says "Mixed finds" under its name.</li>
<li>Beach finds past 4: an 8-space case.</li></ul>
<p>A donation only waits in the back room when every space for its kind is taken. Professor Thistle tells you what the builders will put in that night. Each room gets bigger only as far as its tanks or cases need: the wings get longer, and the entrance hall gets wider and deeper. With everything donated the Aquarium holds 6 fish tanks, the Insectarium 6 terrariums, and the entrance hall 16 pedestals and 8 glass cases. Once the museum has grown at all, a fountain with a bench each side goes in the middle of the entrance hall.</p>
<h3>Milestones</h3>
<p>The outside building grows a step at each of three milestones: more than 8 fish, more than 8 bugs and more than 3 fossils donated. The builders put up the new front the night after you pass one. Only then does Professor Thistle offer to move the museum somewhere else, free. New tanks, pedestals and cases inside never move the building or bring the offer. The first milestone counts as "outgrowing its cottage" for the Grand Town Hall. All three are needed for Lantern Bluff.</p>
<p>Click a tank (or walk up and press View) for a fullscreen view: tap a specimen for its card (where, when, your biggest).</p>
<h3>Thank-you gifts</h3>
<table class="t"><tr><th>Donations</th><th>Gift</th></tr><tr><td>10</td><td>Antique Globe</td></tr><tr><td>30</td><td>Mini Dino Skeleton</td></tr><tr><td>60</td><td>Explorer Statue</td></tr></table>
<p>Anonymous islanders sometimes leave clams (300 to 800) at the museum that Thistle passes on. Later, the <b>Reef Hall</b> story adds a walk-through reef wing.</p>
`},

{ id:'shops', group:'island', title:'Shops and investing', html:`
<table class="t"><tr><th>Shop</th><th>Keeper</th><th>Sells</th><th>Hours</th></tr>
<tr><td>Pemberton's General Store</td><td>Pemberton (bear)</td><td>Furniture, tools, bags, seeds, Home Goods, clothes, the storage chest</td><td>Always (honor jar at night)</td></tr>
<tr><td>Tidepool Aquarium Supply</td><td>Marlo (otter)</td><td>Aquarium furniture</td><td>8am to 10pm</td></tr>
<tr><td>Sprig's Bug &amp; Bloom</td><td>Sprig (fox)</td><td>Garden furniture, seeds, saplings</td><td>8am to 10pm</td></tr></table>
<p>Stock changes every day and is rolled by rarity, so rare pieces show up now and then. Each day one kind of tool is sold out if you already own one.</p>
<p>Seven of Pemberton's pieces can't be made and never come in treasure chests, so his shelf is the only way to get them. His shop marks them "can't be made". Rare: Copper Pump Sink, Chesterfield Sofa, Velvet Chaise Lounge, Clawfoot Bathtub. Very rare: Brick Bread Oven, Rattan Daybed, Stained Glass Screen.</p>
<h3>Investing</h3>
<p>Once you have a house and have done 20,000 clams of trade (buying plus selling) at a shop, the keeper starts asking for help: talk to them and pick <b>Need a hand?</b>. Between every tier there are four improvements to make, and once three of them are done the next tier joins the list. See <b>Improvements (Need a hand?)</b> for every one. Each tier upgrades the building, adds stock slots, makes rare stock more common, and raises what they pay.</p>
<table class="t"><tr><th>Tier</th><th>Cost</th><th>Pemberton</th><th>Marlo / Sprig</th></tr>
<tr><td>1</td><td>70,000</td><td>Corner Shop: 5% off, +3% selling</td><td>Pay 130%</td></tr>
<tr><td>2</td><td>140,000</td><td>General Store: 10% off, +6%</td><td>Pay 140%</td></tr>
<tr><td>3</td><td>280,000</td><td>Grand Emporium: 15% off, +10%</td><td>Pay 150%</td></tr></table>
<p>The shop's Invest tab shows the tier you're on, your share, and whether the keeper is ready for the next one.</p>
<h3>Your share of the takings</h3>
<p>Every tier you invest in a shop buys you <b>10% of its daily takings</b>: 10% after one investment, 20% after two, 30% after three. Each shop is counted separately, so backing all three shops to the top is nine shares.</p>
<p>A 10% share is between 2,000 and 5,000 clams a day, most days around 3,300, so the first tier pays for itself in about three weeks. As your town grows the shops get more orders, and the range rises to 4,000 to 10,000 (about two weeks to earn back the first tier). Five things count, each for a fifth: friends' islands you visit (once a day per friend, up to 15), pen pals you make on trip islands (up to 6), islanders beyond the first three (up to 10 in all), the town hall (Town Hall, then Grand Town Hall) and museum pieces donated (up to 150).</p>
<p>Your share starts the day after you invest. Like the other passive income it piles up for <b>3 days</b>, then waits. Talk to the keeper and pick <b>Collect my share</b>. The Invest tab shows your share, today's range and what's waiting. Once Quill has his desk by the store, every share goes straight into your clams each morning instead.</p>
<p>Backing a shop also counts toward the Grand Town Hall and Wendell's spells and isles. After investing, the keeper offers to move the shop for free.</p>
<h3>Rare stock</h3>
<p>Some improvements and the top tiers open up things you can't get anywhere else. Guests and visitors don't see them.</p>
<p><b>Pemberton's back room</b> (once his Back Room Door is built): a <b>Back room</b> tab in his shop, or ask him about it. It holds one piece a week (two with the Collector's Shelf), from eight pieces that are sold nowhere else: the Seashell Jukebox, Treadle Sewing Machine, Cuckoo Clock, Steamer Trunk, Penny-Farthing, Marble Chess Table, Old Typewriter and Grand Hourglass. A new piece comes in every 7 days, and ones you haven't bought there yet come first. They get his usual discount. Sometimes a rare woodworking plan is under a dust sheet too (45,000 clams, you still need the rare ingredients): about a 25% chance a week, 50% at the Grand Emporium, and twice that with the Plan Cabinet (never more than every week).</p>
<p><b>Marlo's rare shelf</b>: the Rare Shelf improvement puts one rare piece a day in his stock (Jellyfish Lamp, Seahorse Column Tank, Nautilus Shell Lamp), the Deep Tank adds one more, and the Grand Aquarium Hall adds one more again, along with the Kelp Forest Tank, Porthole Aquarium and Octopus Lamp. These pieces aren't in his everyday stock. Prices are in the table below.</p>
<p><b>Sprig's rare seeds</b>: packets from the rare colors (Blue Rose, Black Tulip, Jade Hyacinth, Rainbow Pansy) and the Starbell hybrid. The Potting Bench gives one a day, the Greenhouse one more, the Rare Seed Table one more and the Botanical Conservatory one more again. The Conservatory adds the Sunburst Daisy and Peppermint Poppy hybrids and the <b>Lantern Bloom</b> (the Night Bed lets it turn up at any tier), which glows after dark and counts as a night flower for Lumi's glade. Sprig breeds the hybrids; you buy them as seeds and grow them like any flower. Seed prices are on the Fruit, flowers and plants page.</p>
<h3>What's biting</h3>
<p>Every day Marlo's regulars and Gill pick up two pieces of fishing news. One is a <b>fish tip</b>: an uncommon, rare or very rare fish that is in season, biting in one named spot. The other is a <b>fast spot</b>: a stretch of water where the fish are biting fast. Ask Marlo <b>What's biting?</b> for your home island, including the sea around Wendell's isles you've raised. Once Gill has lent you his rowboat and the reef is at least Stirring, ask him the same about Cay Bay. The news is the same all day, and it is true whether or not you ask.</p>
<p>Spots have names you can find: near the waterfall, by a river bridge (named for the nearest building), at the river mouth, in a pond near someone's house, off the dock, off the north, south, east or west coast, and for each of Wendell's isles the sea off it, under the bridge out to it, its ponds, sunken pool or brook. In Cay Bay the spots are the coral patches you've grown, told by which side of the bay they're on.</p>
<p>How much you hear depends on Marlo's shop tier (one level higher once his Spyglass is up) and on Gill's boat. Below level 3 you hear one of the two pieces of news; at level 3 you hear both. With Marlo's Tide Clock, his level 2 tips give the fish's exact hours. With his Bait Barrel, the water nearest his shop is a fast spot every day as well, and he tells you so. His Tip Board out front shows the same news. Sometimes at level 3 the news comes from an islander who saw it.</p>
<table class="t"><tr><th>Level</th><th>Marlo</th><th>Gill</th><th>The tip tells you</th></tr>
<tr><td>0</td><td>Bait Shack</td><td>No boat yet</td><td>Roughly which part of the island</td></tr>
<tr><td>1</td><td>Aquarium Supply</td><td>Dinghy</td><td>The exact spot, and how rare the fish is</td></tr>
<tr><td>2</td><td>Tidepool Aquarium</td><td>Trawler</td><td>The spot, the fish, and roughly what time of day</td></tr>
<tr><td>3</td><td>Grand Aquarium Hall</td><td>Driftwood Queen</td><td>The spot, the fish, its exact hours and its shadow, plus the other piece of news</td></tr></table>
<p><b>The fish tip</b>: while the tipped fish is biting, each fish that appears in its spot has an extra chance to be that fish: 25% for uncommon, 18% for rare, 12% for very rare. Anywhere else it is just as rare as usual.</p>
<p><b>The fast spot</b>: fish turn up there 3 times as often and one more can be about at once. They swim in more than twice as fast, head straight for the bait, bite more readily and nibble at most twice before they bite.</p>
<p>While you stand within about 12 steps of either spot, most new fish appear in it rather than elsewhere. Tips work on your own island and in Cay Bay, not on trips or on a friend's island.</p>
<h3>Better tools</h3>
<p>Better tool tiers don't just appear. When you go to rebuy a tool you wore out, Pemberton notices and offers the next tier at 20% off the first one.</p>
`, data:'shopfurn' },

{ id:'tools', group:'island', title:'Tools, bags and the bike', data:'tools', html:`
<p>Tools break after a number of uses. Golden tools need you to prove yourself first, and Heirloom tools never break. Heirloom tools can't be bought: you make them at a Master Workbench from heartwood, starstone, golden sap, fittings and a lot of iron (the net also needs glimmer moss, the rod and the can moonpearls). The first time you go to buy another Golden tool once you qualify, Pemberton tells you what it takes. Only Sturdy and Golden (and Heirloom) axes can cut a tree down; the Flimsy axe only chops wood.</p>
<p>Other gear: the <b>bike</b> (60,000), the <b>Wooden Sled</b> (3,000, for winter hills) and the <b>map</b>, which has its own round button at the top left of the screen, under the clock, and shows land, paths, buildings and whose house is whose (not where anyone is). You can zoom in up to 5 times: pinch, scroll the mouse wheel or tap + and −, then drag to look around. Double-tap a spot to zoom in on it, and double-tap again (or tap Fit) to see the whole map. Names stay the same size however far in you go.</p>
<h3>Repairing</h3>
<p>Fix a worn tool before it breaks. Two ways:</p>
<ul><li><b>Yourself</b>: the Tools tab in the Craft panel, anywhere, no crafting table needed. It costs materials by tier (see the table below), scaled by how worn the tool is, at least 1 of each.</li>
<li><b>Pemberton</b>: "Fix my tools" at the General Store, for clams. The more worn the tool, the more it costs, and enchanted tools cost a bit more to fix.</li></ul>
<p>Heirloom tools never wear out, so they never need fixing. You get one warning when an enchanted tool is wearing thin.</p>
<h3>Broken tools</h3>
<p>A tool that breaks leaves your hands but isn't gone. It waits in the Tools tab under <b>Broken tools</b>, with its enchantments still on it, until you fix it. Fixing a broken tool needs a crafting table nearby (any one, a Workbench is enough) and costs twice a full repair: Flimsy 4 wood and 4 driftwood branches, Sturdy 6 wood and 2 iron, Golden 8 iron and 8 stone (the Golden Can too; the basic can costs the same as a Flimsy tool). The fixed tool comes back with all its uses and enchantments, and goes straight into your hand. Pemberton only fixes tools that are worn, not broken.</p>
<ul><li>If you bought or made a cheaper stand-in while it was broken, the fixed tool takes its place, and anything enchanted on the stand-in is lost. The Tools tab asks first.</li>
<li>Buying or making a tool of that kind that's as good or better scraps the broken one, enchantments and all. Pemberton and the Tools tab warn you first if it had any.</li>
<li>At a crafting table, the top of Woodworking lists any broken tool, and any tool with a quarter or less of its uses left, with a button to the Tools tab.</li></ul>
<h3>Making tools</h3>
<p>The Tools tab's "Make a tool" list makes the same tools Pemberton sells, from materials. You need the same experience as buying (the "Needs" column below). A Flimsy tool (and the basic Watering Can) can be made anywhere; each better tier needs a bigger crafting table: Sturdy at a Workbench, Golden at a Carpenter's Bench, Heirloom at a Master Workbench. The watering can skips Sturdy, so the Golden Can needs only a Workbench. Every Heirloom tool, the can included, needs the Master Workbench, and they are the only way to get one. See <a href="#tables">Crafting tables</a>.</p>
<p>A new tool of the same kind, bought or made, takes the old one's enchantments with it. The one exception: Tough, Tougher and Ultratough come off when you move up to an Heirloom tool, because it never wears out. The shop and the Tools tab warn you first.</p>
`},

{ id:'rowboat', group:'island', title:'Gill\'s rowboat', html:`
<p>Once Gill lends you his old rowboat (see The Reef and Cay Bay), it waits on the north side of the dock, with Skipper Wick out by the trip boat on the other side so the two don't get in each other's way. Tap it, or press the action key beside it, and pick <b>Row around the island</b> or <b>Row out to Cay Bay</b>.</p>
<h3>Rowing around the island</h3>
<ul>
<li>Steer with the joystick, WASD or the arrow keys. The boat turns toward where you point and glides. You can also tap or click where to go, if tapping or clicking walks you about in Controls.</li>
<li>Go anywhere on the open sea, up to <b>100 m from the nearest dry land</b>. Your island and every raised isle count as land, so you can row out round the isles too. Starfall Isle up in the sky doesn't count.</li>
<li>Past about 88 m a gentle current pushes you back toward land. At 100 m the boat goes no further and tells you so.</li>
<li>The boat stays out of the pond, the river past a low bridge and any water shut in by land. It can't go under the dock, but it fits under a bridge that stands high enough over the water.</li>
<li>While you row you can't use tools (except the fishing rod, below), the bike, the sled or building. Your pet waits on the shore. Friends visiting see you in the boat.</li>
</ul>
<h3>Fishing from the boat</h3>
<ul>
<li>With a fishing rod in your bag, you can fish from the boat anywhere you can row. The swing button says <b>Cast</b>, and away from the shore the action button says <b>Fish</b>. Near a shore the action button gets you out instead, so use the swing button there.</li>
<li>The line goes out about 4 m off the bow. If a fish shadow is within 9 m of the boat, it lands just short of that fish instead, the same aim as on foot (see Fish).</li>
<li>The fish are the same ones you'd catch from the shore at that spot: sea fish off the coast, an isle's own fish in the sea around that isle, and river fish where the river meets the sea. Shadows turn up round the boat the same way they turn up round you on foot, no more often. Row over to one and cast.</li>
<li>While the line is out you can't row. Press <b>Reel</b> (either button) to bring it in. Getting out of the boat brings it in too.</li>
<li>Anything that turns up while you're in the boat, like a rare find or something on the hook that isn't a fish, goes straight into your bag. If your bag is full it waits on land: on the shore beside the boat, or by the dock if no shore is close. If you swap something out of a full bag for a fish, that goes on land the same way.</li>
</ul>
<h3>Getting out</h3>
<ul>
<li>Row up to any shore. When land is within about 3 m, the action button says <b>Get out</b>. The boat stays where you left it, and you get back in there next time.</li>
<li>Near the dock spot the button says <b>Tie up</b> instead, and the boat goes back to its place by the dock.</li>
<li>If the ground under a boat you left has changed, it goes back to the dock.</li>
</ul>
<h3>Cay Bay</h3>
<p><b>Row out to Cay Bay</b> takes you to the reef as before. When you row home from the bay, the boat is back at the dock.</p>
`},
{ id:'gilltrips', group:'island', title:'Fishing trips with Gill', html:`
<p>Once you've funded Gill's first boat, the Dinghy (see Passive income), he'll take you out fishing in it. Talk to him on his beach and pick <b>Fishing trip</b>. He takes you to spots where fish are gathered and biting fast, and you fish from his boat while he drives.</p>
<h3>Going out</h3>
<ul>
<li>You need a fishing rod in your bag. Gill won't take you without one.</li>
<li>Pick <b>Around the island</b> or <b>Out in Cay Bay</b>. Cay Bay needs Gill's old rowboat lent to you and at least one reef patch with grown coral (see The Reef and Cay Bay).</li>
<li>The trip is paid when you set off. If you're short, he tells you the price and you don't go. There's no limit on how many trips you take a day.</li>
<li>Around the island, you hop into his boat where it's moored off his beach. For Cay Bay, the trip starts in the bay in his boat, the same way rowing out there does.</li>
</ul>
<table class="t"><tr><th>Gill's boat</th><th>Trip price</th><th>Spots around the island</th><th>Spots in Cay Bay</th><th>Fish at each spot</th><th>Top speed</th></tr>
<tr><td>Dinghy</td><td>1,000</td><td>up to 4</td><td>up to 3</td><td>5</td><td>7 m/s</td></tr>
<tr><td>Trawler</td><td>2,500</td><td>up to 5</td><td>up to 4</td><td>7</td><td>8.5 m/s</td></tr>
<tr><td>Driftwood Queen</td><td>5,000</td><td>up to 6</td><td>up to 5</td><td>9</td><td>10 m/s</td></tr>
</table>
<h3>The spots</h3>
<ul>
<li>Around the island, the spots are out on the open sea between 14 and 40 m from the nearest land, at least 20 m apart. Gill picks new ones for every trip and visits them in order, nearest first.</li>
<li>In Cay Bay, each spot is over a reef patch where coral has grown, so the number of spots is also limited by how many patches have grown coral.</li>
<li>Gill drives the boat himself, around the land and the shallows, the whole way there. Nothing is skipped: you see the trip.</li>
<li>When he stops, fish shadows are waiting around the boat, 3.5 to 8 m out. They are the same kinds you could catch there anyway (sea fish around the island, bay fish in the bay), in season and at their hours. With the Trawler he finds the better of two fish for each shadow, by price, and with the Driftwood Queen the best of three.</li>
<li>These fish bite fast. They notice your line from further away, nearly always come to it, and take the bait after fewer nibbles.</li>
</ul>
<h3>Fishing and moving on</h3>
<ul>
<li>Cast with the swing button (or tap the water). You can only cast while the boat is stopped. The line lands just short of the nearest fish, the same aim as fishing from the rowboat. Catches go into your bag as usual; if the bag is full, extra finds wait on Gill's beach.</li>
<li>The action button says <b>Gill</b>. At a spot he offers <b>Next spot</b>, <b>Take me home</b> or <b>Keep fishing</b>. Any fish still at the spot swim off when you leave.</li>
<li>While he's driving you can ask him to <b>Take me home instead</b>. On the way home you can ask for <b>One more spot</b> if there are spots left.</li>
<li>When a spot is fished out, he says so. At the last spot, Next spot isn't offered.</li>
<li>Going home is a real trip too: he drives you back to his mooring and you hop out on his beach. From Cay Bay he drives back to where the bay begins and you're back on his beach.</li>
<li>On a trip you can't use other tools, the bike, the sled or building. Friends visiting see you in a boat.</li>
</ul>
`},

{ id:'enchanting', group:'island', title:'Enchanting tools', data:'enchanting', html:`
<p>Enchantments make a tool better at something. You learn each one once, like a plan, then put it on a tool whenever you have the ingredients. The game never shows exact strengths: only "slightly", "moderately" or "greatly increased".</p>
<h3>Where to do it</h3>
<p>Open the Craft panel and pick the <b>Tools</b> tab (it shows up once Bramble has given you his workbench). "Your tools" lists each tool with its enchantments, a Repair button and an Enchant list. A first-rank enchantment needs a Workbench nearby, a second-rank one a Carpenter's Bench, and the strongest ones a Master Workbench. Taking one off works anywhere, but the charm unravels: you'd need the ingredients again to put it back.</p>
<h3>Learning them</h3>
<ul><li><b>Pippa</b> teaches the first rank for free. Once your friendship with her reaches 6, talk to her and pick "Charms?" for Tough, Bonk and Lucky. At friendship 10, after you've put 3 enchantments on tools, she has Steady, Hefty and Splash too.</li>
<li><b>Wendell</b> teaches the stronger ones for clams ("Enchanting", shown whenever he has one to teach). He offers up to 4 at a time. A second rank needs the first rank of that kind known. A third rank needs the second known and 8 enchantments put on tools in all. Double Output needs 3 put on. Triple Output and One-Swing need Double Output known and 15 put on.</li>
<li><b>Enchanting Scrolls</b> teach one enchantment you don't know yet the moment you pick them up. They're rare finds: now and then when you dig up a fossil, fell a tree or catch a fish, and sometimes in a bottle on the beach. Stronger ones are rarer. Fennick sometimes has one on his cart too (see <a href="#fennick">Fennick's cart</a>). Guests don't find them.</li></ul>
<h3>Rules</h3>
<ul><li>A tool holds <b>one</b> enchantment until you learn the Twin Charm.</li>
<li>Putting on a stronger (or different) enchantment of the same kind replaces the old one. On a full tool you pick which one comes off.</li>
<li>Double Output, Triple Output and One-Swing are one kind, so a tool never has more than one of them.</li>
<li>Tough can't go on an Heirloom tool, since it never wears out.</li>
<li>Your enchantments move over when you buy or make a better tool of the same kind. A broken tool keeps them until you fix it at a crafting table (see <a href="#tools">Broken tools</a>), but replacing it instead scraps them.</li></ul>
<h3>What the special ones do</h3>
<ul><li><b>Bonk</b>: swing at an islander (or a friend) and they fly farther.</li>
<li><b>Lucky</b>: better odds of rare-or-better finds. On the axe that's things like heartwood, on the shovel fossils and other finds, on the net bugs, on the rod fish. On rocks it counts for whichever of the axe or shovel you hit with.</li>
<li><b>Steady, Sure, Sure Catch</b>: on the net, bugs are less skittish and catching is easier. On the rod, fish notice the bobber from farther, scare less and give you a longer bite.</li>
<li><b>Hefty, Trophy, Big Game</b>: bigger fish and bugs more often.</li>
<li><b>Splash, Shower, Downpour</b>: watering one plant also waters dry plants around it, for one use of the can.</li>
<li><b>Double and Triple Output</b>: more from each swing: wood from chopping and felling, stone, clay and iron from rocks, stumps, and the fossil from a dig spot.</li>
<li><b>One-Swing</b>: on the axe, a tree comes down in one chop with a pile of wood (even a Flimsy axe can do it). On the shovel, one swing taps a rock out for the day.</li></ul>
<h3>The Twin Charm</h3>
<p>Late game, Wendell teaches the Twin Charm (300,000) once you know the strongest form of 3 different kinds and have put 25 enchantments on tools. After that every tool can hold two. Whenever a tool ends up holding two, it also uses 1 Starstone and 1 Golden Sap, and that has to be done at a Master Workbench.</p>
${note('Guests can learn from Pippa and enchant, but don\'t find scrolls. On a friend\'s island you can\'t enchant.')}
`},

{ id:'garden', group:'island', title:'Gardening and farming', data:'crops', html:`
<h3>Seeds</h3>
<p>Every island has <b>4 crops that grow wild</b>, picked from the island's seed and weighted by terrain. They cost 30 each, always in stock (Pemberton's Garden tab, Sprig, a seed bin in the store), and about 6 ripe plants of each stand around the island, topped up daily. Other seeds rotate daily at normal prices. Each island also has 3 wild flower species; picking a clump gives the flower and 1 to 3 seeds.</p>
<h3>Planting</h3>
<p>Seeds open a planter: choose how many and how long each row is (up to 10 x 10). It starts from what you picked last time (a 3 by 3 patch the first time), and a row is never longer than the number of seeds, so one seed is one square. The patch sits centred on the ground where you tap or drag it, even when you tap between plants. Green squares plant; red ones can't take a seed (water, the beach, a path, a rock or a plant already there) and are left out, so you never lose seeds. Slopes are fine: the soil tilts to fit the hill. A patch with one empty square between it and a garden slides over to join that garden; a patch already in or touching a garden stays where you put it. No shovel needed for crops.</p>
<h3>Gardens</h3>
<p>Once the Town Hall is built and your gardens add up to 40 squares, an islander offers to look after them (see <b>The farmhand</b>).</p>
<p>Planting makes a garden, which is free. Tap its stake for the garden menu: harvest all, water all, plant, fences, decorations, move the gate, and the garden editor. The garden editor shows the same menu too.</p>
<p><b>Harvest everything ready</b> closes the menu and walks you from one ripe plant to the next, nearest first, picking each as you reach it. A pill at the bottom counts them off and has a Stop button; walking yourself also stops. When it finishes or stops you get one note with everything you picked. If your bag fills up, the rest stay in the ground. <b>Water everything</b> still waters the whole garden at once.</p>
<ul><li>Fence: pick a style in the garden menu and it goes all the way round except the gate. It uses fence pieces from your bag first and buys the rest on the spot at Pemberton's price. Switching style puts the old pieces back in your bag, and Take the fence down puts them all back. See <b>Fences</b> below.</li>
<li>Decorations (one-time per garden): sign 500, scarecrow 1,200, corner lanterns 1,600 (needs a fence), flower arch 2,000.</li></ul>
<h3>Fences</h3>
<p>Every fence on the island, round a garden or anywhere else, is made of the same fence pieces on the garden squares. A piece fills one side of one square, or crosses one square corner to corner for a 45 degree line. Pieces that meet share a post, so corners always join up.</p>
<table><tr><th>Piece</th><th>Buy</th><th>Make</th></tr>
<tr><td>Rustic Fence</td><td>40</td><td>2 wood makes 3 (a starting plan)</td></tr>
<tr><td>Picket Fence</td><td>60</td><td>2 wood and 1 driftwood branch make 3 (a plan to learn)</td></tr>
<tr><td>Stone Wall</td><td>70</td><td>1 stone makes 2 (a plan to learn)</td></tr>
<tr><td>Boxwood Hedge</td><td>90</td><td>Can't be made</td></tr></table>
<p>Pemberton always has all four in his shop's Garden tab, 1 or 10 at a time.</p>
<ul><li><b>Placing:</b> pick a fence piece in your bag and tap Place. The piece snaps to the nearest square side (or corner to corner, when turned 45 degrees); the arrows turn it 45 degrees at a time. After each piece the next one waits at the end of the line, and turning swings it round the last post, so a corner joins on. Tap Done to stop. Out of pieces? The button turns into Buy one, and the next piece is bought as you place it.</li>
<li><b>What can't overlap:</b> a side holds one piece, and a square holds one corner to corner piece (two would cross). Fences go round gardens, never through them: not between two garden squares and not across one. Not on water, docks or bridges, too close to a building, through a tree or rock, or where you're standing.</li>
<li><b>Tap a fence</b> to build on from it, take that piece down, or take down every piece joined to it in the same style. Pieces you take down go back in your bag (on the ground beside you if it's full).</li>
<li><b>Gardens and fences:</b> a garden that grows over a fence (planting next to it, or setting a garden down beside it) takes that fence down and gives the pieces back. You can't plant a square with a fence across it. Moving a whole garden in the garden editor brings its fence along. Taking out a garden leaves its fence standing.</li>
<li><b>The gate:</b> a garden's gate side is left open, with taller gate posts when the fence reaches it. Moving the gate moves the fence piece that was on the new gate side over to the old one.</li></ul>
<h3>The garden editor</h3>
<p>Open it with the <b>Garden</b> button, which shows when you are near plants you planted, or from a garden's stake menu. The view goes overhead; drag to look around. The <b>Plants</b> and <b>Soil</b> buttons at the top choose what a tap picks.</p>
<p>The bar also shows the garden you're working on (the one you opened it from or last tapped, or the nearest one): what grows there most, its squares, how many are planted, how many are ready and how many need water. Its <b>Garden</b> button opens the same menu the stake gives, in a box you can scroll: harvest all, water all, plant, fences, decorations, move the gate, and take out an empty garden. That garden's squares are lightly outlined while the box is open, and the box stays open or shut the way you left it. Two things work a little differently in the editor: Move the gate goes to the side nearest the middle of the view, and picking seeds closes the editor so you can plant from where you stand. The box hides while you move something or answer a Take out question.</p>
<ul><li><b>Pick plants:</b> tap plants you planted to pick them, and tap one again to drop it. Tap a garden's soil or stake to pick the whole garden.</li>
<li><b>Pick soil:</b> tap soil squares to pick them, and tap one again to drop it. Whole garden picks every square of the garden you're working on, Empty squares picks the ones with nothing growing, and a garden's stake picks the whole garden.</li>
<li><b>Move:</b> drag the copy or tap the ground, turn it with the arrows, then tap Put it here. Garden plants snap to the squares; trees and bushes go where you set them. Red means it can't go there, and the bar says why (water or the beach, a path, something in the way, too close to other plants, or on top of another garden). Any slope is fine.</li>
<li><b>Whole garden:</b> the soil, the fence round its edge, gate and decorations go with it, and every plant keeps its growth, watering and color. A fence piece with no room at the new spot goes back in your bag. Set it down right next to another garden and the two join into one: the garden that was there first keeps its gate and sign, and fence on the side where they meet comes down and goes back in your bag.</li>
<li><b>Some plants:</b> the squares they leave stay as soil. Plants set down next to a garden join it; elsewhere they start a new one.</li>
<li><b>Soil squares:</b> the squares move with the plants of yours on them. They can land on bare ground or on empty soil, join any garden they touch, or start a new garden. Picking every square of one garden moves it whole, fence and all. A garden cut in two becomes two gardens; the bigger part keeps the gate, sign and other decorations. Fences stay where they are, and the new sides you cut are open: Close the gaps in the garden menu fills them.</li>
<li><b>Take out:</b> you get the seeds, starts or saplings back (a fruit tree gives back its fruit, plus any fruit still on it). Anything ripe is harvested first. Taking out a whole garden removes its soil too; its fence stays standing and decorations aren't refunded. Taking out soil squares turns them back to grass, and plants of yours on them come out the same way. Wild plants stay where they are.</li></ul>
<p>The editor doesn't use the shovel. The shovel never digs up anything you planted, so with the shovel out a ripe crop still harvests and a ripe flower still picks. It still digs up wild crops, wild flower clumps, stumps and dig spots. Digging up a ripe wild crop drops the crop and 1 to 4 seeds, and a wild flower clump drops the flower and 1 to 3 seeds, the same as picking it by hand, all on the ground in one bunch. A wild crop that isn't ripe yet gives one seed.</p>
<h3>Harvesting</h3>
<p>No tool needed. Every harvest gives the crop plus 1 to 4 seeds. Tomatoes, herbs and berries stay planted (berries drop back a stage and are ready again in about a day).</p>
<h3>How plants grow</h3>
<p>Everything you plant (crops, flowers, shrubs and trees) grows overnight. Watered every day, a plant is ready in the number of days its catalog entry gives. A night without water grows it only about half the time, so unwatered plants take roughly twice as long. Days you don't play still count, as unwatered nights. After you pick berries, herbs or flowers, the plant regrows one step a night.</p>
<h3>Trees and orchards</h3>
<p>Plant fruit to grow a fruit tree; picked trees regrow fruit in 3 days. With 2+ saplings or fruit in your bag you can plant a whole block (up to 25, Tight, Roomy or Wide spacing).</p>
<h3>Mossby</h3>
<p>Cut down too many trees in one day (10, 16, 24) and Mossby, the island's little tree spirit, pops up to scold you, angrier each time. Replant 3 and he cheers up. Only felling on your home island counts toward this.</p>
<p>Now and then when you plant a tree (about 1 in 10, at most once a day) he pops up to look it over and say a word or two.</p>
<p><b>An orchard of your own:</b> the first time 50 trees you planted are standing on your island (any kind, any size), Mossby comes with a gift: the plan for the <b>Heartwood Lantern Tree</b> and 3 Heartwood. If you already know that plan, he gives 3 Heartwood and a Golden Sap instead. This happens once, and not in guest play.</p>
<p><b>Clear-cutting a trip island:</b> fell at least 80% of a trip island's own trees (and at least 10) and Mossby is waiting when you get home. His cousin lived there. He takes the fruit off your trees for his cousin's new forest: your fruit trees stay bare that day and the next, and bear again the day after.</p>
`},

{ id:'crafting', group:'island', title:'Woodworking', data:'woodwork', html:`
<p>Make furniture from the Craft panel. Away from a crafting table you can only make a few simple things (Stump Stool, Rustic Fence, Picket Fence, Stone Wall, Log Pile, Wooden Signpost, Mossy Stump Seat, Cozy Campfire and the Workbench itself); everything else needs a table nearby, and rare showpieces need a Carpenter's Bench. See <a href="#tables">Crafting tables</a>. You start knowing 4 plans (Stump Stool, Fence, Log Pile, Mossy Stump Seat). Making 3 different ones of those, and 10 things in all, teaches 6 more (Signpost, Birdhouse, Crate, Bench, Workbench, Campfire).</p>
<p>Fence pieces are placed on the garden squares; see <a href="#garden">Gardening and farming</a> (Fences).</p>
<p>After that new plans come from:</p>
<ul><li>A batch of 3 at each variety milestone. Each different piece you make counts for up to 3 points: making it once is 1 point, three times is 3, and making it more often adds nothing. The milestones are at 24, 33, 42, 51, 60, 69, 78 and 87 points, then every 9 points up to 195 (96, 105, 114 and so on), so you need to make most of what you know, a few times each, before more comes. You get at most one batch a day; if you pass a milestone after that, the plans come the next day (open the Craft panel).</li>
<li>Woodworking Plan items: dug up (1.5% of digs), from felled trees (1%), or Pemberton's one-a-day plan.</li>
<li>Studying a piece you own from the Woodworking panel, once a day. Kitchen, living room and bathroom pieces don't count toward that: study as many of those as you like in a day.</li></ul>
<h3>Kitchen, living room and bathroom pieces</h3>
<p>None of these are known at the start. Buy one from Pemberton, then study it at the Woodworking panel to learn its plan and make more. Their Woodworking Plans can also be found or bought like any other, and they come in milestone batches once the older plans are all handed out, cheapest first. All of them need a Workbench. Making one costs far less than buying it, and a made one sells for about its materials. Seven rare and very rare pieces can't be made at all (see <a href="#shops">Shops and investing</a>).</p>
<h3>Searching</h3>
<p>The search box at the top of the Craft panel finds a plan by its name or by a material it uses: type <i>stone</i> to see every plan that needs stone, or two words (<i>wood chair</i>) to see only plans that match both. It only shows plans you already know. The search box is on the Woodworking, Cooking, Design and Tools tabs (Make a tool and Enchantments); what you type stays when you make something or switch tabs, and clears when you close the panel. The x clears it, and Enter puts the phone keyboard away.</p>
<p>Digging up a stump gives a Tree Stump for stump furniture.</p>
<h3>Kinds of wood</h3>
<p>Each kind of tree gives its own wood when you chop it or cut it down. A fruit tree that comes down also drops the fruit still on it, the same fruit a shake would give right then: none if you shook it in the last 3 days or Mossby has taken the fruit, and only what's left if Russet has picked some of it today. That fruit counts as picked, so Russet doesn't pick it again. A plan, favor, order or isle that asks for wood takes any kind, so it never matters which you carry. When it takes wood from your bag it uses the cheapest kind first, except a favor or story favor, which lets you pick the wood when you carry more than one kind.</p>
<table><tr><th>Wood</th><th>From</th><th>Sells for</th></tr>
<tr><td>Birch Wood</td><td>Birch</td><td>14</td></tr>
<tr><td>Pine Wood</td><td>Pine and cedar</td><td>17</td></tr>
<tr><td>Wood</td><td>Oak, maple and cherry blossom</td><td>20</td></tr>
<tr><td>Coconut Wood</td><td>Palm</td><td>24</td></tr>
<tr><td>Fruit Wood</td><td>Every fruit tree</td><td>28</td></tr></table>
<p>What a piece sells for follows what went into it. A piece made only from wood, branches, stone and weeds sells for about its materials plus 15% (3 fences from 2 wood sell for 45 in all), so woodworking adds a little to chopping rather than replacing it. A piece that needs iron, clay, stumps, planks or rare finds sells for more, and never for less than its materials plus 15%.</p>
${tip('Making 14 <b>different</b> pieces is what starts Bramble\'s workshop story.')}
<h3>Rare showpieces</h3>
<p>Six legendary pieces need a rare plan (found very rarely, Fennick sometimes sells one for 45,000, or pick one at the Plan Library island) and rare ingredients that turn up by chance:</p>
<ul><li><b>Heartwood</b>: chopping, more when a tree comes down.</li><li><b>Golden Sap</b>: shaking trees.</li>
<li><b>Starstone</b>: hitting rocks, more at night.</li><li><b>Moonpearl</b>: with a catch, or on the beach.</li>
<li><b>Glimmer Moss</b>: digging out old stumps, or with weeds at night.</li></ul>
<p>Luck potions make them more likely. Golden Grove (sap and heartwood) and Stardrift Isle (starstones) are full of them.</p>
`},

{ id:'tables', group:'island', title:'Crafting tables', html:`
<p>Place a crafting table and stand next to it, then open the Craft panel. The top of the panel says which table you're at. A bigger table does everything the smaller ones do.</p>
<table class="t"><tr><th>Table</th><th>How you get it</th><th>What it adds</th></tr>
<tr><td>None</td><td></td><td>Repair tools, make Flimsy tools and a few simple pieces</td></tr>
<tr><td>Workbench</td><td>Bramble gives you one when he teaches woodworking; you can make more</td><td>All everyday woodworking, Sturdy tools, first-rank enchantments</td></tr>
<tr><td>Carpenter's Bench</td><td>Its plan comes once you've made 16 different things</td><td>Rare-plan showpieces, Golden tools, second-rank enchantments and Double Output, plus Rocking Horse, Garden Wagon, Rolltop Desk and Vine Pergola</td></tr>
<tr><td>Master Workbench</td><td>Its plan comes once you've made 30 different things, one of them a Carpenter's Bench</td><td>Heirloom tools, the strongest enchantments and the Twin Charm's binding, plus Carousel Music Box, Weaving Loom, Garden Windmill and Garden Gazebo</td></tr></table>
<p>Building a table for the first time teaches its pieces. Materials are in the <a href="#crafting">Woodworking</a> table.</p>
<h3>Chests beside a crafting spot</h3>
<p>Set a storage chest right beside any crafting table, the Wood Stove, a campfire or the sewing machine and it is tethered to it. While you stand at that spot, whatever is in its chests counts as yours for woodworking, custom furniture, making tools, enchanting, cooking and sewing there, as if it were in your bag. Your bag is used up first, then the chests. Recipe counts and search include the chests, and the top of the panel says how many things the chests add.</p>
<p>Reach: the gap between the chest's edge and the spot's edge can be about as wide as the spot itself, and never less than a little over one step for the small ones. While you place or move a chest or a crafting spot, a faint dashed line shows each tether it would make. Several chests can feed one spot, and one chest can feed several spots.</p>
<p>Chests only count on your own island. Town projects, favors and islanders' requests still take things from your bag only.</p>
`},

{ id:'custom', group:'island', title:'Custom furniture', html:`
<p>Once you've made 10 different woodworking pieces, crafting gets a <b>Design</b> tab. Stand at a crafting table, pick a piece and choose every part of it yourself.</p>
<table class="t"><tr><th>Piece</th><th>Parts you choose</th></tr>
<tr><td>Chair</td><td>11 legs, 12 backs, 7 seats, 5 arms, 8 trims</td></tr>
<tr><td>Table</td><td>10 bases, 8 tops, 6 aprons, 9 things on top</td></tr>
<tr><td>Bed</td><td>7 frames, 10 headboards, 6 footboards, 7 beddings, 5 canopies</td></tr>
<tr><td>Shelf</td><td>7 bodies, 6 crowns, 5 bases, 7 fillings</td></tr>
<tr><td>Lamp</td><td>7 bases, 6 stems, 9 shades, 5 finishes</td></tr>
<tr><td>Dresser</td><td>6 bodies, 6 feet, 7 fronts, 6 handles, 6 tops</td></tr></table>
<p>That's 68,412 shapes. On top of that: 16 woods and paints, a second wood, 5 metals, 14 fabrics and 9 patterns. A preview pinned at the top shows the piece as you go; drag it to turn it. The options are split into <b>Shape</b> and <b>Colors</b>, and Colors only lists the woods, metals and patterns your crafting table can do. <b>Surprise me</b> picks a matching set in one style (rustic, cottage, antique, modern or woodland).</p>
<h3>Unlocking parts</h3>
<ul><li>A <b>Workbench</b> opens the everyday parts, woods and finishes.</li>
<li>A <b>Carpenter's Bench</b> opens fancier ones (turned and twisted legs, wingbacks, marble tops, damask and velvet).</li>
<li>A <b>Master Workbench</b> opens the finest (cabriole and claw feet, shield backs, sleigh beds, stained glass, gold leaf, ebony).</li>
<li>A few rare parts only come from <b>sketches</b>: claw feet, carved leaf backs, moss cushions, moonpearl finials, starstone inlay, root bases, hollow-trunk shelves, carved forest headboards and more.</li></ul>
<h3>Sketches</h3>
<p>Now and then a whole furniture sketch turns up: about 1 dig in 80, 1 felled tree in 50 and 1 catch in 250. The sketch goes straight into your designs and teaches any rare parts it uses.</p>
<p>A design of any kind (a sketch, a Woodworking Plan, an enchanting scroll or a rare plan) comes on its own. A dig spot that gives one has no fossil in it, a tree that drops one when it falls gives no wood, and a catch that brings one up loses the fish.</p>
<h3>What pieces are worth</h3>
<ul><li>Every copy sells for its materials plus 15%, so you can't get rich making the same chair over and over.</li>
<li>The <b>first time you sell a design you made yourself</b>, you get a craftsmanship bonus on top: more for detailed parts and for materials you can't farm (iron, planks, clay, stumps, rare ingredients). It's usually 700 to 3,500 clams, and much more when rare ingredients go in.</li>
<li>Only 2 new designs a day earn the bonus. Sell the rest another day and they still get it.</li></ul>
<h3>Islanders' requests</h3>
<p>An islander you're friends with (friendship 3+) sometimes asks you to make something and shows you a sketch of it, in a style that suits them (gruff: rustic, elegant: antique, dreamy: woodland, sporty and lazy: modern, cheerful and caring: cottage). Make it at a crafting table, then talk to them and hand it over.</p>
<p>Open requests are listed in the Design tab. Press <b>Start</b> and the designer opens on their kind of piece with nothing picked. Their sketch sits next to your piece at the top, framed the same, and dragging either one turns both, so you can check the back and sides. Parts you haven't picked yet show see-through. Work out each part and color from the sketch and pick it yourself.</p>
<ul><li>Make it and Save stay off until every part is picked. Surprise me isn't offered while you build a request.</li>
<li>A match line under the pictures gives a rough word for how close you are: Not close enough yet, Close enough to hand over, Very close, or Spot on. It counts parts you haven't picked as wrong.</li>
<li>Press Back any time; the row then says <b>Keep going</b> and your picks are still there, until you hand the piece over or close the game.</li></ul>
<ul><li>The closer it is to the sketch, the more they pay. Shape counts most, then the wood, then the fabric.</li>
<li>Get at least half of it right or they'll ask you to try again.</li>
<li>A close match is +3 friendship, a looser one +2. They keep the piece.</li>
<li>Each islander asks at most once every 2 weeks, and you can have 2 requests open at once.</li></ul>
${tip('Your saved designs are kept, so making a matching set of chairs is quick: press Make on the saved design.')}
`},
{ id:'pets', group:'island', title:'Pets: dogs and cats', html:`
<p>You can have one pet: a dog or a cat. It follows you around, explores your island or stays at home.</p>
<h3>Finding one</h3>
<p>While you don't have a pet (and there's no Pet Basket in your bag), a stray dog wanders one small part of your island each day and a stray cat wanders another. They move to new spots every day. They only turn up on your own island, never on a friend's island or a boat trip.</p>
<h3>Winning one over</h3>
<ol><li><b>Wary.</b> At first it keeps at least 5 m away and backs off if you get closer.</li>
<li><b>Food.</b> Drop some food near it (fish, fruit, a crop or something you cooked) and step back. It comes over and eats it once you're a few metres from the food. Fish you drop near a stray are set down instead of released. After eating it stops avoiding you, but it still runs off a few metres if you <b>run</b> at it, or walk <b>straight</b> at it from close by. Hold Shift, or push the joystick only part way, to walk slowly, and come at it from the side.</li>
<li><b>Trust.</b> Call it (<i>Psst psst psst</i> for a cat, <i>Tchk tchk tchk</i> for a dog) from up to 6 m away, or pet it if you can get right next to it. Each call counts once and a pet counts twice. After 3 it trusts you: it comes over and follows you a short way, but not far from its spot.</li>
<li><b>Collar.</b> Walk up with a <b>Pet Collar</b> in your bag and choose <b>Put on collar</b>. The pet is yours, and you pick its name from a list.</li></ol>
<p>How far you've got with each stray is kept until the end of the day. Tomorrow's strays start over.</p>
<h3>Pet Collars</h3>
<p>Sewn at a <b>Sewing Machine</b> (see Sewing) from <b>6 weeds</b> (or skeins of yarn). One collar fits a dog or a cat.</p>
<h3>Coats</h3>
<p>Each stray's coat is rolled when it turns up: Common 89.6%, Rare 10%, Very rare 0.4%, Legendary 1 in 5,000.</p>
<table class="t"><tr><th>Rarity</th><th>Dogs</th><th>Cats</th></tr>
<tr><td>Common</td><td>Golden, Cocoa, Black and Tan, Cream</td><td>Ginger Tabby, Grey, Black, Tuxedo</td></tr>
<tr><td>Rare</td><td>Dotty, Blue Merle</td><td>Calico, Siamese</td></tr>
<tr><td>Very rare</td><td>Ember, Silver</td><td>Lilac, Snow Smoke</td></tr>
<tr><td>Legendary</td><td>Starlit (glows)</td><td>Moonlit (glows)</td></tr></table>
<h3>Looking after your pet</h3>
<p>Walk up to your pet and choose <b>Pet</b> to give it a fuss and pick what it does:</p>
<ul><li><b>Follow me</b>: it comes everywhere with you, into houses and onto friends' islands. Pets don't come on boat trips; it waits at home and joins you again when you're back.</li>
<li><b>Go explore the island</b>: it wanders around your island near your house and sometimes trots over to say hello.</li>
<li><b>Stay home</b>: it stays inside your house.</li>
<li><b>New name</b>: pick another name from the list.</li></ul>
<p>Friends on the same island as you see your pet.</p>
<h3>Giving a pet away</h3>
<p>Choose <b>Give to a friend</b>. Your pet curls up in a <b>Pet Basket</b> in your bag. Mail the basket from the Friends tab or put it in a trade. Whoever has the basket chooses <b>Let it out</b> in their bag to take the pet, as long as they don't already have one. You can also let it out again yourself. A basket can't be sold, set down on the ground or given to an islander. While you have a basket in your bag, no strays turn up.</p>
`},

{ id:'sewing', group:'island', title:'Sewing: rugs and clothes', html:`
<p>You sew at a <b>Sewing Machine</b>. Once you know woodworking, ask Pemberton <i>"Do you sell sewing machines?"</i> and he'll sell you one for <b>12,000 clams</b> (he only offers it while you don't already own one). Place it on your island or in your house, walk up and press <b>Sew</b>. Pick a rug or a piece of clothing, set its shape and size, then <b>paint it pixel by pixel</b>.</p>
<h3>Yarn</h3>
<p>Weeds are free yarn. If you'd rather not pull them, buy <b>Skeins of Yarn</b> at the machine, delivered from Pemberton's: <b>30 clams each</b>, in 10s or 25s. One skein works like one clump of weeds in any recipe here (rugs, clothes, the Pet Collar), and skeins get used before weeds. A skein sells back for 5.</p>
<h3>Colours</h3>
<p>There are 32 yarn colours. You start with five muted ones: Oatmeal, Ink, Brick, Navy and Pine. The rest come in packs, listed at the bottom of the machine's list:</p>
<table class="t"><tr><th>Pack</th><th>Colours</th><th>How you get it</th></tr>
<tr><td>Earthy Yarns</td><td>Stone, Bark, Earth, Biscuit, Chestnut</td><td>Reach Apprentice sewing skill (3 pieces sewn)</td></tr>
<tr><td>Garden Yarns</td><td>Fern, Moss, Pistachio, Butter, Honey</td><td>Reach Tailor sewing skill (8 pieces sewn)</td></tr>
<tr><td>Sunset Yarns</td><td>Poppy, Berry, Coral, Marigold, Sunshine</td><td>Ordered from Pemberton at the machine for 5,000 clams, once you're an Apprentice</td></tr>
<tr><td>Seaside Yarns</td><td>Snow, Pebble, Slate, Lagoon, Sky, Mist</td><td>Found only: washes up in a bottle on your beach</td></tr>
<tr><td>Blossom Yarns</td><td>Cornflower, Lilac, Plum, Blossom, Rose, Night</td><td>Found only: washes up in a bottle on your beach</td></tr></table>
<p>Once you own a Sewing Machine, there's an 8% chance each day that a bottle with a pack you haven't found yet washes up on your own island's beach (never more than one lying there at a time). Pick it up and the colours are yours. Old designs that already use a colour you don't have still sew as they are; you just can't paint with that colour until you get its pack.</p>
<p>The machine sells back for 3,000. You can't use a machine on a friend's island.</p>
<p>The search box at the top of the machine's list finds your clothes, rug designs and the Pet Collar by name, part or material (<i>weeds</i>, <i>long sleeves</i>).</p>
<h3>Getting better</h3>
<p>Every piece you sew counts toward your sewing skill. The better you get, the finer your grid (more detail) and the more alterations your clothes can carry.</p>
<table class="t"><tr><th>Skill</th><th>Pieces sewn</th><th>Grid</th><th>Alterations</th><th>Opens</th></tr>
<tr><td>Beginner</td><td>0</td><td>8 x 8</td><td>0</td><td>Rectangle, round, oval and runner rugs; shirts and dresses</td></tr>
<tr><td>Apprentice</td><td>3</td><td>12 x 12</td><td>1</td><td>Octagon rugs, borders, plush pile; coats and overalls; pockets, collars, cuffs, buttons</td></tr>
<tr><td>Tailor</td><td>8</td><td>16 x 16</td><td>2</td><td>Cloud rugs, tassels, braided edges; robes, bell sleeves; ruffles, bows, hoods, lace</td></tr>
<tr><td>Artisan</td><td>16</td><td>24 x 24</td><td>3</td><td>Star and leaf rugs, scalloped edges; puffed sleeves, ballgowns; capes, studs, coat tails, patches</td></tr>
<tr><td>Master</td><td>30</td><td>32 x 32</td><td>5</td><td>Shell rugs, pom-poms; the strange ones: leaf mantles, toadstool epaulettes, fins down the back, glowing trim, orbiting stars, little wings</td></tr></table>
<p>An old design painted on a coarser grid can be moved up to your current grid with one click, then refined.</p>
<h3>Painting</h3>
<ul><li><b>Brush</b> paints one square, <b>Fill</b> fills a patch of one colour, <b>Pick colour</b> copies a colour from the painting.</li>
<li><b>Mirror</b> paints both sides at once.</li>
<li><b>Undo</b> steps back through your last 60 changes: brush strokes, fills, patterns, and shape, size and edge choices.</li>
<li><b>Start from</b> stripes, a check, a border or a diamond in your two colours, then paint over it.</li>
<li>On clothes, the middle half of the painting is the front; the outer quarters wrap round the back.</li>
<li>The 3D preview above the painting holds still. Drag it sideways to turn it.</li></ul>
<h3>Rugs</h3>
<p>Choose the shape, width and length (0.6 to 3 m), edge, pile and edge colour. A rug costs weeds (or yarn) by its size (plush pile and tassels or pom-poms take a few more). It goes in your bag; place it like any furniture.</p>
<ul><li>Copies sell for their materials plus 15%.</li>
<li>The first time you sell a rug you designed, you get an art bonus for the work: more colours, a finer grid and fancier shapes and edges pay more (from a few hundred for a simple two-colour rug to about 3,000 for a big, detailed one). Up to 2 new rugs a day get the bonus.</li></ul>
<h3>Clothes</h3>
<p>Choose a garment (shirt, dress, coat, overalls, robe, skirt and top), sleeves, length and, for dresses, robes and the skirt and top, how full the skirt is. The skirt and top is a top over a separate skirt with a waistband in your painting's second colour; Cropped is a mini skirt, Regular comes to the knee and Long nearly to the ground. Then add alterations. Clothes take weeds, plus a little extra for some alterations (iron for studs, branches for a leaf mantle, clay for toadstools, glimmer moss for glowing trim, a starstone for orbiting stars, heartwood for wings).</p>
<p>Finished clothes go in your <b>closet</b> at the Sewing Machine. Press <b>Wear</b> to put one on, <b>Take off</b> to go back to your usual outfit. Friends see what you're wearing, painting and all. Picking a different outfit in Menu &gt; Change my look takes sewn clothes off.</p>
`},
{ id:'cooking', group:'island', title:'Cooking', data:'recipes', html:`
<p>Mabel teaches cooking once she knows you. Cook at a <b>campfire</b> (craftable; simple dishes marked "fire") or a <b>Wood Stove</b> (anything). Dishes sell well, islanders love them, and eating one makes you walk a little faster for 5 minutes. "Fish" or "fruit" in a recipe means any fish or fruit.</p>
<p>Search the Cooking tab by dish or ingredient. A fish or fruit name also finds the dishes that take any fish or fruit, so <i>apple</i> finds Fruit Tart.</p>
`},

{ id:'style', group:'island', title:'Clothes and your look', html:`
<p>Change my look lets you restyle your character any time. Pemberton has a Clothes tab (4 pieces a day); some pieces only come as favor gifts. There are outfits, outfit colors and accessories in four slots: hat, glasses, neck and back. Clothes go straight to your wardrobe, never the bag. Wings and the balloon animate.</p>
<p>Dresses and skirts on the rack include the Flowery sundress, Ballet tutu, Pinafore dress, Blouse and plaid skirt, Heart sweater and skirt, Gingham picnic dress, Ruffle party dress and the Princess gown. Each takes whatever outfit color you pick.</p>
<p>Bows: hair bows in pink, red, lavender, mint, sky blue and white, a polka dot bow, twin bows and a bow headband all go in the hat slot, so you wear one of them instead of a hat. The ribbon choker and the floppy neck bow go in the neck slot, and the big satin back bow in the back slot, so you can wear a hair bow, a neck bow and a back bow at once. Heart shades go in the glasses slot. The full list with prices is on the <a href="#clothes">Clothes</a> page.</p>
`},

/* ============================== MAGIC ============================== */
{ id:'wendell', group:'magic', title:'Wendell the wizard', html:`
<p>Wendell is a semi-retired wizard whose tower appears near the plaza after Lumi's wish (2 starfish and a sand dollar).</p>
<h3>Inside the tower</h3>
<p>Wendell works inside his tower. Walk up to the door and press Enter. The first time you go in, he introduces himself if you haven't met yet, or says hello and tells you where things are if you have.</p>
<p><b>Downstairs, the workroom:</b></p>
<ul><li><b>Wendell</b>, by his cauldron. Talk to him for everything on this page: potions, enchanting lessons, changing the island (his big jobs and the hand spells he teaches) and the isles.</li>
<li><b>The cauldron</b>: tap it to go straight to the potion shop.</li>
<li><b>The bookshelves</b>: pull out a book at random. Two of them tell you how close you are to his moving and land spells.</li>
<li><b>The lectern</b>: his enchanting lessons, once you've met him. When he has nothing to teach yet, a note in the margin says what comes next.</li>
<li><b>The scrying bowl</b>: another way to start moving a building or shaping the land, once he can. Until then it says what the next spell needs.</li>
<li><b>The star chart</b>, the workbench, his owl Hoot and the armchair are there to look at. Starfall Isle shows on the chart once it has risen.</li></ul>
<p>Wendell only lists what he can do right now. <b>Change the island</b> holds all his island work. Under it he asks: <b>Big job</b> or <b>Small job</b>. A big job is one he does himself, for clams: <b>Move a building</b> and <b>Shape the land</b>, each appearing once the island is ready for it (below). A small job is a <b>hand spell</b> he teaches you, which you then cast yourself for free (see Hand spells). Change the island shows when he has either kind to offer. When there's a new spell to learn, it goes to the top of his list and Small job comes first, and he mentions it in his hello. He also tells you the first time you see him after moving buildings or shaping land opens up. <b>Enchanting</b> appears when he has a charm to teach you. Until then he now and then says plainly what's needed: how big your house and how many shops backed, or for enchanting, that it starts with Pippa, or how many more enchantments to put on your tools.</p>
<p>Moving a building, shaping land and raising an isle all happen outdoors, so you step out of the tower to plan and watch the spell. After you move a building or shape the land (or cancel), you're back inside the tower, where you started.</p>
<p><b>Upstairs, the observatory</b> (take the stair by the star chart):</p>
<ul><li><b>The telescope</b>: by day you see sky and clouds. At night you see one of five constellations, a different one each day, or Starfall Isle hanging over the Crags once it has risen.</li>
<li><b>The glass dome</b>: an empty cushion waiting for Starglass. Once Starfall Isle has risen, a Starglass Shard sits there.</li>
<li>The orrery, the star globe and the desk are for looking at.</li></ul>
<p><b>The balcony</b>: a little door in the observatory glass leads out to an iron balcony round the top of the tower. Wendell only lets friends out there. Until your friendship with him reaches 5 he stops you at the door. A chat with him is worth 1 the first time each day, and each favor you do him is worth 3. Once you're friends, step out, walk round the balcony for the view over the island, and walk back in at the door.</p>
<h3>Luck potions</h3>
<p>Each lasts 10 real minutes and makes rare finds of one kind far more likely (rare things about 3.5x, very rare and legendary about 3x).</p>
<table class="t"><tr><th>Potion</th><th>Price</th><th>Luck for</th></tr>
<tr><td>Angler's Draught</td><td>3,000</td><td>Fish</td></tr><tr><td>Fluttercharm Tonic</td><td>3,000</td><td>Bugs</td></tr>
<tr><td>Diviner's Elixir</td><td>3,000</td><td>Fossils, beach finds, swatch books</td></tr><tr><td>Lucky Star Elixir</td><td>8,000</td><td>All three</td></tr></table>
<h3>Moving buildings</h3>
<p>Needs a house with 16 floor squares and 2 shops backed. Your house 30,000, anything else 50,000. You see a see-through preview before paying, and you can turn, tilt and zoom the view while you place it, with the buttons at the side, two fingers, or the mouse. (Keepers you've invested in will also move their own buildings for free.)</p>
<p>The check uses the building's real outline, so buildings can stand about a step apart. If a spot is a little off, the preview slides over to the nearest spot that fits. When it can't fit, it says what is in the way (the sea, the beach, a river or pond, a cliff, a bridge, the plaza, a garden, ground that's too uneven, the hot spring, the firefly glade, the coral tank, or which building is too close) and a red marker shows where. An islander's house also keeps clear of the room each story place needs, built or not.</p>
<p>Shop stands, the museum and the town hall are checked at the size they grow to, so there is always room for the next upgrade. That also means other buildings can't go where one of those will grow.</p>
<p>Things you placed or planted where it lands (furniture, flowers, saplings, dropped items) are set down beside it; if there is no room anywhere near, furniture goes to your bag. Wild flowers and stumps there are cleared.</p>
<h3>Shaping land</h3>
<p>Needs a house with 24 squares and all 3 shops backed (it's under Change the island, Big job). The island is cut into squares 2.5 m across. You paint a plan onto them, and the island itself shows the plan as you go: the ground rises and sinks, water fills in, and trees, plants and furniture ride along. Nothing is paid or saved until you cast the spell. When you cast it, the land settles into its new shape right where you are, and you carry on playing. Friends on your island see the change as it happens.</p>
<table class="t"><tr><th>Tool</th><th>What it does</th><th>Price per square</th></tr>
<tr><td>Raise</td><td>Raises the ground one terrace (0.55 m), up to 24 above where it started, about 13 m. On dug water it fills the water in. On low ground it brings it back to the lowest terrace. On the sea, the island's river or its pond it makes new land.</td><td>750 per terrace, 1,250 to fill dug water or the river or pond, 2,000 for land from the sea</td></tr>
<tr><td>Lower</td><td>Lowers the ground one terrace. On the lowest terrace it sinks to a low meadow, dry ground a little lower still, and lowering that turns it to water. Land Wendell made from the sea goes back to the sea.</td><td>750 per terrace, 1,250 when it turns to water or back to sea</td></tr>
<tr><td>Water</td><td>Digs water where you paint. Water joined edge to edge to the sea or to a river is a river, with river fish. Water on its own is a pond, with pond fish. Wendell sorts that out by himself after each stroke, and changing a stretch from pond to river or back costs nothing.</td><td>1,250</td></tr>
<tr><td>Erase</td><td>Takes planned changes off those squares. It doesn't undo changes from an earlier spell (raise or lower those instead).</td><td>Free</td></tr>
<tr><td>Look</td><td>Drag to look around without painting.</td><td>Free</td></tr></table>
<p>Land from the open sea needs the town hall at level 2, and can't go in the water by the dock (boats tie up there) or past the edge of the map. Turning the island's own river or pond into land doesn't need the town hall.</p>
<p>Water sits where you put it. Dug on any terrace above the lowest, its surface sits just under the terrace most of that square stands on and it is about a terrace deep, so a pond on a mountain is a mountain pond, not a pit down to the sea. On the lowest terrace it is at the sea's level, as before. Wherever water meets lower dry ground, it spills over the edge as a waterfall into a small splash pool Wendell digs in the square below (that pool can spill again, a few times at most, and it is part of the plan and its price). Where it meets lower water, it falls into that, with foam where it lands. Water stepping down just one terrace into more water runs down as rapids instead: a sloping run of white water with a few rocks poking out. Rivers run on their own: downhill to lower water next to them, never uphill, and on the level they drift slowly toward the water they join. Ponds lie still. A river can run from a pond on a hilltop down over the edge to the sea. Fish live in water up on the hills too: pond fish in ponds, river fish in rivers. When a tall hill stands between you and the camera, the camera rises over it, or comes in closer if it would have to go very high.</p>
<p>You can shape the whole island: the shore, the beach, the island's river and pond, the plaza, the waterfall and Wendell's isles. Only a few things are kept as they are, because breaking them would leave you stuck:</p>
<ul><li><b>The dock's water</b>: boats need it.</li>
<li><b>A helper's work spot</b>: water can't go where a helper you fund works, because their stand has no stilts. Have Wendell move them first.</li>
<li><b>How high and how far</b>: 24 terraces up, and land from the sea only as far out as the edge of the map.</li>
<li><b>Your house, Wendell's tower and the dock</b> have to stay where you can walk to them: you wake up at home, come back from trips at the dock, and need Wendell to put things right.</li></ul>
<p>When a square can't change, a note pops up just above the editor's buttons saying why. Cutting off anything else (a shop, an islander's door, the bridge to the isles) is your call: Wendell mentions it when you cast and does it anyway.</p>
<p><b>The waterfall</b> is ground like any other. While its pool and the lip it spills over are as they rose, the water falls. Raise, lower or flood any square of them and the falling water stops; put those squares back and it falls again.</p>
<p><b>The isles</b> can be raised, lowered and dug the same way, with the same prices. Their trees and rocks keep their spots, and one that would stand in water you dug doesn't grow. The bridge out to each isle shows from afar, so you can see where it lands.</p>
<p>Your things never stop the water. The editor's bar counts how many of your things are in the way, and when the spell is cast Wendell clears them: furniture, things on the ground and plants and trees you planted are set down on dry ground nearby (into your bag if there's no room, where a tree comes back as a sapling), garden soil under the water is taken out, crops and flowers growing in it come back to your bag as seeds or starts (a ripe crop is picked first), trees in it are replanted nearby, and fence pieces in the water come back to your bag. Wild flowers and stumps in the way just go. Nothing of yours is lost.</p>
<p>Buildings move with their ground. Each building stands on a patch of squares: the flat ground round it, its walls and front door, and for your house the whole lot. Raising or lowering any square of that patch moves the whole patch one terrace, and the building, its furniture and its plants go up or down with it. The plaza moves the same way, all in one piece. The edge of the patch can be left behind where it meets the plaza or the shore, but never the building or its door. A patch with dug water in it has to be filled in before it can go up or down. A cliff of three terraces or more counts as a wall when Wendell checks who can still walk where.</p>
<p>Water can run under buildings. A pond or river dug through a building's patch goes under a deck of planks on posts, at the height the ground was, so the building, its door and anything standing on the deck stay right where they were. The deck covers the water squares of the patch and you walk on it like ground.</p>
<ul><li><b>Tool and brush</b>: pick the tool from the drop-down. The brush shows exactly how many squares one tap changes: 1×1, 2×2, 3×3, 4×4, 5×5 or 7×7 (each square is 2.5 m). Use the minus and plus beside it.</li>
<li><b>Hide</b>: folds the bar down to one slim row (tool, brush, Undo, Preview, Show and Cast) so you can see the island while you work. Show brings the rest back.</li>
<li><b>Preview</b>: shows the island just as the plan would leave it, with nothing of the editor on top: no grid lines, outlines, brush square, bar or buttons. Slide, turn and zoom the view as usual; nothing gets painted. <b>Back to editing</b> (or Esc) brings everything back with the same tool and brush.</li>
<li><b>Painting</b>: tap a square, or drag one finger (or the mouse) across the ground. Each drag or tap is one step.</li>
<li><b>Undo, Redo and Clear all</b>: Undo goes back one step at a time, up to 100. Clear all takes the whole plan off at once, and Undo brings it back. Ctrl+Z and Ctrl+Y work on a keyboard.</li>
<li><b>Before and After</b>: flips between the island as it is now and the plan.</li>
<li><b>Moving the view</b>: on a phone, slide the view with two fingers (or one finger with the Look tool). Spread or pinch your fingers clearly to zoom, and twist them clearly to turn; a little drift or twist while you slide only slides, and after a long slide it takes about twice as much to start zooming or turning. Two fingers never paint: if a stroke had started when the second finger lands, it is taken back, and Redo puts it back if you meant it. With a mouse, scroll to zoom, hold Shift and scroll to tilt, drag with the right button to turn and tilt, and drag with the middle button to slide. On a keyboard, Q and E turn and WASD or the arrows slide. The buttons at the side turn, zoom, tilt and reset the view.</li>
<li><b>Footbridges</b>: where new water crosses a path, a wooden footbridge appears over it for free.</li></ul>
<h3>Presets</h3>
<p>The Presets tool puts down a whole ready-made landscape at once, with round edges that follow the ground like the island's own hills and ponds, instead of square blocks. Pick one from the list, pick Small, Medium or Large, and tap the ground. The island shows it there straight away. Drag it about with one finger (the ground catches up when you let go), turn it an eighth at a time with Turn, then press Place to add it to the plan. Anything else on the ground slides the view as usual.</p>
<table class="t"><tr><th>Preset</th><th>What it is</th><th>Small / Medium / Large</th></tr>
<tr><td>Pond</td><td>A rounded pond with sloping banks. Pond fish.</td><td>About 9, 14 and 20 m long</td></tr>
<tr><td>River</td><td>A winding stretch of river that narrows at both ends. River fish.</td><td>16, 26 and 36 m long</td></tr>
<tr><td>Beachy bay</td><td>A round bay of sea water with a sandy beach round it. Its mouth has to open onto the sea, and it turns to face the sea by itself (Turn still turns it). Sea fish.</td><td>Water about 10, 15 and 21 m across, beach 3.5, 5 and 6.5 m wide</td></tr>
<tr><td>Scenic waterfall</td><td>A rise with a flat top and a pool on it that spills over a sheer face into a pond below. Terraced sides at the back and sides lead up to the top. Pond fish in the pond below, none in the pool up top.</td><td>3, 4 and 6 terraces tall, top about 8, 12 and 15 m across</td></tr>
<tr><td>Lake with islet</td><td>A wide lake with a little round island in the middle you can stand on. Pond fish.</td><td>About 14, 20 and 28 m long</td></tr>
<tr><td>Rolling hill</td><td>A round hill of gentle terraces you can walk up from any side.</td><td>About 12, 18 and 26 m across, 1.5, 2.3 and 3.3 m high</td></tr>
<tr><td>Cliff lookout</td><td>A flat-topped rock with sheer cliffs all round but one side, where terraces lead up to the top.</td><td>3, 5 and 7 terraces tall, top about 7, 10 and 14 m across</td></tr></table>
<p>The flat top of a waterfall or lookout sits that many terraces above the ground in its middle.</p>
<p><b>Price</b>: half of what painting the same ground square by square would cost (water squares like dug water, raised squares by the terraces they go up, squares raised out of the water like new land plus the terraces above the lowest, beach squares like lowering). Squares that are already water cost nothing. The bar shows the price before you place it. On open grassland a medium one comes to roughly 14,000 clams for a pond or river, 20,000 for a hill, 28,000 for a lake, 34,000 for a lookout, 45,000 for a waterfall and 52,000 for a bay. Large ones cost about twice as much as medium, or nearly three times for a hill, lookout or waterfall.</p>
<p><b>Taking one away</b>: with the Presets tool, tap a preset already on the island and press Remove. That costs half of what it cost to make, and the ground goes back to how it was before it went down. Erase, or Undo, takes one off the plan before you cast. If the preset you picked also fits there, the bar offers Place too, to put the new one over the old one.</p>
<p><b>Where they can go</b>: anywhere the square by square tools can change, under the same rules. That includes over the island's waterfall, over other presets, by bridges, on spots kept for buildings or stories, and partly in the water. The bar says why in red when one can't go somewhere. What stops a preset:</p>
<ul><li>It reaches a building or your building lot. (Raise and Lower move a building's ground in one piece, which a preset can't do.)</li>
<li>It reaches one of Wendell's isles. Presets go on the main island only.</li>
<li>Water would cover a helper's work spot. Wendell can move them first.</li>
<li>It would raise land out of the sea by the dock, or out of the open sea before the town hall reaches level 2, or further out than the magic reaches.</li>
<li>Every square it covers is already water, so there is nothing to change.</li>
<li>A bay needs some shore to sit on, and its water has to reach the sea.</li>
<li>The island already has 40 presets.</li></ul>
<p>A pond, river or lake laid on high ground keeps its water up there: its surface sits just under the lowest ground round its edge, about a terrace deep, with pond or river fish. On the lowest ground it is at the sea's level. When presets overlap, the newest is on top: a hill, waterfall or lookout covers the water and beach of presets under it. A preset over the waterfall's pool or lip stops the water falling, the same as raising or flooding those squares, and the water comes back if the preset is taken away.</p>
<p>A hill, waterfall or lookout fills in any water you dug and any low ground under it, and a waterfall or lookout first levels squares you raised or lowered under it, so its top sits where it shows. That is part of its price.</p>
<p>Your things in a preset's water are cleared the same way as for dug water. Undo, Redo, Clear all, Before and After, Preview and Cancel all include presets. If the Presets tool is showing one that fits when you cast, it goes in with the plan.</p>
<p>The bar shows what the plan changes and what it costs. Cast takes the clams and the ground settles into its new shape. A spell voucher from the Wizard's Garden comes off the price. Cancel puts everything back as it was.</p>
<p>Wendell also raises new isles from the sea, below.</p>
`},

{ id:'handspells', group:'magic', title:'Hand spells', html:`
<p>Wendell teaches three spells you cast yourself. They cost nothing to cast, and once you know one it's yours for good, on any island where you can change things. Ask him to <b>Change the island</b>, then <b>Small job</b>. He only offers the next spell you can learn, one at a time, in this order:</p>
<table class="t"><tr><th>Spell</th><th>What it does</th><th>Wendell asks for</th><th>When</th></tr>
<tr><td>Raise and Lower</td><td>Raises or lowers one square one terrace (0.55 m) per cast. There's no height limit: raise it as high as you like. Lowering goes down to the lowest terrace, then sinks it to a low meadow, and that's as low as it goes.</td><td>A fossil (any kind)</td><td>Once you've met him</td></tr>
<tr><td>Paths</td><td>Paints a square of path (packed dirt with stones), or erases one. Erasing works on the island's own paths too, and painting there again brings the old path back.</td><td>5 stones</td><td>After 10 casts of Raise and Lower</td></tr>
<tr><td>Water</td><td>Digs a square of water, or fills in a square you dug.</td><td>A fish from a pond</td><td>After 10 casts of Paths</td></tr></table>
<h3>Casting</h3>
<ul><li>Learning a spell puts your <b>spell book</b> in your hand. It's with your tools (the tool button) from then on, next to the watering can and the rest.</li>
<li>With the book out, a purple button at the edge of the screen, just above the cast button, shows the spell in hand. Tap it to open the list of spells you know (Raise, Lower, Path, Erase path, Dig water, Fill in) and tap one to pick it. The list opens upward, or beside the button on a short screen such as a phone held sideways. Tapping the button again, or anywhere else, closes the list. Notes that pop up keep clear of the button, and it hides while someone is talking to you.</li>
<li>The square you'd cast on is outlined on the ground in front of you, in the spell's color, or red when that square can't be changed (the reason pops up if you cast anyway). Press the cast button to cast there. You can also tap a square near you (within about 6.5 m) to cast on it; tapping further away walks you there as usual.</li>
<li>Each cast changes one square, 2.5 m across, right away: the ground swells up or sinks with a puff of dust and a soft thump, water fills in with a ripple, or drains away as the ground comes up. Things standing there (furniture, plants, lamps, grass) go up and down with the ground. Wild trees and rocks that end up in water or on a cliff go.</li>
<li>Friends on your island see your casts as they happen.</li></ul>
<h3>Water by hand</h3>
<p>Hand-dug water follows the same rules as Wendell's (see Shaping land): its surface sits just under the terrace most of its square stands on, about a terrace deep, it is a river where it joins the sea or a river and a pond where it doesn't, and where it meets lower ground it spills over into a splash pool below (up to 4 pools per cast). Rapids and waterfalls form by themselves where it steps down. You can't dig the square you're standing on, or one with your furniture, plants, things on the ground, fences or garden soil in it (move them first). Wild flowers and stumps in it wash away. Where a path crosses your water, a footbridge goes over it for free.</p>
<h3>What hand spells leave alone</h3>
<p>The island's own river and pond, the open sea, bridges, the dock and the water by it, buildings and the ground they stand on (walls, doors, your lot), the plaza and the spots where helpers you fund work. Paths can go right up to a front door, though. And they don't do Wendell's big jobs: moving buildings, raising land out of the sea or sending it back, presets. For those, ask him for a big job.</p>
<p>The shore and beach are yours to shape: raise them, lower them or dig water there. So is the waterfall. Raise or lower a square of its pool or the lip it spills over and the water stops falling (a note says so); put those squares back and it falls again. Its pool counts as water already, so you can't dig it or lay a path on it. The squares where the waterfall drops into the river count as the island's own river.</p>
`},

{ id:'isles', group:'magic', title:'Wendell\'s isles', html:`
<p>Once the tower is up and the island is ready, Wendell starts talking about old land sunk under the sea ("You look distracted"). He raises six isles, one at a time, at least a day apart. A day after each one rises he writes to you, and the new land option is back at the top of his list. While there's nothing to raise, it isn't there. He never lists requirements: he says one hint for the first thing missing, in this order: relics, then the town hall, trade (shops), the museum, a neighbor's dream, then the price.</p>
<table class="t"><tr><th>#</th><th>Isle</th><th>Hidden requirements</th><th>Relics</th><th>Clams and materials</th><th>What's there</th></tr>
<tr><td>1</td><td>Clover Meadow</td><td>Town Hall, one shop backed</td><td>Heartwood Acorn</td><td>60,000, 30 wood, 15 stone, 10 flowers</td><td>Grass and wildflower fields, an orchard of a fruit you don't grow, a fishing pond with a brook and a footbridge, low hills, an old windmill</td></tr>
<tr><td>2</td><td>Sandpiper Dunes</td><td>Marlo backed, museum's first milestone</td><td>Sunken Ley Stone</td><td>120,000, 10 beach finds, 20 branches, 6 coconuts</td><td>All sand and palms, a long spit of dunes running out to sea, a big shipwreck, the best beachcombing</td></tr>
<tr><td>3</td><td>Old Pinewood</td><td>Grand Town Hall, Pemberton backed, Bramble's workshop dream open</td><td>Frostpine Cone, Amber Sliver, Heartwood Acorn</td><td>180,000, 60 wood, 20 stone</td><td>Big misty pines that grow back overnight, the Grandfather Stump, site of Bramble's workshop</td></tr>
<tr><td>4</td><td>Lantern Bluff</td><td>All three museum milestones, the workshop open</td><td>Moonsap Vial</td><td>220,000, 30 planks, 8 iron, 10 clay</td><td>Cliff-top plateau with raised knolls, a spring that spills over the cliff as a waterfall, sea stacks offshore, pines, good rocks, the old lighthouse</td></tr>
<tr><td>5</td><td>Hollow Crags</td><td>All three shops at tier 2, the reef at Teeming</td><td>Amber Sliver, Living Coral Crown</td><td>350,000, 15 iron, 30 stone, 2 fossils</td><td>Bare stone and gravel, a quarry of iron-rich rocks (and now and then an emerald), boulders, scree and rock outcrops, stone spires, old ruins, a sunken grotto with steps down to a pool; site of Pemberton's forge</td></tr>
<tr><td>6</td><td>Starfall Isle</td><td>The Island Charter signed and Wendell's last letter</td><td>Living Coral Crown, Starglass Shard, Moonsap Vial</td><td>500,000, and one each of: plank, honey, tea cake, iron fitting, flour, bath salts</td><td>A small isle in the sky beside Hollow Crags, up a stair of glowing stones. Always night up there, with its own bugs and the star altar</td></tr></table>
<p>Each isle rises off the new coast (see The far shore). On islands from the island maker, the directions the isles rise in are picked for that island, so they're not in the same places on every island. Wendell tells you which direction an isle will rise in when he first brings it up.</p>
<p>The first isle isn't mentioned at all until the island is ready for it. The day after each isle rises, Wendell writes a letter hinting which way to look for the next. Starfall Isle is different: Wendell says nothing about it until the Island Charter is signed, and his letter the day after is the hint.</p>
<h3>What each isle gives</h3>
<ul><li><b>Clover Meadow</b>: the pond and the brook are fishable (pond fish and river fish). 7 fruit trees, an orchard of 12 more, and 28 other trees.</li>
<li><b>Sandpiper Dunes</b>: 34 palms and nothing else grows there. Every day it has 12 shells, 5 pieces of coral and 5 dig spots. The shipwreck is big. Hazel's wreck story and the diving bell are there.</li>
<li><b>Old Pinewood</b>: 32 big pines and cedars. Each gives 5 wood when it falls with a plain axe, 7 with One-Swing. They grow back the next day.</li>
<li><b>Lantern Bluff</b>: 5 rocks and 34 trees.</li>
<li><b>Hollow Crags</b>: 12 rocks. A crags rock is iron-rich: each hit gives iron half the time (stone 30%, clay 20%), plus a 1 in 5 chance of an extra iron, a 4% chance of a fossil and a 2% chance of an <b>emerald</b>. That is about 2.8 iron per rock per day, against about half an iron from a rock on your island, and about 1 emerald a day if you tap out all 12 rocks (4 hits each). Emeralds come from nowhere else. They are very rare, sell for 2,500 clams, and land in the same pile as the rest of that rock's drops, so one click picks them up. The ground is bare stone and gravel, with grass and ferns only in a few mossy hollows, loose boulders and scree everywhere, and a few solid rock outcrops you walk round. 7 trees. The grotto pool at the bottom of the steps is fishable.</li>
<li><b>Starfall Isle</b>: a glowing pool, a garden of glowing mushrooms and crystals, and small rocks drifting round the edge. 18 trees.</li></ul>
<p>Trees cut on the isles grow back: Old Pinewood's the next day, the other isles' after 3 days.</p>
<h3>Starfall Isle</h3>
<p>The stair climbs from Hollow Crags. Up top it is always night, whatever the clock says, and three bugs live nowhere else: the Sky Drifter, the Comet Beetle and the rare Nebula Moth. They're in the bug catalog under "On Starfall Isle".</p>
<p>The <b>star altar</b> takes two of Wendell's spells. Leave the clams in the bowl:</p>
<ul><li><b>Aurora</b> (80,000): green and violet curtains of light over your island every clear night. Since the camera looks down at the island, you see it where its light lands: bands of green and violet drifting across the grass, streaks of it on the sea, and small lights floating in the air around you. It doesn't show in the rain, and it's fainter when it's cloudy.</li>
<li><b>Glowing paths</b> (50,000): every stone on every path lights up, each with a rune in it and its own color, and pulses of light run along the paths. Sparks rise off the stones near you. A line of glowing stones also runs down each isle's path. It's brightest at night, and you can just see it in the daytime.</li></ul>
<p>When you cast one, a beam of light goes up from the altar and the view swings out over your island so you can see the sky for a moment.</p>
<p>Both are for looks only. You can lift either one at the altar and bring it back later for free.</p>
${note('Stardrift Isle, the legendary trip island, is a different place.')}
`},

{ id:'relics', group:'magic', title:'Relics', html:`
<p>Relics are old things that remember the sunken land. They only exist once Wendell has asked for them (he "attunes" you). The first time he asks for each one he gives you a <b>free ticket</b> to the right kind of island.</p>
<table class="t"><tr><th>Relic</th><th>Best place to look</th><th>Needed for</th></tr>
<tr><td>Heartwood Acorn</td><td>Orchard Isle</td><td>Clover Meadow, Old Pinewood</td></tr>
<tr><td>Sunken Ley Stone</td><td>Shipwreck Cove</td><td>Sandpiper Dunes</td></tr>
<tr><td>Frostpine Cone</td><td>Frost Isle</td><td>Old Pinewood</td></tr>
<tr><td>Amber Sliver</td><td>Fossil Bluffs</td><td>Old Pinewood, Hollow Crags</td></tr>
<tr><td>Moonsap Vial</td><td>Moonlit Isle</td><td>Lantern Bluff, Starfall Isle</td></tr>
<tr><td>Living Coral Crown</td><td>Coral Atoll</td><td>Hollow Crags, Starfall Isle</td></tr>
<tr><td>Starglass Shard</td><td>Any rare or legendary island (always, while Wendell wants it); Moonlit Isle</td><td>Starfall Isle</td></tr></table>
<h3>Finding one</h3>
<p>Look for a <b>rune stone that hums</b> on a trip island; the relic is buried at its foot (shovel). Chances a trip holds one you still need: 60% on its own kind of island, 15% on another themed island, 5% on a plain one. Each trip without one adds 20% to that, and you never go more than two trips in a row without one: the third trip since Wendell asked (or since your last relic) always has one, whatever kind of island it is. A trip where you sail home without digging it up counts as a trip without one.</p>
${note('Relics can\'t be sold, gifted, mailed or traded. A storage chest holds them.')}
`},

/* ============================== AWAY ============================== */
{ id:'trips', group:'away', title:'Boat trips (Skipper Wick)', html:`
<p>Skipper Wick waits out on the dock, beside the trip boat on its south side. <b>2,000 clams</b> buys a trip to a random small island, or hand him a ticket to go to a named one. There's no time limit: stay until your bag is full, then sail home and see what you brought back. Trip islands don't refill and don't change your home island.</p>
<h3>Odds for a 2,000-clam trip</h3>
<table class="t"><tr><th>Result</th><th>Chance</th></tr>
<tr><td>Quiet island (nobody there, always a surprise)</td><td>38%</td></tr><tr><td>Small town</td><td>38%</td></tr>
<tr><td>Themed: Orchard, Bloom or Frost Isle</td><td>20%</td></tr><tr><td>Moonlit or Castaway Isle</td><td>2%</td></tr>
<tr><td>Rare island</td><td>1.5%</td></tr><tr><td>Legendary island</td><td>0.5%</td></tr></table>
<h3>Tickets</h3>
<p>Tickets go to a named themed island: Orchard, Bloom, Frost, Moonlit, Coral Atoll, Fossil Bluffs, Shipwreck Cove or Castaway. They come from favors (about 4%), digging (0.4%), best-friend gifts (8%), Wendell's relic asks, the circus camp and the noticeboard village. Rare and legendary islands are luck only.</p>
<h3>Group trips</h3>
<p>With friends on your island, Wick asks who's coming. Everyone gets their own copy of the island's stuff, you see each other live, and only the leader pays.</p>
<h3>Night voyages</h3>
<p>Once the lighthouse on Lantern Bluff is lit, Wick runs a night voyage once a week for 8,000, always to a Moonlit isle.</p>
<h3>Sailing home</h3>
<p>Talk to Wick on the trip island when you're done. He checks you're ready before you go; pick "Not yet" to stay.</p>
`},

{ id:'tripislands', group:'away', title:'Trip island types', html:`
<h3>Themed islands</h3>
<p>Odds never change on themed islands: the look, time of day, season and number of spots do.</p>
<table class="t"><tr><th>Island</th><th>What's special</th></tr>
<tr><td>Orchard Isle</td><td>Fruit trees of every kind; Heartwood Acorns</td></tr>
<tr><td>Bloom Isle</td><td>24 clumps of every wildflower, never winter</td></tr>
<tr><td>Frost Isle</td><td>Always winter; Frostpine Cones</td></tr>
<tr><td>Moonlit Isle</td><td>Night; Moonsap Vials</td></tr>
<tr><td>Coral Atoll</td><td>Lots of beach finds, 15 to 20 coral fragments; Living Coral Crown</td></tr>
<tr><td>Fossil Bluffs</td><td>36 dig spots; Amber Slivers</td></tr>
<tr><td>Shipwreck Cove</td><td>More bottles, sailcloth on the beach; Sunken Ley Stones and chart pieces</td></tr>
<tr><td>Castaway Isle</td><td>An islander camping who can follow you home</td></tr></table>
<h3>Weird layouts</h3>
<p>About 70% of quiet and town islands get an odd shape: River Maze, Dune Isle (all sand), The Scattered Isles, Ring Island, Mesa Isle, Crater Isle, Mossmire or Thicket Isle.</p>
<h3>Surprises on quiet islands</h3>
<ul><li><b>Treasure map in a bottle</b>: the X is a real spot on that island with a landmark clue. Dig it for a chest.</li>
<li><b>Letter in a bottle</b>: the writer becomes a pen pal.</li>
<li><b>Cave behind a waterfall</b> with a chest.</li>
<li><b>Low-tide islet</b>: walkable 12 minutes of every half hour.</li>
<li><b>Half-sunken temple</b> with a fossil in its floor.</li>
<li><b>Giant tortoise</b> asleep on the beach: climb its shell and dig.</li>
<li><b>Mushroom ring</b>: stand in it at night for Glimmer Moss.</li>
<li><b>Hot spring</b>: soak for 5 faster bites.</li></ul>
<h3>Small towns</h3>
<table class="t"><tr><th>Town</th><th>What to do</th></tr>
<tr><td>Fishing Hamlet</td><td>The old angler pays triple for one fish</td></tr>
<tr><td>Hilltop Abbey</td><td>Trade 5 fruit for 5 seeds your island doesn't grow</td></tr>
<tr><td>Circus Camp</td><td>A 300-clam cup game that wins boat tickets</td></tr>
<tr><td>Lighthouse Point</td><td>Tap Go in at the door, then walk up the winding stair yourself (push the way you want to go, or tap a step higher up). The camera stays behind you as it does outdoors. At the top you come out on the gallery: walk round it for the view. The keeper waits up there and gives you a Lighthouse Lantern once per visit. To leave, walk back in at the lamp room door and down the stair, or tap Head down to go straight out.</td></tr>
<tr><td>Smugglers' Cove</td><td>Favor-only and rare pieces at twice the price</td></tr>
<tr><td>Noticeboard Village</td><td>Three small favors, a ticket each</td></tr></table>
<p>Townsfolk are made fresh for each town and go into your contacts as pen pals.</p>
`},

{ id:'special', group:'away', title:'Rare and legendary islands', html:`
<p>Pure luck on a 2,000-clam trip (1.5% rare, 0.5% legendary). There is no cap on what you gather; how much you can carry home is the limit. Clamstone Isle's rocks and Golden Grove's trees each pay once, and Stardrift Isle's star shower drops a star every 10 to 14 seconds and ends after 100 falling stars (on top of the 22 lying about when you land), about 20 minutes of falling.</p>
<table class="t"><tr><th>Island</th><th>Tier</th><th>What happens</th></tr>
<tr><td>Clamstone Isle</td><td>Rare</td><td>Every rock pays clams</td></tr>
<tr><td>Golden Grove</td><td>Rare</td><td>Golden sap from every shake, heartwood from every first chop</td></tr>
<tr><td>The Wizard's Garden</td><td>Rare</td><td>Bellamy, Wendell's old teacher, gives a 50,000-clam spell voucher</td></tr>
<tr><td>The Plan Library</td><td>Rare</td><td>Pick any plan you don't know</td></tr>
<tr><td>The Wishing Workshop</td><td>Legendary</td><td>Bring 10 wood, get any furniture at all</td></tr>
<tr><td>Stardrift Isle</td><td>Legendary</td><td>Always night; starstones lying around and falling</td></tr>
<tr><td>The Collector's Attic</td><td>Legendary</td><td>Any museum specimen you're missing</td></tr>
<tr><td>Shimmer Lagoon</td><td>Legendary</td><td>Only very rare and legendary fish</td></tr></table>
`},

{ id:'fennick', group:'away', title:'Fennick\'s cart', html:`
<p>Fennick is a traveling frog merchant. He only comes once Otis's beacon favor lights the beacon on the Portal Station (3 iron, 10 wood). After that he arrives through the portal every 3 or 4 days and pushes his cart around the island.</p>
<p>He carries rare goods you can't get elsewhere: beach umbrellas, campfires, wind chimes, telescopes, the Golden Birdcage, now and then a rare woodworking plan (45,000), and about 1 visit in 3 a bolt of <b>Sailcloth</b>. While Barley's mill is waiting on sails, he brings as many bolts as you still need (up to 3) every visit.</p>
<p>About 1 visit in 20 he also has an <b>Enchanting Scroll</b> for one of Wendell's enchantments you don't know yet, at 60% of Wendell's fee (for example 60,000 for Luckiest). It teaches you the enchantment straight away, without Wendell's conditions. Guests don't get them.</p>
`},

{ id:'penpals', group:'away', title:'Pen pals, letters and mail', html:`
<p>Everyone you talk to goes into your contacts: islanders, shopkeepers, helpers, trip townsfolk, people from bottles, and real friends. Open them to write letters from the town hall (Write to pen pals), the desk in the Portal Station, or Menu &gt; Pen pals.</p>
<ul><li>Letters are preset templates, one a day per person, with an optional gift.</li>
<li>Replies come the next day, sometimes with a gift. Good pen pals write first now and then.</li>
<li>A pen pal from another island at friendship 8+ who has answered at least 2 letters can be <b>invited to move in</b> (needs the Town Hall and fewer than 10 islanders). They arrive the next day.</li>
<li>Letters to real friends go to their mailbox.</li></ul>
<p>Pen pals in trip towns are also the start of Wren's trade routes.</p>
<h3>Your mailbox</h3>
<p>Every letter you get lands in the mailbox beside your house: pen pal replies, letters from islanders and Wendell, letters from friends, and friend invites (with Accept and No thanks). Walk up and choose <b>Check mail</b>. The red flag is up while something in it is new or still has a gift tucked inside. A friend's letter with a gift in it puts the gift in your bag when you open it, so you need room.</p>
<h3>Packages on the doorstep</h3>
<p>When a friend sends you an item on its own, it waits as a wrapped package on your front doorstep, up to three boxes stacked. Choose <b>Open package</b> to unwrap them into your bag. If the bag fills up, the rest wait until you make room. Gifts handed to you in person go straight into your bag, or onto the doorstep if it's full.</p>
<p>Visiting a friend, their mailbox has <b>Leave a gift</b>: pick an item and it waits on their doorstep. Only items can be sent, never clams.</p>
`},

{ id:'portal', group:'away', title:'The Portal Station and friends', html:`
<p>Every island has a Portal Station near the plaza: a stone platform with an arch over stairs. "Go down" leads to the portal hall.</p>
<ul><li><b>Portal arches</b>: one per friend's island (up to 5; more opens the Friends list). Step in to travel. A dark arch means no visits left.</li>
<li><b>Home portal</b> while you're visiting.</li>
<li><b>Invite booth</b>: opens the Friends tab, to invite a friend over, invite someone by name or make an invite link.</li>
<li><b>Pen pal desk</b>.</li></ul>
<h3>Friends</h3>
<p>New friends come two ways, and there's no search, no list of players and no stranger contact:</p>
<ul><li><b>By name</b>: in the Friends tab, type their name in the game exactly as it shows (capital letters don't matter) and tap <b>Send invite</b>. Nothing suggests or completes names. They get a <b>Friend invite</b> in their mailbox with <b>Accept</b> and <b>No thanks</b>; you only become friends if they accept, within 14 days. If two players share that name, send a link instead. Up to 20 invites a day.</li>
<li><b>By link</b>: <b>Make invite link</b> and send it yourself (one use, one person, 14 days).</li></ul>
<p>Once you're friends, either of you can invite the other over without a new link: Friends tab, <b>Invite a friend over</b>. It lists friends who can't visit you right now (they only ever invited you, or their one visit was used). Tap Invite and they get a letter in their mailbox saying they can come. Whether by link or from the list, you choose one visit or any time, and a role:</p>
<table class="t"><tr><th>Role</th><th>Can</th></tr>
<tr><td>Visitor</td><td>Look around, pick fruit, dig fossils, collect beach finds, shop. Beach finds and dig spots come from their own copy of the day, so they never use up yours. Fruit trees are shared: a tree anyone has shaken is bare for everyone until it grows back (3 days). When a visitor shakes one while you or a resident are on the island, it empties on your screen too and stays bare. Can't chop, plant, place, donate, invest or build.</td></tr>
<tr><td>Resident</td><td>Everything the owner can except building their own house. Changes sync live.</td></tr></table>
<p>Owners can switch a friend's role or remove them. When you're on an island together you see each other live with name tags.</p>
<h3>With friends</h3>
<ul><li>Ten preset reactions (Hi!, Yay!, Haha! and so on). No free text.</li>
<li>Send an item (it waits on their doorstep), hand one over in person, or trade items (both tap Ready). Clams can never move between players.</li>
<li>Swing a tool at a friend and they flop over like a jelly toy. Harmless. Everyone in the room sees the tumble start right away.</li></ul>
`},

{ id:'party', group:'away', title:'Party games', html:`
<p>Start one from Menu &gt; Party games or Friends &gt; Here now. Each game has a card: <b>Play</b> asks everyone on the island to join (up to 4 players), <b>Practice</b> puts islanders in with you instead (no prizes). A ring pops up on the flattest spot nearby. Bonk Ball's ring is the biggest; if there isn't room for it, it uses a smaller one.</p>
<p>Everyone who joins gets a popup with the rules. The countdown never starts while anyone taking part still has that popup open: if the host presses Start early, the game starts by itself once the last player clicks through. Practice starts as soon as you close the rules. This works the same for team games, catch contests and races.</p>
<table class="t"><tr><th>Game</th><th>How to win</th></tr>
<tr><td>Bonk Ball (3 min, first to 5)</td><td>Whack a beach ball into someone else's goal. The axe hits hardest, the shovel scoops it high. A fast ball knocks people over. Knock it into your own goal and you lose a point (scores never drop below 0).</td></tr>
<tr><td>Crown Keeper (2:30, first to 30)</td><td>Stand alone in the glowing ring for a point a second. Two or more in it: nobody scores. Bonk rivals out. The ring moves every 16 seconds.</td></tr>
<tr><td>Bonk-sket-ball (3 min, first to 10)</td><td>Everyone has a raised hoop in their color. Get the little ball down through your own hoop: 1 point, or 2 from behind the painted line. Walk into the ball to dribble it. Put it through someone else's hoop and you lose those points; they get nothing.</td></tr>
<tr><td>Bonk-a-mole (75 sec, most points)</td><td>Critters pop out of 15 holes for a moment. Face one and Swing to bonk it. Moles are 1 point, golden moles 3 (they duck fast), spiky urchins take 2 off and bounce you back. The last 15 seconds are a frenzy.</td></tr>
<tr><td>Bonk-a-mole, team (75 sec)</td><td>Everyone fills one team meter before time runs out. The meter is 12 plus 24 for each player, islanders included. Big helmet moles need two players to bonk them within 0.8 seconds of each other, and give each of them 3.</td></tr></table>
<h3>Bonk-sket-ball shots</h3>
<p>Swinging at the ball depends on your stance, and <b>Act</b> swaps between the two, so you don't need to own either tool. You start in whichever one you're holding (the shovel if neither).</p>
<ul><li><b>Shovel (scoop):</b> from within 9.5 m of your hoop it's a shot that aims itself. Further out it's a high lob.</li>
<li><b>Axe (drive):</b> a low, hard hit for passing, clearing or stealing. A fast drive knocks people over.</li></ul>
<p>Closer is surer. Standing still, shots from 2.5 m or less nearly always go in, about 9 in 10 from 3.5 m, about 2 in 3 from 4.5 m, and a third to a half from the line at 5.5 m. From across the ring it's more like 1 in 5. Shooting while running spreads the shot a little more.</p>
<h3>Prizes</h3>
<p>Prizes need 2+ players. In the scoring games the winner gets that game's cup (never in shops: <b>Bonk Ball Cup</b>, <b>Crown Keeper Cup</b>, <b>Bonk-sket-ball Cup</b>, <b>Bonk-a-mole Cup</b>) and 500 clams, everyone else 200. Team games have no cup: everyone gets 400 clams for a win and 150 for trying.</p>
<p>The same menu has a <b>Catch contests</b> card: fishing and bug tournaments and co-op catch goals. See Catch contests.</p>
`},

{ id:'catchcontests', group:'away', title:'Catch contests', html:`
<p>Start one from Menu &gt; Party games &gt; Catch contests. There's no ring: everyone fishes or catches bugs anywhere on the island, the usual way. Up to 4 players can join before the host presses Start. You need a fishing rod or a bug net.</p>
<p>Spawns and odds are the island's normal ones. Nothing extra turns up for a contest. Everything you catch goes in your bag as usual, and only catches made while the clock runs count.</p>
<table class="t"><tr><th>Contest</th><th>Time</th><th>How it works</th></tr>
<tr><td>Fishing tournament</td><td>4:00</td><td>Everyone for themselves, scored one of three ways (below).</td></tr>
<tr><td>Bug catching tournament</td><td>4:00</td><td>The same, with the net.</td></tr>
<tr><td>Co-op fishing</td><td>5:00</td><td>The whole team works toward one goal (below). It ends as soon as you reach it.</td></tr>
<tr><td>Co-op bug hunt</td><td>5:00</td><td>The same, with the net.</td></tr></table>
<p>Tournament scoring, picked by the host (or Surprise me, which won't pick the same one twice running):</p>
<ul><li><b>Total size</b>: the lengths of everything you catch added up. Ties go to whoever caught more.</li>
<li><b>Biggest catch</b>: only your single longest one counts. Ties go to the bigger total.</li>
<li><b>Most kinds</b>: how many different species you catch. Ties go to the bigger total.</li></ul>
<p>Fish are measured in cm and bugs in mm, so a big species helps in Total size and Biggest catch.</p>
<p>Co-op goals, for a team of 1 / 2 / 3 / 4 (islanders who join in count as teammates):</p>
<table class="t"><tr><th>Goal</th><th>Fish</th><th>Bugs</th></tr>
<tr><td>Catch a lot</td><td>6 / 13 / 18 / 23</td><td>5 / 11 / 15 / 19</td></tr>
<tr><td>Big ones (the top half of their kind's size range)</td><td>2 / 4 / 6 / 8</td><td>2 / 4 / 5 / 7</td></tr>
<tr><td>Different kinds</td><td>4 / 6 / 8 / 9</td><td>4 / 6 / 7 / 8</td></tr></table>
<p>When few species are about at that hour and season, the kinds goal drops to 6 in 10 of them (never below 2). In a Big ones goal, the note after each catch says whether it counted, and how long that kind has to be if not.</p>
<p>Prizes need 2+ real players. Tournament: the winner gets a <b>Fishing Tournament Cup</b> or <b>Bug Tournament Cup</b> (never in shops) and 500 clams, everyone else 200. Co-op: 400 clams each if the team makes it, 100 each if not.</p>
<p>Nobody else on the island? It starts as practice: two islanders join a tournament as rivals, or one joins a co-op team. They aren't really out with a rod. Their catches come from the same pools and odds at a steady pace, a little slower than a keen player (about one every 24 to 44 seconds as rivals, 38 to 60 as teammates). No prizes in practice.</p>
`},

{ id:'teamgames', group:'away', title:'Team party games', html:`
<p>Each of these has a card marked <b>team</b> in the Party games menu. Everyone plays on the same side against the clock, up to 4 players. Practice puts two islanders on your team. In Harvest Rush, Critter Roundup and Fossil Dig Crew, Act and Swing both work for everything. Bonk-a-mole has a team version too (see Party games).</p>
<p>While you're in any party game, its scoreboard sits at the very top left of the screen and the clock and clam count are hidden until the game is over.</p>
<table class="t"><tr><th>Game</th><th>How to win</th></tr>
<tr><td>Harvest Rush (1:40)</td><td>Crops sprout in waves on a 5 by 5 patch. Act next to a sprout to water it (a blue drop shows it's thirsty), then again once it's ripe (a gold star) to pick it. A sprout dries out after 8 seconds without water, and a ripe crop wilts after 6 seconds. The badge blinks faster when time is nearly up. Pick 18 crops for each player on the team. On a phone you can also tap a crop to walk over and water or pick it, and the Act button says Water or Pick when you face one that needs it.</td></tr>
<tr><td>Critter Roundup (1:30)</td><td>4 chickens and ducks per game plus 3 for each player get loose. They shy away from anyone close, get bumped along when you walk into them, and Swing near one shoos it a few meters straight away from you. Get every one through the gate of the pen (the posts with green flags). Once in, they stay in.</td></tr>
<tr><td>Fossil Dig Crew (1:15)</td><td>Six bones are buried under some of the 26 or more dig spots (2 more per player). The ring at your feet shows how close the nearest buried bone is: blue is more than about 4 m, yellow under 4 m, orange under 2.4 m and red under about 1 m. Digging plain sand takes 5 seconds off the clock. Find all six and the skeleton stands up in the middle.</td></tr></table>
<p>Harvest Rush, Critter Roundup and Fossil Dig Crew end the moment the team reaches its goal. Firefly Lantern Night always runs until dawn, and Workshop Rush keeps going after the goal so you can run the score up.</p>
<h3>Firefly Lantern Night</h3>
<p>The team sails to a tiny island for one short night of 3 minutes. Eight lanterns stand around the island, and they fade on their own.</p>
<ul>
<li>Swing near a firefly to catch it. Any tool works, or none, and the firefly can be in any direction as long as it is close.</li>
<li>Your jar holds 3 fireflies. Walk up to a lantern to pour them in. Three fireflies fill a lantern from empty.</li>
<li>A lantern that runs out goes dark, but pouring fireflies in lights it again.</li>
<li>Win by having at least 5 of the 8 lanterns lit when dawn comes.</li>
<li>Bigger teams get more fireflies, but the lanterns fade faster too. A full lantern lasts about 23 seconds alone and about 15 with a partner.</li>
<li>When your jar has fireflies in it, a small arrow on the ground points to the lantern that needs them most.</li>
</ul>
<h3>Workshop Rush</h3>
<p>A workshop pops up in a ring on the flattest spot nearby, with a log pile, a rock pile, a reed patch, two workbenches and a delivery crate. A round lasts 2 minutes 30 seconds.</p>
<ul>
<li>Islanders post orders for furniture. The box shows each order, what it needs and how long is left.</li>
<li>Swing at the logs, rocks or reeds twice to get one wood, stone or reeds. You carry one thing at a time.</li>
<li>Walk up to a workbench to put a material on it. A bench takes only what one of the orders still needs.</li>
<li>When a bench has everything for its order, Swing at it 3 times to hammer the piece together. Then walk up to it to pick the piece up and walk it to the crate.</li>
<li>Swing with nothing nearby to drop what you are carrying.</li>
<li>Orders last 50 seconds, or 65 for pieces that need three materials. Those start showing up after the first 35 seconds.</li>
</ul>
<table class="t"><tr><th>Piece</th><th>Needs</th></tr>
<tr><td>Stool</td><td>Wood, wood</td></tr><tr><td>Planter</td><td>Wood, stone</td></tr><tr><td>Basket</td><td>Reeds, reeds</td></tr><tr><td>Lamp</td><td>Stone, reeds</td></tr>
<tr><td>Chair</td><td>Wood, wood, reeds</td></tr><tr><td>Birdbath</td><td>Stone, stone, wood</td></tr><tr><td>Rug</td><td>Reeds, reeds, wood</td></tr></table>
<p>Each delivered piece scores 10 points per material, plus up to 10 more the sooner it arrives. A missed order costs nothing. The team goal grows with the team: 310 points for two players, 380 for three and 400 for four. Practice alone with two islanders aims for 330.</p>
<p>Prizes need 2+ real players: a team win pays everyone 400 clams, otherwise 150 each for playing. Practice with islanders pays nothing.</p>
`},

{ id:'races', group:'away', title:'Races', html:`
<p>Start one from Menu &gt; Party games &gt; Races. Races happen on a little race island made just for that race, not on your own island. Everyone who joins fades over to it together and comes back to where they were standing when it ends. You can start one outdoors on your island when no other game is going.</p>
<p>Friends on the island with you get asked to join before the host presses Start. On your own, pick <b>Practice with islanders</b> and three islanders race you (one quick, one middling, one easygoing), or one shares your boat in Leaky Rowboat. Practice has no prizes.</p>
<p>Races use only two buttons: <b>Act</b> and <b>Swing</b>. On a phone, a tap anywhere on the screen also counts as Act. Steering is automatic. Pressing faster never helps: each press is judged by its timing, and the timing windows are the same on a phone and a computer.</p>
<table class="t"><tr><th>Race</th><th>How it works</th></tr>
<tr><td>Rowboat Race (up to 4)</td><td>A needle sweeps round a ring once every 1.15 seconds. Press Act while it is in the green at the top (about a third of a second wide) for a full stroke. A press anywhere else is a weak stroke, and you get one stroke per sweep. Blue arrow streaks are currents that carry you faster, and staying right behind another boat lets you draft (less drag).</td></tr>
<tr><td>Bike Race (up to 4)</td><td>A ring closes on a circle once per pedal beat. Press Act as it lands to push the pedals. A press between beats wobbles you and slows you down. Uphills make the beat slower, and on downhills the bike coasts by itself, so there is nothing to press. Riding right behind someone lets you draft.</td></tr>
<tr><td>Leaky Rowboat (2, together)</td><td>One rows, one bails. The rower presses Act in the green like the Rowboat Race. The bailer waits for the watering can to fill (under a second), then presses Act to throw the water out. Bailing early throws out less. The boat leaks a little faster every second, and faster still in choppy water (white caps). Water makes each stroke weaker, and a full boat sinks. So does a boat still out after 2:30. Reach the pier on the far island.</td></tr></table>
<h3>Forks and Swing</h3>
<p>Each course splits twice. A sign shows the fork ahead: press Swing to choose the other way. In the Rowboat Race that is <b>Rapids</b> or <b>Calm water</b>: the rapids are shorter and a full stroke there goes further, but a weak or missed stroke bumps a rock and nearly stops you. In the Bike Race it is <b>Jump</b> or <b>Road</b>: the jump is a shortcut over a creek. Hit the beat on the ramp to fly across. Miss it and you drop into the creek and have to climb out slowly.</p>
<p>Away from a fork, Swing next to another racer splashes their boat or rings your bell at them. A splash slows their boat and stops their rowing for a moment, and a bell wobbles them. A splash also costs you your own next stroke. You can splash again after 4 seconds, or ring again after 5.</p>
<h3>Ending and prizes</h3>
<p>The race ends when everyone has finished, 25 seconds after the first player finishes, or after 200 seconds. In practice the islanders get 15 seconds after you finish. Anyone still going is placed by how far they got.</p>
<p>Prizes need 2 or more players. In a race the winner gets the <b>Rowboat Race Cup</b> or <b>Bike Race Cup</b> (never in shops) and 500 clams, everyone else 200. Leaky Rowboat pairs who reach the far island both get the <b>Leaky Rowboat Cup</b> and 300 clams. Times under 1:12 earn three stars and under 1:28 two stars, just for bragging.</p>
`},

/* ============================== MONEY ============================== */
{ id:'income', group:'money', title:'Passive income', html:`
<p>Three characters turn up once you've progressed. Fund them and they work while you're away. Gill and Hollis fill up over <b>3 days</b> and then wait for you to collect. Russet picks your own fruit trees (see below). Gill's and Hollis's upgrades are offered after a tier has run a week; Russet's next tier is on his <b>Need a hand?</b> list once three of his four improvements are done (see Improvements).</p>
<table class="t"><tr><th>Who</th><th>Appears when</th><th>Tiers (cost, per day)</th></tr>
<tr><td>Gill the fisherman, on a beach</td><td>Town Hall built and 40 fish caught (part of the reef story).</td><td>Dinghy 25,000; Trawler 125,000 + 40 planks; Driftwood Queen 300,000 + 60 planks + 10 iron fittings. Catch scales with the reef.</td></tr>
<tr><td>Hollis the beekeeper, in a meadow</td><td>Town Hall and 5 planted flowers (or 45 things discovered)</td><td>Beehive 13,000 (2 honey); Three Hives 35,000 (5); Apiary 60,000 (9); Grand Apiary 185,000 (14) after his story</td></tr>
<tr><td>Russet the orchard keeper</td><td>Town Hall, 10 days on the island, a fruit tree (wild or planted)</td><td>Fruit Ladder 14,000 (he keeps 60%, about 20 trees a day); Pony Cart 30,000 (keeps 55%, 26 trees); Cider Shed 50,000 (keeps 50%, 32 trees)</td></tr></table>
<p>Keepers turn up one at a time: at least 3 days after anyone new arrived (an islander or another keeper), and never while someone is about to move in. If two are ready, the second waits.</p>
<p>Shop investments also pay you a share of each shop's takings (see Shops and investing). Once your gardens are big enough, an islander offers to farm them for you (see The farmhand).</p>
<p>Every tier of Gill's and Hollis's, and of the thank-you stakes, costs about a month of what it brings in, so each one pays for itself in roughly 30 days. More flowers near Hollis's hives give a little more honey. Hollis and Russet offer to move their spot for free after you fund or upgrade them.</p>
<h3>Russet's rounds</h3>
<p>Russet picks your real fruit trees, on the main island and on Wendell's isles, wild or planted. Coconut palms aren't his unless he has the Coconut Hook. He works from <b>7:00 to 19:00</b> your time, starting right away if you hire him during his working day. Go and find him and you'll see him walking from tree to tree with his ladder and basket.</p>
<p>Each morning he plans a round: the nearest tree with fruit, then the nearest to that, until his day is full. Picking a tree takes one unit of his day, and every 60 m of walking takes another, so trees close together get picked more and far ones (or ones out on the isles) less. A tree he picks is bare for 3 days, the same as one you shake. If you shake a tree before he gets to it, he gets nothing from it.</p>
<p>He keeps his cut of every piece he picks, and the rest goes in his baskets for you. The baskets hold 3 days of his best. When they're full he stops picking and leaves the fruit on the trees until you collect. While you're away, or busy on another isle, he keeps to his round, and up to 3 days the game was closed are worked out when you come back. He only knows the wild trees on an isle once you've been there.</p>
<table class="t"><tr><th>Tier</th><th>His cut</th><th>A full day</th><th>Most fruit a day for you</th><th>Baskets hold</th></tr>
<tr><td>Fruit Ladder</td><td>60%</td><td>20 trees</td><td>24 (9,000 clams at 375 each)</td><td>72</td></tr>
<tr><td>Pony Cart</td><td>55%</td><td>26 trees</td><td>35 (about 13,160 clams)</td><td>105</td></tr>
<tr><td>Cider Shed</td><td>50%</td><td>32 trees</td><td>48 (18,000 clams)</td><td>144</td></tr></table>
<p>Those are the most he can manage before improvements, with trees a few steps apart. His improvements add trees to his day, cut his share and speed up his walking. Each tree he picks gives 3 pieces, so you need at least three times as many fruit trees as he picks in a day to keep him busy every day. The clams above are at the best price for fruit, 375, which is fruit from another island sold at the tea room. Your island's own fruit fetches 150 there (see Clams and selling).</p>
`},

{ id:'improvements', group:'money', title:'Improvements (Need a hand?)', html:`
<p>Pemberton, Marlo, Sprig, Russet and the farmhand all have ideas for their business. Talk to them and pick <b>Need a hand?</b> for the list. It shows what they'd like to do before their next tier, plus anything left over from earlier.</p>
<ul><li><b>Pay</b>: they can't cover it themselves and ask you to chip in.</li>
<li><b>Pick one</b>: two options, and choosing one closes the other for good.</li>
<li><b>Bring</b>: they ask for a particular item. It's used up, and if it's something to show off, it stays on show.</li>
<li><b>Earned</b>: shows as "not yet" with a hint until you've used the place enough, then "ready" at the top of the list. It's free.</li></ul>
<p>Everything is built overnight, one thing per business a night. The next morning the keeper is happy to tell you about it (and likes you a little more). Every improvement stays for good and appears on or beside the building, and comes along when the building grows or moves.</p>
<p>Once three of the four improvements before a tier are done, the tier itself appears at the top of the list. Shops open their list once you have a house and 20,000 clams of trade there; Russet and the farmhand as soon as you fund them.</p>
<p>Some improvements are interactive: tap the <b>Bargain Bin</b>, <b>Order Board</b>, <b>Tip Board</b>, <b>Live Well</b>, <b>Record Board</b> or <b>Compost Bin</b>. Pemberton's order and bargain change each day. Marlo's Record Board shows your last five new records. Russet's <b>About the cider</b> sets how much of your fruit goes in the press, and with the Grafting Knife you can ask him to <b>Graft a tree</b> once a week.</p>
<h3>Pemberton</h3>${impTables('general')}
<h3>Marlo</h3>${impTables('aquarium')}
<h3>Sprig</h3>${impTables('garden')}
<h3>Russet</h3>${impTables('orchard')}
<h3>The farmhand</h3>${impTables('farm')}
`},

{ id:'farmhand', group:'money', title:'The farmhand', html:`
<p>Once the Town Hall is built and your gardens add up to <b>40 squares</b> or more, Marigold offers to help with them (or another islander, if Marigold doesn't live here). Talk to her and pick <b>Your gardens</b>. Fund her watering can and she sets up by your biggest garden, with a crate for your share.</p>
<p>Every morning she tends your gardens, up to a number of squares a day (30 to start, more with improvements). Look for her crate by the garden: tap it, or talk to her and pick <b>The gardens</b>, to collect. Like the other passive income, the crate fills for <b>3 days</b>; after that she leaves ripe crops on the plants until you collect.</p>
<table class="t"><tr><th>Tier</th><th>Cost</th><th>What she does</th></tr>
${FARM_TIERS_WIKI.map(t=>`<tr><td>${t.name}</td><td>${fmtN(t.cost)}</td><td>${t.text}</td></tr>`).join('')}</table>
<p>She replants each crop she picks from its own seeds, so your rows stay full. Berries, tomatoes and herbs stay planted as usual. Her improvements are on the Improvements page.</p>
`},

{ id:'stakes', group:'money', title:'Thank-you stakes', html:`
<p>Every island-story business offers you a share once it's running, as a thanks. Like passive income, a stake fills over 3 days, pays clams plus a little of what the business makes, and has 3 tiers (upgrade after a week). If the keeper moves away and sells the business, your stake carries over.</p>
<table class="t"><tr><th>Business</th><th>Offered when</th><th>Tiers (cost / clams a day)</th><th>Extra</th></tr>
<tr><td>Bramble's Workshop</td><td>Open a week, 100 planks made</td><td>30k / 900, 85k / 2,200, 170k / 4,800</td><td>Planks</td></tr>
<tr><td>Pemberton's Forge</td><td>After 10 fittings</td><td>30k / 900, 120k / 2,200, 225k / 4,800</td><td>Iron fittings</td></tr>
<tr><td>Mabel's Tea Room</td><td>Open a week, 30 sales</td><td>25k / 800, 100k / 2,000, 195k / 4,500</td><td>Tea cakes</td></tr>
<tr><td>Wick's night voyages</td><td>After your first night voyage</td><td>25k / 800, 65k / 2,000, 145k / 4,500</td><td>A Moonlit ticket now and then</td></tr>
<tr><td>Barley's Mill</td><td>Water wheel built</td><td>25k / 800, 75k / 2,000, 160k / 4,500</td><td>Flour</td></tr>
<tr><td>Wren's Post Office</td><td>3 routes at level 2</td><td>25k / 800, 75k / 2,000, 160k / 4,500</td><td>Foreign seeds</td></tr>
<tr><td>Tobin's Bathhouse</td><td>Steam room built</td><td>25k / 800, 80k / 2,000, 160k / 4,500</td><td>Bath salts</td></tr>
<tr><td>Hazel's Antiques</td><td>Shop open</td><td>25k / 800, 70k / 2,000, 155k / 4,500</td><td>Salvage now and then</td></tr></table>
`},

/* ============================== STORIES ============================== */
{ id:'stories', group:'stories', title:'How island stories work', html:`
<p>Every resident and keeper has a dream, every dream needs help from someone else, and every finished dream makes something another dream needs. Planks from the workshop build boats and the lighthouse; fittings from the forge finish the diving bell; honey feeds the tea room, and so on.</p>
<ul><li>A dream <b>opens</b> when its hidden conditions are met, then the holder brings it up 1 to 3 days later, the first time you talk that day.</li>
<li>Other islanders <b>gossip</b> about how stories are going. That's where most hints come from.</li>
<li>The Island Board's <b>Island stories</b> page has one line per open dream, no checklists.</li>
<li><b>Helpers</b>: islanders at friendship 10+ can be asked "Want to help with something?" for a boost (+1 coral starter a day, +10 planks a day) and +1 friendship a week.</li>
<li><b>Lucky finds never run dry</b>: a step that waits on a chance find has a bad-luck guarantee. Wendell's relics and Hazel's chart pieces turn up at least every third boat trip, the moonpearls for the lighthouse and Marlo's wreck lens at least every third day, and Fennick always brings the mill's sailcloth.</li>
<li>If a dream's holder moves away, another islander takes it over. A keeper who moves away <b>sells the business</b> to the next islander; your stake stays.</li>
<li><b>The mainland</b>: a step that needs planks before Bramble's workshop is open takes <b>4 wood a plank</b> instead, and a step that needs iron fittings before the forge is built takes <b>5 iron a fitting</b>. The keeper sends it to someone on the mainland, so it costs the same. Once the workshop or forge is on the island, those steps ask for planks or fittings. Wood and iron sent this way don't count toward the workshop or forge stakes.</li></ul>
<h3>Rough order</h3>
${steps(['The Reef (Gill, Sprig, Marlo) and Bramble\'s workshop dream start early.',
 'Clover Meadow rises: Hollis\'s apiary, then Mabel\'s tea room, and Barley\'s mill.',
 'Sandpiper Dunes: Hazel\'s shipwreck.',
 'Old Pinewood: Bramble\'s workshop is built. Planks unlock most of what follows.',
 'Lantern Bluff: the lighthouse and night voyages.',
 'Hollow Crags (needs the reef at Teeming): Pemberton\'s forge, which finishes the Driftwood Queen and the wreck\'s hold.',
 'Reef Thriving: Thistle\'s Reef Hall.',
 'Alongside: Wren\'s trade routes, Tobin\'s bathhouse and Lumi\'s firefly glade.',
 'Small threads once the town hall is up: Juniper\'s reading nook, Otis\'s race course, Marigold\'s flower show and a newcomer who wants to meet people.',
 'The Island Charter, which makes the Driftwood Festival bigger.',
 'Last of all: Starfall Isle.'])}
`},

{ id:'reef', group:'stories', title:'The Reef and Cay Bay', html:`
<p><b>Who:</b> Gill, Sprig, Marlo. <b>Starts:</b> Gill is on his beach once the Town Hall is built and you've caught 40 fish.</p>
${steps([
 'Gill tells you the reef off the cays died and took the fish with it. He wonders if Sprig could grow coral.',
 'Sprig asks for <b>3 coral fragments</b>. Fragments wash up on your island\'s beaches from day 1, 10 to 13 a day, and visitors find their own on a friend\'s beaches (brain, staghorn, sea fan, table; table is rarer). More on Sandpiper Dunes, and 15 to 20 on a Coral Atoll trip.',
 'Marlo builds a nursery tank beside Sprig\'s shop: <b>20,000 clams, 10 stone, 4 iron</b>. Ready the next day.',
 'At the nursery: <b>2 fragments of one kind + 300 clams = 1 coral starter</b>, ready tomorrow. Sprig starts with 5 a day. Any day you fill every spot she has, she gets better: 8, then 12, 16 and 20 at once. Investing in Sprig adds 1/2/3 more, and a helper adds 1. The tank gets longer and deeper as she can start more, and it always stands beside her shop, even after Wendell moves it.',
 'Gill lends you his old rowboat at the dock. Tap it and pick "Row out to Cay Bay" to go to <b>Cay Bay</b>, or "Row around the island" (see Gill\'s rowboat).',
 'Row with the joystick or WASD. Over old rubble, <b>Drop</b> a starter. Anywhere else, <b>Cast</b>. The way home is the buoy with the tall yellow flag and lamp. A <b>Home</b> tag sits over it, or points to it from the edge of the screen when it is out of sight. Tap the tag to row home from anywhere, or row up to the buoy and press <b>Row home</b>.'])}
<h3>Reef stages</h3>
<p>Coral grows over 2 days: a sprig the day you drop it, settled (small) the next day, full grown the day after. Settled coral already draws fish, so <b>3 coral a day after you drop them</b> are enough for First Fins. Fish only arrive between visits, and they gather at the patches where coral has settled. After First Fins, only full-grown coral counts: score = full-grown coral + 5 for each coral kind with 5 or more grown.</p>
<table class="t"><tr><th>Stage</th><th>Score</th><th>What changes</th></tr>
<tr><td>Barren</td><td>0</td><td>Grey rubble</td></tr><tr><td>First Fins</td><td>3 settled coral, or a score of 3</td><td>A few fish shadows and a small school</td></tr>
<tr><td>Stirring</td><td>15</td><td>Small schools. Gill offers the Dinghy (25,000)</td></tr>
<tr><td>Schooling</td><td>30</td><td>Schools at each patch; bay fish in Gill's crate (only kinds you've shown him); night fish if the lighthouse is lit</td></tr>
<tr><td>Teeming</td><td>50</td><td>Big shadows, a sea turtle. Trawler (125,000 + 40 planks). Needed for Hollow Crags</td></tr>
<tr><td>Thriving</td><td>75</td><td>Rays. 24 outer reef plots open. Thistle's Reef Hall dream</td></tr>
<tr><td>Restored</td><td>100, every kind 15+</td><td>Dolphins. Driftwood Queen (300,000 + 60 planks + 10 fittings)</td></tr></table>
<p>The bay has 72 plots in 6 patches, so Restored needs the outer reef.</p>
<h3>Bay fish</h3>
<p>Each coral kind brings two species once 5 of that kind have grown: brain (Sunset Wrasse, Coral Grouper), staghorn (Lantern Goby, Bannerfin), sea fan (Fan Blenny, Velvet Ray), table (Reef Parrotfish, Gilded Seahorse). The first of each you catch, Gill buys at 3x. Two night fish (Moonlight Cardinalfish, Flashlight Fish) come once the lighthouse is lit and the reef is Schooling.</p>
<p>Six bigger reef fish come back as the whole reef grows, whatever coral you planted: Picasso Triggerfish and Mandarin Dragonet at Stirring, Spiny Lobster and Pinecone Fish at Schooling, the Leafy Seadragon at Teeming, and the Whale Shark (May to August) once the reef is Restored. Gill counts them as bay fish, so the first of each is worth 3x to him too, and he can tip you about them.</p>
${tip('Plant a mix. Table coral is the bottleneck and its fish include the 30,000-clam Gilded Seahorse.')}
`},

{ id:'workshop', group:'stories', title:'Bramble\'s Workshop', html:`
<p><b>Who:</b> Bramble, Wendell, Clementine. <b>Starts:</b> after you've made 14 different woodworking pieces.</p>
${steps([
 'Bramble admits he always wanted a real workshop, but there are hardly any pines. Next he wonders if Wendell could help.',
 'Wendell raises <b>Old Pinewood</b> (needs Grand Town Hall, Pemberton backed, 3 relics, 180,000 + 60 wood + 20 stone). Pines there grow back overnight and Mossby doesn\'t mind.',
 'Clementine runs the build: <b>120,000 + 80 wood, 20 stone, 6 iron</b>. Opens the next day.',
 'Bramble saws <b>4 wood into 1 plank</b> overnight, up to 20 a day (30 with a helper).'])}
<h3>Commissions</h3>
<table class="t"><tr><th>Piece</th><th>Cost</th><th>Time</th></tr>
<tr><td>Four-Poster Bed</td><td>24 planks + 6,000</td><td>2 days</td></tr><tr><td>Boat Bookcase</td><td>16 planks + 4,000</td><td>1 day</td></tr>
<tr><td>Long Table</td><td>20 planks + 3,500</td><td>1 day</td></tr>
<tr><td>Lamp Frame (lighthouse)</td><td>20 planks + 4 iron</td><td></td></tr>
<tr><td>Windmill Sails (mill)</td><td>15 planks + 3 sailcloth</td><td>overnight</td></tr>
<tr><td>Diving Bell Frame (wreck)</td><td>25 planks</td><td></td></tr></table>
<p>Stake once it's been open a week and made 100 planks. Lantern Bluff waits on the workshop.</p>
`},

{ id:'apiary', group:'stories', title:'Hollis\'s Apiary and Mabel\'s Tea Room', html:`
<h3>The apiary</h3>
<p><b>Starts:</b> once Clover Meadow rises (and you've funded Hollis). Hollis says the bees are restless and want variety.</p>
${steps(['Get flowers of <b>6 different color families</b> in bloom within 16 m of the hives (white, red, pink, orange, yellow, blue, purple, green).',
 'Honey output doubles and the fourth tier opens: <b>Grand Apiary</b> (185,000, 14 honey a day).'])}
<h3>The tea room</h3>
<p><b>Starts:</b> the day after the apiary is happy and Russet's orchard is funded. Mabel (or whoever holds her dream) wants a tea room.</p>
${steps(['Clementine runs the project: <b>150,000 + 40 planks + 20 stone</b>. Opens the next morning near the plaza.',
 'Mabel buys fruit, vegetables, herbs, berries and honey at <b>1.5x</b>, and later flour.',
 'Islanders take tea on the terrace from 10 to 6. "Share a pot of tea" with one is +1 friendship once a day.'])}
<p>Stake after a week and 30 sales (paid with Honey Tea Cakes).</p>
`},

{ id:'lighthouse', group:'stories', title:'The Lighthouse and night voyages', html:`
<p><b>Starts:</b> the first time you talk to Skipper Wick after Lantern Bluff rises.</p>
${steps(['Ask Marlo about a lens. He needs the old keepers\' lens: climb the lighthouse to the lamp room and <b>gather up the pieces</b> by the pedestal.',
 'Bring Marlo the pieces, <b>5 sea glass</b> and <b>4,000</b>. The new lens is waiting up the bluff the next day.',
 'Bramble makes a <b>lamp frame</b> (workshop commission: 20 planks + 4 iron).',
 'Bring <b>3 moonpearls</b> (rare: now and then with a catch, or washed up on the beach). Until the lamp is lit you never go more than two days without a moonpearl washing up on your beach.',
 'Climb to the lamp room at the top of the lighthouse and fit the lamp there. The beam turns at night.'])}
<p>Payoff: two night fish in Cay Bay (once Schooling), Wick's weekly night voyage to a Moonlit isle (8,000), and a stake after your first voyage.</p>
<h3>Inside the lighthouse</h3>
<p>The old lighthouse is a tall striped tower on top of the bluff. Its red and white paint stays faded until the lamp is lit, then it gets a fresh coat. Tap Go in at the tower to walk inside. On the ground floor you can walk about and read the old keeper's logbook pages. The stair winds round the inside wall all the way up to the lamp room. Walk onto its foot, or tap Up the stair, and climb it yourself: push the way you want to go, or tap a step higher up. The camera keeps the same view as outdoors, and the wall on the camera's side is cut away so you can see in. Until the stair is mended you hop over a missing tread or two near the bottom. At the top you step out onto the gallery. Walk round it for the view and look round the lamp room. Walk back in at the lamp room door to walk down again, or tap Head down to go straight to the ground floor. Tap Go outside, or walk out through the door, to leave.</p>
<p>The tower is in a bad way to begin with, and it gets mended as the story moves on:</p>
<table><tr><th>When</th><th>What you see</th></tr>
<tr><td>Before the lens</td><td>Treads missing or snapped on the stair (you hop the gaps and keep to the wall), a fallen beam across the floor, puddles, cobwebs, peeling paint and rust, boarded windows, gulls' nests, logbook pages on the floor, and an empty lamp room with cracked glass.</td></tr>
<tr><td>Marlo's lens is up</td><td>Fresh planks over the gaps in the stair, rope across the gaps in the rail, and the lens waiting in its crate up top.</td></tr>
<tr><td>The lamp frame is made or being made</td><td>New treads all the way up, the boards off the windows, new glass in the lamp room, the fallen beam gone and fresh plaster on the walls.</td></tr>
<tr><td>Lit</td><td>Fresh paint inside and out, a brass rail, lamps on the walls, the keeper's logbook back on its desk and the lamp turning.</td></tr></table>
${note('The tower stands on a bigger stone base than the old one. Anything you had left right next to the old tower is moved just outside the new base the first time you go near it.')}
`},

{ id:'forge', group:'stories', title:'Pemberton\'s Forge', html:`
<p><b>Starts:</b> once Hollow Crags is up. Pemberton is tired of shipping in nails.</p>
${steps(['Find an <b>apprentice</b>: any islander at friendship 10+.',
 'Pay <b>200,000 + 30 iron + 30 stone + 20 planks</b>. Built on the crags overnight.',
 'The forge turns <b>5 iron into 1 iron fitting</b> overnight, up to 10 a day.'])}
<p>It also makes iron furniture while you wait: Iron Lantern, Iron Gate, Weathervane, and the <b>Crowbar</b> for Hazel's wreck (3 iron + 1,500). Fittings finish the Driftwood Queen, the Reef Hall tank, the diving bell and the bathhouse pipes; before the forge is built those take 5 iron a fitting, sent to the mainland. Stake after 10 fittings.</p>
`},

{ id:'reefhall', group:'stories', title:'Thistle\'s Reef Hall', html:`
<p><b>Starts:</b> when the reef reaches Thriving. Thistle dreams of a living exhibit.</p>
${steps(['Marlo builds the giant tank: <b>100,000 + 10 iron fittings</b> (50 iron before the forge is built), overnight.',
 'Take <b>10 coral cuttings</b> in Cay Bay ("Take cutting" when you row up to grown coral; that coral drops back a day and regrows).',
 'Donate <b>every bay fish</b> to the museum.'])}
<p>The next day a round glass hall opens beside the museum with a glass tunnel through a reef. Thistle gives you a <b>Reef Tank</b> for your home. No stake.</p>
`},

{ id:'mill', group:'stories', title:'Barley\'s Mill', html:`
<p><b>Starts:</b> a day or three after Clover Meadow rises. Barley wants the old windmill working.</p>
${steps(['<b>Sails</b>: workshop commission, 15 planks + 3 sailcloth, overnight. Before the workshop is open, ask Barley instead: 60 wood + 3 sailcloth go to a sailmaker on the mainland and the sails are at the windmill the next day. Sailcloth: while the mill waits on sails, Fennick brings what you still need every visit (every 3 or 4 days), and a Shipwreck Cove beach has 1 to 2. Fit them at the windmill.',
 '<b>Millstone</b>: Thistle trades it for <b>3 fossils the museum doesn\'t have yet</b> (3 rare bugs or fish if every fossil is in). Arrives overnight.',
 'Sprig starts selling <b>wheat seeds</b>. The mill grinds 2 wheat into 1 flour overnight, up to 10 a day.',
 'Wendell wakes a stream beside it. Bring him <b>a fish from fresh water</b> (river or pond, any kind), <b>a fish from the sea</b>, <b>3 clay</b> and <b>5,000</b>. The water wheel doubles it to 20 a day.'])}
<p>Pemberton sells Country Loaf after the first flour, and Mabel buys flour. Stake once the wheel turns.</p>
`},

{ id:'post', group:'stories', title:'Wren\'s Trade Routes', html:`
<p><b>Starts:</b> once the Town Hall is up and you have a pen pal in one of the trip towns. Wren wants a post office.</p>
${steps(['Clementine\'s project: <b>80,000 + 30 planks + 10 stone</b>. Opens near the plaza the next day.',
 'Every trip town with a pen pal at friendship 5+ becomes a <b>route</b>.',
 'Pack one crate per route every 7 days. Wick sails it overnight and the route levels up (max 5).'])}
<table class="t"><tr><th>Town</th><th>Wants</th><th>Keepsake</th></tr>
<tr><td>Fishing Hamlet</td><td>Planks</td><td>Fish Drying Rack</td></tr><tr><td>Abbey</td><td>Honey</td><td>Abbey Hand Bell</td></tr>
<tr><td>Circus Camp</td><td>Fruit</td><td>Circus Drum</td></tr><tr><td>Lighthouse Point</td><td>Iron fittings</td><td>Little Lighthouse</td></tr>
<tr><td>Smugglers' Cove</td><td>Bath salts or iron</td><td>Smuggler's Lamp</td></tr><tr><td>Noticeboard Village</td><td>Letters from your islanders</td><td>Village Noticeboard</td></tr></table>
<p>Each delivery gets a letter back with 3 foreign seeds (corn, chili or melon), or the town's keepsake at levels 3 and 5. The amount wanted grows with the level. Stake once 3 routes reach level 2.</p>
`},

{ id:'bathhouse', group:'stories', title:'Tobin\'s Bathhouse', html:`
<p><b>Starts:</b> once the Town Hall and wizard tower are up. Tobin's gran swore there was warm water under the island.</p>
${steps(['Give Wendell <b>3 Diviner\'s Elixirs</b>. Five patches of steaming ground appear, each with a tall plume of steam and bubbles in the crack. They all look the same, so dig them: only one is real.',
 'Marlo pipes it: <b>15,000 + 6 iron fittings</b> (30 iron before the forge is built). The pool fills overnight.',
 'Clementine\'s project: <b>100,000 + 60 planks + 20 stone</b>.',
 'Sprig mixes <b>bath salts</b> (2 flowers + 1 weeds a jar). Stock the lounge with 10 (needs the tea room). Islanders soak from 6 to 10pm.',
 'Upgrades: steam room (40,000 + 20 stone + 10 planks), then rock pools (80,000 + 30 stone).'])}
<p>A soak once a day makes you <b>Well rested</b>: the first chat with each islander that day is +2 friendship. Stake once the steam room is built.</p>
`},

{ id:'glade', group:'stories', title:'Lumi\'s Firefly Glade', html:`
<p><b>Starts:</b> once the Town Hall is up and 8 bugs are donated. Lumi picks a ring of old stones past the plaza.</p>
<p>Four conditions, all within 11 m of the glade, checked each night:</p>
<ul><li><b>Dark</b>: no street lamps within 16 m (ask Clementine to switch them off).</li>
<li><b>Still water</b>: pond squares you shaped with Wendell, or the island pond.</li>
<li><b>Night flowers</b>: Moonflower and Evening Primrose (Sprig sells the seeds once Lumi asks).</li>
<li><b>Old logs</b>: stumps Mossby approves. Knock on one near the glade. Dig up an approved one and he's cross for 3 days.</li></ul>
<table class="t"><tr><th>Conditions</th><th>Result</th></tr><tr><td>2</td><td>A faint glow</td></tr>
<tr><td>All 4</td><td>A swarm. Lumi gives you a Glow Jar (Sprig sells more)</td></tr><tr><td>All 4 strong</td><td>New night bugs</td></tr></table>
<p>Glade bugs (night only, near the glade, March to November): Glade Firefly from the start, Blue Spark with plenty of water, Moss Glowmoth with plenty of logs, Starlantern Beetle when everything is strong. No stake.</p>
`},

{ id:'wreck', group:'stories', title:'Hazel\'s Shipwreck', html:`
<p><b>Starts:</b> a day or three after Sandpiper Dunes rises. Hazel finds a page from a captain's logbook.</p>
${steps(['<b>Portholes</b>: ask Marlo about glass for a diving bell. He wants <b>3 brass portholes</b> off the Saltwren. From then on one washes up on your beach each day until you have three.',
 '<b>Diving bell</b>: Marlo\'s glass (the portholes + 12,000, on the sand the next day), a frame from the workshop (25 planks), and 6 iron fittings. Before the workshop is open, Marlo sends 100 wood to the mainland for the frame and it reaches the wreck the next day. Before the forge is built, the fittings are 30 iron. Put it together at the wreck.',
 '<b>Deck</b>: open straight away.',
 '<b>Hold</b>: needs Pemberton\'s crowbar (3 iron + 1,500). Before the forge is built he has one from the mainland smith for the same price.',
 '<b>Cabin</b>: needs Marlo\'s lantern lens. Take the <b>Saltwren Lantern</b> hanging in the hold, then bring it to Marlo with <b>a moonpearl</b> and 3,000. Ready the next day. Until then you never go more than two days without a moonpearl washing up on your beach.',
 '<b>Vault</b>: needs 4 treasure chart pieces. They wash up on trip beaches once the cabin is open (50% on Shipwreck Cove, 15% on a themed island, 6% on a plain one). Each trip without one adds 20%, and the third trip since the cabin opened (or since your last piece) always has one.'])}
<p>Each part holds two pieces of salvage furniture and pages of the <i>Saltwren</i>'s logbook (12 in all; reread them with Hazel or at the wreck). The day after the vault opens, <b>Hazel's Antiques</b> opens near the museum with three pieces of salvage a day, and offers a stake.</p>
`},

{ id:'nook', group:'stories', title:'Juniper\'s Reading Nook', html:`
<p><b>Starts:</b> once the town hall is up and Bramble's workshop is open, a day or three later. Juniper (or whoever holds the dream) wants a reading nook beside the museum.</p>
${steps(['<b>Rare plans</b>: know 3 of the 6 rare plans, the ones for the legendary showpieces (see <a href="#crafting">Woodworking</a>). Juniper brings it up again the next time you talk once you do.',
 '<b>Shelves</b>: commission the Reading Nook Shelves at the workshop (20 planks, 5 clay, 15,000; ready the next day).',
 '<b>Build</b>: give Juniper the shelves. The builders work overnight and the reading room opens the next morning.'])}
<p>Inside you can reread every island story, every letter you kept, and the <i>Saltwren</i>'s logbook pages you've found.</p>
`},

{ id:'race', group:'stories', title:'Otis\'s Race Course', html:`
<p><b>Starts:</b> with the town hall up, a bike, 3 of Wendell's isles risen and the workshop open. Otis (or whoever holds the dream) wants a bike race right round the island.</p>
${steps(['<b>Sign</b>: commission the Race Course Sign at the workshop (10 planks, 2 iron, 8,000; ready the next day).',
 '<b>Course</b>: give Otis the sign and the start arch goes up near the plaza.',
 '<b>Race</b>: start at the arch on your bike. Ride through 7 flags in order (the next one lights up) and back through the arch.'])}
<p>Every islander has a time to beat, set by their personality and the length of your island's course. Sporty islanders are fastest, lazy ones slowest. Getting off the bike, going inside or taking over 6 minutes ends the race. Beat everyone once for <b>5,000 clams</b> and the Island Race Cup. Your best time is kept.</p>
`},

{ id:'flowershow', group:'stories', title:'Marigold\'s Flower Show', html:`
<p><b>Starts:</b> with the town hall up and the garden shop backed. Marigold (or whoever holds the dream) sets their heart on one rare flower color, picked for your island: a purple tulip, black rose, red pansy, orange cosmos, pink hyacinth, orange lily, yellow rose or white tulip.</p>
${steps(['<b>Grow it</b>: plant that flower until a seed comes up in that color. Wild flowers don\'t count.',
 '<b>Enter</b>: tell Marigold once it blooms. The show is two days later, on a table by the plaza.',
 '<b>Win</b>: it takes first prize the next day, and Marigold gives you the Flower Show Rosette.'])}
<h3>The spring show</h3>
<p>After that, a show is held every year on the first Saturday of April. Enter your whole garden at the table: the judges count every different flower and color you planted that is blooming that day. You get 1,500 clams per kind, up to 40,000. 12 or more kinds is first prize (and a rosette if you don't have one), 6 or more second, fewer third. Once a year.</p>
`},

{ id:'newcomer', group:'stories', title:'The newcomer', html:`
<p><b>Starts:</b> with the town hall up, a day or three after someone new moves in who isn't one of your first islanders and doesn't already hold a dream. They don't know anyone yet.</p>
${steps(['Talk to them and pick <b>Come and meet people</b>. They follow you for the rest of the day (until bedtime). "Wait here for now" stops them.',
 'Walk up to another islander with them close by and pick <b>Meet</b>. Each introduction gives +1 friendship to both.',
 'After 4 introductions they settle in.'])}
<p>Once they have, they can help on island projects straight away, without the usual friendship 10.</p>
`},

{ id:'events', group:'island', title:'The plaza, the festival and the holidays', html:`
<h3>The plaza</h3>
<p>The middle of town is a paved circle of cut stone with a compass rose in the center and a raised stone curb. Paths end at the curb.</p>
<table class="t"><tr><th>Town hall</th><th>In the plaza</th></tr>
<tr><td>Town Tent</td><td>The paving only</td></tr>
<tr><td>Town Hall</td><td>A small fountain in the middle, and four flower beds and benches round the edge</td></tr>
<tr><td>Grand Town Hall</td><td>A two-tier fountain, six flower beds and benches, and two lanterns</td></tr></table>
<h3>The Driftwood Festival</h3>
<p>The first Saturday and Sunday of March, June, September and December, 9 in the morning to 9 at night, on every island. Islanders run stalls around the plaza, a different few each day, under bunting on lantern posts. Each stall sells two festival things that suit its owner (candy apples, hand pies, pinwheels, fish kites, paper star lanterns, bunting).</p>
<p>It grows with the town. Each level of the town hall adds to it, and signing the Island Charter adds one more:</p>
<table class="t"><tr><th>Town</th><th>Stalls</th><th>Bunting posts</th><th>Extra at the stalls</th></tr>
<tr><td>Town Tent</td><td>3</td><td>6</td><td>Winter festival only: one holiday piece at each stall</td></tr>
<tr><td>Town Hall</td><td>4</td><td>8</td><td>One seasonal piece at each stall; about 1 stall in 5 also has a rare piece</td></tr>
<tr><td>Grand Town Hall</td><td>5</td><td>10</td><td>Seasonal piece; about 1 stall in 3 has a rare piece</td></tr>
<tr><td>Grand Town Hall and the charter</td><td>6</td><td>12</td><td>Seasonal piece; about half the stalls have a rare piece</td></tr></table>
<p>There are never more stalls than islanders. The winter festival's seasonal and rare pieces are the holiday ones (below); other seasons' come from the season's furniture. Guest islands only see common and uncommon pieces.</p>
<p>Visit every stall on a festival day and Clementine gives you that season's keepsake: a Blossom Festival Lantern, Summer Festival Drum, Harvest Festival Wreath or Winter Festival Snow Globe.</p>
<p>About five days before a festival, islanders start talking about it, and the Island Board and a note when you arrive say it's coming. They do the same before the spring flower show, once the island has one.</p>
<h3>The holidays (December 1 to January 6)</h3>
<ul><li><b>The plaza tree.</b> With a Town Hall, the fountain makes way for a big fir on December 1, bare at first. It is dressed a little more every day: lights, then ornaments from about December 4, gold garland from about December 10, the star on December 23 and presents underneath from December 24. Look at it to hear how it's coming along.</li>
<li><b>Lights around the island.</b> String lights go up along roofs and on trees, a few on December 1 and more every day. Shops, the hall, the museum and the other town buildings are all lit by December 19, every house by December 22, and most pines by Christmas. Pines near buildings go first. Bare trees and palms near buildings get fairy lights too (about half and a third of them by Christmas). Some lit roofs have a little snow on them. The lights glow after dark.</li>
<li><b>Holiday lights for you.</b> On your own island, the first islander you talk to in the season gives you a box of Holiday Lights and has already strung lights on your house. Once each season.</li>
<li><b>Pemberton's holiday shelf.</b> All December he has one extra holiday piece a day (two once the shop is at tier 2), and the rare ones turn up twice as often as his usual rare stock. Holiday pieces are also in his everyday stock in December and January.</li>
<li><b>Presents.</b> From December 1 to 25, wrapped presents turn up in the grass: one a day, two from December 8, three from December 16. Each holds a holiday piece. Unopened ones are gone the next day.</li>
<li><b>Talk.</b> Islanders talk about the lights and the tree through December, count down the last days to Christmas, and wish you a merry Christmas and a happy new year.</li></ul>
<p>Everything comes down after January 6. The holiday pieces: Holiday Lights, Holly Wreath, Pile of Presents, Candy Cane Lamp, Little Holiday Pine, Toy Soldier, Brass Menorah, Gingerbread House, Holiday Tree, Ice Lantern, Wooden Sleigh and Hot Cocoa Cart (see the Furniture catalog for prices and rarity).</p>
`},

{ id:'charter', group:'stories', title:'The Island Charter and the Driftwood Festival', html:`
<p><b>Starts:</b> Clementine brings it up ("You look pleased with yourself") once all of these are in place: Gill's Trawler, the workshop on Old Pinewood, the tea room, the lighthouse lit, the forge and 10 islanders. Before that, ask her in Chat, "How's the town?", and she says what's still missing.</p>
<p><b>Cost:</b> 500,000 clams (chip in at the town projects, any amount), 50 planks, 20 iron fittings and 10 honey. Sign it, the whole town signs overnight, and the next day it's official.</p>
<ul><li>The hall becomes the <b>Charter Hall</b>, with flags and bunting at the door. Ask Clementine about the charter for a brass copy to hang up.</li>
<li>The day after, Wendell writes his last letter. That opens Starfall Isle (see <a href="#isles">Wendell's isles</a>).</li></ul>
<h3>The Driftwood Festival</h3>
<p>The festival happens every season on every island (see <a href="#events">The plaza, the festival and the holidays</a>). Signing the charter adds an extra opening festival two days later, and makes every festival after it bigger: with the Grand Town Hall and the charter, six stalls and twelve bunting posts, and rare pieces at about half the stalls.</p>
`},

/* ============================== CATALOG (live) ============================== */
{ id:'fish', group:'catalog', title:'Fish', data:'fish', html:`<p>Sea fish are caught from the beach or from Gill's rowboat, river fish in the river, pond fish in ponds, and bay fish only in Cay Bay. A fish's shadow shows its size. Hours are 24-hour. Sell to Marlo for more. Marlo and Gill can tell you what's biting today (see Shops and investing).</p>
<h3>Casting</h3>
<ul>
<li>With a fishing rod in your bag, the action button says <b>Fish</b> when you face the water, or when a fish shadow is within 9 m of you. Press it, or swing the rod, to cast.</li>
<li>If a shadow is within 9 m, the line lands about 1.4 m short of the nearest one, on your side of it, whichever way you were facing. You turn to face it. With no shadow in reach, the line goes into the water in front of you.</li>
<li>Tapping or clicking the water casts there. If a shadow is within 2.5 m of where you tapped, the line lands just short of it instead.</li>
<li>The line never lands right on top of a fish when it aims for you, so it won't scare it off. Whether the fish takes the bait is up to the fish.</li>
<li>Fishing from Gill's rowboat aims the same way. Cay Bay has its own fishing.</li>
</ul>
<h3>Isle and trip fish</h3>
<p>Some fish live only in the sea right around one of Wendell's isles: stand on or near that isle and cast into the sea. Clover Meadow has the Red-lipped Batfish, Sandpiper Dunes the Spotted Moray and Stargazer, Old Pinewood the Ghost Ratfish, Lantern Bluff the Lumpsucker and Wolffish, and Hollow Crags the Hollow Blindfish and the Coelacanth. Others turn up only on certain boat trips: Castaway Isle (Four-eyed Fish, any water), Coral Atoll (Unicornfish and Humphead Wrasse, sea), Frost Isle (Icefish, any water), Fossil Bluffs (Dragon Bichir, any water), Moonlit Isle (Viperfish and Gulper Eel, sea) and Shipwreck Cove (Barreleye, sea). Marlo can tip you about the isle fish once that isle is raised, but not about the trip fish.</p>
<p>Cay Bay also has six bigger reef fish that come back as the reef grows (see The Reef and Cay Bay).</p>` },
{ id:'bugs', group:'catalog', title:'Bugs', data:'bugs', html:`<p>At most 3 bugs are out at once. Sell to Sprig for more.</p>
<h3>Isle, Starfall and trip bugs</h3>
<p>Isle bugs only come out while you're on or right by their isle, and they always land on it. Clover Meadow: Spittlebug (flowers) and Cuckoo Wasp (flying). Old Pinewood: Longhorn Beetle and Moss Katydid (tree trunks). Sandpiper Dunes: Antlion (ground) and Mole Crab (beach). Lantern Bluff: Garden Tiger Moth (flying) and Lanternfly (tree trunks). Hollow Crags: Cave Cricket and Rock Scorpion (ground) and the Atlas Beetle (tree trunks). Starfall Isle adds the Star Plume Moth and the Ribbontail Moth to its sky bugs.</p>
<p>Trip bugs: Orchard Isle (Shield Bug), Bloom Isle (Bee Fly), Castaway Isle (Giraffe Weevil, Atlas Moth, Golden Birdwing), Fossil Bluffs (Scorpionfly), Moonlit Isle (Moonlit Glow-worm) and Frost Isle (Ice Crawler).</p>` },
{ id:'fossils', group:'catalog', title:'Fossils and beach finds', data:'dig', html:`<p>Dig cracks with a shovel for fossils. There are 80 kinds. A fossil you have never found is twice as likely to turn up as one you have, so the last few come sooner. That doesn't apply to the very rare and legendary ones, which keep their own odds. Beach finds wash up daily. Very rare finds come up about 0.4% of the time as a group, legendary about 1 in 5,000.</p>` },
{ id:'fruit', group:'catalog', title:'Fruit, flowers and plants', data:'plants', html:`<p>Your island has one native fruit (100). Every other fruit sells for 250. Sprig buys all of these (flowers, seeds, saplings, crops, herbs, berries and fruit) at 120% to 150%.</p>` },
{ id:'materials', group:'catalog', title:'Materials and special items', data:'materials', html:`` },
{ id:'furniture', group:'catalog', title:'Furniture', data:'furniture', html:`<p>Shop furniture sells for a quarter of its buy price. Pieces you make sell for about what went into them (see Woodworking). "Where" shows where a piece comes from.</p>` },
{ id:'clothes', group:'catalog', title:'Clothes', data:'clothes', html:`` },
{ id:'achievements', group:'catalog', title:'Achievements', data:'achievements', html:`<p>Hidden in game until you earn them. Spoilers below.</p>` },

/* ============================== DONE ============================== */
{ id:'checklist', group:'done', title:'100% checklist', html:`
<p>There's no credits screen. Here's everything there is to finish:</p>
<ul class="check">
<li>Every fish, bug, fossil and beach find in the museum (including bay and glade species)</li>
<li>All three museum milestones and the Reef Hall</li>
<li>Grand Town Hall and 10 islanders</li>
<li>All three shops at tier 3 (Grand Emporium, Grand Aquarium Hall, Botanical Conservatory)</li>
<li>House: pay off every loan; four floors if you like</li>
<li>Every tool at Heirloom tier, the Grand Expedition Pack and the bike</li>
<li>All 6 of Wendell's isles, and both of Wendell's spells at the star altar</li>
<li>The reef Restored and the Driftwood Queen</li>
<li>Every story business: workshop, apiary, tea room, lighthouse, forge, mill, post office with routes at level 5, bathhouse with rock pools, glade at full strength, all 4 wreck layers and the antiques shop</li>
<li>All six legendary woodworking showpieces</li>
<li>The reading room, the race course record, the flower show won, the newcomer settled in</li>
<li>The Island Charter, and all four seasons' festival keepsakes</li>
<li>Every rare custom-furniture part from sketches, and a request finished for every islander</li>
<li>Every enchantment and the Twin Charm</li>
<li>Every passive income and stake at its top tier, and the farm stand</li>
<li>Every improvement for the three shops, Russet and the farmhand</li>
<li>Best friends with everyone</li>
<li>Every party game cup</li>
<li>Every rare and legendary island (good luck)</li>
<li>All 160 achievements</li></ul>
`},


];

/* one line per page for the cards on each tab: what the page covers */
export const SUMS = {
  welcome: "What the game is and what to do in your first days",
  controls: "Keys, clicks, touch controls, point and click, the camera and graphics",
  clams: "How money works and where to sell for the best price",
  time: "The clock, days, seasons and weather",
  guest: "Playing as a guest versus with an account",
  house: "Building, extending and decorating your home",
  town: "Clementine, loans and growing the Town Hall",
  farshore: "The wild land round the edge of your island",
  islanders: "Who can move in, gifts and friendship",
  favors: "Errands islanders ask for, picking what to give, the Stories tab and the Island Board",
  museum: "Donating to Professor Thistle, the three museum rooms and how they grow",
  shops: "Every shop, what it sells, backing shopkeepers and your share of the takings",
  tools: "Tool tiers, how long they last, bags and the bike",
  rowboat: "Rowing round the island up to 100 m from land, fishing from the boat, getting out anywhere",
  gilltrips: "Paid trips on Gill's boat to spots where the fish bite fast, around the island or in Cay Bay",
  enchanting: "Every enchantment, its cost and what it does",
  garden: "Planting, the garden editor, crops and flowers",
  crafting: "Learning woodworking and every plan",
  tables: "Crafting table tiers, what each adds, and chests that feed them",
  custom: "Designing your own furniture part by part",
  sewing: "The Sewing Machine, pixel-painted rugs and clothes",
  pets: "Winning over a stray dog or cat, collars, coats and giving pets away",
  cooking: "Learning to cook and every recipe",
  style: "Changing your look and wearing clothes",
  wendell: "How Wendell arrives, what he does in his tower, and shaping land with presets",
  handspells: "The free spells Wendell teaches: raise and lower land, paths and water, square by square",
  isles: "All six isles, what they need and what they hold",
  relics: "Where to find each relic and what it is for",
  trips: "Skipper Wick's boat trips and how they work",
  tripislands: "Every kind of island a trip can land on",
  special: "The rarest trip islands and what makes them special",
  fennick: "The traveling merchant who comes through the portal",
  penpals: "Writing letters, your mailbox and doorstep packages",
  portal: "Visiting friends and having them over",
  party: "Games to play with friends, and how to win them",
  races: "Rowboat, bike and leaky boat races on a little race island",
  teamgames: "Harvest, critter, fossil, firefly and workshop games: beat the clock together",
  catchcontests: "Fishing and bug tournaments, and co-op catch goals",
  income: "Gill, Hollis and Russet: costs, returns and Russet's rounds",
  improvements: "Every improvement for the shops, Russet and the farmhand, and how Need a hand? works",
  farmhand: "Marigold looks after your gardens: watering, picking, replanting and the farm stand",
  stakes: "A share in each island-story business",
  stories: "How dreams open and how stories move along",
  reef: "Growing the reef and Cay Bay, step by step",
  workshop: "Bramble's story and the workshop on Old Pinewood",
  apiary: "Hollis's bees and Mabel's tea room",
  lighthouse: "Lighting the lighthouse and sailing at night",
  forge: "Pemberton's forge on Hollow Crags",
  reefhall: "Marlo's giant tank and Thistle's living exhibit",
  mill: "Getting the old windmill on Clover Meadow working",
  post: "Wren's trade routes",
  bathhouse: "Tobin's bathhouse, step by step",
  glade: "Lumi's ring of stones and what it needs each night",
  wreck: "Hazel's wreck and the diving bell",
  nook: "Juniper's reading nook beside the museum",
  race: "A bike race right round the island",
  flowershow: "Marigold's flower show, step by step",
  newcomer: "Helping a new islander meet people",
  charter: "Signing the charter, and a bigger festival",
  events: "The plaza, the Driftwood Festival and December",
  fish: "Every fish: where, when, rarity and price",
  bugs: "Every bug: where, when, rarity and price",
  fossils: "Every fossil, shell, coral and beach find",
  fruit: "Fruit, flowers, saplings and wild plants",
  materials: "Wood, stone, iron and every special item",
  furniture: "Every piece of furniture and where to get it",
  clothes: "Every piece of clothing and where to get it",
  achievements: "Every achievement and how to earn it",
  checklist: "Everything there is to finish",
};
