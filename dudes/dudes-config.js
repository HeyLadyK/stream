/* Lady K's Doodle Dudes: every setting for the little viewer characters (dudes/index.html). The Twitch channel and the
   Streamer.bot address come from ../config.js. Refresh the source in OBS after a change. */
window.HLK_DUDES = {
  // ---------- WHO GETS ONE ----------
  // free: true gives everyone a plain Doodle Dude the first time they chat. He's remembered, and comes back on later streams
  // the first time they chat. skip: accounts that never get one (chat bots). Lady K gets hers by typing !dude.
  free: true,
  skip: ["nightbot", "streamelements", "streamlabs", "moobot", "fossabot", "wizebot", "soundalerts", "sery_bot", "kofistreambot",
    "botrixoficial", "streamerbot", "commanderroot", "pokemoncommunitygame", "blerp", "own3d", "frostytoolsdotcom"],

  // ---------- TWITCH REWARDS ----------
  // The reward's title in Twitch (capitals, spaces and punctuation don't matter): what it does here.
  // "customize": the viewer types a body, a face and any accessories. "grow": one size bigger, three times at most.
  // Turn on "Require Viewer to Enter Text" for customize.
  rewards: { "Customize my dude": "customize", "Grow my dude": "grow" },

  // ---------- THE PARTS ----------
  // Each part is one drawing by Lady K, all on the same square canvas (template.png shows where each one goes).
  // file: "" shows a plain gray stand-in. words: other things a viewer might type for it (small misspellings are fine).
  // The name before the colon is what viewers type. To add one, add a line.
  // face: [right, down, size] moves the face for one body, if the usual spot doesn't suit it (canvas pixels, 1 = full size).
  choose: ["body", "face"],   // what viewers pick, besides the accessories below. The arms and legs are the same on everyone
  parts: {
    body: {           // just the shape, with no face, arms or legs
      "heart":   { file: "", words: ["love"] },
      "banana":  { file: "", words: ["fruit"], face: [-125, -40, 0.62] },
      "eyeball": { file: "", words: ["eye"] }
    },
    face: {
      "happy":   { file: "", words: ["smile", "smiling", "glad"] },
      "grumpy":  { file: "", words: ["angry", "mad", "cranky"] },
      "sleepy":  { file: "", words: ["tired", "asleep"] }
    },
    hands: { "arm": { file: "" } },   // one rubber hose arm with its hand; the page draws it on both sides
    legs:  { "leg": { file: "" } }    // one rubber hose leg with its shoe; the page draws it twice and swings them to walk
  },                                  // (to make either one a choice again, add more of them here and add it to choose)
  plain: { body: "heart", face: "happy", hands: "arm", legs: "leg" },   // the free Doodle Dude

  // Accessories, typed in the same reward ("banana, grumpy, top hat"). They stay on until the viewer types "no top hat".
  // slot: head sits on top of whatever body he has, neck goes on the body, hand goes with his hand, feet goes on both feet.
  // subs: true: only subs can pick it, any tier. It comes off when the sub ends.
  // glide: true makes him roll along instead of walking.
  gear: {
    "top hat": { file: "", slot: "head", words: ["hat", "tophat"] },
    "bow tie": { file: "", slot: "neck", words: ["tie", "bowtie"] },
    "crown":   { file: "", slot: "head", subs: true, words: [] }
    // ready to add, stand-ins included:
    // "balloon":       { file: "", slot: "hand", words: [] },
    // "roller skates": { file: "", slot: "feet", glide: true, words: ["skates", "skate", "rollerskates"] }
  },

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

  // ---------- HOW THEY BEHAVE ----------
  size: 170,             // the canvas's height on stream, in pixels (he's about two thirds of it; the rest is hat room)
  sizeInGame: 150,       // the same in the gaming layout (?game=1), where there's a little less room
  growth: [1, 1.13, 1.26, 1.38],   // how big he is after each "Grow my dude"
  most: 12,              // Doodle Dudes on screen at once; one more sends off a quiet plain one first
  walkSpeed: 36,         // pixels a second
  restSeconds: [9, 26],  // how long he stands around between strolls (shortest, longest)
  hopHeight: 22,
  quietMinutes: 120      // he strolls off after this long without a word from his viewer, and comes back when they chat
};
