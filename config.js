/* HEYLADYK OVERLAY · SETTINGS
   Change things here, save, then right-click the browser source in OBS and pick "Refresh".
   Every list item says where it came from and what its rights are ("rights"):
     "pd"      public domain (US government work, or a 1950s magazine or show whose copyright wasn't renewed)
     "cc"      Creative Commons; the "license" line says which one, and the overlay shows the credit on screen
     "unclear" nobody has shown it's free to use. These are skipped unless allowUnclear is true below. */
window.HLK = {
  channel: "heyladyk",          // your Twitch channel. The overlay only reads chat; it never posts.

  // Where your iPad mirror shows through. Put the iPad capture UNDER this browser source in OBS
  // and line it up with this hole (pixels on a 1920 x 1080 canvas).
  deskHole: { x: 200, y: 223, w: 844, h: 594 },   // the Etch A Sketch's screen, where the iPad shows through (same as the desk page)

  allowUnclear: false,          // true lets "unclear" tapes and games play. Your call, not mine.

  cooldowns: {                  // seconds. You and your mods skip all of these.
    tape: 45, game: 60, radio: 60, ufo: 20, static: 120, rocket: 30, vote: 300, everyone: 4, pointsHint: 60
  },
  // Channel points run the show. false: viewers' commands that change the overlay (!tv, !radio, !game, !ufo,
  // !rewind, !vote...) do nothing, apart from a "channel points do that now" line at most once a minute. Viewers
  // keep !commands, !stations, !whatson, !lurk and typing 1, 2 or 3 in a vote. You and your mods keep every command.
  // true gives viewers every command again.
  viewerCommands: false,
  // the line along the bottom of the overlay: where to tip, the shop and Instagram. "" leaves that part out.
  tickerLinks: { tip: "heyladyk-shop.fourthwall.com/pages/tip", shop: "heyladyk-shop.fourthwall.com", instagram: "instagram.com/ladyk_art" },
  pollEveryMinutes: 0,          // 0 = votes only start when someone redeems one (or you or a mod type !vote); a number starts one that often
  pollSeconds: 60,
  reactorGoal: 120,             // chat messages (bits count extra) to fill the Atomic Reactor

  // Channel point rewards. Make each reward in Twitch with "Require viewer to enter text" ticked:
  // that's the only way an overlay can see a redemption without logging in to your account.
  // Then type !bind ufo (or the effect's name) in chat and redeem it once. Or paste the reward
  // id here: "1234-abcd-...": "ufo".
  redeems: {},

  // Streamer.bot: with it, any reward works (text box or not), follows show up, and the overlay can
  // talk back in chat. In Streamer.bot: Servers/Clients > WebSocket Server > turn it on (default
  // 127.0.0.1, port 8080). If you set a password there, put it here too.
  streamerbot: { on: true, url: "ws://127.0.0.1:8080/", password: "", sayAction: "" },
  // sayAction: the name of a Streamer.bot action with one sub-action, "Twitch > Chat > Send Message to
  // Channel", message %message%. Leave it "" and the overlay only answers on screen.

  // Name your Twitch rewards exactly like this and they work with no extra step (matched by title):
  // Doodle requests put the idea in line as a sticky note on the Etch A Sketch. You or a mod: !done when it's drawn,
  // !skip, !remove 3 (or ✓ and × on the note in OBS's Interact window). Anyone can type !doodles to see the line.
  // doodleBy: "cheer" = a cheer of doodleBits or more whose message says "doodle".
  //           "powerup" = the Twitch Power-up named doodlePowerUp (it comes through the shop-alerts Worker, so the OBS
  //           address needs &shop=...&shopkey=...). Cheers then count as plain bits, and the ticker, !commands, chat
  //           lines and the doodle ad all name the Power-up. A Power-up that arrives while this is "cheer" still works.
  doodleBy: "cheer",
  doodlePowerUp: "Doodle Request",
  bots: ["nightbot", "streamelements"],   // other chat bots: no welcome cards (Lady K's own bot posts from her account with [Bot] and is skipped by itself)
  doodleBits: 300,
  doodleMinutes: 10,                         // each doodle is a sketch of this many minutes at most (shown to viewers)
  doodleClip: "art/doodle/doodle.mp4",       // the painting whale that pops up with each doodle request (a GIF Lady K picked; source unknown)

  // Hydrate Lady K plays one of these short looping clips (muted; the pouring sound still plays), on rotation:
  // every clip once before any repeats. Add more by putting an mp4 in art/hydrate and listing it here.
  // They're GIFs from old films and TV that Lady K picked; their sources and rights aren't confirmed.
  hydrateClips: ["art/hydrate/hydrate-1.mp4", "art/hydrate/hydrate-2.mp4", "art/hydrate/hydrate-3.mp4", "art/hydrate/hydrate-4.mp4", "art/hydrate/hydrate-5.mp4"],

  // New subs, resubs and new followers share these looping clips, on rotation the same way. A gifted sub keeps
  // the Santa picture. They're GIFs from old films and TV that Lady K picked; their sources and rights aren't confirmed.
  crewClips: ["art/crew/crew-1.mp4", "art/crew/crew-2.mp4", "art/crew/crew-3.mp4", "art/crew/crew-4.mp4"],

  redeemTitles: {
    "Vote on the Next Tape": "vote", "Incoming Transmission": "transmission", "Change the Channel": "channel",
    "Launch a Rocket": "rocket", "Hydrate Lady K": "hydrate", "Please Stand By": "static", "Check in": "checkin",
    "Do It, Lady!": "doitlady", "Funny Old Ad": "ad", "Word From Our Sponsor": "ad", "Commercial Break": "commercial", "Flying Saucer": "ufo",
    "Random Magazine Page": "magazine", "Vintage Classified": "classified", "Vintage Recipe": "recipe",
    "Vintage Horoscope": "horoscope", "Meme Machine": "meme", "TV or Radio": "sound", "TV or Radio Sound": "sound", "Game Sound": "gamesound",
    "Rewind the Tape": "rewind", "Vote on the Next Station": "vote",
    "FART": "fart"   // your fart reward's title in Twitch (capitals and spaces don't matter)
  },
  // ---------- SOUND ----------
  // TV on or Radio on: !tv turns the TV sound on and the radio off, !radio the other way round.
  // The "TV or Radio" reward swaps between them. Volumes go from 0 to 1.
  volumes: { tv: 1, radio: 1, alerts: 1, game: 1 },   // 0 to 1. You or a mod can nudge these from chat: !vol tv 80, !vol radio 60, !vol game 70, !vol alerts 40
  // The Game Sound reward: the old game on the computer is heard for this many minutes in place of the radio or TV, then that comes back.
  // Each game is turned down to soundLevel from its measured loudness (games, lufs). In the gaming layout it turns the music off for that time.
  gameSoundMinutes: 5,
  soundLevel: -24,               // every sound is set to this loudness (LUFS). In OBS, a Gain filter of about +8 dB on each
                                 // Lady K browser source brings it back up (README). Quieter than -24 here means fewer quiet TV shows.
  lofiGirlVolume: 95,
  // The gaming layout (?game=1): which sound starts there ("radio", "tv" or "off") and how loud it plays next to the
  // drawing layout (0 to 1), so it sits a little under the game's own sound. !quiet turns it off for a game with music.
  gameSound: "radio",
  gameSoundLevel: 0.7,           // Lofi Girl's player volume (0 to 100) that matches the other sound
  tvPictureWhenRadio: "play",   // "play": the TV picture keeps going with no sound while the radio is on; "dark": the screen goes dark

  // How loud the alert sounds are, in dB against the music: -4 puts each alert's loudest moment 4 dB under the music.
  // Raise it (-2) to hear them more, lower it (-6) for quieter. alertDip is how far the music dips under an alert (1 = no dip).
  // Check In (your reward named "Check in"): a time card with the viewer's name. Your Streamer.bot keeps the count. To show it
  // on the card, put the name of the user variable your Check In action counts with here (for example "checkins"); left "",
  // the card shows no number. While it's set, the welcome-back card leaves out its own visit number so there's only one count.
  checkIn: { countVariable: "" },
  alertLevel: -4,
  alertDip: 0.8,
  // Each alert sound's loudest moment (LUFS over 0.4 s), measured, so every sound plays at the same height.
  // A new sound without a number here is treated as -17.
  alertLoudness: { crew: -12.7, poll: -15.5, raid: -15.6, bits: -16.7, recipe: -16.9, horoscope: -17.0, rocket: -17.1, gift: -17.3,
    rewind: -17.4, sub: -17.6, sticky: -17.9, ad: -18.1, "welcome-back": -18.2, channel: -18.4, "channel-chime-musicbox": -10.2, static: -18.6, hello: -18.6,
    checkin: -18.0, transmission: -18.8, hydrate: -19.0, reactor: -19.1, follow: -19.1, classified: -19.2, ufo: -19.3, page: -19.4,
    "fart-01": -16.5, "fart-02": -19.1, "fart-03": -17.3, "fart-04": -16.4, "fart-05": -16.5, "fart-06": -16.4, "fart-07": -16.4, "fart-08": -16.4,
    "fart-09": -16.5, "fart-10": -21.3, "fart-11": -16.4, "fart-12": -18.5, "fart-14": -16.6, "fart-15": -16.5, "fart-16": -17.3, "fart-17": -16.9,
    tip: -17.4, order: -17.5 },
  // One short sound per alert, under the music. Swap a file, or put "" to silence one.
  // fartDudes: true when the Doodle Dudes (dudes/) are live on stream. The viewer's own one then does the FART, in time with the sound, and
  // the face picture no longer shows. If that viewer has nobody on screen, the sound plays with just their name.
  fartDudes: true,
  // radioCleanup: softens the hiss and the pops on the radio's old 78s. "off", "light", "medium" or "strong". Stronger takes away more
  // hiss and more pops, and the music gets duller with it. Records from the 60s on are never touched.
  radioCleanup: "medium",
  // The FART reward plays one of these, a different one each time. Delete a line to drop a sound; with none left it's silent.
  // 04, 05, 12 and 14 came tagged as from an album (Jix, "Real Toots/Farts", 2021).
  fartSounds: ["sounds/fart/fart-01.mp3", "sounds/fart/fart-02.mp3", "sounds/fart/fart-03.mp3",
    "sounds/fart/fart-04.mp3", "sounds/fart/fart-05.mp3",
    "sounds/fart/fart-06.mp3", "sounds/fart/fart-07.mp3", "sounds/fart/fart-08.mp3", "sounds/fart/fart-09.mp3",
    "sounds/fart/fart-10.mp3", "sounds/fart/fart-11.mp3",
    "sounds/fart/fart-12.mp3",
    "sounds/fart/fart-14.mp3",
    "sounds/fart/fart-15.mp3", "sounds/fart/fart-16.mp3", "sounds/fart/fart-17.mp3"],
  // What you type in chat shows in the chat window like anyone's. true also pops it up big in LADYK.TXT by the drawing.
  showMyTyping: false,
  // The CHAT.TXT box on the drawing layout. false (Lady K, Dec 29) leaves it off and makes the game computer bigger in its place;
  // Twitch shows chat beside the video. Everything that listens to chat keeps working either way. true brings the box back.
  // The gaming layout (?game=1) keeps its chat box whatever this says.
  chatBox: false,
  // Three labels in the taskbar along the bottom: New follower, New sub (a gifted one shows who got it, as Gifted sub) and Last fart. Each keeps its
  // name until the next one comes in, also after an OBS refresh and into the next stream. false takes them off.
  recentLabels: true,
  // On the drawing layout those three sit as small paper cards on the Etch A Sketch's top edge instead of in the taskbar (Lady K, Dec 31).
  // false puts them back in the taskbar. The gaming layout has no Etch A Sketch, so there they stay in the taskbar either way.
  recentCards: true,
  // The big computer (Lady K, Dec 30): with chatBox false, true makes the drawing layout's computer fill the right side,
  // with no separate TV window. The TV plays on the computer's screen while the TV sound is on, and the game videos show
  // while the radio is on or the sound is off. Lady K's two art frames sit above it. false brings back the TV window.
  // The gaming layout (?game=1) keeps its own arrangement whatever this says.
  bigComputer: true,
  alertSounds: {
    "hydrate": "sounds/hydrate.mp3",
    "sticky": "sounds/sticky.mp3",
    "transmission": "sounds/transmission.mp3",
    "channel": "sounds/channel-chime-musicbox.mp3",   // a soft music box chime made for Lady K (Jan 2027); sounds/channel.mp3 is the old static one
    "rewind": "sounds/rewind.mp3",
    "rocket": "sounds/rocket.mp3",
    "ufo": "sounds/ufo.mp3",
    "static": "sounds/static.mp3",
    "page": "sounds/page.mp3",
    "classified": "sounds/classified.mp3",
    "recipe": "sounds/recipe.mp3",
    "horoscope": "sounds/horoscope.mp3",
    "ad": "sounds/ad.mp3",
    "sub": "sounds/sub.mp3",
    "gift": "sounds/gift.mp3",
    "bits": "sounds/bits.mp3",
    "raid": "sounds/raid.mp3",
    "follow": "sounds/follow.mp3",
    "welcome-back": "sounds/welcome-back.mp3",
    "hello": "sounds/hello.mp3",
    "reactor": "sounds/reactor.mp3",
    "poll": "sounds/poll.mp3",
    "checkin": "sounds/checkin.mp3",   // a punch clock and its bell, made for this overlay (free to use)
    "tip": "sounds/tip.mp3",           // coins dropping in a jar, made for this overlay (free to use)
    "order": "sounds/order.mp3"        // a cash register drawer and bell, made for this overlay (free to use)
  },

  // ---------- ALERT PICTURES ----------
  // One real magazine picture per alert. Swap a file for its second choice (for example "art/alerts/raid-2.jpg"),
  // or point it at any picture of your own in the art folder.
  alertPictures: {
    "sub": { file: "art/alerts/sub.jpg", source: "The Country Gentleman, July 1930", what: "A boy watching fans buy grandstand tickets at a ballpark" },
    "gift": { file: "art/alerts/gift.jpg", source: "The Literary Digest, December 25 1915", what: "Santa Claus portrait in a holly crown" },
    "bits": { file: "art/alerts/bits.jpg", source: "Good Housekeeping, December 1916", what: "A shop girl at a gift-wrapping counter with ribbons and a wreath (Coles Phillips)" },
    "raid": { file: "art/alerts/raid.jpg", source: "Ladies' Home Journal, July 1916", what: "A marching brass band in white and red uniforms" },
    "follow": { file: "art/alerts/follow.jpg", source: "Popular Science Monthly, November 1922", what: "A man in headphones listening to a football game on the radio" },
    "welcome-back": { file: "art/alerts/welcome-back.jpg", source: "Woman's Home Companion, December 1927", what: "Grandmother welcoming children at a snowy front door" },
    "hello": { file: "art/alerts/hello.jpg", source: "Good Housekeeping, October 1911", what: "A smiling woman talking on a candlestick telephone" },
    "hydrate": { file: "art/alerts/hydrate.jpg", source: "The American Magazine, July 1927", what: "A farm boy drinking water from a jug" },
    "transmission": { file: "art/alerts/transmission.jpg", source: "The Experimenter, April 1925", what: "A radio operator in headphones tapping a telegraph key" },
    "channel": { file: "art/alerts/channel.jpg", source: "Radio News, June 1923", what: "A smiling woman in headphones turning a radio dial" },
    "standby": { file: "art/alerts/standby.jpg", source: "Radio News, December 1923", what: "'Local Interference': a radio fan's listening ruined by a parrot, a child and a phone call" },
    "reactor": { file: "art/alerts/reactor.jpg", source: "Ladies' Home Journal, July 1930", what: "Evening-dressed partygoers watching fireworks" },
    "fart": { file: "art/alerts/fart-face.jpg", source: "2000 AD Yearbooks ad, 1993", what: "A painted face with puffed-out cheeks" },   // probably still under copyright (Lady K's pick)
    "checkin": { file: "art/alerts/checkin.jpg", source: "The Nation's Business, March 1919 (International Time Recording Co. ad)", what: "Factory workers clocking in at a tall time clock" },   // second choice: checkin-2.jpg, or put your own picture in art/alerts
    "horoscope": { file: "art/alerts/horoscope.jpg", source: "Collier's, January 1 1910", what: "Wheel of the zodiac signs" },
    "tip": { file: "art/wall-art/art-10.webp", source: "Art by Lady K", what: "Lady K's heart-eyes guy" },
    "order": { file: "art/alerts/gift-2.jpg", source: "Good Housekeeping, December 1916", what: "A shop girl wrapping a gift" }   // shown when the product's own picture can't be
  },

  // Starting Soon, Be Right Back and the end card (!starting, !brb, !ending, !back) show inside the overlay's Etch A Sketch
  // screen (the monitor's screen in the gaming layout). false leaves that to the separate cover.html source instead.
  coverInOverlay: true,

  // Your own voice on the tip and order alerts: list clips here (for example "sounds/voice/tip-1.mp3"), and one plays each
  // time, a different one each time. Empty lists: no voice, just the coin and register sounds.
  alertVoices: {
    tip: [],
    order: []
  },

  // ---------- SHOP ALERTS (tips and orders from your Fourthwall shop) ----------
  // Off until the overlay's address in OBS ends with &shop=<your Worker address>&shopkey=<your key> (setup in shop-alerts/README.md).
  // Messages come from strangers: links are taken out and long ones cut. showMessages: false shows no messages at all.
  shopAlerts: {
    on: true,
    showMessages: true,
    maxMessage: 100,      // longest message shown, in letters
    checkSeconds: 5       // how often the overlay asks for new tips and orders
  },

  // ---------- THE INK BOTTLE (ink-bottle/README.md) ----------
  // How it looks. How many drops and entries, the prizes and the sticker limit are in shop-alerts/src/ink-config.js.
  // It takes the Atomic Chat Reactor's place once the Worker answers. While live, "!bottle off" brings the bar back.
  inkBottle: {
    on: true,             // false: never show it, and keep the old bar
    fullShare: 0.985,     // how full the body and neck look at the last drop (1 is right up to the top of the neck)
    art: "ink-bottle/bottle.png",   // Lady K's own bottle (Dec 29). Was "", the stand-in. Her empty bottle: a see-through PNG with the inside of the glass left clear, such as "ink-bottle/bottle.png". "" shows a stand-in
    splashArt: "",        // optional: her ink splash, a see-through PNG. "" shows a stand-in
    ink: "#17161f", inkLine: "#5a5876",   // the ink, and the line along its top
    glass: "#e9f1ea",     // the tint inside the glass. "" for none
    checkSeconds: 6, dropSeconds: 1.4, splashSeconds: 2.6,
    nameSeconds: 1.5, winnerSeconds: 20,  // each name going by before the winner, and how long the winner's card stays
    free: "Free to enter, 18 and over, US only.",
    twitchLine: "This is a promotion by Lady K. Twitch does not sponsor or endorse this promotion and is not responsible for it."   // Twitch asks for this line word for word beside any giveaway
  },

  // ---------- SPEEDS (all in seconds) ----------
  // Bigger numbers are slower. Alerts and redeems wait their turn, so two never sit on top of each other.
  speed: {
    alertSeconds: 8,      // how long an alert or redeem card stays up (smaller thank-yous, like bits and follows, a little less)
    readSeconds: 20,      // cards with something to read: magazine pages, recipes, print ads, classifieds and horoscopes
    inOutSeconds: 1.2,    // how long a card takes to slide in or fade out (was about 0.3)
    gapSeconds: 2,        // the pause between one alert leaving and the next arriving
    flybySeconds: 14,     // how long a UFO or rocket takes to cross the screen (was 6.5)
    tickerSeconds: 90,    // one trip of the scrolling teletype along the bottom (was 38)
    chatInSeconds: 0.8,   // how gently a new chat line slides in (was 0.25)
    demoChatSeconds: 9    // the #demo page only: a fake chat line this often (was 3.5)
  },
  doItLadyClip: "clips/do-it-lady.mp4",   // drop your own short clip here (mp4 or webm)
  // Meme Machine: your own short clips. The viewer can type a name to pick one.
  memes: [
    // { name: "do it lady", file: "clips/do-it-lady.mp4" },
  ],

  // The TV plays the Lady K TV stations in tv/stations.js (names, groups and shows are all in that file).
  tvStart: "Rocket Club",       // the station the TV opens on (never Dial-Up Dreams)

  // Commercial Break redeem: screened vintage TV ads (played muted)
  ads: [
    { src: "https://archive.org/download/1956CommercialForKodakSignet40Camera/1956kodakSignet40.mp4", title: "Kodak Signet 40 camera", year: 1956, rights: "pd" },
    { src: "https://archive.org/download/UNIVAC-AD-2/UNIVAC2_512kb.mp4", title: "UNIVAC computer", year: 1956, rights: "pd" },
    { src: "https://archive.org/download/1959CommercialForBlackFlagInsectBomb/blackflag1959.mp4", title: "Black Flag insect bomb", year: 1959, rights: "pd" },
    { src: "https://archive.org/download/1960CommercialForoffInsectRepellent/off1960.mp4", title: "Off insect repellent", year: 1960, rights: "pd" }
  ],

  // Funny Old Ad redeem when look is "paper": US print ads from 1920 to 1930 (US public domain), copied from your station's ad collection
  printAds: [
    { file: "art/ads/Pandiculator1920A.jpg", title: "The Pandiculator", year: 1920 },
    { file: "art/ads/ListerineforDandruff1926A.jpg", title: "Listerine for dandruff", year: 1926 },
    { file: "art/ads/InectoHairColoring1925A.jpg", title: "Inecto hair coloring", year: 1925 },
    { file: "art/ads/ChemistryLabKit1921A.jpg", title: "Chemistry lab kit", year: 1921 },
    { file: "art/ads/MotorCamperandTourist1925A.jpg", title: "Motor Camper and Tourist", year: 1925 },
    { file: "art/ads/KissproofMakeup1927A.jpg", title: "Kissproof makeup", year: 1927 },
    { file: "art/ads/StandardPlumbingFixtures1928A.jpg", title: "Standard plumbing fixtures", year: 1928 },
    { file: "art/ads/JellO1922A.jpg", title: "Jell-O", year: 1922 },
    { file: "art/ads/MeadBicycles1923A.jpg", title: "Mead bicycles", year: 1923 },
    { file: "art/ads/GlenwoodStoves1922A.jpg", title: "Glenwood stoves", year: 1922 },
    { file: "art/ads/FlorenceOilCookStoves1920s.jpg", title: "Florence oil cook stoves", year: 1920 },
    { file: "art/ads/NationalOatsCereal1920A.jpg", title: "National Oats", year: 1920 },
    { file: "art/ads/KelloggsShreddedKrumbles1920A.jpg", title: "Kellogg's Shredded Krumbles", year: 1920 },
    { file: "art/ads/BlackJackChewingGum1923A.jpg", title: "Black Jack chewing gum", year: 1923 },
    { file: "art/ads/HarleyDavidsonMotorcycles1921A.jpg", title: "Harley-Davidson", year: 1921 },
    { file: "art/ads/Technicolor1930A.jpg", title: "Technicolor", year: 1930 },
    { file: "art/ads/WessonOil1926A.jpg", title: "Wesson Oil", year: 1926 },
    { file: "art/ads/GWashingtonsInstantCoffee1930A.jpg", title: "G. Washington's instant coffee", year: 1930 },
    { file: "art/ads/RoyalBakingPowder1920A.jpg", title: "Royal Baking Powder", year: 1920 },
    { file: "art/ads/EdisonMazdaLamps1920sA.jpg", title: "Edison Mazda lamps", year: 1920 }
  ],

  // Page redeems (Random Magazine Page, Vintage Recipe): real pages kept on this site in art/pages, picked at random,
  // checked by hand (adverts, pictures and recipes). Add a page by saving a copy there and adding it to "files".
  pages: [
    { kind: "recipe", files: ["art/pages/jello1924-002.jpg", "art/pages/jello1924-003.jpg", "art/pages/jello1924-004.jpg", "art/pages/jello1924-005.jpg", "art/pages/jello1924-006.jpg", "art/pages/jello1924-007.jpg", "art/pages/jello1924-008.jpg", "art/pages/jello1924-009.jpg", "art/pages/jello1924-010.jpg", "art/pages/jello1924-011.jpg", "art/pages/jello1924-012.jpg", "art/pages/jello1924-013.jpg", "art/pages/jello1924-014.jpg", "art/pages/jello1924-015.jpg", "art/pages/jello1924-017.jpg"], from: "A Jell-O Year, 1924", rights: "pd" },
    { kind: "recipe", files: ["art/pages/familyfare1950-028.jpg", "art/pages/familyfare1950-068.jpg", "art/pages/familyfare1950-073.jpg", "art/pages/familyfare1950-077.jpg", "art/pages/familyfare1950-089.jpg", "art/pages/familyfare1950-032.jpg"], from: "Family Fare, US Dept. of Agriculture, 1950", rights: "pd" },
    { kind: "magazine", files: ["art/pages/popmech1928-021.jpg", "art/pages/popmech1928-052.jpg", "art/pages/popmech1928-055.jpg", "art/pages/popmech1928-076.jpg", "art/pages/popmech1928-104.jpg", "art/pages/popmech1928-167.jpg", "art/pages/popmech1928-183.jpg", "art/pages/popmech1928-186.jpg", "art/pages/popmech1928-200.jpg", "art/pages/popmech1928-219.jpg", "art/pages/popmech1928-225.jpg", "art/pages/popmech1928-229.jpg", "art/pages/popmech1928-230.jpg", "art/pages/popmech1928-232.jpg"], from: "Popular Mechanics, December 1928", rights: "pd" },
    { kind: "magazine", files: ["art/pages/galaxy1952-144.jpg", "art/pages/galaxy1952-155.jpg", "art/pages/galaxy1952-158.jpg", "art/pages/galaxy1952-162.jpg"], from: "Galaxy Science Fiction, October 1952", rights: "pd" },
    { kind: "magazine", files: ["art/pages/galaxy1951-153.jpg", "art/pages/galaxy1951-160.jpg", "art/pages/galaxy1951-161.jpg", "art/pages/galaxy1951-162.jpg", "art/pages/galaxy1951-163.jpg"], from: "Galaxy Science Fiction, July 1951", rights: "pd" }
  ],


  // Vintage Horoscope redeem: real readings from "Heavenly Planets and the Future Revealed",
  // translated by George S. Wolf, Cleveland, 1892 (US public domain). Viewers can type their sign
  // or birth month; otherwise they get a random one. The book has no Aries reading, so that one
  // is put together from its March paragraph.
  horoscope: {
    from: "Heavenly Planets and the Future Revealed, 1892",
    signs: [
      { sign: "Aries", dates: "the last fourteen days of March to the first fourteen of April", months: ["aries", "march", "april"], lines: ["A boy born the last fourteen days of March, or the first fourteen days of April, is from nature warm and dry.", "He is careful with money but generous in business, and quick to anger.", "His lucky days are Monday and Thursday."] },
      { sign: "Taurus", dates: "the last fourteen days of April to the first fourteen of May", months: ["taurus", "may"], lines: ["He is well liked, and wants to be a soldier.", "He is likely to get rich from the efforts of his labor, providing he has a saving helpmate."] },
      { sign: "Gemini", dates: "the last fourteen days of May to the first fourteen of June", months: ["gemini", "june"], lines: ["He is a great deal thought of by strangers, and will fall in love with three of the gentle sex.", "He has great luck by rich people."] },
      { sign: "Cancer", dates: "the last fourteen days of June to the first fourteen of July", months: ["cancer", "july"], lines: ["He trades readily, and is lucky thereby."] },
      { sign: "Leo", dates: "the last fourteen days of July to the first fourteen of August", months: ["leo", "august"], lines: ["He has a very good memory.", "He is liked by all that know him."] },
      { sign: "Virgo", dates: "the last fourteen days of August to the first fourteen of September", months: ["virgo", "september"], lines: ["He lives an upright life, while he has pity for the fallen.", "He will fall in love with two women; he should marry at 27."] },
      { sign: "Libra", dates: "the last fourteen days of September to the first fourteen of October", months: ["libra", "october"], lines: ["He is a good genius; keeps his clothes in taste.", "He makes a good neighbor, and has pity for the poor."] },
      { sign: "Scorpio", dates: "the last fourteen days of October to the first fourteen of November", months: ["scorpio", "november"], lines: ["He is of an irritable nature; is lucky in things relating to war; likes politics.", "He keeps well clear of bad company, as he is easily misled, and will follow their example."] },
      { sign: "Sagittarius", dates: "the last fourteen days of November to the first fourteen of December", months: ["sagittarius", "december"], lines: ["He is a good talker, and is liked by the fair sex.", "He has a jolly nature, and loves to dance."] },
      { sign: "Capricorn", dates: "the last fourteen days of December to the first fourteen of January", months: ["capricorn", "january"], lines: ["He is a good worker and a good scholar; will keep a promise he makes.", "He loves music, and is hard to deal with in trade; gives good advice."] },
      { sign: "Aquarius", dates: "the last fourteen days of January to the first fourteen of February", months: ["aquarius", "february"], lines: ["He keeps his body clean, has dealings with many people, and gives good advice which may be relied upon.", "He is a good arithmetician, loves music and studies."] },
      { sign: "Pisces", dates: "the last fourteen days of February to the first fourteen of March", months: ["pisces"], lines: ["He likes drink but attends well to his work.", "He is a great lover of music and society, and does not bother about trifles."] }
    ]
  },

  // Vintage Classified redeem: single small ads cut out of Popular Mechanics, December 1928 (US public domain)
  classifieds: [
    { file: "art/classifieds/natural-body-brace.jpg", title: "The Natural Body Brace" },
    { file: "art/classifieds/neverknot-cord.jpg", title: "Neverknot, the cord that won't tangle" },
    { file: "art/classifieds/lost-my-job.jpg", title: "\"What would I do if I lost my job?\"" },
    { file: "art/classifieds/play-tune-10-minutes.jpg", title: "Play a tune in 10 minutes" },
    { file: "art/classifieds/automatic-window-washer.jpg", title: "The New Automatic window washer" },
    { file: "art/classifieds/magic-fluid.jpg", title: "New Magic Fluid does away with polish" },
    { file: "art/classifieds/rapid-paint.jpg", title: "The Payntgun" },
    { file: "art/classifieds/gas-eater.jpg", title: "Is your car a gas eater?" },
    { file: "art/classifieds/keystone-moviegraph.jpg", title: "Keystone Moviegraph home movie machine" }
  ],
  classifiedsFrom: "Popular Mechanics, December 1928",

  // ---------- THE LITTLE COMPUTER (game longplays) ----------
  // The C64 and NES recordings are CC BY-NC-ND (NonCommercial, NoDerivatives) by MontyMole. The early-2000s
  // ones are fan recordings: most give no license, and two carry the uploader's own label (CC BY, public domain
  // mark), which doesn't change who owns the game. The games themselves still belong to their publishers, so this
  // is the one part of the overlay that isn't clearly free to show. The monitor is muted, so no game music reaches
  // the stream, except while someone has used the Game Sound reward (gameSoundMinutes). lufs is each game's loudness, measured
  // from four 45-second samples, so the Game Sound reward can set it to soundLevel. Set games: [] to turn the computer off.
  games: [
    { id: "Longplay-SuperMarioBros_NES", title: "Super Mario Bros.", sys: "NES", year: 1985, lufs: -20.0 },
    { id: "Longplay-SuperMarioBros2_NES", title: "Super Mario Bros. 2", sys: "NES", year: 1988, lufs: -21.1 },
    { id: "Longplay-NinjaTurtles_NES", title: "Teenage Mutant Ninja Turtles", sys: "NES", year: 1989, lufs: -21.5 },
    { id: "Longplay-LastNinjaTrilogy_C64", title: "The Last Ninja Trilogy", sys: "C64", year: 1987, lufs: -17.0 },
    { id: "C64Gamevideoarchive150-ImpossibleMission", title: "Impossible Mission", sys: "C64", year: 1984, lufs: -30.0 },
    { id: "C64Gamevideoarchive93-BoulderDash", title: "Boulder Dash", sys: "C64", year: 1984, lufs: -20.0 },
    { id: "C64Gamevideoarchive91-BruceLee", title: "Bruce Lee", sys: "C64", year: 1984, lufs: -32.8 },
    { id: "C64Gamevideoarchive09-Pac-man", title: "Pac-Man", sys: "C64", year: 1983, lufs: -20.6 },
    { id: "C64Gamevideoarchive102-Ghostbusters", title: "Ghostbusters", sys: "C64", year: 1984, lufs: -27.6 },
    { id: "C64Gamevideoarchive24-Jumpman", title: "Jumpman", sys: "C64", year: 1983, lufs: -22.4 },
    { id: "C64Gamevideoarchive11-WizardOfWor", title: "Wizard of Wor", sys: "C64", year: 1983, lufs: -16.2 },
    { id: "C64Gamevideoarchive001-JupiterLander", title: "Jupiter Lander", sys: "C64", year: 1982, lufs: -16.7 },
    { id: "C64Gamevideoarchive105-SpyVsSpy", title: "Spy vs. Spy", sys: "C64", year: 1984, lufs: -23.0 },
    { id: "C64Gamevideoarchive160-Pitfall2", title: "Pitfall II", sys: "C64", year: 1984, lufs: -18.6 },
    { id: "C64Gamevideoarchive108-SpaceTaxi", title: "Space Taxi", sys: "C64", year: 1984, lufs: -21.5 },
    { id: "C64GVA281-LittleComputerPeople", title: "Little Computer People", sys: "C64", year: 1985, lufs: -20.1 },
    { id: "C64Gamevideoarchive33-MoonPatrol", title: "Moon Patrol", sys: "C64", year: 1983, lufs: -18.0 },
    { id: "C64GVA230-Paradroid", title: "Paradroid", sys: "C64", year: 1985, lufs: -23.5 },
    { id: "C64GVA299-WinterGames", title: "Winter Games", sys: "C64", year: 1985, lufs: -19.3 },
    { id: "C64Gamevideoarchive41-DonkeyKong", title: "Donkey Kong", sys: "C64", year: 1983, lufs: -17.3 },
    { id: "C64Gamevideoarchive120-MontezumasRevenge", title: "Montezuma's Revenge", sys: "C64", year: 1984, lufs: -20.1 },
    { id: "C64Gamevideoarchive37-DigDug", title: "Dig Dug", sys: "C64", year: 1983, lufs: -17.3 },
    { id: "C64Gamevideoarchive125-BurgerTime", title: "BurgerTime", sys: "C64", year: 1983, lufs: -23.8 },
    { id: "C64Gamevideoarchive12-Archon", title: "Archon", sys: "C64", year: 1983, lufs: -23.1 },
    // early 2000s (src picks the exact file; credit replaces gameCredit under the monitor)
    { id: "animal-crossing-nintendo-game-cube-pal-gameplay-full-game-longplay-with-traning-mode-part-01_202310", title: "Animal Crossing", sys: "GameCube", year: 2002, src: "https://archive.org/download/animal-crossing-nintendo-game-cube-pal-gameplay-full-game-longplay-with-traning-mode-part-01_202310/Animal%20Crossing%20Nintendo%20GameCube%20PAL%20Gameplay%20%28Full%20Game%20Longplay%20With%20Traning%20Mode%20Part%2001%29.ia.mp4", credit: "Longplay from archive.org \u00b7 CC BY 4.0", lufs: -24.0 },
    { id: "luigis-mansion-nintendo-game-cube-pal-60-gameplay-full-game-longplay", title: "Luigi's Mansion", sys: "GameCube", year: 2001, src: "https://archive.org/download/luigis-mansion-nintendo-game-cube-pal-60-gameplay-full-game-longplay/Luigi%27s%20Mansion%20Nintendo%20GameCube%20PAL%2060%20Gameplay%20%28Full%20Game%20Longplay%29.ia.mp4", credit: "Longplay from archive.org", lufs: -21.4 },
    { id: "Gamecube_Longplay_-_Pikmin_-_US", title: "Pikmin", sys: "GameCube", year: 2001, src: "https://archive.org/download/Gamecube_Longplay_-_Pikmin_-_US/Gamecube_Longplay_-_Pikmin_-_US.mp4", credit: "Longplay by DiggerandIndy", lufs: -21.9 },
    { id: "GameCube_Longplay-006-The_Legend_of_Zelda-The_Wind_Waker", title: "The Wind Waker", sys: "GameCube", year: 2003, src: "https://archive.org/download/GameCube_Longplay-006-The_Legend_of_Zelda-The_Wind_Waker/GameCube_Longplay-006-The_Legend_of_Zelda-The_Wind_Waker-Part8_512kb.mp4", credit: "Longplay by Longplays.net", lufs: -20.9 },
    { id: "Gamecube_Longplay_020_Viewtiful_Joe", title: "Viewtiful Joe", sys: "GameCube", year: 2003, src: "https://archive.org/download/Gamecube_Longplay_020_Viewtiful_Joe/Gamecube_Longplay_020_Viewtiful_Joe.mp4", credit: "Longplay by ScHlAuChi", lufs: -9.6 },
    { id: "DreamcastLongplay002JetSetRadio", title: "Jet Set Radio", sys: "Dreamcast", year: 2000, src: "https://archive.org/download/DreamcastLongplay002JetSetRadio/Dreamcast%20Longplay%20%5B002%5D%20Jet%20Set%20Radio.mp4", credit: "Longplay by RickyC", lufs: -11.9 },
    { id: "DreamcastLongplay029SpaceChannel5", title: "Space Channel 5", sys: "Dreamcast", year: 2000, src: "https://archive.org/download/DreamcastLongplay029SpaceChannel5/Dreamcast%20Longplay%20%5B029%5D%20Space%20Channel%205.mp4", credit: "Longplay by RickyC", lufs: -10.2 },
    { id: "DreamcastLongplay022SonicAdventure2", title: "Sonic Adventure 2", sys: "Dreamcast", year: 2001, src: "https://archive.org/download/DreamcastLongplay022SonicAdventure2/Dreamcast%20Longplay%20%5B022%5D%20Sonic%20Adventure%202.mp4", credit: "Longplay by RickyC", lufs: -10.1 },
    { id: "ps-2-longplay-fantavision-us", title: "FantaVision", sys: "PS2", year: 2000, src: "https://archive.org/download/ps-2-longplay-fantavision-us/PS2_Longplay_-_Fantavision_-_US.mp4", credit: "Longplay by MadMatty", lufs: -13.5 },
    { id: "PS2_Longplay_015_Okami", title: "Okami", sys: "PS2", year: 2006, src: "https://archive.org/download/PS2_Longplay_015_Okami/PS2_Longplay_015_Okami_Part_07_of_14.mp4", credit: "Longplay by PillsOfDeath", lufs: -16.8 },
    { id: "PS2_Longplay_081_Sly_Cooper_and_the_Thievius_Raccoonus", title: "Sly Cooper", sys: "PS2", year: 2002, src: "https://archive.org/download/PS2_Longplay_081_Sly_Cooper_and_the_Thievius_Raccoonus/PS2_Longplay_082_Sly_Cooper_and_the_Thievius_Raccoonus.mp4", credit: "Longplay by Johtto", lufs: -26.8 },
    { id: "Gameboy-Advance-Longplay-017-Chu-Chu-Rocket", title: "ChuChu Rocket!", sys: "GBA", year: 2001, src: "https://archive.org/download/Gameboy-Advance-Longplay-017-Chu-Chu-Rocket/Gameboy-Advance-Longplay-017-Chu-Chu-Rocket_512kb.mp4", credit: "Longplay by ScHlAuChi", lufs: -16.9 },
    { id: "Game_Boy_Advance_Longplay_032_Kirby_Nightmare_in_Dream_Land", title: "Kirby Nightmare in Dreamland", sys: "GBA", year: 2002, src: "https://archive.org/download/Game_Boy_Advance_Longplay_032_Kirby_Nightmare_in_Dream_Land/GBALongplay032_KirbyNightmareInDreamLand.mp4", credit: "Longplay by Tsunao", lufs: -18.5 },
    { id: "gameboyadvancelongplayharvestmoonfriendsofmineraltownus", title: "Harvest Moon: Mineral Town", sys: "GBA", year: 2003, src: "https://archive.org/download/gameboyadvancelongplayharvestmoonfriendsofmineraltownus/Game_Boy_Advance_Longplay_Harvest_Moon_-_Friends_of_Mineral_Town_-_US_-_03-04.mp4", credit: "Longplay by DiggerandIndy", lufs: -23.8 },
    { id: "Game_Boy_Advance_Longplay_008_Metroid_Fusion", title: "Metroid Fusion", sys: "GBA", year: 2002, src: "https://archive.org/download/Game_Boy_Advance_Longplay_008_Metroid_Fusion/Game_Boy_Advance_Longplay_008_Metroid_Fusion_512kb.mp4", credit: "Longplay by Tarosan", lufs: -10.7 }
  ],
  gameCredit: "Longplay by MontyMole · CC BY-NC-ND",   // shown for games without their own credit

  // ---------- THE RADIO (!radio turns it on; !radio rainy picks a station) ----------
  //  "youtube"   = one of Lofi Girl's 24/7 live radios, played by radio.html (station: lofigirl, rainy, synth or house).
  //                If YouTube won't play it, the radio switches to the station named in "fallback".
  //  "archive"   = an archive.org album with a license checked by hand (credit shows on hover in the taskbar).
  //  "files"     = your own files in the music folder, such as free StreamBeats tracks. List them by name.
  radio: [
    { name: "Lofi Girl", type: "youtube", station: "lofigirl", fallback: "Lofi Album", credit: "Provided by Lofi Girl (youtube.com/@LofiGirl)" },
    { name: "Lofi Girl Rainy", type: "youtube", station: "rainy", fallback: "Lofi Album", credit: "Provided by Lofi Girl" },
    { name: "Lofi Girl Synth", type: "youtube", station: "synth", fallback: "Lofi Album", credit: "Provided by Lofi Girl" },
    { name: "Lofi Album", type: "archive", id: "loyalty-freak-music-lofi-ambient-songs", lufs: -13.4, credit: "Lofi Ambient Songs by Loyalty Freak Music (CC0, public domain)" },
    { name: "Podcast Beats", type: "archive", id: "MusicForPodcasts04", lufs: -15.2, credit: "Music for Podcasts 4 by Lee Rosevere (CC BY 3.0)" },
    { name: "My Music", type: "files", files: [ /* "music/your-track.mp3", */ ], credit: "Your own music folder" },
    // The decade stations: nonstop, shuffled, from archive.org. Their songs are in radio/decades.js; add your own on my-radio.html.
    { name: "40s & 50s", type: "decades", station: "40s-50s", fallback: "Lofi Girl" },
    { name: "60s & 70s", type: "decades", station: "60s-70s", fallback: "Lofi Girl" },
    { name: "80s & 90s", type: "decades", station: "80s-90s", fallback: "Lofi Girl" }
  ],
  // "Change the Channel" moves through these while the radio is on (and the TV stations while the TV is on)
  radioDial: ["Lofi Girl", "40s & 50s", "60s & 70s", "80s & 90s"],
  radioStart: "Lofi Girl",       // the radio is on when the overlay starts

  // Commercial Break reward in the gaming layout: the game's sound comes from OBS and can't be paused, so the ad plays
  // under it at the same level as the music there (gameSoundLevel). A number from 0 to 1 here sets it on its own.
  commercialSoundInGame: null,

  // ---------- THE LOOK ----------
  // "black" (an ink black wall, Lady K's pick on Dec 30, with the same rusty red and cream and her ads below),
  // "paint" (the gold and olive painted wall used before; put "paint" here to bring it back), "afterdark" (dark wall in
  // Mondo 2000 colors, drawn for Lady K, with Lady K's own ads) or "paper" (the old look: the background below and the
  // 1920s print ads). The Starting Soon, Be Right Back and credits screens and the covers follow it too.
  look: "black",
  // Lady K's ads in the "paint" colors (the "black" look uses them too)
  paintAds: [
    { file: "art/paint/ad-prints.png", title: "Lady K prints" },
    { file: "art/paint/ad-doodle.png", title: "Request a doodle" },
    { file: "art/paint/ad-mornings.png", title: "Early mornings" },
    { file: "art/paint/ad-sayhi.png", title: "Say hi in chat" }
  ],
  // Lady K's own ads, shown by the "Word From Our Sponsor" reward when look is "afterdark"
  houseAds: [
    { file: "art/afterdark/ad-prints.png", title: "Lady K prints" },
    { file: "art/afterdark/ad-doodle.png", title: "Request a doodle" },
    { file: "art/afterdark/ad-mornings.png", title: "Early mornings" },
    { file: "art/afterdark/ad-sayhi.png", title: "Say hi in chat" }
  ],
  // The wall: "pasteup" (old newsprint), "fancyfree" (1956 Westinghouse laminate, dark) or "stars" (1941 catalog stars).
  background: "pasteup",
  // The red name plate on the iPad's chrome frame. Leave both "" for no plate.
  frameLabel: "HeyLadyK",
  frameTagline: "",
  // The words in the taskbar tray, bottom right.
  trayText: "MIC OFF \u00b7 TYPE IN CHAT",
  // Whole Galaxy covers (1951 to 1952, public domain) taped round the edges: [cover, x, y, width, tilt].
  // Covers: ship, rocketship, robot, shocked, kids, zeppelin, taxi, city, camera.
  // The gaming scene (?game=1): where the big monitor frame sits. The game capture's spot follows from it:
  // x = x + 85 * scale, y = y + 47 * scale, size 252 * scale by 214 * scale (318, 166, 806 x 685 with these numbers).
  // The longplays on the monitor change by themselves: a random game every this many minutes, every game once before
  // any repeats. Viewers can't change them; you and your mods can type !game (or !game kirby, !game gba).
  gameMinutes: 20,
  gameFrame: { x: 46, y: 16, scale: 3.2 },
  // The Flying Saucer reward flies art/saucer.webp (set saucerArt to use another cut-out picture).
  decorations: [["robot", 1786, 14, 120, 6], ["ship", 1790, 218, 114, -5]],
  // Lady K's own art in the two taped frames at the top right, in place of the covers above. One frame changes every
  // artMinutes, taking turns, every piece once before any repeats. Small web copies only (300 x 375); add more to the list.
  wallArt: ["art/wall-art/art-01.webp", "art/wall-art/art-02.webp", "art/wall-art/art-03.webp", "art/wall-art/art-04.webp",
            "art/wall-art/art-05.webp", "art/wall-art/art-06.webp", "art/wall-art/art-07.webp",
            "art/wall-art/art-08.webp", "art/wall-art/art-09.webp", "art/wall-art/art-10.webp", "art/wall-art/art-11.webp",
            "art/wall-art/art-12.webp", "art/wall-art/art-13.webp", "art/wall-art/art-14.webp",
            "art/wall-art/art-15.webp", "art/wall-art/art-16.webp", "art/wall-art/art-17.webp", "art/wall-art/art-18.webp",
            "art/wall-art/art-19.webp", "art/wall-art/art-20.webp", "art/wall-art/art-21.webp",
            "art/wall-art/art-22.webp", "art/wall-art/art-23.webp"],
  artMinutes: 5,
  // THE NEW! FRAME: the right-hand art frame shows the shop's NEW! collection instead, one product at a time, changing every
  // `seconds`. The list comes from the shop-alerts Worker (it needs FOURTHWALL_STOREFRONT_TOKEN in Cloudflare, typed in by
  // Lady K as a Secret) and is read again every `refreshMinutes`. Until there is something to show, the art stays in that frame.
  // inGame: false (Lady K's choice) keeps the gaming layout's two small frames as art; true puts a small NEW! frame there. on: false turns it all off.
  shopFrame: { on: true, seconds: 30, refreshMinutes: 30, inGame: false, title: "NEW!" },

  // ---------- THE THREE SCREENS: starting.html, brb.html and credits.html (one OBS scene each) ----------
  // You and your mods can change these from chat while live: !playing Okami (the game's name, on the gaming screens)
  // · !brb 5 · !nextshow Saturday, 7 AM (!nextshow off hides that line) · !credits hide name · !credits new (a fresh tally)
  screens: {
    // Starting Soon's words. A blank line in startingText starts a new paragraph.
    startingTitle: "Lady K is streaming soon",
    startingText: "She's a self-taught artist inspired by neotrad tattoo, lowbrow and rubber hose cartoons.\n\nHer mic is usually off, because she streams in the morning while her family is asleep. Hang out, watch some TV and say hello in chat!",
    coverStartingLine: "Lady K is getting her pencils ready. Say hello in chat!",   // the Starting Soon cover over the iPad picture (cover.html, !starting)
    startingGameLine: "This morning she's playing {game}.",   // the gaming version (?game=1), once you've typed !playing and the game's name
    startingStation: "",       // the TV station Starting Soon plays; blank = the one the overlay's TV was last on (never Dial-Up Dreams)
    artSeconds: 20,            // your art changes this often on Starting Soon (12 seconds on the credits)
    chatSeconds: 40,           // a chat line stays on Starting Soon and BRB this long
    radio: "lofigirl",         // the Lofi Girl station BRB and the credits play ("off" for none). It stops while commercials play.
    brbCardSeconds: 15,        // Be Right Back shows the Please Stand By card with lofi this long, then the commercials start
    brbFlashSeconds: 3,        // the card flashes up this long between commercials
    brbArtEvery: 4,            // every 4th break in the commercials is a piece of your art instead...
    brbArtSeconds: 8,          // ...shown this long, with no sound
    // Be Right Back's commercials: { src, title, year, lufs, secs }. lufs is each one's measured loudness, so all play at the even level.
    // 29 from the 1950s and 60s (their archive.org pages carry a public-domain mark, set by the uploaders) and 16 from the 1990s
    // (still under copyright, so more likely to draw a claim). No tobacco, alcohol, phone numbers or demeaning ads. All play from the Archive.
    commercials90s: true,        // false takes the 1990s ones out
    commercials: [
    { src: "https://archive.org/download/Dove_Soap/Dove_Commercial_512kb.mp4", title: "Dove soap", year: 1957, lufs: -14.4, secs: 49 },
    { src: "https://archive.org/download/RemingtonRand2/RemingtonShaver21Feb1954_512kb.mp4", title: "Remington shaver", year: 1954, lufs: -13.3, secs: 125 },
    { src: "https://archive.org/download/1958TelevisionCommercialForkodakHomeMovieCamera/Kodak4June1958_512kb.mp4", title: "Kodak movie camera", year: 1958, lufs: -13.5, secs: 64 },
    { src: "https://archive.org/download/Video-Ranger_ring/Video-Ranger_ring_512kb.mp4", title: "Video Ranger ring", year: 1950, lufs: -16.3, secs: 83 },
    { src: "https://archive.org/download/1960CommercialForHartzMountainCatYummies/HartzMountain1960.mp4", title: "Hartz Mountain Cat Yummies", year: 1960, lufs: -14.7, secs: 75 },
    { src: "https://archive.org/download/1959ClassicTelevisionCommercialForbrownieStarflashCamera/Kodak1959_512kb.mp4", title: "Kodak Brownie Starflash", year: 1959, lufs: -11.0, secs: 72 },
    { src: "https://archive.org/download/1968-sugardale-hot-dog-wieners/1968%20Sugardale%20Hot%20Dog%20Wieners.ia.mp4", title: "Sugardale hot dogs", year: 1968, lufs: -28.0, secs: 30 },
    { src: "https://archive.org/download/Remington1955/RemingtonRandOctober2nd1955_512kb.mp4", title: "Remington shaver", year: 1955, lufs: -16.5, secs: 109 },
    { src: "https://archive.org/download/Mokuba_Is_Cuddly_and_Loves_Classic_TV/Coca-Cola_3_512kb.mp4", title: "Coca-Cola", year: 1953, lufs: -13.4, secs: 103 },
    { src: "https://archive.org/download/1965ClassicCommercialForcueToothpaste/Cue_Toothpaste_512kb.mp4", title: "Cue toothpaste", year: 1965, lufs: -12.5, secs: 66 },
    { src: "https://archive.org/download/marinelandcarnival1965/marinelandcarnival1965.mp4", title: "Marineland Carnival", year: 1965, lufs: -22.4, secs: 61 },
    { src: "https://archive.org/download/Coke_Commercial/Coke_Commercial_512kb.mp4", title: "Coca-Cola", year: 1954, lufs: -13.9, secs: 57 },
    { src: "https://archive.org/download/Classic1965CommercialForArridDeodorant/Arrid_deodorant_512kb.mp4", title: "Arrid deodorant", year: 1965, lufs: -10.5, secs: 64 },
    { src: "https://archive.org/download/MicrinMouthw_2/MicrinMouthw_2_512kb.mp4", title: "Micrin mouthwash", year: 1960, lufs: -23.9, secs: 61 },
    { src: "https://archive.org/download/FolgersCoffe/FolgersCoffe_512kb.mp4", title: "Folgers coffee", year: 1960, lufs: -20.2, secs: 60 },
    { src: "https://archive.org/download/October5-1952-Shampoo/FinesseOctober5-1952_512kb.mp4", title: "Finesse shampoo", year: 1952, lufs: -12.6, secs: 96 },
    { src: "https://archive.org/download/Beech-NutBab/Beech-NutBab_512kb.mp4", title: "Beech-Nut baby food", year: 1960, lufs: -22.0, secs: 60 },
    { src: "https://archive.org/download/1958ClassicKodakMovieCameraCommercialno2Of3/Kodak2_512kb.mp4", title: "Kodak movie gift kit", year: 1958, lufs: -13.7, secs: 81 },
    { src: "https://archive.org/download/Better_Than_The_Betty_Hutton_Show/Sugar_Smacks_Cereal_512kb.mp4", title: "Kellogg's Sugar Smacks", year: 1954, lufs: -15.7, secs: 138 },
    { src: "https://archive.org/download/Zarbon_Eats_Little_Children/Coca-Cola_5_512kb.mp4", title: "Coca-Cola", year: 1955, lufs: -13.7, secs: 110 },
    { src: "https://archive.org/download/Mary_Hartline_doll/Mary_Hartline_Doll_512kb.mp4", title: "Mary Hartline doll", year: 1954, lufs: -16.5, secs: 91 },
    { src: "https://archive.org/download/1958_Chicken_Butt/Pudding_512kb.mp4", title: "Jell-O pudding", year: 1958, lufs: -13.1, secs: 64 },
    { src: "https://archive.org/download/GE_Dish_Washer/GE_Dish-Washer_512kb.mp4", title: "GE dishwasher", year: 1952, lufs: -18.0, secs: 74 },
    { src: "https://archive.org/download/Roast_Lamb_with_Gravy/Coca-Cola_4_512kb.mp4", title: "Coca-Cola", year: 1954, lufs: -15.3, secs: 78 },
    { src: "https://archive.org/download/Blue_Cheer/Cheer_512kb.mp4", title: "Blue Cheer", year: 1955, lufs: -12.6, secs: 64 },
    { src: "https://archive.org/download/Cheerios1960/Cheerios1960_512kb.mp4", title: "Cheerios and V-8", year: 1960, lufs: -17.6, secs: 61 },
    { src: "https://archive.org/download/Wonderfu1960/Wonderfu1960_512kb.mp4", title: "Ford", year: 1960, lufs: -16.6, secs: 182 },
    { src: "https://archive.org/download/UNIVAC-AD-2/UNIVAC2_512kb.mp4", title: "UNIVAC computer", year: 1956, lufs: -18.8, secs: 28 },
    { src: "https://archive.org/download/videoplayback_20231223_1559/videoplayback.mp4", title: "Kool-Aid", year: "1950s", lufs: -6.2, secs: 59 },
    { src: "https://archive.org/download/1992-almond-m-ms-commercial/1992%20Almond%20M%26M%27s%20Commercial.mp4", title: "Almond M&M's", year: 1992, lufs: -12.6, secs: 15, nineties: true },
    { src: "https://archive.org/download/1992-ertl-bumble-ball-commercial/1992%20Ertl%20Bumble%20Ball%20Commercial.mp4", title: "Ertl Bumble Ball", year: 1992, lufs: -12.4, secs: 30, nineties: true },
    { src: "https://archive.org/download/CLE-014_387553-388453/387553_Energizer-Bunny-Evades-King-Kong-Commercial-CBS-WJW8_1993-12-22.ia.mp4", title: "Energizer Bunny", year: 1993, lufs: -26.6, secs: 30, nineties: true },
    { src: "https://archive.org/download/CLE-014_406942-407920/406942_Duplo-Building-Blocks-Commercial-CBS-WJW-8_1993-12-22.ia.mp4", title: "Duplo blocks", year: 1993, lufs: -26.9, secs: 33, nineties: true },
    { src: "https://archive.org/download/1990-sears-bob-villa-craftsman-quality-sale-tv-commercial/1990%20Sears%20_Bob%20Villa%20-%20Craftsman%20Quality%20Sale_%20TV%20Commercial.mp4", title: "Sears Craftsman", year: 1990, lufs: -13.9, secs: 30, nineties: true },
    { src: "https://archive.org/download/MNN-001_157936-158854/157936_Old-Navy-Tie-Dye-Commercial-KMSP-UPN-9_1999-05-23.ia.mp4", title: "Old Navy tie-dye", year: 1999, lufs: -28.8, secs: 31, nineties: true },
    { src: "https://archive.org/download/MNN-001_364734-365634/364734_Garden-Claw-Commercial-KMWB-WB-23_1999-05-24.ia.mp4", title: "Garden Claw", year: 1999, lufs: -28.9, secs: 30, nineties: true },
    { src: "https://archive.org/download/1997-at-t-pocket-net-service-commercial/1997%20AT%26T%20PocketNet%20Service%20Commercial.ia.mp4", title: "AT&T PocketNet", year: 1997, lufs: -33.3, secs: 62, nineties: true },
    { src: "https://archive.org/download/1998-blockbuster-dancing-vhs-tapes-commercial/1998%20Blockbuster%20-%20Dancing%20VHS%20Tapes%20Commercial.ia.mp4", title: "Blockbuster video", year: 1998, lufs: -33.3, secs: 30, nineties: true },
    { src: "https://archive.org/download/1998-snapple-you-win-nothing-commercial/1998%20Snapple%20-%20You%20Win%20Nothing%20Commercial.ia.mp4", title: "Snapple", year: 1998, lufs: -32.3, secs: 30, nineties: true },
    { src: "https://archive.org/download/ibm_20210529/IBM.mp4", title: "IBM PS/2 computer", year: 1990, lufs: -12.0, secs: 30, nineties: true },
    { src: "https://archive.org/download/1997-circuit-city-presidents-day-sale-commercial/1997%20Circuit%20City%20Presidents_%20Day%20Sale%20Commercial.mp4", title: "Circuit City", year: 1997, lufs: -34.1, secs: 26, nineties: true },
    { src: "https://archive.org/download/1996-fruitopia-strawberry-passion-awareness-flavor-commercial/1996%20Fruitopia%20Strawberry%20Passion%20Awareness%20Flavor%20Commercial.mp4", title: "Fruitopia", year: 1996, lufs: -12.8, secs: 30, nineties: true },
    { src: "https://archive.org/download/CLE-B05_208952-209853/208952_Bissell-Power-Steamer-Commercial-HGTV_1998-10-06.ia.mp4", title: "Bissell Power Steamer", year: 1998, lufs: -28.7, secs: 30, nineties: true },
    { src: "https://archive.org/download/1991-crystal-light-pink-grapefruit-cool-your-thirst-tv-commercial/1991%20Crystal%20Light%20Pink%20Grapefruit%20_Cool%20your%20thirst_%20TV%20Commercial.mp4", title: "Crystal Light", year: 1991, lufs: -12.5, secs: 31, nineties: true },
    { src: "https://archive.org/download/1997-colgate-mount-rushmore-commercial/1997%20Colgate%20Mount%20Rushmore%20Commercial.mp4", title: "Colgate", year: 1997, lufs: -33.3, secs: 15, nineties: true }
    ]
  },
  credits: {
    shop: "heyladyk-shop.fourthwall.com",
    nextShow: "Next show: Friday at 6 AM, Saturday and Sunday at 7 AM Pacific. Follow so you don't miss it.",   // !nextshow in chat puts a real date in its place
    topChatters: 5,
    speed: 30,                 // pixels a second
    holdSeconds: 40,           // the thank-you card stays this long, then the credits roll again with the latest names
    hideNames: [],             // names never in the credits. Common bots and your own account are left out already.
    sameStreamMinutes: 30      // back on air within this many minutes (a crash or restart): the same tally carries on
  }
};
