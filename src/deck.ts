import { baseKey, keyboard, needsShift, pressChar } from './keyboard'
import { sceneSound, sound, soundControl } from './sound'
import type { SceneCue } from './sound/cues'
import type { Keys } from './keyboard'
import './deck.css'

type Observer = { target(key: string, reset: boolean): void; attempt(correct: boolean): void }
let observer: Observer | undefined
export function observeDeck(value: Observer) {
  observer = value
}
// A scored journey round: the journey owns what follows its last key, so games leave out their own
// Enter-to-replay and its wording.
export const inRound = () => document.body.classList.contains('course')
// A journey round draws on the stage's keyboard instead of its own.
let shared: Keys | undefined
export function useKeys(value: Keys) {
  shared = value
}

type Scene = {
  name: string
  reference?: string
  howTo: string
  tint?: string
  content: HTMLElement
  onKey: (character: string) => void
  exact?: { onShift: (active: boolean) => void }
  onFocus?: (active: boolean) => void
  // The scene's action cue plays on accepted keys; call payoff() when a key completes something.
  sound?: SceneCue | (() => SceneCue)
  keys?: Keys
}

export function mountDeck(main: HTMLElement, scene: Scene) {
  const stage = scene.keys ?? shared
  main.innerHTML = `
    <section class="deck${stage ? ' staged' : ''}" aria-label="Typing keyboard">
      <div class="screen" tabindex="0" role="application">
        <span class="focus-hint"></span>
      </div>
      <span class="guidance" role="status" aria-atomic="true"></span>
      <div class="lane">
        <span class="name"></span>
        <div class="prompt"><i></i><b></b><span></span></div>
        <span class="stats"></span>
      </div>
      ${stage ? '' : '<svg class="keyboard" viewBox="0 0 750 312" role="img" aria-label="US keyboard with guide hands"></svg>'}
    </section>
    <p class="how-to"></p>`
  const deck = main.querySelector<HTMLElement>('.deck')!
  const screen = deck.querySelector<HTMLElement>('.screen')!
  const hint = deck.querySelector('.focus-hint')!
  const stats = deck.querySelector('.stats')!
  const prompt = deck.querySelector<HTMLElement>('.prompt')!
  const current = prompt.querySelector('b')!
  const guidance = deck.querySelector('.guidance')!
  let armed = false
  function setShift(active: boolean) {
    if (armed === active) return
    armed = active
    keys.setShift(active)
    scene.exact?.onShift(active)
  }
  const press = (character: string) => {
    screen.focus({ preventScroll: true })
    setShift(false)
    scene.onKey(character)
  }
  const toggle = () => {
    screen.focus({ preventScroll: true })
    setShift(!armed)
  }
  const svg = deck.querySelector('svg')
  const keys = stage ? stage.attach({ exact: !!scene.exact, press, toggleShift: toggle }) : keyboard(svg!, press, scene.exact ? toggle : undefined)
  stage?.tint(scene.tint ?? '#1d1b3f')
  deck.style.backgroundColor = scene.tint ?? '#1d1b3f'
  screen.setAttribute('aria-label', scene.name)
  deck.querySelector('.name')!.textContent = [scene.name, scene.reference].filter(Boolean).join(' · ')
  main.querySelector('.how-to')!.textContent = scene.howTo
  const cues = scene.sound ? sceneSound(scene.sound) : undefined
  // A standalone page has no stage header, so its scene carries the Sound control itself.
  if (window.parent === window && !main.closest('.sky')) main.querySelector('.how-to')!.after(soundControl('sound-standalone'))
  screen.prepend(scene.content)
  let cue: string | undefined
  let started = false
  let previousAttempts: number | undefined
  function focus(active: boolean) {
    hint.textContent = active ? 'Type the lit key to start' : started ? 'Paused. Click here to keep typing' : 'Click here, then type'
    hint.toggleAttribute('hidden', (active && started) || cue === '')
    scene.onFocus?.(active)
  }
  focus(false)
  screen.onfocus = () => focus(true)
  screen.onblur = () => {
    sound.cancel('scene')
    focus(false)
  }
  screen.onkeydown = event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.key.length !== 1) return
    event.preventDefault()
    if (event.repeat) return
    setShift(false)
    // The OS types under its own layout; the board on screen runs under the other one. Translate the
    // press into the drawn board's glyph before the scene sees it, so ö on a QWERTY board reads as ;.
    scene.onKey(pressChar(scene.exact ? event.key : event.key.toLowerCase()))
  }
  // A clean tap flicks sparks into the prompt strip and springs the next letter up.
  function celebrate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Sparks live inside the scrolling strip, so the letter's own offset already places them.
    const x = current.offsetLeft
    for (let i = 0; i < 5; i++) {
      const spark = document.createElement('em')
      spark.className = 'spark'
      spark.style.left = `${x}px`
      prompt.append(spark)
      const angle = -Math.PI * (.15 + .7 * i / 4)
      const run = spark.animate([{ transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(angle) * 36}px, ${Math.sin(angle) * 22 + 6}px) scale(.3)`, opacity: 0 }],
        { duration: 340, easing: 'cubic-bezier(.2,.8,.3,1)' })
      run.onfinish = run.oncancel = () => spark.remove()
    }
    requestAnimationFrame(() => current.animate([{ transform: 'translateY(4px) scale(.8)' }, { transform: 'translateY(-3px) scale(1.15)', offset: .55 }, { transform: 'none' }],
      { duration: 260, easing: 'ease-out' }))
  }
  // Keep the screen focused through pointer input so a key click never pauses the scene.
  if (svg) svg.onmousedown = event => event.preventDefault()
  return {
    clearShift: () => setShift(false),
    release: () => { if ('release' in keys) keys.release() },
    // The lit key's cap, on the deck's own keyboard or the stage's, for games that demonstrate a press.
    litCap: () => 'cap' in keys ? keys.cap() : svg!.querySelector('.lit .cap'),
    show(text: string, cursor: number, streak: number, hits: number, attempts: number, preview = false) {
      const next = text[cursor] ?? ''
      // A restart can have the same opener. Redrawing a miss or replaying a call is not a restart.
      observer?.target(preview ? '' : scene.exact ? next : next.toLowerCase(),
        previousAttempts === undefined || attempts < previousAttempts)
      previousAttempts = attempts
      const key = scene.exact && needsShift(next) ? `Shift plus ${baseKey(next)}` : next
      const instruction = !preview && key ? `Type ${key === ' ' ? 'space' : key}.` : ''
      if (instruction !== cue) {
        cue = instruction
        screen.setAttribute('aria-description', `${cue} ${scene.howTo}`)
        if (started) guidance.replaceChildren(cue)
      }
      prompt.querySelector('i')!.textContent = text.slice(0, cursor)
      current.textContent = next === ' ' ? '␣' : next
      current.style.textDecorationColor = keys.guide(scene.exact ? next : next.toLowerCase())
      prompt.querySelector('span')!.textContent = text.slice(cursor + 1)
      prompt.scrollLeft = current.offsetLeft - prompt.clientWidth / 2
      stats.textContent = `Streak ${streak}` + (attempts ? ` · ${Math.round(hits / attempts * 100)}% right` : '')
    },
    payoff: (variant?: SceneCue) => cues?.payoff(variant),
    feedback(character: string, correct: boolean) {
      observer?.attempt(correct)
      cues?.hit(correct)
      started = true
      hint.toggleAttribute('hidden', true)
      if (correct) cue = undefined
      else guidance.replaceChildren(`Miss. ${cue ?? ''}`)
      keys.tap(character, correct)
      if (correct) celebrate()
    },
  }
}
