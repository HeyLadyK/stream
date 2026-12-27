# The Doodle Dudes (viewer characters, their own OBS source)

https://heyladyk.github.io/stream/dudes/ puts a little character along the bottom of the stream for each viewer who chats. It's a page of its own, so it isn't on stream until you add it to OBS. Test page with buttons: https://heyladyk.github.io/stream/dudes/#demo. The gray shapes are stand-ins until Lady K's drawings are in.

## How it works for viewers

- The first time someone chats, a plain Doodle Dude walks out with their name over his head. It's free and nobody has to do anything. Chat bots don't get one.
- **Customize my dude**: the viewer types the parts they want, like `banana, grumpy`. Anything they haven't picked yet is filled in at random, and parts they picked before stay. `surprise` changes everything. Extras go on the same way (`top hat`) and come off with `no top hat`.
- Small misspellings work. Words it doesn't know are skipped, and if nothing in the text matches, he gets a surprise part so the points aren't wasted.
- **Grow my dude** makes him a size bigger, three times at most.
- He hops when his viewer chats. At most 12 stay on screen (`most`); an extra one sends off a quiet plain one first, and that Doodle Dude comes back when his viewer chats.
- Doodle Dudes are kept in OBS's browser storage, so on a later stream he comes back the way he was the first time his viewer chats. Plain ones not seen for 60 days are forgotten.

## In OBS

Add a **Browser** source to the drawing scene with the address above, width 1920, height 1080. Put it at the **top** of the Sources list, above the overlay. Leave **Shutdown source when not visible** unticked, so a redeem during a break still counts. The gaming scene gets its own source with https://heyladyk.github.io/stream/dudes/?game=1. Both share the same Doodle Dudes.

They stay on a strip above the taskbar: never over the iPad picture or game, the ticker or the chat, and they pass behind doodle notes.

## Hearing the rewards

Reward titles are in `dudes-config.js`. Two ways, either is enough:
- **Streamer.bot** running with its WebSocket Server on. Nothing else to set up.
- **Chat alone, no Streamer.bot.** Both rewards need "Require Viewer to Enter Text" on, because only those show up in chat. Link each one once: type `!dudes link customize` in chat, then redeem that reward yourself. Then `!dudes link grow` and redeem the other.

## For Lady K and her mods in chat

- `!dude` sends out your own, `!dude banana, grumpy` dresses him, `!dude grow` makes him bigger
- `!dude give @name banana` and `!dude grow @name` do the same for a viewer
- `!dude bye @name` sends one home for the day
- `!dudes off` and `!dudes on` clear and bring back everyone

Viewers can't use these.

## Drawings

`template.png` is a sheet of guide lines to draw over. One part per PNG, all from the same square canvas with a see-through background: a body, a face, one arm with its hand, one leg with its shoe, or an extra. The page draws the arm and leg twice, attaches them to the edge of whatever body he has, and swings them to walk. Put small copies (600 px is plenty) in `dudes/art/` and name them under `parts` and `gear` in `dudes-config.js`. To add a part, add a line there.
