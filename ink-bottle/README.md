# The ink bottle

Chat fills an ink bottle a drop at a time. When it's full it waits until Lady K picks a winner. It takes the place of the Atomic Chat Reactor bar.

## How it works
- First chat message of a stream: 1 drop, once per person per stream.
- Bits: 1 drop for each full 100 a person gives in a stream, added up, and a small splash for every cheer. Power-ups paid with Bits count too.
- Subs: 2 drops each, new, renewed or gifted.
- 40 drops fill it. The count carries over between streams. What goes over the top isn't carried into the next bottle.
- **The drawing:** everyone who joins in during a stream gets one entry for that stream, whether they chat, sub, gift or give Bits. Another stream adds another, up to five a bottle. At five, their chat, Bits and subs still add drops.
- The person who gives a sub is entered, not the person who gets it. They're in as soon as they chat. A hidden gift or cheer adds drops and no entry.
- Prize: one sticker for the first bottle won in a month, a live doodle for the rest of that month.
- Lady K, her [Bot] lines, other bots, `!` commands and pick menu numbers never count. Nothing counts while the stream is off.

## Commands (Lady K and her mods)
| Type | What it does |
|---|---|
| `!pickwinner` | Picks from a full bottle. A few names go by, then the winner's card stays for 20 seconds. Before it's full it only says how full it is |
| `!repick` | Someone else wins the same prize, if the winner can't take it or doesn't claim it |
| `!claimed` | The prize is dealt with: that bottle's names are cleared |
| `!bottle` | How full it is and how many people are in |
| `!bottle off`, `!bottle on` | The whole bottle. Off brings the old bar back and stops counting |
| `!bottle bits off`, `!bottle bits on` | Only the Bits part |

## Changing things
- Numbers, prizes, the monthly sticker limit, bots to skip: `shop-alerts/src/ink-config.js`.
- Looks, speeds and wording: `inkBottle` in `config.js`.
- **Lady K's drawing:** a see-through PNG of the empty bottle, with thick closed lines and the inside of the glass left clear, trimmed to its edges and about 700 pixels tall. Put it in this folder and set `art: "ink-bottle/bottle.png"`. The ink finds the inside of the glass by itself and stays behind the lines. An ink splash is optional: `splashArt`. Until then both are stand-ins.

## Why paying adds no entries
A drawing where paying gives better odds than joining in for free can count as a lottery in California, and Twitch doesn't allow Bits to be swapped for physical things or used as a bet. So Bits and subs fill the bottle faster and nothing more. Keep `entries` the same for everyone. Twitch's own line has to show beside the giveaway: it is on the winner's card and in the line along the bottom (`twitchLine`), word for word.

## What is kept
Twitch number, name, drops and entries for the people in the current bottle, in the shop-alerts database. A bottle's names are cleared at `!claimed`, at the next pick, or 14 days after the pick. The overlay is only ever told the count, the winner and five names to show going by.

## Trying it
`index.html#demo` has a row of ink bottle buttons with made-up viewers. Add `?game=1` for the gaming layout.
