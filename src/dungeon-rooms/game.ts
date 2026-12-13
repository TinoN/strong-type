import { mountDeck, inRound } from '../deck'
import { baseKey, needsShift } from '../keyboard'
import { canvas, drawRoom, halls, paint } from './art'
import './game.css'

const root = document.querySelector<HTMLElement>('#bell-game')!
const main = root.querySelector<HTMLElement>('.bell-wrap')!
const restart = root.querySelector<HTMLButtonElement>('.bell-again')!
const preferences = root.querySelectorAll<HTMLButtonElement>('[data-pref]')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const routes = { 3: [0, 1, 4], 5: [0, 1, 2, 3, 4] }
const config: { roomCount: 3 | 5; inscriptions: 'short' | 'long' } = { roomCount: 3, inscriptions: 'short' }
let route = routes[config.roomCount]
let room = 0,
  cursor = 0,
  streak = 0,
  hits = 0,
  attempts = 0,
  clean = 0,
  points = 0,
  bonus = 0,
  elapsed = 0,
  frame = 0
let since: number | null = null
let opening = false,
  won = false,
  mistake = false,
  armed = false
const hall = () => halls[route[room]!]!
const phrase = () => hall()[config.inscriptions]
const target = () => (opening || won ? '' : phrase()[cursor]!)

function pause() {
  if (since !== null) {
    elapsed += performance.now() - since
    since = null
  }
}
function resume() {
  if (
    since === null &&
    (cursor > 0 || mistake) &&
    !won &&
    !opening &&
    document.activeElement === screen &&
    document.hasFocus()
  )
    since = performance.now()
}
const deck = mountDeck(main, {
  name: 'Dungeon Rooms',
  content: canvas,
  howTo: 'Click the room to type, or tap the keys below it. Tap Shift before a capital or shifted symbol.',
  onKey: press,
  sound: 'dungeon-rooms',
  exact: {
    onShift(active) {
      if (opening) finishDoor()
      if (won && active) {
        deck.clearShift()
        return
      }
      armed = active
      render()
    },
  },
})
const screen = main.querySelector<HTMLElement>('.screen')!,
  hint = main.querySelector<HTMLElement>('.focus-hint')!,
  prompt = main.querySelector<HTMLElement>('.prompt')!,
  stats = main.querySelector('.stats')!,
  cue = main.querySelector('.guidance')!
