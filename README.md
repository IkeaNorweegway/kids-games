# Kids Games

Browser games for kids. Plain HTML, CSS and JavaScript. No install, runs on iPad, Chromebook and desktop.

## Rules for every game
- One self-contained folder per game in `games/<name>/` with its own `index.html`.
- Touch first: tap targets at least 44px, nothing that needs hover or a keyboard.
- Works at iPad sizes (1024x768 and 820x1180) with no scrolling during play.
- Safe for kids: no accounts, no ads, no tracking, no external requests, no personal data collected.
- Sound starts only after the first tap (iOS rule).
- Progress, if saved, uses localStorage and the game still works if it is cleared.

## Layout
- `index.html`: home page linking every game
- `games/`: one folder per game

## Games
- `games/handwriting/`: Write It! Trace letters, numbers and sentences with a stylus. Research and design notes in `docs/handwriting-research.md`.

## Tests
- `node tests/test_core.cjs`: grading and layout, no browser needed.
- `node tests/test_browser.cjs [screenshot-folder]`: drives the game in headless Chrome (needs `google-chrome`).

## Using it on an iPad
Open the site in Safari, tap Share, then Add to Home Screen. It then opens full-screen and works offline.
