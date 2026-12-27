# Kids Games

Browser games for kids. Plain HTML, CSS and JavaScript. No install, runs on iPad, Chromebook and desktop.

## Rules for every game
- One folder per game in `games/<name>/` with its own `index.html`. All games are one app: one home page, one icon, one offline cache. Newer games also use `shared/`.
- Touch first: tap targets at least 44px, nothing that needs hover or a keyboard.
- This repo is public: no real names in code, pictures or voice clips.
- Works at iPad sizes (1024x768 and 820x1180) with no scrolling during play.
- Safe for kids: no accounts, no ads, no tracking, no external requests, no personal data collected.
- Sound starts only after the first tap (iOS rule).
- Progress, if saved, uses localStorage and the game still works if it is cleared.
- No reading needed: every button, menu and cue is a picture, an animation or a sound. Words only where they are the content, and in a grown-up panel behind a gate.
- A child can start it alone: the first screen has one big play button that goes straight to the next thing to do.
- Calm and light: pastel colours, soft sounds, no buzzers, no timers.

## Layout
- `index.html`: home page, one picture tile per game (add a game: copy an `<li>`, point it at `games/<name>/`, use the game's icon, and add the game's files to `GAMES` in `sw.js`)
- `sw.js`, `manifest.webmanifest`, `icon*`: lets the home page work offline and go on a home screen
- `games/`: one folder per game
- `shared/`: `kit.js` and `kit.css` (icons, sounds, rounds and levels, stars sheet, grown-up panel, dragging) and `voices.js` (spoken clips), used by Maze It, Sound It, Match It, Pattern It, Music It and Zoo Keeper
- `tools/`: `make_voices.py` records the clips; `letter_sounds.py` cuts pure letter sounds out of spoken words ("s", not "suh")

## Offline cache
`sw.js` in the root caches the home page and every game. Bump `CACHE` in it whenever any listed file changes, or devices keep the old version. It shares its origin with any other GitHub Pages site on this account, so it only deletes caches that start with `kids-home-`. The `sw.js` files in `games/handwriting/` and `games/math/` only clear out the older per-game caches; leave them there.

## Hosting
GitHub Pages from `main`, root folder: https://ikeanorweegway.github.io/kids-games/. Every push to `main` goes live in a minute or two.

## Games
- `games/handwriting/`: Write It! Trace letters, numbers and sentences with a stylus, plus 12 mazes and connect-the-dots for pencil control (`puzzles.js` logic, `puzzles-ui.js` screens). Research and design notes in `docs/handwriting-research.md`. A Left-handed switch in the grown-up panel swaps in a left-hand stroke set (`LEFT` in `glyphs.js`): same letters, every across line pulled right to left, circles and bowls clockwise. It is saved under `kids-games-hand`, shared with Count It.
- `games/mazes/`: Maze It! Sixteen big mazes for when Write It's are easy: eight shapes (heart, diamond, cross, triangle, circle, tree, ring, castle) taking turns with eight rectangles, 13 by 8 up to 20 by 12. Things to collect, from 3 to 12, lie further down the side paths as the mazes get harder (`loot` in `core.js`); the third star needs them all. It plays them on Write It's maze screen (`../handwriting/puzzles.js` and `puzzles-ui.js`), so a change there changes both games.
- `games/math/`: Count It! Preschool math: adding and taking away on ten frames (two columns of five), groups of, sharing, and fractions as the same amount. She works it out on the mat (counters, add a group, drag cookies onto friends' plates to share them, colour pieces, or a crayon), says the answer, then writes the number with Write It's fading dots. `hwcore.js` and `glyphs.js` are copies of Write It's files: change both together. Design notes in `docs/math-design.md`.
- `games/sounds/`: Sound It! Hear a letter sound and find the picture that starts with it; put letters together into 21 three-letter words.
- `games/match/`: Match It! Three decks: digits 0 to 10 with ten frames, animal sounds with animals, letter sounds with letters. Level 1 is face up, levels 2 to 5 are memory games with 3 to 8 pairs. The animal sounds are real recordings (the snake is made on a computer), credited in `credits.html`: change that page when changing a sound.
- `games/patterns/`: Pattern It! What comes next (four levels; the last has growing towers and two gaps), sorting into baskets, which one is different (three levels each).
- `games/music/`: Music It! Eight animal pads to play and record, a copy-me game, and four tunes to follow by the light.
- `games/zoo/`: Zoo Keeper. Take ten animals back to their cages; each asks its first letter or an adding question up to 10. Touch or keyboard.

## Tests
The browser tests use different Chrome ports, so all of these can run side by side.
- `node tests/test_core.cjs`: grading and layout, no browser needed.
- `node tests/test_browser.cjs [screenshot-folder]`: drives the game in headless Chrome (needs `google-chrome`).
- `node tests/test_puzzles_core.cjs`: maze building and tracking, connect-the-dots pictures and grading.
- `node tests/test_puzzles_browser.cjs [screenshot-folder]`: plays a maze and a dot picture in headless Chrome.
- `node tests/test_app.cjs [screenshot-folder]`: every game is on the home page, in the offline list, and opens and leads home with no network.
- `node tests/test_new_core.cjs`: questions, boards and voice clips of Maze It, Sound It, Match It, Pattern It, Music It and Zoo Keeper.
- `node tests/test_new_browser.cjs <mazes|sounds|match|patterns|music|zoo|all> [screenshot-folder]`: plays each of them in headless Chrome.
- `node tests/test_math_core.cjs`: Count It questions, levels and spoken-answer matching.
- `node tests/test_math_browser.cjs [screenshot-folder]`: plays Count It rounds in headless Chrome, including tracing the answers.

## Using it on an iPad
Open the home page in Safari, tap Share, then Add to Home Screen. That one icon holds all the games, opens full-screen and works offline.
