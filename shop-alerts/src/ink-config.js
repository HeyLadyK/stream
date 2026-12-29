/* The ink bottle: every number in one place. Change one here, and it counts from the next drop on.
   While live, Lady K or a mod can type !bottle off (the old chat bar comes back) and !bottle on,
   or !bottle bits off and !bottle bits on. Those win over the two switches below until changed again. */
export const INK = {
  on: true,             // the whole bottle. false: nothing is counted or kept, and the old chat bar shows
  bits: true,           // Bits on their own switch. false: they add no drops and no entries, and make no splash
  size: 40,             // drops in a full bottle

  drops: {
    chat: 1,            // the first chat message of a stream, once per person per stream
    sub: 2,             // each sub, new or renewed, and each gifted one
    per100Bits: 1       // each full 100 Bits one person gives in a stream, added up
  },

  // Entries in the drawing. Everyone who joins in during a stream gets the same: one entry for that stream, whether they
  // chatted, subbed, gifted or gave Bits. Another stream is another entry, up to the cap. Extra Bits and subs add drops only.
  // Keep it that way: paying for better odds can make a giveaway a lottery (see ink-bottle/README.md).
  entries: {
    perStream: 1,
    cap: 5              // the most one person can have in one bottle. Drops have no cap
  },

  prizes: { sticker: "one sticker", doodle: "a live doodle" },
  stickersPerMonth: 1,  // the rest of the month's bottles win the live doodle
  keepDays: 14,         // names of a drawn bottle are cleared after this many days, or as soon as someone types !claimed

  sameStreamMinutes: 30,   // back on air within this: the same stream
  skip: ["nightbot", "streamelements", "streamlabs", "moobot", "fossabot", "wizebot", "soundalerts", "sery_bot", "kofistreambot",
    "botrixoficial", "streamerbot", "commanderroot", "pokemoncommunitygame", "blerp", "own3d", "frostytoolsdotcom"]
};
