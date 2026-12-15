import { mountDeck } from '../deck'
import { homeRow, layoutText } from '../keyboard.ts'
import './stage.css'

const phrases = ['fjdk', layoutText('sla;'), layoutText('fjdksla;')]
const reaches = ['frf', 'juj']
const positions = phrases.join('').length
// Home-row lanes per layout; the German home row swaps ; for ö (same key).
const lanes = homeRow().replace(/ /g, '').toLowerCase()
const period = 1000 // 60 BPM, independent of audio and frame rate

type Hooks = {
  onCue?: (key: string) => void
  onRepeatedMiss?: (key: string) => void
  onFinish?: (result: { positions: number; firstTries: number }) => void
}

export function mount(root: HTMLElement, hooks: Hooks = {}) {
  const game = document.createElement('div')
  game.className = 'stage-beat'
  root.replaceChildren(game)
  const stage = document.createElement('div')
  stage.className = 'concert'
  stage.setAttribute('aria-hidden', 'true')
  stage.innerHTML = `<strong></strong><em></em><i></i><span></span>
    ${[...lanes].map(key => `<b>${key.toUpperCase()}</b>`).join('')}`
  const pads = stage.querySelectorAll('b')
  pads.forEach((pad, i) => { pad.style.left = `${50 + (i - 3.5) * 68 / 7.5}%` })
  const note = stage.querySelector('i')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let practice = false, phrase = 0, cursor = 0, hits = 0, attempts = 0, streak = 0
  let misses = 0, firstTries = 0, bonuses = 0, lastBonus = -1
  let elapsed = 0, started: number | undefined, frame = 0
  const text = () => (practice ? reaches : phrases)[phrase] ?? ''
  const target = () => text()[cursor] ?? ''
  const time = () => elapsed + (started === undefined ? 0 : performance.now() - started)
  const nearBeat = (ms: number) => Math.abs(ms - Math.round(ms / period) * period) <= 150

  function tick() {
    const ms = time()
    const progress = ms % period / period
    const lane = lanes.indexOf(target()) - 3.5
    stage.classList.toggle('pulse', ms >= period / 2 && nearBeat(ms))
    note.hidden = reduced.matches
    if (!note.hidden) {
      note.style.left = `${50 + lane * (35 + 33 * progress) / 7.5}%`
      note.style.top = `${(135 + 78 * progress) / 2.6}%`
    }
    frame = requestAnimationFrame(tick)
  }

  function focus(active: boolean) {
    if (!active || !target() || practice || document.hidden) {
      elapsed = time()
      started = undefined
      cancelAnimationFrame(frame)
      stage.classList.remove('pulse')
      note.hidden = true
    } else if (started === undefined) {
      started = performance.now()
      tick()
    }
  }

  const deck = mountDeck(game, {
    name: 'Stage Beat', tint: '#24104e', content: stage, onKey: press, onFocus: focus, sound: 'stage-beat',
    howTo: 'Click the stage and type the gold key, or tap the keyboard. Late works too. The beat only adds a bonus.',
  })
  const screen = game.querySelector<HTMLElement>('.screen')!
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  const controls = document.createElement('div')
  controls.className = 'encore'
  controls.innerHTML = '<button type="button">Practice reaches</button><button type="button">Replay</button>'
  const drill = controls.querySelector('button')!
  drill.onclick = () => reset(true)
  controls.querySelectorAll('button')[1]!.onclick = () => reset(false)
  game.append(status, controls)

  function show(message: string) {
    const key = target()
    stage.querySelector('span')!.textContent = practice ? key.toUpperCase() : ''
    game.querySelector<HTMLElement>('.how-to')!.hidden = practice || !key
    const active = practice || !key ? '' : phrase === 0 ? phrases[0]! : lanes
    pads.forEach((pad, i) => {
      pad.classList.toggle('live', active.includes(lanes[i]!))
      pad.classList.toggle('gold', lanes[i] === key)
    })
    stage.querySelector('strong')!.textContent = practice ? 'Practice' : `${hits} / ${positions}`
    stage.querySelector('em')!.textContent = practice ? 'No beat' : `${bonuses} bonus`
    deck.show(text(), cursor, streak, hits, attempts)
    screen.classList.toggle('complete', !key)
    controls.hidden = !!key
    status.textContent = message
    if (practice && key) {
      status.textContent += ` ${phrase ? 'Right' : 'Left'} index: ${cursor === 1 ? 'reach up to' : 'rest on'} ${key.toUpperCase()}.`
    }
  }

  function reset(drill: boolean) {
    practice = drill
    phrase = cursor = hits = attempts = streak = misses = firstTries = bonuses = elapsed = 0
    lastBonus = -1
    show(practice ? 'No beat.' : '60 BPM · Follow the gold key. Every note waits.')
    screen.focus({ preventScroll: true })
    focus(true)
    hooks.onCue?.(target())
  }

  function press(char: string) {
    const key = target()
    if (!key || document.hidden || (!practice && started === undefined)) return
    const correct = char === key
    attempts++
    deck.feedback(char, correct)
    if (reduced.matches) {
      for (const animation of game.querySelector('.keyboard')!.getAnimations({ subtree: true })) animation.cancel()
    }
    if (!correct) {
      streak = 0
      misses++
      show(practice ? 'Try again.' : `Take your time. Try ${key === ';' ? 'semicolon' : key.toUpperCase()} again.`)
      if (misses === 2) hooks.onRepeatedMiss?.(key)
      return
    }
    const ms = time()
    const beat = Math.round(ms / period)
    const bonus = !practice && beat > 0 && beat !== lastBonus && nearBeat(ms)
    if (bonus) {
      lastBonus = beat
      bonuses++
    }
    if (!misses) firstTries++
    misses = 0
    streak++
    hits++
    if (++cursor === text().length) {
      deck.payoff()
      phrase++
      cursor = 0
    }
    if (!target()) {
      focus(false)
      show(practice ? 'Both reaches complete.' : `Show complete! ${firstTries} of ${positions} on the first try. Try F–R–F and J–U–J without a beat.`)
      if (!practice) hooks.onFinish?.({ positions, firstTries })
      return
    }
    show(practice ? 'Good!' : bonus ? 'On beat! +1 bonus' : 'Got it! Every note counts, even late.')
    if (!cursor || practice) hooks.onCue?.(target())
  }

  const sync = () => focus(document.activeElement === screen && document.hasFocus())
  const pause = () => { screen.blur(); focus(false) }
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', sync)
  show('60 BPM · Start with F. Every note waits.')
  hooks.onCue?.(target())
  return () => {
    window.removeEventListener('blur', pause)
    document.removeEventListener('visibilitychange', sync)
    focus(false)
    game.remove()
  }
}
