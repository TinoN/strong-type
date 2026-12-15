import { layoutLabel, toggleLayout } from './keyboard.ts'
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
  // A small badge shows the detected board and lets the player switch it by hand.
  const badge = document.createElement('div')
  badge.className = 'layout-badge'
  badge.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:50;display:flex;gap:6px;align-items:center;' +
    'font:600 12px/1 system-ui,sans-serif;color:#39385c;background:#ffffffd9;border:1px solid #c9c7e4;' +
    'border-radius:999px;padding:5px 10px;'
  const name = document.createElement('span')
  name.textContent = layoutLabel()
  const switchButton = document.createElement('button')
  switchButton.type = 'button'
  switchButton.textContent = 'switch'
  switchButton.style.cssText = 'font:inherit;color:#4d8dff;background:none;border:none;cursor:pointer;padding:0;'
  switchButton.onclick = () => toggleLayout()
  badge.append(name, switchButton)
  document.body.append(badge)
  // The page has no text of its own until the stage arrives, so a failed load must say so.
  void Promise.all([import('./journey'), import('./journey/games')])
    .then(([{ mountJourney }, { games }]) => mountJourney(main, games(import.meta.url)))
    .catch(() => { main.textContent = 'Strong Type could not load. Check your connection, then reload the page.' })
}
