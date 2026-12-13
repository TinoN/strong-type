import { mountDeck, inRound } from '../deck'
import type { SceneCue } from '../sound/cues'
import './style.css'

type ElementIndex = 0 | 1 | 2 | 3
type Point = [number, number]
type Form = {
  id: string
  name: string
  row: string
  face: Point
  tint: string
  pale: string
  bright: string
  dark: string
  palm: Point
  seals: [Point, Point, Point, Point]
  basic: [string, ...string[]]
  marks: string
}
type Page = { i: ElementIndex; slot: number; text: string; offset: number; size: number }
type Frame = Page & { page: number; pos: number; solved: number; miss: boolean; done: boolean }
type Strike = { at: number; page: number; i: ElementIndex; index: number; dest: Point }
const root = document.getElementById('fourgame')!,
  host = root.querySelector<HTMLElement>('.mount')!
const art = Array.from(root.querySelectorAll<HTMLImageElement>('.originals img'))
const teachers = Array.from(root.querySelectorAll<HTMLButtonElement>('.teacher')),
  courses = Array.from(root.querySelectorAll<HTMLButtonElement>('.course'))
const again = root.querySelector<HTMLButtonElement>('.again')!,
  view = document.createElement('canvas')
view.width = 1500
view.height = 520
view.setAttribute('aria-hidden', 'true')
const c = view.getContext('2d')!,
  tau = 2 * Math.PI
c.scale(2, 2)
c.lineJoin = 'round'
c.lineCap = 'round'
const forms: [Form, Form, Form, Form] = [
  {
    id: 'water',
    name: 'Water',
    row: 'Top row',
    face: [350, 129],
    tint: '#075f86',
    pale: '#83e6f8',
    bright: '#fffdec',
    dark: '#123341',
    palm: [395, 112],
    seals: [
      [463, 161],
      [541, 133],
      [615, 85],
      [698, 65],
    ],
    basic: ['pour', 'wet', 'yiq'],
    marks: '[]\\',
  },
  {
    id: 'earth',
    name: 'Earth',
    row: 'Home row',
    face: [267, 105],
    tint: '#515e2b',
    pale: '#edbd67',
    bright: '#ffedb5',
    dark: '#243427',
    palm: [334, 87],
    seals: [
      [423, 151],
      [510, 118],
      [594, 88],
      [686, 57],
    ],
    basic: ['dash', 'flg', 'jk'],
    marks: ";'",
  },
  {
    id: 'fire',
    name: 'Fire',
    row: 'Bottom row',
    face: [335, 159],
    tint: '#922e1b',
    pale: '#ff9339',
    bright: '#fff092',
    dark: '#44282d',
    palm: [396, 143],
    seals: [
      [460, 144],
      [541, 125],
      [620, 94],
      [700, 64],
    ],
    basic: ['vbnm', 'cxz'],
    marks: ',./',
  },
  {
    id: 'air',
    name: 'Air',
    row: 'Number row',
    face: [273, 167],
    tint: '#2a716d',
    pale: '#cef0e3',
    bright: '#fffadb',
    dark: '#223d42',
    palm: [373, 187],
    seals: [
      [433, 163],
      [513, 120],
      [590, 83],
      [682, 108],
    ],
    basic: ['2749', '180', '356'],
    marks: '`-=',
  },
]
const cream = '#fff3cd',
  gold = '#f5c96f',
  ink = '#201c16'
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
function path(d: string, fill: string | null, stroke?: string, width = 1) {
  let p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke(p)
  }
}
function disc(x: number, y: number, r: number, fill: string | null, stroke?: string, w = 1) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.lineWidth = w
    c.strokeStyle = stroke
    c.stroke()
  }
}
function arc(x: number, y: number, r: number, start: number, end: number, stroke: string, width: number) {
  c.beginPath()
  c.arc(x, y, r, start, end)
  c.lineWidth = width
  c.strokeStyle = stroke
  c.stroke()
}
function label(
  value: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'center',
) {
  c.font = font
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(value, x, y)
}
const cut = (t: number) => Math.max(0, Math.min(1, t)),
  ease = (t: number) => 1 - (1 - t) ** 3
