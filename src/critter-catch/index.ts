import { mountDeck } from '../deck'
import pip from './pip.png'
import moss from './moss.png'
import coco from './coco.png'
import vivi from './vivi.png'
import mosslet from './mosslet.png'
import './style.css'

const portraits = { pip, moss, coco, vivi, mosslet }
const names = ['pip', 'moss', 'coco', 'vivi'] as const
const bonusBook = [...names, 'mosslet'] as const
const instructions = 'Copy each name to catch a critter and fill a page.'
const reaches: Record<string, string> = {
  c: 'Left middle finger: reach down from D to C.',
  v: 'Left index finger: reach down from F to V.',
}

type Hooks = {
  onFirstUse?: (key: string) => void
  onRepeatedMiss?: (key: string) => void
  onFinish?: (result: { positions: number; firstTries: number }) => void
}

export function mount(root: HTMLElement, hooks: Hooks = {}) {
  const game = document.createElement('div')
  game.className = 'critter-catch'
  root.replaceChildren(game)
  const scene = document.createElement('div')
  scene.className = 'cc-field'
  scene.innerHTML = `
    <div class="cc-label"><strong></strong><span></span><div><i></i></div></div>
    ${bonusBook.map(name => `<img alt="" class="cc-creature" src="${portraits[name]}" hidden>`).join('')}
    <div class="cc-bubble"></div>
    <div class="cc-count"></div>`
  // Keep all portraits mounted: detached preloads can be collected and fetched again on a catch.
  const creatures = scene.querySelectorAll('img')
  const bubble = scene.querySelector<HTMLElement>('.cc-bubble')!
  const deck = mountDeck(game, {
    name: 'Critter Catch', tint: '#263755', content: scene,
    howTo: instructions, onKey, sound: 'critter-catch',
  })
  const screen = game.querySelector<HTMLElement>('.screen')!
  const message = game.querySelector('.how-to')!
  message.setAttribute('role', 'status')
  const book = document.createElement('ol')
  book.setAttribute('aria-label', 'Collection book')
  const actions = document.createElement('div')
  actions.innerHTML = '<button>Play again</button> <button>Practice mosslet</button>'
  const [replay, bonusButton] = actions.querySelectorAll('button')
  replay!.onclick = () => start(false)
  bonusButton!.onclick = () => start(true)
  game.append(book, actions)

  let practice = false
  let caught = 0, cursor = 0, misses = 0, streak = 0, hits = 0, attempts = 0, firstTries = 0
  let disposed = false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const pages = () => practice ? bonusBook : names
  const current = () => pages()[Math.min(caught, pages().length - 1)]!

  function start(bonus: boolean) {
    practice = bonus
    caught = bonus ? names.length : 0
    cursor = misses = streak = hits = attempts = firstTries = 0
    bubble.getAnimations().forEach(animation => animation.cancel())
    actions.hidden = !bonus
    bonusButton!.hidden = bonus
    book.replaceChildren()
    for (const name of pages()) {
      const page = document.createElement('li')
      page.textContent = '?'
      book.append(page)
      if (book.children.length <= caught) fillPage(book.children.length - 1, name)
    }
    render()
    screen.focus({ preventScroll: true })
  }

  function fillPage(index: number, name: keyof typeof portraits) {
    const portrait = new Image()
    portrait.src = portraits[name]
    portrait.alt = ''
    book.children[index]!.replaceChildren(portrait, name)
  }

  function render() {
    const done = caught === pages().length
    const name = current()
    const key = name[cursor] ?? ''
    scene.querySelector('strong')!.textContent = name.toUpperCase()
    scene.querySelector('span')!.textContent = `Lv. ${done ? caught : caught + 1}`
    scene.querySelector('i')!.style.width = `${100 * cursor / name.length}%`
    scene.querySelector('.cc-count')!.textContent = `Book ${caught}/${pages().length}`
    creatures.forEach((image, i) => { image.hidden = bonusBook[i] !== name })
    deck.show(name, cursor, streak, hits, attempts)
    game.classList.toggle('cc-done', done)
    if (done) {
      message.textContent = practice ? 'Mosslet caught! Bonus page complete.' : 'All four caught! Your book is complete.'
      actions.hidden = false
      bonusButton!.hidden = false
    } else if (misses) {
      message.textContent = `Try ${key.toUpperCase()} again. ${reaches[key] ?? 'Follow the lit finger.'}`
    } else {
      message.textContent = reaches[key] ?? (practice ? 'Bonus page · Copy mosslet.' : instructions)
    }
  }

  function onKey(key: string) {
    if (disposed || caught === pages().length) return
    const name = current()
    const target = name[cursor]!
    attempts++
    deck.feedback(key, key === target)
    if (reduced.matches) game.querySelector('.keyboard')!.getAnimations({ subtree: true }).forEach(a => a.cancel())
    if (key !== target) {
      streak = 0
      misses++
      render()
      if (misses === 2) hooks.onRepeatedMiss?.(target)
      return
    }
    if (!misses) firstTries++
    misses = 0
    hits++
    streak++
    cursor++
    if (cursor === name.length) {
      deck.payoff()
      fillPage(caught, name)
      caught++
      if (!reduced.matches) bubble.animate([
        { transform: 'translate(-65%, 45%)' }, { transform: 'translate(30%, -35%)' },
        { transform: 'translate(105%, 5%) scale(1.4)', opacity: 0 },
      ], 520)
      if (caught < pages().length) cursor = 0
    }
    render()
    if (caught === pages().length) {
      if (!practice) hooks.onFinish?.({ positions: hits, firstTries })
    } else if (!cursor) {
      const next = current()[0]!
      if (reaches[next]) hooks.onFirstUse?.(next)
    }
  }

  start(false)
  return () => {
    disposed = true
    game.remove()
  }
}
