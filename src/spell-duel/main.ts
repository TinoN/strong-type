import { mountDeck, inRound } from '../deck'
import { theClash, type Effect } from './clash'
import './style.css'

const main = document.querySelector<HTMLElement>('.playground')!
const scene = document.querySelector<HTMLElement>('.duel-art')!,
  flair = theClash(scene.querySelector('canvas')!)
const title = scene.querySelector<HTMLElement>('.cast-count')!,
  gems = scene.querySelector<HTMLElement>('.seals')!
const feedback = scene.querySelector<HTMLElement>('.incant')!,
  summary = scene.querySelector<HTMLElement>('.outcome')!
const button = document.querySelector<HTMLElement>('.restart')!
const spellbooks = {
  phrases: ['aurell.', 'niva lux.', 'vestra, soar.', 'silven vale.', 'orrel, shine.'],
  words: ['aurell', 'niva', 'vestra', 'silven', 'orrel'],
}
const opts: { spellbook: keyof typeof spellbooks; spellsPerDuel: number } = {
  spellbook: 'phrases',
  spellsPerDuel: 3,
}
let spell = 0,
  at = 0,
  streak = 0,
  hits = 0,
  attempts = 0,
  clean = 0,
  missed = false,
  won = false,
  firstAt: number | null = null,
  elapsed = 0,
  bonus = 0
const now = () => performance.now()
const promptText = () => spellbooks[opts.spellbook][spell] || ''
function clock(active: boolean) {
  if (!active && firstAt !== null) {
    elapsed += now() - firstAt
    firstAt = null
  }
  if (active && attempts && !won && firstAt === null) firstAt = now()
}
const deck = mountDeck(main, {
  name: 'Spell Duel',
  reference: 'Stage 5',
  tint: '#192238',
  content: scene,
  howTo: 'Type or tap the keys. A miss holds your place. No time limit. Speed only adds points.',
  onKey: input,
  onFocus: clock,
  sound: 'spell-duel',
})
const screen = main.querySelector<HTMLElement>('.screen')!,
  hint = main.querySelector<HTMLElement>('.focus-hint')!
// The shared deck folds capitals before dispatch. Count them as misses only in this scene.
screen.addEventListener(
  'keydown',
  (event) => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing ||
      event.key.length !== 1 ||
      event.key === event.key.toLowerCase()
    )
      return
    event.stopImmediatePropagation()
    event.preventDefault()
    if (!event.repeat) input(event.key)
  },
  true,
)
function cue() {
  hint.textContent = won
    ? ''
    : document.activeElement === screen
      ? 'Type the lit key to start'
      : attempts
        ? 'Paused. Click here to keep typing'
        : 'Click here, then type'
  hint.hidden = won || !!(attempts && document.activeElement === screen)
}
screen.addEventListener('focus', cue)
screen.addEventListener('blur', cue)
screen.addEventListener('click', () => {
  if (won) reset()
  else screen.focus({ preventScroll: true })
})
screen.addEventListener('keydown', (e) => {
  if (won && e.key === 'Enter') {
    e.preventDefault()
    if (!e.repeat) reset()
  }
})
function show(event: Effect, previous = '') {
  const word = promptText()
  deck.show(won ? '' : word, at, streak, hits, attempts)
  title.textContent = won ? 'All spells cast' : `Spell ${spell + 1} of ${opts.spellsPerDuel}`
  gems.replaceChildren(
    ...Array.from({ length: opts.spellsPerDuel }, (_, i) => {
      const gem = document.createElement('i')
      gem.className = i < spell ? 'gold' : i === spell ? 'next' : ''
      return gem
    }),
  )
  feedback.hidden = event === 'start' || event === 'hit' || won
  const want = word[at]
  feedback.textContent =
    event === 'miss'
      ? `Try ${want === ' ' ? 'Space' : want === ',' ? 'comma' : want === '.' ? 'period' : `“${want}”`} again`
      : event === 'cast'
        ? `${previous.replace(/\.$/, '')} cast`
        : ''
  feedback.classList.toggle('miss', event === 'miss')
  summary.hidden = !won
  button.textContent = won ? 'Play again' : 'Restart'
  if (won) {
    const points = hits * 10 + clean * 5 + bonus
    summary.querySelector<HTMLElement>('.points')!.textContent = `${points} points · ${clean}/${hits} first try`
    summary.querySelector<HTMLElement>('.replay')!.textContent = `+${bonus} for pace · Click to play again`
    screen.setAttribute(
      'aria-description',
      `Duel won. ${points} points. ${clean} of ${hits} right on the first try.${inRound() ? '' : ' Press Enter to play again.'}`,
    )
    if (!inRound()) main.querySelector<HTMLElement>('.prompt span')!.textContent = 'Enter to replay'
  }
  cue()
  flair({ won, event, index: Math.max(0, spell - (event === 'cast' ? 1 : 0)), pct: won ? 1 : at / word.length })
}
function input(key: string) {
  if (won) return
  if (firstAt === null) firstAt = now()
  const word = promptText(),
    match = key === word[at]
  attempts++
  deck.feedback(key.toLowerCase(), match)
  if (!match) {
    streak = 0
    missed = true
    show('miss')
    return
  }
  streak++
  hits++
  if (!missed) clean++
  missed = false
  at++
  if (at < word.length) {
    show('hit')
    return
  }
  deck.payoff()
  spell++
  at = 0
  won = spell === opts.spellsPerDuel
  if (won) {
    clock(false)
    bonus = Math.round(Math.min(hits * 2, (500 * (hits - 1) * hits) / Math.max(elapsed, 1)))
  }
  show('cast', word)
}
function reset() {
  firstAt = null
  elapsed = 0
  spell = 0
  at = 0
  attempts = 0
  hits = 0
  streak = 0
  clean = 0
  bonus = 0
  won = false
  missed = false
  screen.focus({ preventScroll: true })
  show('start')
}
button.onclick = () => reset()
const settings = document.querySelectorAll<HTMLButtonElement>('[data-setting]')
function selectSettings() {
  for (const el of settings) {
    const value = el.dataset.setting === 'spellbook' ? opts.spellbook : opts.spellsPerDuel
    el.setAttribute('aria-pressed', String(String(value) === el.dataset.value))
  }
}
for (const el of settings)
  el.onclick = () => {
    if (el.getAttribute('aria-pressed') === 'true') {
      screen.focus({ preventScroll: true })
      return
    }
    const value = el.dataset.value
    if (value === 'words' || value === 'phrases') opts.spellbook = value
    else opts.spellsPerDuel = Number(value)
    selectSettings()
    reset()
  }
selectSettings()
show('start')
