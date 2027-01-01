# Lady K shop alerts

A New tip or New order card on stream when someone tips or buys from the Lady K shop on Fourthwall.
Fourthwall sends each tip and order to this small Cloudflare Worker (free plan). The Worker checks Fourthwall's
signature, drops repeats, keeps only the name the person chose, their message, the tip amount or what they bought,
and the overlay asks it for new ones every 5 seconds. Emails, addresses, last names and order totals are never kept.

## Setup (once)

1. **Fourthwall:** Settings > For developers. Copy the secret token and keep that tab open.
2. **Cloudflare:** open https://deploy.workers.cloudflare.com/?url=https://github.com/HeyLadyK/stream/tree/main/shop-alerts
   and sign in. Paste the token as FOURTHWALL_SECRET, make up a long word for OVERLAY_KEY, then Deploy.
   Copy the Worker's address when it's done (it ends in workers.dev).
3. **Fourthwall:** Settings > For developers > Webhooks > Create webhook. Address: the Worker's address with
   /fourthwall on the end. Events: Donation and Order placed. Save, then Send test notification.
4. **OBS:** on each overlay browser source, add this to the end of its address:
   `&shop=<the Worker's address>&shopkey=<your word>` (use `?` instead of the first `&` if the address has no `?` yet).

The test from step 3 shows a card that says "Test from Fourthwall". The Worker's own page (its address on its own)
says whether both secrets are set. The word and the token stay in Cloudflare and OBS: never put them in these files.

## Twitch: Doodle Request, channel point rewards, sub perks and the bot (once, after the setup above)

Twitch sends the Doodle Request Power-up and channel point rewards straight to this Worker, with no Streamer.bot. The
overlay shows a doodle alert and puts the viewer's words on a sticky note; the Doodle Dudes page uses the rewards. Customize
my dude brings up a pick menu on stream, and the viewer types numbers from it in chat. If they pick nothing, their points
go back. Sub perks: subs change their Doodle Dude for free and can pick a gold crown, Tier 2 gets one free doodle a calendar month, Tier 3 one a stream
(three free doodles a stream in all), and the point comes back. The bot posts from your own account, and every message it
writes starts with [Bot] so people know you didn't type it. It answers !perks and, only once you turn it on, posts one
message about every 15 minutes while you're live, taking turns. When nobody has chatted since its last one, it still posts, but only once an hour. /perks shows what its last look found (every 5 minutes) and when its last message went out.
Nothing posts in chat and no reward is made until you press its button in steps 6 and 7.

1. **Twitch:** go to https://dev.twitch.tv/console, choose Log in with Twitch, then Applications > Register Your Application.
   Name: anything, for example Lady K Overlay. OAuth Redirect URLs: the Worker's address with /twitch/done on the end.
   Category: Broadcaster Suite. Client Type: Confidential. Choose Create. (Twitch asks for two-factor sign-in first if
   it isn't on yet.)
2. **Twitch:** choose Manage on the new app. Copy the Client ID. Choose New Secret and copy the Client Secret.
3. **Cloudflare:** the Worker > Settings > Variables and Secrets > Add. Type Secret, name TWITCH_CLIENT_ID, value the
   Client ID. Add again: TWITCH_CLIENT_SECRET with the Client Secret. Choose Deploy.
   Add every setting as a Secret, not Text. If one ever goes missing, /health and the /perks page name it.
4. **Browser, signed in to Twitch as you:** open the Worker's address with `/twitch/connect?key=<your word>` on the end.
   The page says what each permission is for. Choose Continue to Twitch, then Authorize. Twitch lists eight lines: Bits,
   channel point rewards, subscriptions, letting a chat bot in, three about chat (the bot using your account there,
   reading it and posting in it), and reading followers, because Doodle Dudes are for followers. The page should say
   Connected to Twitch, with Doodle Request, channel point rewards and chat all "coming to this Worker".
   Connected before the followers line was there? Do this step once more. Until you do, everything works as before and
   everyone who chats gets a Doodle Dude. The /perks page says which it is.
5. **OBS:** add the same `&shop=<the Worker's address>&shopkey=<your word>` to the end of the Doodle Dudes source's address.
6. **Browser, as you:** open the Worker's address with `/perks?key=<your word>` on the end. Press Make these rewards on
   Twitch, switched off. Don't make them by hand in Twitch: only the app that made a reward can give its points back.
   Then type !perks in your chat to try the bot: the answer comes from your account, starting with [Bot]. When you're
   happy, press Turn the sub perks on.
   Made them before the pick menu came? Press Update the rewards (wording and text box only) once: Customize my dude and
   the subs' one stop asking for text, and Grow my dude can give points back too. The cost, and whether they're on, stay as they are.
7. **Same page:** read the bot's messages. Each has its own button, and Tips and Doodle Slots start off. When you're happy
   with them, press Turn the bot's messages on.
8. **Twitch:** turn the Doodle Request Power-up on and try it once yourself: your own use shows on stream and costs you no
   Bits. Suggested in the Power-up's settings (your call): a 15 minute cooldown and one per viewer per stream.

Kept in the database: your Twitch sign-in, encrypted, and a scrambled viewer number for each free doodle used. To stop
everything: Twitch > Settings > Connections > the app > Disconnect. Do step 4 again to start.
The bot's messages and how often it posts are in `src/bot-messages.js`; perk wording, costs and limits in `src/perks-config.js`.

## The ink bottle

`src/ink.js` counts drops and entries and picks the winner; the numbers are in `src/ink-config.js`. It hears chat and Bits
from the chat messages the bot already gets, and signs up for subs by itself with the same permissions, so there is nothing
to press. The Worker's own page says "Hears subs: yes" once Twitch has agreed. More in ../ink-bottle/README.md.

## The Doodle Dudes' backup

`src/dude-backup.js` keeps a private copy of every Doodle Dude that a viewer has changed, for when OBS loses its own. The Dudes page
sends and fetches it by itself with the overlay key; there is nothing to set up. The Worker's own page says how many there are.

## Settings

In config.js, shopAlerts: showMessages false hides every message, maxMessage sets the longest one shown.
Messages lose links and odd characters before they show.

## Tests

`node --test test/*.test.mjs` (Node 22 or newer, nothing to install): signatures, repeats, what's kept, the key,
a dropped connection catching up, and Twitch's messages and sign-in.

## The NEW! frame on the overlay (optional)

The overlay's right-hand art frame can show the shop's NEW! collection. It needs one more setting:

1. **Fourthwall:** Settings > For developers. Under Storefront API choose Create token, then copy it.
2. **Cloudflare:** Workers & Pages > lady-k-shop-alerts > Settings > Variables and Secrets > Add. Type Secret,
   name FOURTHWALL_STOREFRONT_TOKEN, value the token. Choose Deploy.
3. The Worker's front page then says "Shop NEW! frame: token set". After the overlay's next look (within 30 minutes,
   or at once after a refresh in OBS) it shows how many products it read.

Never paste the token anywhere else. Without it the frame keeps Lady K's art.

