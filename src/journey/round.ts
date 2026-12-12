import { observeDeck } from '../deck'
import { positionScore } from './progress'
import type { Mark } from './skills'
import type { RoundFrame } from './games'
import type { LevelId } from './route'
import './round.css'

const pages = import.meta.glob<string>('../../{obby-climb,tile-drop,lawn-guard,fishing-pier,lane-runner,four-elements,spell-duel,dungeon-rooms,microgame-rush,web-swing}.html', { query: '?raw', import: 'default' })
const pictures = import.meta.glob<string>(['../four-elements/*.png', '../spell-duel/duel.png'], {
  eager: true, query: '?url', import: 'default',
})

// Reuse the standalone body, but let the bundler resolve its art and its entry separately.
async function standalone(id: LevelId, load: () => Promise<unknown>) {
  const html = await pages[`../../${id}.html`]?.()
  if (!html) throw Error('Missing scene')
  if (id === 'lawn-guard') document.body.classList.add('lawn')
  const template = document.createElement('template')
  template.innerHTML = html
  template.content.querySelectorAll('script, title, meta, link, footer').forEach(item => item.remove())
  for (const img of template.content.querySelectorAll('img')) {
    img.src = pictures[img.getAttribute('src')!.replace('/src/', '../')]!
  }
  document.body.replaceChildren(template.content)
  await load()
}

export async function start(frame: RoundFrame) {
  const round = frame.round!
  const { level, hooks, practice } = round
  const main = document.querySelector('main')!
  document.body.classList.toggle('course', !practice)
  const score = positionScore()
  let misses = 0, current = '', inactive = true, finished = false
  // Each accepted position in typed order with whether it was right first, for the shared skill evaluator.
  const marks: Mark[] = []
  let expected = '', missed = false
  function finish(result: ReturnType<typeof score.result>) {
    if (finished || practice) return
    finished = true
    hooks.onFinish({ ...result, marks: [...marks] })
  }
  // Only fixed, full-length standalone courses use the deck as their finish signal.
  // Mounted games keep their own completion callbacks, including any built-in drills.
  let fixed = false
  observeDeck({
    target(key, reset) {
      if (finished) return
      if (reset) {
        current = ''
        misses = 0
        marks.length = 0
        missed = false
      }
      if (!key) {
        inactive = true
        // Focus leaves the reply before a click on its drill reaches the parent.
        hooks.onPosition('', !!current && misses >= 2)
        if (fixed && score.result().positions === level.positions) finish(score.result())
        return
      }
      if (key === current && !inactive) return
      if (key !== current) misses = 0
      current = expected = key
      inactive = false
      hooks.onPosition(key)
      if (misses >= 2) hooks.onMiss(2)
    },
    attempt(correct) {
      if (finished) return
      score.attempt(correct)
      if (!correct) {
        missed = true
        return hooks.onMiss(++misses)
      }
      marks.push({ target: expected, first: !missed })
      missed = false
      current = ''
    },
  })
  const options = practice ? {} : { onFinish: finish }
  async function load() {
    switch (level.id) {
      case 'balloon-bop': return (await import('../balloon-bop')).mount(main, options)
      case 'block-miner': return (await import('../block-miner/main')).mount(main, options)
      case 'stage-beat': return (await import('../stage-beat/main')).mount(main, options)
      case 'ninja-signs': return (await import('../ninja-signs/main')).mount(main, options)
      case 'garden-grow': return (await import('../garden-grow')).mount(main, options)
      case 'critter-catch': return (await import('../critter-catch')).mount(main, options)
      case 'crew-tasks': return (await import('../crew-tasks')).mount(main, options)
      case 'ink-turf': return (await import('../ink-turf')).mount(main, options)
      case 'ring-rush': return (await import('../ring-rush')).mount(main, options)
      case 'order-up': return (await import('../order-up/game')).mount(main, options)
      case 'kart-dash': return (await import('../kart-dash')).mount(main, options)
      case 'beam-clash': return (await import('../beam-clash/game')).mount(main, options)
      case 'rhythm-duel': return (await import('../rhythm-duel')).mount(main,
        result => finish({ positions: level.positions, firstTries: result.firsts }))
    }
    fixed = !practice
    switch (level.id) {
      case 'beat-jump': return (await import('../beat-jump/main')).mount(main)
      case 'obby-climb': return standalone(level.id, () => import('../obby-climb/main'))
      case 'tile-drop': return standalone(level.id, () => import('../tile-drop/main'))
      case 'lawn-guard': return standalone(level.id, () => import('../lawn-guard/main'))
      case 'fishing-pier': return standalone(level.id, () => import('../fishing-pier/main'))
      case 'lane-runner': return standalone(level.id, () => import('../lane-runner/main'))
      case 'four-elements': return standalone(level.id, () => import('../four-elements/main'))
      case 'spell-duel': return standalone(level.id, () => import('../spell-duel/main'))
      case 'dungeon-rooms': return standalone(level.id, () => import('../dungeon-rooms/game'))
      case 'microgame-rush': return standalone(level.id, () => import('../microgame-rush/main'))
      case 'web-swing': return standalone(level.id, () => import('../web-swing/main'))
    }
  }
  const cleanup = await load()
  if (!frame.isConnected) return cleanup?.()
  const fit = () => { frame.style.height = `${Math.ceil(document.body.getBoundingClientRect().height)}px` }
  const resize = new ResizeObserver(fit)
  resize.observe(document.body)
  // Size the frame before onReady so the stage's move into play grows to the scene's real height.
  fit()
  const screen = document.querySelector<HTMLElement>('.screen')!
  const pause = () => document.querySelector<HTMLElement>('.screen')?.blur()
  window.addEventListener('blur', pause)
  round.cleanup = () => {
    resize.disconnect()
    window.removeEventListener('blur', pause)
    cleanup?.()
  }
  screen.focus({ preventScroll: true })
  hooks.onReady?.()
}
