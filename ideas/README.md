# Doodle Slots
Status: a test page. It is not on the live overlay, and no Twitch reward exists for it yet.

Test it: https://heyladyk.github.io/stream/ideas/#demo
In OBS, once it's wanted: a Browser Source of its own, https://heyladyk.github.io/stream/ideas/, 1920 x 1080, "Control audio via OBS" ticked, above the overlay in the drawing scene only.

## What it does
- Lady K types `!theme` (random) or `!theme valentine` (that one) to open a flash sheet. Before the first one, nothing shows.
- The first six different people to say something in chat each get one free spin, in the order they came. Anyone who chatted earlier in that stream counts. No points and no Twitch reward.
- Each spin lands on one thing to draw and a one or two word twist, with the viewer's name under it. They come up one at a time, about 20 seconds each.
- After six the sheet is full and it stops by itself: one big piece, two medium, three small. If fewer people come, `!spin` fills a spot.
- The sheet stays through refreshes and from stream to stream, until the next `!theme`. A paper slip on the red edge shows the drawing that's up next, and `!drawn` crosses it off.
- Lady K's own account and the chat bots in `skip` (ideas-config.js) never get a spin. The stream's own bot goes on that list once it has a name.

## How it knows who came first
- The page reads chat while OBS has it loaded, and saves the list of who has chatted, who was given a spin and whose drawing hasn't landed yet. After a refresh it carries on, so nobody gets a second spin and nobody waiting loses theirs. It can't see what was said while it wasn't loaded, so leave "Shutdown source when not visible" unticked.
- A stream starts when OBS goes live after more than 30 minutes off air (the credits use the same rule). The list starts empty then, and spots left from an earlier stream close. Chat while OBS is off air doesn't count.
- In a browser tab there's no OBS to ask, so a hello counts for 8 hours (`streamHours`).

## A monthly spin
First stream of the month: `!theme`, and the first six people fill the sheet. On the streams after that nothing spins, the slip shows the next drawing, and `!drawn` crosses it off.

## Commands, for Lady K and her mods
`!theme` new sheet, random theme · `!theme valentine` new sheet with that theme · `!spin` fill a spot nobody took (`!spin 3` for three) · `!respin 3` replace number 3 (no number: the last one) · `!drawn` cross off the one that's up (`!drawn 3` for number 3) · `!sheet` show the whole sheet · `!sheet off` / `!sheet on`

## Changing the ideas
Everything is in `ideas.txt`, a plain list with notes at the top. Each thing carries its own twists of one or two words, so every result is one that was written there. The test page says so if a line can't be read.

## The points version (off)
Set `mode: "points"` in ideas-config.js and a channel point reward called `Doodle Slots` (the `reward` setting) does the spinning instead. The first redeem picks a theme too, and extra spins add small drawings up to 12. No such reward has been made.
To connect it, call `HLK_IDEAS_API.redeemed({ id, title, name, login })` for each channel point redeem. The same id twice counts once, and other titles are ignored.

## Files
ideas.txt (the ideas) · ideas-config.js (settings) · ideas.js (the machine) · ideas.css (the look) · demo.js (the test page)
