const colours = ['#ff5d8f', '#ffa514', '#17c3a2', '#4d8dff', '#a685ff']
const mirror = (finger: number) => Math.min(finger, 9 - finger)
const colour = (finger: number) => colours[mirror(finger)]!

type Layout = {
  zones: string[]
  shifted: string
  unshifted: string
  // Per row: [left key, left width in units, letters, right key, right width].
  rows: readonly (readonly [string, number, string, string, number])[]
  // The return, drawn once as one key out of its parts: [row, width in units] each. On the German
  // ISO board it is an L spanning two rows, its head wider than its foot, flush with the right edge.
  enter?: readonly (readonly [number, number])[]
  // Home-row letters per finger, used for finger guidance (coach.ts).
  home: string
}

// US QWERTY, the original layout.
const usLayout: Layout = {
  zones: ['`1qaz', '2wsx', '3edc', '45rtfgvb', '', ' ', '67yuhjnm', '8ik,', '9ol.', "0-=p[];'/\\"],
  shifted: '~!@#$%^&*()_+{}|:"<>?',
  unshifted: "`1234567890-=[]\\;',./",
  rows: [
    ['', 0, '`1234567890-=', 'delete', 2],
    ['tab', 1.5, 'qwertyuiop[]', '\\', 1.5],
    ['caps', 1.75, "asdfghjkl;'", '', 0],
    ['shift', 2.25, 'zxcvbnm,./', 'shift', 2.75],
  ],
  enter: [[2, 2.25]],
  home: 'asdf  jkl;',
}

// Apple MacBook German (ISO): the number row ends in ß ´, the letter rows carry ü +, ö ä #
// and the bottom row starts with the extra < key. Shifted symbols line up position for position.
const deLayout: Layout = {
  zones: ['^1qay<', '2wsx', '3edc', '45rtfgvbz', '', ' ', '67uhjnm', '8ik,', '9ol.', "0pü+#äö'-ß´"],
  shifted: '°!"§$%&/()=?`QWERTZUIOPÜ*ASDFGHJKLÖÄ\'>YXCVBNM;:_',
  unshifted: "^1234567890ß´qwertzuiopü+asdfghjklöä#<yxcvbnm,.-",
  // Widths follow the physical Apple German board: tab and caps on the left, a wide right shift,
  // and one L-shaped return whose head covers the + key and whose foot covers the # key.
  rows: [
    ['', 0, '^1234567890ß´', 'delete', 2],
    ['tab', 1.5, 'qwertzuiopü+', '', 0],
    ['caps', 1.75, "asdfghjklöä#", '', 0],
    ['shift', 1.25, '<yxcvbnm,.-', 'shift', 2.75],
  ],
  // [row, width in units] of each part: the head on the tab row, the foot on the caps row. Each row
  // adds up to 15 units: tab 1.5 + 12 keys + 1.5, and caps 1.75 + 12 keys + 1.25.
  enter: [[1, 1.5], [2, 1.25]],
  home: 'asdf  jklö',
}

const readStored = () => {
  try { return localStorage.getItem('strong-type-layout') } catch { return null }
}
const detectLayout = (): Layout => {
  // A manual override wins; otherwise the browser's language is the first guess.
  const stored = readStored()
  const german = stored ? stored === 'de' : (navigator.languages ?? [navigator.language]).some(tag => /^de(-|$)/i.test(tag))
  return german ? deLayout : usLayout
}

