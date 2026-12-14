import { mountDeck, inRound } from '../deck'
import { layoutText } from '../keyboard.ts'
import { courseRenderer, type Climb } from './art'
import './course.css'

const prompts = {
  inner: 'fjdkjfkdfkjdjkfd',
  pair: 'fjjfjffjfjfjfjjf',
  home: layoutText('fjdksla;djfs;lak'),
}
const pool = document.querySelector<HTMLSelectElement>('#pool')!
const count = document.querySelector<HTMLSelectElement>('#count')!
const sky = document.querySelector<HTMLSelectElement>('#sky')!
const restart = document.querySelector<HTMLButtonElement>('#reset')!
const game = document.querySelector<HTMLElement>('#game')!
const canvas = document.createElement('canvas')
canvas.width = 1800
canvas.height = 624
canvas.setAttribute('aria-hidden', 'true')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

function fresh(): Climb {
  return {
    text: prompts[pool.value as keyof typeof prompts].slice(0, Number(count.value)),
    daylight: sky.value === 'day',
    hits: 0,
    points: 0,
    first: 0,
    miss: false,
    travel: 0,
    burst: -1,
    finish: -1,
  }
}
const state = fresh()
const art = courseRenderer(canvas, state)
let attempts = 0,
  streak = 0,
  frame = 0,
  lastFrame = 0
let previous: number | undefined
const deck = mountDeck(game, {
  name: 'Obby Climb',
  tint: '#162c52',
  content: canvas,
  howTo:
    'Click the course and type the marked key, or tap it on the deck. There’s no timer. Speed only adds points.',
  onKey,
  sound: 'obby-climb',
  onFocus(active) {
    if (!active) previous = undefined
  },
})
const screen = game.querySelector<HTMLElement>('.screen')!
const hint = game.querySelector<HTMLElement>('.focus-hint')!
const notice = game.querySelector<HTMLElement>('.guidance')!
game.querySelector('.how-to')!.before(document.querySelector('.options')!)
window.addEventListener('blur', () => {
  previous = undefined
})

function onKey(input: string) {
  if (state.hits === state.text.length) return
  const good = input === state.text[state.hits]
  const now = performance.now()
  attempts++
  deck.feedback(input, good)
  if (good) {
    if (state.travel === state.hits) lastFrame = now
    state.points += 100
    if (!state.miss) {
      state.first++
      state.points += 25
      if (previous !== undefined) state.points += Math.round(20 * Math.max(0, 1 - (now - previous) / 3000))
    }
    previous = now
    state.miss = false
    streak++
    state.hits++
    if (state.hits === state.text.length) deck.payoff()
  } else {
    state.miss = true
    streak = 0
  }
  deck.show(state.text, state.hits, streak, state.hits, attempts)
  if (!frame) frame = requestAnimationFrame(update)
}

function update(now: number) {
  frame = 0
  const wasDone = state.travel === state.text.length
  if (reduced.matches) {
    state.travel = state.hits
    state.burst = state.finish = -1
  } else if (state.travel < state.hits) {
    // Input can run ahead of the camera. Always draw each landing, even after a slow frame.
    const next = Math.floor(state.travel) + 1
    const duration = next < state.hits ? 143 : 374
    const elapsed = Math.min(85, Math.max(0, now - lastFrame))
    lastFrame = now
    state.travel = Math.min(next, state.travel + elapsed / duration)
    if (state.travel === next) {
      state.burst = now
      if (next === state.text.length) state.finish = now
    }
  }
  if (!wasDone && state.travel === state.text.length) {
    screen.setAttribute('aria-description', `Summit.${inRound() ? '' : ' Press Enter to play again.'}`)
    restart.textContent = 'Play again'
    restart.classList.add('again')
    hint.hidden = true
    notice.textContent = `Summit. ${state.points} points. ${state.first} of ${state.hits} right on the first try.${inRound() ? '' : ' Press Enter to play again.'}`
  }
  art.render(now)
  if (
    state.travel < state.hits ||
    (state.burst >= 0 && now - state.burst < 430) ||
    (state.finish >= 0 && now - state.finish < 990)
  )
    frame = requestAnimationFrame(update)
}

function reset(focus = true) {
  cancelAnimationFrame(frame)
  frame = attempts = streak = 0
  previous = undefined
  Object.assign(state, fresh())
  restart.textContent = 'Restart'
  restart.classList.remove('again')
  deck.show(state.text, 0, 0, 0, 0)
  notice.textContent = 'Type f.'
  if (focus) screen.focus({ preventScroll: true })
  hint.hidden = document.activeElement === screen
  hint.textContent = 'Click here, then type'
  art.layOut()
  art.render(performance.now())
}
screen.addEventListener('keydown', (event) => {
  if (
    event.key !== 'Enter' ||
    event.repeat ||
    event.isComposing ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.shiftKey
  )
    return
  if (state.travel === state.text.length) {
    event.preventDefault()
    reset()
  }
})
screen.addEventListener('blur', () => {
  if (state.travel === state.text.length) hint.hidden = true
})
screen.addEventListener('focus', () => {
  hint.hidden = true
})
pool.onchange = count.onchange = restart.onclick = () => reset()
sky.onchange = () => {
  state.daylight = sky.value === 'day'
  art.render(performance.now())
  screen.focus({ preventScroll: true })
}
reset(false)