const serif = 'Georgia, "Times New Roman", serif',
  sans = '-apple-system, BlinkMacSystemFont, Arial, sans-serif'
function star(x: number, y: number, r: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  path('M0 -1.3Q.15 -.12 1 0Q.15 .12 0 1.3Q-.15 .12 -1 0Q-.15 -.12 0 -1.3Z', color)
  c.restore()
}
function sigil(i: ElementIndex, x: number, y: number, r: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(r / 16, r / 16)
  if (i === 0) {
    path(
      'M-15 4 Q-8 7 -4 -2 C2 -15 13 -12 14 -4 Q10 -8 6 -5 C1 -1 7 5 10 0 Q12 6 6 8 C0 10 -4 4 -1 0 Q-7 10 -15 4Z',
      color,
    )
    path('M-10 9Q-5 7 1 10Q7 13 13 7Q6 16 -2 12Q-6 10 -10 9Z', color)
    disc(-7, -7, 1.9, color)
  }
  if (i === 1) {
    path('M-16 10L-9 -4L-6 0L0 -13L8 1L11 -3L16 10L-1 10L-7 6L-10 10Z', color)
    path('M-4 3L0 -6L4 3L0 0Z', forms[1].tint)
    path('M-7 13H10', null, color, 1.8)
  }
  if (i === 2) {
    path(
      'M-2 14C-13 12 -14 4 -10 -3Q-10 2 -7 2C-10 -5 2 -9 -2 -16Q11 -9 6 2Q10 0 10 -4C16 4 12 12 2 14C6 9 5 5 0 1Q1 4 -2 7Q-5 10 -2 14Z',
      color,
    )
  }
  if (i === 3) {
    path('M-14 -3H4C15 -3 10 -15 4 -9M-10 2H10C13 2 14 0 14 -2M-15 6H3C11 7 5 16 0 11', null, color, 2.8)
  }
  c.restore()
}
function portrait(i: ElementIndex) {
  let target = teachers[i]!.querySelector('canvas')!,
    ctx = target.getContext('2d')!,
    a = art[i]!
  if (!a.naturalWidth) return
  let [x, y] = forms[i].face
  ctx.drawImage(a, x - 159, Math.max(0, y - 107), 314, 232, 0, 0, 200, 148)
}
let prefs = { firstElement: 'water', roundKeys: 16 },
  tour: ElementIndex[] = [],
  pages: Page[] = [],
  page = 0,
  pos = 0,
  solved = 0,
  first = 0,
  attempts = 0,
  streak = 0,
  miss = false,
  focused = false,
  done = false,
  points = 0,
  bonus = 0,
  spent = 0,
  began: number | null = null
let effects: Strike[] = [],
  change: { at: number; previous: Frame } | null = null,
  missAt = -1e5,
  anim = 0
