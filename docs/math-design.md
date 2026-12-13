# Count It!: design notes

Preschool math practice for a child who cannot read yet. Same rules as every game in this repo: picture buttons, spoken cues, calm sounds, no timers.

## One question, four steps
1. **Hear it.** The question is read aloud (the speaker button repeats it). Only numbers and math symbols appear on screen.
2. **Work it out on the mat** (right side, or below in portrait):
   - Adding and taking away: ten frames of two columns of five. Red +, blue + and − buttons, or tap a box. The count is said after every change.
   - Groups of: "add a group" puts another plate with the same number of dots on the mat. Tap dots to count them out loud.
   - Sharing: the cookies are things she moves. She drags a cookie from the pile onto a friend's plate (the plate lights up under her finger), from one plate to another, or back to the pile; letting go anywhere else sends it home. The plate's count is said after each drop. Tapping still works too: tap a friend to give one cookie, tap a cookie to take it back.
   - Fractions: the top shape shows the amount; she taps pieces of the bottom shape until it is the same.
   - Crayon on every mat, for drawing her own picture. The eraser clears the mat.
3. **Say the answer.** One tap on the mic; the browser's speech recogniser hears it. Sound-alikes count ("for" is 4, "ate" is 8), and so does any of the recogniser's top 5 guesses. If nothing is heard, number buttons appear as a back-up. A wrong answer shows the number it heard in soft red, nudges the mat and repeats the question. After two misses the card shows the worked answer and counts it out loud.
4. **Write it.** Write It's tracing engine (`hwcore.js`, `glyphs.js`) and its fading steps, kept for each digit separately: full dots and a demonstration for the first 3 times she writes that digit, faint dots for the next 3, a start dot for the next 3, then from memory. Two misses on a stroke bring the full dots back for that digit.

## Levels
Each kind has its own level. It goes up after 4 first-try answers in a row and down after 2 misses in a row. A round of 5 mixes all five kinds (interleaved, never the same kind twice in a row); the kind tiles on the home screen start a round of just that kind. A grown-up can set levels, kinds, round length and writing help behind the gate.

| Kind | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Adding | up to 5, counters shown | up to 10, shown | up to 10, numbers only: she builds it on the mat | 11 to 20 in two frames |
| Taking away | from up to 5, the ones taken away are crossed out | from up to 10 | from up to 10, numbers only | from 11 to 20 |
| Groups of | 2 or 3 groups of 1 to 3 | up to 4 groups of 5 | one group shown, the rest are empty plates she fills with "add a group" | |
| Sharing | 2 friends | 2 or 3 friends | up to 4 friends | |
| Fractions (same amount) | halves into quarters, sixths, eighths (bars) | thirds into sixths, quarters into eighths (bars or circles) | back to bigger pieces (2/4 = 1/2), symbols shown | |

## Why it is built this way
- **Ten frames show 5 and 10 at a glance.** Filling down the left column first makes "5 and some more" visible, which is the base for adding within 10 and making 10.
- **Concrete, then picture, then symbol.** Each kind starts with every object shown, then takes the picture away so she makes it herself on the mat (adding level 3, groups level 3), and only the top fraction level shows the symbols.
- **Fractions are about the same amount.** Bars are lined up one above the other so she can see when the coloured parts match.
- **Saying before writing.** Saying the answer first means the writing step practises how to form the number, not what the answer is. The dots show the answer only after she has got it.
- **Interleaving** mixes the kinds in every round. A grown-up can still pick one kind for focused practice.

## Privacy
The app stores nothing but stars, levels and writing counts in localStorage. Speech recognition in Safari may send the audio to Apple; the grown-up panel says so, and speaking can be turned off in favour of number buttons.
