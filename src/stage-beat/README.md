# Stage Beat

Run `npx --no-install vite --host 127.0.0.1` and open `/stage-beat.html`. The release entry does not load this game. Focus the concert or tap the drawn keyboard. The gold key waits indefinitely. Each one-second pulse after focus can give one bonus within 150 ms on either side. There is no sound or speed requirement.

`mount(root, hooks)` returns cleanup. Optional `onCue(key)` announces each group and practice reach, `onRepeatedMiss(key)` fires on the second miss at a position, and `onFinish({ positions, firstTries })` fires once after all 16 correct keys. The result offers unscored `frf` and `juj` or a fresh replay. A host can unmount on finish to provide its own practice and replay.
