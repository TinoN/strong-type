import { chapters, chapterOf, exact, route } from './route.ts'
import type { Level, LevelId } from './route.ts'
import { session, skillCount, validFinish } from './progress.ts'
import type { Finish, Outcome, Progress } from './progress.ts'
import { example, goalFor, nextOpportunity, opportunities, skills } from './skills.ts'
import type { SkillId } from './skills.ts'
import { demonstrate, label, movement, practice } from './coach'
import { chapterArt, finales, icon, islandOf, islands, settingOf, wings } from './art.ts'
import type { Icon } from './art.ts'
import { confetti, count, glide, motion, play as animate, spring } from './fx.ts'
import { sound, soundControl } from '../sound'
import { controls, finish as medalCues } from '../sound/cues'
import { stageKeyboard } from '../keyboard'
import type { Keys } from '../keyboard'
import './stage.css'

export type Hooks = {
  onPosition: (target: string, keepDrill?: boolean) => void
  onMiss: (missesAtPosition: number) => void
  onFinish: (result: Finish) => void
  onReady?: () => void
  onError?: () => void
  onStatus?: (text: string) => void
  onHowTo?: (text: string) => void
  onEnter?: () => void
}
export type Game = (root: HTMLElement, hooks: Hooks, practice?: boolean, keys?: Keys) => () => void
export type Games = Partial<Record<LevelId, Game>>

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', style = '') {
  const item = document.createElement(tag)
  item.textContent = text
  if (style) item.className = style
  return item
}
function button(text: string, click: () => void, style = 'sky-act', glyph?: Icon, after = false) {
  const item = node('button', '', style)
  item.type = 'button'
  item.innerHTML = glyph && !after ? icon(glyph) : ''
  item.append(text)
  if (glyph && after) item.insertAdjacentHTML('beforeend', icon(glyph))
  item.onclick = click
  return item
}
const nameOf = (id: string) => route.find(level => level.id === id)!.name
const levelOf = (id: LevelId | null) => route.find(level => level.id === id)
const unique = (groups: string[]) => [...new Set(groups)]

// A circular crop of a stop's own island from its chapter illustration.
function emblem(level: Level, style = 'sky-emblem') {
  const [x, bottom] = islandOf(level)
  const item = node('span', '', style)
  const size = .2, ratio = 1600 / 768
  const cy = bottom - .2
  item.style.backgroundImage = `url(${chapterArt(chapterOf(level))})`
  item.style.backgroundSize = `${100 / size}% auto`
  item.style.backgroundPosition = `${(x - size / 2) / (1 - size) * 100}% ${(cy - size * ratio / 2) / (1 - size * ratio) * 100}%`
  return item
}

// The stop's island, zoomed to fill the 750 × 260 warm-up screen.
function scenery(level: Level) {
  const [x, bottom] = islandOf(level)
  const zoom = 2.6, ratio = 1600 / 768, aspect = 260 / 750
  const across = 1 / zoom, down = aspect * ratio / zoom
  const clamp = (value: number) => Math.min(100, Math.max(0, value * 100))
  const art = node('div', '', 'sky-backdrop-art')
  art.style.background = `url(${chapterArt(chapterOf(level))}) ${clamp((x - across / 2) / (1 - across))}% ${clamp((bottom - .22 - down / 2) / (1 - down))}% / ${zoom * 100}% auto no-repeat`
  return art
}

// The stage's fixed rows, in CSS pixels: tall windows, then windows under 700 px tall.
const rowsFor = (tall: boolean) => tall
  ? { margin: 12, band: 56, cue: 40, lane: 46, actions: 58 }
  : { margin: 0, band: 46, cue: 34, lane: 40, actions: 50 }
// Board margin and padding, the two row gaps and the deck's padding around picture and keyboard.
const chrome = 58
const keyboardScale = .8
const pictureRatio = 260 / 750, keyboardRatio = 312 / 750, mapRatio = 768 / 1600

// One stage box for every view: the window height less its margins, never shorter than 560 px.
export function stageSize(width: number, height: number) {
  const rows = rowsFor(height >= 700)
  const total = Math.max(height, 560) - 2 * rows.margin
  const fixed = rows.band + rows.cue + rows.lane + rows.actions + chrome
  const picture = Math.floor(Math.min((total - fixed) / (pictureRatio + keyboardScale * keyboardRatio), width - 2 * rows.margin - 64, 1100))
  const keys = picture * keyboardScale * keyboardRatio
  const scene = total - fixed - keys
  const area = scene + rows.lane, art = picture * mapRatio
  // The map art covers the picture area, keeping the islands' band in view; a taller area shows it whole.
  const mapTop = area >= art ? (area - art) / 2 : (area - art) * .62
  return { ...rows, total, picture, keyboard: picture * keyboardScale, keys, scene, mapTop }
}

// The longest a first visit stays blank waiting for the map's picture and font before the stage shows anyway.
const arrivalMs = 2000

type Parts = { area: HTMLElement; cue: HTMLElement; actions: HTMLElement; retract?: boolean }
type Enter = { word: string; run: () => void }

