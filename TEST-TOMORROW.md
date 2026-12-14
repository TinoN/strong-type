# German Layout Test

## How to test

1. Start the dev server:
   ```bash
   cd /tmp/strong-type
   npm run dev
   ```
   This runs `wrangler dev` at http://127.0.0.1:8788 (8787 if free)

2. Open the page with a query string, e.g. http://127.0.0.1:8788/?x=1
   A bare `http://127.0.0.1:8788/` shows the developer input-check harness
   instead of the game, because the dev build runs with `--mode harness`.
   Any query string switches to the real game.

3. The game auto-detects German layout if your browser languages include `de-*`
   (check: `navigator.languages` in browser console)

4. German QWERTZ features:
   - Y and Z swapped (QWERTZ instead of QWERTY)
   - Umlauts: ö, ä, ü on letter keys (same positions as ;, ', [ in US)
   - ß on the - key position
   - Shifted symbols: °!"§$%&/()=?*+~'`}{ (German mapping)
   - Guide hands show German home row: ASDF JKLÖ
   - Coach guidance uses German home row positions
   - Ink Turf uses German tile rows
   - Stage Beat uses German home row lanes

## Test files

- `src/keyboard.ts`: Layout detection, US + German layouts, finger zones
- `src/journey/coach.ts`: Uses homeRow() for guidance
- `src/journey/skills.ts`: Home keys include ö ä
- `src/ink-turf/index.ts`: German tile rows
- `src/stage-beat/main.ts`: German home row lanes

## Tests

```bash
npm test          # 28 unit tests
npm run test:stage  # 9 e2e tests (4 window sizes + details)
```

All pass.
