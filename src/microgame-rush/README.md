# Microgame Rush · Stage 6 speed practice

After `npm ci`, run `npx --no-install vite --host 127.0.0.1` and open `/microgame-rush.html` on the printed local URL. This standalone level is outside the release build and saves no progress.

Click the scene and type, or click the lit keys. A miss holds the letter for correction. Each of the five words earns 100 points, plus 50 for finishing within five active seconds of its first attempt. Losing focus pauses the clock. Running out of bonus time never ends a word.

First up rotates the sequence and restarts it. Hold sets the length of each punchline; typing advances immediately. The default is Slurp first with a 0.7-second hold. Results count first tries by letter position, while the deck counts accuracy by attempt. Practice repeats only the first missed word. Play again or Enter starts a full run.
