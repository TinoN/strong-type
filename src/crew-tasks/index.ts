import { mountDeck } from '../deck'
import { codes, CrewRun, positions } from './run'
import { panel } from './panel'
import './style.css'

type Hooks = {
  onFirstUse?: (key: string) => void
  onRepeatedMiss?: (key: string) => void
  onFinish?: (result: { positions: number; firstTries: number }) => void
}

const reaches: Record<string, string> = {
  '1': 'Left little finger from A', '3': 'Left middle finger from D',
  '5': 'Left index finger from F', '6': 'Right index finger from J',
  '8': 'Right middle finger from K', '0': 'Right little finger from ;',
  '4': 'Left index finger from F', '7': 'Right index finger from J',
  '2': 'Left ring finger from S', '9': 'Right ring finger from L',
  '-': 'Right little finger, just right of 0', '/': 'Right little finger, just left of Shift',
}

function lesson(run: CrewRun) {
  if (run.finished) return `All wires connected · ${run.firstTries} of ${positions} right on the first try`
  const key = run.key!
  if (run.misses >= 2) return `Take it slowly. ${reaches[key]}. Find ${key}, then tap once.`
  if (run.misses) return `Try ${key} again · ${reaches[key]}`
  if (run.index === 4 && run.cursor <= 2) return `Tap ${key} · Hyphen (-) is right of 0. No Shift.`
  if (run.index === 5 && run.cursor <= 1) return `Tap ${key} · Slash (/) is left of right Shift. No Shift.`
  return `${reaches[key]} → ${key}`
}

export function mount(root: HTMLElement, hooks: Hooks = {}) {
  const wrapper = document.createElement('div')
  wrapper.className = 'crew-tasks'
  const coach = document.createElement('div')
  coach.className = 'crew-coach'
  coach.setAttribute('role', 'status')
  const stage = document.createElement('div')
  const replay = document.createElement('button')
  replay.type = 'button'
  replay.textContent = 'Play again'
  wrapper.append(coach, stage, replay)
  root.append(wrapper)
  let active = true

  function start() {
    const run = new CrewRun()
    const content = document.createElement('div')
    content.className = 'crew-panel'
    const deck = mountDeck(stage, {
      name: 'Crew Tasks', tint: '#30293e', content, sound: 'crew-tasks',
      howTo: 'Type the lit key or tap it on the keyboard. Finish all six codes to connect the wires.',
      onKey(key) {
        if (!active || !content.isConnected) return
        const index = run.index
        const correct = run.press(key)
        if (correct === undefined) return
        deck.feedback(key, correct)
        if (run.finished || run.index !== index) deck.payoff()
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
          for (const animation of stage.getAnimations({ subtree: true })) animation.cancel()
        }
        render()
        if (run.finished) hooks.onFinish?.({ positions, firstTries: run.firstTries })
        else if (!correct && run.misses === 2) hooks.onRepeatedMiss?.(run.key!)
        else if (correct) firstUse()
      },
    })
    const screen = stage.querySelector<HTMLElement>('.screen')!
    function firstUse() {
      if (run.index < 3) hooks.onFirstUse?.(run.key!)
      if (run.cursor === 0 && run.index >= 4) hooks.onFirstUse?.(run.index === 4 ? '-' : '/')
    }
    function render() {
      content.innerHTML = panel(run)
      deck.show(run.code, run.cursor, run.streak, run.hits, run.attempts)
      coach.textContent = `${run.finished ? 'Crew ready' : `Code ${run.index + 1} of ${codes.length}`} · ${lesson(run)}`
      wrapper.classList.toggle('complete', run.finished)
      replay.hidden = !run.finished || !!hooks.onFinish
    }
    render()
    screen.focus({ preventScroll: true })
    firstUse()
  }
  replay.onclick = start
  start()
  return () => {
    active = false
    replay.onclick = null
    wrapper.remove()
  }
}