export async function mountJourney(root: HTMLElement, games: Games) {
  const store = session()
  let progress: Progress = (await store.update()).progress
  let generation = 0
  type View = Parts & { dispose?: () => void; origin?: string }
  let current: View | undefined
  let skip: (() => void) | undefined

  const stage = node('section', '', 'sky sky-arriving')
  stage.setAttribute('aria-label', 'Strong Type')
  stage.innerHTML = `
    <header class="sky-band">
      <div class="sky-start"><span class="sky-brand"><span class="sky-bolt">S</span>Strong Type</span></div>
      <h1 class="sky-title" tabindex="-1"><small></small><span></span></h1>
      <div class="sky-wallet">
        <span class="sky-tally sky-warning" role="note" title="Playing in this tab only. Keep it open to keep your place."
          aria-label="Playing in this tab only. Keep it open to keep your place.">${icon('spark')}This tab only</span>
        <button type="button" class="sky-tally sky-keys">${icon('key')}<span><b></b>/12</span></button>
        <span class="sky-tally sky-done">${icon('flag')}<span><b></b>/24</span></span>
      </div>
    </header>
    <div class="sky-board">
      <div class="sky-cue sky-row"></div>
      <div class="sky-deckrow">
        <div class="sky-view sky-row"></div>
        <div class="sky-kb"><svg class="keyboard" viewBox="0 0 750 312" role="img" aria-label="US keyboard with guide hands"></svg></div>
      </div>
      <div class="sky-actions sky-row"></div>
    </div>
    <div class="sky-veil" aria-hidden="true"></div>
    <canvas class="sky-fx" aria-hidden="true"></canvas>
    <p class="sky-live" role="status" aria-live="polite" aria-atomic="true"></p>`
  root.replaceChildren(stage)
  document.documentElement.classList.add('sky-page')
  const start = stage.querySelector<HTMLElement>('.sky-start')!
  const brand = stage.querySelector<HTMLElement>('.sky-brand')!
  const title = stage.querySelector<HTMLElement>('.sky-title')!
  const warning = stage.querySelector<HTMLElement>('.sky-warning')!
  const keysButton = stage.querySelector<HTMLButtonElement>('.sky-keys')!
  const cueRow = stage.querySelector<HTMLElement>('.sky-cue')!
  const deckRow = stage.querySelector<HTMLElement>('.sky-deckrow')!
  const view = stage.querySelector<HTMLElement>('.sky-view')!
  const actionRow = stage.querySelector<HTMLElement>('.sky-actions')!
  const veil = stage.querySelector<HTMLElement>('.sky-veil')!
  const live = stage.querySelector<HTMLElement>('.sky-live')!
  const fx = confetti(stage.querySelector('canvas')!)
  const mapButton = button('Map', () => map(), 'sky-act sky-back', 'map')
  start.prepend(mapButton)
  keysButton.onclick = () => {
    sound.play(controls.select)
    collection()
  }
  stage.querySelector('.sky-wallet')!.prepend(soundControl('sky-sound'))
  const tapped = (then: () => void) => () => {
    sound.play(controls.select)
    then()
  }

  function layout() {
    const size = stageSize(document.documentElement.clientWidth, innerHeight)
    const px = (value: number) => `${value}px`
    for (const [name, value] of Object.entries({ '--m': size.margin, '--band': size.band, '--cue': size.cue, '--lane': size.lane,
      '--act': size.actions, '--H': size.total, '--W': size.picture, '--kbW': size.keyboard, '--kbH': size.keys,
      '--sceneH': size.scene, '--mapTop': size.mapTop })) stage.style.setProperty(name, px(value))
    stage.classList.toggle('sky-short', size.margin === 0)
    stage.classList.toggle('sky-narrow', size.picture < 560)
  }
  layout()
  addEventListener('resize', layout)

  // ---- The stage keyboard and Enter ----
  // Enter presses the current view's main action. The drawn Return key shows that action's word whenever
  // no typing key is lit, and a tap on it does the same.
  let enter: Enter | undefined
  const keys = stageKeyboard(stage.querySelector<SVGSVGElement>('.sky-kb svg')!, {
    change: () => cueReturn(),
    tint: colour => deckRow.style.setProperty('--tint', colour),
  })
  const returnKey = keys.board.enter
  const returnLabel = returnKey.querySelector('text')!
  function cueReturn() {
    const cued = !!enter && !keys.lit
    returnKey.classList.toggle('sky-enter-cue', cued)
    returnLabel.textContent = cued ? enter!.word : 'return'
  }
  function setEnter(value?: Enter) {
    enter = value
    cueReturn()
  }
  returnKey.addEventListener('click', () => {
    if (enter && !keys.lit && !leaving()) enter.run()
  })
  let waitKeyup = false
  const leaving = () => !!view.querySelector(':scope > .sky-leaving')
  // Registered first on the window's capture phase, so it acts before a reveal or flight sees the key.
  const onEnter = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return
    if (waitKeyup) return event.preventDefault()
    if ((event.target as Element | null)?.closest?.('button, a, summary, input, select, textarea, [contenteditable]')) return
    if (document.querySelector('dialog[open]') || leaving() || !enter) return
    event.preventDefault()
    event.stopImmediatePropagation()
    waitKeyup = true
    enter.run()
  }
  const onKeyup = (event: KeyboardEvent) => { if (event.key === 'Enter') waitKeyup = false }
  addEventListener('keydown', onEnter, true)
  addEventListener('keyup', onKeyup, true)
  function primary(text: string, run: () => void, glyph: Icon, word: string, after = false) {
    const item = button(text, run, 'sky-act sky-primary', glyph, after)
    item.insertAdjacentHTML('beforeend', '<kbd class="sky-enter" aria-hidden="true">⏎</kbd>')
    item.setAttribute('aria-keyshortcuts', 'Enter')
    return { item, enter: { word, run: () => { if (!item.disabled) item.click() } } }
  }

  function wallet(count = skillCount(progress)) {
    keysButton.querySelector('b')!.textContent = String(count)
    keysButton.setAttribute('aria-label', `Your Skill Keys: ${count} of 12`)
    const done = Object.keys(progress.best).length
    const finished = stage.querySelector('.sky-done')!
    finished.querySelector('b')!.textContent = String(done)
    finished.setAttribute('aria-label', `${done} of 24 games finished`)
    warning.hidden = store.saved
  }
  function heading(kicker: string, text: string, onMap = false) {
    title.querySelector('small')!.textContent = kicker
    title.querySelector('span')!.textContent = text
    mapButton.hidden = onMap
    brand.hidden = !onMap
    wallet()
  }

  // Swap the contents of the cue, picture and button rows. Every row keeps its size, so only the contents
  // crossfade; without motion the swap is immediate. A held swap keeps the outgoing picture whole until
  // reveal(), for scenes that load first.
  let holding: (() => void) | undefined
  function replace(row: HTMLElement, next: HTMLElement, old: HTMLElement | undefined, fade: boolean) {
    row.append(next)
    if (!old || old === next) return () => {}
    if (!fade) {
      old.remove()
      return () => {}
    }
    old.classList.add('sky-leaving')
    old.inert = true
    return () => old.remove()
  }
  function rows(cue: HTMLElement, actions: HTMLElement) {
    const fade = motion() && !!current
    const drops = [replace(cueRow, cue, current?.cue, fade), replace(actionRow, actions, current?.actions, fade)]
    if (current) Object.assign(current, { cue, actions })
    if (!fade) return
    for (const [item, drop] of [[cue, drops[0]!], [actions, drops[1]!]] as const) {
      const out = item.parentElement!.querySelector<HTMLElement>(':scope > .sky-leaving')
      item.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: glide })
      const run = out?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' })
      if (run) run.onfinish = run.oncancel = drop
    }
  }
  function show(parts: Parts, dispose?: () => void, kind: 'push' | 'pull' | 'fade' | 'none' = 'fade',
    origin = '50% 40%', held = false) {
    skip?.()
    holding?.()
    generation++
    fx.clear()
    sound.cancel('finish')
    keys.clear()
    setEnter()
    const old = current
    current = { ...parts, dispose, origin }
    stage.classList.toggle('sky-retract', !!parts.retract)
    const fade = kind !== 'none' && motion() && !!old
    // Cue and buttons swap at once; the picture may wait for its scene.
    for (const [row, next, previous] of [[cueRow, parts.cue, old?.cue], [actionRow, parts.actions, old?.actions]] as const) {
      const drop = replace(row, next, previous, fade)
      if (fade) {
        next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: glide })
        const run = previous?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' })
        if (run) run.onfinish = run.oncancel = drop
      }
    }
    view.append(parts.area)
    if (!old) return () => {}
    const drop = () => {
      old.area.remove()
      old.dispose?.()
    }
    if (!fade && !held) {
      drop()
      return () => {}
    }
    old.area.classList.add('sky-leaving')
    old.area.inert = true
    view.append(old.area)
    let started = false
    const reveal = () => {
      if (started) return
      started = true
      if (holding === release) holding = undefined
      if (!fade || !parts.area.isConnected) return drop()
      parts.area.style.transformOrigin = origin
      old.area.style.transformOrigin = origin
      const out = kind === 'push' ? [{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.28)', offset: .5 }, { opacity: 0, transform: 'scale(1.74)' }]
        : kind === 'pull' ? [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.82)' }]
        : [{ opacity: 1 }, { opacity: 0 }]
      const run = old.area.animate(out, { duration: kind === 'fade' ? 260 : 440, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' })
      parts.area.animate(kind === 'push' ? [{ transform: 'scale(.92)', opacity: .4 }, { transform: 'none', opacity: 1 }]
        : kind === 'pull' ? [{ transform: 'scale(1.2)', opacity: 0 }, { transform: 'none', opacity: 1 }]
        : [{ opacity: 0 }, { opacity: 1 }], { duration: kind === 'fade' ? 260 : 520, easing: glide })
      if (kind === 'push') flash(origin)
      run.onfinish = drop
      run.oncancel = drop
    }
    // A newer swap or leaving the stage ends a hold at once.
    const release = () => {
      started = true
      holding = undefined
      drop()
    }
    holding = release
    if (!held) queueMicrotask(reveal)
    return reveal
  }
  function flash(origin: string) {
    const glow = node('div', '', 'sky-flash')
    glow.style.background = `radial-gradient(circle closest-side at ${origin}, #fffbd8 0 52%, #c4ffebad 77%, transparent)`
    glow.style.transformOrigin = origin
    veil.append(glow)
    const run = glow.animate([{ opacity: 0, transform: 'scale(.12)' }, { opacity: .8, offset: .48 }, { opacity: 0, transform: 'scale(5)' }],
      { duration: 495, easing: 'ease-in-out', fill: 'forwards' })
    run.onfinish = run.oncancel = () => glow.remove()
  }
  function announce(text: string) {
    live.textContent = ''
    requestAnimationFrame(() => { live.textContent = text })
  }
  function into() {
    const box = stage.getBoundingClientRect()
    if (box.top < 0 || box.bottom > innerHeight) stage.scrollIntoView({ block: 'nearest', behavior: 'instant' as ScrollBehavior })
  }
  // The shared trail between a chapter's four islands; a segment lights once its far stop is open.
  function path(reached: boolean[]) {
    const trail = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    trail.setAttribute('viewBox', '0 0 1600 768')
    trail.setAttribute('preserveAspectRatio', 'none')
    trail.setAttribute('class', 'sky-trail')
    trail.setAttribute('aria-hidden', 'true')
    for (let i = 0; i < 3; i++) {
      const [x1, y1] = islands[i]!, [x2, y2] = islands[i + 1]!
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      const [ax, ay, bx, by] = [x1 * 1600 + 120, y1 * 768 - 70, x2 * 1600 - 120, y2 * 768 - 70]
      line.setAttribute('d', `M${ax},${ay} Q${(ax + bx) / 2},${Math.max(ay, by) + 60} ${bx},${by}`)
      line.setAttribute('class', reached[i + 1] ? 'sky-path sky-lit' : 'sky-path')
      trail.append(line)
    }
    return trail
  }
  const unlocked = (level: Level) => progress.best[level.id] !== undefined || level.id === progress.next
  const row = (style: string, ...items: (Node | string)[]) => {
    const item = node('div', '', style)
    item.append(...items)
    return item
  }
  const side = (style: string, ...items: (Node | string)[]) => row(`sky-side ${style}`, ...items)

  // ---- Map ----
  function map(chapter?: number, kind: 'pull' | 'fade' | 'none' = 'pull') {
    const next = levelOf(progress.next)
    const finished = !next
    const shown = chapter ?? (next ? chapterOf(next) : chapters.length - 1)
    heading(`Chapter ${shown + 1} / 6`, chapters[shown]!, true)
    const element = node('div', '', 'sky-mapview')
    element.dataset.chapter = String(shown)
    const scene = node('div', '', 'sky-map')
    if (finished) element.classList.add('sky-complete')
    const art = node('img', '', 'sky-art')
    art.src = chapterArt(shown)
    art.alt = `${settingOf(route[shown * 4]!).name}: four floating keycap islands joined by a trail`
    art.decoding = 'async'
    scene.append(art)
    const stops = route.slice(shown * 4, shown * 4 + 4)
    const trail = path(stops.map(level => progress.best[level.id] !== undefined || level === next))
    scene.append(trail)
    for (const [i, level] of stops.entries()) {
      const done = progress.best[level.id] !== undefined
      const up = level === next
      const [x, bottom] = islands[i]!
      const stop = node('button', '', 'sky-station')
      stop.type = 'button'
      stop.style.left = `${x * 100}%`
      stop.style.top = `${bottom * 100}%`
      stop.disabled = !done && !up
      if (done) stop.dataset.done = ''
      if (up) stop.dataset.up = ''
      const markLabel = node('span', '', 'sky-mark')
      markLabel.innerHTML = icon(done ? 'check' : up ? 'play' : 'lock')
      markLabel.append(level.name)
      stop.append(markLabel)
      const best = progress.best[level.id]
      stop.setAttribute('aria-label', `Game ${route.indexOf(level) + 1}, ${level.name}, ${done ? `replay, best ${best} of ${level.positions}` : up ? 'up next' : 'locked'}`)
      stop.onclick = tapped(() => lesson(level, 'push'))
      scene.append(stop)
    }
    element.append(scene)
    const browse = (to: number) => () => map(to, 'fade')
    if (shown > 0) element.append(button('', browse(shown - 1), 'sky-chapter-nav sky-prev', 'back'))
    if (shown < 5) element.append(button('', browse(shown + 1), 'sky-chapter-nav sky-next', 'arrow'))
    element.querySelector('.sky-prev')?.setAttribute('aria-label', `Chapter ${shown}: ${chapters[shown - 1]}`)
    element.querySelector('.sky-next')?.setAttribute('aria-label', `Chapter ${shown + 2}: ${chapters[shown + 1]}`)
    if (finished) {
      const banner = node('p', '', 'sky-banner')
      banner.innerHTML = `${icon('spark')}<span>All six chapters lit. Replay any game.</span>`
      element.append(banner)
    }

    const focus = next ?? route[route.length - 1]!
    const goal = goalFor(progress.skills, focus)
    const lead = node('strong', '', 'sky-up')
    lead.innerHTML = icon(finished ? 'spark' : 'play')
    lead.append(finished ? 'Journey complete' : `Up next · ${focus.name}`)
    const cue = row('sky-cue-map', lead, node('span', finished ? `24 of 24 games · ${skillCount(progress)} of 12 Skill Keys` :
      goal ? `${goal.name} · ${goal.goal}` : focus.tip, 'sky-muted'))
    const privacy = node('a', 'Privacy', 'sky-link')
    privacy.href = '/privacy'
    const links = side('sky-left', button('Keyboard check', checkKeyboard, 'sky-link'), privacy)
    const go = next
      ? primary(Object.keys(progress.best).length ? 'Continue' : 'Start', tapped(() => lesson(next, 'push')), 'play', Object.keys(progress.best).length ? 'continue' : 'start')
      : primary('Replay Beam Clash', tapped(() => lesson(focus, 'push')), 'retry', 'replay')
    const actions = row('sky-actions-map', links, side('sky-right', ...(next ? [button('Free practice', () => play(next, true), 'sky-act', 'coach')] : []), go.item))

    const from = current?.origin ?? '50% 50%'
    show({ area: element, cue, actions }, undefined, kind, from)
    setEnter(go.enter)
    if (kind === 'pull' && motion()) {
      animate(scene.querySelector('[data-up] .sky-mark'), [{ transform: 'translate(-50%, 0) scale(.7)' }, { transform: 'translate(-50%, 0) scale(1)' }], 290, 310, spring)
      animate(go.item, [{ transform: 'scale(.9)' }, { transform: 'none' }], 332, 136, spring)
      for (const path of trail.querySelectorAll('.sky-lit')) animate(path, [{ strokeDashoffset: '400' }, { strokeDashoffset: '0' }], 526, 130)
    }
    if (finished && kind !== 'none') finale(scene)
    title.focus({ preventScroll: true })
  }

  function finale(scene: HTMLElement) {
    const colors = settingOf(route[23]!).colors
    fx.fans(colors, ['star', 'tape', 'streak'], 200)
    for (const stop of scene.querySelectorAll('.sky-station')) {
      animate(stop, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.6)' }, { filter: 'brightness(1)' }], 600, 200 + [...scene.children].indexOf(stop) * 90)
    }
  }

  // ---- Warm-up coach ----
  function lesson(level: Level, kind: 'push' | 'fade' | 'none' = 'fade', groups?: string[]) {
    const index = route.indexOf(level)
    heading(`Game ${index + 1} · ${chapters[chapterOf(level)]}`, level.name)
    const [x, bottom] = islandOf(level)
    const origin = `${x * 100}% ${(bottom - .25) * 100}%`
    const goal = goalFor(progress.skills, level)
    const chip = node('p', '', 'sky-goal')
    chip.innerHTML = icon(goal ? 'key' : 'coach')
    chip.append(goal ? `${goal.name} · ${goal.goal}` : level.tip)
    const cue = row('sky-cue-lesson', chip, node('span', level.settings, 'sky-muted'))
    const host = node('div', '', 'sky-deck')
    const bridge = route[index - 1]?.after ?? []
    // The previous game's follow-up lesson opens this stop, so it never covers that game's landing.
    const warm = unique(groups ?? [...bridge, ...level.guide])
    const game = games[level.id]
    const go = primary('Play now', () => game && play(level), 'play', 'play')
    go.item.disabled = !game
    const backdrop = () => {
      const art = node('div', '', 'sky-backdrop')
      art.append(scenery(level))
      return art
    }
    let deck: ReturnType<typeof practice> | undefined
    const run = (list: string[]) => {
      deck?.release()
      deck = practice(host, list, exact(level), false, {
        backdrop: backdrop(), keys,
        onDone: () => animate(go.item, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], 420, 0, spring),
      })
    }
    const examples = side('sky-left sky-chips', node('span', 'Show me', 'sky-chip-label'))
    for (const group of unique([...bridge, ...level.guide])) {
      examples.append(button(group.replaceAll(' ', '␣'), () => run([group]), 'sky-chip'))
    }
    const actions = row('sky-actions-lesson', examples, side('sky-right', button('Restart warm-up', () => run(warm), 'sky-act', 'retry'),
      button('Free practice', () => game && play(level, true), 'sky-act', 'coach'), go.item))
    show({ area: host, cue, actions }, undefined, kind, origin)
    run(warm)
    setEnter(go.enter)
    into()
  }

  // ---- Play ----
  function play(level: Level, free = false) {
    const game = games[level.id]
    if (!game) return
    const index = route.indexOf(level)
    heading(`Game ${index + 1} · ${free ? 'Free practice · no unlocks' : chapters[chapterOf(level)]}`, level.name)
    const hint = node('p', '', 'sky-hint')
    hint.setAttribute('role', 'status')
    const goal = free ? undefined : goalFor(progress.skills, level)
    const goalText = goal ? `${goal.name} · ${goal.goal}` : level.id === 'rhythm-duel' ? 'Listen first, then echo the keys on your turn.' : ''
    hint.textContent = free ? 'Free practice runs this game with its own options. It cannot unlock games.' : goalText
    const pill = node('span', '', 'sky-pill')
    pill.hidden = true
    let difficult = ''
    const tryKey = button('Practice', () => drill(), 'sky-act sky-drill', 'coach')
    tryKey.hidden = true
    const cue = row('sky-cue-play', hint, tryKey, pill)
    const howTo = node('span', '', 'sky-howto')
    const actions = row('sky-actions-play', side('sky-left', howTo), ...(free ? [side('sky-right', button('Back to warm-up', () => lesson(level), 'sky-act', 'back'))] : []))
    const element = node('div', '', 'sky-scene')
    const loading = node('div', '', 'sky-loading')
    loading.append(node('p', `Loading ${level.name}…`))
    const token = generation + 1
    let target = '', started = false
    let frameCleanup: (() => void) | undefined
    const frame = () => element.querySelector('iframe')
    const focusGame = () => frame()?.contentDocument?.querySelector<HTMLElement>('.screen')?.focus({ preventScroll: true })
    // The two-miss drill runs over the picture on the same keyboard, then hands the keys back to the game.
    let practising: (() => void) | undefined
    function drill() {
      practising?.()
      const cover = node('div', '', 'sky-drillview')
      const host = node('div', '', 'sky-deck')
      const back = button('Return to game', () => practising?.(), 'sky-act sky-return', 'back')
      cover.append(host, back)
      element.append(cover)
      const deck = practice(host, [difficult], exact(level), true, { keys })
      practising = () => {
        practising = undefined
        deck.release()
        cover.remove()
        focusGame()
      }
    }
    const fail = () => {
      if (generation !== token) return
      reveal()
      frame()?.remove()
      loading.replaceChildren(node('p', `Could not load ${level.name}.`))
      const retry = primary('Try again', () => play(level, free), 'retry', 'retry')
      loading.append(row('sky-loading-actions', retry.item, button('Map', () => map(), 'sky-act', 'map')))
      loading.classList.add('sky-failed')
      setEnter(retry.enter)
    }
    const slow = setTimeout(() => {
      if (generation === token && !element.classList.contains('sky-ready')) loading.append(button('Back to map', () => map(), 'sky-act', 'map'))
    }, 12000)
    // Keep the warm-up's last picture until the game has drawn, with a way back on a slow or failed load.
    const reveal = show({ area: element, cue, actions }, () => {
      clearTimeout(slow)
      clearTimeout(patience)
      practising?.()
      frameCleanup?.()
    }, 'fade', undefined, true)
    const patience = setTimeout(() => { if (generation === token) reveal() }, 2500)
    let landingEnter = false
    frameCleanup = game(element, {
      onReady() {
        if (generation !== token) return
        element.classList.add('sky-ready')
        loading.remove()
        reveal()
        animate(frame(), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], 300)
      },
      onError: fail,
      onStatus(text) {
        if (generation !== token) return
        pill.textContent = text
        pill.title = text
        pill.hidden = !text
      },
      onHowTo(text) {
        if (generation !== token) return
        howTo.textContent = text
      },
      onEnter() { landingEnter = true },
      onPosition(key, keepDrill = false) {
        if (generation !== token) return
        target = key
        if (!keepDrill) tryKey.hidden = true
        if (key) started = true
        // Achievement prompts stay out of active typing: the finger cue replaces the goal.
        hint.textContent = target ? movement(target) : started ? hint.textContent : goalText
      },
      onMiss(misses) {
        if (generation !== token || !target) return
        difficult = target
        if (misses === 2) {
          demonstrate(hint, target)
          tryKey.lastChild!.textContent = `Practice ${label(target)}`
          tryKey.hidden = false
        }
      },
      onFinish(result) {
        if (free || generation !== token || !validFinish(level, result)) return
        // Retire callbacks before yielding to storage, even if the scene fires twice.
        generation++
        const pending = generation
        const before = progress
        tryKey.hidden = true
        hint.textContent = ''
        // The scene's own flourish plays over its landing, before the stage takes over.
        const finale = finales[level.id], box = stage.getBoundingClientRect(), outer = element.getBoundingClientRect()
        const inner = frame()?.contentDocument?.querySelector('.screen')?.getBoundingClientRect()
        const top = outer.top + (inner?.top ?? 0), height = inner?.height ?? outer.height
        fx.impact(finale.impact, { x: (outer.left + (inner?.left ?? 0) - box.left) / box.width, y: (top - box.top) / box.height,
          w: (inner?.width ?? outer.width) / box.width, h: Math.min(height, box.bottom - top) / box.height }, settingOf(level).colors, finale.shape)
        const landing = new Promise(resolve => setTimeout(resolve, motion() ? finale.landing : 0))
        void Promise.all([store.update(level, result), landing]).then(([outcome]) => {
          progress = outcome.progress
          if (generation !== pending) {
            // The player left during the landing: keep the saved finish, skip only the celebration.
            wallet()
            const shown = current?.area.dataset.chapter
            if (shown !== undefined) map(Number(shown), 'none')
            return
          }
          celebrate(level, result, outcome, before, difficult, element, frame(), landingEnter)
        })
      },
    }, free, keys)
    // The game replaces the scene's children with its frame, so the loading line goes on top after.
    if (!element.classList.contains('sky-ready')) element.append(loading)
    into()
  }

  // ---- Last key ----
  function celebrate(level: Level, result: Finish, outcome: Outcome, before: Progress, difficult: string,
    scene: HTMLElement, frame: HTMLIFrameElement | null, hurried: boolean) {
    const index = route.indexOf(level)
    const next = levelOf(progress.next)
    const opened = before.best[level.id] === undefined
    const total = level.positions
    const previous = before.best[level.id]
    const setting = settingOf(level)
    heading(`Game ${index + 1} · Complete`, level.name)
    wallet(skillCount(before))

    // Keep the scene; its prompt strip steps away and the keyboard retracts to give the medal room.
    frame?.contentDocument?.body.classList.add('landed')
    // Taps and keys now skip the celebration instead of reaching the finished game.
    if (frame) {
      frame.inert = true
      frame.style.pointerEvents = 'none'
    }
    keys.clear()
    stage.classList.add('sky-retract')
    if (current) current.retract = true

    const won = node('div', '', 'sky-won')
    const shade = node('div', '', 'sky-shade')
    const rays = node('div', '', 'sky-rays')
    const halo = node('div', '', 'sky-halo')
    const medal = node('div', '', 'sky-medal')
    medal.innerHTML = wings
    const badge = emblem(level)
    medal.append(badge)
    const victory = node('h2', next || !opened ? finales[level.id].title : 'You finished the journey!', 'sky-victory')
    victory.tabIndex = -1
    const score = node('p', '', 'sky-scoreline')
    const value = node('span', '', 'sky-val')
    const best = progress.best[level.id]!
    score.append(value, ' first tries', node('span', `Best ${best} / ${total}`, 'sky-best'))
    const reward = node('div', '', 'sky-reward')
    const content = node('div', '', 'sky-won-content')
    content.append(medal, victory, score, reward)
    won.append(shade, rays, halo, content)

    // One reward: a new key first (the pre-play goal wins a tie), else one partial gain, else a best or a tip.
    const goal = goalFor(before.skills, level)?.id
    const pick = (list: SkillId[]) => list.includes(goal as SkillId) ? goal as SkillId : list[0]
    const key = pick(outcome.earned)
    const half = key ? undefined : pick(outcome.advanced)
    const shownSkill = key ?? half
    const skill = shownSkill && skills.find(item => item.id === shownSkill)!
    const ribbons: HTMLElement[] = []
    let spoken = ''
    if (skill && key) {
      const pair = progress.skills[key]!.map(nameOf).join(' + ')
      ribbons.push(node('span', `${skill.name} earned`, 'sky-ribbon'), node('span', `2/2 · ${pair}`, 'sky-ribbon sky-blue'))
      spoken = `Skill Key earned: ${skill.name}, in ${pair}.`
    } else if (skill && half) {
      const chance = nextOpportunity(progress.skills, half, unlocked, level)
      const where = chance.level ? `${chance.open ? 'Try' : 'Next chance:'} ${chance.level.name}` : ''
      ribbons.push(node('span', `${skill.name} · 1/2`, 'sky-ribbon'))
      if (where) ribbons.push(node('span', where, 'sky-ribbon sky-blue'))
      spoken = `${skill.name}: 1 of 2. ${where}.`
    } else if (previous !== undefined && result.firstTries > previous) {
      ribbons.push(node('span', 'New best', 'sky-ribbon'), node('span', `${previous} → ${result.firstTries} first tries`, 'sky-ribbon sky-blue'))
      spoken = `New best: ${result.firstTries}.`
    } else {
      const tip = difficult ? `Next time: ${movement(difficult).replace(/\. (Lift after each tap|Release Shift)\.$/, '')}` :
        result.firstTries === total ? 'Every key on the first try' : 'Every correction counted'
      ribbons.push(node('span', tip, 'sky-ribbon sky-blue'))
      spoken = `${tip}.`
    }
    const others = [...outcome.earned, ...outcome.advanced].filter(id => id !== shownSkill).length
    if (others) {
      const more = button(`+${others} more`, () => collection(), 'sky-ribbon sky-more')
      more.setAttribute('aria-label', `${others} more Skill Key ${others === 1 ? 'change' : 'changes'}. Open Your Skill Keys`)
      ribbons.push(more)
    }
    reward.append(...ribbons)

    const advance = next
      ? primary(`Next · ${next.name}`, () => travel(next), 'arrow', 'next', true)
      : primary('See the finished map', () => map(), 'arrow', 'map', true)
    const actions = row('sky-actions-won', button('Map', () => map(), 'sky-act', 'map'), button('Replay', () => play(level), 'sky-act', 'retry'),
      button('Practice', () => lesson(level), 'sky-act', 'coach'), advance.item)
    const opener = node('strong', `${level.name} complete.`, 'sky-up')
    const cue = row('sky-cue-won', opener, node('span', opened && next ? `${next.name} is open.` : next ? `Next: ${next.name}` : 'All six chapters are finished.', 'sky-muted'),
      node('span', `Best ${best} / ${total}`, 'sky-pill'))
    scene.append(won)
    rows(cue, actions)

    value.textContent = `0 / ${total}`
    const t = motion() ? 300 : 0
    // The medal's sounds follow the choreography below; the score counts silently.
    for (const cue of medalCues(!!key, motion())) sound.play(cue.score, { tag: 'finish', delay: cue.at })
    const stop: (() => void)[] = []
    stop.push(count(500, t + 420, k => { value.textContent = `${Math.round(result.firstTries * k)} / ${total}` }))
    if (motion()) {
      animate(shade, [{ opacity: 0 }, { opacity: 1 }], 330, t - 55)
      animate(rays, [{ opacity: 0, rotate: '-24deg', scale: '.38' }, { opacity: .97, rotate: '-8deg', scale: '1', offset: .47 }, { opacity: 1, rotate: '0deg', scale: '1' }], 1460, t, 'ease-out')
      animate(halo, [{ opacity: 0 }, { opacity: 1 }], 440, t)
      animate(medal, [{ transform: 'translate(0, 40%) scale(.03) rotate(-26deg)', opacity: 0 },
        { transform: 'translateY(-13%) scale(1.21) rotate(7deg)', opacity: 1, offset: .49 },
        { transform: 'translateY(4%) scale(.94,1.04) rotate(-4deg)', opacity: 1, offset: .73 },
        { transform: 'none', opacity: 1 }], 525, t, 'cubic-bezier(.19,.75,.41,.99)')
      medal.querySelectorAll('.sky-twinkle').forEach((star, i) => {
        ;(star as SVGElement).style.transformBox = 'fill-box'
        ;(star as SVGElement).style.transformOrigin = 'center'
        animate(star, [{ scale: '.01', opacity: 0 }, { scale: '1.55', opacity: 1, offset: .52 }, { scale: '1', opacity: 1 }], 455, t + 330 + i * 78)
      })
      animate(victory, [{ translate: '0 30%', scale: '.4', opacity: 0, rotate: '5deg' }, { translate: '0 -8%', scale: '1.1', opacity: 1, rotate: '-1.6deg', offset: .57 }, { translate: '0 0', scale: '1', opacity: 1, rotate: '-2deg' }], 410, t + 232, 'ease-out')
      animate(score, [{ opacity: 0, translate: '0 42%' }, { opacity: 1, translate: '0 0' }], 260, t + 422)
      animate(value, [{ scale: '1' }, { scale: '1.27' }, { scale: '1' }], 265, t + 925)
      ribbons.forEach((ribbon, i) => animate(ribbon, [{ opacity: .01, translate: '0 30%', scale: '.7' }, { opacity: 1, translate: '0 0', scale: '1' }], 275, t + 750 + i * 145, spring))
      animate(actions, [{ translate: '0 60%', opacity: 0 }, { translate: '0 0', opacity: 1 }], 260, 165)
      animate(advance.item, [{ scale: '1' }, { scale: '1.06' }, { scale: '1' }], 310, t + 1060)
      // Burst from the emblem, then two fans timed to the title landing.
      const box = stage.getBoundingClientRect(), mark = badge.getBoundingClientRect()
      const bx = (mark.left + mark.width / 2 - box.left) / box.width, by = (mark.top + mark.height / 2 - box.top) / box.height
      fx.burst(bx, by, setting.colors, setting.shapes, 24, t + 181)
      fx.fans(setting.colors, setting.shapes, t + 280)
      if (key) {
        fx.burst(bx, by, ['#ffe27c', '#fff3b6', '#ffd364'], ['star'], 23, t + 455)
        const flyer = node('div', '', 'sky-fly')
        flyer.innerHTML = icon('key')
        veil.append(flyer)
        const purse = keysButton.getBoundingClientRect()
        const to = [(purse.left + purse.width / 2 - box.left) / box.width * 100, (purse.top + purse.height / 2 - box.top) / box.height * 100]
        const flight = flyer.animate([
          { left: `${bx * 100}%`, top: `${by * 100}%`, opacity: 0, scale: '.52', rotate: '0deg' },
          { left: `${(bx * 100 + to[0]!) / 2}%`, top: `${Math.min(by * 100, to[1]!) - 6}%`, opacity: 1, scale: '.9', rotate: '60deg', offset: .5 },
          { left: `${to[0]}%`, top: `${to[1]}%`, opacity: 1, scale: '.3', rotate: '145deg' }],
        { duration: 560, delay: t + 640, easing: 'ease-in-out', fill: 'both' })
        // The counter only adds the key when it arrives.
        const land = () => {
          flyer.remove()
          wallet()
          animate(keysButton, [{ scale: '1' }, { scale: '1.36' }, { scale: '1' }], 310)
        }
        flight.onfinish = land
        flight.oncancel = land
      } else wallet()
    } else wallet()

    // Any key or tap finishes the choreography at once; buttons work throughout. Enter's first press
    // during the reveal only finishes it, through the stage's Enter action below.
    let revealing = true
    const hurry = (event: Event) => {
      if (event instanceof KeyboardEvent && ['Tab', 'Shift'].includes(event.key)) return
      finishNow()
    }
    function finishNow() {
      revealing = false
      for (const animation of [...stage.getAnimations({ subtree: true }), ...veil.getAnimations({ subtree: true })]) animation.finish()
      stop.forEach(halt => halt())
      fx.clear()
      sound.cancel('finish')
      cleanupHurry()
    }
    function cleanupHurry() {
      revealing = false
      stage.removeEventListener('pointerdown', hurry, true)
      window.removeEventListener('keydown', hurry, true)
      if (skip === finishNow) skip = undefined
    }
    stage.addEventListener('pointerdown', hurry, true)
    window.addEventListener('keydown', hurry, true)
    skip = finishNow
    setTimeout(cleanupHurry, t + 2200)
    setEnter({ word: advance.enter.word, run: () => revealing ? finishNow() : advance.enter.run() })
    const nextText = next ? ` Next: ${next.name}.` : ' All six chapters are finished.'
    announce(`${level.name} complete. ${result.firstTries} of ${total} first tries. Best ${best}. ${spoken}${opened && next ? ` ${next.name} is open.` : ''}${nextText}`)
    victory.focus({ preventScroll: true })
    if (hurried) finishNow()
    into()
  }

  // ---- Next stop ----
  // Pull back to the trail, light the new segment, then dive through the next key into its warm-up.
  // The flight plays in the picture area; the band, cue and buttons stay where they are.
  function travel(level: Level) {
    // Ignore a second Next press: the outgoing view takes no input once the move starts.
    if (current) current.actions.inert = true
    sound.play(controls.travel)
    if (!motion()) return lesson(level, 'none')
    skip?.()
    fx.clear()
    setEnter()
    const chapter = chapterOf(level)
    const [x, bottom] = islandOf(level)
    const origin = `${x * 100}% ${(bottom - .25) * 100}%`
    const passage = node('div', '', 'sky-passage')
    const picture = node('div', '', 'sky-map sky-passage-map')
    const art = node('img', '', 'sky-art')
    art.src = chapterArt(chapter)
    art.alt = ''
    const spot = node('span', '', 'sky-spot')
    spot.style.left = `${x * 100}%`
    spot.style.top = `${(bottom - .25) * 100}%`
    const stops = route.slice(chapter * 4, chapter * 4 + 4)
    const position = stops.indexOf(level)
    const trail = path(stops.map((_, i) => i < position))
    picture.append(art, trail)
    // The segment into the next stop lights during the pull-back.
    const segment = trail.children[position - 1] as SVGPathElement | undefined
    if (segment) {
      segment.classList.add('sky-lit')
      animate(segment, [{ strokeDashoffset: '400' }, { strokeDashoffset: '400', offset: .25 }, { strokeDashoffset: '0', offset: .6 }, { strokeDashoffset: '0' }], 1000)
    }
    for (const [i, stop] of stops.entries()) {
      const [sx, sb] = islands[i]!
      const mark = node('span', '', 'sky-mark sky-passage-mark')
      mark.innerHTML = icon(i < position ? 'check' : i === position ? 'play' : 'lock')
      mark.append(stop.name)
      mark.style.left = `${sx * 100}%`
      mark.style.top = `${sb * 100}%`
      if (i === position) mark.dataset.up = ''
      picture.append(mark)
    }
    picture.append(spot)
    passage.append(picture)
    const changes = route[route.indexOf(level) - 1] && chapterOf(route[route.indexOf(level) - 1]!) !== chapter
    if (changes) {
      const card = node('p', '', 'sky-chapter-card')
      card.append(node('small', `Chapter ${chapter + 1}`), chapters[chapter]!)
      passage.append(card)
      animate(card, [{ opacity: 0, scale: '.6' }, { opacity: 1, scale: '1.05', offset: .4 }, { opacity: 1, scale: '1', offset: .8 }, { opacity: 0 }], 900, 80, spring)
    }
    stage.classList.remove('sky-retract')
    if (current) current.retract = false
    view.append(passage)
    const lead = node('strong', '', 'sky-up')
    lead.innerHTML = icon('play')
    lead.append(`Next stop · ${level.name}`)
    rows(row('sky-cue-travel', lead), current?.actions ?? node('div'))
    picture.style.transformOrigin = origin
    passage.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 1000, fill: 'forwards' })
    const move = picture.animate([
      { transform: 'scale(1.18)' },
      { transform: 'scale(1)', offset: .3 },
      { transform: 'scale(1)', offset: .6 },
      { transform: 'scale(1.9)' }], { duration: 1000, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' })
    animate(spot, [{ scale: '0', opacity: 0 }, { scale: '0', opacity: 0, offset: .3 }, { scale: '1.4', opacity: 1, offset: .62 }, { scale: '6', opacity: 0 }], 1000, 0, 'ease-out')
    // The warm-up mounts under the dive; Enter, any other key or a tap lands there at once.
    let entered = false
    const enterLesson = () => {
      if (entered) return
      entered = true
      lesson(level, 'none')
      // The warm-up's own swap is instant, so keep the flight on top until it ends.
      view.append(passage)
    }
    const timer = setTimeout(enterLesson, 560)
    const done = () => {
      clearTimeout(timer)
      enterLesson()
      passage.remove()
      window.removeEventListener('keydown', interrupt, true)
      stage.removeEventListener('pointerdown', interrupt, true)
    }
    const interrupt = () => move.finish()
    window.addEventListener('keydown', interrupt, true)
    stage.addEventListener('pointerdown', interrupt, true)
    setEnter({ word: 'skip', run: () => move.finish() })
    move.onfinish = done
    move.oncancel = done
  }

  // ---- Collection ----
  function collection() {
    skip?.()
    if (stage.querySelector('.sky-book')) return
    let leaving = false
    const count = skillCount(progress)
    // A native modal dialog keeps focus inside and the stage underneath out of reach.
    const book = document.createElement('dialog')
    book.className = 'sky-book'
    book.setAttribute('aria-labelledby', 'sky-book-title')
    const head = node('div', '', 'sky-book-head')
    const name = node('h2', `Your Skill Keys · ${count} / 12`)
    name.id = 'sky-book-title'
    name.tabIndex = -1
    const close = button('Close', () => shut(), 'sky-act', 'close')
    head.append(name, close)
    const rack = node('div', '', 'sky-rack')
    const detail = node('div', '', 'sky-detail')
    detail.setAttribute('aria-live', 'polite')
    const tiles = skills.map(skill => {
      const games = progress.skills[skill.id] ?? []
      const tile = button('', () => {
        sound.play(controls.select)
        select(skill.id)
      }, 'sky-tile')
      tile.innerHTML = `${icon(games.length === 2 ? 'key' : 'lock')}<span></span><b>${games.length}/2</b>`
      tile.querySelector('span')!.textContent = skill.name
      tile.dataset.count = String(games.length)
      tile.setAttribute('aria-pressed', 'false')
      tile.setAttribute('aria-label', `${skill.name}, ${games.length} of 2`)
      rack.append(tile)
      return tile
    })
    function select(id: SkillId) {
      const skill = skills.find(item => item.id === id)!
      const games = progress.skills[id] ?? []
      tiles.forEach((tile, i) => tile.setAttribute('aria-pressed', String(skills[i]!.id === id)))
      const sample = example(id)
      detail.replaceChildren(node('strong', `${skill.name} · ${games.length}/2`), node('p', `${skill.rule} Get it right on the first try in two different games.`))
      if (games.length) detail.append(node('p', `${games.length === 2 ? 'Earned in' : 'Counted in'} ${games.map(nameOf).join(' and ')}.`))
      detail.append(node('p', `Example from ${sample.level.name}: “${sample.text}”`))
      if (games.length < 2) {
        const chance = nextOpportunity(progress.skills, id, unlocked)
        if (chance.level && chance.open) {
          const target = chance.level
          detail.append(button(`Try ${target.name}`, () => { leaving = true; shut(); lesson(target, 'push') }, 'sky-act sky-primary', 'play'))
        } else if (chance.level) detail.append(node('p', `Opens at game ${route.indexOf(chance.level) + 1}, ${chance.level.name}.`))
      }
      detail.append(node('small', `${opportunities(id).length} games can count toward it.`))
    }
    book.append(head, rack, detail)
    const { stars, badges } = progress.records
    if (stars.length || badges.length) {
      const records = node('details', '', 'sky-records')
      records.append(node('summary', 'Records from before Skill Keys'))
      if (stars.length) records.append(node('p', `Stars: ${stars.map(nameOf).join(', ')}`))
      if (badges.length) records.append(node('p', `Chapter badges: ${badges.join(', ')}`))
      book.append(records)
    }
    book.append(node('p', 'Finishing at any pace still opens the next game. Skill Keys replace new stars and badges.', 'sky-note'))
    const first = skills.find(skill => (progress.skills[skill.id]?.length ?? 0) === 1) ?? skills.find(skill => !progress.skills[skill.id]?.length) ?? skills[0]
    select(first.id)
    stage.append(book)
    book.showModal()
    animate(book, [{ opacity: 0, transform: 'translateY(8%) scale(.96)' }, { opacity: 1, transform: 'none' }], 320, 0, spring)
    tiles.forEach((tile, i) => animate(tile, [{ opacity: 0, scale: '.8' }, { opacity: 1, scale: '1' }], 260, 60 + i * 28, spring))
    name.focus({ preventScroll: true })
    // Close fires as a later task; after Try the warm-up already holds focus and keeps it.
    book.addEventListener('close', () => {
      book.remove()
      if (!leaving) keysButton.focus({ preventScroll: true })
    })
    function shut() {
      if (book.open) book.close()
    }
  }

  async function checkKeyboard() {
    heading('Strong Type', 'Keyboard check')
    const host = node('div', '', 'sky-deck')
    const howTo = 'Follow the coloured fingertip. Type on your keyboard or click the keys below.'
    const reveal = show({ area: host, cue: row('sky-cue-check', node('strong', 'Type strong type, one key at a time.', 'sky-up')),
      actions: row('sky-actions-play', side('sky-left', node('span', howTo, 'sky-howto'))) }, undefined, 'fade', undefined, true)
    const token = generation
    const { mount } = await import('../shell')
    if (generation !== token) return
    mount(host, keys)
    reveal()
  }

  // A visit goes from the blank page straight to the drawn map: the stage stays unseen until the map's
  // picture and Fredoka are ready, so it never shows an empty picture area or a font swap.
  function arrive() {
    const art = view.querySelector<HTMLImageElement>('.sky-art')!
    const ready = Promise.all([art.decode(), document.fonts.load('700 1em Fredoka')]).catch(() => {})
    void Promise.race([ready, new Promise(done => setTimeout(done, arrivalMs))]).then(() => {
      stage.classList.remove('sky-arriving')
      if (motion()) stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: glide })
    })
  }

  map(undefined, 'none')
  arrive()
  return () => {
    skip?.()
    holding?.()
    current?.dispose?.()
    fx.clear()
    sound.cancel(undefined, true)
    removeEventListener('resize', layout)
    removeEventListener('keydown', onEnter, true)
    removeEventListener('keyup', onKeyup, true)
    document.documentElement.classList.remove('sky-page')
    stage.remove()
  }
}