const layout = detectLayout()
export const isGerman = () => layout === deLayout
export const layoutLabel = () => (isGerman() ? 'QWERTZ' : 'QWERTY')
// Prompts are written for the US board; German drills teach the same finger on the German key.
export const layoutText = (text: string) => (isGerman() ? text.replace(/;/g, 'ö').replace(/\//g, 'ß') : text)

// The same keycap under each board's glyphs, position by position from the drawn rows. A German board
// running QWERTY reports ö where the prompt says ;, and a US board running QWERTZ reports ; where the
// prompt says ö; presses are translated into the active board's glyphs before they reach a scene.
const pairs: [string, string][] = []
for (let row = 0; row < usLayout.rows.length; row++) {
  const us = usLayout.rows[row]![2]
  const de = deLayout.rows[row]![2]
  for (let i = 0; i < Math.min(us.length, de.length); i++) pairs.push([us[i]!, de[i]!])
}
const osGerman = (navigator.languages ?? [navigator.language]).some(tag => /^de(-|$)/i.test(tag))
export const pressChar = (char: string) => {
  if (osGerman === isGerman()) return char
  const fromUs = !osGerman
  for (const [us, de] of pairs) if ((fromUs ? us : de) === char) return fromUs ? de : us
  return char
}
export const toggleLayout = () => {
  try { localStorage.setItem('strong-type-layout', isGerman() ? 'us' : 'de') } catch { /* private mode */ }
  location.reload()
}
// One press of a discriminator key reveals the physical board and switches when it disagrees.
if (typeof window !== "undefined") window.addEventListener('keydown', event => {
  const physical = event.code === 'Semicolon'
    ? (event.key === 'ö' ? 'de' : event.key === ';' ? 'us' : null)
    : event.code === 'Quote'
      ? (event.key === '#' ? 'de' : event.key === "'" ? 'us' : null)
      : event.code === 'BracketLeft'
        ? (event.key === 'ü' ? 'de' : event.key === '[' ? 'us' : null)
        : null
  if (physical && physical !== (isGerman() ? 'de' : 'us')) {
    try { localStorage.setItem('strong-type-layout', physical) } catch { /* private mode */ }
    location.reload()
  }
}, true)

export const fingerFor = (key: string) => layout.zones.findIndex(zone => key.length === 1 && zone.includes(key))
export const baseKey = (key: string) => key && (layout.unshifted[layout.shifted.indexOf(key)] ?? key.toLowerCase())
export const needsShift = (key: string) => key !== baseKey(key)
const withShift = (key: string) => layout.shifted[layout.unshifted.indexOf(key)] ?? key.toUpperCase()
const rows = layout.rows
export const homeRow = () => layout.home

type Point = { x: number; y: number }
type Key = Point & { finger: number; group: SVGGElement }

function draw<T extends keyof SVGElementTagNameMap>(parent: SVGElement, tag: T, attrs: Record<string, string | number>) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value))
  parent.append(element)
  return element
}

// The caps show the shifted letter, except for ß: 'ß'.toUpperCase() is 'SS', which no key carries.
const cap = (char: string) => char === 'ß' ? char : char.toUpperCase()

// Right edge of the board: every row is 15 units wide, starting at x=15 in the 750-wide viewBox.
const RIGHT = 735

// One cap outline through its corners, every corner rounded by r: the return spans rows, so it is a
// single shape rather than a stack of rects.
function rounded(points: readonly (readonly [number, number])[], r: number) {
  const at = (i: number) => points[(i + points.length) % points.length]!
  let d = ''
  for (let i = 0; i < points.length; i++) {
    const [x, y] = at(i)
    const [px, py] = at(i - 1)
    const [qx, qy] = at(i + 1)
    // Step back from the corner along both edges, then curve through it.
    const step = (ax: number, ay: number) => {
      const length = Math.hypot(ax, ay) || 1
      const k = Math.min(r, length / 2) / length
      return `${x + ax * k},${y + ay * k}`
    }
    d += `${i ? 'L' : 'M'}${step(px - x, py - y)}Q${x},${y} ${step(qx - x, qy - y)}`
  }
  return `${d}Z`
}

