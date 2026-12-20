# Kids Games

Browser games for kids. Plain HTML, CSS and JavaScript. No install, runs on iPad, Chromebook and desktop.

## Rules for every game
- One self-contained folder per game in `games/<name>/` with its own `index.html`.
- Touch first: tap targets at least 44px, nothing that needs hover or a keyboard.
- Works at iPad sizes (1024x768 and 820x1180) with no scrolling during play.
- Safe for kids: no accounts, no ads, no tracking, no external requests, no personal data collected.
- Sound starts only after the first tap (iOS rule).
- Progress, if saved, uses localStorage and the game still works if it is cleared.
- No reading needed: every button, menu and cue is a picture, an animation or a sound. Words only where they are the content, and in a grown-up panel behind a gate.
- A child can start it alone: the first screen has one big play button that goes straight to the next thing to do.
- Calm and light: pastel colours, soft sounds, no buzzers, no timers.

## Layout
- `index.html`: home page, one picture tile per game (add a game: copy an `<li>`, point it at `games/<name>/`, use the game's icon, and add that icon to `FILES` in `sw.js`)
- `sw.js`, `manifest.webmanifest`, `icon*`: lets the home page work offline and go on a home screen
- `games/`: one folder per game

## Offline caches
Every game shares one origin with the home page (and with any other GitHub Pages site on this account), so a game's service worker must only delete its own old caches: name them `<game>-vN` and filter on that prefix.

## Hosting
GitHub Pages from `main`, root folder: https://ikeanorweegway.github.io/kids-games/. Every push to `main` goes live in a minute or two.

## Games
- `games/handwriting/`: Write It! Trace letters, numbers and sentences with a stylus, plus mazes and connect-the-dots for pencil control (`puzzles.js` logic, `puzzles-ui.js` screens). Research and design notes in `docs/handwriting-research.md`. A Left-handed switch in the grown-up panel swaps in a left-hand stroke set (`LEFT` in `glyphs.js`): same letters, every across line pulled right to left, circles and bowls clockwise. It is saved under `kids-games-hand`, shared with Count It.
- `games/math/`: Count It! Preschool math: adding and taking away on ten frames (two columns of five), groups of, sharing, and fractions as the same amount. She works it out on the mat (counters, add a group, drag cookies onto friends' plates to share them, colour pieces, or a crayon), says the answer, then writes the number with Write It's fading dots. `hwcore.js` and `glyphs.js` are copies of Write It's files: change both together. Design notes in `docs/math-design.md`.

## Tests
- `node tests/test_core.cjs`: grading and layout, no browser needed.
- `node tests/test_browser.cjs [screenshot-folder]`: drives the game in headless Chrome (needs `google-chrome`).
- `node tests/test_puzzles_core.cjs`: maze building and tracking, connect-the-dots pictures and grading.
- `node tests/test_puzzles_browser.cjs [screenshot-folder]`: plays a maze and a dot picture in headless Chrome.
- `node tests/test_math_core.cjs`: Count It questions, levels and spoken-answer matching.
- `node tests/test_math_browser.cjs [screenshot-folder]`: plays Count It rounds in headless Chrome, including tracing the answers.

## Using it on an iPad
Open the site in Safari, tap Share, then Add to Home Screen. It then opens full-screen and works offline.
