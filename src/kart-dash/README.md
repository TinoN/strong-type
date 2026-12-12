# Kart Dash · Level 22

Run `npx --no-install vite --host 127.0.0.1` and open `/kart-dash.html` on the printed URL. Click the road to type or tap the drawn keys. Click the road again after a pause. Race again starts a fresh run. This page is outside the release build.

Each correct character moves the race forward and earns 10 points. A space or period banks another 50 if the word and its separator were correct on the first try. A miss keeps the current target. Rank follows distance, never points or time.

`mount(root, hooks)` returns the cleanup function. Optional `onFirstUse(key)` reports the first appearance of a character, `onRepeatedMiss(key)` its second miss at one position and `onFinish({positions, firstTries})` the full finish. The host owns replay and saving. The deck’s percentage measures attempts, not first tries.

The coastal background and transparent racers are separate layers of the original Kart Dash illustration, rendered at twice the deck resolution.
