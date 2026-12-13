import { mountDeck, inRound } from '../deck'
import { renderer, type Action, type Effect } from './art'
import cove from './cove.png'
import shoal from './shoal.png'
import './style.css'

const mixed = ['tuna', 'puffer', 'ray', 'snapper', 'bass', 'marlin', 'cod', 'grouper', 'tang']
const shortest = [...mixed].sort((a, b) => a.length - b.length || a.localeCompare(b, 'en'))
const directions = 'A miss keeps the fish in place. Type the highlighted letter to keep reeling.'
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const scene = document.querySelector<HTMLElement>('.fpScene')!
const again = document.querySelector<HTMLButtonElement>('.fpAgain')!
const notice = document.querySelector<HTMLElement>('.fpStatus')!
const lake = new Image(),
  sheet = new Image()
const draw = renderer(scene.querySelector('canvas')!.getContext('2d')!, lake, sheet)

function round() {
  const count = Number(
    document.querySelector<HTMLElement>('[data-goal][aria-pressed=true]')!.dataset.goal,
  )
  const order = document.querySelector('[data-order=mixed][aria-pressed=true]') ? mixed : shortest
  return {
    words: order.slice(0, count),
    index: 0,
    pos: 0,
    streak: 0,
    clean: 0,
    attempted: 0,
    miss: false,
    score: 0,
    personal: 0,
    elapsed: 0,
    clock: null as number | null,
  }
}
let game = round()
const finished = () => game.index === game.words.length
let effect: Effect | null = null,
  frame = 0,
  hideCatch = 0
function paint(now = performance.now()) {
  draw(game, effect, now)
}
function animate(now: number) {
  paint(now)
  if (effect && now < effect.start + effect.ms) frame = requestAnimationFrame(animate)
}
function stop() {
  clearTimeout(hideCatch)
  cancelAnimationFrame(frame)
  effect = null
}
function play(action: Action) {
  stop()
  const ms = reduce.matches ? 0 : { win: 490, pull: 365, miss: 265 }[action.kind]
  const start = performance.now()
  if (ms || action.kind === 'win') effect = { ...action, start, ms: ms || 1 }
  if (ms) animate(start)
  else paint(start + 1)
}
function focused(active: boolean) {
  const now = performance.now()
  if (!active && game.clock !== null) {
    game.elapsed += now - game.clock
    game.clock = null
  }
  if (active && game.clock === null && (game.pos || game.miss)) game.clock = now
}
const deck = mountDeck(document.querySelector<HTMLElement>('.fpMount')!, {
  name: 'Fishing Pier',
  reference: 'Stage 3',
  tint: '#164650',
  content: scene,
  howTo: directions,
  onFocus: focused,
  onKey: type,
  sound: 'fishing-pier',
})
const screen = document.querySelector<HTMLElement>('.screen')!
const instructions = document.querySelector('.how-to')!
function sync() {
  deck.show(game.words[game.index] ?? '', game.pos, game.streak, game.clean, game.attempted)
  if (finished()) {
    document.querySelector('.prompt span')!.textContent = 'All caught'
    screen.setAttribute('aria-description', inRound() ? 'Round complete.' : 'Round complete. Press Enter or select Cast again.')
  }
}
function expose() {
  stop()
  paint()
  if (!finished()) return
  again.hidden = false
  notice.textContent = `Round complete. ${game.words.join(', ')}. ${game.score} points. ${game.clean} of ${game.attempted} letters right on the first try.${inRound() ? '' : ' Press Enter to cast again.'}`
  instructions.textContent = `${game.score} points · ${game.clean} of ${game.attempted} letters right on the first try. Cast again to replay.`
}
function type(ch: string) {
  const word = game.words[game.index]
  if (!word) return
  const now = performance.now()
  game.clock ??= now
  const ok = ch === word[game.pos]
  deck.feedback(ch, ok)
  if (!game.miss) {
    game.attempted++
    if (ok) {
      game.streak++
      game.clean++
      game.personal++
    }
  }
  if (!ok) {
    game.miss = true
    game.streak = 0
    sync()
    play({ kind: 'miss' })
    return
  }
  game.pos++
  game.miss = false
  if (game.pos < word.length) {
    sync()
    play({ kind: 'pull' })
    return
  }
  deck.payoff()
  const seconds = Math.max(0.001, (game.elapsed + now - game.clock) / 1000)
  const points = 100 + 5 * game.personal + Math.min(20, Math.round((10 * (word.length - 1)) / seconds))
  game.score += points
  game.index++
  game.personal = game.pos = game.elapsed = 0
  game.clock = null
  // Advance before the reveal so even the very next key acts on the new fish.
  sync()
  screen.classList.toggle('fpDone', finished())
  notice.textContent = `Caught a ${word}. ${points} points. ${game.index} of ${game.words.length} fish.`
  play({ kind: 'win', name: word, points })
  hideCatch = window.setTimeout(expose, reduce.matches ? 950 : 1340)
}
function restart() {
  stop()
  game = round()
  again.hidden = true
  screen.classList.remove('fpDone')
  notice.textContent = ''
  instructions.textContent = directions
  sync()
  paint()
  focusScreen()
}
function focusScreen() {
  screen.focus({ preventScroll: true })
}
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-order],[data-goal]')) {
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return focusScreen()
    button.parentElement!.querySelector('[aria-pressed=true]')!.setAttribute('aria-pressed', 'false')
    button.setAttribute('aria-pressed', 'true')
    restart()
  }
}
again.onclick = restart
document.querySelector<HTMLButtonElement>('.fpReset')!.onclick = restart
screen.onclick = focusScreen
document.querySelector<HTMLElement>('.lane')!.onclick = focusScreen
screen.addEventListener('keydown', (e) => {
  if (
    finished() &&
    !e.repeat &&
    !e.altKey &&
    !e.metaKey &&
    !e.ctrlKey &&
    (e.key === 'Enter' || (e.target === again && e.key === ' '))
  ) {
    e.preventDefault()
    restart()
  }
})
function checkFocus() {
  focused(!document.hidden && document.hasFocus() && document.activeElement === screen)
}
document.addEventListener('visibilitychange', checkFocus)
window.addEventListener('blur', () => focused(false))
window.addEventListener('focus', checkFocus)
sync()
paint()
lake.onload = sheet.onload = () => paint()
lake.src = cove
sheet.src = shoal
void document.fonts.ready.then(() => paint())