let compact = screen.clientWidth < 520
const enter = () => screen.focus({ preventScroll: true })
screen.addEventListener('focus', () => {
  resume()
  focusCue()
})
screen.addEventListener('blur', () => {
  pause()
  focusCue()
})
screen.onclick = () => {
  if (won) reset(true)
  else enter()
}
window.addEventListener('blur', pause)
window.addEventListener('focus', resume)
screen.addEventListener('keydown', (e) => {
  if (won && e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
    e.preventDefault()
    if (!e.repeat) reset(true)
  }
})
function render(phase = 0, f = 0) {
  paint(
    {
      count: route.length,
      name: hall().name,
      room,
      compact,
      points,
      won,
      opening,
      bonus,
      mistake,
      armed,
      next: target(),
      cursor,
      length: phrase().length,
      clean,
      hits,
    },
    phase,
    f,
  )
}
function focusCue() {
  const active = document.activeElement === screen
  hint.textContent = won
    ? 'Play again'
    : !active
      ? attempts
        ? 'Click to resume'
        : 'Click to type'
      : 'Type the lit key'
  hint.hidden = !won && (opening || (active && attempts > 0))
}
function redraw() {
  const k = target(),
    name = hall().name
  main.querySelector<HTMLElement>('.deck')!.style.backgroundColor = hall().tint
  prompt.classList.toggle('bell-long', config.inscriptions === 'long' && !won)
  prompt.classList.toggle('bell-error', mistake)
  const line = won ? 'Vault open' : phrase()
  deck.show(line, won ? line.length : cursor, streak, hits, attempts)
  main.querySelector('.name')!.textContent = `Dungeon Rooms · ${room + 1}/${route.length}`
  restart.textContent = won ? 'Play again' : 'Restart'
  const label = won
    ? 'Vault open. ' + points + (inRound() ? ' points.' : ' points. Press Enter to replay.')
    : opening
      ? 'Door open.'
      : `${name}. ${phrase()} Next: ${k === ' ' ? 'space' : needsShift(k) ? 'Shift plus ' + baseKey(k) : k}.`
  screen.setAttribute('aria-label', `Dungeon Rooms. Room ${room + 1} of ${route.length}. ${label}`)
  screen.setAttribute(
    'aria-description',
    won ? 'Click to replay.' : 'Type each character exactly. Correct a miss in place. No time limit.',
  )
  if (won || opening || mistake || cursor === 0) cue.textContent = (mistake ? 'Try again. ' : '') + label
  if (won) {
    stats.textContent = `${clean}/${hits} first try`
  }
  prompt.classList.toggle('done', won)
  focusCue()
  render()
}
function reset(focus: boolean) {
  cancelAnimationFrame(frame)
  deck.clearShift()
  route = routes[config.roomCount]
  room = cursor = streak = hits = attempts = clean = points = bonus = elapsed = 0
  since = null
  opening = won = mistake = armed = false
  drawRoom(route[0]!)
  if (focus) enter()
  redraw()
}
function finishDoor() {
  cancelAnimationFrame(frame)
  opening = false
  armed = false
  since = null
  elapsed = 0
  if (room + 1 === route.length) won = true
  else {
    room++
    cursor = 0
    drawRoom(route[room]!)
  }
  redraw()
}
function react() {
  cancelAnimationFrame(frame)
  if (motion.matches) {
    if (opening) finishDoor()
    return
  }
  const started = performance.now(),
    duration = opening ? 860 : mistake ? 190 : 155
  let last = -1
  function tick(now: number) {
    const a = Math.max(0, (now - started) / duration),
      step = Math.floor(a * (opening ? 24 : 4))
    if (a >= 1) {
      if (opening) finishDoor()
      else render()
      return
    }
    if (step !== last) {
      last = step
      render(1 + (step % 4), opening ? a : 0)
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
// A fast typist can reach the next room before the gate animation ends.
function press(key: string) {
  if (opening) finishDoor()
  if (won) return
  if (since == null) since = performance.now()
  const ok = key === target()
  attempts++
  deck.feedback(key, ok)
  if (ok) {
    streak++
    hits++
    points += 10
    if (!mistake) {
      clean++
      points += 5
    }
    cursor++
    mistake = false
    if (cursor === phrase().length) {
      deck.payoff()
      pause()
      bonus = Math.min(50, Math.floor((24000 * (cursor - 1)) / Math.max(1, elapsed)))
      points += bonus
      opening = true
    }
  } else {
    mistake = true
    streak = 0
  }
  redraw()
  react()
}
function showSettings() {
  for (const btn of preferences) {
    const value = btn.dataset.pref === 'roomCount' ? config.roomCount : config.inscriptions
    btn.setAttribute('aria-pressed', String(String(value) === btn.dataset.pick))
  }
}
for (const btn of preferences)
  btn.onclick = () => {
    if (btn.getAttribute('aria-pressed') !== 'true') {
      const pick = btn.dataset.pick
      if (pick === '3' || pick === '5') config.roomCount = pick === '3' ? 3 : 5
      else if (pick === 'short' || pick === 'long') config.inscriptions = pick
      showSettings()
      reset(false)
    }
    enter()
  }
restart.onclick = () => reset(true)
showSettings()
reset(false)
new ResizeObserver(() => {
  const next = screen.clientWidth < 520
  if (next !== compact) {
    compact = next
    if (!opening) render()
  }
}).observe(screen)
