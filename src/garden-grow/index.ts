import { mountDeck } from '../deck'
import './style.css'

const seeds = ['sun', 'seed', 'pea', 'mint', 'pea pod']
const fingers: Record<string, string> = {
  s: 'left ring finger', u: 'right index', n: 'right index', e: 'left middle finger',
  d: 'left middle finger', p: 'right pinky', a: 'left pinky', m: 'right index',
  i: 'right middle finger', t: 'left index', ' ': 'right thumb', o: 'right ring finger',
}

type Hooks = {
  onCue?: (key: string) => void
  onRepeatedMiss?: (key: string) => void
  onFinish?: (result: { positions: number; firstTries: number }) => void
}

export function mount(root: HTMLElement, hooks: Hooks = {}) {
  const scene = document.createElement('div')
  scene.className = 'garden-grow'
  scene.innerHTML = `
    <div class="crop"></div>
    <svg viewBox="0 0 750 260" aria-hidden="true">
      <path d="M389 136 Q414 128 434 188" fill="none" stroke="#90eeff" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 11"/>
      <path d="M392 138 Q411 137 430 188" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"/>
    </svg>
    <header><span></span><strong></strong><span></span></header>`
  const crop = scene.querySelector<HTMLElement>('.crop')!
  const count = scene.querySelector('span')!
  const word = scene.querySelector('strong')!
  const drops = scene.querySelector('span:last-child')!
  const actions = document.createElement('div')
  actions.className = 'garden-actions'
  actions.innerHTML = `<button type="button">Practice missed seeds</button><button type="button">Replay garden</button>`
  const [practice, replay] = actions.querySelectorAll('button')
  const missed = new Set<string>()
  let words = seeds
  let index = 0, cursor = 0, errors = 0
  let hits = 0, attempts = 0, firstTries = 0, streak = 0
  let active = true
  const deck = mountDeck(root, {
    name: 'Garden Grow', tint: '#234339', content: scene, onKey, sound: 'garden-grow',
    howTo: 'Type the word or tap the lit keys to water each seed. Take your time.',
  })
  const guide = root.querySelector<HTMLElement>('.how-to')!
  guide.setAttribute('role', 'status')
  guide.after(actions)
  const screen = scene.parentElement!
  const water = scene.querySelector('svg')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  let demonstration: Animation | undefined

  function show() {
    const done = index === words.length
    const current = words[index] ?? words.at(-1)!
    const position = done ? current.length : cursor
    const key = current[position]
    const drill = words !== seeds
    screen.classList.toggle('garden-done', done)
    actions.hidden = !done
    practice!.hidden = !missed.size
    count.textContent = `${drill ? 'Practice' : 'Seed'} ${Math.min(index + 1, words.length)}/${words.length}`
    word.textContent = done ? 'All grown!' : current
    drops.textContent = `Water ${position}/${current.length}`
    crop.style.backgroundPositionX = `${seeds.indexOf(current) * 25}%`
    crop.style.scale = String(.42 + .97 * position / current.length)
    demonstration?.cancel()
    deck.show(current, position, streak, hits, attempts)
    if (!key) {
      guide.textContent = drill ? 'Practice complete. Your garden result stays the same.' :
        `All five seeds planted. ${firstTries} of ${hits} right on your first try.`
      return
    }
    const label = key === ' ' ? 'Space' : key.toUpperCase()
    const repeat = key === current[cursor - 1]
    const move = repeat ? 'Lift your left middle finger and tap E again.' :
      `Tap ${label} with your ${fingers[key]}.`
    guide.textContent = (errors >= 2 ? 'Go slowly. ' : errors ? 'Try again. ' : '') + move +
      (errors >= 2 && !drill ? ' You can practice this seed later.' : '')
    const cue = repeat || (cursor === 0 && ['sun', 'pea', 'mint'].includes(current)) || key === ' '
    if (!reduced.matches && ((!errors && cue) || errors === 2)) {
      demonstration = root.querySelector('.lit .cap')!.animate([
        { transform: 'translateY(0)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(0)' },
      ], errors ? 1400 : 650)
    }
    if (!drill && !errors && cue) hooks.onCue?.(key)
  }

  function onKey(character: string) {
    const current = words[index]
    if (!active || !current) return
    const key = current[cursor]!
    const correct = character === key
    attempts++
    deck.feedback(character, correct)
    if (reduced.matches) {
      root.getAnimations({ subtree: true }).forEach(animation => animation.cancel())
    }
    if (!correct) {
      streak = 0
      errors++
      if (words === seeds) missed.add(current)
      show()
      if (errors === 2 && words === seeds) hooks.onRepeatedMiss?.(key)
      return
    }
    hits++
    streak++
    if (!errors) firstTries++
    errors = 0
    cursor++
    if (cursor === current.length) {
      deck.payoff()
      index++
      cursor = 0
    }
    if (!reduced.matches) {
      water.getAnimations().forEach(animation => animation.cancel())
      water.animate([{ strokeDashoffset: '24' }, { strokeDashoffset: '0' }], 420)
    }
    show()
    if (index === seeds.length && words === seeds) hooks.onFinish?.({ positions: hits, firstTries })
  }

  function start(next: string[]) {
    if (!active) return
    words = next
    if (words === seeds) missed.clear()
    root.getAnimations({ subtree: true }).forEach(animation => animation.cancel())
    index = cursor = errors = hits = attempts = firstTries = streak = 0
    show()
    screen.focus({ preventScroll: true })
  }
  practice!.onclick = () => start([...missed])
  replay!.onclick = () => start(seeds)
  show()
  return () => {
    active = false
    if (root.contains(scene)) root.replaceChildren()
  }
}