export function keyboard(svg: SVGSVGElement, press: (character: string) => void, toggleShift?: () => void) {
  const shifts: SVGGElement[] = []
  let armed = false
  let exact = !!toggleShift
  let enter: SVGGElement | undefined
  const keys = new Map<string, Key>()
  function key(x: number, y: number, units: number, label: string) {
    const width = units * 48
    const finger = fingerFor(label)
    const group = draw(svg, 'g', { class: finger < 0 ? 'modifier' : 'key' })
    draw(group, 'rect', { class: 'cap', x: x + 2, y: y + 2, width: width - 4, height: 43, rx: 8 })
    if (finger >= 0) {
      keys.set(label, { group, finger, x: x + width / 2, y: y + 35 })
      group.style.setProperty('--finger', colour(finger))
      draw(group, 'rect', { x: x + 11, y: y + 38, width: width - 22, height: 3, rx: 1.5, fill: colour(finger) })
      group.onclick = () => press(armed ? withShift(label) : label)
    } else if (label === 'shift') {
      shifts.push(group)
      group.classList.toggle('shift-key', exact)
      group.onclick = () => { if (exact) toggleShift?.() }
    }
    if (label === 'f' || label === 'j') {
      draw(group, 'rect', { x: x + 19, y: y + 33, width: 10, height: 2, rx: 1, fill: '#26234788' })
    }
    draw(group, 'text', { x: x + width / 2, y: y + (finger < 0 ? 27 : 20) }).textContent =
      finger < 0 ? label : cap(label)
    return x + width
  }
  rows.forEach(([left, start, letters, right, end], row) => {
    const y = 8 + row * 48
    let x = start ? key(15, y, start, left) : 15
    for (const letter of letters) x = key(x, y, 1, letter)
    if (end) key(x, y, end, right)
  })
  // The return is one key: one click target, one cap, one label, whatever shape it has. On the
  // German ISO board it spans two rows as an L, its foot wider than its head, flush with the edge.
  const parts = layout.enter ?? []
  if (parts.length) {
    const group = draw(svg, 'g', { class: 'modifier' })
    const head = parts[0]!
    const foot = parts.at(-1)!
    const x = (units: number) => RIGHT - units * 48 + 2
    const y = (row: number) => 10 + row * 48
    // One outline through the parts' corners, so head and foot read as a single keycap.
    const corners: [number, number][] = head === foot
      ? [[x(head[1]), y(head[0])], [RIGHT - 2, y(head[0])], [RIGHT - 2, y(head[0]) + 43], [x(head[1]), y(head[0]) + 43]]
      : [[x(head[1]), y(head[0])], [RIGHT - 2, y(head[0])], [RIGHT - 2, y(foot[0]) + 43],
         [x(foot[1]), y(foot[0]) + 43], [x(foot[1]), y(foot[0])], [x(head[1]), y(foot[0])]]
    draw(group, 'path', { class: 'cap', d: rounded(corners, 8) })
    group.onclick = () => press('return')
    // The word sits on the foot, the widest part of an L-shaped return.
    draw(group, 'text', { x: RIGHT - foot[1] * 24, y: y(foot[0]) + 25 }).textContent = 'return'
    enter = group
  }
  let x = 15
  for (let i = 0; i < 8; i++) x = key(x, 200, i === 3 ? 6.25 : 1.25, i === 3 ? ' ' : '')

  const move = gloves(svg, keys)
  let lit: Key | undefined
  return {
    // A stage keyboard serves decks with and without case-sensitive Shift in turn.
    setExact(active: boolean) {
      exact = active
      for (const group of shifts) group.classList.toggle('shift-key', exact)
    },
    enter: enter!,
    setShift(active: boolean) {
      if (active === armed) return
      armed = active
      for (const group of shifts) {
        group.classList.toggle('armed', armed)
        group.querySelector('text')!.textContent = armed ? 'shift on' : 'shift'
      }
      for (const symbol of layout.unshifted) {
        const key = keys.get(symbol)
        if (key) key.group.querySelector('text')!.textContent = armed ? withShift(symbol) : symbol
      }
    },
    get lit() { return !!lit },
    guide(character: string) {
      lit?.group.classList.remove('lit')
      lit = keys.get(exact ? baseKey(character) : character)
      const opposite = lit && lit.finger < 5 ? 1 : 0
      shifts.forEach((group, i) => group.classList.toggle('shift-guide', needsShift(character) && i === opposite))
      lit?.group.classList.add('lit')
      move(lit)
      return lit ? colour(lit.finger) : 'white'
    },
    tap(character: string, correct: boolean) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const group = keys.get(baseKey(character))?.group
      if (!group) return
      if (correct) {
        group.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(5px)', offset: .3 }, { transform: 'translateY(-1px)', offset: .7 }, { transform: 'none' }],
          { duration: 200, easing: 'ease-out' })
      } else {
        // Only the wrong key moves, so the lit target stays put for the next try.
        group.animate([{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }],
          { duration: 260, easing: 'ease-out' })
        group.firstElementChild!.animate([{ fill: '#ff4b4b' }, { fill: '#ff4b4b' }], 260)
      }
    },
  }
}

let maskId = 0

