# Handwriting app: research notes and design decisions

Searched 2026-12-12. Findings are practitioner and curriculum guidance more than controlled trials. Where a search could not confirm something, it says so.

## What the research says, and what we did with it

| Finding | Source | Design decision |
|---|---|---|
| Children draw in stages: imitate, copy, then write independently. Pre-writing shapes come in a developmental order (line, circle, cross, square, slanted lines, X, triangle). | [HCPSS developmentally appropriate handwriting](https://hcpss.instructure.com/courses/76121/modules/items/1782625), [AOTA pre-writing infographic](https://cysis.aota.org/wp-content/uploads/2025/06/cysis-pre-writing-handwriting-infographic-.pdf) | Level 1 opens with a Warm-up shapes lesson in that order. |
| Teach letters that combine vertical and horizontal lines first (L, I, T). | HCPSS, same page | Capitals start with the line letters L I T H E F, then curves, then diagonals. |
| Start with the motor pattern (correct stroke formation), not perfect size or neatness. Arrow and start cues stop children practising wrong formations. | [Reading Rockets](https://www.readingrockets.org/article/importance-teaching-handwriting) | Numbered start dots, a direction check on every stroke, and a "start at the green dot" retry instead of a fail. Size shrinks only in later levels. |
| Practice helps letter learning, but varied examples matter more than tracing one prototype over and over. | [APA summary](https://www.apa.org/pubs/highlights/spotlight/issue-63) | Each row fades: full dots, faint dots, start dot only, then from memory. Sentence mode adds her own words. |
| Kindergarten work is path of movement plus tracing, copying and printing from memory. Direct instruction in Grade 1 runs in short, consistent lessons of about 20 minutes. | [The Conversation](https://theconversation.com:443/teaching-cursive-handwriting-to-young-children-heres-how-they-learn-and-resources-for-instruction-222243) | A lesson is 4 to 6 short rows, with no timer. A gentle "nice break" nudge after about 20 minutes. |
| Stroke order and sequence are a real teaching choice (several orders exist for a letter such as T). | [NYU stroke-sequence paper](https://bpb-us-e1.wpmucdn.com/wp.nyu.edu/dist/f/9784/files/2023/04/A-Frame-of-Reference-for-Learning-Sequential-Strokes-for-Printing-Letters-a.pdf) | One consistent stroke order per glyph, all top-to-bottom and left-to-right, in `glyphs.js`. A Grown-up note says to match the school's program if it differs. |
| Large lines first, then narrower ruled paper as control improves. | Commercial guidance only (not research) | Five size levels from about 220 px down to 48 px letter height. |

## Gaps (not confirmed)
- No strong trial evidence that tracing beats copying (or the reverse) for size or spacing.
- No authoritative stroke-by-stroke chart for every letter. Check against the school's program (for example Handwriting Without Tears or Zaner-Bloser).
- Children's privacy rules (COPPA and similar) for the browser speech API were not covered by the search.

## Technical findings (iPad Safari)
- Use Pointer Events with `touch-action: none` on the canvas and branch on `pointerType === "pen"` ([W3C Pointer Events](https://www.w3.org/TR/2025/CRD-pointerevents3-20251027/)).
- Safari reports that a pencil stroke blocks touch input until the pencil lifts. Developer reports only, not confirmed against Apple docs ([Apple forums](https://developer.apple.com/forums/thread/664108)). We ignore touch once a pen has been seen (palm rejection), with a Grown-up switch for finger drawing.
- `pointermove` can be sparse with Apple Pencil Pro ([Apple forums](https://developer.apple.com/forums/thread/776468)). We read `getCoalescedEvents()` and join points with straight segments.
- Speech recognition is available in iOS Safari 14.5+ as `webkitSpeechRecognition`, must start from a tap, and `continuous` mode is unreliable on iOS ([Apple forums](https://developer.apple.com/forums/thread/699881), [caniuse](https://caniuse.com/web-speech)). We use one-shot recognition.
- Safari may send the audio to Apple's servers for recognition. The app stores and sends nothing itself. The Grown-up panel says so, and the sentence can always be typed.

## Interface for a child who cannot read yet (2026-12-12 revision)
- Every action is a picture button: play, back, the path, pick a letter, sentence, show me, try again, say it, skip.
- Cues are shown, not told. A new letter starts with its name spoken and a green line drawing the strokes in order. A stroke that misses fades away softly and the demonstration replays for that stroke. The next start dot pulses.
- Feedback is stars, colour and soft tones. There are no error buzzers and no timers.
- The home screen's big play button goes straight to the next lesson, so no adult is needed to get started.
- Speech: the letter name, or the sentence, is read aloud with the device's own voice (`speechSynthesis`).

## Mazes and connect-the-dots (2026-12-12)
Added as pencil-control warm-ups beside the letters. No new research search was done for this; they follow the same rules as the rest of the app (no reading, no timers, soft feedback, fading support).
- **Mazes** (12, from 3x2 to 12x7 cells): an animal finds its food. Each maze has one way through. A wall stops the line without a buzzer, and the line carries on once the pencil comes back. Going back along the line rubs it out. Cutting a corner a little is allowed. A new maze each play. Stars: 3 for 0–1 bumps, 2 for 2–4, 1 for more. Show me runs a green trail to the finish and caps the maze at 2 stars.
- **Connect the dots** (13 pictures, from 3 dots to 20): each number is said aloud as she reaches it, so it also practises counting to 20. The next dot pulses. The first five pictures show faint lines between dots, and any line she misses twice gets one too. Wandering far off the line fades it. Touching a dot that is not next does nothing. The finished picture colours in, and its name is said aloud. Same star bands as the mazes.
- Stars count toward the home total and are saved in the same place (`writeit-v1`, under `pz`). Clear all stars clears these too. Unlock every level opens them all.


## Left-handed writers (added 2026-12-19)
Left-handed children usually keep the same letter shapes but pull across lines right to left (pushing a pencil rightwards with the left hand drags, smudges and hides the line), and many draw circles clockwise. The Left-handed switch in the grown-up panel uses a second stroke set: every straight across stroke reversed; Z, z, 7, 4 and e split so their across lines can be pulled; o, O, 0, Q, the warm-up circle and the bowls of a, d, g, q go clockwise; c and C are drawn from their lower end. The start dots, arrows, demonstration and the direction check all follow it, and Count It's numbers use the same setting.
