# ♥ Us, Unlocked: a pixel platformer birthday gift

A retro pixel-art game that runs in a phone browser, on a pink handheld console.
She runs and jumps through 4 levels of your story:
- 💗 blocks pop out memories (a photo and a caption).
- 🔑 blocks open puzzles.
- Solving every 🔑 opens the level's door, which gives one digit.

At the end she reaches your character, your letter plays out in game text boxes,
and the 4 digits open the real combination lockbox that holds her present.
She can't lose: there are no enemies and no game over, and falling just pops her back.

## Fill it in (you only edit `content.js`)
1. **Lock code:** set each level's `digit`. Set the *same* code on the real lockbox.
2. **Her look:** set `her` and `him` colors (hair, skin, top, bottom, shoes) so the
   pixel characters look like you two.
3. **Photos:** put the originals in any folder, then run
   ```bash
   python3 tools/resize_photos.py ~/Desktop/her-photos
   ```
   This shrinks them to ~1200px, **removes hidden GPS/location data**, and converts
   iPhone HEIC files. Paste the printed paths into `content.js`.
4. **Memories:** one or more per level (`memories: [{ photo, caption }]`).
5. **Puzzles:** at least one per level. Quotes for `whosaid` can come from any chat app.
6. **Song:** save it as `assets/music.mp3` (or set `music: null`).
7. **Letter:** `finale.letter`, one short string per text box.
8. Replace every ✏️. Test mode tells you how many are left.

Rule: **every answer must be something she knows**, not only you.
Levels build themselves from what you list: add a puzzle and the level grows.

## Test it
```bash
cd ~/claude_code/bday-escape && python3 -m http.server 8000
```
- On the Mac: open http://localhost:8000/?test (arrow keys + space to play)
- On your phone (same Wi-Fi): open `http://<your-mac-ip>:8000/?test`
  (Find the IP under System Settings → Wi-Fi → Details.)

| URL ending | Does |
|---|---|
| `?test` | skips the countdown, shows the code and a content checklist |
| `?reset` | wipes saved progress on that device |
| `?test&level=3` | jump straight to level 3 (`level=5` = the ending) |

## Files
- `content.js`: all her content (the only file to edit)
- `js/game.js`: platformer engine (physics, controls, levels, saving)
- `js/level.js`: builds levels from terrain pieces
- `js/sprites.js`: all pixel art, drawn in code
- `js/ui.js`: dialog boxes, hints and skip, answer checking
- `js/audio.js`: 8-bit sound effects + your song
- `puzzles/`: the 4 puzzle types
- `assets/fonts/`: Press Start 2P (SIL Open Font License, see `OFL.txt`)

## Publish it (private, free)
1. **Log in to a free Netlify account first.** Drops made without an account may
   be temporary, and you don't want the site gone at midnight.
2. Go to https://app.netlify.com/drop
3. Drag the whole `bday-escape` folder onto the page.
4. You get a random unlisted URL. Optionally rename it under *Site settings*.
5. To update later, drag the folder again on the site's *Deploys* page.

Don't put this on a public GitHub repo: it holds your private photos and chats.
The link is unlisted, which isn't the same as password-protected, so only share it with her.

## Before the 18th: checklist
- [ ] Lockbox code = the 4 level digits, in order
- [ ] Played start to finish on a real phone, over **mobile data**
- [ ] Holding ▶ and tapping A at the same time works (run + jump)
- [ ] A friend played it cold, without help
- [ ] Sound plays after pressing A on the title (check the silent switch on iPhone!)
- [ ] On the 17th, the live Netlify link still opens on a phone over mobile data
- [ ] `unlockAt` set if you want the midnight countdown
- [ ] Sent her the link **without** `?test`
