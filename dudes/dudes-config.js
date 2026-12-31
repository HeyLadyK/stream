/* Lady K's Doodle Dudes: every setting for the little viewer characters (dudes/index.html). The Twitch channel and the
   Streamer.bot address come from ../config.js. Refresh the source in OBS after a change. */
window.HLK_DUDES = {
  // ---------- BEING TRIED OUT ----------
  // Settings written here count on the test page only, in place of the same ones below. Once Lady K says yes, move them down there.
  testOnly: {},

  // ---------- WHO GETS ONE ----------
  // free: true gives everyone a plain Doodle Dude the first time they chat. He's remembered, and comes back on later streams
  // the first time they chat. skip: accounts that never get one (chat bots). Lady K gets hers by typing !dude.
  free: true,
  // followersOnly: only followers get one. Lady K, her mods and subs always do. The shop-alerts Worker checks, after one more Twitch
  // sign-in; until then, or when it can't tell, everyone who chats gets one. Someone who follows later gets theirs the next time they chat.
  followersOnly: true,
  // The first time someone's plain one walks out while the first reward below is on in Twitch, he stops at the left and says this. Once for each viewer.
  hint: true,
  hintText: "Redeem {reward} to dress me up.",   // {reward} becomes the reward's name
  hintSeconds: 12,
  skip: ["nightbot", "streamelements", "streamlabs", "moobot", "fossabot", "wizebot", "soundalerts", "sery_bot", "kofistreambot",
    "botrixoficial", "streamerbot", "commanderroot", "pokemoncommunitygame", "blerp", "own3d", "frostytoolsdotcom"],

  // ---------- TWITCH REWARDS ----------
  // Titles as they are in Twitch (capitals, spaces and punctuation don't matter). None of them needs text.
  // tiers: the rewards that change parts, one for each price, because a Twitch reward has one set price. Redeeming one brings up
  // the pick menu with that reward's own parts. cost is only shown on the !menu list: change it here too if it changes in Twitch.
  // A part goes with the first one unless it says tier: "special". The second one has no name and no parts yet, so it shows nowhere:
  // give it a reward name and mark some parts, make the reward in Twitch, and it's on.
  tiers: {
    basic:   { reward: "Customize my dude", cost: 300 },
    special: { reward: "", cost: 1000 }
  },
  rewards: { "Grow my dude": "grow" },   // one size bigger, three times at most

  // ---------- THE PARTS ----------
  // Each part is one drawing by Lady K, all on the same square canvas (template.png shows where each one goes).
  // file: "" is a part she hasn't drawn yet: it stays off the stream and every menu until it has a drawing (onlyDrawn), and only the test
  // page shows it, as a plain gray stand-in. words: other things a viewer might type for it (small misspellings are fine).
  // The name before the colon is what viewers type. To add one, add a line.
  // How close the hands and feet are: this much of the black arm and leg stays behind the body (canvas pixels, 0 is all of it out).
  // One body can have its own: arms and legs inside its fit. The sun's arms come out further, so its rays don't cover the hands.
  closer: { arms: 130, legs: 115 },

  // The face finds its own spot on each body. face: [right, down, size] on a body sets it by hand (canvas pixels, 1 = full size).
  // fit does the same for the rest: left and right are where the arms start, gap is how far each leg is from the middle, dy moves him down, neck: [right, down, size] is where a bow tie sits, boxers the same for the streaker's pixels (or boxers).
  onlyDrawn: true,            // false shows the gray stand-ins on stream too
  choose: ["body", "face", "legs"],   // what viewers pick, besides the accessories below. Shoes (legs) show up on the menu once there are two pairs. The arms are the same on everyone
  parts: {
    body: {           // just the shape, with no face, arms or legs
      "heart":   { file: "art/heart.png", words: ["love"], face: [0, 50, .96], fit: { gap: 78, dy: 58, neck: [0, 118, .88], boxers: [0, 20, .88] } },   // the legs close together, so both start behind the point
      "banana":  { file: "", words: ["fruit"] },
      "sun":     { file: "art/sun.png", words: ["sunshine", "sunny"], face: [10, 55, 1.05], fit: { left: 690, right: 1310, arms: 75, gap: 140, dy: 0, neck: [0, 150, .88], boxers: [0, 0, 1] } },
      "donut":   { file: "art/donut.png?v=2", words: ["doughnut"], face: [0, -312, .56], fit: { gap: 115, dy: -40, neck: [5, 45, 1], boxers: [0, 0, 1] } }   // the face sits at the top, on the icing above the hole. The sprinkles behind the faces are left out of this copy
    },
    face: {
      "sad":     { file: "art/sad.png", words: ["crying", "tears"] },
      "side eye": { file: "art/side-eye.png", words: ["sideways", "suspicious"] },
      "aww":     { file: "art/aww.png", words: ["awww", "awwww"] }
    },
    hands: { "arm": { file: "art/arm.png" } },   // one rubber hose arm with its hand; the page draws it on both sides
    legs: {           // one rubber hose leg with its shoe on, black leg included; the page draws it twice and swings them to walk
      "white shoes": { file: "art/leg.png", words: ["white shoe", "regular shoes", "plain shoes"] },   // everyone has these until they pick others
      "pink shoes": { file: "art/pink-shoes.png", words: ["pink shoe"] },     // the color alone works too ("pink"), when no body is named with it
      "red shoes": { file: "art/red-shoes.png", words: ["red shoe"] },
      "purple shoes": { file: "art/purple-shoes.png", words: ["purple shoe"] },
      "green shoes": { file: "art/green-shoes.png", words: ["green shoe"] }
    }
  },                                  // (to make the arms a choice too, add more of them here and add "hands" to choose)
  plain: { body: "sun", face: "aww", hands: "arm", legs: "white shoes" },   // the free Doodle Dude

  // ---------- A SUB'S OWN SHAPE ----------
  // A body Lady K draws for one sub, any tier. Only that viewer can pick it: it's on their own pick menu and on nobody else's, never on !menu,
  // and never a surprise. It goes back to the plain body when their sub ends. One line each: their Twitch name, the drawing, what the shape is called.
  subShapes: {
    // "their_twitch_name": { file: "art/subs/ghost.png", name: "ghost" },
  },

  // Accessories, typed in the same reward ("banana, side eye, top hat"). They stay on until the viewer types "no top hat".
  // slot: head sits on top of whatever body he has, neck goes on the body, eyes (glasses) goes on the face, hand goes with his hand, feet goes on both feet.
  // Two things with the same slot take turns: a new hat, pair of shades or bow tie replaces the one he has on.
  // menu: a shorter name for the pick menu, when the whole one doesn't fit on its line. Both work in chat.
  // subs: true: only subs can pick it, any tier. It comes off when the sub ends.
  // tier: "special": it belongs to that redeem (tiers, above). Works on any part, bodies and faces too.
  // glide: true makes him roll along instead of walking.
  gear: {
    "top hat": { file: "", slot: "head", words: ["hat", "tophat"] },
    "striped bow tie": { file: "art/striped-bow-tie.png", slot: "neck", menu: "striped tie", words: ["bow tie", "tie", "bowtie", "striped tie", "striped bowtie", "stripes"] },
    "polka dot bow tie": { file: "art/polka-dot-bow-tie.png", slot: "neck", menu: "polka dot tie", words: ["polka dot", "polka dots", "polka dot tie", "polka dot bowtie", "dotted bow tie", "dots"] },
    "checkered bow tie": { file: "art/checkered-bow-tie.png", slot: "neck", menu: "checkered tie", words: ["checkered", "checkered tie", "checkered bowtie", "checkerboard", "checkerboard bow tie", "checked bow tie"] },
    "crown":   { file: "", slot: "head", subs: true, words: [] },
    "glasses": { file: "", slot: "eyes", words: ["eyeglasses", "specs", "spectacles"] }
    // ready to add, stand-ins included:
    // "star shades":   { file: "", slot: "eyes", words: ["shades"] },
    // "balloon":       { file: "", slot: "hand", words: [] },
    // "roller skates": { file: "", slot: "feet", glide: true, words: ["skates", "skate", "rollerskates"] }
  },

  // ---------- THE PICK MENU ----------
  // On a "Customize my dude" redeem a menu shows with the viewer's name and every part above, numbered in this order. They type
  // numbers in chat ("2 5 7", or "face 2, hat 1", or the names). Only the viewer who redeemed can pick. Typing done ends it early.
  // Lady K and her mods can type !dude menu to see it without a redeem.
  menu: true,
  menuTitle: "Customize your dude",
  menuHow: "Type the numbers you want in chat, like {eg}.",   // {eg} becomes numbers that are on the menu
  menuDone: "Type done when you're finished",   // the big line: he only changes once they type done, or when their time is up
  menuSeconds: 120,                // how long it stays up for someone who hasn't picked anything yet
  menuNextSeconds: 60,             // how long they get after each pick
  menuLateSeconds: 15,             // more picks still count this long after it closes, because viewers see the stream a few seconds late
  menuLateMinutes: 3,              // picked nothing before it closed? Their numbers still count this long, and bring the menu back up. Then the points go back
  menuBig: true,                   // true: a redeemed menu comes up big, over the drawing, so it can be read on a phone
  menuBigBox: [68, 30, 1114, 800], // left, top, width, height of the big one. It ends above the ones walking along the bottom
  menuBigBoxInGame: [110, 30, 1114, 800],
  menuNames: 3,                    // this many viewers can pick from it at once. Any more wait for a place
  // !menu is free for anyone in chat: every part under its reward's name and cost, to look at before spending points. Nobody can
  // pick from it, and a redeemed menu always comes first. Lady K and her mods skip the wait between two.
  lookCommand: "!menu",
  lookTitle: "Doodle Dudes menu",
  lookHow: "To dress yours up, redeem {reward} with channel points. Then type your numbers in chat.",   // {reward} becomes the reward's name
  lookBig: true,                   // true: it comes up as big as a redeemed one. false: small at the side
  lookSeconds: 45,                 // how long it stays up
  lookCooldownMinutes: 3,          // how long after it closes before chat can bring it up again
  menuBox: [6, 10, 190, 840],      // left, top, width, tallest it may get: the strip left of the drawing
  menuBoxInGame: [8, 10, 230, 830],

  // ---------- THE BIG ENTRANCE ----------
  // On a "Customize my dude" redeem he shows big, each thing they picked floats in, then he drops to the bottom and walks off.
  // Someone who only picks a hat sees the hat float onto the one they have. Redeems take turns. Free plain ones just walk in.
  show: true,                 // false: parts change right where he stands, with no entrance
  showSize: 460,              // how big he is while he's being dressed (the canvas's height in pixels; size below is his usual one)
  showSpot: [172, 800],       // where his feet are then: pixels from the left and from the top. This is left of where the alerts pop up
  showSpotInGame: [176, 800], // the same in the gaming layout
  floatSeconds: 2,            // how long each part takes to float into place
  pauseSeconds: 0.9,          // how long it's looked at before the next one comes
  dropSeconds: 1,             // the drop to the bottom
  showWaiting: 4,             // this many can wait for their turn. Any more than that change on the spot, so nobody waits for minutes

  // ---------- WHAT THEY SAY ----------
  // When someone chats, a small bubble by their own one shows what they typed. Commands, menu picks, text typed for a reward and the
  // chat bot's lines never show, emotes are left out and a web address shows as "(link)". It goes at once if the message is deleted or its
  // viewer is timed out or banned.
  chat: true,
  chatSeconds: 9,        // how long it stays up. A new message takes the place of the old one
  chatWaitSeconds: 1,    // it waits this long first, so a bot that deletes messages gets there before it shows
  chatLetters: 80,       // longer messages are cut short with ...
  chatMine: false,       // true shows Lady K's own messages too

  // ---------- THE FART REWARD ----------
  // When a viewer redeems FART their own one stops, gets bigger with his name up, bends forward and a small cloud puffs out behind, along
  // with the overlay's sound. The reward's title is in ../config.js, and so is fartDudes: turn it on when these go live on stream, and the
  // overlay stops showing its face picture. Nobody on screen for that viewer: the overlay writes their name instead.
  fart: {
    on: true,
    cloud: "art/cloud.png",   // Lady K's drawing of the cloud. Empty quotes for none
    size: 1.6,         // how much bigger he gets, at most (a tall one with a hat gets a little less, to stay below the drawing)
    puffAfter: 0.6     // seconds from the sound's cue to the puff: the time he gets to grow and bend
  },

  // ---------- THE STREAKER ----------
  // When a viewer shares their watch streak (Twitch then puts a notice in chat), their own one takes off his shoes and bow tie and runs one lap of
  // the whole stream with his arms up, behind a block of big pixels like on TV. Then he has his own things back. Several take turns, and they wait
  // for the pick menu and a FART. There is nothing under the pixels: it's just his body, and their colors come from the drawing of it.
  // !streaker off and !streaker on in chat (Lady K and her mods) stop it and bring it back during a stream.
  streak: {
    on: "test",         // "test": only on the test page. true: on stream too. false: off
    cover: "pixels",    // "pixels": the pixel patch. "boxers": Lady K's drawing of a pair of boxers instead
    boxers: "",         // that drawing, "art/boxers.png". One fits every body. Without it "boxers" never shows on stream
    foot: "",           // her drawing of a leg with a bare foot, if she makes one. Without it he runs in his white shoes
    least: 3,           // from this many streams in a row
    says: "{n} in a row!",   // beside his name while he runs. {n} is how many streams
    size: 1.2,          // how much bigger he is while he runs
    speed: 330,         // pixels a second
    standSeconds: 1.6   // how long he stands there first, so people look
  },

  // ---------- WALKING ALL OVER ----------
  // They hop up onto the edges of things and walk along them: the top of the drawing screen's frame, the big computer and the
  // knobs. In the gaming layout: over the game screen, on the chat window and on the monitor's back. The places are in dudes.js (SPOTS).
  // Nobody ever covers the drawing, the game, the chat's words or an open card: those are cut out, as if they walked behind.
  roam: {
    on: true,            // true: on stream too. "test": only on the test page. false: everyone stays along the bottom
    most: 4,             // up there at the same time
    chance: 0.4,         // how often someone who has stood a while at the bottom goes up instead of strolling on (0 to 1)
    gapSeconds: 5,       // the least time between one leap and the next. Only one is ever in the air
    leapSpeed: 240       // how fast they leap. Lower is slower
  },

  // ---------- THE NAP CORNER ----------
  // When a viewer hasn't typed anything for a while, theirs walks to the left corner, sits down on the pile and falls asleep, and slow Z's
  // drift up. He wakes the moment they chat or redeem something. Names are hidden while they sleep. After quietMinutes (below) he goes home.
  nap: {
    on: true,          // it starts by itself once the Z below is in
    minutes: 10,       // how long someone has to be quiet
    most: 6,           // asleep at once, six at most (three rows, so the pile stays below the drawing). Any more keep strolling
    face: "",          // Lady K's drawing of the sleeping face, "art/sleeping.png". Everyone asleep has this one
    until: "side eye", // the face they sleep with until that's drawn: half shut already. "" keeps the one each viewer picked
    z: "art/z.png",    // Lady K's drawing of one Z, "art/z.png". The page makes it drift, grow and fade
    zSeconds: 2,       // a new Z this often, from the whole pile together
    size: 1,           // how big they are asleep (1 is the usual size, for grown ones too)
    mine: false        // true lets Lady K's own one fall asleep too
  },

  // ---------- HOW THEY BEHAVE ----------
  size: 170,             // the canvas's height on stream, in pixels (he's about two thirds of it; the rest is hat room)
  // The thin cream edge around every Doodle Dude, so the black arms, legs and outlines show on the black wall. The drawings themselves don't change.
  // on: false takes it away. wide: in stream pixels on one of the usual size (bigger ones get a bit more). Nothing else has to change with it
  edge: { on: true, wide: 1.3, color: "#faf3e0" },
  sizeInGame: 150,       // the same in the gaming layout (?game=1), where there's a little less room
  growth: [1, 1.13, 1.26, 1.38],   // how big he is after each "Grow my dude"
  most: 12,              // Doodle Dudes on screen at once; one more sends off a quiet plain one first
  waveSeconds: 3,        // how long he waves when he first comes out, once each time. 0: he doesn't
  walkSpeed: 36,         // pixels a second
  flip: false,           // turning around: false keeps the body, face and accessories as drawn and turns only the legs and shoes. true mirrors all of him, as before
  turnSeconds: 0.4,      // how long a turn takes
  restSeconds: [9, 26],  // how long he stands around between strolls (shortest, longest)
  hopHeight: 22,
  quietMinutes: 120      // he strolls off after this long without a word from his viewer, and comes back when they chat
};
