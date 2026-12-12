import { mountDeck } from '../deck'
import { pairs, route, Signs } from './run'
import './scene.css'

type Hooks = {
  warmup?: boolean
  onCue?: (keys: string) => void
  onRepeatedMiss?: (key: string, position: number) => void
  onFinish?: (result: { positions: number; firstTries: number }) => void
}

export function mount(root: HTMLElement, hooks: Hooks = {}) {
  const game = document.createElement('div')
  game.className = 'ninja-signs'
  root.replaceChildren(game)
  const host = document.createElement('div')
  const scene = document.createElement('div')
  scene.className = 'grove'
  scene.setAttribute('aria-hidden', 'true')
  scene.innerHTML = '<div class="gust"></div><div class="scroll"></div>'
  const scroll = scene.querySelector('.scroll')!
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  const action = document.createElement('button')
  action.type = 'button'
  game.append(host, status, action)
  const cue = 'jnj'
  let practice = hooks.warmup ? 0 : cue.length
  let run = new Signs()
  let live = true
  const deck = mountDeck(host, {
    name: 'Ninja Signs', tint: '#223636', content: scene,
    howTo: 'Type or tap one lit key at a time. Each pair makes one sign. No spaces or timer.',
    onKey: press,
    sound: 'ninja-signs',
    onFocus(active) { game.classList.toggle('paused', !active && run.position < route.length) },
  })
  const screen = host.querySelector<HTMLElement>('.screen')!
  screen.onclick = () => screen.focus({ preventScroll: true })
  action.onclick = () => {
    practice = cue.length
    run = new Signs()
    render()
    screen.focus({ preventScroll: true })
  }

  function render() {
    const { completed, position, misses, firstTries, attempts, streak } = run
    const warming = practice < cue.length
    const done = position === route.length
    const offset = Math.min(Math.max(completed - 2, 0), pairs.length - 4)
    const labels = warming ? [...cue] : pairs.slice(offset, offset + 4)
    const index = warming ? practice : completed - offset
    scroll.replaceChildren(...labels.map((label, i) => {
      const sign = document.createElement('span')
      sign.className = i < index ? 'sealed' : i === index ? 'current' : ''
      sign.textContent = label
      return sign
    }))
    scene.classList.toggle('released', done)
    action.hidden = !warming && (!done || !!hooks.onFinish)
    action.textContent = warming ? 'Skip warm-up' : 'Replay'
    if (warming) {
      deck.show(cue, practice, 0, 0, 0)
      status.textContent = 'Warm-up · Right index finger: start on J, reach down to N, then return to J.'
      return
    }
    const pair = pairs[Math.min(completed, pairs.length - 1)]!
    deck.show(pair, done ? pair.length : position % 2, streak, position, attempts)
    if (done) {
      status.textContent = `Wind move released · 6 signs · ${firstTries}/12 letters right on the first try.`
      return
    }
    const next = route[position]!.toUpperCase()
    const hint = misses ? `Try ${next} again.` : `Type ${next}.`
    const help = misses >= 2 ? ' Follow the lit fingertip.' : ''
    status.textContent = `Sign ${completed + 1} of 6 · ${position % 2 ? pair[0]!.toUpperCase() + ' is set. ' : ''}${hint}${help}`
  }

  function feedback(key: string, correct: boolean) {
    deck.feedback(key, correct)
    // The unshifted deck animates taps even with reduced motion enabled.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const animation of host.querySelector('.keyboard')!.getAnimations({ subtree: true })) animation.cancel()
    }
  }

  function press(key: string) {
    if (!live || !screen.matches(':focus')) return
    if (practice < cue.length) {
      const correct = key === cue[practice]
      feedback(key, correct)
      if (correct) practice++
      render()
      return
    }
    const result = run.press(key)
    if (!result) return
    feedback(key, result !== 'miss')
    if (result === 'release') deck.payoff()
    render()
    if (run.misses === 2) hooks.onRepeatedMiss?.(route[run.position]!, run.position)
    if (result === 'release') hooks.onFinish?.({ positions: run.position, firstTries: run.firstTries })
  }

  render()
  hooks.onCue?.(cue)
  return () => {
    live = false
    game.remove()
  }
}
