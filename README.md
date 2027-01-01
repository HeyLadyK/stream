# HeyLadyK overlay: setup

**Online:** the overlay is at https://heyladyk.github.io/stream/ (paste that into an OBS Browser source, 1920 × 1080) and the demo with every button is at https://heyladyk.github.io/stream/#demo. Updates go live a minute or two after they reach this repo; refresh the source in OBS to see them.

## 1. What OBS points at
The simplest is the web link, https://heyladyk.github.io/stream/ (everything, the Do It, Lady! clip included, now lives online). The small stream file from the zip, `heyladyk-stream.html`, still works too if you've already set it up: it shows the same overlay.

## 2. Add it to OBS
1. In your drawing scene, add a **Browser** source and name it "HeyLadyK overlay".
2. In **URL** paste https://heyladyk.github.io/stream/ (or tick **Local file** and pick `heyladyk-stream.html` if you use the stream file).
3. Width **1920**, height **1080**. Tick **Control audio via OBS**.
4. Drag it **above** your iPad mirror source in the Sources list.
5. Put the iPad capture under it at x 200, y 223, size 844 × 594, so it shows through the Etch A Sketch's screen. The numbers are in `config.js` under `deskHole`.
6. The look is set in `config.js` under `look`. `"black"` (the default, Ink Black) is an ink black wall with small gray and red marks, the same rusty red and cream window bars and the ads from Gold Paint. `"paint"` (Gold Paint) is a gold and olive painted wall with rusty red and cream window bars and Lady K's own ads in those colors. `"afterdark"` is the dark wall drawn for Lady K in colors from Mondo 2000 issue 14 (1995). The Starting Soon, Be Right Back and credits screens follow whichever is set. `"paper"` brings back the old look: the wall under `background` (`"pasteup"` old newsprint, `"fancyfree"` dark 1956 laminate or `"stars"` 1941 catalog stars) and the 1920s print ads. To try another look without changing anything, add `?look=black`, `?look=paint`, `?look=afterdark` or `?look=paper` to any address.

Overlay updates reach OBS with a refresh: right-click the source and choose **Refresh**.

## 2b. The gaming scene
For game streams there's a second layout at https://heyladyk.github.io/stream/?game=1 (demo: https://heyladyk.github.io/stream/?game=1#demo). The ViewSonic monitor is the big frame and your game shows through its screen. The TV and chat sit on the right, with the ticker under them.
1. Make a new scene for games. Add a **Browser** source with that URL, 1920 × 1080, and tick **Control audio via OBS**.
2. Put your game capture **under** it. Right-click the capture, choose **Transform → Edit Transform**, and set Position x **318**, y **166**, Bounding Box Type **Scale to inner bounds**, Bounding Box Size **806 × 685**, Alignment in Bounding Box **Center**. The whole game shows, with black bars where its shape doesn't match the screen. For a filled screen with the edges trimmed, choose **Scale to outer bounds** and tick **Crop to bounding box**.
3. In **both** browser sources (this one and the drawing one), tick **Shutdown source when not visible**, so only the scene on air shows alerts, answers chat and makes sound. The overlay also listens for OBS telling it which scene is on air, as a backup.

In the gaming scene the radio starts by itself (Lofi Girl, with the same fallback), a little under your game's sound, so you can turn the game's own music off and keep its sound effects. `gameSound` in `config.js` picks what starts (`"radio"`, `"tv"` or `"off"`) and `gameSoundLevel` how loud it plays there (0.7 means 70% of the drawing layout's level). The TV or Radio reward works the same as on the drawing stream. For a game with music you want to keep, you or a mod can type !quiet, and !radio or !tv brings the sound back. Commercial Break and Do It, Lady! pause and quiet the radio or TV there too, then bring it back. Only the scene on air is heard: OBS plays a browser source's sound only while it's in the live scene (with "Control audio via OBS" ticked), and the overlay also goes quiet when OBS switches away from it. The monitor's own longplays are off, since your game fills the screen. Doodle requests are still taken and wait in line for the next drawing stream. Everything else works the same. The frame's spot can be moved with `gameFrame` in `config.js` (x, y and scale; the screen numbers above move with it).

## 2c. Starting Soon, Be Right Back and the end credits
Three more screens, one OBS scene each, in the style of an early-morning Lady K TV. Each is a **Browser** source, 1920 × 1080, with **Control audio via OBS** ticked. Ticking **Shutdown source when not visible** is fine. Each has a gaming version: the same address with `?game=1` on the end.

| Screen | Drawing stream | Gaming stream |
|---|---|---|
| Starting Soon | https://heyladyk.github.io/stream/starting.html | starting.html?game=1 |
| Be Right Back | https://heyladyk.github.io/stream/brb.html | brb.html?game=1 |
| End credits | https://heyladyk.github.io/stream/credits.html | credits.html?game=1 |

Add `#demo` to the end of any of them to see it with made-up names.

- **Starting Soon:** your words (in `config.js`: `startingTitle` and `startingText`), your TV with its sound on, your art and the newest chat lines. The TV plays the station the overlay's TV was last on, on the same clock, so switching to the overlay lands on the same show. No countdown.
- **Be Right Back:** a Please Stand By card with lofi, then old TV commercials back to back with their sound (the lofi stops), the card flashing up between them and a piece of your art every fourth break. 1950s and 60s ads are shuffled with 1990s ones; `commercials90s: false` in `config.js` takes the 1990s ones out if one draws a claim. A commercial that won't load is skipped. If none load, the card and lofi stay on.
- **End credits:** roll slowly over your art, then stop on the thank-you card (your shop and the next show) for 40 seconds and roll again with the latest names. Sections with nothing in them are left out, so a quiet stream still looks finished.
- **Gaming versions:** type `!playing Okami` once and the game's name shows on all three (Starting Soon's words, "Back to Okami in a moment", and the top of the credits). The name clears by itself when a new stream starts. Without it they still read well. Doodle lines say requests wait for the next drawing stream, and the credits skip the doodles and music unless there were some.

