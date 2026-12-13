import { mountDeck, inRound } from '../deck'
import { acts, meter, renderScene, type Act, type Phase } from './art'
import type { SceneCue } from '../sound/cues'
import './style.css'

const host = document.querySelector<HTMLElement>('.rushHost')!
const result = document.querySelector<HTMLElement>('.rushResult')!
const practice = document.querySelector<HTMLButtonElement>('.rushPractice')!
const reset = document.querySelector<HTMLButtonElement>('.rushReset')!
let firstWord: Act[0] = 'slurp'
let punchlineMs = 700
let stop: (() => void) | undefined

function start(only?: Act, initial = false) {
  stop?.()
  const index = acts.findIndex(([name]) => name === firstWord)
  const roster = only ? [only] : [...acts.slice(index), ...acts.slice(0, index)]
  let step = 0,
    pos = 0,
    miss = false
  let phase: Phase = 'play'
  let firstMiss: Act | undefined
  let hit = 0,
    tries = 0,
    streak = 0,
    firsts = 0,
    quick = 0,
    score = 0,
    latest = 0
  let activeSince: number | undefined
  let played = 0,
    bonusTimer = 0,
    finishTimer = 0
  const act = () => roster[step]!
  const art = document.createElement('div')
  art.className = 'rushArt'
  practice.hidden = result.hidden = true
  reset.textContent = only ? 'Full run' : 'Restart'
  const deck = mountDeck(host, {
    name: 'Microgame Rush',
    reference: 'WarioWare',
    content: art,
    howTo: 'Each word earns 100 points. Finish it in five seconds for 50 more.',
    onKey: press,
    onFocus: focus,
    // Each microgame's punchline matches its verb.
    sound: () => `microgame-rush:${act()[0]}` as SceneCue,
  })
  const screen = host.querySelector<HTMLElement>('.screen')!
  const hint = host.querySelector<HTMLElement>('.focus-hint')!

  function elapsed(now = performance.now()) {
    return played + (activeSince === undefined ? 0 : now - activeSince)
  }
  function pause(now = performance.now()) {
    clearTimeout(bonusTimer)
    played = elapsed(now)
    activeSince = undefined
  }
  function tick() {
    const ms = elapsed()
    art.querySelector('.rushMeter')!.innerHTML = meter(ms)
    if (ms < 5000) bonusTimer = window.setTimeout(tick, 1001 - (ms % 1000))
  }
  function focus(active: boolean) {
    if (phase === 'result') {
      hint.hidden = true
    } else if (!active || document.hidden || !document.hasFocus()) {
      pause()
    } else if (phase === 'play' && (pos || miss) && activeSince === undefined) {
      activeSince = performance.now()
      tick()
    }
  }
  function show(why: Parameters<typeof renderScene>[2]) {
    // Guide the next word while the last illustration is still celebrating.
    const text = phase === 'result' ? '' : phase === 'cut' ? roster[step + 1]![0] : act()[0]
    deck.show(text, phase === 'play' ? pos : 0, streak, hit, tries)
    renderScene(
      art,
      { act: act(), phase, pos, miss, step, total: roster.length, score, firsts, hit, latest, elapsed: elapsed() },
      why,
    )
  }
  function advance() {
    clearTimeout(finishTimer)
    step++
    pos = played = 0
    phase = 'play'
    show('cut')
  }
  function complete() {
    phase = 'result'
    show('win')
    host.querySelector('.prompt')!.textContent = `${score} pts`
    hint.hidden = true
    screen.setAttribute('aria-description', `Finished with ${score} points.${inRound() ? '' : ' Press Enter to play again.'}`)
    reset.textContent = 'Play again'
    if (firstMiss) {
      practice.hidden = false
      practice.textContent = `Practice ${firstMiss[0]}`
    }
    result.textContent = `${only ? 'Practice · ' : ''}${firsts} of ${hit} letters right first time · ${quick} speed ${quick === 1 ? 'bonus' : 'bonuses'}`
    result.hidden = false
  }
  function press(char: string) {
    if (phase === 'result') return
    const now = performance.now()
    if (phase === 'cut') advance()
    if (activeSince === undefined) {
      activeSince = now
      tick()
    }
    const word = act()[0]
    const correct = char === word[pos]
    tries++
    deck.feedback(char, correct)
    if (!correct) {
      miss = true
      streak = 0
      firstMiss ??= act()
      show('miss')
      return
    }
    if (!miss) firsts++
    miss = false
    streak++
    hit++
    pos++
    if (pos < word.length) return show('hit')
    deck.payoff()
    pause(now)
    latest = played <= 5000 ? 150 : 100
    if (latest === 150) quick++
    score += latest
    if (step === roster.length - 1) return complete()
    phase = 'cut'
    show('win')
    finishTimer = window.setTimeout(advance, punchlineMs)
  }
  const lifecycle = new AbortController()
  const options = { signal: lifecycle.signal }
  const syncFocus = () => focus(document.activeElement === screen)
  document.addEventListener('visibilitychange', syncFocus, options)
  window.addEventListener('blur', () => focus(false), options)
  window.addEventListener('focus', syncFocus, options)
  screen.addEventListener('keydown', (event) => {
    if (phase === 'result' && event.key === 'Enter' && !event.repeat) {
      event.preventDefault()
      start()
    }
  })
  stop = () => {
    lifecycle.abort()
    clearTimeout(finishTimer)
    clearTimeout(bonusTimer)
  }
  practice.onclick = () => start(firstMiss)
  show(initial ? 'initial' : 'cut')
  if (!initial) screen.focus({ preventScroll: true })
}

const choices = document.querySelectorAll<HTMLButtonElement>('.rushChoices button')
const cuts = document.querySelectorAll<HTMLButtonElement>('.rushCuts button')
function selected() {
  choices.forEach((button) => (button.ariaPressed = String(button.dataset.word === firstWord)))
  cuts.forEach((button) => (button.ariaPressed = String(Number(button.dataset.ms) === punchlineMs)))
}
for (const button of choices) {
  button.onclick = () => {
    firstWord = acts.find(([name]) => name === button.dataset.word)![0]
    selected()
    start()
  }
}
for (const button of cuts) {
  button.onclick = () => {
    punchlineMs = Number(button.dataset.ms)
    selected()
  }
}
reset.onclick = () => start()
selected()
start(undefined, true)
