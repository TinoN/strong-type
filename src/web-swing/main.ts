import { mountDeck } from '../deck'
import { c, use, ink, milk, sun, red, P, F, L, E, sheet, hero, city } from './art'
import './style.css'
const root = document.querySelector<HTMLElement>('#webcomic .mount')!
const restart = document.querySelector<HTMLButtonElement>('.restart')!
const view = sheet(750, 260),
  screenArt = view.canvas
screenArt.setAttribute('aria-hidden', 'true')
const settings = { edition: 'day', blocks: 3 }
const lines = [
  'catch the wind.',
  'fly past the train.',
  'the rooftops glow.',
  'sail over the bay.',
  'we made it home.',
]
const quiet = matchMedia('(prefers-reduced-motion: reduce)')
let deck: ReturnType<typeof mountDeck>
let page: number,
  index: number,
  points: number,
  hits: number,
  tries: number,
  combo: number,
  clean: number,
  bonus: number,
  earned = 0,
  raf = 0
let miss: boolean, done: boolean
let startedAt: number | null, heldAt: number | null, swing: number | null, pulse: number | null
let front: HTMLCanvasElement[], back: HTMLCanvasElement[] | null
function burst(x: number, y: number, w: number, h: number, color: string, n = 12) {
  let p = new Path2D()
  for (let i = 0; i < 2 * n; i++) {
    let t = (i * Math.PI) / n,
      r = i % 2 ? 0.62 : i % 3 ? 1 : 0.86
    p.lineTo(x + w * Math.cos(t) * r, y + h * Math.sin(t) * r)
  }
  p.closePath()
  P(p, color, ink, 2.2)
}
function words(
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  width: number,
  align: CanvasTextAlign = 'left',
  italic = true,
) {
  c.save()
  c.font = `${italic ? 'italic ' : ''}900 ${size}px 'Arial Black','Helvetica Neue',Arial,sans-serif`
  c.textAlign = align
  c.fillStyle = fill
  c.fillText(text, x, y, width)
  c.restore()
}
// Custom hand-lettered title plates
const glyphs: Record<string, string> = {
  W: 'M0 0H7L8 17L12 6H17L18 17L22 0H29L22 29H14L13 19L9 29H2Z',
  E: 'M0 0H19V7H8V11H17V17H8V22H19V29H0Z',
  B: 'M0 0H15Q22 0 22 8Q22 12 18 14Q23 15 23 21Q23 29 15 29H0ZM8 6V12H12Q15 12 15 9Q15 6 12 6ZM8 17V23H12Q15 23 15 20Q15 17 12 17Z',
  S: 'M2 29L1 22H13V18L2 15L0 11V5L5 0H21L20 7H9V10L19 13L22 17V24L17 29Z',
  I: 'M0 0H8V29H0Z',
  N: 'M0 0H7L14 14V0H22V29H15L8 16V29H0Z',
  G: 'M7 0H23L22 7H10L8 10V20L10 22H15V18H12V12H23V29H6L0 23V7Z',
}
function logo() {
  c.save()
  c.translate(15, 22)
  c.transform(0.77, -0.059, -0.12, 1.12, 0, 0)
  let p = new Path2D(),
    x = 0
  for (let g of 'WEBSWING') {
    if (x === 76) x += 7
    p.addPath(new Path2D(glyphs[g]!), new DOMMatrix().translate(x, 0))
    x += { W: 31, E: 21, B: 24, S: 24, I: 10, N: 24, G: 24 }[g]!
  }
  c.save()
  c.translate(2, 4)
  P(p, ink, milk, 9)
  P(p, ink, ink, 6)
  c.restore()
  c.save()
  c.translate(1, 2)
  P(p, red, ink, 4.3)
  c.restore()
  P(p, sun, ink, 2.5)
  c.clip(p)
  F('M0 1L240 -1L240 5L0 8Z', milk)
  F('M0 25L240 18V30H0Z', '#ff9730')
  c.restore()
}
function ribbon() {
  c.save()
  c.translate(482, 0)
  F('M0 0H268V31L-10 36Z')
  P('M5 -3H133L121 29L-6 33Z', sun, ink, 2)
  words(`BLOCK ${Math.min(page + 1, settings.blocks)}/${settings.blocks}`, 61, 22, 18, ink, 108, 'center')
  words(`${points} PTS`, 197, 22, 20, milk, 120, 'center')
  c.restore()
}
function balloon() {
  c.save()
  c.translate(586, root.querySelector<HTMLElement>('.focus-hint')!.hidden ? 189 : 140)
  c.rotate(-0.042)
  let body =
    'M-121 -30Q-71 -43 43 -39Q134 -38 142 -10Q161 35 54 39Q-97 46 -132 19Q-151 6 -141 -14L-181 -36L-111 -33Z'
  c.save()
  c.translate(4, 6)
  F(body)
  c.restore()
  P(body, '#fffcef', ink, 3.5)
  let line = lines[page]!,
    start = miss ? 'TRY ' + (line[index] === ' ' ? 'SPACE' : line[index]!.toUpperCase()) : 'TYPE TO SWING'
  words(start, 2, -10, 14, miss ? '#b20e34' : '#a31733', 189, 'center')
  c.font = `italic 900 25px 'Helvetica Neue',Arial,sans-serif`
  c.textAlign = 'left'
  let w = c.measureText(line).width,
    k = Math.min(1, 249 / w)
  c.scale(k, 1)
  c.translate(-w / 2, 0)
  let prefix = line.slice(0, index),
    char = line[index]!,
    x = c.measureText(prefix).width,
    wide = c.measureText(char).width
  c.fillStyle = miss ? '#ff9aa2' : sun
  c.fillRect(x - 1, -3, wide + 3, 27)
  c.fillStyle = ink
  c.fillText(line, 0, 18)
  c.fillStyle = '#08757e'
  c.fillText(prefix, 0, 18)
  L(`M${x} 24h${wide + 1}`, miss ? '#b20624' : ink, 2.2)
  c.restore()
}
function web(x: number, y: number, u: number, v: number, loose = false) {
  let d = Math.hypot(u - x, v - y)
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(v - y, u - x))
  let edge = loose ? 6 : 9
  let p = `M0 0Q${d * 0.6} ${edge} ${d} 0Q${d * 0.6} ${-edge} 0 0`
  P(p, 'white', ink, 2)
  L(`M0 0L${d} 0`, ink, 1.1)
  for (let i = 1; i <= 7; i++) {
    let z = i / 8,
      k = -Math.sin(z * Math.PI) * edge * 0.53,
      b = d * z
    L(`M${b} ${k}q-8 ${-k * 0.7} 0 ${-k}q-8 ${-k * 0.4} 0 ${-k}`, ink, 1)
  }
  c.restore()
}
function result() {
  c.save()
  c.translate(531, 126)
  c.rotate(-0.045)
  F('M-132 -63L198 -63L182 82L-158 81Z')
  P('M-138 -72L191 -72L173 70L-163 71Z', sun, ink, 3)
  F('M-138 -66L184 -66L179 -35L-145 -35Z')
  words('ACROSS TOWN', 16, -42, 24, milk, 274, 'center')
  words(`${points} PTS`, 14, 9, 48, ink, 272, 'center')
  words(`${settings.blocks} swings   /   +${bonus} speed`, 11, 35, 19, ink, 266, 'center')
  words(`${clean} of ${hits} right first try`, 9, 57, 16, ink, 257, 'center', false)
  c.restore()
}
const ease = (t: number) => {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}
function paint(now = performance.now()) {
  use(view)
  let reduced = quiet.matches,
    fire = swing !== null && !reduced ? (now - swing) / 1130 : 2,
    throb = pulse !== null && !reduced ? (now - pulse) / 230 : 2,
    flying = fire < 1,
    beat = throb < 1 ? Math.sin(Math.PI * throb) : 0
  let t = fire
  if (!flying) {
    swing = back = null
  }
  if (!beat && throb >= 1) pulse = null
  let handX = 335 + beat * (miss ? -5 : 4),
    handY = 113 - beat * 2,
    angle = 0,
    size = 1,
    ax = 602,
    ay = 65
  if (flying && back) {
    let r = Math.sin(Math.PI * ease((t - 0.06) / 0.8)),
      slide = ease((t - 0.19) / 0.75)
    let travel = slide * 750
    c.drawImage(back[0]!, 0, 0, 750, 260)
    c.save()
    c.beginPath()
    c.moveTo(820 - 890 * slide, 0)
    c.lineTo(820, 0)
    c.lineTo(820, 260)
    c.lineTo(750 - 890 * slide, 260)
    c.clip()
    c.drawImage(front[0]!, 0, 0, 750, 260)
    c.restore()
    for (let i = 1; i < 3; i++) {
      let x = i === 1 ? travel : ease((t - 0.1) / 0.78) * 750,
        y = i === 2 ? -74 * r : 0
      c.drawImage(back[i]!, -x, y, 750.5, back[i]!.height / 2)
      c.drawImage(front[i]!, 750 - x, 0, 750, front[i]!.height / 2)
      if (i === 2) {
        ax -= x
        ay += y
      }
    }
    let lift = ease(t / 0.18),
      drop = ease((t - 0.18) / 0.2),
      release = ease((t - 0.38) / 0.25),
      settle = ease((t - 0.63) / 0.37)
    handX = 335 + 230 * ease((t - 0.03) / 0.6) - 230 * settle
    handY = 113 - 39 * lift + 32 * drop - 9 * release + 16 * settle
    angle = -0.94 * ease((t - 0.04) / 0.36) + 1.07 * ease((t - 0.4) / 0.34) - 0.13 * ease((t - 0.74) / 0.26)
    size = 1 - 0.57 * ease(t / 0.35) + 0.57 * ease((t - 0.54) / 0.46)
    if (t > 0.17 && t < 0.85) {
      c.save()
      c.globalAlpha = r * 0.85
      for (let i = 0; i < 21; i++) {
        let x = ((i * 391 + t * 1950) % 950) - 180
        F(`M${x} ${i * 13}l${80 + (i % 4) * 51} -6l-190 9Z`, i % 3 ? milk : ink)
      }
      c.restore()
    }
  } else for (let plate of front) c.drawImage(plate, 0, 0, 750, plate.height / 2)
  if (!flying || t > 0.8) {
    let p = flying ? ease((t - 0.8) / 0.2) : 1
    web(handX + (138 - 335) * size, handY - 42 * size, 158 + 48 * p, -15, true)
  }
  c.save()
  c.translate(handX, handY)
  c.rotate(angle)
  c.scale(size, size)
  c.drawImage(hero, -335, -113, 390, 260)
  c.restore()
  if (flying) {
    if (t < 0.47) {
      web(handX, handY, ax, ay)
      burst(ax, ay, 25, 21, sun)
    }
    if (t > 0.16 && t < 0.78) {
      c.save()
      let s = Math.min(1, (t - 0.16) * 11, (0.78 - t) * 8)
      c.translate(210 - 100 * t, 110 + 47 * t)
      c.rotate(-0.18)
      c.scale(s, s)
      burst(0, 0, 109, 48, sun, 11)
      c.font = "italic 1000 39px 'Arial Black',Arial,sans-serif"
      c.textAlign = 'center'
      c.lineWidth = 5
      c.strokeStyle = ink
      c.strokeText('ZIIIP', 0, 12)
      c.fillStyle = red
      c.fillText('ZIIIP', 0, 12)
      F('M-56 27H66L60 52H-62Z')
      words(`+${earned} SPEED`, 1, 45, 17, milk, 104, 'center')
      c.restore()
    }
  } else if (!done) {
    let amount = 0.175 + (0.825 * index) / lines[page]!.length,
      tipX = handX + (602 - handX) * amount,
      tipY = handY + (65 - handY) * amount
    c.save()
    c.setLineDash([4, 7])
    L(`M${tipX} ${tipY}L602 65`, ink, 2)
    c.restore()
    E(602, 65, 18, 18, '#150f27b8', milk, 2)
    E(602, 65, 12, 12, sun, ink, 2)
    E(602, 65, 6, 6, red, ink, 1.9)
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(602, 65)
      c.rotate((i * Math.PI) / 2)
      L('M16 0H24', ink, 5)
      L('M16 0H24', milk, 2.9)
      c.restore()
    }
    web(handX, handY, tipX, tipY)
    burst(tipX, tipY, 11 + beat * 5, 9 + beat * 4, miss ? '#ff364f' : milk, 8)
    E(tipX, tipY, 3, 3, miss ? red : sun)
  }
  logo()
  ribbon()
  if (!flying) {
    if (!done) balloon()
    else result()
  }
  if (flying || beat || throb === 0) {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(paint)
  }
}
function update() {
  deck.show(done ? 'across town' : lines[page]!, done ? 'across town'.length : index, combo, hits, tries)
  paint()
}
function focus(active: boolean) {
  if (startedAt !== null && !done) {
    const now = performance.now()
    if (!active) heldAt ??= now
    else if (heldAt !== null) {
      startedAt += now - heldAt
      heldAt = null
    }
  }
  paint()
}
function finishBlock(elapsed: number) {
  // The first character starts the clock; only the remaining intervals contribute to WPM.
  earned = Math.min(100, Math.round(((index - 1) * 12000) / Math.max(1, elapsed)))
  bonus += earned
  points += 100 + earned
  startedAt = heldAt = null
  index = 0
  page++
  done = page === settings.blocks
  back = front
  front = city(page, settings.edition === 'night')
  swing = performance.now()
  pulse = null
  if (done) {
    restart.textContent = 'Play again'
    root.classList.add('arrived')
    const message = `${points} points, including ${bonus} for speed. ${clean} of ${hits} right on the first try.`
    root.querySelector('.how-to')!.textContent = message
    root.querySelector('.guidance')!.textContent = message
  }
}
function onKey(ch: string) {
  if (done) return
  const now = performance.now()
  startedAt ??= now
  const line = lines[page]!,
    right = ch === line[index]
  deck.feedback(ch, right)
  tries++
  pulse = now
  if (right) {
    if (!miss) {
      clean++
      points += 10
    }
    miss = false
    hits++
    combo++
    index++
    if (index === line.length) {
      deck.payoff()
      finishBlock(now - startedAt)
    }
  } else {
    combo = 0
    miss = true
  }
  update()
}
function start() {
  cancelAnimationFrame(raf)
  pulse = swing = back = null
  page = index = points = hits = tries = combo = clean = bonus = 0
  startedAt = heldAt = null
  miss = done = false
  front = city(0, settings.edition === 'night')
  root.classList.remove('arrived')
  restart.textContent = 'Restart'
  deck = mountDeck(root, {
    name: 'Web Swing',
    reference: 'Stage 6: Speed',
    howTo: 'Type or tap the lit key. End with a period to swing. Speed adds points only.',
    tint: '#1b2148',
    content: screenArt,
    onFocus: focus,
    onKey,
    sound: 'web-swing',
  })
  update()
}
const buttons = document.querySelectorAll<HTMLButtonElement>('#webcomic [data-setting]')
function markSettings() {
  for (const button of buttons) {
    const current = button.dataset.setting === 'blocks' ? settings.blocks : settings.edition
    button.setAttribute('aria-pressed', String(String(current) === button.value))
  }
}
function resume() {
  root.querySelector<HTMLElement>('.screen')!.focus({ preventScroll: true })
}
for (const button of buttons)
  button.onclick = () => {
    if (button.dataset.setting === 'blocks') {
      const blocks = Number(button.value)
      if (blocks !== settings.blocks) {
        settings.blocks = blocks
        start()
      }
    } else if (settings.edition !== button.value) {
      settings.edition = button.value
      front = city(page, settings.edition === 'night')
      swing = null
      paint()
    }
    markSettings()
    resume()
  }
restart.onclick = () => {
  start()
  resume()
}
markSettings()
start()
