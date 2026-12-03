/* =====================================================================
   v1.129 VOICES: what each islander and keeper says, in their own words.
   Text only; main.js picks a line (talkpick.js) and fills the tokens.

   VOICE[id]          a resident's own lines
     greet            what they say when you walk up (plus their kind's shared lines in content.js DIALOGUE, now and then)
     chat             more for "Chat", added to talk.js CHAT
     again            their way of saying "we already talked today"
   KEEPER_VOICE[id]   the shopkeepers, Clementine, Professor Thistle and Wendell
     greet            hellos (the keeper's first few in content.js KEEPERS stay in the mix); lines tagged #night are also used after dark
     chat             more for "How's it going?", added to talk.js KEEPER_CHAT
     ask              { self, shop, tip, shopLabel } for keepers who had no questions before (tips are true about the game)
   WENDELL_TOWER      more of Wendell's hellos when you walk into the tower

   Tags at the start of a line say when it fits (talkpick.js): #morning #day #evening #night, #rain #snow #clear,
   #home (indoors at their house) #out, #friend (friendship 5+) #best (15+), #spring #summer #fall #winter, #december.
   Tokens: {p} your name, {c} their catchphrase, {isle}, {season}, {fruit}; [id] is another islander's name and a line that
   names someone only shows when they live here. Plain words, no dashes between clauses.
   ===================================================================== */

