# Tile Drop

After `npm ci`, run `npx --no-install vite --host 127.0.0.1` and open `/tile-drop.html` on the printed local URL. This standalone practice page is not an entry point for the release build.

Click the board and type the letter on the tile, or tap the lit key. A miss resets the streak without moving the tile. Twelve placements clear four rows. Each tile earns 100 points and each row earns 200. After the first tile, a correct first try adds up to 50 points, decreasing to zero over 2.5 seconds of active play. There is no time limit. Eleven or more first tries earn a gold star.

Changing key sets starts a new round. Toggling the landing guide keeps the round. Restart or play again for another sequence. This page keeps no saved scores or progress.
