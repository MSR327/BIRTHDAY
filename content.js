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
          prompt: 'In Sep 2023 at Central Library, what did you accidentally take home ("Hey i forgot to give ... ill keep them with me 🙃")?',
          answers: ['pods', 'airpods', 'airpod', 'earpods', 'earbuds', 'earphones'],
          hints: ['Wireless earphones…', '4 letters, starts with P!'],
          successText: 'Still the cutest excuse to keep talking back in 2023 🙃♥',
        },
        {
          type: 'riddle',
          prompt: 'In Dec 2023, what broken local link did I accidentally send you for your very first birthday website?',
          answers: ['localhost', '127.0.0.1', '127.0.0.1:5500', 'local host', 'live server', 'vs code'],
          hints: ['It only opened on MY laptop…', '127.0.0.1 / starts with L!'],
          successText: 'No localhost this year 😂♥',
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
          type: 'photoorder',
          prompt: 'Tap our photos in the order they happened 📸',
          photos: [   // ✏️ replace with your chosen photos (oldest first)
            'assets/photos/sample-1.svg',
            'assets/photos/sample-2.svg',
            'assets/photos/sample-3.svg',
            'assets/photos/sample-4.svg',
          ],
          hints: ['Start with the oldest one!', '✏️ (Sample photos are numbered: 1 → 4)'],
          successText: 'Look how far we\'ve come 🥹',
        },
        {
          type: 'riddle',
          prompt: 'In which month of 2024 did I first say "Love you hny" to you (and a year later you asked "Malli propose cheyochu ga")?',
          answers: ['march', 'april', 'march 2024', 'april 2024', 'mar', 'apr'],
          hints: ['Right after Holi / Spring 2024…', 'Starts with M!'],
          successText: 'March 2024 — and yes, I\'d propose all over again ♥',
        },
      ],
    },

    /* ───────────────────────────── LEVEL 3 ───────────────────────────── */
    {
      title: 'Trips & Chaos',
      theme: 'beach',
      digit: '0',                  // ✏️ set digit 3 of your real lockbox code
      revealText: 'One more level. The best one.',
      memories: [
        // ✏️ swap in your chosen photo when ready
        { photo: 'assets/photos/sample-3.svg', caption: 'Oct 2025 — Puja break sleeper coaches, taxi specs fights, and 3 books in Adithya\'s bag.' },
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
          prompt: 'What nickname did you start calling me right before my 20th birthday when I buzzed my hair?',
          answers: ['gundu', 'gundu baby', 'gundu ra'],
          hints: ['"Na bday roju ___ tho untava 🫢"', '5 letters, starts with G!'],
          successText: 'Gundu + Tsuki forever 😂♥',
        },
      ],
    },

    /* ───────────────────────────── LEVEL 4 ───────────────────────────── */
    {
      title: '2025 → 2026',
      theme: 'night',
      digit: '3',                  // ✏️ set digit 4 of your real lockbox code
      revealText: 'That\'s all four. One last thing…',
      memories: [
        // ✏️ swap in your chosen photo when ready
        { photo: 'assets/photos/sample-4.svg', caption: 'Summer 2026 — Google campus sneak-ins, Benne Masala Dosa, Wonderla, and Coorg ♥' },
      ],
      puzzles: [
        {
          type: 'riddle',
          prompt: 'At 12:34 AM on New Year\'s Day (Jan 1, 2025), after "Can I maybe get ur number🫣😳", what fruit did you say I looked like?',
          answers: ['pineapple', 'pine apple'],
          hints: ['Tropical, spiky hair energy 🍍…', 'Starts with P!'],
          successText: '"U look like my pineapple" — peak New Year\'s romance 🍍😂♥',
        },
        {
          type: 'riddle',
          prompt: 'Which 2-day hill-station trip did we take together from Bangalore in July 2026?',
          answers: ['coorg', 'kodagu', 'madikeri'],
          hints: ['Coffee estates & misty hills in Karnataka…', '5 letters, starts with C!'],
          successText: 'Coorg 2026 — look how far we\'ve come since 127.0.0.1 ♥',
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
