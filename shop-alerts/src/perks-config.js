/* What each sub tier gets, and the chat bot's answers about it. Plain settings: change a line, push, and Cloudflare updates itself. */
export const PERKS = {
  // The channel point rewards this app makes when Lady K presses the button on /perks. Made switched off.
  // They have to be made here and not by hand in Twitch: only the app that made a reward can give its points back.
  rewards: {
    customize: { title: "Customize my dude", cost: 300, prompt: "Type the body, face and accessories you want, like: banana, grumpy, bow tie. Type surprise for random ones.", text: true },
    grow: { title: "Grow my dude", cost: 500, prompt: "Your Doodle Dude gets one size bigger, up to three times.", text: false },
    subCustomize: { title: "Customize my dude (subs)", cost: 1, prompt: "Free for subs. The point comes back. Type the body, face and accessories you want, like: banana, crown.", text: true, perk: true },
    subDoodle: { title: "Free doodle (Tier 2 and 3)", cost: 1, prompt: "Tier 2: one a month. Tier 3: one a stream. Taken while there's room, three a stream. The point comes back. Name one thing and one color.", text: true, perk: true }
  },
  doodlePowerUp: "Doodle Request",   // the overlay shows a free doodle the same way as this Power-up
  maxFreeDoodles: 3,                 // free doodles taken per stream, everyone together. 0 = no limit
  timezone: "America/Los_Angeles",   // a new month starts at midnight here

  // The chat bot's answer to !perks. What it posts by itself is in bot-messages.js.
  answerSeconds: 30,      // !perks is answered at most this often
  perksLine: "Sub perks. Tier 1: a gold crown you can pick for your Doodle Dude, free dude changes, 10% off the shop. Tier 2: the same, and one free doodle a month. Tier 3: the same as Tier 1, and one free doodle every stream. Free doodles are taken while there's room, three a stream. The free ones are in the channel points menu.",
  say: {
    notSub: "That one is for subs. Your point is back.",
    tierOnly: "The free doodle is for Tier 2 and Tier 3 subs. Your point is back.",
    usedMonth: "You already used this month's free doodle. Your point is back.",
    usedStream: "You already used this stream's free doodle. Your point is back.",
    notLive: "Free doodles are for when the stream is live. Your point is back.",
    full: "Free doodles are full for this stream. Your point is back, and this one doesn't count as used.",
    trouble: "I couldn't check your sub with Twitch. Your point is back, please try again in a minute."
  }
};
