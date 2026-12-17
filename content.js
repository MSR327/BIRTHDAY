/* ============================================================================
   ✏️  content.js: THE ONLY FILE YOU NEED TO EDIT
   ----------------------------------------------------------------------------
   Everything she sees lives here. Replace every ✏️ sample with your real stuff.
   (Open the game with ?test to see how many ✏️ are left.)

   HOW THE GAME WORKS
   - Each entry in `rooms` is one LEVEL she runs through.
   - 💗 heart blocks hold `memories` (a photo + caption).
   - 🔑 key blocks hold `puzzles`. Solving every puzzle opens the level's door.
   - Each door gives one `digit`. All digits in order = THE LOCK CODE.
     Set the same code on the real lockbox!
   - Levels build themselves from how many memories/puzzles you list.

   PUZZLE TYPES
     riddle      → she types an answer             prompt, answers, photo?
     whosaid     → "who said it?" her vs him       quotes: [{ text, by: 'her' | 'him', context? }]
     photoorder  → tap photos in time order        photos: [...] listed in the CORRECT order
     decode      → emoji riddle / finish a message prompt, clue? or bubble?, answers
   Every puzzle can also have:
     hints       → 2–3 hints, vague → obvious (a SKIP button appears after the last one)
     successText → shown after she solves it
     wrongText   → custom message for a wrong answer

   ANSWERS are forgiving: case, spaces, punctuation and "the" don't matter, and
   small typos in long word answers are accepted. List every version she might type.
   Dates must match exactly, so list the formats: '17/03', '1703', '17 march'.
   Answers need letters or numbers (emoji are ignored when checking).
   RULE: every answer must be something SHE knows, not just you.

   TESTING:  ?test → shows the code + checklist   ?reset → start over
             ?test&level=3 → jump straight to level 3
   ========================================================================== */

