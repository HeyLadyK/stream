/* Lady K's voice lines: the buttons, in the order they show. The buttons page and the overlay both read this list.
   label is on the button, say is what she records.
   clips: her recordings (voice/clips/). With more than one, a different one plays each time. A line with no clips shows
   on the test page only, never on the real buttons, and can't play on stream.
   stand: plain tunes for the test page until her recordings are in. */
window.HLKVoiceLines = [
  { id: "welcome", label: "Welcome in!", say: "Welcome in!", clips: [], stand: ["voice/stand-ins/welcome-1.mp3", "voice/stand-ins/welcome-2.mp3", "voice/stand-ins/welcome-3.mp3"] },
  { id: "mic-off", label: "My mic is off", say: "My mic is off, but I have pre-recorded hot keys that play my voice.", clips: [], stand: ["voice/stand-ins/mic-off.mp3"] },
  { id: "ending", label: "Stream is about to end", say: "Hey guys, stream is about to end, so we're about to raid out.", clips: [], stand: ["voice/stand-ins/ending.mp3"] },
  { id: "guide-raid", label: "Who wants to guide the raid?", say: "Does anyone want to guide the raid?", clips: [], stand: ["voice/stand-ins/guide-raid.mp3"] },
  { id: "raid-in", label: "Thanks for the raid", say: "Thanks for the raid! Welcome in, everybody.", clips: [], stand: ["voice/stand-ins/raid-in.mp3"] },
  { id: "thank-you", label: "Thank you", say: "Thank you so much, I really appreciate it.", clips: [], stand: ["voice/stand-ins/thank-you.mp3"] },
  { id: "chat", label: "I can see chat", say: "I can see chat, so say hi anytime.", clips: [], stand: ["voice/stand-ins/chat.mp3"] },
  { id: "brb", label: "Be right back", say: "I'll be right back.", clips: [], stand: ["voice/stand-ins/brb.mp3"] },
  { id: "bye", label: "Bye", say: "Thanks for hanging out with me today. Bye!", clips: [], stand: ["voice/stand-ins/bye.mp3"] }
];
