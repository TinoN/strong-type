import { chapters, chapterOf, exact, route } from './route.ts'
import type { Level, LevelId } from './route.ts'
import { session, validFinish } from './progress.ts'
import type { Finish } from './progress.ts'
import { demonstrate, label, movement, practice } from './coach'
import './journey.css'

export type Hooks = {
  onPosition: (target: string, keepDrill?: boolean) => void
  onMiss: (missesAtPosition: number) => void
  onFinish: (result: Finish) => void
}
export type Game = (root: HTMLElement, hooks: Hooks, practice?: boolean) => () => void
export type Games = Partial<Record<LevelId, Game>>

function node(tag: string, text = '', style = '') {
  const item = document.createElement(tag)
  item.textContent = text
  item.className = style
  return item
}
function button(text: string, click: () => void, primary = false) {
  const item = document.createElement('button')
  item.type = 'button'
  item.textContent = text
  item.className = primary ? 'trail-primary' : ''
  item.onclick = click
  return item
}

export async function mountJourney(root: HTMLElement, games: Games) {
  const store = session()
  let progress = await store.update()
  let generation = 0
  let dispose: (() => void) | undefined
  const view = node('section', '', 'trail')
  root.replaceChildren(view)
  function clear() {
    generation++
    dispose?.()
    dispose = undefined
    view.replaceChildren()
  }
  function heading(kicker: string, title: string) {
    clear()
    const h = node('h1', title)
    h.tabIndex = -1
    view.append(node('small', kicker), h)
    h.focus({ preventScroll: true })
    view.scrollIntoView({ block: 'start' })
    if (!store.saved) view.append(node('p', 'Playing in this tab only. Keep it open to keep your place.', 'trail-warning'))
  }
  function map() {
    const next = route.find(level => level.id === progress.next)
    const count = Object.keys(progress.best).length
    heading(`Strong Type  /  ${count} of 24 games`, next ? 'Your typing journey' : 'All 24 games complete')
    const hero = node('div', '', 'trail-hero')
    if (next) {
      hero.append(node('strong', next.name), node('p', next.tip),
        button(count ? 'Continue' : 'Start', () => intro(next), true))
    } else hero.append(node('strong', 'All six chapters finished. Replay any game below.'))
    hero.append(button('Keyboard check', checkKeyboard))
    view.append(hero, node('p', 'Finish four games to open the next chapter. Take your time and correct as you go.'))
    chapters.forEach((title, i) => {
      const section = node('section', '', 'trail-chapter')
      const badge = progress.badges.includes(i + 1) ? ' · Badge earned' : ''
      section.append(node('h2', `${i + 1} · ${title}${badge}`))
      const row = node('div', '', 'trail-row')
      route.slice(i * 4, i * 4 + 4).forEach(level => {
        const done = progress.best[level.id] !== undefined
        const status = progress.stars.includes(level.id) ? '★ Replay' : done ? 'Replay' : level === next ? 'Up next' : 'Locked'
        const item = button(level.name, () => intro(level), level === next)
        item.prepend(node('small', status))
        item.disabled = !done && level !== next
        row.append(item)
      })
      section.append(row)
      view.append(section)
    })
    view.append(node('p', 'Optional: 90% first tries earns a star. Two different stars in one chapter earn its badge.'))
  }
  async function checkKeyboard() {
    heading('Strong Type', 'Keyboard check')
    actions().append(button('Back to journey', map))
    const host = node('div')
    view.append(host)
    const { mount } = await import('../shell')
    if (host.isConnected) mount(host)
  }
  function actions() {
    const bar = node('div', '', 'trail-actions')
    view.append(bar)
    return bar
  }
  function intro(level: Level) {
    const index = route.indexOf(level)
    heading(`Game ${index + 1}  /  ${chapters[chapterOf(level)]}`, level.name)
    view.append(node('p', level.tip), node('small', level.settings))
    const bar = actions()
    const game = games[level.id]
    if (game) bar.append(button('Play now', () => play(level, game), true),
      button('Free practice', () => play(level, game, true)))
    else bar.append(node('span', 'Practice only · game not connected yet'))
    const host = node('div')
    const bridge = route[index - 1]?.after ?? []
    const warmUp = () => practice(host, level.guide, exact(level))
    bar.append(button('Restart warm-up', warmUp), button('Stop', map))
    const examples = node('div', '', 'trail-actions')
    examples.append(node('small', 'Show me'))
    for (const group of new Set([...bridge, ...level.guide])) {
      examples.append(button(group.replaceAll(' ', '␣'), () => practice(host, [group], exact(level))))
    }
    view.append(examples, host)
    warmUp()
  }
  function play(level: Level, game: Game, free = false) {
    heading(`Game ${route.indexOf(level) + 1}  /  ${level.name}`, free ? 'Free practice · no unlocks' : 'Try for five first tries')
    const token = generation
    const bar = actions()
    const hint = node('div', '', 'trail-hint')
    hint.setAttribute('role', 'status')
    const host = node('div')
    const dialog = document.createElement('dialog')
    dialog.className = 'trail'
    const drill = node('div')
    dialog.append(button('Return to game', () => dialog.close()), drill)
    let difficult = ''
    const tryKey = button('Practice', () => {
      dialog.showModal()
      practice(drill, [difficult], exact(level), true)
    })
    tryKey.hidden = true
    dialog.onclose = () => {
      const scene = host.querySelector('iframe')?.contentDocument ?? host
      scene.querySelector<HTMLElement>('.screen')?.focus({ preventScroll: true })
    }
    bar.append(button('Stop', map), tryKey)
    if (free) bar.append(button('Back to warm-up', () => intro(level)))
    view.append(hint, host, dialog)
    if (level.id === 'rhythm-duel') hint.before(node('p', 'Listen first, then echo the keys on your turn.'))
    let target = ''
    const cleanup = game(host, {
      onPosition(key, keepDrill = false) {
        if (generation !== token) return
        target = key
        if (!keepDrill) tryKey.hidden = true
        hint.textContent = target ? movement(target) : ''
      },
      onMiss(count) {
        if (generation !== token || !target) return
        difficult = target
        if (count === 2) {
          demonstrate(hint, target)
          tryKey.textContent = `Practice ${label(target)}`
          tryKey.hidden = false
        }
      },
      onFinish(result) {
        if (free || generation !== token || !validFinish(level, result)) return
        // Retire callbacks before yielding to storage, even if the scene fires twice.
        generation++
        const pending = generation
        const finish = { positions: result.positions, firstTries: result.firstTries }
        bar.replaceChildren(node('span', 'Finishing…'))
        void store.update(level, finish).then(saved => {
          if (generation !== pending) return
          progress = saved
          outcome(level, finish, difficult, host)
        })
      },
    }, free)
    if (generation === token) dispose = cleanup
    else cleanup()
  }
  function outcome(level: Level, result: Finish, difficult: string, scene: HTMLElement) {
    const next = route.find(item => item.id === progress.next)
    const chapter = chapterOf(level) + 1
    // Keep the final scene connected so its landing, score and optional drills survive.
    while (scene.previousSibling) scene.previousSibling.remove()
    scene.nextSibling?.remove()
    const title = node('h1', next ? 'Nicely done!' : 'You finished the journey!')
    title.tabIndex = -1
    view.prepend(node('small', `${level.name}  /  Game complete`), title)
    title.focus({ preventScroll: true })
    view.scrollIntoView({ block: 'start' })
    if (!store.saved) scene.before(node('p', 'Playing in this tab only. Keep it open to keep your place.', 'trail-warning'))
    const hero = node('div', '', 'trail-hero')
    hero.append(node('strong', `${result.firstTries} of ${result.positions} first tries`),
      node('p', `Best: ${progress.best[level.id]} · ${result.firstTries >= 5 ? 'Five-hit goal reached' : 'Every correction counted toward your finish'}`))
    if (progress.stars.includes(level.id)) hero.append(node('p', '★ Game star'))
    if (progress.badges.includes(chapter)) hero.append(node('p', `Chapter ${chapter} badge`))
    scene.before(hero)
    const bar = actions()
    scene.before(bar)
    if (next) bar.append(button(`Next · ${next.name}`, () => intro(next), true))
    const host = node('div')
    bar.append(button('Replay', () => intro(level)), button('Practice', () => practice(host, level.guide, exact(level))), button('Stop', map))
    if (difficult) bar.append(button(`Practice ${label(difficult)} · two first tries`, () => practice(host, [difficult], exact(level), true)))
    scene.before(host, node('small', 'Game result · use Practice above for a warm-up'))
    if (level.after.length) practice(host, level.after, exact(level))
  }
  map()
  return () => { clear(); view.remove() }
}
