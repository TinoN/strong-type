const colours = ['#ff5d8f', '#ffa514', '#17c3a2', '#4d8dff', '#a685ff']
const mirror = (finger: number) => Math.min(finger, 9 - finger)
const colour = (finger: number) => colours[mirror(finger)]!
const zones = ['`1qaz', '2wsx', '3edc', '45rtfgvb', '', ' ', '67yuhjnm', '8ik,', '9ol.', "0-=p[];'/\\"]
export const fingerFor = (key: string) => zones.findIndex(zone => key.length === 1 && zone.includes(key))
const shifted = '~!@#$%^&*()_+{}|:"<>?'
const unshifted = "`1234567890-=[]\\;',./"
export const baseKey = (key: string) => key && (unshifted[shifted.indexOf(key)] ?? key.toLowerCase())
export const needsShift = (key: string) => key !== baseKey(key)
const withShift = (key: string) => shifted[unshifted.indexOf(key)] ?? key.toUpperCase()
const rows = [
  ['', 0, '`1234567890-=', 'delete', 2],
  ['tab', 1.5, 'qwertyuiop[]', '\\', 1.5],
  ['caps', 1.75, "asdfghjkl;'", 'return', 2.25],
  ['shift', 2.25, 'zxcvbnm,./', 'shift', 2.75],
] as const

type Point = { x: number; y: number }
type Key = Point & { finger: number; group: SVGGElement }

function draw<T extends keyof SVGElementTagNameMap>(parent: SVGElement, tag: T, attrs: Record<string, string | number>) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value))
  parent.append(element)
  return element
}

export function keyboard(svg: SVGSVGElement, press: (character: string) => void, toggleShift?: () => void) {
  const shifts: SVGGElement[] = []
  let armed = false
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
    } else if (label === 'shift' && toggleShift) {
      shifts.push(group)
      group.classList.add('shift-key')
      group.onclick = toggleShift
    }
    if (label === 'f' || label === 'j') {
      draw(group, 'rect', { x: x + 19, y: y + 33, width: 10, height: 2, rx: 1, fill: '#26234788' })
    }
    draw(group, 'text', { x: x + width / 2, y: y + (finger < 0 ? 27 : 20) }).textContent =
      finger < 0 ? label : label.toUpperCase()
    return x + width
  }
  rows.forEach(([left, start, letters, right, end], row) => {
    const y = 8 + row * 48
    let x = start ? key(15, y, start, left) : 15
    for (const letter of letters) x = key(x, y, 1, letter)
    key(x, y, end, right)
  })
  let x = 15
  for (let i = 0; i < 8; i++) x = key(x, 200, i === 3 ? 6.25 : 1.25, i === 3 ? ' ' : '')

  const move = gloves(svg, keys)
  let lit: Key | undefined
  return {
    setShift(active: boolean) {
      if (active === armed) return
      armed = active
      for (const group of shifts) {
        group.classList.toggle('armed', armed)
        group.querySelector('text')!.textContent = armed ? 'shift on' : 'shift'
      }
      for (const symbol of unshifted) {
        keys.get(symbol)!.group.querySelector('text')!.textContent = armed ? withShift(symbol) : symbol
      }
    },
    guide(character: string) {
      lit?.group.classList.remove('lit')
      lit = keys.get(toggleShift ? baseKey(character) : character)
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
  const fingers = Array.from('asdf  jkl;', (letter, index) => {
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