**Change things from chat while live (you and your mods):**
- `!followcheck` (you or a mod) shows the field names of the last follow that came from Streamer.bot without a name we could read (never the values), so the overlay can be taught that shape. "Every follow so far came with a name" means all is well.
- `!playing Okami` sets the game's name on the gaming screens. `!playing` alone clears it. (This is different from `!game`, which changes the longplay on the monitor.)
- `!brb 5` shows "back in 5:00" on the BRB card. `!brb` alone takes it off.
- `!nextshow Saturday, 7 AM` puts a date on the credits' last line. `!nextshow` alone goes back to the line in config.js (Friday at 6 AM, Saturday and Sunday at 7 AM Pacific); `!nextshow off` hides it.
- `!credits hide name` takes a name out of tonight's credits (`!credits show name` puts it back). `!credits new` starts a fresh tally.

**Where the credits come from.** The overlay and all three screens note what happens while OBS is streaming, in storage that all of OBS's browser sources share, so it keeps counting whichever scene is on air and survives switching scenes. Each event is counted once. A fresh tally starts when you start streaming after more than 30 minutes off air, so an OBS restart mid-stream keeps the night.
- From chat alone: top chatters, new and returning subs, gifted subs, raids, bits, the game you set with `!playing`, and every doodle you mark done with `!done`.
- Needs Streamer.bot running: new followers, and the fart count and other channel-point rewards (unless the reward asks viewers to type something).
- **FART reward:** the overlay plays one of your fart sounds (config.js fartSounds, files in sounds/fart), a different one each time, levelled like the other alerts. Your Streamer.bot sound isn't needed.
- Left out: your own account and common bots (Nightbot, StreamElements, Streamlabs, Moobot, Fossabot and others). Add names to `hideNames` in `config.js` for good.

## 3. Streamer.bot (you already have it)
1. In Streamer.bot: **Servers/Clients > WebSocket Server**, tick **Auto Start**, press **Start**. The address should be 127.0.0.1, port 8080. Leave its password off: this overlay lives online, so a password in `config.js` would be public.
2. Optional, so the overlay can talk in chat: make an action called **HLK Say** with one sub-action, **Twitch > Chat > Send Message to Channel**, message `%message%`. Then put `sayAction: "HLK Say"` in `config.js`.

Without Streamer.bot, chat commands, votes and games still work. Rewards then need **Require viewer to enter text** ticked.

## 4. Channel point rewards
Channel points run the show: viewers use these rewards, and chat commands are a backup for you and your mods. Make these in Twitch (Creator Dashboard > Viewer Rewards > Channel Points). With Streamer.bot running, the overlay matches each one by its exact title:

