# Garden Grow

Run `npm ci`, then `npx --no-install vite --host 127.0.0.1` and open `/garden-grow.html`. Click the garden and type or tap the drawn keys. Water five seeds without a deadline. Release E before the second E in `seed`. Use one Space inside `pea pod`, not between prompts.

Import `mount` from `index.ts` and call `mount(root, hooks)` with an empty host. Call its returned cleanup before changing games. All hooks are optional:

- `onCue(key)` marks the opening example, repeated E, first P, first M and Space. Keys are lowercase or a literal space.
- `onRepeatedMiss(key)` signals the second miss at a position. The original prompt stays active.
- `onFinish({ positions, firstTries })` reports each full garden once. The deck measures all attempts separately. Replay starts a fresh full round. Practice revisits each missed seed once without firing journey hooks, even if all five need practice.

The backdrop and crop strip are separate renders of the original block garden artwork. They stay in this standalone module, outside the release build.