// Each page fits up to four seals. A teacher earns a crest only after its last page.
function plan() {
  const start = forms.findIndex((f) => f.id === prefs.firstElement)
  tour = [0, 1, 2, 3].map((k) => ((start + k) % 4) as ElementIndex)
  pages = []
  tour.forEach((i, slot) => {
    const f = forms[i],
      phrases = prefs.roundKeys === 16 ? [f.basic[0]] : f.basic.slice()
    if (prefs.roundKeys === 47) phrases.push(f.marks)
    const size = phrases.join('').length
    let offset = 0
    phrases.forEach((text) => {
      pages.push({ i, slot, text, offset, size })
      offset += text.length
    })
  })
}
function state(): Frame {
  return { ...pages[Math.min(page, pages.length - 1)]!, page, pos, solved, miss, done }
}
function makeSeal(letter: string, center: Point, mode: string, f: Form, nudge: number) {
  let [x, y] = center,
    active = mode === 'next' || mode === 'miss',
    r = active ? 30 : 20
  c.save()
  c.translate(x + nudge, y)
  if (mode === 'past') {
    disc(0, 1, 10, '#321b15b8', cream, 1.3)
    path('M-5 0L-1 4L6 -4', null, gold, 2.8)
    c.restore()
    return
  }
  c.shadowColor = '#13141288'
  c.shadowOffsetY = 5
  c.shadowBlur = 6
  disc(0, 0, r + 1, ink, '#51341e', 2)
  c.shadowColor = 'transparent'
  if (active) {
    disc(0, 0, r, mode === 'miss' ? '#bc3e29' : f.tint, cream, 2.3)
    disc(0, 0, r - 4, mode === 'miss' ? '#ffe1c0' : '#fff2c7', '#a37336', 1.4)
    disc(0, 0, r - 6, null, mode === 'miss' ? '#be4437' : '#d5ac5f', 1)
    for (let k = 0; k < 4; k++) {
      c.save()
      c.rotate((k * tau) / 4)
      path('M0 -39L5 -32L0 -27L-5 -32Z', gold, ink, 1.25)
      c.restore()
    }
  } else {
    disc(0, 0, r, '#172930ed', '#ffe8af', 1.7)
    disc(0, 0, r - 3, null, '#cfb875a0', 0.8)
  }
  const size = active ? 35 : 23
  c.font = `bold ${size}px ${serif}`
  c.textBaseline = 'alphabetic'
  c.textAlign = 'center'
  const metrics = c.measureText(letter)
  c.fillStyle = active ? (mode === 'miss' ? '#9d291d' : ink) : cream
  c.fillText(letter, 0, (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2)
  c.restore()
}
function centers(s: Page): Point[] {
  const a = forms[s.i].seals
  return s.text.length === 4
    ? a
    : s.text.length === 3
      ? [a[0], [(a[1][0] + a[2][0]) / 2, (a[1][1] + a[2][1]) / 2], a[3]]
      : [a[1], a[2]]
}
function targets(s: Frame, t: number) {
  const coords = centers(s),
    f = forms[s.i]
  c.save()
  for (let k = 1; k < coords.length; k++) {
    let [x, y] = coords[k - 1]!,
      [u, v] = coords[k]!,
      d = `M${x} ${y} Q${(x + u) / 2} ${(y + v) / 2 + 9} ${u} ${v}`
    path(d, null, '#233239ba', 4)
    path(d, null, k <= s.pos ? gold : cream, 1.7)
    c.save()
    c.translate((x + u) / 2, (y + v) / 2 + 4.5)
    c.rotate(Math.PI / 4)
    path('M-3 -3H3V3H-3Z', gold, ink, 1)
    c.restore()
  }
  coords.forEach((xy, k) => {
    let mode = k < s.pos ? 'past' : k > s.pos ? 'nextup' : s.miss ? 'miss' : 'next'
    let dx = 0
    if (mode === 'miss' && t - missAt < 275)
      dx = Math.sin((t - missAt) * 0.079) * 5 * (1 - cut((t - missAt) / 275))
    makeSeal(s.text[k]!, xy, mode, f, dx)
  })
  c.restore()
}
function brush(y: number) {
  let grad = c.createLinearGradient(0, y - 32, 0, y + 34)
  grad.addColorStop(0, '#10171800')
  grad.addColorStop(0.53, '#111817a6')
  grad.addColorStop(1, '#0b181af5')
  c.fillStyle = grad
  c.fillRect(0, y - 32, 750, 100)
  c.save()
  c.translate(0, y)
  path('M0 -3L139 -3L74 0L303 -1L285 1L561 0L524 2L657 -1L625 -2L750 -5V70H0Z', '#101c1ceb')
  path('M0 -5L217 -6L43 -4L6 -2ZM622 -4L750 -8L750 -6Z', '#111919cc')
  path('M0 1L213 0L5 3ZM481 2L750 -1L750 1Z', '#d8b369c0')
  c.restore()
}
function hud(s: Frame) {
  const f = forms[s.i]
  brush(213)
  c.save()
  const compact = root.clientWidth < 535
  label(f.name, 18, 238, `bold ${compact ? 32 : 26}px ${serif}`, cream, 'left')
  if (!compact) {
    let off = 32 + c.measureText(f.name).width
    path(`M${off - 4} 236l4 -4l4 4l-4 4z`, gold)
    label(f.row, off + 14, 238, `600 15px ${sans}`, '#eed9ac', 'left')
  }
  let msg = !focused
    ? s.solved || s.miss
      ? 'Click to resume'
      : 'Click to type'
    : s.miss
      ? `Try ${s.text[s.pos]} again`
      : s.solved === 0
        ? 'Type the lit key'
        : `${s.solved} / ${prefs.roundKeys} seals`
  label(
    msg,
    compact ? 329 : 366,
    238,
    `${s.miss ? 'bold' : '600'} ${compact ? 24 : 16}px ${sans}`,
    s.miss ? '#ffbaa0' : cream,
  )
  tour.forEach((i, n) => {
    let x = 583 + n * 43,
      y = 236,
      r = n === s.slot ? 18 : 15,
      selected = s.slot === n,
      stamped = n < s.slot
    if (n > 0) path(`M${x - 29} 236H${x - 15}`, null, stamped || selected ? gold : '#9d987a', 1.7)
    disc(
      x,
      y,
      r,
      stamped ? forms[i].tint : selected ? f.tint : '#273230',
      stamped || selected ? gold : '#928f76',
      selected ? 2 : 1.15,
    )
    if (selected) {
      let ratio = (s.offset + s.pos) / s.size
      arc(x, y, r - 3, -tau / 4, -tau / 4 + tau * ratio, cream, 2)
      star(x, y - r, 3.3, cream)
    }
    sigil(i, x, y, selected ? 12 : 10.5, stamped ? gold : selected ? cream : '#c5c3a9')
    if (stamped) {
      disc(x + 11, y - 10, 6, gold, ink, 1)
      path(`M${x + 8} ${y - 10}l2 2l4 -4`, null, ink, 1.5)
    }
  })
  c.restore()
}
function scene(s: Frame, t: number) {
  const image = art[s.i]!,
    hit = effects.filter((b) => b.page === s.page).at(-1),
    p = hit ? cut((t - hit.at) / 350) : 1
  let pulse = Math.sin(p * Math.PI) * (1 - p),
    size = 1 + 0.026 * pulse
  if (hit && s.i === 1) size += 0.012 * pulse
  c.save()
  c.fillStyle = forms[s.i].dark
  c.fillRect(0, 0, 750, 260)
  const shake = s.i === 1 ? Math.sin(p * 35) * 5 * pulse : 0
  c.translate(258 - 258 * size, 128 - 128 * size + shake)
  c.scale(size, size)
  if (image.naturalWidth) c.drawImage(image, 0, 0, 750, 260)
  c.restore()
}
function splinter(i: ElementIndex, u: number, x: number, y: number, r: number, ang: number) {
  const f = forms[i]
  c.save()
  c.translate(x, y)
  c.rotate(ang)
  c.scale(r, r)
  if (i === 0) {
    path('M-1.7 0Q.3 -.87 .8 -.33Q1.44 .5 .18 .53Z', '#65d8ee', '#165c89', 0.14)
    path('M-.6 -.1Q.3 -.55 .67 -.18L.51 .13Z', '#fffef0')
  }
  if (i === 1) {
    path('M-1 -.27L-.27 -.92L.68 -.74L1 .24L.19 .79L-.72 .54Z', '#795037', '#412d20', 0.12)
    path('M-1 -.27L-.27 -.92L.68 -.74L.26 -.23Z', '#f9c770')
    path('M1 .24L.19 .79L.26 -.23L.68 -.74Z', '#b68142')
  }
  if (i === 2) {
    path(
      'M-1.7 .13Q-.6 -.08 .19 -.76L.16 -.43Q1.3 -.89 .85 .12Q.57 .7 -.31 .39L-.2 .67Z',
      '#ff6222',
      '#b73418',
      0.09,
    )
    path('M-1 .2Q1 -.57 .61 .09Q.34 .43 -1 .2', '#ffed77')
  }
  if (i === 3) {
    path(
      'M-1.5 0L-.51 -.22L-.66 -.88L.18 -.46L.52 -1L.77 -.29L1.14 0L.28 .33L.21 .77L-.57 .3L-.93 .49L-.57 .08Z',
      u % 2 ? '#c74316' : '#ed9227',
      '#743220',
      0.09,
    )
    path('M-1.5 0L.71 -.03', null, '#773622', 0.11)
  }
  c.restore()
}
function blast(b: Strike, t: number) {
  const q = cut((t - b.at) / 560),
    f = forms[b.i],
    [x, y] = b.dest,
    [ox, oy] = f.palm
  const dx = x - ox,
    dy = y - oy
  let tip = ease(cut(q * 4.1)),
    tail = ease(cut((q - 0.08) * 2.15))
  const bend = ([28, 34, -24, -31] as const)[b.i]
  const px = (u: number) => ox + dx * u,
    py = (u: number) => oy + dy * u + Math.sin(u * Math.PI) * bend
  if (q < 0.53) {
    c.save()
    c.globalAlpha = 1 - cut((q - 0.31) * 4.7)
    if (b.i !== 1) {
      for (let layer = 0; layer < 3; layer++) {
        let d = '',
          lower = []
        for (let j = 0; j <= 24; j++) {
          let v = j / 24,
            u = tail + (tip - tail) * v
          let w = Math.sin(Math.PI * v) ** 0.65 * (b.i === 3 ? 11 : 15) * (1 - layer * 0.34) + 0.5
          let yy = py(u) + Math.sin(u * 10 + q * 22) * (b.i === 0 ? 4 : 2) - layer * 2
          d += (j ? 'L' : 'M') + px(u) + ' ' + (yy - w)
          lower.unshift(`L${px(u)} ${yy + w}`)
        }
        path(d + lower.join('') + 'Z', [f.tint, f.pale, f.bright][layer]!)
      }
      for (let i = 0; i < 5; i++) {
        let v = tip - ((tip - tail) * i) / 6
        splinter(b.i, i, px(v), py(v) + (i % 2 ? -1 : 1) * (i + 3) * 4, 7 - i * 0.38, -0.5 + v * 0.35)
      }
    } else
      for (let i = 0; i < 4; i++) {
        let v = tip - ((tip - tail) * i) / 5,
          xx = px(v),
          yy = py(v) + 5 * Math.sin(i * 6 + q * 19)
        path(`M${xx - 42} ${yy + 33}L${xx - 5} ${yy - 8}L${xx + 15} ${yy + 9}Z`, '#f8d997aa')
        splinter(1, i, xx, yy, 19 - i * 2, v + i * 0.7)
      }
    c.restore()
  }
  if (q < 0.113) return
  const u = (q - 0.113) / 0.887
  c.save()
  c.globalAlpha = 1 - cut((u - 0.42) * 1.72)
  const radius = 13 + ease(u) * 41
  arc(x, y, radius, u * 3, u * 3 + 4.8, cream, (1 - u) * 4.2)
  arc(x, y, radius * 0.85, 1 - u * 4, 3.8 - u * 4, f.pale, (1 - u) * 7)
  for (let k = 0; k < 13; k++) {
    let a = k * 2.4 + (b.index + 1) * 0.6,
      d = 10 + (28 + (k % 5) * 8) * ease(u),
      xx = x + Math.cos(a) * d,
      yy = y + Math.sin(a) * d * 0.82 + u * u * 24
    if (k % 3 === 0) star(xx, yy, (1 - u) * 9, cream)
    else splinter(b.i, k, xx, yy, (1 - u * 0.6) * (4 + (k % 4)), a + u * (b.i === 0 ? 0.3 : 2.8))
  }
  if (u < 0.34) star(x, y, 24 * (1 - u / 0.34), '#fffdf0')
  c.restore()
}
function victory() {
  c.save()
  c.fillStyle = '#1c2626'
  c.fillRect(0, 0, 750, 260)
  tour.forEach((i, k) => {
    let a = art[i]!,
      L = 187.5 * k,
      R = L + 187.5
    c.save()
    path(
      `M${k ? L + 15 : 0} -1L${k === 3 ? 751 : R + 21} -1L${k === 3 ? 751 : R - 35} 211L${k ? L - 38 : -1} 211Z`,
      forms[i].tint,
    )
    const p = new Path2D(
      `M${k ? L + 19 : 0} -1L${k === 3 ? 751 : R + 18} -1L${k === 3 ? 751 : R - 38} 211L${k ? L - 37 : -1} 211Z`,
    )
    c.clip(p)
    let [x, y] = forms[i].face
    if (a.naturalWidth) c.drawImage(a, x - 200, Math.max(0, y - 114), 394, 275, L - 40, 0, 270, 188)
    c.restore()
    if (k) path(`M${L + 19} -1L${L - 31} 185`, null, gold, 3)
  })
  brush(157)
  c.fillStyle = '#101c1c'
  c.fillRect(0, 190, 750, 70)
  tour.forEach((i, k) => {
    let x = 186 * k + 90
    disc(x, 150, 20, forms[i].tint, gold, 2)
    sigil(i, x, 150, 14, cream)
  })
  label('All four elements mastered', 375, 197, 'bold 29px ' + serif, cream)
  label(
    `${points} points   ·   ${first}/${prefs.roundKeys} first try   ·   +${bonus} for speed`,
    375,
    233,
    `600 ${root.clientWidth < 535 ? 24 : 19}px ` + sans,
    gold,
  )
  c.restore()
}
function renderState(s: Frame, t: number) {
  if (s.done) {
    victory()
    return
  }
  scene(s, t)
  for (const b of effects) if (b.page === s.page) blast(b, t)
  targets(s, t)
  hud(s)
}
function paint(t = performance.now()) {
  if (reduce.matches) {
    effects = []
    change = null
    missAt = -1e5
  }
  if (!pages.length) return
  cancelAnimationFrame(anim)
  anim = 0
  effects = effects.filter((x) => t - x.at < 560)
  const s = state()
  if (change && t - change.at > 423) change = null
  if (change) {
    let u = cut((t - change.at - 152) / 270)
    renderState(change.previous, t)
    let X = -180 + ease(u) * 1110
    let edge = `M${X + 70} 0L${X + 3} 87L${X + 32} 72L${X - 33} 148L${X - 10} 145L${X - 110} 260`
    c.save()
    c.clip(new Path2D(edge + 'H-300V0Z'))
    renderState(s, t)
    c.restore()
    path(edge, null, gold, 4)
  } else renderState(s, t)
  if (effects.length || change || t - missAt < 280) anim = requestAnimationFrame(paint)
}
function pauseClock() {
  if (began !== null) {
    spent += Math.max(0, performance.now() - began)
    began = null
  }
}
function onFocus(active: boolean) {
  focused = active
  if (!active) pauseClock()
  else if (attempts && !done && began === null) began = performance.now()
  paint()
}
function update() {
  const current = pages[Math.min(page, pages.length - 1)]!
  deck.show(done ? '' : current.text, pos, streak, solved, attempts)
  if (done) {
    host.querySelector('.prompt b')!.textContent = inRound() ? '' : 'Play again'
    screen.setAttribute(
      'aria-description',
      `All four elements mastered. ${points} points. ${first} of ${prefs.roundKeys} first try. ${bonus} speed bonus.${inRound() ? '' : ' Press Enter for another round.'}`,
    )
    host.querySelector('.guidance')!.textContent = screen.getAttribute('aria-description')
    again.querySelector('span')!.textContent = 'Play again'
  } else
    screen.setAttribute(
      'aria-description',
      `${forms[current.i].name}, ${forms[current.i].row}. ${miss ? 'Try again. ' : ''}Type ${current.text[pos]}. ${solved} of ${prefs.roundKeys} seals.`,
    )
  paint()
}
function pressKey(key: string) {
  if (done) return
  const target = pages[page]!,
    correct = target.text[pos] === key,
    t = performance.now()
  if (began === null) began = t
  const move = !reduce.matches
  change = null
  attempts++
  deck.feedback(key, correct)
  if (!correct) {
    streak = 0
    miss = true
    missAt = move ? t : -1e5
    update()
    return
  }
  if (move) effects.push({ at: t, page, i: target.i, index: pos, dest: centers(target)[pos]! })
  if (!miss) first++
  solved++
  pos++
  streak++
  miss = false
  missAt = -1e5
  if (pos === target.text.length) {
    deck.payoff()
    const previous = state()
    page++
    pos = 0
    if (page === pages.length) {
      done = true
      pauseClock()
      bonus = Math.round(2 * solved * Math.min(1, ((solved - 1) * 600) / Math.max(1, spent)))
      points = 10 * solved + 5 * first + bonus
    }
    if (move && (done || target.i !== pages[page]!.i)) change = { at: t, previous }
  }
  update()
}
function start(focus = false) {
  plan()
  page = pos = solved = first = attempts = streak = spent = points = bonus = 0
  miss = done = false
  effects = []
  change = null
  began = null
  missAt = -1e5
  teachers.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === prefs.firstElement)))
  courses.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.len) === prefs.roundKeys)))
  again.querySelector('span')!.textContent = 'Restart'
  host.querySelector('.guidance')!.textContent = ''
  if (focus) screen.focus({ preventScroll: true })
  update()
}
const storageKey = 'strong-type:four-elements'
function choose(value: typeof prefs) {
  prefs = value
  start(true)
  try {
    localStorage.setItem(storageKey, JSON.stringify(prefs))
  } catch {
    /* Practice also works when browser storage is disabled. */
  }
}
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (saved && forms.some((f) => f.id === saved.firstElement) && [16, 36, 47].includes(saved.roundKeys)) {
      prefs = { firstElement: saved.firstElement, roundKeys: saved.roundKeys }
    }
  } catch {
    /* Keep the opening choices when settings are unavailable or malformed. */
  }
}
const deck = mountDeck(host, {
  name: 'Four Elements',
  reference: 'Stage 4',
  howTo: 'Click the scene and type the lit key or tap a key below.',
  tint: '#17333a',
  content: view,
  onKey: pressKey,
  onFocus,
  // Each element keeps its own material: water, stone, a dry fire crackle or wind.
  sound: () => `four-elements:${forms[pages[Math.min(page, pages.length - 1)]!.i].id}` as SceneCue,
})
const screen = host.querySelector<HTMLElement>('.screen')!
screen.addEventListener('click', () => {
  if (done) start(true)
  else screen.focus({ preventScroll: true })
})
screen.addEventListener('keydown', (event) => {
  if (done && event.key === 'Enter' && !event.repeat) {
    event.preventDefault()
    start(true)
  }
})
host.querySelector('.prompt')!.addEventListener('click', () => {
  if (done) start(true)
  else screen.focus({ preventScroll: true })
})

teachers.forEach((b, i) => {
  b.onclick = () => choose({ ...prefs, firstElement: forms[i]!.id })
})
courses.forEach((b) => {
  b.onclick = () => choose({ ...prefs, roundKeys: Number(b.dataset.len) })
})
again.onclick = () => start(true)
art.forEach((a, i) => {
  const show = () => {
    portrait(i as ElementIndex)
    paint()
  }
  a.addEventListener('load', show)
  if (a.complete) show()
})
if (!document.body.classList.contains('course')) restore()
start()
new ResizeObserver(() => paint()).observe(root)
reduce.addEventListener('change', () => paint())
window.addEventListener('blur', () => onFocus(false))
window.addEventListener('focus', () => onFocus(document.activeElement === screen))
