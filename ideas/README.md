# Doodle Slots
Status: a test page. It is not on the live overlay, and no Twitch reward exists for it yet.

Test it: https://heyladyk.github.io/stream/ideas/#demo
In OBS, once it's wanted: a Browser Source of its own, https://heyladyk.github.io/stream/ideas/, 1920 x 1080, "Control audio via OBS" ticked, above the overlay in the drawing scene only.

## What it does
- The first spin picks a theme for the flash sheet, then the first drawing. Every spin after that adds one drawing: a thing and a twist.
- A sheet is one big piece, two medium and three small ones (`plan` in ideas-config.js). Extra spins add small ones, up to 12.
- The sheet stays through a refresh and from one stream to the next, until Lady K or a mod types `!theme`.
- It moves only when someone spins. A result stays up 20 seconds, over the game monitor and clear of the drawing and the chat. Between spins a paper slip on the red edge shows the drawing that's up next.

## A monthly spin
First stream of the month: type `!theme`, turn the reward on, and let chat spin until the sheet is full. Then pause the reward. On the streams after that the slip shows the next drawing, and `!drawn` crosses it off. Nothing changes until the next `!theme`.

## Commands, for Lady K and her mods
`!theme` new sheet, random theme · `!theme valentine` new sheet with that theme · `!spin` add a drawing · `!respin 3` replace number 3 (no number: the last one) · `!drawn` cross off the one that's up (`!drawn 3` for number 3) · `!sheet` show the whole sheet · `!sheet off` / `!sheet on`

## Changing the ideas
Everything is in `ideas.txt`, a plain list with notes at the top. Each thing carries its own twists, so every result is one that was written there. The test page says so if a line can't be read.

## The Twitch reward (not made)
Title `Doodle Slots` (the name is `reward` in ideas-config.js). Suggested: 500 points, a 5-minute cooldown, and a limit of 6 per stream so it stops when the sheet is full.
To connect it, call `HLK_IDEAS_API.redeemed({ id, title, name, login })` for each channel point redeem. The same id twice counts once, and other titles are ignored.

## Files
ideas.txt (the ideas) · ideas-config.js (settings) · ideas.js (the machine) · ideas.css (the look) · demo.js (the test page)