window.GAME = {
  saveKey: 'v1',                   // change (e.g. 'v2') to wipe saved progress

  gameTitle: ['US,', 'UNLOCKED'],  // title screen (short lines, ~8 letters each)
  consoleLabel: '♥ JUST FOR YOU ♥',
  screenLabel: 'PLAYER 1 ♥',
  consoleColor: '#f7a8c8',         // the handheld's plastic color

  names: { her: 'TSUKI', him: 'SRISHU' },   // "Who said it?" buttons + letter speaker

  // Make the pixel characters look like you two (any CSS color).
  her: { hair: '#1a1618', skin: '#d8a47f', top: '#f7a8c8', bottom: '#2b2d42', shoes: '#1b1b24' },
  him: { hair: '#181517', skin: '#c9936b', top: '#2b2d42', bottom: '#1f2430', shoes: '#14141a' },

  music: 'assets/music.mp3',       // your song (put the file in assets/). null = no music

  // Lock the game until a moment, using HER phone's clock. null = no countdown.
  unlockAt: null,                  // e.g. '2026-12-18T00:00:00' for her birthday midnight
  countdown: { heading: 'NOT YET… 🤫', text: 'Your birthday surprise unlocks at midnight.' },

  intro: {
    heading: '🔒 YOUR PRESENT IS LOCKED',
    story: [
      'Your present is locked in a box with a 4-digit code. 🎁',
      '85,552 messages later, every level of our story hides one digit.',
      'Jump into 💗 blocks for memories and 🔑 blocks for puzzles. Solve every 🔑 to open the door.',
      'Ready, Tsuki? ♥',
    ],
  },

  rooms: [
    /* ───────────────────────────── LEVEL 1 ───────────────────────────── */
    {
      title: 'How it started',
      theme: 'cafe',               // cafe | city | beach | night
      digit: '1',                  // ✏️ set digit 1 of your real lockbox code
      revealText: 'One down. From borrowed pods to this. ♥',
      memories: [
        // ✏️ swap in your chosen photo when ready
        { photo: 'assets/photos/sample-1.svg', caption: 'Sep 16, 2023 — "Hey i forgot to give pods ill keep them with me 🙃"' },
      ],
      puzzles: [
        {
          type: 'riddle',
          prompt: 'What was the very first thing of mine you ever borrowed (and kept: "Hey i forgot to give ... ill keep them with me 🙃")?',
          answers: ['pods', 'airpods', 'airpod', 'earpods', 'earbuds', 'earphones'],
          hints: ['Wireless earphones…', '4 letters, starts with P!'],
          successText: 'Still the cutest excuse to keep talking back in 2023 🙃♥',
        },
        {
          type: 'riddle',
          prompt: 'What were we making in our very first WhatsApp messages?',
          answers: ['presentation', 'ppt', 'slides', 'postures', 'postures.pptx', 'gestures', 'canva', 'project'],
          hints: ['Think college submission + Canva links…', 'A presentation (postures.pptx) 👀'],
          successText: 'Yes 😂 "References and grp number add chesi submit cheseyyi"',
        },
      ],
    },

    /* ───────────────────────────── LEVEL 2 ───────────────────────────── */
    {
      title: 'The "hny" era',
      theme: 'city',
      digit: '7',                  // ✏️ set digit 2 of your real lockbox code
      revealText: 'Two down, two to go.',
      memories: [
        // ✏️ swap in your chosen photo when ready
        { photo: 'assets/photos/sample-2.svg', caption: 'Valentine\'s 2024: "Lib lo unnava" → "ledhu hny lbs lo unna" ♥' },
      ],
      puzzles: [
        {
          type: 'riddle',
          prompt: 'When did our WhatsApp chat officially start? (DD/MM)',
          placeholder: 'DD/MM',
          answers: ['29/08', '2908', '29 august', 'august 29', '29th august', '29 aug', 'aug 29'],
          hints: ['Late August 2023…', 'Right before that presentation — 29/__'],
          successText: 'Aug 29, 2023. Best group project I ever got stuck on 😉',
        },
        {
          type: 'riddle',
          prompt: 'Which month did our "Love you hny" era officially begin?',
          answers: ['march', 'april', 'march 2024', 'april 2024', 'mar', 'apr'],
          hints: ['Spring 2024 — right around Holi / end-sems…', 'Starts with M!'],
          successText: 'March 2024 — and we never looked back ♥',
        },
      ],
    },

    /* ───────────────────────────── LEVEL 3 ───────────────────────────── */
    {
      title: 'Campus & Vibe',
      theme: 'beach',
      digit: '0',                  // ✏️ set digit 3 of your real lockbox code
      revealText: 'One more level. The best one.',
      memories: [
        // ✏️ swap in your chosen photo when ready
        { photo: 'assets/photos/sample-3.svg', caption: '200+ "Lib lo unnava" texts & 150+ biryani cravings.' },
      ],
      puzzles: [
        {
          type: 'riddle',
          prompt: 'Which campus spot did we mention 200+ times (way more than Nalanda or Tikka)?',
          answers: ['lib', 'library', 'the library', 'central library'],
          hints: ['Our default place to meet up or study 📚', '3 letters: l _ _'],
          successText: '"Lib lo unnava srishu" — iconic.',
        },
        {
          type: 'riddle',
          prompt: 'Which comfort food did we bond over and mention 150+ times in our chat?',
          answers: ['biryani', 'chicken biryani', 'dum biryani', 'biriyani'],
          hints: ['Our forever comfort food…', 'Starts with B 🍛'],
          successText: 'Biryani supremacy, always.',
        },
      ],
    },

    /* ───────────────────────────── LEVEL 4 ───────────────────────────── */
    {
      title: 'Trips & Us',
      theme: 'night',
      digit: '3',                  // ✏️ set digit 4 of your real lockbox code
      revealText: 'That\'s all four. One last thing…',
      memories: [
        // ✏️ swap in your chosen photo when ready
        { photo: 'assets/photos/sample-4.svg', caption: 'From Meghalaya sleeper coaches to Summer 2026 in Bangalore & Coorg ♥' },
      ],
      puzzles: [
        {
          type: 'riddle',
          prompt: 'Where did we go together on our Oct 2025 Puja break trip (with the iconic taxi specs fight)?',
          answers: ['meghalaya', 'shillong', 'guwahati', 'shillong meghalaya', 'meghalaya shillong'],
          hints: ['Northeast hills — "Scotland of the East"…', 'Starts with M (or S)!'],
          successText: 'Meghalaya & Shillong — still our best chaos trip ♥',
        },
        {
          type: 'riddle',
          prompt: 'Which 2-day hill-station trip did we take together from Bangalore in July 2026?',
          answers: ['coorg', 'kodagu', 'madikeri'],
          hints: ['Coffee estates & misty hills in Karnataka…', '5 letters, starts with C!'],
          successText: 'Coorg 2026 — look how far we\'ve come since 2023 ♥',
        },
      ],
    },
  ],

  // After level 4 she walks to your character, who "says" the letter.
  finale: {
    levelName: '♥ ONE LAST THING ♥',
    heading: 'Happy birthday, Tsuki 🎂',
    letter: [   // one string = one text box. Keep each short (2–3 sentences).
      'Happy Birthday, Tsuki! 🎂♥',
      'From borrowing my pods at Library and getting a broken 127.0.0.1 link in 2023, to Illu "Padukone acting", Meghalaya taxi fights, Google sneak-ins, Coorg, and surviving placements side-by-side…',
      'Even after a crazy placement marathon and sprinting for your flight, I\'m so glad we get to celebrate another December together. Wishing you the happiest year ahead ♥',
    ],
    signoff: 'Yours, Srishu ♥',
    boxInstruction: 'Now go open the box. The code is:',
  },
};
