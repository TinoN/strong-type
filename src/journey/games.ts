import type { Game, Hooks } from './index'
import { route, type Level } from './route'
import { sound } from '../sound'
import type { Keys } from '../keyboard'

export type RoundFrame = HTMLIFrameElement & {
  round?: { level: Level; hooks: Hooks; practice: boolean; keys?: Keys; cleanup?: () => void }
}

// Standalone scenes own document selectors, global listeners, animation clocks and CSS.
// A fresh document gives each mount one lifetime without navigating away from the save.
function mount(level: Level, entry: string): Game {
  return (host, hooks, practice = false, keys) => {
    const frame: RoundFrame = document.createElement('iframe')
    frame.title = level.name
    frame.className = 'trail-game'
    frame.round = { level, hooks, practice, keys }
    const script = document.createElement('script')
    script.type = 'module'
    script.src = entry
    frame.srcdoc = `<!doctype html><html lang="en"><meta charset="utf-8"><main></main>${script.outerHTML}</html>`
    host.replaceChildren(frame)
    return () => {
      frame.round?.cleanup?.()
      sound.endScene()
      delete frame.round
      frame.remove()
    }
  }
}

export function games(entry: string) {
  return Object.fromEntries(route.map(level => [level.id, mount(level, entry)]))
}
