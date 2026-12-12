# Ink Turf

Run `npx --no-install vite --host 127.0.0.1` and open `/ink-turf.html`. Click the arena and type, or tap the shared keyboard. Press Space at each ␣, including between phrases. Leaving the arena pauses play. Play again starts a fresh round.

Import `mount` from `./index` for the journey. Pass a dedicated root and optional hooks:

- `onCue(key)` on the first occurrence of each target in a run, including Space.
- `onRepeatedMiss(key)` on the second miss at a position. Both hooks describe the expected key, never the player's input.
- `onFinish({ positions, firstTries })` once per complete sentence, including a corrected round. This is separate from the deck's per-attempt percentage.

Call the returned cleanup before switching games. Nothing persists here. The percentages on the rollers count distinct A–Z tiles, not positions. A letter can turn pink only once; repeated letters and spaces still advance the sentence.
