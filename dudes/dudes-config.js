/* Lady K's dudes: every setting for the little viewer characters (dudes/index.html). The Twitch channel and the
   Streamer.bot address come from ../config.js. Refresh the source in OBS after a change. */
window.HLK_DUDES = {
  // ---------- TWITCH REWARDS ----------
  // The reward's title in Twitch (capitals, spaces and punctuation don't matter): what it does here.
  // "join" sends the viewer's dude out; anything else is the short name of a piece of gear from the list below.
  rewards: {
    "Send in my dude": "join",
    "Top hat": "tophat",
    "Roller skates": "skates",
    "Balloon": "balloon",
    "Bow tie": "bowtie"
  },

  // ---------- LADY K'S DRAWINGS ----------
  // All on the same square canvas with a see-through background, facing right, feet on the line at 94% of the way down.
  // "" shows the plain gray stand-in instead. hop can stay "" (the standing drawing hops).
  art: { stand: "", walk1: "", walk2: "", hop: "" },
  feetLine: 0.94,

  // Gear, back to front. slot: one thing per slot at a time (a second hat swaps with the first).
  // file: one drawing on the same canvas as the dude, or { stand: "", walk1: "", walk2: "", hop: "" } if it follows the legs.
  // behind: true draws it behind him (a cape). glide: true makes him roll along in the standing pose instead of walking.
  gear: {
    balloon: { name: "Balloon", slot: "hand", file: "", behind: true },
    bowtie:  { name: "Bow tie", slot: "neck", file: "" },
    skates:  { name: "Roller skates", slot: "feet", file: "", glide: true },
    tophat:  { name: "Top hat", slot: "head", file: "" }
  },

  // ---------- HOW THEY BEHAVE ----------
  size: 170,             // the canvas's height on stream, in pixels (he's about two thirds of it; the rest is hat room)
  sizeInGame: 150,       // the same in the gaming layout (?game=1), where there's a little less room
  most: 10,              // dudes on screen at once; one more sends off whoever has been quiet the longest
  walkSpeed: 36,         // pixels a second
  restSeconds: [9, 26],  // how long he stands around between strolls (shortest, longest)
  hopHeight: 22,
  quietMinutes: 120      // he strolls off after this long without a word from his viewer, and comes back when they chat
};
