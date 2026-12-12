import { mountDeck } from '../deck'
import './rush.css'

const prompts = ['go', 'streak', 'go.', 'go, go.', 'red ring.']

type Hooks = {
  onCue?: (target: string) => void
  onRepeatedMiss?: (target: string) => void
  onFinish?: (result: { positions: number; firstTries: number }) => void
}

const tips: Record<string, string> = {
  '.': 'Period (.) · Reach down from L with your right ring finger.',
  ',': 'Comma (,) · Reach down from K with your right middle finger.',
  ' ': 'Space · Tap the long key with your thumb.',
}

export function mount(root: HTMLElement, hooks: Hooks = {}) {
  const game = document.createElement('div')
  game.className = 'ring-rush'
  const field = document.createElement('div')
  field.className = 'rush-field'
  field.setAttribute('aria-hidden', 'true')
  field.innerHTML = `
    <div class="rush-score">RINGS <b></b><br>CHAIN <b></b></div>
    <div class="rush-hare"></div>
    <div class="rush-trail"></div>`
  const rings = field.querySelector('b:first-of-type')!
  const chain = field.querySelector('b:last-of-type')!
  const hare = field.querySelector('.rush-hare')!
  const trail = field.querySelector('.rush-trail')!
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  const replay = document.createElement('button')
  replay.type = 'button'
  replay.textContent = 'Play again'
  replay.hidden = true
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let round = 0, cursor = 0, positions = 0, attempts = 0, streak = 0, firstTries = 0, misses = 0
  let shifted = false
  const seen = new Set<string>()
  const deck = mountDeck(game, {
    name: 'Ring Rush', tint: '#1b267d', content: field, sound: 'ring-rush',
    howTo: 'Copy each ring in lowercase. Take your time. A miss resets only the chain.',
    exact: { onShift(active) { shifted = active; guide() } },
    onKey: type,
    onFocus(active) {
      if (!active) stopEffects()
    },
  })
  const screen = game.querySelector<HTMLElement>('.screen')!
  game.querySelector('.how-to')!.before(status, replay)
  root.replaceChildren(game)

  function guide(message?: string) {
    const target = prompts[round]?.[cursor]
    if (!target) return
    const tip = shifted ? 'Tap Shift again to turn it off.' : tips[target] ?? `Type a lowercase ${target}.`
    status.textContent = `${round + 1} of ${prompts.length} · ${message ?? tip}`
  }

  function draw() {
    const text = prompts[round]!
    deck.show(text, cursor, streak, positions, attempts)
    rings.textContent = String(positions).padStart(2, '0')
    chain.textContent = String(streak).padStart(2, '0')
    trail.replaceChildren(...Array.from(text.slice(cursor), (ch, i) => {
      const ring = document.createElement('span')
      if (ch === ' ') ring.className = 'rush-space'
      else ring.textContent = ch
      if (ch === '.' || ch === ',') ring.className = 'rush-mark'
      ring.style.left = `${(107 + 26 * i) / 375 * 100}%`
      ring.style.top = `${(69 - Math.min(32, Math.round(32 * (i / 5) ** 2))) / 130 * 100}%`
      return ring
    }))
    const target = text[cursor]
    if (!target) {
      game.classList.add('rush-done')
      trail.textContent = 'Loop complete'
      status.textContent = `All ${positions} rings collected · ${firstTries} on the first try.`
      replay.hidden = Boolean(hooks.onFinish)
      if (!replay.hidden) replay.focus({ preventScroll: true })
      hooks.onFinish?.({ positions, firstTries })
    } else {
      guide()
      if (!seen.has(target)) {
        seen.add(target)
        hooks.onCue?.(target)
      }
    }
  }

  function stopEffects() {
    for (const effect of field.getAnimations({ subtree: true })) effect.cancel()
    field.querySelectorAll('.rush-spark').forEach(spark => spark.remove())
  }

  function scatter() {
    for (let i = 0; i < Math.min(4, streak); i++) {
      const spark = document.createElement('span')
      spark.className = 'rush-spark'
      field.append(spark)
      const x = (i % 2 ? 1 : -1) * (i < 2 ? 6 : 10)
      const flight = spark.animate([
        { transform: 'none' }, { transform: `translate(${x / 2}cqw, -7cqw)` },
        { transform: `translate(${x}cqw, 4cqw)`, opacity: 0 },
      ], 420)
      flight.onfinish = () => spark.remove()
    }
  }

  function type(character: string) {
    const text = prompts[round]
    if (!text?.[cursor] || !game.isConnected) return
    const target = text[cursor]!
    const correct = character === target
    attempts++
    deck.feedback(character, correct)
    stopEffects()
    if (!correct) {
      if (!motion.matches) scatter()
      streak = 0
      misses++
      chain.textContent = '00'
      deck.show(text, cursor, streak, positions, attempts)
      guide(/[A-Z]/.test(character) ? 'Release Shift and check Caps Lock. Try lowercase.'
        : tips[target] ?? `Try again. Find the lit ${target.toUpperCase()} key.`)
      if (misses === 2) hooks.onRepeatedMiss?.(target)
      return
    }
    if (!motion.matches) {
      hare.animate([{ transform: 'none' }, { transform: 'translate(1cqw, -2cqw)' }, { transform: 'none' }], 220)
    }
    if (!misses) firstTries++
    misses = 0
    positions++
    streak++
    cursor++
    if (cursor === text.length) deck.payoff()
    if (cursor === text.length && round + 1 < prompts.length) {
      round++
      cursor = 0
    }
    draw()
  }

  replay.onclick = () => {
    round = cursor = positions = attempts = streak = firstTries = misses = 0
    game.classList.remove('rush-done')
    seen.clear()
    stopEffects()
    deck.clearShift()
    replay.hidden = true
    screen.focus({ preventScroll: true })
    draw()
  }
  screen.focus({ preventScroll: true })
  draw()
  return () => {
    stopEffects()
    game.remove()
  }
}
