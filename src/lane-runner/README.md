# Lane Runner · Stage 4

Run `npm ci`, then `npx --no-install vite --host 127.0.0.1` and open `/lane-runner.html` on the printed local URL. Like Tile Drop, this standalone practice page is outside the release build. It saves no results.

Click the station and type the gold letter, or tap its lit key. The courier switches tracks on a match. Misses break the streak but hold the target until corrected, with no time limit. A position counts once for accuracy. A first try earns 100 points, a correction 50. After the opening letter, a first try can add 50 speed points, decreasing by one every 40 ms since the last pickup. Speed never affects completion.

Runs start at 26 letters in Day mode. Each full block of 26 covers A–Z once. Pick another length (13, 26 or 52) for a fresh run. Day and Sunset keep the current route. Restart and Run again shuffle the letters. Reduced motion skips the chase animation.
