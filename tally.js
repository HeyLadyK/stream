/* HeyLadyK: the stream's tally, for the end credits.
   Every page that loads this file (the overlay and the three screens) notes what happens on stream in this
   browser's storage, which all of OBS's browser sources share. Each chat message, sub or raid carries its own id,
   so it is counted once even when two pages hear it. The tally survives switching scenes and restarting OBS.
   A new stream starts a fresh tally: when OBS starts streaming after more than 30 minutes off air, or when
   Lady K or a mod types !credits new. */
(function () {
  const C = window.HLK || {}, CR = C.credits || {};
  const KEY = "hlk-night", SKEY = "hlk-screens";
  const DEMO = location.hash.includes("demo") || window.HLK_DEMO === true;
  const chan = String(C.channel || "").toLowerCase().replace(/[^a-z0-9_]/g, "");
  const SAME = (+CR.sameStreamMinutes > 0 ? +CR.sameStreamMinutes : 30) * 60000;     // back on air within this: the same stream
  const BOTS = new Set(["nightbot", "streamelements", "streamlabs", "moobot", "fossabot", "wizebot", "soundalerts", "sery_bot",
    "kofistreambot", "botrixoficial", "streamerbot", "commanderroot", "pokemoncommunitygame", "blerp", "own3d", "frostytoolsdotcom"]
    .concat((CR.hideNames || []).map(s => String(s).toLowerCase()), chan ? [chan] : []));

  const blank = () => ({ v: 1, start: Date.now(), last: Date.now(), live: 0, seen: [], chat: {}, names: {}, follows: [], subs: [],
    gifts: {}, raids: [], bits: {}, doodles: [], fx: {}, recent: [], games: [], played: [], hidden: [] });
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const night = () => { const n = read(KEY); return n && n.v === 1 ? n : null; };
  const settings = () => read(SKEY) || {};
  function setSettings(fn) { const s = settings(); fn(s); try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {} }

  // OBS tells every browser source when streaming starts and stops. Outside OBS (a browser tab), everything counts.
  const inObs = !!window.obsstudio;
  let streaming = !inObs;
  function poll() { try { window.obsstudio.getStatus(s => { if (s && typeof s.streaming === "boolean") { const was = streaming; streaming = s.streaming; if (streaming && !was) started(); } }); } catch (e) {} }
  if (inObs) { poll(); setInterval(poll, 30000); }
  addEventListener("obsStreamingStarted", () => { streaming = true; started(); });
  addEventListener("obsStreamingStopped", () => { streaming = false; });
  function started() {   // a new stream, unless OBS was only off air for a few minutes (a crash or restart)
    if (DEMO) return; const n = night();
    if (!n || Date.now() - Math.max(n.live || 0, n.last || 0) > SAME) fresh();
  }
  function fresh() {   // a new stream: a blank tally, and last stream's game cleared
    write(Object.assign(blank(), { live: Date.now() })); setSettings(s => {
      delete s.playing; s.brbEnd = 0;
      // a Starting Soon cover put up before going live stays up (until !back); a cover left from an earlier stream comes off
      const keep = s.cover && s.coverMode === "starting" && Date.now() - (s.coverAt || 0) < 6 * 3600000;
      if (!keep) { s.cover = false; s.coverMode = ""; s.startEnd = 0; }
    });
  }
  function write(n) { try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) {} }
  // change the tally: a fresh read each time, so pages don't undo each other; an id already seen is skipped
  function change(fn, id) {
    if (DEMO || !streaming) return false;
    let n = night(); const now = Date.now();
    if (!n || (!inObs && now - n.last > 3 * 3600000)) n = blank();   // a browser tab has no "streaming started": 3 quiet hours start a new one
    if (id) { if (n.seen.includes(id)) return false; n.seen.push(id); if (n.seen.length > 4000) n.seen.splice(0, n.seen.length - 4000); }
    fn(n); n.last = now; if (inObs) n.live = now; write(n); return true;
  }
  // while OBS is streaming, keep the tally marked as live (so a quiet chat doesn't end the stream)
  if (inObs && !DEMO) setInterval(() => { if (streaming) { const n = night(); if (n) { n.live = Date.now(); write(n); } } }, 60000);

  const low = s => String(s || "").toLowerCase().replace(/^@/, "").trim();
  const isBot = l => BOTS.has(l);

  // Who a Streamer.bot event is about. Streamer.bot has sent this in several shapes over its versions: flat (user_name,
  // user_login), camelCase (userName, displayName), or an object (user, targetUser, follower) with name, display_name or login.
  // The broadcaster object is never read. Returns { name, id } with name "" when none of these is there.
  const pickStr = (...v) => { for (const x of v) if (typeof x === "string" && x.trim()) return x.trim(); else if (typeof x === "number") return String(x); return ""; };
  function sbUser(d) {
    d = d || {}; const objs = [d, d.user, d.targetUser, d.target_user, d.follower, d.from, d.from_user, d.data, d.event].filter(o => o && typeof o === "object");
    let name = "", id = "";
    for (const o of objs) {
      name = name || pickStr(o.user_name, o.userName, o.displayName, o.display_name, o === d ? null : o.name, o.user_login, o.userLogin, o.username, o.login);
      id = id || pickStr(o.user_id, o.userId, o === d ? null : o.id);
      if (o.user && typeof o.user === "object" && o !== d) { name = name || pickStr(o.user.display_name, o.user.name, o.user.login); id = id || pickStr(o.user.id); }
    }
    return { name, id };
  }
  // the field names of an event (never the values), kept when no name could be read, for Lady K to read out with !followcheck
  function sbShape(d, depth = 0) {
    if (!d || typeof d !== "object" || depth > 2) return [];
    return Object.keys(d).slice(0, 40).flatMap(k => d[k] && typeof d[k] === "object" && !Array.isArray(d[k]) ? [k + " {" + sbShape(d[k], depth + 1).join(", ") + "}"] : [k]);
  }

  // The last follower, sub and fart, for the labels in the taskbar. Kept apart from the stream's tally, so they carry over
  // between streams and survive an OBS refresh. The #demo page keeps its own copy, so made-up names never reach the stream.
  const LKEY = DEMO ? "hlk-last-demo" : "hlk-last";
  const lastRead = () => read(LKEY) || {};
  function lastSet(kind, name, note) {
    name = String(name || "").trim(); if (!name || isBot(low(name))) return;
    const l = lastRead(); l[kind] = { name, note: note || "", at: Date.now() }; try { localStorage.setItem(LKEY, JSON.stringify(l)); } catch (e) {}
  }

  // effect names that count in the credits (from config.js redeemTitles, redeems and !bind links)
  const titleMap = {}; for (const [k, v] of Object.entries(C.redeemTitles || {})) titleMap[k.toLowerCase().replace(/[^a-z0-9]/g, "")] = v;
  const binds = () => read("hlk-binds") || {};
  function effect(n, user, name) {   // the same redeem heard twice (chat and Streamer.bot) within 4 seconds counts once
    const l = low(user), now = Date.now();
    n.recent = (n.recent || []).filter(r => now - r.at < 4000);
    if (n.recent.some(r => r.u === l && r.e === name)) return; n.recent.push({ u: l, e: name, at: now });
    const f = n.fx[name] || (n.fx[name] = { total: 0, by: {} }); f.total++; f.by[l] = (f.by[l] || 0) + 1; n.names[l] = n.names[l] || user;
  }

  // commands for Lady K and her mods (they work on any page that's listening)
  function command(text, user) {
    const m = text.trim().match(/^!(\w+)\s*(.*)$/); if (!m) return false;
    const c = m[1].toLowerCase(), arg = m[2].trim();
    if (c === "credits" || c === "credit") {
      const [sub, ...rest] = arg.split(/\s+/); const who = low(rest.join(" ")); const s = (sub || "").toLowerCase();
      if ((s === "hide" || s === "remove") && who) { const n = night() || blank(); if (!n.hidden.includes(who)) n.hidden.push(who); write(n); }
      else if ((s === "show" || s === "unhide") && who) { const n = night(); if (n) { n.hidden = n.hidden.filter(h => h !== who); write(n); } }
      else if (s === "new" || s === "reset") fresh();
      return true;
    }
    // !playing Okami: the game's name on the gaming screens (and in the credits). !playing alone clears it.
    if (c === "playing") { const name = arg.replace(/\s+/g, " ").slice(0, 60); setSettings(s => { s.playing = name ? { name, at: Date.now() } : null; });
      if (name) change(n => { n.played = n.played || []; if (!n.played.some(g => g.toLowerCase() === name.toLowerCase())) n.played.push(name); }); return true; }
    // !brb puts the cover over the iPad picture (cover.html) and !brb 5 adds a 5-minute countdown; the full BRB screen shows the
    // same countdown. !back takes the cover off and clears the countdown.
    // !starting puts the Starting Soon cover there instead (no timer, a number after it is ignored). Either one switches to the other.
    if (c === "brb") { const min = parseFloat(arg); setSettings(s => { s.brbEnd = min > 0 ? Date.now() + min * 60000 : 0; s.startEnd = 0; s.cover = true; s.coverMode = "brb"; s.coverAt = Date.now(); }); return true; }
    if (c === "starting" || c === "startingsoon") { setSettings(s => { s.startEnd = 0; s.brbEnd = 0; s.cover = true; s.coverMode = "starting"; s.coverAt = Date.now(); }); return true; }
    // !ending puts the end-of-stream card (thanks, the next show and this stream's names) in the same place, until !back
    if (c === "ending" || c === "end") { setSettings(s => { s.startEnd = 0; s.brbEnd = 0; s.cover = true; s.coverMode = "ending"; s.coverAt = Date.now(); }); return true; }
    if (c === "back") { setSettings(s => { s.brbEnd = 0; s.startEnd = 0; s.cover = false; s.coverMode = ""; s.coverAt = Date.now(); }); return true; }
    if (c === "nextshow") { setSettings(s => { s.nextShow = arg.slice(0, 120); }); return true; }
    return false;
  }

  // the game being played (gone after 12 hours, so an old game never shows on another day)
  function playing() { const p = settings().playing; return p && p.name && Date.now() - (p.at || 0) < 12 * 3600000 ? p.name : ""; }

  /* what the pages call */
  const T = window.HLKT = {
    night, settings, setSettings, low, isBot, DEMO, playing,
    // a parsed Twitch chat line (from the overlay's chat, or this page's own)
    irc(msg) {
      const t = msg.tags || {}, user = t["display-name"] || (msg.prefix || "").split("!")[0], l = low(t.login || user), badges = t.badges || "";
      const boss = /broadcaster|moderator/.test(badges), id = t.id ? "m" + t.id : null;
      if (msg.cmd === "PRIVMSG") {
        if (boss && msg.text.startsWith("!") && command(msg.text, user)) return;
        change(n => {
          if (!/broadcaster/.test(badges) && !isBot(l) && !msg.text.startsWith("!")) { n.chat[l] = (n.chat[l] || 0) + 1; n.names[l] = user; }
          if (+t.bits > 0) { n.bits[l] = (n.bits[l] || 0) + +t.bits; n.names[l] = user; }
          const rid = t["custom-reward-id"]; if (rid && !T.sbUp) { const e = (C.redeems || {})[rid] || binds()[rid]; if (e) effect(n, user, e); }
        }, id);
      }
      if (msg.cmd === "USERNOTICE") {
        const k = t["msg-id"];
        change(n => {
          if (k === "sub" || k === "resub") n.subs.push({ u: user, m: +t["msg-param-cumulative-months"] || 1 });
          else if (k === "subgift") { if (!t["msg-param-community-gift-id"]) { n.gifts[l] = (n.gifts[l] || 0) + 1; n.names[l] = user; } }
          else if (k === "submysterygift") { n.gifts[l] = (n.gifts[l] || 0) + (+t["msg-param-mass-gift-count"] || 1); n.names[l] = user; }
          else if (k === "raid") n.raids.push({ u: t["msg-param-displayName"] || t["msg-param-login"] || user, n: +t["msg-param-viewerCount"] || 0 });
        }, id);
      }
    },
    // Streamer.bot events (follows, and channel-point rewards that ask for no text)
    // a follow; with no readable name it's still counted ("and 2 more new followers"), once per follower id when there is one
    follow(user, id) {
      if (user) { const l = low(user); return change(n => { if (!n.follows.some(f => low(f) === l)) n.follows.push(user); }, "f" + l); }
      change(n => { n.followsAnon = (n.followsAnon || 0) + 1; }, id ? "fid" + id : null);
    },
    sbUser, sbShape, lastSet, lastRead,
    redeem(user, title, rid, redemptionId) {
      const e = titleMap[String(title || "").toLowerCase().replace(/[^a-z0-9]/g, "")] || (C.redeems || {})[rid] || binds()[rid]; if (!e) return;
      change(n => effect(n, user, e), redemptionId ? "r" + redemptionId : null);
    },
    doodle(user, text) { change(n => n.doodles.push({ u: user, t: text }), "d" + low(user) + ":" + text); },
    game(title) { change(n => { if (!n.games.includes(title)) n.games.push(title); }); },
    sbUp: false,

    // for the screens: listen to chat (read-only, anonymous) and to Streamer.bot on this page
    listen(onChat) {
      if (DEMO || !chan) return;
      let ws, tries = 0;
      const parse = raw => {
        const out = { tags: {} }; let s = raw;
        if (s[0] === "@") { const i = s.indexOf(" "); s.slice(1, i).split(";").forEach(kv => { const j = kv.indexOf("="); out.tags[kv.slice(0, j)] = kv.slice(j + 1).replace(/\\s/g, " ").replace(/\\:/g, ";"); }); s = s.slice(i + 1); }
        const m = s.match(/^:(\S+) (\S+) (\S+)(?: :(.*))?$/); if (!m) return null; out.prefix = m[1]; out.cmd = m[2]; out.text = m[4] || ""; return out;
      };
      const go = () => {
        try { ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443"); } catch (e) { return again(); }
        ws.onopen = () => { tries = 0; ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands"); ws.send("PASS SCHMOOPIIE"); ws.send("NICK justinfan" + (10000 + Math.floor(Math.random() * 80000))); ws.send("JOIN #" + chan); };
        ws.onmessage = e => e.data.split("\r\n").forEach(l => { if (!l) return; if (l.startsWith("PING")) return ws.send("PONG :tmi.twitch.tv"); const m = parse(l); if (!m) return; T.irc(m); if (onChat) onChat(m); });
        ws.onclose = again;
      };
      const again = () => setTimeout(go, Math.min(30000, 2000 * ++tries));
      go();
      const SB = C.streamerbot || {}; if (!SB.on) return;
      let sb, sbTries = 0;
      const auth = async info => {
        const enc = s => new TextEncoder().encode(s), b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
        const secret = b64(await crypto.subtle.digest("SHA-256", enc((SB.password || "") + info.salt)));
        return b64(await crypto.subtle.digest("SHA-256", enc(secret + info.challenge)));
      };
      const sbGo = () => {
        try { sb = new WebSocket(SB.url || "ws://127.0.0.1:8080/"); } catch (e) { return sbAgain(); }
        const sub = () => sb.send(JSON.stringify({ request: "Subscribe", id: "hlkt-sub", events: { Twitch: ["RewardRedemption", "Follow"] } }));
        sb.onopen = () => setTimeout(() => { if (sb.readyState === 1 && !T.sbUp) { sub(); T.sbUp = true; } }, 1500);
        sb.onmessage = async e => {
          let m; try { m = JSON.parse(e.data); } catch (x) { return; }
          if (m.request === "Hello") { if (m.authentication) sb.send(JSON.stringify({ request: "Authenticate", id: "hlkt-auth", authentication: await auth(m.authentication) })); sub(); T.sbUp = true; sbTries = 0; return; }
          const ev = m.event; if (!ev || ev.source !== "Twitch") return; const d = m.data || {};
          const who = sbUser(d), user = who.name || "someone";
          if (ev.type === "Follow" && !d.isTest) T.follow(who.name, who.id);
          if (ev.type === "RewardRedemption") T.redeem(user, (d.reward && d.reward.title) || d.rewardTitle || d.title || "", (d.reward && d.reward.id) || d.rewardId, d.id || d.redemptionId);
        };
        sb.onclose = () => { T.sbUp = false; sbAgain(); };
      };
      const sbAgain = () => setTimeout(sbGo, Math.min(60000, 3000 * ++sbTries));
      sbGo();
    }
  };
})();