function gloves(svg: SVGSVGElement, keys: Map<string, Key>) {
  // Subtract the joined inner strokes from the wider silhouette so joints have no seams.
  const id = `gloves-${++maskId}`
  const mask = draw(svg, 'mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 750, height: 312 })
  const strokes = { fill: 'none', 'stroke-linecap': 'round', 'pointer-events': 'none' }
  const outer = draw(mask, 'g', { ...strokes, stroke: 'white' })
  const inner = draw(mask, 'g', { ...strokes, stroke: 'black' })
  const fill = draw(svg, 'g', { ...strokes, stroke: '#8f9bff', opacity: .55, class: 'gloves' })
  draw(svg, 'rect', { width: 750, height: 312, fill: 'white', mask: `url(#${id})`, 'pointer-events': 'none' })
  const dots = draw(svg, 'g', { 'pointer-events': 'none', stroke: 'white' })
  function part(width: number) {
    const paths = [outer, inner, fill].map(layer => draw(layer, 'path', { 'stroke-width': width + (layer === outer ? 6 : 0) }))
    return (d: string) => paths.forEach(path => path.setAttribute('d', d))
  }
  const fingers = Array.from(layout.home, (letter, index) => {
    const home: Point = letter === ' ' ? { x: index === 4 ? 305 : 373, y: 228 } : keys.get(letter)!
    const shape = mirror(index)
    return {
      home, tip: { x: home.x, y: home.y }, target: home,
      knuckle: [[-50,-44], [-21,-54], [9,-55], [38,-46], [42,-4]][shape]!,
      thumb: shape === 4,
      trace: part([21,23,24,24,27][shape]!),
      dot: draw(dots, 'circle', { fill: colour(index) }),
    }
  })
  const hands = [1, -1].map((direction, i) => ({
    direction, palm: part(86), wrist: part(64), fingers: fingers.slice(i * 5, i * 5 + 5),
  }))
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  function render() {
    let moving = false
    for (const hand of hands) {
      const m = hand.direction
      let px = m === 1 ? 195 : 483, py = 256
      for (const { tip, target, home } of hand.fingers) {
        const dx = target.x - tip.x, dy = target.y - tip.y
        const slide = !reduceMotion.matches && Math.abs(dx) + Math.abs(dy) > .4
        moving ||= slide
        tip.x += dx * (slide ? .34 : 1)
        tip.y += dy * (slide ? .34 : 1)
        px += (tip.x - home.x) * .42
        py += (tip.y - home.y) * .42
      }
      hand.palm(`M${px-14*m},${py+6}L${px+15*m},${py+2}`)
      hand.wrist(`M${px-3*m},${py+34}L${px-20*m},${py+170}`)
      for (const { tip, knuckle, trace, dot, thumb } of hand.fingers) {
        const x = px + knuckle[0]! * m, y = py + knuckle[1]!
        const cx = (x + tip.x)/2 + (tip.y-y)*.07*m*(thumb ? -1 : 1)
        const cy = (y + tip.y)/2 - (thumb ? 7 : 0)
        trace(`M${x},${y}Q${cx},${cy} ${tip.x},${tip.y}`)
        dot.setAttribute('cx', String(tip.x))
        dot.setAttribute('cy', String(tip.y))
      }
    }
    frame = moving ? requestAnimationFrame(render) : 0
  }
  return (next?: Key) => {
    fingers.forEach((finger, index) => {
      const active = next?.finger === index
      finger.target = active ? next : finger.home
      finger.dot.setAttribute('r', active ? '10.5' : '7')
      finger.dot.setAttribute('stroke-width', active ? '3.5' : '2.5')
    })
    cancelAnimationFrame(frame)
    render()
  }
}

// One drawn keyboard shared by every deck on the journey stage, including decks inside game frames.
// Decks attach in turn: the newest one receives taps and draws its guide; releasing it restores the one beneath,
// so a drill over a game hands the keys back with the game's lit key and Shift intact.
export type Player = { exact: boolean; press(character: string): void; toggleShift(): void }
export type Hand = { guide(character: string): string; tap(character: string, correct: boolean): void; setShift(active: boolean): void; release(): void; cap(): Element | null }
export type Keys = { attach(player: Player): Hand; tint(colour: string): void }

export function stageKeyboard(svg: SVGSVGElement, events: { change(): void; tint(colour: string): void }) {
  type Entry = { player: Player; target: string; shift: boolean }
  const stack: Entry[] = []
  const top = () => stack.at(-1)
  const board = keyboard(svg, character => top()?.player.press(character), () => top()?.player.toggleShift())
  // Keep focus where it is, in a game frame too, so a tap never pauses the scene.
  svg.onmousedown = event => event.preventDefault()
  function draw() {
    const entry = top()
    board.setExact(!!entry?.player.exact)
    board.setShift(!!entry?.shift)
    board.guide(entry?.target ?? '')
    events.change()
  }
  const colourOf = (character: string, exact: boolean) => {
    const finger = fingerFor(exact ? baseKey(character) : character)
    return finger >= 0 ? colour(finger) : 'white'
  }
  return {
    board,
    get lit() { return board.lit },
    clear() {
      stack.length = 0
      draw()
    },
    tint: events.tint,
    attach(player: Player): Hand {
      const entry: Entry = { player, target: '', shift: false }
      stack.push(entry)
      draw()
      return {
        guide(character) {
          entry.target = character
          if (top() === entry) {
            board.guide(character)
            events.change()
          }
          return colourOf(character, player.exact)
        },
        tap(character, correct) { if (top() === entry) board.tap(character, correct) },
        cap: () => top() === entry ? svg.querySelector('.lit .cap') : null,
        setShift(active) {
          entry.shift = active
          if (top() === entry) board.setShift(active)
        },
        release() {
          const index = stack.indexOf(entry)
          if (index < 0) return
          stack.splice(index, 1)
          draw()
        },
      }
    },
  }
}
