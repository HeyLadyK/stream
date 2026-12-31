# The Doodle Dudes (viewer characters, their own OBS source)

https://heyladyk.github.io/stream/dudes/ puts a little character along the bottom of the stream for each viewer who chats. It's a page of its own, so it isn't on stream until you add it to OBS. Test page with buttons: https://heyladyk.github.io/stream/dudes/#demo. The page for OBS only ever shows what Lady K has drawn. The gray shapes are stand-ins and show on the test page alone; the link at the top there hides them too (`?drawn=1#demo`).

## How it works for viewers

- The first time a follower chats, a plain Doodle Dude walks out with their name over his head. It's free and nobody has to do anything. Chat bots don't get one. Lady K, her mods and subs always have one. Someone who doesn't follow gets theirs the first time they chat after following. The shop-alerts Worker does the check (`followersOnly`); before it's connected for that, or if Twitch doesn't answer, everyone who chats gets one.
- That first time, he stops at the left and a speech bubble says "Redeem Customize my dude to dress me up." for 12 seconds. Once for each viewer, never for someone who has already changed theirs, and only while that reward is on in Twitch, which the Worker also checks.
- **Customize my dude** brings up a pick menu at the left, titled "Customize your dude", with the viewer's name and every body, face and accessory, numbered. They type numbers in chat: `2 5 8`, or `face 2, hat 1`, or the names (`banana, side eye`). `no 8` takes something off, `surprise` picks for them. Nothing needs to be typed with the redeem itself.
- Only the viewer who redeemed can pick. The menu stays up two minutes for the first pick, and each pick gives another minute. Then it closes and he makes his entrance. Typing `done` closes it early, and the menu says so in its own big line: he only changes once the menu closes. More picks count for 15 seconds after it closes, because viewers see the stream a little late. Nothing picked before it closed? Typing numbers in the next three minutes brings the menu back up, and only then do the points go back.
- **The menu for a redeem is big** (`menuBig`): it covers the drawing while someone picks, so it can be read on a phone, and it goes away when they're done. The cells get smaller by themselves as more parts are drawn, and an alert's card stays in front. Anything put in `testOnly` at the top of dudes-config.js counts on the test page only, to try a setting before it goes on the stream.
- Two people redeeming at once share the menu: both names are on it, each with their own picks and their own time (three at most, then the next one waits for a place).
- They can redeem again any time to change one thing; the rest of him stays as it is. If they pick nothing he stays as he is, and with the shop-alerts Worker their points go back.
- **!menu** is free for anyone: the same menu to look at, with the reward's name and cost over it and a line on how to redeem it. It comes up big too (`lookBig`; false puts it small at the side). It's up 45 seconds, then rests 3 minutes. A redeemed menu always comes first, and takes over from it at once.
- **Subs can also pick the crown**, any tier. It's never put on by itself. On anyone else's menu it says it's for subs. It comes off when the sub ends.
- **Shoes** are a pick too, once there are two pairs drawn. Until then they're on no menu and everyone wears the white ones, which is also what anyone keeps until they pick others. The arms are the same on everyone.
- When he first comes out he puts a hand up and waves for three seconds, once (`waveSeconds` in `dudes-config.js`, 0 for no wave). He doesn't do it after a reload.
- On that redeem he shows big at the left, the parts they picked float in one at a time, then he drops to the bottom and walks. Someone who only picks a hat sees the hat float onto the one they have. Redeems take turns, and the spot is left of where the overlay's alerts pop up, so both can show together. Size, spot and speed are under THE BIG ENTRANCE in `dudes-config.js`. A free plain one just walks in.
- Small misspellings work, and ordinary chat isn't taken for a pick.
- **Grow my dude** makes him a size bigger, three times at most.
- **What they say**: when someone chats, a small bubble by their own one shows it for 9 seconds. Commands, menu picks, text typed for a reward, Lady K's own lines and the bot's never show. Emotes are left out and a web address shows as "(link)". It goes at once when the message is deleted or its viewer is timed out or banned. It never covers a doodle note, another bubble or the drawing: with no free spot it isn't shown. Settings: `chat...` in dudes-config.js.
- **FART** (Lady K's own reward, through Streamer.bot like now): the viewer's one stops, gets bigger, bends forward as the overlay plays the sound, and Lady K's cloud puffs out behind (`cloud` in `fart`). Nothing to set up. `fartDudes: true` in ../config.js turns this on (false: the overlay does FART by itself with its face picture, and nothing happens here). With it on, the face picture stops, the sound waits for the bend, and a viewer with nobody on screen gets the sound with their name.
- **A watch streak** (`streak`, on the test page only for now): when a viewer shares in chat that they've watched a few streams in a row, theirs takes off his shoes and bow tie and runs one lap of the whole stream with his arms up and a block of big pixels low on his body, like on TV, the count beside his name. Then he has his own things back. Several take turns, and they wait for the pick menu and a FART. There's nothing under the pixels: it's just his body, and the page makes them from the colors of each body's drawing, so a new body needs nothing extra (`boxers` in a body's `fit` moves or sizes the patch there). `cover: "boxers"` puts a drawing of boxers there instead (`boxers`), and until that's drawn those never show on stream. A leg with a bare foot can go in `foot`; without it he keeps white shoes on.
- **Walking all over** (`roam` in dudes-config.js): now and then one hops up onto the edge of something in the overlay and strolls along it. One leaps at a time and `most` are up there at once. The drawing, the game, the words in the gaming layout's chat window and every open card are cut out of that layer, so nobody can cover them. overlay.js writes where its cards are to `hlk-pops` in the storage both pages share. The places are in `SPOTS` and `WAYS` in dudes.js, in the overlay's own pixels: when something moves in the overlay, move them too.
- **The nap corner**: when a viewer hasn't typed anything for ten minutes, theirs walks to the left corner, sits on the pile and falls asleep, and slow Z's drift up. He wakes the moment they chat or redeem something. Six sleep at most, in three rows, so the pile stays below the drawing and the pick menu; any more keep strolling. Everyone is the usual size and has the same sleeping face while asleep, and names are hidden until they wake. Lady K's own one stays awake. After two hours without a word (`quietMinutes`) he still goes home. Settings: `nap` in dudes-config.js.
- He hops when his viewer chats. At most 12 stay on screen (`most`); an extra one sends off someone asleep first, then a quiet plain one, and that Doodle Dude comes back when his viewer chats.
- **A private backup**: with the shop-alerts Worker's address in the source's address, everyone who has changed theirs is also kept in the Worker's database: name, Twitch number, parts and size, nothing they typed. If OBS comes up empty (a new computer, its browser data cleared) they're all put back by themselves when the page loads. The newest change wins, one viewer at a time, so an empty page or an old copy never replaces anything. No answer from the Worker: the page works as it always has and tries again. Someone who changes their Twitch name keeps theirs, once they've chatted under the old name with this in place. The test page never touches it.
- Doodle Dudes are kept in OBS's browser storage, so on a later stream he comes back the way he was the first time his viewer chats. Plain ones not seen for 60 days are forgotten.

## Parts that aren't drawn yet

`onlyDrawn: true` in `dudes-config.js` leaves out every body, face and accessory with no `file`: it isn't on the pick menu or !menu, `surprise` never picks it, and typing its name does nothing. Someone who picked one earlier shows as the plain one, and keeps the pick for when it's drawn. Naming a drawing's file in the config brings the part back. With no leg in the config they float a little above the taskbar. Nobody naps until the Z is in. Until the sleeping face is drawn, they sleep with the face named in `until` under `nap` (side eye, its eyes half shut), and get their own back when they wake.

## A sub's own shape

A body Lady K draws for one sub, any tier. One line each under `subShapes` in `dudes-config.js`: their Twitch name, the drawing and what the shape is called.

    "their_twitch_name": { file: "art/subs/ghost.png", name: "ghost" },

- It's on that viewer's own pick menu, at the bottom under "Only for you", with the number after all the others. It's never on anyone else's menu or on !menu, `surprise` never gives it, and it does nothing when someone else types its name.
- They pick it like any other part, or Lady K puts it on them with `!dude give @name ghost`.
- When their sub ends he goes back to the plain body the next time they chat, and keeps his face and accessories. If they sub again they can pick it again.
- `face` and `fit` work here as on the other bodies. Give each shape a name no other body has.
- The test page has a gray one for moonbeam_mo.

## Parts that cost more

A Twitch reward has one set price, so each price is its own reward. Under `tiers` in `dudes-config.js` the first one is Customize my dude at 300, and a second one is ready for 1,000 but hidden: it has no name and no parts. Give it a reward name, mark parts with `tier: "special"`, and make the reward (its place in `shop-alerts/src/perks-config.js` has `later: true`; take that off and give it the same name). Its redeem then brings up its own parts, and !menu shows both prices.

## In OBS

Add a **Browser** source to the drawing scene with the address above, width 1920, height 1080. Put it at the **top** of the Sources list, above the overlay. Leave **Shutdown source when not visible** unticked, so a redeem during a break still counts. The gaming scene gets its own source with https://heyladyk.github.io/stream/dudes/?game=1. Both share the same Doodle Dudes.

They stay on a strip above the taskbar: never over the iPad picture or game, the ticker or the chat, and they pass behind doodle notes and the ink bottle's card. They walk in front of the bottle itself, and seldom stop there. Only the big entrance goes above the strip: for a few seconds it covers a bit of the drawing's lower left corner, and in the gaming layout it's on the monitor's edge.

## Hearing the rewards

Reward titles are in `dudes-config.js`. Three ways, any one is enough:
- **The shop-alerts Worker.** Add the same `?shop=<Worker address>&shopkey=<your word>` as the overlay's to this page's address in OBS (`?game=1&shop=...` for the gaming one). Once a redeem has come this way, the page stops counting the other two.
- **Streamer.bot** running with its WebSocket Server on. Nothing else to set up.
- **Chat alone, no Streamer.bot.** Both rewards need "Require Viewer to Enter Text" on, because only those show up in chat (anything typed that isn't a part brings up the menu). Link each one once: type `!dudes link customize` in chat, then redeem that reward yourself. Then `!dudes link grow` and redeem the other.

## For Lady K and her mods in chat

- `!dude` sends out your own, `!dude banana, side eye` dresses him, `!dude grow` makes him bigger
- `!dude give @name banana` and `!dude grow @name` do the same for a viewer
- `!dude menu` brings up the pick menu for you, to try it without a redeem; `!menu` works for you with no wait
- `!dude bye @name` sends one home for the day
- `!dudes off` and `!dudes on` clear and bring back everyone
- `!streaker off` and `!streaker on` stop the watch streak laps and bring them back (it stays off until you turn it on again)

Viewers can't use these, apart from !menu.

## Drawings

`template.png` is a sheet of guide lines to draw over. One part per PNG, all from the same square canvas with a see-through background: a body with no face on it, a face, the one arm with its hand, the one leg with its shoe, or an accessory. The first set is 12 drawings, in this order: three bodies, three faces, the arm, the leg, a top hat, a bow tie, a crown for subs and glasses. After those come the sleeping face (eyes shut, drawn like the other faces) and one floating Z, which go in `nap`, and an optional cloud for `fart`. The page draws the arm and leg twice, attaches them to the edge of whatever body he has, and swings them to walk. Put small copies (600 px is plenty) in `dudes/art/` and name them under `parts` and `gear` in `dudes-config.js`. To add a part, add a line there.

Lady K's drawings are in `art/`, as small copies 600 pixels wide. In so far: a body, `sun.png` (`sun`, which the free one wears), the three faces, `sad.png` (`sad` in the menu), `side-eye.png` (`side eye`) and `aww.png` (`aww`, which the free one wears). The sad and side eye eyelids are see-through on purpose, so they take the color of the body. A face drawn to fill the canvas gets shrunk into the FACE box for its copy, about 430 to 660 of the 2000 wide, with its eyes centered near 1000, 930 where glasses go. The lines stay as drawn. `arm.png` is her arm and glove, shared by everyone: she drew it straight up, and the copy is turned to hang from the SHOULDER dot, 50 degrees below level, at 0.38 of its size.

A body that isn't drawn on the guide lines gets a `face` (right, down, size) to put faces in the middle of it, and a `fit` when its edge is bumpy, like the sun's rays: `left` and `right` are where the arms join, `gap` is how far each leg is from the middle, `dy` moves the whole body, `neck` (right, down, size) is where a bow tie sits, under every face. Her bow ties are at 0.4 of their size, middle of the knot at 1000, 1280.

A new pair of shoes is a whole leg with its shoe on, drawn over a copy of the leg so it sits in the same place. Give it the same turn and size as `leg.png`, then one line under `legs` in `dudes-config.js`. Everyone has the white ones until they pick others, and "red" alone in chat means the red shoes. The menu shows only the shoe. New shades (`slot: "eyes"`) and bow ties (`slot: "neck"`) are one line each under `gear`; he wears one of each kind at a time.

`leg.png` is her leg and white shoe: turned 4 degrees so the sole is flat, at 0.27 of its size, with the sole on the FEET line and the top hidden behind the body. The page measures the bottom of the shoe and lifts a swinging leg as much as it needs, so a toe never dips into the taskbar. The plain black top runs on a little further up behind the body than in the drawing, so it stays hidden whichever way he walks. A new pair of shoes needs the same.

`closer` in `dudes-config.js` tucks part of the black arms and legs in behind the body, so the hands and shoes sit close to it (0 is all of it out). A body can have its own `arms` and `legs` in its `fit`. The arm he waves with comes all the way out.

Names are dark on cream in Atkinson Hyperlegible, 28 pixels high, so they can be read on a phone. When Doodle Dudes stand close, a name slides a little to the side, or goes up over the one beside it with a thin post down to its own Doodle Dude, so names stay off the faces and each other when there's room (`labels` in `dudes.js`). A long name gets a little smaller and stays on one line. If the size in `index.html` changes, `TAG`, `TAGBIG` and `TAGLOUD` in `dudes.js` change with it.

The cream edge (`edge` in `dudes-config.js`) keeps the black arms, legs and outlines clear of the black wall. When the page loads, each drawing gets a cream copy that's a little fatter. Every Doodle Dude has those copies behind him, moving exactly as he does, so the edge goes around the whole of him with no lines where the parts meet. New drawings get theirs by themselves. The files in `art/` stay as drawn. The cloud and the Z have none.

Turning around: the body, the face and what he wears stay as drawn. Only the legs and shoes turn to point the way he walks, one foot after the other, in `turnSeconds`. `flip: true` in `dudes-config.js` mirrors all of him at once instead.
