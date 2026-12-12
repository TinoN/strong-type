import { mountDeck } from '../deck'
import { baseKey, needsShift } from '../keyboard'
import { positions, Round } from './round'
import './game.css'

type Hooks = {
  onCue?: (target: string) => void
  onRepeatedMiss?: (target: string) => void
  onFinish?: (result: { positions: number; firstTries: number }) => void
}

export function mount(root: HTMLElement, hooks: Hooks = {}) {
  const arena = document.createElement('div')
  arena.className = 'beam-arena'
  arena.innerHTML = `
    <div class="beam-blue"></div><div class="beam-red"></div><div class="beam-clash"></div>
    <div class="beam-hud"><span></span><div class="beam-meter"></div><span></span></div>
    <strong class="beam-call" role="status"></strong>`
  const meter = arena.querySelector<HTMLElement>('.beam-meter')!
  const call = arena.querySelector<HTMLElement>('.beam-call')!
  const blue = arena.querySelector<HTMLElement>('.beam-blue')!
  const red = arena.querySelector<HTMLElement>('.beam-red')!
  const clash = arena.querySelector<HTMLElement>('.beam-clash')!
  let round = new Round()
  let armed = false
  let disposed = false
  const deck = mountDeck(root, {
    name: 'Beam Clash',
    tint: '#30234a',
    sound: 'beam-clash',
    content: arena,
    howTo: 'Type the four bursts or tap the keys below. Take your time. Quick hits earn bonus points.',
    exact: { onShift(active) {
      armed = active
      if (active && round.won) deck.clearShift()
      else showCall()
    } },
    onKey(key) {
      if (disposed || !document.hasFocus()) return
      const banked = round.banked
      const hit = round.press(key, performance.now())
      if (hit === undefined) return
      deck.feedback(key, hit)
      if (round.banked !== banked) deck.payoff()
      draw()
      if (round.won) hooks.onFinish?.({ positions, firstTries: round.firstTries })
      else if (hit) hooks.onCue?.(round.target!)
      else if (round.misses === 2) hooks.onRepeatedMiss?.(round.target!)
    },
  })
  const screen = root.querySelector<HTMLElement>('.screen')!
  const hint = screen.querySelector<HTMLElement>('.focus-hint')!
  const replay = document.createElement('button')
  replay.type = 'button'
  replay.className = 'beam-replay'
  replay.textContent = 'Play again'
  root.append(replay)

  function showCall() {
    const next = round.target
    const key = next === ' ' ? 'Space' : next && baseKey(next).toUpperCase()
    let message = ''
    if (!next) message = 'You win!'
    else if (armed && !needsShift(next)) message = 'Tap Shift to turn it off'
    else if (needsShift(next)) message = armed ? `Tap ${next}` : `Shift + ${key}`
    else if (next === ' ') message = 'Space'
    else if (round.misses) message = next !== key ? `Try lowercase ${next}` : `Try ${key}`
    call.textContent = message
  }

  function draw() {
    const text = round.won ? `${round.firstTries}/${positions} first tries` : round.prompt
    deck.show(text, round.won ? text.length : round.cursor, round.streak, round.hits, round.attempts)
    meter.previousElementSibling!.textContent = `Bursts ${round.banked}/4`
    meter.nextElementSibling!.textContent = `Bonus +${round.bonus}`
    meter.style.setProperty('--lead', `${100 * round.hits / positions}%`)
    // Anchor the tapered beams at the two palms in the 750-unit illustration.
    const x = round.won ? 561 : 360 + 165 * round.hits / positions
    blue.style.transform = `scaleX(${(x - 296) / 137})`
    red.style.transform = `scaleX(${(561 - x) / 116})`
    clash.style.transform = `translateX(${100 * (x - 432) / 750}%)`
    replay.hidden = !round.won || !!hooks.onFinish
    showCall()
    focus()
  }

  function focus() {
    const active = document.hasFocus() && document.activeElement === screen
    if (!active) {
      round.pause()
      deck.clearShift()
    }
    hint.hidden = round.won || active
    hint.textContent = round.attempts ? 'Paused · Click to resume' : 'Click to type'
    call.hidden = !round.won && !active
  }

  const listeners = new AbortController()
  const { signal } = listeners
  for (const event of ['focus', 'blur']) {
    screen.addEventListener(event, focus, { signal })
    window.addEventListener(event, focus, { signal })
  }
  replay.addEventListener('click', () => {
    round = new Round()
    deck.clearShift()
    screen.focus({ preventScroll: true })
    draw()
    hooks.onCue?.(round.target!)
  }, { signal })
  draw()
  hooks.onCue?.(round.target!)
  return () => {
    disposed = true
    listeners.abort()
    root.replaceChildren()
  }
}
