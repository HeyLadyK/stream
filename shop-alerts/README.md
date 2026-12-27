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

## Settings

In config.js, shopAlerts: showMessages false hides every message, maxMessage sets the longest one shown.
Messages lose links and odd characters before they show.

## Tests

`node --test test/*.test.mjs` (Node 22 or newer, nothing to install): signatures, repeats, what's kept, the key,
and a dropped connection catching up.
