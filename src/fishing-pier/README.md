# Fishing Pier · Stage 3

With Node 24, run `npm ci` and `npx vite --host 127.0.0.1` at the project root. Open `/fishing-pier.html` on the local server. This standalone prototype is not an entry point in the release build.

Click the pier and type or click the lit keys. Each position counts once for first-try accuracy. A miss resets the streak but keeps the same letter. Each fish earns 100 points, five per first-try letter and up to 20 for speed: round 10 times the number of letters after the first divided by active seconds since the first attempt. Leaving the game unfocused pauses that clock. There is no deadline.

The default is five mixed catches. Change either setting to start over, or restart without changing them. The next word accepts input during the catch reveal. Press Enter or choose Cast again at the journal to replay.
