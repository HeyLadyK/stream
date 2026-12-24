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
    tape: 45, game: 60, radio: 60, ufo: 20, static: 120, rocket: 30, vote: 300, everyone: 4
  },
  pollEveryMinutes: 0,          // 0 = votes only start when someone asks (!vote) or redeems; a number starts one that often
  pollSeconds: 60,
  reactorGoal: 120,             // chat messages (bits count extra) to fill the Atomic Reactor

  // Channel point rewards. Make each reward in Twitch with "Require viewer to enter text" ticked:
  // that's the only way an overlay can see a redemption without logging in to your account.
  // Then type !bind sticky (or the effect's name) in chat and redeem it once. Or paste the reward
  // id here: "1234-abcd-...": "sticky".
  redeems: {},

  // Streamer.bot: with it, any reward works (text box or not), follows show up, and the overlay can
  // talk back in chat. In Streamer.bot: Servers/Clients > WebSocket Server > turn it on (default
  // 127.0.0.1, port 8080). If you set a password there, put it here too.
  streamerbot: { on: true, url: "ws://127.0.0.1:8080/", password: "", sayAction: "" },
  // sayAction: the name of a Streamer.bot action with one sub-action, "Twitch > Chat > Send Message to
  // Channel", message %message%. Leave it "" and the overlay only answers on screen.

  // Name your Twitch rewards exactly like this and they work with no extra step (matched by title):
  redeemTitles: {
    "Sticky Note": "sticky", "Vote on the Next Tape": "vote", "Incoming Transmission": "transmission", "Change the Channel": "channel",
    "Launch a Rocket": "rocket", "Join the Crew": "crew", "Hydrate Lady K": "hydrate", "Please Stand By": "static",
    "Do It, Lady!": "doitlady", "Funny Old Ad": "ad", "Commercial Break": "commercial", "Flying Saucer": "ufo",
    "Random Magazine Page": "magazine", "Vintage Classified": "classified", "Vintage Recipe": "recipe",
    "Vintage Horoscope": "horoscope", "Meme Machine": "meme", "TV or Radio": "sound", "TV or Radio Sound": "sound",
    "Fart": "fart"   // change "Fart" to your fart reward's exact title in Twitch; your Streamer.bot sound stays as it is
  },
  // ---------- SOUND ----------
  // TV on or Radio on: !tv turns the TV sound on and the radio off, !radio the other way round.
  // The "TV or Radio" reward swaps between them. Volumes go from 0 to 1.
  volumes: { tv: 1, radio: 1, alerts: 0.6 },
  tvVolume: 0.8,
  tvPictureWhenRadio: "play",   // "play": the TV picture keeps going with no sound while the radio is on; "dark": the screen goes dark

  // One short sound per alert, a little under the music. Swap a file, or put "" to silence one.
  // The fart stays silent here, since your own sound plays from Streamer.bot.
  alertSounds: {
    "hydrate": "sounds/hydrate.mp3",
    "sticky": "sounds/sticky.mp3",
    "transmission": "sounds/transmission.mp3",
    "channel": "sounds/channel.mp3",
    "rewind": "sounds/rewind.mp3",
    "rocket": "sounds/rocket.mp3",
    "ufo": "sounds/ufo.mp3",
    "static": "sounds/static.mp3",
    "crew": "sounds/crew.mp3",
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
    "poll": "sounds/poll.mp3"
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
    "crew": { file: "art/alerts/crew.jpg", source: "Boys' Life, February 1928", what: "Boy Scouts marching with flag, drum and fife" },
    "fart": { file: "art/alerts/fart.jpg", source: "Liberty, April 17 1926", what: "'The Loud Speaker': a couple wincing as a man barges in with a radio horn" },
    "horoscope": { file: "art/alerts/horoscope.jpg", source: "Collier's, January 1 1910", what: "Wheel of the zodiac signs" }
  },

  // ---------- SPEEDS (all in seconds) ----------
  // Bigger numbers are slower. Alerts and redeems wait their turn, so two never sit on top of each other.
  speed: {
    alertSeconds: 18,     // how long an alert or redeem card stays up (was 9); bigger cards like pages and horoscopes stay about twice as long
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

  // ---------- THE VCR (archive.org) ----------
  // id = the archive.org identifier (the part after /details/). The overlay looks up the video file
  // itself. src = a direct file link instead. Played muted, with the VHS look on top.
  tapes: [
    { cat: "90s", id: "voyager_grand_tour", title: "Voyager: Grand Tour", year: 1990, rights: "pd", source: "NASA with Martin Marietta (made for NASA)" },
    { cat: "90s", id: "physics_of_toys_in_space", title: "Physics of Toys in Space", year: 1993, rights: "pd", source: "NASA" },
    { cat: "90s", id: "images_of_earth_and_space", title: "Images of Earth and Space", year: 1996, rights: "pd", source: "NASA Goddard" },
    { cat: "90s", id: "go_for_assembly", title: "Go For Assembly", year: 1997, rights: "pd", source: "NASA" },
    { cat: "90s", id: "mars_the_movie", title: "Mars, The Movie", year: 1998, rights: "pd", source: "NASA / JPL" },
    { cat: "80s", id: "voyager_2_encounter_with_neptune", title: "Voyager 2: Neptune Encounter", year: 1989, rights: "pd", source: "NASA" },
    { cat: "80s", id: "return_to_space", title: "Return to Space: STS-26", year: 1988, rights: "pd", source: "NASA" },
    { cat: "80s", id: "comet_halley_returns", title: "Comet Halley Returns", year: 1986, rights: "pd", source: "NASA" },
    { cat: "80s", id: "our_star_the_sun", title: "Journey Through the Solar System: Our Star the Sun", year: 1982, rights: "pd", source: "NASA" },
    { cat: "80s", id: "skylab_zero-g", title: "Skylab: Zero G", year: 1980, rights: "pd", source: "NASA" },
    // 1950s space-age TV (copyright not renewed)
    { cat: "50s", src: "https://archive.org/download/SpacePatrol-InterplanetarySmugglers1952/Space_patrol_Smugglers_06_28_1952.ia.mp4", item: "SpacePatrol-InterplanetarySmugglers1952", title: "Space Patrol: Interplanetary Smugglers", year: 1952, rights: "pd", source: "Space Patrol (ABC)" },
    { cat: "50s", src: "https://archive.org/download/tomCorbettSpaceCadet-RunawayRocket1954/Tom_Corbett_Runaway_Rocket_05_22_54_512kb.mp4", item: "tomCorbettSpaceCadet-RunawayRocket1954", title: "Tom Corbett, Space Cadet: Runaway Rocket", year: 1954, rights: "pd", source: "Tom Corbett, Space Cadet" },
    { cat: "50s", src: "https://archive.org/download/FlashGordon-ThePlanetOfDeath-1954/FlashGordon101-ThePlanetOfDeath_512kb.mp4", item: "FlashGordon-ThePlanetOfDeath-1954", title: "Flash Gordon: The Planet of Death", year: 1954, rights: "pd", source: "Flash Gordon (1954 TV)" },
    { cat: "50s", src: "https://archive.org/download/rockyJonesSpaceRangerBeyondTheCurtainOfSpace1954/Beyond_the_curtain_of_space_II_4-17-54.ia.mp4", item: "rockyJonesSpaceRangerBeyondTheCurtainOfSpace1954", title: "Rocky Jones: Beyond the Curtain of Space", year: 1954, rights: "pd", source: "Rocky Jones, Space Ranger" },
    { cat: "50s", src: "https://archive.org/download/sf-theatre-s-01-e-16-stones-began-to-move/SF-Theatre-S01E01-Beyond.mp4", title: "Science Fiction Theatre: Beyond", year: 1955, rights: "pd", source: "Science Fiction Theatre" },
    { cat: "50s", src: "https://archive.org/download/sf-theatre-s-01-e-16-stones-began-to-move/SF-Theatre-S01E04-Y-O-R-D.mp4", title: "Science Fiction Theatre: Y.O.R.D.", year: 1955, rights: "pd", source: "Science Fiction Theatre" },
    { cat: "50s", src: "https://archive.org/download/sf-theatre-s-01-e-16-stones-began-to-move/SF-Theatre-S01E05-Stranger-in-the-Desert.mp4", title: "Science Fiction Theatre: Stranger in the Desert", year: 1955, rights: "pd", source: "Science Fiction Theatre" },
    { cat: "50s", src: "https://archive.org/download/sf-theatre-s-01-e-16-stones-began-to-move/SF-Theatre-S01E20-Negative-Man.mp4", title: "Science Fiction Theatre: The Negative Man", year: 1955, rights: "pd", source: "Science Fiction Theatre" },
    { cat: "50s", src: "https://archive.org/download/tales.of.tomorrow.s02/tales.of.tomorrow.s01e43.ice.from.space.dvdrip.xvid-sprinter.mp4", title: "Tales of Tomorrow: Ice from Space", year: 1952, rights: "pd", source: "Tales of Tomorrow" },
    { cat: "50s", src: "https://archive.org/download/tales-of-tomorrow/Tales%20of%20Tomorrow%20S01%20E39%20Appointment%20On%20Mars.ia.mp4", title: "Tales of Tomorrow: Appointment on Mars", year: 1952, rights: "pd", source: "Tales of Tomorrow" },
    { cat: "50s", src: "https://archive.org/download/tales-of-tomorrow/Tales%20of%20tomorrow%20S01%20E10%20Test%20Flight.ia.mp4", title: "Tales of Tomorrow: Test Flight", year: 1951, rights: "pd", source: "Tales of Tomorrow" },
    { cat: "50s", src: "https://archive.org/download/talesOfTomorrow-Blunder1951/ToT_Blunder_08_10_1951.ia.mp4", title: "Tales of Tomorrow: Blunder", year: 1951, rights: "pd", source: "Tales of Tomorrow" },
    { cat: "50s", src: "https://archive.org/download/GracieAllenSpaceGirls/GracieRocketGirls.ia.mp4", title: "Burns and Allen: the Space Patrol kids visit", year: 1951, rights: "pd", source: "The George Burns and Gracie Allen Show" }
    // Add your own 80s/90s finds like this. Most home-taped TV on archive.org isn't licensed, so mark it "unclear":
    // { cat: "80s", id: "some-archive-identifier", title: "What it is", year: 1987, rights: "unclear", source: "who made it" },
  ],

  // Commercial Break redeem: screened vintage TV ads (played muted)
  ads: [
    { src: "https://archive.org/download/1956CommercialForKodakSignet40Camera/1956kodakSignet40.mp4", title: "Kodak Signet 40 camera", year: 1956, rights: "pd" },
    { src: "https://archive.org/download/UNIVAC-AD-2/UNIVAC2_512kb.mp4", title: "UNIVAC computer", year: 1956, rights: "pd" },
    { src: "https://archive.org/download/1959CommercialForBlackFlagInsectBomb/blackflag1959.mp4", title: "Black Flag insect bomb", year: 1959, rights: "pd" },
    { src: "https://archive.org/download/1960CommercialForoffInsectRepellent/off1960.mp4", title: "Off insect repellent", year: 1960, rights: "pd" }
  ],

  // Funny Old Ad redeem: US print ads from 1920 to 1930 (US public domain), copied from your station's ad collection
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

  // Page redeems: a random real page from a scanned magazine or booklet on archive.org.
  // range = page numbers to pick from; fromEnd = pages counted back from the last one.
  pages: [
    { kind: "recipe", id: "jello-1924-year", range: [2, 17], from: "A Jell-O Year, 1924", rights: "pd" },
    { kind: "recipe", id: "familyfarefoodma00unit", range: [20, 95], from: "Family Fare, US Dept. of Agriculture, 1950", rights: "pd" },
    { kind: "magazine", id: "sim_popular-mechanics_1928-12_50_6", range: [12, 240], from: "Popular Mechanics, December 1928", rights: "pd" },
    { kind: "magazine", id: "galaxymagazine-1952-10", fromEnd: [2, 8], from: "Galaxy Science Fiction, October 1952", rights: "pd" },
    { kind: "magazine", id: "galaxymagazine-1951-07", fromEnd: [2, 8], from: "Galaxy Science Fiction, July 1951", rights: "pd" },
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
  // The recordings are CC BY-NC-ND (NonCommercial, NoDerivatives) by MontyMole. The games themselves
  // still belong to their publishers, so this is the one part of the overlay that isn't clearly free to
  // show. Set games: [] to turn the computer off.
  games: [
    { id: "Longplay-SuperMarioBros_NES", title: "Super Mario Bros.", sys: "NES", year: 1985 },
    { id: "Longplay-SuperMarioBros2_NES", title: "Super Mario Bros. 2", sys: "NES", year: 1988 },
    { id: "Longplay-NinjaTurtles_NES", title: "Teenage Mutant Ninja Turtles", sys: "NES", year: 1989 },
    { id: "Longplay-LastNinjaTrilogy_C64", title: "The Last Ninja Trilogy", sys: "C64", year: 1987 },
    { id: "C64Gamevideoarchive150-ImpossibleMission", title: "Impossible Mission", sys: "C64", year: 1984 },
    { id: "C64Gamevideoarchive93-BoulderDash", title: "Boulder Dash", sys: "C64", year: 1984 },
    { id: "C64Gamevideoarchive91-BruceLee", title: "Bruce Lee", sys: "C64", year: 1984 },
    { id: "C64Gamevideoarchive09-Pac-man", title: "Pac-Man", sys: "C64", year: 1983 },
    { id: "C64Gamevideoarchive102-Ghostbusters", title: "Ghostbusters", sys: "C64", year: 1984 },
    { id: "C64Gamevideoarchive24-Jumpman", title: "Jumpman", sys: "C64", year: 1983 },
    { id: "C64Gamevideoarchive11-WizardOfWor", title: "Wizard of Wor", sys: "C64", year: 1983 },
    { id: "C64Gamevideoarchive001-JupiterLander", title: "Jupiter Lander", sys: "C64", year: 1982 },
    { id: "C64Gamevideoarchive105-SpyVsSpy", title: "Spy vs. Spy", sys: "C64", year: 1984 },
    { id: "C64Gamevideoarchive160-Pitfall2", title: "Pitfall II", sys: "C64", year: 1984 },
    { id: "C64Gamevideoarchive108-SpaceTaxi", title: "Space Taxi", sys: "C64", year: 1984 },
    { id: "C64GVA281-LittleComputerPeople", title: "Little Computer People", sys: "C64", year: 1985 },
    { id: "C64Gamevideoarchive33-MoonPatrol", title: "Moon Patrol", sys: "C64", year: 1983 },
    { id: "C64GVA230-Paradroid", title: "Paradroid", sys: "C64", year: 1985 },
    { id: "C64GVA299-WinterGames", title: "Winter Games", sys: "C64", year: 1985 },
    { id: "C64Gamevideoarchive41-DonkeyKong", title: "Donkey Kong", sys: "C64", year: 1983 },
    { id: "C64Gamevideoarchive120-MontezumasRevenge", title: "Montezuma's Revenge", sys: "C64", year: 1984 },
    { id: "C64Gamevideoarchive37-DigDug", title: "Dig Dug", sys: "C64", year: 1983 },
    { id: "C64Gamevideoarchive125-BurgerTime", title: "BurgerTime", sys: "C64", year: 1983 },
    { id: "C64Gamevideoarchive12-Archon", title: "Archon", sys: "C64", year: 1983 }
  ],
  gameCredit: "Longplay by MontyMole · CC BY-NC-ND",

  // ---------- THE RADIO (!radio turns it on; !radio rainy picks a station) ----------
  //  "youtube"   = one of Lofi Girl's 24/7 live radios, played by radio.html (station: lofigirl, rainy, synth or house).
  //                If YouTube won't play it, the radio switches to the station named in "fallback".
  //  "archive"   = an archive.org album with a license checked by hand (credit shows on hover in the taskbar).
  //  "files"     = your own files in the music folder, such as free StreamBeats tracks. List them by name.
  radio: [
    { name: "Lofi Girl", type: "youtube", station: "lofigirl", fallback: "Lofi Album", credit: "Provided by Lofi Girl (youtube.com/@LofiGirl)" },
    { name: "Lofi Girl Rainy", type: "youtube", station: "rainy", fallback: "Lofi Album", credit: "Provided by Lofi Girl" },
    { name: "Lofi Girl Synth", type: "youtube", station: "synth", fallback: "Lofi Album", credit: "Provided by Lofi Girl" },
    { name: "Lofi Album", type: "archive", id: "loyalty-freak-music-lofi-ambient-songs", credit: "Lofi Ambient Songs by Loyalty Freak Music (CC0, public domain)" },
    { name: "Podcast Beats", type: "archive", id: "MusicForPodcasts04", credit: "Music for Podcasts 4 by Lee Rosevere (CC BY 3.0)" },
    { name: "My Music", type: "files", files: [ /* "music/your-track.mp3", */ ], credit: "Your own music folder" }
  ],
  radioStart: "Lofi Girl",       // the radio is on when the overlay starts

  // ---------- THE LOOK ----------
  // The wall: "pasteup" (old newsprint), "fancyfree" (1956 Westinghouse laminate, dark) or "stars" (1941 catalog stars).
  background: "pasteup",
  // The red name plate on the iPad's chrome frame. Leave both "" for no plate.
  frameLabel: "HeyLadyK",
  frameTagline: "",
  // The words in the taskbar tray, bottom right.
  trayText: "MIC OFF \u00b7 TYPE IN CHAT",
  // Whole Galaxy covers (1951 to 1952, public domain) taped round the edges: [cover, x, y, width, tilt].
  // Covers: ship, rocketship, robot, shocked, kids, zeppelin, taxi, city, camera.
  decorations: [["robot", 1786, 14, 120, 6], ["ship", 1790, 218, 114, -5]]
};
