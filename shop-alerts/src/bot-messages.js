/* What the chat bot says while Lady K is live, one message at a time, taking turns in this order.
   Change the words here, push, and Cloudflare updates itself. on: how a message starts out. The buttons on /perks win over it.
   Nothing is posted until she presses "Turn the bot's messages on" on /perks. */
export const BOT = {
  everyMinutes: 15,       // one message this often while she's live (Cloudflare looks every 5 minutes)
  firstAfterMinutes: 10,  // not in the first minutes of a stream
  messages: [
    { id: "socials", name: "Socials", on: true, text: "Lady K posts finished doodles on Instagram: instagram.com/ladyk_art" },
    { id: "shop", name: "Shop", on: true, text: "Stickers and shirts with Lady K's drawings are in the shop. https://heyladyk-shop.fourthwall.com" },
    // tips: turn it on once tips show up on her stream (the overlay's tip alerts are set in OBS)
    { id: "tips", name: "Tips", on: false, text: "Want to leave a tip? It shows up on stream. https://heyladyk-shop.fourthwall.com/pages/tip" },
    // subs: the second line takes over by itself once the sub perks are on
    { id: "subs", name: "Subs", on: true, text: "Subs get 10% off the shop. Log in with Twitch at checkout.", withPerks: "Subs get 10% off the shop. Type !perks for the rest." },
    // slots: turn it on once Doodle Slots is on stream. Lady K starts a round whenever she likes and announces it in Discord
    { id: "slots", name: "Doodle Slots", on: false, text: "Doodle Slots picks what Lady K draws for the next flash sheet. The next round gets announced in Discord. https://discord.gg/vqSJejA6Kb" },
    // dudes: turn it on once the Doodle Dude rewards are on
    { id: "dudes", name: "Doodle Dudes", on: false, text: "Followers get a Doodle Dude at the bottom of the stream when they chat. Redeem Customize my dude to change him. Type !menu to see the choices." }
  ]
};
