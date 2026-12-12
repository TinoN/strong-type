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
import './stage.css'

export type Hooks = {
  onPosition: (target: string, keepDrill?: boolean) => void
  onMiss: (missesAtPosition: number) => void
  onFinish: (result: Finish) => void
  onReady?: () => void
  onError?: () => void
}
export type Game = (root: HTMLElement, hooks: Hooks, practice?: boolean) => () => void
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

export async function mountJourney(root: HTMLElement, games: Games) {
  const store = session()
  let progress: Progress = (await store.update()).progress
  let generation = 0
  type View = { element: HTMLElement; dispose?: () => void; origin?: string }
  let current: View | undefined
  let skip: (() => void) | undefined

  const stage = node('section', '', 'sky')
  stage.setAttribute('aria-label', 'Strong Type')
  stage.innerHTML = `
    <header class="sky-band">
      <div class="sky-start"><span class="sky-brand"><span class="sky-bolt">S</span>Strong Type</span></div>
      <h1 class="sky-title" tabindex="-1"><small></small><span></span></h1>
      <div class="sky-wallet">
        <button type="button" class="sky-tally sky-keys">${icon('key')}<span><b></b>/12</span></button>
        <span class="sky-tally sky-done">${icon('flag')}<span><b></b>/24</span></span>
      </div>
    </header>
    <div class="sky-view"></div>
    <div class="sky-veil" aria-hidden="true"></div>
    <canvas class="sky-fx" aria-hidden="true"></canvas>
    <p class="sky-live" role="status" aria-live="polite" aria-atomic="true"></p>`
  const warning = node('p', 'Playing in this tab only. Keep it open to keep your place.', 'sky-warning')
  warning.setAttribute('role', 'note')
  root.replaceChildren(stage, warning)
  const band = stage.querySelector<HTMLElement>('.sky-band')!
  const start = stage.querySelector<HTMLElement>('.sky-start')!
  const brand = stage.querySelector<HTMLElement>('.sky-brand')!
  const title = stage.querySelector<HTMLElement>('.sky-title')!
  const keysButton = stage.querySelector<HTMLButtonElement>('.sky-keys')!
  const view = stage.querySelector<HTMLElement>('.sky-view')!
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

  function wallet(keys = skillCount(progress)) {
    keysButton.querySelector('b')!.textContent = String(keys)
    keysButton.setAttribute('aria-label', `Your Skill Keys: ${keys} of 12`)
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

  // Swap the stage's single view. The outgoing picture stays on top while the next one grows in,
  // so there is never a blank frame; without motion the swap is immediate. The move starts once the
  // caller has filled the new view (its height is only known then). A held swap keeps the outgoing
  // picture whole until reveal(), for scenes that load first.
  let holding: (() => void) | undefined
  function show(element: HTMLElement, dispose?: () => void, kind: 'push' | 'pull' | 'fade' | 'none' = 'fade',
    origin = '50% 40%', held = false) {
    skip?.()
    holding?.()
    generation++
    fx.clear()
    sound.cancel('finish')
    const old = current
    current = { element, dispose, origin }
    const from = view.getBoundingClientRect().height
    view.append(element)
    if (!old) return () => {}
    const drop = () => {
      old.element.remove()
      old.dispose?.()
    }
    if (kind === 'none' || !motion()) {
      if (!held) {
        drop()
        return () => {}
      }
    }
    const top = old.element.offsetTop
    old.element.classList.add('sky-leaving')
    old.element.style.top = `${top}px`
    old.element.inert = true
    view.append(old.element)
    view.style.height = `${from}px`
    let started = false
    const reveal = () => {
      if (started) return
      started = true
      if (holding === release) holding = undefined
      view.style.height = ''
      if (kind === 'none' || !motion() || !element.isConnected) return drop()
      const to = element.getBoundingClientRect().height
      element.style.transformOrigin = origin
      old.element.style.transformOrigin = origin
      const out = kind === 'push' ? [{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.28)', offset: .5 }, { opacity: 0, transform: 'scale(1.74)' }]
        : kind === 'pull' ? [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.82)' }]
        : [{ opacity: 1 }, { opacity: 0 }]
      const fade = old.element.animate(out, { duration: kind === 'fade' ? 260 : 440, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' })
      element.animate(kind === 'push' ? [{ transform: 'scale(.92)', opacity: .4 }, { transform: 'none', opacity: 1 }]
        : kind === 'pull' ? [{ transform: 'scale(1.2)', opacity: 0 }, { transform: 'none', opacity: 1 }]
        : [{ opacity: 0 }, { opacity: 1 }], { duration: kind === 'fade' ? 260 : 520, easing: glide })
      if (Math.abs(to - from) > 1) view.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 420, easing: glide })
      if (kind === 'push') flash(origin)
      fade.onfinish = drop
      fade.oncancel = drop
    }
    // A newer swap or leaving the stage ends a hold at once.
    const release = () => {
      started = true
      holding = undefined
      view.style.height = ''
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
  function into(stageTop = false) {
    const box = stage.getBoundingClientRect()
    if (box.top < 0 || stageTop) stage.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior })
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

  // ---- Map ----
  function map(chapter?: number, kind: 'pull' | 'fade' | 'none' = 'pull') {
    const next = levelOf(progress.next)
    const finished = !next
    const shown = chapter ?? (next ? chapterOf(next) : chapters.length - 1)
    heading(`Chapter ${shown + 1} / 6`, chapters[shown]!, true)
    const element = node('div', '', 'sky-mapview')
    element.dataset.chapter = String(shown)
    const scene = node('div', '', 'sky-map')
    if (finished) scene.classList.add('sky-complete')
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
    const browse = (to: number) => () => map(to, 'fade')
    if (shown > 0) scene.append(button('', browse(shown - 1), 'sky-chapter-nav sky-prev', 'back'))
    if (shown < 5) scene.append(button('', browse(shown + 1), 'sky-chapter-nav sky-next', 'arrow'))
    scene.querySelector('.sky-prev')?.setAttribute('aria-label', `Chapter ${shown}: ${chapters[shown - 1]}`)
    scene.querySelector('.sky-next')?.setAttribute('aria-label', `Chapter ${shown + 2}: ${chapters[shown + 1]}`)
    if (finished) {
      const banner = node('p', '', 'sky-banner')
      banner.innerHTML = `${icon('spark')}<span>All six chapters lit. Replay any game.</span>`
      scene.append(banner)
    }
    element.append(scene)

    const dock = node('div', '', 'sky-dock')
    const focus = next ?? route[route.length - 1]!
    const text = node('div', '', 'sky-dock-text')
    const goal = goalFor(progress.skills, focus)
    text.append(node('strong', finished ? 'Journey complete' : focus.name),
      node('span', finished ? `24 of 24 games · ${skillCount(progress)} of 12 Skill Keys` :
        goal ? `${goal.name} · ${goal.goal}` : focus.tip))
    dock.append(text)
    if (next) {
      const free = button('Free practice', () => play(next, true), 'sky-act')
      const go = button(Object.keys(progress.best).length ? 'Continue' : 'Start', tapped(() => lesson(next, 'push')), 'sky-act sky-primary', 'play')
      dock.append(free, go)
    } else dock.append(button('Replay Beam Clash', tapped(() => lesson(focus, 'push')), 'sky-act sky-primary', 'retry'))
    element.append(dock)
    const links = node('div', '', 'sky-links')
    links.append(button('Keyboard check', checkKeyboard, 'sky-link'))
    element.append(links)

    const from = current?.origin ?? '50% 50%'
    show(element, undefined, kind, from)
    if (kind === 'pull' && motion()) {
      animate(scene.querySelector('[data-up] .sky-mark'), [{ transform: 'translate(-50%, 0) scale(.7)' }, { transform: 'translate(-50%, 0) scale(1)' }], 290, 310, spring)
      animate(dock, [{ transform: 'translateY(98%)' }, { transform: 'none' }], 332, 136)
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
    const element = node('div', '', 'sky-board')
    const coach = node('div', '', 'sky-coach')
    const goal = goalFor(progress.skills, level)
    const cue = node('p', '', 'sky-goal')
    cue.innerHTML = icon(goal ? 'key' : 'coach')
    cue.append(goal ? `${goal.name} · ${goal.goal}` : level.tip)
    coach.append(cue, node('span', level.settings, 'sky-settings'))
    const host = node('div', '', 'sky-deck')
    const bridge = route[index - 1]?.after ?? []
    // The previous game's follow-up lesson opens this stop, so it never covers that game's landing.
    const warm = unique(groups ?? [...bridge, ...level.guide])
    const dock = node('div', '', 'sky-dock sky-lesson-dock')
    const game = games[level.id]
    const go = button('Play now', () => game && play(level), 'sky-act sky-primary', 'play')
    go.disabled = !game
    const backdrop = () => {
      const art = node('div', '', 'sky-backdrop')
      art.append(scenery(level))
      return art
    }
    const run = (list: string[]) => practice(host, list, exact(level), false, {
      backdrop: backdrop(),
      onDone: () => animate(go, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], 420, 0, spring),
    })
    const examples = node('div', '', 'sky-chips')
    examples.append(node('span', 'Show me', 'sky-chip-label'))
    for (const group of unique([...bridge, ...level.guide])) {
      examples.append(button(group.replaceAll(' ', '␣'), () => run([group]), 'sky-chip'))
    }
    dock.append(examples, button('Restart warm-up', () => run(warm), 'sky-act', 'retry'),
      button('Free practice', () => game && play(level, true), 'sky-act'), go)
    element.append(coach, host, dock)
    show(element, undefined, kind, origin)
    run(warm)
    into()
  }

  // ---- Play ----
  function play(level: Level, free = false) {
    const game = games[level.id]
    if (!game) return
    const index = route.indexOf(level)
    heading(`Game ${index + 1} · ${free ? 'Free practice · no unlocks' : chapters[chapterOf(level)]}`, level.name)
    const element = node('div', '', 'sky-board sky-playing')
    const coach = node('div', '', 'sky-coach')
    const hint = node('p', '', 'sky-hint')
    hint.setAttribute('role', 'status')
    const goal = free ? undefined : goalFor(progress.skills, level)
    const goalText = goal ? `${goal.name} · ${goal.goal}` : level.id === 'rhythm-duel' ? 'Listen first, then echo the keys on your turn.' : ''
    hint.textContent = free ? 'Free practice runs this game with its own options. It cannot unlock games.' : goalText
    let difficult = ''
    const dialog = document.createElement('dialog')
    dialog.className = 'sky-dialog'
    const drill = node('div')
    dialog.append(button('Return to game', () => dialog.close(), 'sky-act sky-primary', 'back'), drill)
    const tryKey = button('Practice', () => {
      dialog.showModal()
      practice(drill, [difficult], exact(level), true)
    }, 'sky-act sky-drill', 'coach')
    tryKey.hidden = true
    coach.append(hint, tryKey)
    if (free) coach.append(button('Back to warm-up', () => lesson(level), 'sky-act'))
    const scene = node('div', '', 'sky-scene')
    const loading = node('p', `Loading ${level.name}…`, 'sky-loading')
    element.append(coach, scene, dialog)
    const token = generation + 1
    let target = '', started = false
    let frameCleanup: (() => void) | undefined
    const frame = () => scene.querySelector('iframe')
    dialog.onclose = () => frame()?.contentDocument?.querySelector<HTMLElement>('.screen')?.focus({ preventScroll: true })
    const fail = () => {
      if (generation !== token) return
      reveal()
      frame()?.remove()
      loading.replaceChildren(`Could not load ${level.name}.`)
      loading.append(button('Try again', () => play(level, free), 'sky-act sky-primary', 'retry'), button('Map', () => map(), 'sky-act', 'map'))
      loading.classList.add('sky-failed')
    }
    const slow = setTimeout(() => {
      if (generation === token && !scene.classList.contains('sky-ready')) loading.append(button('Back to map', () => map(), 'sky-act', 'map'))
    }, 12000)
    // Keep the warm-up's last picture until the game has drawn, with a way back on a slow or failed load.
    const reveal = show(element, () => {
      clearTimeout(slow)
      clearTimeout(patience)
      frameCleanup?.()
    }, 'fade', undefined, true)
    const patience = setTimeout(() => { if (generation === token) reveal() }, 2500)
    frameCleanup = game(scene, {
      onReady() {
        if (generation !== token) return
        scene.classList.add('sky-ready')
        loading.remove()
        reveal()
        animate(frame(), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], 300)
      },
      onError: fail,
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
        const finale = finales[level.id], box = stage.getBoundingClientRect(), outer = scene.getBoundingClientRect()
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
            const shown = current?.element.dataset.chapter
            if (shown !== undefined) map(Number(shown), 'none')
            return
          }
          celebrate(level, result, outcome, before, difficult, element, scene, frame())
        })
      },
    }, free)
    // The game replaces the scene's children with its frame, so the loading line goes on top after.
    if (!scene.classList.contains('sky-ready')) scene.append(loading)
    into()
  }

  // ---- Last key ----
  function celebrate(level: Level, result: Finish, outcome: Outcome, before: Progress, difficult: string,
    element: HTMLElement, scene: HTMLElement, frame: HTMLIFrameElement | null) {
    const index = route.indexOf(level)
    const next = levelOf(progress.next)
    const opened = before.best[level.id] === undefined
    const total = level.positions
    const previous = before.best[level.id]
    const setting = settingOf(level)
    element.classList.add('sky-won-board')
    heading(`Game ${index + 1} · Complete`, level.name)
    wallet(skillCount(before))

    // Keep the scene; retract everything under it inside the game frame.
    const screen = frame?.contentDocument?.querySelector<HTMLElement>('.screen')
    const doc = frame?.contentDocument
    const sceneTop = screen ? screen.getBoundingClientRect().top + (frame!.contentWindow!.scrollY ?? 0) : 0
    const sceneHeight = screen?.getBoundingClientRect().height ?? 0
    doc?.body.classList.add('landed')
    // Taps and keys now skip the celebration instead of reaching the finished game.
    if (frame) {
      frame.inert = true
      frame.style.pointerEvents = 'none'
    }
    element.querySelector('.sky-coach')?.remove()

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

    const dock = node('div', '', 'sky-dock sky-won-dock')
    const advance = next
      ? button(`Next · ${next.name}`, () => travel(next), 'sky-act sky-primary', 'arrow', true)
      : button('See the finished map', () => map(), 'sky-act sky-primary', 'arrow', true)
    dock.append(button('Map', () => map(), 'sky-act', 'map'), button('Replay', () => play(level), 'sky-act', 'retry'),
      button('Practice', () => lesson(level), 'sky-act', 'coach'), advance)
    scene.append(won)
    element.append(dock)

    const size = () => {
      const needed = content.getBoundingClientRect().height + 28
      scene.style.setProperty('--crop', `${Math.max(sceneHeight, needed)}px`)
      scene.style.setProperty('--lift', `${-sceneTop}px`)
    }
    size()
    addEventListener('resize', size)
    const dispose = current?.dispose
    if (current) current.dispose = () => {
      removeEventListener('resize', size)
      dispose?.()
    }
    scene.classList.add('sky-cropped')
    const full = frame?.getBoundingClientRect().height ?? 0
    animate(scene, [{ height: `${full}px` }, { height: 'var(--crop)' }], 360, 0, glide)
    animate(frame, [{ transform: 'none' }, { transform: `translateY(${-sceneTop}px)` }], 360, 0, glide)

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
      animate(dock, [{ translate: '0 60%', opacity: 0 }, { translate: '0 0', opacity: 1 }], 260, 165)
      animate(advance, [{ scale: '1' }, { scale: '1.06' }, { scale: '1' }], 310, t + 1060)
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

    // Any key or tap finishes the choreography at once; buttons work throughout.
    const hurry = (event: Event) => {
      if (event instanceof KeyboardEvent && ['Tab', 'Shift'].includes(event.key)) return
      finishNow()
      // A tap on the picture would leave focus nowhere; keep it on Next for the keyboard.
      if (!(event instanceof KeyboardEvent)) setTimeout(() => {
        if (document.activeElement === document.body && advance.isConnected) advance.focus({ preventScroll: true })
      })
    }
    function finishNow() {
      for (const animation of [...stage.getAnimations({ subtree: true }), ...veil.getAnimations({ subtree: true })]) animation.finish()
      stop.forEach(halt => halt())
      fx.clear()
      sound.cancel('finish')
      size()
      cleanupHurry()
    }
    function cleanupHurry() {
      stage.removeEventListener('pointerdown', hurry, true)
      window.removeEventListener('keydown', hurry, true)
      if (skip === finishNow) skip = undefined
    }
    stage.addEventListener('pointerdown', hurry, true)
    window.addEventListener('keydown', hurry, true)
    skip = finishNow
    setTimeout(cleanupHurry, t + 2200)
    const nextText = next ? ` Next: ${next.name}.` : ' All six chapters are finished.'
    announce(`${level.name} complete. ${result.firstTries} of ${total} first tries. Best ${best}. ${spoken}${opened && next ? ` ${next.name} is open.` : ''}${nextText}`)
    advance.focus({ preventScroll: true })
    into()
  }

  // ---- Next stop ----
  // Pull back to the trail, light the new segment, then dive through the next key into its warm-up.
  function travel(level: Level) {
    // Ignore a second Next press: the outgoing view takes no input once the move starts.
    if (current) current.element.inert = true
    sound.play(controls.travel)
    if (!motion()) return lesson(level, 'none')
    skip?.()
    const chapter = chapterOf(level)
    const [x, bottom] = islandOf(level)
    const origin = `${x * 100}% ${(bottom - .25) * 100}%`
    const passage = node('div', '', 'sky-passage')
    const picture = node('div', '', 'sky-passage-map')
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
    veil.append(passage)
    picture.style.transformOrigin = origin
    passage.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 1000, fill: 'forwards' })
    const move = picture.animate([
      { transform: 'scale(1.18)' },
      { transform: 'scale(1)', offset: .3 },
      { transform: 'scale(1)', offset: .6 },
      { transform: 'scale(1.9)' }], { duration: 1000, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' })
    animate(spot, [{ scale: '0', opacity: 0 }, { scale: '0', opacity: 0, offset: .3 }, { scale: '1.4', opacity: 1, offset: .62 }, { scale: '6', opacity: 0 }], 1000, 0, 'ease-out')
    // The warm-up mounts under the dive; any key or tap lands there at once.
    let entered = false
    const enter = () => {
      if (entered) return
      entered = true
      lesson(level, 'none')
    }
    const timer = setTimeout(enter, 560)
    const done = () => {
      clearTimeout(timer)
      enter()
      passage.remove()
      window.removeEventListener('keydown', interrupt, true)
      stage.removeEventListener('pointerdown', interrupt, true)
    }
    const interrupt = () => move.finish()
    window.addEventListener('keydown', interrupt, true)
    stage.addEventListener('pointerdown', interrupt, true)
    move.onfinish = done
    move.oncancel = done
  }

  // ---- Collection ----
  function collection() {
    skip?.()
    if (stage.querySelector('.sky-book')) return
    let leaving = false
    const keys = skillCount(progress)
    // A native modal dialog keeps focus inside and the stage underneath out of reach.
    const book = document.createElement('dialog')
    book.className = 'sky-book'
    book.setAttribute('aria-labelledby', 'sky-book-title')
    const head = node('div', '', 'sky-book-head')
    const name = node('h2', `Your Skill Keys · ${keys} / 12`)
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
    const element = node('div', '', 'sky-board')
    const host = node('div', '', 'sky-deck')
    element.append(host)
    const reveal = show(element, undefined, 'fade', undefined, true)
    const token = generation
    const { mount } = await import('../shell')
    if (generation !== token) return
    mount(host)
    reveal()
  }

  map(undefined, 'none')
  return () => {
    skip?.()
    holding?.()
    current?.dispose?.()
    fx.clear()
    sound.cancel(undefined, true)
    stage.remove()
    warning.remove()
  }
}