| Reward title | What happens |
|---|---|
| Incoming Transmission | their message types out across the top of the drawing (needs text) |
| Change the Channel | while the TV is on, the TV flips to the next station (they can type a station or a group, such as spooky or cozy); while the radio is on, the radio moves to the next station on the dial: Lofi Girl, 40s & 50s, 60s & 70s, 80s & 90s (they can type one, such as 80s) |
| Launch a Rocket | a Galaxy cover with a rocket on it launches with their name |
| Flying Saucer | a family flying saucer swoops in large, then bobs gently away into the distance until it's gone, with a theremin that fades as it goes |
| Hydrate Lady K | a water reminder pops up with one of five drinking clips from old films and TV, taking turns (every clip once before any repeats); add more under `hydrateClips` in config.js |
| Please Stand By | TV static and a stand-by card |
| Check in | A time card with the viewer's name, a punch-clock sound and a 1919 time-clock picture. Your Streamer.bot keeps the count: put the name of the user variable your Check In action counts with in `checkIn.countVariable` in `config.js` and the card shows it ("Check-in number 12"). A check-in counts as that viewer's hello for the day, so they don't also get a welcome-back card. |
| Do It, Lady! | everything fades out, the clip plays over the drawing (`clips/do-it-lady.mp4`, from 0:20 to the end), then everything comes back |
| Meme Machine | plays one of your clips listed under `memes` |
| Word From Our Sponsor | one of Lady K's own ads pops up (a 1920s print ad when `look` is `"paper"`). The old title "Funny Old Ad" still works |
| Commercial Break | an old TV commercial plays in a window with its sound, from the same 45 as Be Right Back. The TV or radio pauses and goes quiet, then comes back when the ad ends (also if it fails to load, and never later than the ad's length plus 15 seconds). The TV is on its schedule clock, so it picks up where its station has got to. In the gaming layout the game's sound effects can't be paused, so the ad plays at the music's level there, under the game (`commercialSoundInGame` in `config.js` sets its own level, 0 for silent) |
| Random Magazine Page | a page from Galaxy (1951 to 1952) or Popular Mechanics (1928), kept on this site. The sound plays once the page has loaded; if one won't load, another is tried |
| Vintage Classified | one small ad cut out of Popular Mechanics, December 1928 (nine so far) |
| Vintage Recipe | a page from A Jell-O Year (1924) or the USDA's Family Fare (1950), kept on this site, shown the same way |
| Vintage Horoscope | a real reading from an 1892 fortune book, as a newspaper clipping. Tick "Require viewer to enter text" so they can type their sign or birth month |
| TV or Radio | one press swaps between the TV sound and the radio; they can type tv, radio or a radio station's name (the old title "TV or Radio Sound" works too) |
| Game Sound | the old game on the computer is heard for 5 minutes (`gameSoundMinutes`) in place of the radio or TV, then that comes back by itself. Another redeem while it's on starts the 5 minutes again. A game too quiet to hear well is swapped for one with sound. TV or Radio, !tv, !radio or !quiet end it early; !gamesound and !gamesound off (you and mods) do it by hand. In the gaming layout it turns the music off for the same time, so only your game is heard. Each game is turned down to the same level as the radio from its measured loudness (`lufs` on each game in `config.js`) |
| Rewind the Tape | the TV replays the last 20 seconds |
| Vote on the Next Station | chat votes 1, 2 or 3 on the next TV station (the old title "Vote on the Next Tape" works too) |
| Fart | your Streamer.bot sound plays as now; the overlay adds the face picture and "name did it" (rename "Fart" in `config.js` to your reward's exact title) |

## 4b. Doodle requests (bits)
Doodles have one price: a viewer cheers **300 bits** with the word "doodle" and their idea, like `Cheer300 doodle a cat in a spacesuit`, and gets a quick sketch of **10 minutes at most** (viewers see that in the ticker, `!commands` and the alert). The alert shows the painting whale clip (`doodleClip` in config.js). The idea goes in line as a sticky note on the bottom of the Etch A Sketch with their name: the first note says NOW DRAWING, the next three say UP NEXT, and the line survives a refresh. A cheer under 300 that says "doodle" gets the usual bits thank-you and a line in chat with the price. Change the price with `doodleBits` and the time with `doodleMinutes` in config.js.

When you've drawn it, type `!done` in chat (or you or a mod: `!skip` sends the first to the back, `!remove 3` takes out request 3). In OBS you can also right-click the browser source, choose **Interact**, hover a note and click ✓ (drawn) or × (remove). Anyone can type `!doodles` to see the line.

## 5. Chat commands
**Viewers:** `!commands` (lists the rewards) · `!doodles` · `!stations` · `!whatson` · `!lurk` · typing 1, 2 or 3 in a vote. Any other command from a viewer does nothing apart from a "Channel points do that now" line, at most once a minute. To give viewers every command again, set `viewerCommands: true` in config.js.

**You and your mods** (every command works, with no cooldown): `!tv` turns the TV sound on, `!radio` turns the radio on (one turns the other off) · `!tv spooky` or `!tv rocket club` flips the TV to a group or a station · `!channel` (or `!tape`) flips to the next station without changing the sound · `!stations` · `!rewind` replays the last 20 seconds · `!game` (or `!game sly`) · `!radio list` / `!radio rainy` · `!whatson` · `!ufo` · `!rocket` · `!static` · `!lurk`

A vote for the next TV station starts only when someone redeems **Vote on the Next Station**, or you or a mod type `!vote`. Chat then types 1, 2 or 3. If nobody votes, the TV stays put. To have votes start on a timer instead, set `pollEveryMinutes` in config.js.

Also for you and your mods: `!vol tv 80`, `!vol radio 60`, `!vol alerts 40` (nudges a level, remembered on that PC; `!vol` alone shows them), `!poll` (a vote with no cooldown), `!fx ufo` (fires any effect), `!bind ufo` then redeem a reward (links a reward that doesn't match a title), `!unbind`.

## 6. Things that happen by themselves
- **Your typing:** what you type shows in the on-screen chat like anyone's. The big LADYK.TXT notepad by the drawing is off; showMyTyping: true in config.js turns it back on.
- **Welcome back:** returning chatters get a greeting with their visit count.
- **Reactor:** every chat message fills the Atomic Chat Reactor; when it's full, the fleet launches.
- **Alerts:** New subs, resubs and follows show one of four dancing clips, taking turns (add more under `crewClips` in config.js); gifted subs show the Santa picture. Raids send one ship across with the raider's name. Follows (through Streamer.bot) and bits get a thank-you window. Only the UFO, rocket and raid fly across the screen.
- **One at a time:** alerts and redeems wait their turn, so they never pile up. How long they stay and how fast things move are under `speed` in `config.js` (bigger numbers are slower).
- **Taskbar labels (`recentLabels` in `config.js`):** the gray bar along the bottom shows the last new follower, the last sub (a gifted one shows who got it, as Gifted sub) and the last person to use FART. Each name stays until the next one comes in, also after an OBS refresh and into the next stream. A label with no name yet stays out of the bar; hidden viewers (`!credits hide`) and chat bots never show. `recentLabels: false` takes them off. On the drawing layout they show as three small paper cards on the Etch A Sketch's top edge, above the Doodle Dudes' heads, each in its own place (`recentCards: false` puts them back in the bar); a long name gets smaller to fit. The gaming layout keeps them in the bar. Follower names come from Streamer.bot's Follow event, read from every shape Streamer.bot has sent; a follow with no readable name is counted on the end card ("and 2 more") and never shown as "someone".
- **The big computer (`bigComputer` in `config.js`, on since Dec 30):** on the drawing layout the computer fills the right side and there's no separate TV window. The TV plays on the computer's screen while the TV sound is on, and the game longplays show while the radio is on or the sound is off; the caption under the monitor follows whichever is showing. The two art frames sit above it. Commercial Break and Do It, Lady! still play over the Etch A Sketch. `bigComputer: false` brings back the TV window and the smaller computer. The gaming layout keeps its own arrangement.
- **The computer changes games by itself:** a random longplay every 20 minutes (`gameMinutes` in `config.js`), every game once before any repeats. It waits for an alert to finish first, and the monitor never makes a sound. Viewers can't change it; you and your mods can type `!game`, `!game kirby` or `!game gba`.
- **Nothing changes the station by itself:** only a redeem, a vote or a command from you or a mod flips the TV. Each station plays its shows one after another, all day.

## 7. The TV: Lady K TV
The TV window plays nine stations in four groups, all from the Internet Archive. They run on one shared clock, so flipping away and back lands partway through a show, like real TV. The station's name and group show over the picture whenever it changes. The list, with every show, is in `tv/stations.js`: rename a station or move it to another group there.
- **Space:** Rocket Club (1950s space shows), Mission Control (NASA films)
- **Spooky:** Midnight Matinee (old horror films), Strange Tales (One Step Beyond, Tales of Tomorrow)
- **Cozy:** Saturday Cartoons (1922 to 1959), Commercial Break (1950s and 60s TV ads)
- **Computing:** Thinking Machines, Tomorrow's Gadgets, Dial-Up Dreams (80s and 90s computer ads and demos)

The TV opens on Rocket Club (`tvStart` in `config.js`) and never on Dial-Up Dreams. Every station is public domain except **Dial-Up Dreams**: those are company videos still under copyright, aired at your choice, so a rights holder could object (on Twitch that can mean a muted past broadcast or a claim). To take it off the air, delete its one entry at the end of `tv/stations.js`.

## 8. Even sound
Every sound is set to one loudness, `soundLevel` in `config.js` (-24 LUFS), on the drawing and gaming layouts and on Starting Soon, Be Right Back and the credits. Songs and albums go through a leveller, so a quiet 78 and a loud modern track land within about a decibel of each other. Archive's video servers don't allow the leveller, so TV shows and commercials are only turned down from their measured loudness (`tv/stations.js`, and `lufs` in `config.js`): anything louder than -24 comes down to it, and the quietest quarter or so of old shows and a few ads stay a little under. Lofi Girl comes from YouTube and can't be measured in the page, so its player volume is set from YouTube's usual -14 LUFS. Each alert sound's loudest moment sits 4 dB under the music (`alertLevel` in `config.js`; -2 is louder, -6 quieter), and the music dips a little for it (`alertDip`). `tools/levels.html` measures the chain in a browser. Volumes are under `volumes` in `config.js`, or `!vol` from you or a mod.

**In OBS, once per Lady K browser source** (drawing, gaming, Starting Soon, BRB, credits): right-click the source → **Filters** → under Audio Filters press **+** → **Gain** → set it to **+9 dB**. That brings everything back to about the loudness it had before (about -15 LUFS on stream). Add a **Limiter** after it (threshold -1 dB) so nothing clips. If a source is a nested scene, put the filters on the browser source itself.

## 9. The radio
The radio is on when the overlay starts, on **Lofi Girl** (provided by Lofi Girl, youtube.com/@LofiGirl). `!tv` turns the TV sound on and the radio off; `!radio` turns the radio back on, and `!radio rainy` picks a station. `!radio list` shows the dial:
- **Lofi Girl**, **Lofi Girl Rainy**, **Lofi Girl Synth:** Lofi Girl's 24/7 live radios on YouTube, played by `radio.html`. If YouTube won't play one, the radio switches to Lofi Album.
- **Lofi Album:** *Lofi Ambient Songs* by Loyalty Freak Music, released as CC0 (public domain).
- **Podcast Beats:** *Music for Podcasts 4* by Lee Rosevere, CC BY 3.0.
- **My Music:** your own files. Make a `music` folder next to `overlay.html`, put tracks in it and list them in `config.js` under the My Music station.
- **40s & 50s**, **60s & 70s**, **80s & 90s:** nonstop decade stations from archive.org. Each one shuffles its whole pool song by song, never an album front to back, with real recordings from those years first (two of them for every newer song in the old style). Tuning in drops into a song already playing, on a clock every scene shares, like the TV. A song that won't load or gets stuck is skipped. The songs are in `radio/decades.js`, one per line: to take one off for good, delete its line. Each song's loudness is measured, so they play level with the rest; songs you add yourself are evened out by ear as they play. Credits for the songs that ask for them are in `radio/CREDITS.md`. Famous songs may get the stream's VOD muted on Twitch.

**Change the Channel** moves through the dial (`radioDial` in `config.js`) while the radio is on. `!song` shows the song playing (anyone can use it); you and your mods can use `!nextsong` to skip and `!radio 50s` to tune straight to a station.

**Your own songs:** in OBS, add a Browser source (any scene that isn't live, for example a scene called Radio songs) with the URL https://heyladyk.github.io/stream/my-radio.html, width 1100 and height 900. Right-click it and choose **Interact**. Paste an archive.org link, tick the tracks you want (an album lists every track), and pick the station. Your songs join that station's shuffle straight away. The same page takes a song off a station by title or link (it stops playing on your overlay, and Put back undoes it), and keeps a backup. Your list lives only in OBS's own browser storage on your PC, never online. A list made in Chrome is separate: use **Show backup text** there and **Restore** in OBS to move it. Items that are lending-only, gone or have no playable audio are refused with the reason.

## 10. Try it without going live
Open https://heyladyk.github.io/stream/#demo in Chrome; the Do it lady button plays the real clip. The TV and the little computer play the real archive.org videos there, fake chat runs, and a button row fires every effect. The fake chat is only chatter, so nothing changes unless you press a button. Click once anywhere for sound: the demo then plays the Lofi station. The claude.ai preview can't play outside video, so it shows stills.

## Where everything comes from
- **Alert sounds** (`sounds`, chosen under `alertSounds` in `config.js`), from archive.org:
  - hydrate: water poured into a cup (Water Pouring, Into Cup, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - sticky (the doodle request sound): pencil scribbling on paper (Pencil, Writing, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - transmission: Morse code beeps (Morse Code, Transmission, Beeps, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - channel: ratchet dial clicking round (Dryer, Ratchet Dial, Turning, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - rewind: VCR rewinding a VHS tape (VCR, Rewinding VHS Tape, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - rocket: slow low whoosh (Slow, Low Whoosh, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - ufo: retro 1950s theremin warble (Ethereal Space Sounds, Retro 50's Theremin, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - static: burst of static then a 1 kHz test tone (White Noise + 1khz Tone, TV Sign Off, Heart Monitor Failure, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - page: magazine page flip (Magazine, Page Flip, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - classified: typewriter typing then a bell ding (Typewriter + Ding, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - recipe: kitchen timer ding (Timer Ding, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - horoscope: harp glissando up (Harp, Gliss Up, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - ad: cash drawer clunk and desk bell (Cash Register, Drawer, Open, Close, Bell + Desk, Ring 01, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - sub: two-note tubular bell chime (ding-dong) (Tubular, Down The Scale, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - gift: sleigh bells jingle (Sleigh Bells Jingle, Single, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - bits: coins dropping and spinning (Penny, Drop, Spin 01 + Nickel, Drop, Spin 01 + Quarter, Drop, Spin 03, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - raid: snare roll into a trumpet ta-da (Drum, Snare, Roll + 'Ta Da!', Duo Trumpet, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - follow: AM radio tuning whistles (Tuning, AM Radio, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - welcome-back: shop door opening with bells (Shop, Open, Close, Bells Jingle, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - hello: vintage rotary phone ringing (one ring) (Automatic Electric (AE) Telephone Ringing (Red_AE80), Cloud16 Films, CC BY 4.0 (credit: "Automatic Electric (AE) Telephone Ringing" by Cloud16 Films, archive.org, CC BY 4.0))
  - reactor: firework pop and crowd cheering (Fireworks, Pop, Whistle + Crowd Applause, Cheering, Yelling, Whooping, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
  - poll: soft department-store chime (Department Store Paging, Door Sample, Nicholas A. Judy (The Designer's Choice), CC0 (public domain dedication))
- **Lofi Girl** radio: provided by Lofi Girl (youtube.com/@LofiGirl), played through YouTube's own player.
- **Game monitor** (`art/monitor.png`): a ViewSonic monitor cut out of a late-1990s magazine ad, with its screen cut out for the game. Not public domain; used as a cut-out picture.
- **Etch A Sketch frame** (`art/etch.webp`): photo by Etcha, CC BY-SA 3.0 (creativecommons.org/licenses/by-sa/3.0), with the screen cut out.
- **Alert pictures** (`art/alerts`, chosen under `alertPictures` in `config.js`): US magazine covers and ads from 1908 to 1930, public domain in the US, from restored scans in archive.org's magazineart collection:
  - sub: A boy watching fans buy grandstand tickets at a ballpark (The Country Gentleman, July 1930)
  - gift: Santa Claus portrait in a holly crown (The Literary Digest, December 25 1915)
  - bits: A shop girl at a gift-wrapping counter with ribbons and a wreath (Coles Phillips) (Good Housekeeping, December 1916)
  - raid: A marching brass band in white and red uniforms (Ladies' Home Journal, July 1916)
  - follow: A man in headphones listening to a football game on the radio (Popular Science Monthly, November 1922)
  - welcome-back: Grandmother welcoming children at a snowy front door (Woman's Home Companion, December 1927)
  - hello: A smiling woman talking on a candlestick telephone (Good Housekeeping, October 1911)
  - hydrate: A farm boy drinking water from a jug (The American Magazine, July 1927)
  - transmission: A radio operator in headphones tapping a telegraph key (The Experimenter, April 1925)
  - channel: A smiling woman in headphones turning a radio dial (Radio News, June 1923)
  - standby: 'Local Interference': a radio fan's listening ruined by a parrot, a child and a phone call (Radio News, December 1923)
  - reactor: Evening-dressed partygoers watching fireworks (Ladies' Home Journal, July 1930)
  - sticky (the doodle request's picture if the clip is missing): A woman seated on a bench writing in a book (Holland's Magazine, September 1908)
  - fart: A painted face with puffed-out cheeks (ad for the 2000 AD and Judge Dredd Yearbooks, 1993; probably still under copyright)
  - horoscope: Wheel of the zodiac signs (Collier's, January 1 1910)
- **Sub and follower clips:** four short GIFs from old films and TV that Lady K picked, turned into small looping videos (one keeps a small site watermark); their sources and rights aren't confirmed.
- **Doodle clip:** a short GIF of a cartoon whale painting at an easel that Lady K picked, cropped and turned into a small looping video; its source and rights aren't confirmed.
- **Hydrate clips:** five short GIFs from old films and TV that Lady K picked, turned into small looping videos; their sources and rights aren't confirmed.
- **The flying saucer:** a cut-out of an old photo of a family in a bubble-top saucer car, from a picture Lady K supplied; its original source and rights aren't known.
- **Lady K's art (the two taped frames at the top right):** her own pieces, as small 300 × 375 copies in `art/wall-art`, © Lady K, not free to reuse. One frame changes every 5 minutes (`artMinutes` in `config.js`), taking turns, with a slow cross-fade and no sound, and it waits for any alert to finish. Add a piece by putting a small copy in that folder and adding it to `wallArt`.
- **Magazine covers (in the rocket, raid and hydrate effects, and round the edges if `wallArt` is empty):** whole Galaxy Science Fiction covers, 1951 to 1952. The publisher didn't renew the copyrights, and Wikimedia Commons lists the covers as public domain.
- **Ink Black wall (`look: "black"`):** art/black/wall.jpg, a black texture made for Lady K.
- **Gold Paint wall (`look: "paint"`):** a cropped, recoloured piece of plain painted background from a 1996 magazine painting, art/paint/wall.jpg. It is not public domain; swap the file to change it. The four ads beside it in art/paint were drawn for Lady K.
- **Walls:** After Dark, drawn for Lady K (colors taken from Mondo 2000 issue 14, 1995; nothing copied from the magazine); newsprint; Westinghouse Micarta "Fancy-Free" laminate, 1956; Garrison-Wagner Christmas catalog stars, 1941. Vintage laminate and catalog scans.
- **Vintage Horoscope:** *Heavenly Planets and the Future Revealed*, translated by George S. Wolf, Cleveland, 1892 (public domain). The book skips Aries, so that card uses its March paragraph.
- **TV stations:** every station's rights note is in `tv/stations.js` beside it. In short: 1950s TV whose copyrights weren't renewed, NASA and other US government films, Prelinger Archives films marked public domain, cartoons and features published before 1930 or never renewed, and Dial-Up Dreams (not public domain; see section 7).
- **Word From Our Sponsor:** four ads drawn for Lady K (prints, doodle requests, early mornings, say hi in chat), in `art/paint` for the Gold Paint look (`paintAds`) and `art/afterdark` for After Dark (`houseAds`).
- **Funny Old Ad (paper look):** US print ads from 1920 to 1930 (public domain in the US).
- **Commercial Break:** the Be Right Back commercials (1950s and 60s, plus 1990s unless `commercials90s` is false).
- **Vintage Classified:** nine single ads cut from Popular Mechanics, December 1928 (US public domain).
- **Recipe and magazine pages:** 44 pages picked by hand and kept in `art/pages` at screen size, from public-domain scans on archive.org: A Jell-O Year (1924), Family Fare (US Dept. of Agriculture, 1950), Popular Mechanics (December 1928), Galaxy (1951, 1952).
- **Games on the little computer:** 24 longplays by MontyMole on archive.org (C64 and NES), licensed CC BY-NC-ND, plus 15 early-2000s longplays (GameCube, Dreamcast, PS2 and Game Boy Advance) recorded by archive.org uploaders Longplays.net, RickyC, ScHlAuChi, DiggerandIndy, MadMatty, PillsOfDeath, Johtto, Tsunao and Tarosan; each game's uploader shows under the monitor. Most of the early-2000s recordings give no license, and the two that do (Animal Crossing, CC BY 4.0; Luigi's Mansion, public domain mark) carry the uploader's own label. The games themselves still belong to their publishers. The monitor is always muted, so no game music reaches the stream. Set `games: []` in `config.js` to switch it off.
- **Do It, Lady!:** a short clip in `clips/`, not public domain. The original is Jay Renshaw's web series *Chit*, episode 11, "Do It Lady!" (June 18, 2025).

## Drawing hand (the pencil that follows your drawing)

A cartoon hand that follows Procreate's brush cursor in the mirrored iPad picture: https://heyladyk.github.io/stream/hand/hand.html (`?demo=1` shows it on a made-up drawing). It asks OBS for a small picture of the iPad source about 20 times a second, finds the brush cursor (a dark dot, or an outline in any color, light ones on dark paint and big brush outlines included; failing that, the newest marks), and moves the hand there. It stays on screen: it holds still while you pan, zoom, undo or open a menu, and it hides only if OBS or the iPad source can't be reached. It slides to the lower right of the iPad picture and waits there while Starting Soon, Be Right Back or the ending screen is up, and after 20 seconds with no drawing; it comes back as soon as you draw (after !back for the screens). `&idle=40` changes the 20 seconds (`&idle=0` keeps it where you last drew), and `&aside=0.9,0.95` moves the waiting spot (shares of the iPad picture's width and height).

1. In Procreate: Actions > Prefs > Advanced cursor settings > Brush cursor visibility > **Show while painting** (or Show both). In the same place, **High Contrast** makes the outline grey that stands out from whatever is under it, which the pencil finds most easily.
2. In OBS: Tools > **WebSocket Server Settings** > tick **Enable WebSocket server**. Note the port (4455) and the password (Show Connect Info).
3. In a scene that isn't live, add a **Browser** source with the address above plus `?setup=1`, 1920 × 1080.
4. Right-click it > **Interact**. Type the password, press **Connect**, pick your AirPlay source, then switch OBS to your drawing scene and press **Find where it sits**. The pink box should sit right over the iPad picture; fix the numbers if not. Press **Save and hide**. The password stays in this browser source on your PC.
5. Take `?setup=1` off the address and move the source into your drawing scene, at the top of the Sources list (above the overlay), so the pencil shows over the Starting Soon, Be Right Back and ending screens while it waits at the side. Double-click in Interact brings the panel back.
6. If the hand trails the drawing, add a **Render Delay** filter on the AirPlay source (start at 100 ms) so the picture waits for the hand.

To use your own hand: three PNGs with see-through backgrounds, all on the same square canvas: one hovering and two drawing poses (they swap back and forth while you draw, about 5 times a second, and the hovering one shows whenever you stop). Put them in the `hand` folder and add `&hover=hover.png&draw1=draw-1.png&draw2=draw-2.png&tip=150,420` to the address, where `tip` is where the pencil tip sits on the canvas (x, y in pixels; it must be the same spot in both drawing poses). `&flips=4` slows the swapping. Lady K's own pencil is the default now: its two drawing poses tilt it a few degrees either way around its tip, and it lifts a little up and to the right when she stops. **Hand size** in the setup panel changes how big it is.

## Be Right Back and Starting Soon cover (just the iPad picture)

https://heyladyk.github.io/stream/cover.html covers only the iPad picture in the drawing scene, so the rest of the overlay, chat and the radio or TV keep going while you take a break. It sits exactly over the Etch A Sketch's screen with no positioning needed: the wall of the look that's set, a "Be right back" line and the old commercials playing muted (a Please Stand By card if they won't load).

- **!brb** puts it up. **!brb 5** puts it up with a 5-minute countdown. **!back** takes it off. Only you and your mods can do this. When a countdown runs out the cover stays up ("Lady K is on her way back") until !back, so your iPad never shows by surprise.
- The full Be Right Back scene shows the same countdown, and !back clears it there too.
- **!starting** puts up the Starting Soon cover on the same page instead: a paper "Starting soon" card beside your art, no TV, so viewers can tell it from BRB at a glance. It has no timer and stays up until **!back** (a number after !starting is ignored). !brb while it's up switches to BRB, and !starting switches back. Its line is coverStartingLine in config.js.
- Type !starting before you go live: going live leaves it up. A BRB cover left up from an earlier stream comes off when a new stream starts, and so does a Starting Soon cover more than 6 hours old.
- It remembers which cover is up if the source reloads or chat drops. The drawing pencil slides to the side while either is up. The full-screen Starting Soon and Be Right Back scenes work as before.
- **OBS:** add a **Browser** source with that address, 1920 × 1080, in your drawing scene. Put it above the AirPlay source and the drawing pencil, and below the overlay, so the Etch A Sketch frame sits on top of it.
- **If chat isn't working:** click the eye next to the source in OBS to hide it (and again to show it). Hiding it with the eye overrides !brb.

## Doodle Dudes (viewer characters, their own source)

Everything about them, setup included, is in [dudes/README.md](dudes/README.md).

## The ink bottle (chat fills it, one winner)

What counts, the commands and how to put a drawing in: [ink-bottle/README.md](ink-bottle/README.md). It uses the same
`&shop=` and `&shopkey=` ending as the shop alerts, so there is nothing more to set up.

## Shop alerts (tips and orders from the Lady K shop)

A New tip or New order card, queued with the other alerts, when someone tips or buys on Fourthwall. It's off until
the overlay's address in OBS ends with `&shop=<Worker address>&shopkey=<your word>`; setup is in shop-alerts/README.md.
Try it on the demo page: index.html?shop=demo#demo has Shop tip, Shop order and Shop connection drops buttons.

## The NEW! frame (the shop's new products on the wall)

The right-hand art frame shows the products in the shop's NEW! collection, one at a time with its name and price, a new
one every 30 seconds (never in the middle of an alert). Drawing layout only.
Settings: `shopFrame` in config.js. The gaming layout keeps both small frames as art (`inGame: false`, Lady K's choice; `true` adds a small NEW! frame there). `on: false` turns it off.
The list comes from the shop-alerts Worker's `/shop-new`, which reads Fourthwall's Storefront API every 30 minutes with a
token kept only in Cloudflare (FOURTHWALL_STOREFRONT_TOKEN, type Secret; steps in shop-alerts/README.md). It runs only with
the same `&shop=...&shopkey=...` address as the shop alerts. Until the Worker has a list, and if the token is missing or
the collection is empty, the frame shows the art as before. If Fourthwall can't be reached, the last list stays up.
Try it: index.html#demo shows made-up copies of a few products, with a "NEW! frame: shop empty" button for the fallback.
