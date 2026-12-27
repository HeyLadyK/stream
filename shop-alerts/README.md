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

## Doodle Request Power-ups from Twitch (once, after the setup above)

A viewer uses the Doodle Request Power-up, the overlay shows the doodle alert and puts what they typed on a sticky
note. Twitch sends it straight to this Worker, with no Streamer.bot.

1. **Twitch:** go to https://dev.twitch.tv/console, choose Log in with Twitch, then Applications > Register Your Application.
   Name: anything, for example Lady K Overlay. OAuth Redirect URLs: the Worker's address with /twitch/done on the end.
   Category: Broadcaster Suite. Client Type: Confidential. Choose Create. (Twitch asks for two-factor sign-in first if
   it isn't on yet.)
2. **Twitch:** choose Manage on the new app. Copy the Client ID. Choose New Secret and copy the Client Secret.
3. **Cloudflare:** the Worker > Settings > Variables and Secrets > Add. Type Secret, name TWITCH_CLIENT_ID, value the
   Client ID. Add again: TWITCH_CLIENT_SECRET with the Client Secret. Choose Deploy.
4. **Browser:** open the Worker's address with `/twitch/connect?key=<your word>` on the end. Twitch asks you to allow
   the app to see your Bits (bits:read). Choose Authorize. The page should say Connected to Twitch.
5. **Twitch:** turn the Doodle Request Power-up on. Try it once yourself: your own use shows on stream too and costs you no Bits.
   Suggested in the Power-up's settings (your call): a 15 minute cooldown and one per viewer per stream.

The Worker's own page then says "Twitch Power-ups: connected". If you ever disconnect the app on Twitch
(Settings > Connections), Power-ups stop; do step 4 again to start them.

## Settings

In config.js, shopAlerts: showMessages false hides every message, maxMessage sets the longest one shown.
Messages lose links and odd characters before they show.

## Tests

`node --test test/*.test.mjs` (Node 22 or newer, nothing to install): signatures, repeats, what's kept, the key,
a dropped connection catching up, and Twitch's messages and sign-in.
