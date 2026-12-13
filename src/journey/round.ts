import { observeDeck, useKeys } from '../deck'
import { positionScore } from './progress'
import type { Mark } from './skills'
import type { RoundFrame } from './games'
import type { Hooks } from './index'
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

// Each game's own lines outside its deck: counts and status go to the stage's cue pill, tools become pills
// over the picture. Everything else outside the picture and prompt strip stays hidden in a round.
const status: Partial<Record<LevelId, [string, ((text: string) => string)?]>> = {
  'balloon-bop': ['.bop-count'],
  'rhythm-duel': ['#rd-notice'],
  'ninja-signs': ['.ninja-signs > p[role=status]'],
  'crew-tasks': ['.crew-coach', text => text.split(' · ')[0]!],
  'ring-rush': ['.ring-rush > p[role=status]'],
  'order-up': ['.order-controls [role=status]'],
  'stage-beat': ['.stage-beat > p[role=status]'],
}
const tools: Partial<Record<LevelId, string>> = { 'rhythm-duel': '#rhythm .mix', 'beat-jump': '.panel' }
// Free practice keeps each game's own options, folded into one pill over the picture.
const options = `.options, .td-tools, #pulsePlay .cluster, #rhythm .block:has([data-bpm], [data-keys]), .lg-tools,
  .fpControls, .lrSettings, #fourgame .settings, .duel-tools, .bell-controls, .rushChoices, #webcomic .adjust`

function stagePieces(level: LevelId, practice: boolean, { hooks }: { hooks: Hooks }) {
  const screen = document.querySelector<HTMLElement>('.deck .screen')!
  const pills = document.createElement('div')
  pills.className = 'round-pills'
  // Options are found before a tool moves, since some option selectors name the tool's place in the game.
  const found = practice ? [...document.querySelectorAll<HTMLElement>(options)].filter(item => !item.parentElement?.closest(options)) : []
  const tool = tools[level] && document.querySelector<HTMLElement>(tools[level]!)
  if (tool) pills.append(tool)
  if (found.length) {
    const fold = document.createElement('details')
    fold.className = 'round-options'
    const summary = document.createElement('summary')
    summary.textContent = 'Options'
    const panel = document.createElement('div')
    panel.append(...found)
    fold.append(summary, panel)
    pills.append(fold)
  }
  if (pills.childElementCount) screen.append(pills)
  // Clicks on the pills stay with the pills; the screen's own click focuses it for typing.
  pills.addEventListener('click', event => event.stopPropagation())
  const watch = (selector: string, send: (text: string) => void, shape = (text: string) => text) => {
    const item = document.querySelector(selector)
    if (!item) return () => {}
    const report = () => send(shape(item.textContent?.trim() ?? ''))
    const observer = new MutationObserver(report)
    observer.observe(item, { childList: true, characterData: true, subtree: true })
    report()
    return () => observer.disconnect()
  }
  const [selector, shape] = status[level] ?? []
  const stops = [watch('.how-to', text => hooks.onHowTo?.(text))]
  if (selector) stops.push(watch(selector, text => hooks.onStatus?.(text), shape))
  return () => stops.forEach(stop => stop())
}

export async function start(frame: RoundFrame) {
  const round = frame.round!
  const { level, hooks, practice } = round
  const main = document.querySelector('main')!
  document.body.classList.toggle('course', !practice)
  document.documentElement.classList.add('staged-round')
  if (round.keys) useKeys(round.keys)
  const score = positionScore()
  let misses = 0, current = '', inactive = true, finished = false
  // Each accepted position in typed order with whether it was right first, for the shared skill evaluator.
  const marks: Mark[] = []
  let expected = '', missed = false
  function finish(result: ReturnType<typeof score.result>) {
    if (finished || practice) return
    finished = true
    // The journey owns what follows the last key: games' own Enter-to-replay stays out of a round,
    // and an Enter during the landing counts as the reveal's first press.
    window.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (!event.repeat) hooks.onEnter?.()
    }, true)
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
  // The stage sizes the frame to its picture and prompt strip; the strip's height follows the stage's.
  const lane = () => document.documentElement.style.setProperty('--lane', frame.ownerDocument.defaultView!.getComputedStyle(frame).getPropertyValue('--lane'))
  const resize = new ResizeObserver(lane)
  resize.observe(document.documentElement)
  lane()
  const unpiece = stagePieces(level.id, practice, round)
  const screen = document.querySelector<HTMLElement>('.screen')!
  const pause = () => document.querySelector<HTMLElement>('.screen')?.blur()
  window.addEventListener('blur', pause)
  round.cleanup = () => {
    resize.disconnect()
    unpiece()
    window.removeEventListener('blur', pause)
    cleanup?.()
  }
  screen.focus({ preventScroll: true })
  hooks.onReady?.()
}
