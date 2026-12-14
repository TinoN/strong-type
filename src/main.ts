import type { RoundFrame } from './journey/games'

const frame = window.frameElement as RoundFrame | null
const main = document.querySelector('main')!
if (frame?.round) {
  void import('./journey/round').then(({ start }) => start(frame)).catch(() => {
    if (!frame.isConnected) return
    document.body.textContent = 'Could not load this game.'
    frame.round?.hooks.onError?.()
  })
} else if (import.meta.env.MODE === 'harness' && location.hostname === '127.0.0.1' && !location.search) {
  void import('./harness').then(({ mount }) => mount(main))
} else {
  // The page has no text of its own until the stage arrives, so a failed load must say so.
  void Promise.all([import('./journey'), import('./journey/games')])
    .then(([{ mountJourney }, { games }]) => mountJourney(main, games(import.meta.url)))
    .catch(() => { main.textContent = 'Strong Type could not load. Check your connection, then reload the page.' })
}