export const VOICE = {
  pippa: {
    greet: [
      "#morning Good morning! I already said good morning to the sun, the sea and a very confused crab. You're number four, {c}!",
      "#morning I'm up! I've been up for ages! Since right before you got here, so, ages!",
      "#night Oh! I thought you were a moth! A big friendly moth. Hi, {p}!",
      "#night I can't sleep. My ears are too awake. Want to count stars? I keep losing my place at seven.",
      "#rain Rain! Did you hear it on the roof? Pitter pat pitter pat! That's my favorite song after mine.",
      "#rain Puddle report: three big ones by the path, one medium, and one I fell in. Ten out of ten!",
      "#snow It's SNOWING! Every snowflake is different, so I'm saying hi to each one. It's going slowly.",
      "#snow My nose is cold and my ears are cold and I'm so happy, {c}!",
      "Hi hi hi! Sorry, that's one hi for each ear and one for you.",
      "You found me! I wasn't hiding. But if I was, you'd have found me anyway!",
      "I've been saving up a hello. Here it is: HELLO, {p}!",
      "Want to see my new hop? It's the same as my old hop, but with more feeling.",
      "{p}! Quick, say something nice about clouds. I'm collecting them for my scrapbook.",
      "I just told a bee a joke and it flew away. I think it went to tell its friends.",
      "I found a rock shaped like a carrot! It's not a carrot. I checked. With my teeth. Ow.",
      "Everything is good today. I checked everything. Twice!",
      "Hello! I'm practicing my wave. Was that a good wave? I'll do another one to be sure.",
      "I had a thought! I forgot it. But it was a happy one, I can tell.",
      "Oh! You're just in time! For what? I don't know yet. Something good, {c}!",
      "#home Come in, come in! Mind the scrapbook pages. They're drying. Some of them. Most of them are just on the floor.",
      "#home You're in my house! Sit on the wobbly chair, it's the best one. [bramble] fixed it, so it's not wobbly anymore, but it's still called that.",
      "#home Welcome! I tidied! You can't tell, but I did. It was much worse.",
      "#friend You always come say hi. Do you know how happy that makes me? Imagine me jumping very high. Higher. There.",
      "#friend I told my carrot about you. It didn't say anything, but it looked pleased.",
      "#best Hop-check! Both feet, yes. Both ears, yes. Best friend nearby? YES. All good!",
      "#best You're my favorite person on {isle}. Don't tell my carrot. It thinks it's the carrot.",
      "#december Is it nearly the holidays? I'm wrapping everything. I wrapped a spoon by accident. Now it's a present.",
    ],
    chat: [
      "I'm teaching myself to whistle. So far I can do the face. The sound is coming, {c}.",
      "Back home we had carrot races. You line them up and roll them down a hill. The lumpy ones always win.",
      "I wrote a letter to all my brothers and sisters. It took a whole notebook just for the names.",
      "I tried to stay grumpy for a whole minute to see what [bramble] feels like. I lasted four seconds. How does he do it?",
      "When I grow my giant pumpkin, you get the first slice of pie. Actually the second. I'm going to be very hungry.",
      "Do you think fish know they're wet? I think they think everything else is dry and weird.",
      "I named the path to the beach Hoppity Lane. Nobody else calls it that. Yet!",
      "If I had one magic power I'd make everything a little bit bouncier. Rocks, chairs, the dock. Everything.",
      "My ears go flat when I'm sad and straight up when I'm happy. Look! Straight up!",
      "#rain I'm not scared of rain. Just thunder. Rain is thunder's nice cousin.",
      "#friend I keep a page in my scrapbook just for you. It's mostly drawings of you waving. You wave a lot. I love it.",
      "#friend When I'm nervous I think about how you just keep going, every day, all over {isle}. It helps, {c}.",
      "#best Can I tell you something? Back home I was one of a hundred. Here I'm just Pippa. And you noticed. Thank you.",
    ],
    again: [
      "Again? Okay! Hi again! That's a whole new hi, I promise.",
      "We already chatted! But I always have more chatting in me, {c}.",
      "I could talk to you all day. I might actually. Is that okay?",
      "More talking? Yes! I'll think of something. Hmm. Hmmmm. Carrots!",
    ],
  },
  bramble: {
    greet: [
      "#morning Up early. Wood's quiet in the morning. So am I. Keep it that way, {c}.",
      "#morning Coffee's on the porch rail. Not for you. ...Fine. Half.",
      "#night Late for a walk. Mind the roots. They don't care who you are.",
      "#night Can't sleep either? Hrmph. The house creaks. I built it to creak right, but it still creaks.",
      "#rain Rain. My knees knew yesterday. Knees are never wrong.",
      "#rain Wet planks swell, dry planks shrink. Everything's arguing with itself today.",
      "#snow Snow on the roof is fine. Snow on the porch is a job. Got a shovel?",
      "#snow Cold enough to crack a stump. Keep moving and you'll be fine.",
      "Hrmph. You again. ...That wasn't a complaint.",
      "If you're here to chat, keep it short. If you're here to work, keep it long.",
      "Don't stand there. Stand over there. Out of the sawdust.",
      "Saw you swinging that axe. Wrists, not shoulders. You'll thank me.",
      "Something squeaking on your house? Tell me. A squeak is just a board asking for help.",
      "Good day for it. Whatever it is. Hrmph.",
      "What. No, I'm not smiling. My face does that sometimes.",
      "You look like someone who needs a level. Everybody needs a level.",
      "The gulls are loud today. I'd fix them if I could.",
      "[barley] went by an hour ago carrying a rock like it was a baby. Don't get me started.",
      "#home In my house you wipe your feet. Twice. It's a good floor.",
      "#home Sit. Not that chair, the glue's drying. That one. It's mine. Fine, sit in it.",
      "#home You're letting the warm out. In or out, {c}.",
      "#friend You. Good. Wanted to see a face that doesn't talk too much.",
      "#friend Kept a stool aside for you on the porch. Don't make a thing of it.",
      "#best Made you something. It's a box. It's a good box. It closes right. That's all you need from a box.",
      "#december Holidays. Everyone wants things wrapped. I make boxes. Boxes are the honest part of a present.",
    ],
    chat: [
      "Built my first boat at nine. It sank at ten. The boat, not me. Learned more from that than the next twenty years.",
      "You know how to tell good timber? Knock on it. If it answers back, it's good.",
      "My father said a bear with a chisel never goes hungry. I went hungry plenty. Nice saying, though.",
      "Fixed [pippa]'s gate. She hugged me. Didn't ask for that. Didn't mind it either. Don't repeat that.",
      "Sailors talk about mermaids. Never saw one. Saw a walrus once who thought he was one.",
      "Somebody put a dent in the bench by the plaza. I've been staring at it all morning. Can't let it go.",
      "I like a sharp blade and a dull afternoon. You get more done with both.",
      "Oak, ash, maple, pine. I can tell you which by the smell, blindfolded. Nobody's ever asked.",
      "#rain Rain's for sharpening. Can't do much else in it, so you might as well.",
      "#friend You're steady. Like a good keel. Most folks aren't. Means something, coming from me.",
      "#friend Anything on your house ever needs fixing, tell me. Just don't tell the others. They'll all want it.",
      "#best My grandmother's honey cake. I'll get it right one day. When I do, you get the first piece. That's a promise, {c}.",
    ],
    again: [
      "Hrmph. Still here? ...Alright. One more.",
      "Talked already. Talking twice is how rumors start.",
      "You're chatty today. That's fine. I'm not.",
      "Go on, then. I've got a board to plane.",
    ],
  },
};

export const KEEPER_VOICE = {};

export const WENDELL_TOWER = [];
