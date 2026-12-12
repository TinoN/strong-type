# Web Swing

After `npm ci`, run `npx --no-install vite --host 127.0.0.1` and open `/web-swing.html` on the printed local URL. This standalone stage 6 practice page stays outside the release build.

Click the comic and type, or tap the drawn keys. A miss resets the streak and holds the current character, including spaces and periods. Accuracy counts every attempt. Each first-try match adds 10 points. Each period earns 100 crossing points and up to 100 speed points. You can start the next sentence during the swing.

Speed is rounded words per minute at five characters per word, measured over the intervals from the first input to the final period, excluding time out of focus. Nothing requires a minimum speed or accuracy. Reduced motion skips the flight.

Day and three blocks are the defaults. Switching editions keeps progress. Changing route length starts over. Restart and Play again keep both settings. Input and scores stay in memory only.
