import { keyboard } from './keyboard'
import './deck.css'

type Scene = {
  name: string
  reference?: string
  howTo: string
  tint?: string
  content: HTMLElement
  onKey: (character: string) => void
  onFocus?: (active: boolean) => void
}

export function mountDeck(main: HTMLElement, scene: Scene) {
  main.innerHTML = `
    <section class="deck" aria-label="Typing keyboard">
      <div class="screen" tabindex="0" role="application">
        <span class="focus-hint"></span>
      </div>
      <span class="guidance" role="status" aria-atomic="true"></span>
      <div class="lane">
        <span class="name"></span>
        <div class="prompt"><i></i><b></b><span></span></div>
        <span class="stats"></span>
      </div>
      <svg class="keyboard" viewBox="0 0 750 312" role="img" aria-label="US keyboard with guide hands"></svg>
    </section>
    <p class="how-to"></p>`
  const deck = main.querySelector<HTMLElement>('.deck')!
  const screen = deck.querySelector<HTMLElement>('.screen')!
  const hint = deck.querySelector('.focus-hint')!
  const stats = deck.querySelector('.stats')!
  const prompt = deck.querySelector<HTMLElement>('.prompt')!
  const current = prompt.querySelector('b')!
  const guidance = deck.querySelector('.guidance')!
  const svg = deck.querySelector('svg')!
  const keys = keyboard(svg, character => {
    screen.focus({ preventScroll: true })
    scene.onKey(character)
  })
  deck.style.backgroundColor = scene.tint ?? '#1d1b3f'
  screen.setAttribute('aria-label', scene.name)
  deck.querySelector('.name')!.textContent = [scene.name, scene.reference].filter(Boolean).join(' · ')
  main.querySelector('.how-to')!.textContent = scene.howTo
  screen.prepend(scene.content)
  let cue: string | undefined
  let started = false
  function focus(active: boolean) {
    hint.textContent = active ? 'Type the lit key to start' : started ? 'Paused. Click here to keep typing' : 'Click here, then type'
    hint.toggleAttribute('hidden', active && started)
    scene.onFocus?.(active)
  }
  focus(false)
  screen.onfocus = () => focus(true)
  screen.onblur = () => focus(false)
  screen.onkeydown = event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.key.length !== 1) return
    event.preventDefault()
    if (!event.repeat) scene.onKey(event.key.toLowerCase())
  }
  // Keep the screen focused through pointer input so a key click never pauses the scene.
  svg.onmousedown = event => event.preventDefault()
  return {
    show(text: string, cursor: number, streak: number, hits: number, attempts: number) {
      const next = text[cursor] ?? ''
      const instruction = next ? `Type ${next === ' ' ? 'space' : next}.` : ''
      if (instruction !== cue) {
        cue = instruction
        screen.setAttribute('aria-description', `${cue} ${scene.howTo}`)
        if (started) guidance.replaceChildren(cue)
      }
      prompt.querySelector('i')!.textContent = text.slice(0, cursor)
      current.textContent = next === ' ' ? '␣' : next
      current.style.textDecorationColor = keys.guide(next.toLowerCase())
      prompt.querySelector('span')!.textContent = text.slice(cursor + 1)
      prompt.scrollLeft = current.offsetLeft - prompt.clientWidth / 2
      stats.textContent = `Streak ${streak}` + (attempts ? ` · ${Math.round(hits / attempts * 100)}% right` : '')
    },
    feedback(character: string, correct: boolean) {
      started = true
      hint.toggleAttribute('hidden', true)
      if (correct) cue = undefined
      else guidance.replaceChildren(`Miss. ${cue ?? ''}`)
      keys.tap(character, correct)
    },
  }
}
