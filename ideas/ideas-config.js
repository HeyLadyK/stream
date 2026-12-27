/* Doodle Slots, Lady K's drawing idea machine: every setting. The ideas themselves are in ideas.txt. The Twitch channel comes from
   ../config.js. Refresh the source in OBS after a change. */
window.HLK_IDEAS = {
  // ---------- WHO SPINS ----------
  // "free": Lady K types !theme, and the first people to chat that stream each get one free spin. No points, no reward.
  // "points": a channel point reward does it instead (the reward setting below). Off for now.
  mode: "free",
  freeSpins: 6,            // how many people get one. The sheet is full after this many and stops by itself; !spin fills any left over
  // Accounts that never get a spin: chat bots. Lady K's own account is always skipped. Add the stream's own bot here once it has a name.
  skip: ["nightbot", "streamelements", "streamlabs", "moobot", "fossabot", "wizebot", "soundalerts", "sery_bot", "kofistreambot",
    "botrixoficial", "streamerbot", "commanderroot", "pokemoncommunitygame", "blerp", "own3d", "frostytoolsdotcom"],
  streamHours: 8,          // a sheet takes free spins for this long after !theme at most, and a hello older than this doesn't count

  // Only for the points mode: the reward's title in Twitch (capitals, spaces and punctuation don't matter).
  reward: "Doodle Slots",

  // ---------- THE SHEET ----------
  // What a flash sheet is made of, in the order the machine deals it. In the points mode, extra spins add small ones up to "most".
  plan: ["big", "medium", "medium", "small", "small", "small"],
  most: 12,
  // A sheet stays until Lady K or a mod types !theme, through refreshes and from stream to stream. That suits a monthly spin:
  // !theme and the spins whenever Lady K starts a round (she announces it in Discord), then !drawn as each one is finished on the streams after it.

  // ---------- SPEEDS (seconds) ----------
  spinSeconds: 4.5,        // how long the words roll
  holdSeconds: 20,         // how long a result stays up
  busyHoldSeconds: 14,     // the same when another spin is waiting
  inOutSeconds: 1.2,

  // ---------- SOUND ----------
  volume: 0.05,            // 0 is silent. 0.05 sits under the music, like the alerts

  // ---------- BETWEEN SPINS ----------
  slip: true,              // the little paper slip with the drawing that's up next; false shows nothing between spins

  // ---------- WHERE THINGS GO (pixels on the 1920 x 1080 stream) ----------
  machine: { x: 1066, y: 470, w: 486 },   // over the game monitor, right of the drawing
  slipAt: { x: 1064, y: 300, w: 152 }     // on the red edge, right of the drawing
};
