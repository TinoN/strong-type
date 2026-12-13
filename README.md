<h1 align="center">Strong Type</h1>

<h3 align="center">Learn to touch type by playing 24 small games.</h3>

<p align="center"><a href="https://strongtype.org">strongtype.org</a></p>

## What it is

Most typing tutors drill letters until you quit.
Strong Type teaches the keyboard through a guided journey of 24 short games, each one a small scene with its own art and rules, that start from the first F and J cues and end at full sentences.

It runs in your browser with no account, no ads and no rankings.
Your keystrokes and results never leave the tab.
Finished games, best first-try counts and Skill Keys are saved in your browser's own storage, and play continues in the tab if that storage fails.

## Features

- **A guided journey** - six illustrated chapters of four games each, played on one game stage. Finish four games to open the next chapter, and each finish flies you along the trail to the next warm-up.
- **One steady stage** - the map, warm-ups, games and finishes share one full-height layout with the keyboard always in the same place, and Enter presses the main button, such as Play now or Next.
- **Slow and untimed first** - clock pressure only ever earns bonus points. A word waits for you, so you can take your time and correct as you go.
- **Coaching where you stumble** - warm-ups and every game show the full keyboard with both guide hands, light the next key and name the finger to use, and a second miss at the same position opens a short drill.
- **Skill Keys** - twelve keys, from F & J to Mixed typing. Get a key's pattern right on the first try in two different games to earn it; each warm-up names one key to aim for. Stars and badges earned before Skill Keys stay under Records.
- **A celebration for every finish** - the game's own ending plays, then a winged medal, first-try count and one reward land together. Any key or tap skips ahead, and reduced motion shows the same result at once.
- **Sound for every game** - each game has its own small action and payoff sounds, synthesized in the browser, and the medal's sounds land with its animation, with a final ping only when a Skill Key reaches the wallet. The Sound switch and volume in the header are remembered in this browser.
- **Free practice** - practice a scene with its own options at any time; it cannot unlock other games.
- **Keyboard check** - open it from the map to type the highlighted title characters and see your streak and accuracy until you reload.
- **Private by default** - no analytics, no tracking and no input upload. See [PRIVACY.md](PRIVACY.md).

## The journey

| Chapter | Focus | Games |
| --- | --- | --- |
| 1. Find the keys | Home row and first fingers | Balloon Bop, Obby Climb, Block Miner, Tile Drop |
| 2. Find a rhythm | Keys on the beat, common letter pairs | Stage Beat, Beat Jump, Rhythm Duel, Ninja Signs |
| 3. Build words | Short words and upper and lower rows | Garden Grow, Critter Catch, Lawn Guard, Fishing Pier |
| 4. Use the whole keyboard | Every letter, numbers, hyphen and slash | Lane Runner, Four Elements, Crew Tasks, Ink Turf |
| 5. Type exactly | Punctuation, capitals and Shift | Ring Rush, Spell Duel, Dungeon Rooms, Order Up |
| 6. Build speed without a deadline | Sentences at a comfortable pace | Microgame Rush, Kart Dash, Web Swing, Beam Clash |

## Quick Start

Play at [strongtype.org](https://strongtype.org), or run it locally. You need Node 24, npm and a POSIX shell. No account, domain or Cloudflare login is needed.

```sh
npm ci
npx --no-install vite --host 127.0.0.1
```

Open the printed address, then choose **Start** for the first guided warm-up or **Play now** for the full game. Each game also has its own standalone page, such as `/dungeon-rooms.html`, under the Vite server.

## Privacy

Practice runs in the tab. The site sends no keystrokes or results and has no accounts, ads or rankings. Cloudflare hosts it and receives request details, such as IP addresses, to deliver and protect the site. Read the [privacy notice](public/privacy.html) and [PRIVACY.md](PRIVACY.md) for what is stored and for how long.

## Documentation

- [Development notes](docs/development.md) - local harness, journey adapter contract, shared keyboard deck, private progress storage, local ranking rehearsal, deployment and release checklist.
- [PRIVACY.md](PRIVACY.md) - hosting and data handling.

## Development

```sh
npm ci            # Install the locked tools
npm run dev       # Local diagnostic harness on loopback, applies local migrations
npm run build     # Build the static site into dist
npm test          # Build, then run the progress, ranking, routing and game tests
npm run check     # Type-check, test and run a production deploy dry run (uploads nothing)
npm run test:stage  # Check the first paint and walk the journey stage in headless Chrome at four window sizes
```

Use these scripts rather than bare `wrangler dev`, which captures local request traces by default. Keep Cloudflare credentials and real player data out of development. GitHub Actions runs `npm run check` on pull requests and deploys pushes to `main`.

## License

[MIT](LICENSE)
