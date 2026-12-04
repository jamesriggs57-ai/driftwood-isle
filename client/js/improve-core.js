/* =====================================================================
   v1.131 BUSINESS IMPROVEMENTS (data and plain rules, no game state, so it can be tested on its own).
   Pemberton, Marlo, Sprig, Russet and the farmhand each have stages: one before every tier upgrade, and one after the top.
   A stage has 4 slots:
     buy  : clams
     pick : two options, picking one closes the other for good
     ask  : the keeper wants a particular item (it's used up; a display piece stays on the building forever)
     earn : opens by itself once you've used the place enough (hidden milestone), free
   The next tier opens when 3 of the 4 slots in the current stage are done. Everything is built overnight, one per business a night.
   improve.js runs it in the game (dialog, saves, effects, props); improve-models.js draws the props.
   ===================================================================== */

export const IMP_BUILT_NEED = 3;   // slots done in a stage before the next tier opens

// a slot: { key, type, name, cost, opts (pick), need (ask), earn (earn), prop, at ('ground' | 'wall' | 'roof'), effect, pitch, ask, hint, ready, done }
const S = (key, type, name, o) => ({ key, type, name, ...o });

export const BIZ = {
  /* ---------------- Pemberton ---------------- */
  general: { who:'pemberton', tierNames:['Market Stall','Corner Shop','General Store','Grand Emporium'],
    intro:['Help? Ha! Friend, I\'ve got a list as long as my arm.','Here\'s what I\'ve been chewing on. Which would you do first?'],
    short:['Back for the list, friend?','What are we fixing up today?','Got a minute? Here\'s the list.'],
    chip:'Can\'t cover it myself. Could you chip in, partner?', later:'Fair enough. The list isn\'t going anywhere.',
    stages:[
      [ S('window','buy','Display Window',{ cost:6000, prop:'displaywindow', at:'ground', effect:'The rarest piece in today\'s stock sits in the window, so you can see it from the road',
          pitch:'I\'d love folks to see what\'s in before they even knock.', done:'Look at that window! Folks have been pressing their noses on it all morning.' }),
        S('bin','pick','Bargain Bin or Order Board',{ opts:[
          { key:'bin', name:'Bargain Bin', cost:8000, prop:'bargainbin', at:'ground', effect:'One common piece of furniture a day at half price, in a bin by the door', pitch:'A bin of odds and ends at half price. People love a rummage.', done:'The bargain bin\'s out front. Have a rummage!' },
          { key:'board', name:'Order Board', cost:8000, prop:'orderboard', at:'ground', effect:'Pemberton pins up one order a day and pays one and a half times what it\'s worth', pitch:'An order board. I pin up what I\'m after, you bring it, I pay over the odds.', done:'The order board\'s up. Check it each day, friend.' } ] }),
        S('showpiece','ask','Showpiece',{ need:'rarefurn', needText:'something rare', prop:'pedestal', at:'ground', effect:'Rare pieces turn up 15% more often',
          ask:'Bring me something rare. I\'ll put it front and center, and it never leaves.', done:'There it is, by the door, for good. Word gets round we deal in fine things.' }),
        S('regulars','earn','Regulars\' Board',{ earn:'trade60k', prop:'regularsboard', at:'wall', effect:'Pemberton pays 2% more for everything you sell him',
          hint:'Folks need to get to know us first. Keep coming by.', ready:'You\'re my best customer. I want everyone to know it.', done:'Your name\'s at the top of the regulars\' board. Pride of place.' }) ],
      [ S('counter','buy','Second Counter',{ cost:15000, prop:'counter2', at:'ground', effect:'One more piece of furniture in stock each day',
          pitch:'A second counter, and room for one more piece on the floor.', done:'Two counters! I feel like a proper shopkeeper.' }),
        S('corner','pick','Clothes Corner or Home Goods Shelf',{ opts:[
          { key:'clothes', name:'Clothes Corner', cost:18000, prop:'clothesrack', at:'ground', effect:'Two more clothes for sale each day', pitch:'A rack and a mirror. Two more things to wear every day.', done:'The clothes corner\'s open. Try something on!' },
          { key:'home', name:'Home Goods Shelf', cost:18000, prop:'homeshelf', at:'ground', effect:'Two more home goods for sale each day', pitch:'A tall shelf for paints and fixings. Two more home goods a day.', done:'The home goods shelf is up and stocked.' } ] }),
        S('saplamp','ask','Sap Lamp',{ need:'goldsap', needText:'a Golden Sap', prop:'saplamp', at:'wall', effect:'Very rare pieces turn up 20% more often',
          ask:'If you ever find a Golden Sap, I\'d make a lamp of it. Hang it right over the counter.', done:'The sap lamp\'s lit. Glows all night. Fancy folk notice that sort of thing.' }),
        S('backdoor','earn','Back Room Door',{ earn:'rarebuys15', prop:'backdoor', at:'ground', effect:'Opens the back room: one piece a week found nowhere else',
          hint:'You\'ve got an eye for the rare stuff. Keep buying it and I\'ll show you something.', ready:'You\'ve earned a look in the back. I\'ll put a proper door on it.', done:'The back room has a door now. Mind the boxes.' }) ],
      [ S('cart','buy','Delivery Cart',{ cost:30000, prop:'deliverycart', at:'ground', effect:'Anything you buy from him that won\'t fit in your bag goes into one of your storage chests',
          pitch:'A delivery cart. If your bag\'s full, I\'ll run it over to one of your storage chests.', done:'The cart\'s ready. Bag full? I\'ll deliver.' }),
        S('cabinet','pick','Plan Cabinet or Collector\'s Shelf',{ opts:[
          { key:'cabinet', name:'Plan Cabinet', cost:35000, prop:'plancabinet', at:'ground', effect:'Twice the chance of a rare woodworking plan in the back room', pitch:'A cabinet for plans. I\'d keep an eye out for more of them.', done:'The plan cabinet\'s in. More plans in the back room from now on.' },
          { key:'collector', name:'Collector\'s Shelf', cost:35000, prop:'collectorshelf', at:'ground', effect:'Two back room pieces a week instead of one', pitch:'A glass shelf for the back room. Two pieces a week instead of one.', done:'The collector\'s shelf is up. Two treasures a week now.' } ] }),
        S('masterpiece','ask','Masterpiece',{ need:'legendwork', needText:'one of your legendary showpieces', prop:'display', at:'ground', effect:'Pemberton pays 3% more for everything you sell him',
          ask:'They say you made one of those legendary showpieces. Lend it to the shop? It\'ll be the talk of the island.', done:'Your masterpiece, right out front. People come just to look at it.' }),
        S('quill','earn','Quill\'s Desk',{ earn:'shares10', prop:'quilldesk', at:'ground', effect:'Quill keeps the books: every shop\'s share goes straight into your clams each morning',
          hint:'All this collecting! Somebody ought to keep proper books.', ready:'Remember Quill? He wants to keep the books for all three shops. Give him a desk?', done:'Quill\'s at his desk. Your shares will be in your pocket every morning.' }) ],
      [ S('clock','buy','Clock Tower',{ cost:60000, prop:'clocktower', at:'roof', effect:'A clock on the roof',
          pitch:'A clock on the roof. Every grand emporium needs one.', done:'Hear that? The clock tower\'s chiming.' }),
        S('sign','pick','Grand Sign or Weathervane',{ opts:[
          { key:'sign', name:'Grand Sign', cost:40000, prop:'grandsign', at:'wall', effect:'A gilded sign over the door', pitch:'A gilded sign. Nothing says grand like gold leaf.', done:'The grand sign\'s up. Shines in the sun.' },
          { key:'vane', name:'Weathervane', cost:40000, prop:'weathervane', at:'roof', effect:'A copper badger weathervane on the roof', pitch:'A copper weathervane, a badger on top. My own idea.', done:'The weathervane\'s up. That badger\'s me, you know.' } ] }),
        S('bell','ask','Starstone Bell',{ need:'starstone3', needText:'3 Starstones', prop:'bell', at:'ground', effect:'A starstone bell by the door',
          ask:'A bell by the door, cast with starstone. Three of them would do it.', done:'Ring the bell on your way in! Starstone. Listen to that.' }),
        S('plaque','earn','Founders\' Plaque',{ earn:'allshops3', prop:'plaque', at:'wall', effect:'Your name on all three shops',
          hint:'When all three shops are as grand as they get, I\'ve got something planned.', ready:'All three shops, as grand as they get. Your name belongs on them.', done:'Founders\' plaques, on all three shops. Your name, friend.' }) ] ] },

  /* ---------------- Marlo ---------------- */
  aquarium: { who:'marlo', tierNames:['Bait Shack','Aquarium Supply','Tidepool Aquarium','Grand Aquarium Hall'],
    intro:['Help? Mate, you\'re speaking my language.','Got a few ideas sloshing about. Which one floats your boat?'],
    short:['Back to talk shop, mate?','What are we building today?','Got the list right here.'],
    chip:'Can\'t cover it on my own, though. Chip in, mate?', later:'No rush. Tide\'ll wait.',
    stages:[
      [ S('tipboard','buy','Tip Board',{ cost:5000, prop:'tipboard', at:'ground', effect:'Today\'s fishing tip is written up outside, so you can read it without asking',
          pitch:'A chalkboard out front. I write up what\'s biting so you don\'t even have to ask.', done:'Tip board\'s up! Read it on your way past.' }),
        S('well','pick','Live Well or Bait Barrel',{ opts:[
          { key:'well', name:'Live Well', cost:7000, prop:'livewell', at:'ground', effect:'Leave up to 10 fish with Marlo when your bag is full, and sell them later at that day\'s price', pitch:'A live well. Bag full? Drop your fish in and sell them later.', done:'The live well\'s filled. Room for ten.' },
          { key:'barrel', name:'Bait Barrel', cost:7000, prop:'baitbarrel', at:'ground', effect:'Every day the fish bite fast in the water nearest the shop', pitch:'A bait barrel. I\'d chum the water near the shop every morning. They\'d bite fast there.', done:'Bait barrel\'s full. The water nearest the shop\'s biting fast every day now.' } ] }),
        S('windowtank','ask','Window Tank',{ need:'rarefish', needText:'a rare fish', prop:'display', at:'ground', effect:'One more piece of aquarium furniture in stock each day',
          ask:'Bring me something I\'d be proud to put in the window. Rare, mind.', done:'Your fish is in the window tank, with your name on a brass plate.' }),
        S('records','earn','Record Board',{ earn:'pb5', prop:'recordboard', at:'ground', effect:'Your last 5 personal-best catches are on a board outside, and each new record pays a bonus of a tenth of what the fish is worth',
          hint:'Bring me a few whoppers and I\'ll put \'em on a wall.', ready:'Five records! You\'ve earned a board, mate.', done:'Record board\'s up. Your best five, chalked up for all to see.' }) ],
      [ S('spyglass','buy','Spyglass',{ cost:15000, prop:'spyglass', at:'ground', effect:'Marlo\'s tips are one step more exact',
          pitch:'A proper spyglass. I\'d see a lot more water from the shop.', done:'Spyglass is up. I can see halfway to the horizon.' }),
        S('showroom','pick','Showroom or Market Crate',{ opts:[
          { key:'showroom', name:'Showroom', cost:18000, prop:'showroom', at:'ground', effect:'One more piece of aquarium furniture in stock each day', pitch:'A glass showroom bay. More tanks on show.', done:'The showroom\'s open. Have a look.' },
          { key:'crate', name:'Market Crate', cost:18000, prop:'marketcrate', at:'ground', effect:'Marlo pays 5% more for the fish in today\'s tip', pitch:'An ice crate with a price card. Whatever I tip, I pay extra for.', done:'Market crate\'s iced. Bring me today\'s fish.' } ] }),
        S('pearllamp','ask','Pearl Lamp',{ need:'moonpearl', needText:'a Moonpearl', prop:'pearllamp', at:'ground', effect:'Marlo pays 3% more for fish',
          ask:'A Moonpearl, mate. I\'d make a lamp of it for the window.', done:'The pearl lamp\'s lit. Catches the moonlight beautifully.' }),
        S('lantern','earn','Late Lantern',{ earn:'nightfish50', prop:'latelantern', at:'ground', effect:'The shop stays open until midnight',
          hint:'You\'re out fishing late, aren\'t you? Night fish. I like it.', ready:'You fish late so often, I might as well stay open for you.', done:'Lantern\'s by the door. Open till midnight from now on.' }) ],
      [ S('rareshelf','buy','Rare Shelf',{ cost:30000, prop:'rareshelf', at:'ground', effect:'One rare aquarium piece on the shelf each day',
          pitch:'A lit shelf for the really special pieces.', done:'The rare shelf\'s lit. Something special on it every day.' }),
        S('deeptank','pick','Deep Tank or Tide Clock',{ opts:[
          { key:'deep', name:'Deep Tank', cost:35000, prop:'deeptank', at:'ground', effect:'One more piece on the rare shelf each day', pitch:'A deep tank. Room for one more special piece a day.', done:'The deep tank\'s in. Two shelves of good stuff.' },
          { key:'tide', name:'Tide Clock', cost:35000, prop:'tideclock', at:'wall', effect:'Marlo\'s tips give the exact hours', pitch:'A tide clock. I\'d know to the hour when they bite.', done:'Tide clock\'s on the wall. Ask me when, I\'ll tell you to the hour.' } ] }),
        S('centerpiece','ask','Centerpiece',{ need:'vrarefish', needText:'a very rare fish', prop:'display', at:'ground', effect:'Marlo pays 5% more for rare and better fish',
          ask:'A very rare fish for a centerpiece. Folks would come from all over.', done:'Your centerpiece, swimming in a round tank out front. Folks are lining up.' }),
        S('bay','earn','Bay Counter',{ earn:'reefThriving', prop:'baycounter', at:'ground', effect:'Marlo pays 5% more for Cay Bay fish',
          hint:'When the reef\'s really thriving, I want a counter just for bay fish.', ready:'The reef\'s thriving! Time for a bay counter.', done:'Bay counter\'s up, trimmed in coral. Bay fish get the best price.' }) ],
      [ S('lighthouse','buy','Rooftop Lamp',{ cost:60000, prop:'rooflamp', at:'roof', effect:'A lamp on the roof that sweeps the bay at night',
          pitch:'A little lighthouse lamp on the roof. Every grand hall needs one.', done:'The lamp\'s on the roof. Watch it tonight.' }),
        S('figure','pick','Figurehead or Anchor Fountain',{ opts:[
          { key:'figure', name:'Ship\'s Figurehead', cost:40000, prop:'figurehead', at:'wall', effect:'A ship\'s figurehead over the door', pitch:'An old ship\'s figurehead over the door.', done:'The figurehead\'s up. She watches the sea.' },
          { key:'fountain', name:'Anchor Fountain', cost:40000, prop:'anchorfountain', at:'ground', effect:'A fountain with an anchor out front', pitch:'A fountain with an anchor in it. Splashy.', done:'The anchor fountain\'s running.' } ] }),
        S('legend','ask','Legend Tank',{ need:'legfish', needText:'a legendary fish', prop:'display', at:'ground', effect:'Your legendary fish swims out front forever',
          ask:'A legendary fish. I know. But if you ever catch one, it deserves a tank of its own.', done:'Your legend, in a tank of its own. I still can\'t believe it.' }),
        S('plaque','earn','Founders\' Plaque',{ earn:'allshops3', prop:'plaque', at:'wall', effect:'Your name on all three shops',
          hint:'When all three shops are as grand as they get, Pemberton\'s got a plan.', ready:'All three shops, grand as they get. Your name belongs up there.', done:'Founders\' plaque\'s up. Your name, mate.' }) ] ] },

  /* ---------------- Sprig ---------------- */
  garden: { who:'sprig', tierNames:['Seed Cart','Bug & Bloom','Bug & Bloom Greenhouse','Botanical Conservatory'],
    intro:['Help? Oh! Oh, yes. I have SO many ideas.','Okay, okay, which one first? You pick!'],
    short:['Ooh, are we building something today?','The list! Yes! Here it is.','What are we growing today?'],
    chip:'I don\'t quite have the clams. Could you chip in?', later:'Okay! I\'ll keep dreaming about it.',
    stages:[
      [ S('seedrack','buy','Seed Rack',{ cost:5000, prop:'seedrack', at:'ground', effect:'Seeds for one crop that doesn\'t grow on your island, for sale each day',
          pitch:'A seed rack! I\'d order in a crop that doesn\'t grow here.', done:'The seed rack\'s up! Something new every day.' }),
        S('jars','pick','Bug Jar Shelf or Flower Bucket',{ opts:[
          { key:'jars', name:'Bug Jar Shelf', cost:7000, prop:'bugjars', at:'ground', effect:'One more piece of bug and garden furniture in stock each day', pitch:'A shelf of bug jars. More bug things to sell!', done:'The jar shelf\'s up. Aren\'t they cute?' },
          { key:'bucket', name:'Flower Bucket', cost:7000, prop:'flowerbucket', at:'ground', effect:'One kind of flower seeds a day at half price', pitch:'Buckets of flowers out front, and one kind of flower seeds at half price every day.', done:'Flower buckets out! Today\'s half-price seeds are in the shop.' } ] }),
        S('windowbox','ask','Window Box',{ need:'flowers5', needText:'5 different kinds of flower', prop:'windowbox', at:'ground', effect:'Sprig pays 5% more for flowers',
          ask:'A window box! Bring me five different kinds of flower and I\'ll plant them up.', done:'Your flowers are in the window box. They\'ll bloom there forever, I promise.' }),
        S('feeder','earn','Butterfly Feeder',{ earn:'bugs50', prop:'feeder', at:'ground', effect:'Bugs turn up more often near the shop',
          hint:'You bring me so many bugs! A few more and I\'ll do something about it.', ready:'Fifty bugs! I want a feeder, so they come to us.', done:'The butterfly feeder\'s up. Look how many visitors!' }) ],
      [ S('bench','buy','Potting Bench',{ cost:15000, prop:'pottingbench', at:'ground', effect:'One rare seed packet a day: rare flower colors and hybrids',
          pitch:'A potting bench. I could start growing the rare stuff.', done:'The potting bench is busy already. Rare seeds today!' }),
        S('bed','pick','Bee Bed or Night Bed',{ opts:[
          { key:'bee', name:'Bee Bed', cost:18000, prop:'beebed', at:'ground', effect:'Hollis\'s hives make one more jar of honey a day', pitch:'A bed of bee flowers. Hollis\'s bees would love it.', done:'The bee bed\'s planted. Tell Hollis!' },
          { key:'night', name:'Night Bed', cost:18000, prop:'nightbed', at:'ground', effect:'The glowing Lantern Bloom can turn up in the rare seeds at any tier', pitch:'A dark little bed for night plants. The glowing ones.', done:'The night bed glows! Lantern Bloom seeds might turn up now.' } ] }),
        S('terrarium','ask','Terrarium',{ need:'rarebug', needText:'a rare bug', prop:'display', at:'ground', effect:'Sprig pays 3% more for bugs',
          ask:'A rare bug for a terrarium on the counter. Pretty please?', done:'Your bug has a terrarium of its very own. I visit it every hour.' }),
        S('nursery','earn','Nursery Shelf',{ earn:'nurse3', prop:'nurseryshelf', at:'ground', effect:'Sprig can start one more coral a day',
          hint:'I\'m getting better with the coral. Not good enough yet.', ready:'I\'m good at coral now! A nursery shelf would help.', done:'The nursery shelf\'s up. One more coral a day!' }) ],
      [ S('seedtable','buy','Rare Seed Table',{ cost:30000, prop:'seedtable', at:'ground', effect:'One more rare seed packet a day',
          pitch:'A long table under glass, just for rare seeds.', done:'The rare seed table is full!' }),
        S('lab','pick','Hybrid Lab or Glow House',{ opts:[
          { key:'lab', name:'Hybrid Lab', cost:35000, prop:'hybridlab', at:'ground', effect:'Hybrids are twice as likely in the rare seeds', pitch:'Glass bell jars. I\'d cross more flowers.', done:'The hybrid lab is bubbling. More hybrids!' },
          { key:'glow', name:'Glow House', cost:35000, prop:'glowhouse', at:'ground', effect:'Moonflower seeds for sale every day', pitch:'A little glass house that glows. Night flowers, every day.', done:'The glow house is lit. Moonflowers every day now.' } ] }),
        S('dome','ask','Butterfly Dome',{ need:'vrarebug', needText:'a very rare bug', prop:'display', at:'ground', effect:'Sprig pays 5% more for rare and better bugs',
          ask:'A very rare bug, under a glass dome. It would be the jewel of the shop.', done:'The butterfly dome! Your bug, safe forever. I might cry.' }),
        S('rosette','earn','Champion Rosette',{ earn:'showWon', prop:'rosette', at:'wall', effect:'Sprig pays 5% more for flowers',
          hint:'Win the flower show and I\'ll hang the rosette right here.', ready:'You won the flower show! The rosette goes on my door!', done:'The champion rosette, on the door. Everyone asks about it.' }) ],
      [ S('cupola','buy','Glass Cupola',{ cost:60000, prop:'cupola', at:'roof', effect:'A glass dome on the roof',
          pitch:'A glass cupola on the roof. Sunlight everywhere!', done:'The cupola\'s up! The light in here now!' }),
        S('topiary','pick','Topiary Fox or Rose Arch Walk',{ opts:[
          { key:'fox', name:'Topiary Fox', cost:40000, prop:'topiaryfox', at:'ground', effect:'A hedge clipped into a fox, out front', pitch:'A hedge clipped into a fox. Guess who.', done:'The topiary fox! She looks just like me.' },
          { key:'arch', name:'Rose Arch Walk', cost:40000, prop:'rosearch', at:'ground', effect:'Two rose arches beside the door', pitch:'Rose arches by the door. So romantic.', done:'The rose arches are blooming.' } ] }),
        S('legend','ask','Legend Case',{ need:'legbug', needText:'a legendary bug', prop:'display', at:'ground', effect:'Your legendary bug, in a case out front forever',
          ask:'A legendary bug. If you ever find one, it needs a case of its own.', done:'Your legendary bug, in its case. I can\'t stop looking at it.' }),
        S('plaque','earn','Founders\' Plaque',{ earn:'allshops3', prop:'plaque', at:'wall', effect:'Your name on all three shops',
          hint:'Pemberton says when all three shops are grand, there\'s a surprise.', ready:'All three shops are grand! Your name needs to go up!', done:'Your founders\' plaque! On all three shops!' }) ] ] },

  /* ---------------- Russet (orchard) ---------------- */
  orchard: { who:'russet', tierNames:['Fruit Ladder','Pony Cart','Cider Shed'],
    intro:['Help? Well, aren\'t you kind.','There\'s a few things that\'d make my rounds go easier. You choose.'],
    short:['Thinking about the orchard again?','Here\'s what I\'ve got in mind.','What\'ll it be today?'],
    chip:'Can\'t quite stretch to it myself. Would you chip in?', later:'No trouble. The trees aren\'t going anywhere.',
    stages:[
      [ S('pole','buy','Picking Pole',{ cost:3000, prop:'pole', at:'ground', effect:'Russet picks 2 more trees a day',
          pitch:'A picking pole. I\'d get the high ones without moving the ladder every time.', done:'The picking pole\'s a marvel. Two more trees a day, easy.' }),
        S('gloves','pick','Leather Gloves or Coconut Hook',{ opts:[
          { key:'gloves', name:'Leather Gloves', cost:4000, prop:'gloves', at:'ground', effect:'Russet keeps 5% less of what he picks', pitch:'Good leather gloves. I\'d bruise less fruit, so I\'d keep less for myself.', done:'These gloves! Not a bruise all day. More fruit for you.' },
          { key:'hook', name:'Coconut Hook', cost:4000, prop:'coconuthook', at:'ground', effect:'Russet picks coconut palms too', pitch:'A coconut hook on a long pole. I\'d do the palms as well.', done:'The coconut hook works a treat. Palms are on my rounds now.' } ] }),
        S('tree','ask','Russet\'s Tree',{ need:'foreignfruit', needText:'a fruit from another island', prop:null, at:null, effect:'Russet plants it beside his spot: a new fruit tree of yours, for good',
          ask:'Bring me a fruit that doesn\'t grow here, and I\'ll plant it by my spot and tend it myself.', done:'Your tree\'s in the ground by my spot. I\'ll look after it like my own.' }),
        S('map','earn','Trail Map',{ earn:'picked150', prop:'trailmap', at:'ground', effect:'Walking between trees takes Russet less time',
          hint:'Still learning my way round these trees.', ready:'I know every root on this island now. Let me pin up a trail map.', done:'The trail map\'s pinned up. I know all the shortcuts now.' }) ],
      [ S('saddle','buy','Saddlebags',{ cost:8000, prop:'saddlebags', at:'ground', effect:'Trips over the bridges and out on Wendell\'s isles take Russet half the time',
          pitch:'Saddlebags for the pony. I could ride out to the isles in half the time.', done:'The pony loves her saddlebags. The isles are close now.' }),
        S('graft','pick','Grafting Knife or Sorting Table',{ opts:[
          { key:'graft', name:'Grafting Knife', cost:10000, prop:'graftbench', at:'ground', effect:'Once a week, give Russet a fruit from another island and he grafts it onto your nearest native fruit tree. That tree bears the new fruit for good', pitch:'A grafting knife. Once a week I could put a new fruit on one of your trees, for good.', done:'The grafting bench is set up. Bring me a fruit and I\'ll graft it.' },
          { key:'sort', name:'Sorting Table', cost:10000, prop:'sorttable', at:'ground', effect:'About 1 in 15 pieces Russet picks for you comes back Perfect, worth double', pitch:'A sorting table. I\'d set aside the perfect ones for you.', done:'The sorting table\'s up. Watch for perfect fruit.' } ] }),
        S('stall','ask','Fruit Stall',{ need:'plank15', needText:'15 planks', prop:'fruitstall', at:'ground', effect:'Russet sells some of his own share at a stall and gives you a tenth of the takings',
          ask:'Fifteen planks and I\'d build a fruit stall. I\'d sell some of my share and give you a cut.', done:'The fruit stall\'s open! Your cut goes in the baskets.' }),
        S('hopper','earn','Island Hopper',{ earn:'isles3', prop:'islemap', at:'ground', effect:'Each morning Russet starts wherever there\'s the most fruit',
          hint:'I\'d like to see more of the isles first.', ready:'I\'ve picked all over the isles now. I\'ll start each day where the fruit is.', done:'The isle map\'s on the cart. I go where the fruit is now.' }) ],
      [ S('press','buy','Cider Press',{ cost:20000, prop:'ciderpress', at:'ground', effect:'Russet presses 3 pieces of your fruit into a bottle of cider overnight (you choose none, half or all). Cider sells for 400, more at the tea room',
          pitch:'A cider press! I\'d turn your fruit into cider overnight. Three fruit to a bottle.', done:'The press is in the shed. Tell me how much of your fruit to press.' }),
        S('barrel','pick','Oak Barrels or Cider Cart',{ opts:[
          { key:'barrels', name:'Oak Barrels', cost:25000, prop:'oakbarrels', at:'ground', effect:'Cider rests 7 days in the barrels and comes out Aged Cider, worth twice as much', pitch:'Oak barrels. A week in oak and cider\'s worth twice as much.', done:'The barrels are filling. Aged cider in a week.' },
          { key:'cart', name:'Cider Cart', cost:25000, prop:'cidercart', at:'ground', effect:'Russet sells your cider round the island and puts the clams in his baskets', pitch:'A painted cider cart. I\'d sell your cider round the island for you.', done:'The cider cart\'s painted and ready. I\'ll sell your cider for you.' } ] }),
        S('sampler','ask','Fruit Sampler',{ need:'allfruit', needText:'one of every fruit, coconut too', prop:'sampler', at:'ground', effect:'Russet picks 2 more trees a day',
          ask:'One of every fruit there is, coconut too. I\'d hang them on the shed wall, to remind me what I\'m picking for.', done:'The sampler\'s on the wall. Every fruit there is. I feel inspired.' }),
        S('apprentice','earn','Apprentice',{ earn:'fruit1000', prop:'apprentice', at:'ground', effect:'Russet picks 6 more trees a day',
          hint:'Too much fruit for one pair of hands, almost.', ready:'A thousand pieces! I need an apprentice. One of your islanders has offered.', done:'My apprentice started today. Six more trees a day between us.' }) ] ] },

  /* ---------------- The farmhand (crop farms) ---------------- */
  farm: { who:'farm', tierNames:['Watering Can','Wheelbarrow','Farm Stand'],
    intro:['Help? You\'re a dear.','I\'ve been jotting down ideas. Which would you like?'],
    short:['Back to the garden, dear?','Here\'s my little list.','What shall we do for the gardens?'],
    chip:'I don\'t quite have it saved. Could you chip in, dear?', later:'Of course. Whenever you\'re ready.',
    stages:[
      [ S('shed','buy','Tool Shed',{ cost:4000, prop:'toolshed', at:'ground', effect:'She tends 15 more garden squares a day',
          pitch:'A little tool shed by the gardens. I\'d get through a lot more.', done:'The tool shed\'s up. Fifteen more squares a day!' }),
        S('compost','pick','Compost Bin or Sprinkler',{ opts:[
          { key:'compost', name:'Compost Bin', cost:5000, prop:'compostbin', at:'ground', effect:'Drop weeds in the bin. Every 10 weeds make compost, and each morning she spreads one batch on a garden: everything growing there grows a stage', pitch:'A compost bin. Bring me weeds and I\'ll make the gardens grow faster.', done:'The compost bin\'s ready. Weeds go in the top!' },
          { key:'sprinkler', name:'Sprinkler', cost:5000, prop:'sprinkler', at:'ground', effect:'Your biggest garden waters itself every day', pitch:'A sprinkler for your biggest garden. It would water itself.', done:'The sprinkler\'s in your biggest garden. It waters itself now.' } ] }),
        S('kitchen','ask','Kitchen Row',{ need:'islandcrops', needText:'one of each crop your island grows', prop:'kitchenrow', at:'ground', effect:'She keeps a little row of her own, and some days her crate has a crop your island can\'t grow',
          ask:'One of each crop your island grows, and I\'ll keep a little kitchen row of my own.', done:'My kitchen row\'s planted. I\'ll swap seeds with folk and see what turns up.' }),
        S('markers','earn','Row Markers',{ earn:'harvest300', prop:'rowmarkers', at:'ground', effect:'She tends 15 more garden squares a day',
          hint:'You\'ve harvested a fair bit. A bit more and I\'ll know your rows by heart.', ready:'I know your rows by heart now. Let me paint some markers.', done:'Painted row markers on every garden. I work much quicker now.' }) ],
      [ S('barrow','buy','Second Wheelbarrow',{ cost:10000, prop:'barrow2', at:'ground', effect:'She tends 30 more garden squares a day',
          pitch:'A second wheelbarrow. Twice the carrying.', done:'Two wheelbarrows! I feel very important.' }),
        S('saver','pick','Seed Saver or Pickling Crock',{ opts:[
          { key:'saver', name:'Seed Saver', cost:12000, prop:'seedtins', at:'ground', effect:'The spare seeds from her harvests go in your crate too', pitch:'Seed tins. I\'d save the spare seeds from what I pick, for you.', done:'The seed tins are on the shelf. Spare seeds go in your crate now.' },
          { key:'crock', name:'Pickling Crock', cost:12000, prop:'crocks', at:'ground', effect:'She pickles some of your vegetables: 3 make a jar of pickles, worth more, and more again at the tea room', pitch:'Pickling crocks. Pickles keep, and they\'re worth more.', done:'The crocks are full. Pickles in your crate from now on.' } ] }),
        S('hive','ask','Garden Hive',{ need:'honey3', needText:'3 jars of honey', prop:'gardenhive', at:'ground', effect:'Crops near the hive sometimes give one extra when picked, by you or by her',
          ask:'Three jars of honey and Hollis would set a hive by the gardens. Bees make everything grow better.', done:'Hollis set the hive by the gardens. Listen to them hum.' }),
        S('mill','earn','Mill Run',{ earn:'mill', prop:'flourSacks', at:'ground', effect:'She takes wheat to the mill: 2 more flour in your crate each day',
          hint:'If there were ever a mill on the island, I\'d send wheat to it.', ready:'The mill\'s grinding! I\'ll do a mill run each day.', done:'Mill run done. Two sacks of flour for you each day.' }) ],
      [ S('umbrella','buy','Market Umbrella',{ cost:20000, prop:'umbrella', at:'ground', effect:'Visitors stop at the stand: it takes a quarter more clams',
          pitch:'A big striped umbrella. Visitors would stop at the stand.', done:'The umbrella\'s up. Visitors stop all day now.' }),
        S('boxes','pick','Produce Boxes or Pie Oven',{ opts:[
          { key:'boxes', name:'Produce Boxes', cost:25000, prop:'produceboxes', at:'ground', effect:'She stops keeping a cut of what the stand sells: you get the full price', pitch:'Produce boxes with prices. Folk pay full price for a nice box.', done:'The produce boxes are out. Full price from the stand now.' },
          { key:'oven', name:'Pie Oven', cost:25000, prop:'pieoven', at:'ground', effect:'She bakes up to 2 farm pies a day from 6 crops each. Pies sell for 1,200', pitch:'A brick oven. I\'d bake pies from what\'s left over.', done:'The oven\'s hot. Farm pies in your crate.' } ] }),
        S('ribbon','ask','Prize Ribbon',{ need:'hybrid', needText:'a hybrid flower', prop:'ribbon', at:'ground', effect:'The stand\'s prices go up 10%',
          ask:'A hybrid flower for the stand. A prize-winner draws a crowd.', done:'The hybrid\'s on the stand with a ribbon. Prices up!' }),
        S('sign','earn','Farm Sign',{ earn:'stand30', prop:'farmsign', at:'ground', effect:'A sign with your island\'s name',
          hint:'When the stand\'s been going a while, I\'d love a proper sign.', ready:'A month of selling! We need a proper sign.', done:'The farm sign\'s up, with the island\'s name on it.' }) ] ] },
};

