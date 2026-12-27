/* What each sub tier gets, and the chat bot's answers about it. Plain settings: change a line, push, and Cloudflare updates itself. */
export const PERKS = {
  // The channel point rewards this app makes when Lady K presses the button on /perks. Made switched off.
  // They have to be made here and not by hand in Twitch: only the app that made a reward can give its points back.
  // text: true makes the viewer type something with the redeem. After a change here, press "Update the rewards" on /perks: it
  // changes the wording and the text box on the ones already made, and never the cost, or whether they're on.
  // menu: true: the Doodle Dudes page brings up its pick menu, and the points go back if nothing gets picked (POST /used).
  // hold: true: waits a moment in the request queue, so its points can go back too (to someone who doesn't follow).
  // later: true: not made and not shown on /perks yet.
  rewards: {
    customize: { title: "Customize my dude", cost: 300, prompt: "A menu pops up on stream with your name on it. Type the numbers you want in chat. Type !menu first to see what there is. Pick nothing and your points come back.", text: false, menu: true },
    grow: { title: "Grow my dude", cost: 500, prompt: "Your Doodle Dude gets one size bigger, up to three times.", text: false, hold: true },
    subCustomize: { title: "Customize my dude (subs)", cost: 1, prompt: "Free for subs. The point comes back. A menu pops up on stream with your name on it. Type the numbers you want in chat. The crown is one of them.", text: false, perk: true },
    subDoodle: { title: "Free doodle (Tier 2 and 3)", cost: 1, prompt: "Tier 2: one a month. Tier 3: one a stream. Taken while there's room, three a stream. The point comes back. Name one thing and one color.", text: true, perk: true },
    customizeSpecial: { title: "", cost: 1000, prompt: "A menu pops up on stream with your name on it. Type the numbers you want in chat. Type !menu first to see what there is. Pick nothing and your points come back.", text: false, menu: true, later: true }   // waits for a name and Lady K's drawings. Its title has to match tiers in dudes/dudes-config.js
  },
  doodlePowerUp: "Doodle Request",   // the overlay shows a free doodle the same way as this Power-up
  maxFreeDoodles: 3,                 // free doodles taken per stream, everyone together. 0 = no limit
  dudesForFollowers: true,           // Doodle Dude rewards are for followers, subs, mods and Lady K. Anyone else gets the points back
  timezone: "America/Los_Angeles",   // a new month starts at midnight here

  // The chat bot's answer to !perks. What it posts by itself is in bot-messages.js.
  answerSeconds: 30,      // !perks is answered at most this often
  perksLine: "Sub perks. Tier 1: a gold crown you can pick for your Doodle Dude, free dude changes, 10% off the shop. Tier 2: the same, and one free doodle a month. Tier 3: the same as Tier 1, and one free doodle every stream. Free doodles are taken while there's room, three a stream. The free ones are in the channel points menu.",
  say: {
    noPick: "Nothing was picked, so your points are back. Redeem it again any time.",
    notFollower: "Doodle Dudes are for followers. Your points are back. Follow the channel and say hi in chat to get yours.",
    notSub: "That one is for subs. Your point is back.",
    tierOnly: "The free doodle is for Tier 2 and Tier 3 subs. Your point is back.",
    usedMonth: "You already used this month's free doodle. Your point is back.",
    usedStream: "You already used this stream's free doodle. Your point is back.",
    notLive: "Free doodles are for when the stream is live. Your point is back.",
    full: "Free doodles are full for this stream. Your point is back, and this one doesn't count as used.",
    trouble: "I couldn't check your sub with Twitch. Your point is back, please try again in a minute."
  }
};
