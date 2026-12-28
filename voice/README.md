# Voice buttons

Lady K's own recorded lines, played on stream with a press while the mic is off.

- **Test page:** https://heyladyk.github.io/stream/voice/ (tunes stand in for the recordings; nothing reaches the stream)
- **On the phone:** big buttons and Stop. One line plays at a time. A press during a line waits its turn, and a newer press
  takes the waiting place. The music dips under a line and comes back after it.
- **On the PC:** the same page, with the number keys for the buttons and 0 to stop. The page has to be the window in front.

## Setup (once, after the buttons are switched on; for now only the test page works)

1. The overlay's address in OBS already ends with `&shop=` and `&shopkey=` (shop-alerts/README.md). Nothing to add in OBS.
2. In a browser on the PC, open the Worker's address with `/voice?key=<your word>` on the end.
3. Point the phone's camera at the square code there and open the link. Share > Add to Home Screen keeps it handy.

The link holds a key of its own that can only press these buttons. It can't read alerts, open /perks or touch Twitch, and
it is never in these files. Without it the page is only the test page, so a viewer who finds it can't play anything on
stream. To cancel a link, change OVERLAY_KEY in Cloudflare and in the OBS addresses.

## Recordings

`lines.js` lists the buttons. `clips` holds the recordings in `clips/`, all set to -16 LUFS. With more than one, a
different one plays each time. A line with no clips has no button and can't play on stream.
How loud they are and how far the music dips: config.js, voiceLines.

## How it works

The phone sends a press to the shop-alerts Worker (src/voice.js). The overlay asks for presses once a second, only while
the buttons page is open. A press that is more than 12 seconds old is dropped, so nothing plays late.