export const BIZ_IDS = Object.keys(BIZ);
export const SHOP_BIZ = ['general','aquarium','garden'];

// the slot with this key in a stage (and, for a pick, which option)
export const slotOf = (biz, stage, key) => (BIZ[biz].stages[stage]||[]).find(s=>s.key===key) || null;
export const optOf = (slot, pick) => slot && slot.opts ? slot.opts.find(o=>o.key===pick) || null : null;
// the cost, name, prop and so on for a slot as built (picks use the chosen option)
export function asBuilt(slot, pick){ if (!slot) return null; const o=optOf(slot, pick); return o ? { ...slot, ...o, key:slot.key, pick:o.key } : slot; }
// rec: { [stage]: { [key]: { st:'pending'|'built', d, pick, item } } }
export const slotRec = (rec, stage, key) => rec && rec[stage] && rec[stage][key] || null;
export const doneIn = (rec, stage) => Object.values((rec && rec[stage]) || {}).filter(r=>r && (r.st==='built' || r.st==='pending')).length;
export const builtIn = (rec, stage) => Object.values((rec && rec[stage]) || {}).filter(r=>r && r.st==='built').length;
export const pendingAny = rec => Object.entries(rec||{}).some(([,s])=>Object.values(s||{}).some(r=>r && r.st==='pending'));
// is this improvement built (or this option of a pick)? Searches every stage.
export function has(rec, key, pick){ for (const s of Object.values(rec||{})){ const r=s && s[key]; if (r && r.st==='built' && (!pick || r.pick===pick)) return true; } return false; }
// the stage you're on: the business's tier (shops 0..3, Russet and the farm 0..2)
export const stageCount = biz => BIZ[biz].stages.length;
// can the next tier open? (3 of the 4 slots in this stage done, built or building)
export const tierReady = (rec, stage) => doneIn(rec, stage) >= IMP_BUILT_NEED;
// overnight: anything pending from before today is built
export function buildDue(rec, today){ const out=[]; for (const [st,s] of Object.entries(rec||{})) for (const [k,r] of Object.entries(s||{})) if (r && r.st==='pending' && r.d<today){ r.st='built'; r.told=false; out.push([+st, k]); } return out; }
