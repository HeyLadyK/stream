/* Doodle Slots, Lady K's drawing idea machine: every setting. The ideas themselves are in ideas.txt. The Twitch channel comes from
   ../config.js. Refresh the source in OBS after a change. */
window.HLK_IDEAS = {
  // ---------- TWITCH REWARD ----------
  // The reward's title in Twitch (capitals, spaces and punctuation don't matter). One reward does it all: the first spin on
  // an empty sheet picks the theme and then a drawing, every spin after that adds a drawing.
  reward: "Doodle Slots",

  // ---------- THE SHEET ----------
  // What a flash sheet is made of, in the order the machine deals it. After these, extra spins add small ones up to "most".
  plan: ["big", "medium", "medium", "small", "small", "small"],
  most: 12,
  // A sheet stays until Lady K or a mod types !theme, through refreshes and from stream to stream. That suits a monthly spin:
  // !theme and the spins on the first stream of the month, then !drawn as each one is finished on the streams after it.

  // ---------- SPEEDS (seconds) ----------
  spinSeconds: 4.5,        // how long the words roll
  holdSeconds: 20,         // how long a result stays up
  busyHoldSeconds: 11,     // the same when another spin is waiting
  inOutSeconds: 1.2,

  // ---------- SOUND ----------
  volume: 0.05,            // 0 is silent. 0.05 sits under the music, like the alerts

  // ---------- BETWEEN SPINS ----------
  slip: true,              // the little paper slip with the drawing that's up next; false shows nothing between spins

  // ---------- WHERE THINGS GO (pixels on the 1920 x 1080 stream) ----------
  machine: { x: 1066, y: 470, w: 486 },   // over the game monitor, right of the drawing
  slipAt: { x: 1064, y: 300, w: 152 }     // on the red edge, right of the drawing
};
