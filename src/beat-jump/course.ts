type Paint = string | CanvasGradient
type Frame = {
  route: string
  step: number
  attempts: number
  pts: number
  onBeats: number
  miss: boolean
  travel: number
  phase: number | null
  pop: number
  lastTick: number
  focused: boolean
  feedback: string
  feedbackAt: number
  endedAt: number | null
  time: number
  reduce: boolean
  tempoBpm: number
}
export function courseRenderer(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!
  g.scale(2, 2)
  const TAU = Math.PI * 2,
    clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x)),
    mix = (a: number, b: number, t: number) => a + (b - a) * t
  const ink = '#050b20',
    ice = '#9dffff',
    lime = '#b5ff0b',
    gold = '#ffe931',
    paper = '#fff'
  function rect(x: number, y: number, w: number, h: number, c: Paint) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function grad(y: number, y1: number, ...stops: string[]) {
    const l = g.createLinearGradient(0, y, 0, y1)
    stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c))
    return l
  }
  function polygon(color: Paint, x: number, y: number, ...pts: number[]) {
    g.beginPath()
    g.moveTo(x, y)
    for (let k = 0; k < pts.length; k += 2) g.lineTo(pts[k]!, pts[k + 1]!)
    g.closePath()
    g.fillStyle = color
    g.fill()
  }
  function line(c: Paint, w: number, x: number, y: number, ...p: number[]) {
    g.beginPath()
    g.moveTo(x, y)
    for (let k = 0; k < p.length; k += 2) g.lineTo(p[k]!, p[k + 1]!)
    g.lineWidth = w
    g.strokeStyle = c
    g.stroke()
  }
  function circle(x: number, y: number, r: number, c: Paint, stroke = 0, a = 0, b = TAU) {
    g.beginPath()
    g.arc(x, y, r, a, b)
    if (stroke) {
      g.strokeStyle = c
      g.lineWidth = stroke
      g.stroke()
    } else {
      g.fillStyle = c
      g.fill()
    }
  }
  function glow(x: number, y: number, r: number, c: string) {
    const fill = g.createRadialGradient(x, y, 0, x, y, r)
    fill.addColorStop(0, c)
    fill.addColorStop(1, 'transparent')
    g.save()
    g.globalCompositeOperation = 'lighter'
    rect(x - r, y - r, r * 2, r * 2, fill)
    g.restore()
  }
  function spark(x: number, y: number, r: number, c: Paint) {
    polygon(
      c,
      x,
      y - r,
      x + r * 0.24,
      y - r * 0.24,
      x + r,
      y,
      x + r * 0.24,
      y + r * 0.24,
      x,
      y + r,
      x - r * 0.24,
      y + r * 0.24,
      x - r,
      y,
      x - r * 0.24,
      y - r * 0.24,
    )
  }
  function diamond(x: number, y: number, w: number, c: Paint) {
    polygon(c, x - w, y, x, y - w, x + w, y, x, y + w)
  }
  const letters = {
    A: 'M0 18V3L3 0H11L14 3V18H9V13H5V18ZM5 5V9H9V5Z',
    B: 'M0 0H11L14 3V7L12 9L14 11V15L11 18H0ZM5 4V7H9V4ZM5 11V14H9V11Z',
    C: 'M14 0V5H5V13H14V18H3L0 15V3L3 0Z',
    D: 'M0 0H10L14 4V14L10 18H0ZM5 5V13H9V5Z',
    E: 'M0 0H14V4.5H5V7H12V11H5V13.5H14V18H0Z',
    F: 'M0 0H14V5H5V8H12V12.5H5V18H0Z',
    G: 'M3 0H14V5H5V13.5H9V11H7V7.5H14V18H3L0 15V3Z',
    H: 'M0 0H5V6.5H9V0H14V18H9V11.5H5V18H0Z',
    I: 'M1 0H13V4H9.5V14H13V18H1V14H4.5V4H1Z',
    J: 'M2 0H14V15L11 18H3L0 15V10H5V13H9V5H2Z',
    K: 'M0 0H5V7L9 0H14L9 9L14 18H8.5L5 11V18H0Z',
    L: 'M0 0H5V13H14V18H0Z',
    M: 'M0 18V0H4L7 5L10 0H14V18H9.5V9L7 13L4.5 9V18Z',
    N: 'M0 18V0H4.5L9.5 9V0H14V18H9.5L4.5 9V18Z',
    O: 'M0 3L3 0H11L14 3V15L11 18H3L0 15ZM5 5V13H9V5Z',
    P: 'M0 0H11L14 3V10L11 13H5V18H0ZM5 5V8.5H9V5Z',
    R: 'M0 0H11L14 3V9L11 12L14 18H8.5L6 12H5V18H0ZM5 4V8H9V4Z',
    S: 'M3 0H14V4.5H5V7H11L14 10V15L11 18H0V13.5H9V11H3L0 8V3Z',
    T: 'M0 0H14V5H9.5V18H4.5V5H0Z',
    U: 'M0 0H5V13H9V0H14V15L11 18H3L0 15Z',
    W: 'M0 0H4V10L7 6L10 10V0H14V15L11 18H8.5L7 15L5.5 18H3L0 15Z',
    Y: 'M0 0H5L7 6L9 0H14L9.5 11V18H4.5V11Z',
    // German letters: umlauts reuse the base glyph plus two dots above it.
    Ö: 'M0 3L3 0H11L14 3V15L11 18H3L0 15ZM5 5V13H9V5ZM4 -6H7V-3H4ZM7 -6H10V-3H7Z',
    Ä: 'M0 18V3L3 0H11L14 3V18H9V13H5V18ZM5 5V9H9V5ZM4 -6H7V-3H4ZM7 -6H10V-3H7Z',
    Ü: 'M0 0H5V13H9V0H14V15L11 18H3L0 15ZM4 -6H7V-3H4ZM7 -6H10V-3H7Z',
    'ß': 'M0 0H5V12L9 8V0H14V15L11 18H3L0 15Z',
    0: 'M0 3L3 0H11L14 3V15L11 18H3L0 15ZM5 4V14H9V4Z',
    1: 'M1 3L6 0H10V14H13V18H1V14H5V6L1 8Z',
    2: 'M0 0H11L14 3V9L11 12H5V14H14V18H0V10L3 7H9V4H0Z',
    3: 'M0 0H11L14 3V7L12 9L14 11V15L11 18H0V13.5H9V11H3V7H9V4.5H0Z',
    4: 'M0 0H5V8H8V0H13V8H14V12H13V18H8V12H0Z',
    5: 'M0 0H14V4H5V7H11L14 10V15L11 18H0V14H9V11H0Z',
    6: 'M3 0H14V4H5V7H11L14 10V15L11 18H3L0 15V3ZM5 11V14H9V11Z',
    7: 'M0 0H14V5L8 18H2L8 5H0Z',
    8: 'M0 3L3 0H11L14 3V7L12 9L14 11V15L11 18H3L0 15V11L2 9L0 7ZM5 4V7H9V4ZM5 11V14H9V11Z',
    9: 'M0 3L3 0H11L14 3V15L11 18H0V14H9V11H3L0 8ZM5 4V7H9V4Z',
    '/': 'M1 18L9 0H13L5 18Z',
    ';': 'M4 1H10V7H4ZM4 10H10V16L7 19H3L5 15H4Z',
    '+': 'M0 7H5V2H9V7H14V11H9V16H5V11H0Z',
    '!': 'M4 0H10L9 12H5ZM4 14H10V18H4Z',
  }
  const font: Record<string, Path2D> = {}
  for (const [k, d] of Object.entries(letters)) font[k] = new Path2D(d)
  function word(
    txt: string,
    x: number,
    y: number,
    h: number,
    top = '#fff',
    bottom = '#bfe3ff',
    align = 'center',
    sw = 3,
  ) {
    const s = h / 18,
      w = (txt.length * 17 - 3) * s
    g.save()
    g.translate(x - (align === 'center' ? w / 2 : align === 'right' ? w : 0), y)
    g.scale(s, s)
    g.lineJoin = 'round'
    const color = grad(0, 18, paper, top, top, bottom, bottom)
    for (let i = 0; i < txt.length; i++) {
      const shape = font[txt[i]!]
      if (shape) {
        g.save()
        g.translate(17 * i, 1.7)
        g.lineWidth = sw
        g.strokeStyle = ink
        g.stroke(shape)
        g.translate(0, -1.7)
        g.stroke(shape)
        g.fillStyle = color
        g.fill(shape, 'evenodd')
        g.restore()
      }
    }
    g.restore()
  }
  const W = 188,
    X = 146,
    floorY = 202
  const heights = [0, 0, 32, 0, 24, 48, 24, 0, 0, 32, 0, 32, 48, 24, 0, 24, 0]
  const groups = [1, 2, 1, 2, 1, 2, 2, 3, 1, 2, 2, 1, 2, 1, 3, 2]
  function base(i: number) {
    return floorY - (heights[i] || 0)
  }
  function arc(i: number) {
    return Math.min(80, (base(i) + base(i + 1)) / 2 - 102)
  }
  function midY(i: number) {
    return (base(i) + base(i + 1)) / 2 - 21 - arc(i)
  }
  function noise(i: number) {
    const a = Math.sin((i + 5.23) * 46.736) * 541.9
    return a - Math.floor(a)
  }
  function wheel(x: number, y: number, r: number, a: number, c: Paint) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.scale(r, r)
    g.beginPath()
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 4; j++) {
        const angle = (TAU * (i + [0, 0.07, 0.43, 0.5][j]!)) / 12,
          rr = [0.81, 1, 1, 0.81][j]!
        g.lineTo(Math.cos(angle) * rr, Math.sin(angle) * rr)
      }
    }
    g.closePath()
    g.moveTo(0.56, 0)
    g.arc(0, 0, 0.56, 0, TAU)
    g.fillStyle = c
    g.fill('evenodd')
    for (let i = 0; i < 3; i++) {
      g.rotate(Math.PI / 3)
      rect(-0.62, -0.055, 1.24, 0.11, c)
    }
    circle(0, 0, 0.21, c)
    g.restore()
  }
  function back(tr: number) {
    const state = clamp((tr - 2) / 12, 0, 1),
      h = 222 + state * 58,
      paint = (l: number, s = 100, a = 1) => `hsla(${h},${s}%,${l}%,${a})`
    rect(0, 0, 750, 260, grad(0, 213, paint(30), paint(46), paint(52), `hsl(${h - 22},100%,53%)`))
    let off = (tr * W * 0.22) % 636
    for (let t = -1; t < 3; t++) {
      let x = t * 636 - off
      const tiles: [number, number, number, number][] = [
        [0, -32, 120, 103],
        [0, 71, 72, 79],
        [72, 71, 48, 79],
        [0, 150, 120, 75],
        [120, -20, 64, 57],
        [184, -20, 108, 57],
        [120, 37, 172, 118],
        [120, 155, 68, 77],
        [188, 155, 104, 77],
        [292, -35, 88, 123],
        [292, 88, 88, 48],
        [292, 136, 88, 90],
        [380, -20, 153, 73],
        [380, 53, 67, 72],
        [447, 53, 86, 72],
        [380, 125, 153, 117],
        [533, -20, 103, 137],
        [533, 117, 103, 108],
      ]
      tiles.forEach(([a, y, w, b], i) => {
        let l = a + x
        if (l + w < 0 || l > 750) return
        rect(
          l + 2,
          y + 2,
          w - 4,
          b - 4,
          grad(y, y + b, paint(17, 100, 0.3 + noise(i) * 0.21), paint(27, 100, 0.11 + noise(i) * 0.18)),
        )
        if (w > 76 && b > 70) {
          rect(l + 9, y + 9, w - 18, b - 18, paint(24, 100, 0.2))
          rect(l + 8, y + 8, w - 16, 2, '#71d5ff15')
          rect(l + 8, y + 9, 2, b - 18, '#71d5ff12')
        }
      })
    }
    for (let k = 0; k < 5; k++) {
      let x = 58 + 321 * k - ((tr * W * 0.34) % 642)
      wheel(x, k % 2 ? 151 : 110, k % 2 ? 48 : 34, k * 0.3 - tr * 0.27, '#00115640')
    }
    for (let i = 0; i < 52; i++) {
      const x = ((noise(i) * 850 - tr * W * 0.27 + 1700) % 850) - 50,
        y = 40 + noise(i + 103) * 157,
        r = 1 + noise(i + 11) * 3
      if (i % 8 === 0) spark(x, y, 5 + r, '#c9ffffb0')
      else rect(x, y, r, r, '#c6ffff55')
    }
    rect(0, 0, 750, 61, grad(0, 61, '#00002c59', '#00002c00'))
    rect(0, 165, 750, 37, grad(165, 202, '#ffffff00', '#60fcff22', '#64f6ff70'))
  }
  function slab(x: number, y: number, w: number, h: number, flip = false) {
    g.save()
    g.translate(Math.round(x), y)
    if (flip) g.scale(1, -1)
    rect(-1, -1, w + 2, h + 1, ink)
    rect(0, 0, w, h, '#f3ffff')
    rect(2.3, 2.3, w - 4.6, h - 4.6, '#020519')
    const c = grad(5, h, '#050924', '#032c70', '#0975dd')
    rect(6, 6, w - 12, h - 12, c)
    polygon('#000416', 5, 5, w / 2, h / 2 - 2, w - 5, 5)
    polygon('#000624', 5, h - 5, w / 2, h / 2 + 2, w - 5, h - 5)
    line('#00aefa', 1, 6, 6, w - 6, h - 6)
    line('#00aefa', 1, 6, h - 6, w - 6, 6)
    diamond(w / 2, h / 2, 5, '#001032')
    diamond(w / 2, h / 2, 2.8, ice)
    g.restore()
  }
  function point(x: number, b: number, h: number, w: number, flip = false) {
    g.save()
    g.translate(x, b)
    if (flip) g.scale(1, -1)
    polygon(ink, -w / 2 - 2, 1, 0, -h - 4, w / 2 + 2, 1)
    polygon('#f4ffff', -w / 2, 0, 0, -h - 1, w / 2, 0)
    polygon('#010314', -w / 2 + 3.5, 0, 0, -h + 5, w / 2 - 3.5, 0)
    polygon(grad(-h + 7, 0, '#00133e', '#0055b6'), 0, -h + 11, 0, -5, w / 2 - 7, -5)
    g.restore()
  }
  function ground(tr: number) {
    const tint = 229 + clamp((tr - 2) / 12, 0, 1) * 57
    rect(
      0,
      floorY,
      750,
      58,
      grad(202, 260, `hsl(${tint - 24},100%,51%)`, `hsl(${tint},100%,34%)`, `hsl(${tint + 7},100%,17%)`),
    )
    for (let i = -1; i < 17; i++) {
      const x = i * 48 - ((W * tr) % 48)
      rect(x + 1, 206, 46, 46, '#02073d4d')
      rect(x + 5, 210, 38, 38, '#04095138')
      rect(x + 1, 254, 46, 6, '#04095165')
    }
    rect(0, 201, 750, 13, grad(201, 214, '#7affffe6', '#13abff00'))
    rect(0, 201, 750, 2.5, paper)
  }
  function course(tr: number) {
    for (let i = Math.max(0, Math.floor(tr) - 1); i <= Math.min(16, Math.floor(tr) + 4); i++) {
      let x = X + (i - tr) * W,
        b = base(i)
      if (i === 16) {
        glow(x + 39, 135, 76, '#06fabc77')
        rect(x + 31, 60, 5, 142, paper)
        rect(x + 36, 60, 4, 142, '#00ffb9')
        for (let a = 0; a < 5; a++)
          for (let j = 0; j < 3; j++) rect(x + 40 + a * 11, 60 + j * 11, 11, 11, (a + j) % 2 ? ink : paper)
        continue
      }
      if (b < floorY) {
        const tile = floorY - b === 48 ? 48 : 40
        for (let a = -1; a < 1; a++) slab(x + tile * a, b, tile, Math.max(32, floorY - b + 2))
      }
      if ([1, 3, 7, 8, 10, 14].includes(i)) {
        const dy = i % 2 ? 69 : 62
        slab(x - 18, dy, 36, dy - 45, true)
        point(x, dy, 17, 23, true)
      }
      const count = groups[i]!,
        h = count === 1 ? 40 : count === 2 ? 33 : 26,
        w = count === 1 ? 41 : count === 2 ? 34 : 28
      const xx = x + W / 2,
        lb = Math.max(base(i), base(i + 1))
      if (lb < floorY) for (let j = 0; j < 2; j++) slab(xx + (j - 1) * 38, lb, 38, Math.max(32, floorY - lb + 3))
      for (let j = 0; j < count; j++) point(xx + (j - (count - 1) / 2) * w, lb, h, w)
    }
    ground(tr)
  }
  function runner(y: number, angle: number, slip: number) {
    glow(X, y, 54, '#7cff0077')
    for (let i = 0; i < 19; i++) {
      const u = noise(i + 11),
        w = (1 - u) * 6 + 1,
        xx = X - 18 - u * 111,
        yy = y + 12 + (noise(i) - 0.5) * 16 + slip * u * 17
      rect(
        xx,
        yy,
        w,
        w,
        (i % 3 === 0 ? '#fcffce' : i % 3 === 1 ? '#22fffa' : '#d5ff29') + (u > 0.66 ? '88' : 'ec'),
      )
    }
    polygon('#a3ff1170', X - 15, y + 2, X - 76, y + 10 + slip * 10, X - 15, y + 15)
    polygon('#edff69', X - 14, y + 4, X - 53, y + 8 + slip * 6, X - 14, y + 10)
    g.save()
    g.translate(X, y)
    g.rotate(angle)
    g.scale(0.96, 0.96)
    polygon(ink, -22, -22, 15, -22, 22, -15, 22, 21, -15, 21, -22, 14)
    polygon(grad(-20, 20, '#fcff59', '#acff00', '#6ee500'), -19, -19, 14, -19, 19, -14, 19, 18, -14, 18, -19, 13)
    polygon('#faffdc', -19, -19, 14, -19, 17, -16, -16, -16, -16, 11, -19, 8)
    polygon('#3ca511', -14, 18, 19, 18, 19, -12, 15, -9, 15, 14, -17, 14)
    polygon('#042031', -14, -12, 11, -12, 15, -8, 15, 12, -9, 12, -14, 7)
    polygon('#050414', -11, -9, 10, -9, 13, -6, 13, 9, -8, 9, -11, 6)
    polygon('#00bcf4', -1, -8, 10, -8, 4, -2, 10, -2, -6, 10, -2, 2, -8, 2)
    polygon('#abffff', 1, -8, 9, -8, 2, -1, 7, -1, -4, 7, 0, 0, -6, 0)
    rect(-21, -9, 5, 4, ink)
    rect(-21, -1, 5, 4, ink)
    g.restore()
  }

  return function draw({
    route,
    step,
    attempts,
    pts,
    onBeats,
    miss,
    travel,
    phase,
    pop,
    lastTick,
    focused,
    feedback,
    feedbackAt,
    endedAt,
    time,
    reduce,
    tempoBpm,
  }: Frame) {
    function cue(i: number, x: number, y: number, active: boolean, spent: boolean) {
      const isMiss = miss && active,
        edge = isMiss ? '#ff476b' : active ? '#ffe600' : '#24efff'
      if (spent) {
        const u = clamp((travel - i - 0.42) / 0.58, 0, 1)
        g.save()
        g.globalAlpha = 1 - u
        glow(x, y, 44, '#c1ff00c0')
        circle(x, y, 25 + u * 29, '#fff8ba', 3.5)
        circle(x, y, 29 + u * 37, '#acff2a', 2)
        for (let j = 0; j < 14; j++) {
          let a = (j * TAU) / 14,
            r = 17 + u * (35 + noise(j) * 31)
          rect(
            x + Math.cos(a) * r,
            y + Math.sin(a) * r,
            2 + noise(j) * 5,
            2 + noise(j) * 5,
            j % 2 ? '#ffef39' : paper,
          )
        }
        g.restore()
        return
      }
      g.save()
      g.translate(x, y)
      if (!active) g.scale(0.69, 0.69)
      const strength = active ? pop : 0
      glow(0, 0, 55, active ? (isMiss ? '#ff0070ad' : '#ffda00dd') : '#00ddff9a')
      if (active) {
        const radius = reduce || phase == null ? 38 : 29 + (1 - phase) * 15
        circle(0, 0, radius, '#fffffcbf', 1.6)
        for (let j = 0; j < 4; j++) {
          const a = (j * TAU) / 4
          circle(0, 0, radius + 0.4, edge, 3, a - 0.21, a + 0.21)
        }
        for (let j = 0; j < 8; j++) {
          const a = ((j + 0.5) * TAU) / 8,
            rad = 39 + noise(j + 3) * 10
          rect(rad * Math.sin(a), rad * Math.cos(a), 2.5, 2.5, paper)
        }
      }
      g.scale(1 + strength * 0.11, 1 + strength * 0.11)
      circle(0, 0, 30, ink)
      circle(0, 0, 28, edge)
      circle(0, 0, 24, ink)
      circle(0, 0, 21, grad(-21, 21, active ? (isMiss ? '#ac134a' : '#975304') : '#0c6eb5', '#091445', '#03092d'))
      circle(0, 0, 26, paper, 2.2, 3.66, 4.92)
      circle(0, 0, 26, paper, 2.2, 0.35, 1.36)
      word(route[i]!.toUpperCase(), 0, -12.6, 25, '#fff', active ? '#fffec1' : '#a7faff', 'center', 2)
      if (active) {
        spark(-23, -17, 6, paper)
        spark(22, 19, 5, paper)
        diamond(0, 38, 4, edge)
      }
      g.restore()
    }
    function hud() {
      word('BEAT', 17, 13, 20, '#f1ff78', '#92f707', 'left', 3.7)
      word('JUMP', 99, 13, 20, '#75ffff', '#08daff', 'left', 3.7)
      const x = 265,
        y = 15
      rect(x - 3, y - 3, 190, 21, ink)
      rect(x - 1, y - 1, 186, 17, paper)
      rect(x + 1, y + 1, 182, 13, ink)
      for (let i = 0; i < 16; i++) {
        let x0 = x + 4 + i * 11 + (i >> 2) * 1.7
        rect(x0, y + 3, i === 15 ? 10 : 9.2, 9, i < step ? grad(y + 3, y + 12, '#edff72', '#91fb00') : '#26376a')
      }
      word(step + '/16', 466, 14, 16, paper, '#a9eaff', 'left', 3.8)
      const k = 642
      polygon(ink, k - 7, 9, k + 12, 9, k + 5, 17, k + 13, 17, k - 7, 38, k - 4, 26, k - 13, 26)
      polygon('#ffca00', k - 5, 11, k + 8, 11, k, 20, k + 7, 20, k - 4, 32, k - 1, 23, k - 9, 23)
      polygon('#fffba6', k - 5, 11, k + 8, 11, k + 5, 14, k - 3, 14, k - 7, 20)
      word(String(pts).padStart(4, '0'), 731, 13, 19, '#fffec7', '#ffdf38', 'right', 3.6)
      if (focused && attempts > 0 && step < 16) {
        if (miss) word('TRY ' + route[step]!.toUpperCase(), 375, 222, 19, '#fff5b4', '#ff6772')
        else if (feedback && time - feedbackAt < 1050)
          word(feedback, 375, 223, 17, '#fff', feedback.startsWith('ON') ? '#c7ff0b' : '#80ffff')
        else word('JUMP ' + route[step]!.toUpperCase(), 375, 223, 17, '#fff', '#b6ff48')
        for (let j = 0; j < 4; j++) {
          const beat = phase !== null && j === Math.max(0, lastTick) % 4
          diamond(41 + j * 24, 232, 9, ink)
          diamond(41 + j * 24, 232, beat ? 7 + pop : 5, beat ? lime : '#5fafff')
        }
        word(tempoBpm + ' BPM', 730, 225, 14, paper, '#69eeff', 'right', 3.4)
      }
    }
    function finish() {
      const u = reduce ? 1 : clamp((time - endedAt!) / 550, 0, 1)
      for (let i = 0; i < 52; i++) {
        let x = 375 + (noise(i) - 0.5) * (365 + 400 * u),
          y = 132 + (noise(i + 71) - 0.5) * (425 * u) - 70 * u * (1 - u)
        g.save()
        g.translate(x, y)
        g.rotate(u * i)
        rect(0, 0, 4 + noise(i) * 4, 7, [paper, ice, lime, gold, '#ff70f0'][i % 5]!)
        g.restore()
      }
      rect(0, 59, 750, 116, '#020825c9')
      rect(0, 59, 750, 2, '#73eeff')
      rect(0, 173, 750, 2, '#73eeff')
      word('COURSE CLEAR!', 375, 78, 33, '#f8ff81', '#88f900', 'center', 3.2)
      word(pts + ' PTS', 303, 135, 17, '#fffba0', '#ffc624', 'right')
      diamond(339, 143, 5, ice)
      word(onBeats + ' ON BEAT', 368, 135, 17, '#e3ffff', '#3eeaff', 'left')
      word('PLAY AGAIN', 375, 221, 18, '#fff', '#b9ff54')
    }
    back(travel)
    course(travel)
    const at = Math.floor(travel),
      u = travel - at
    for (let i = at; i < Math.min(16, at + 4); i++) {
      let x = X + (i + 0.5 - travel) * W
      if (x > 800) continue
      cue(i, x, midY(i), i === step, i < step)
    }
    const y = mix(base(at), base(at + 1), u) - 21 - 4 * arc(at) * u * (1 - u)
    runner(y, TAU * u, Math.sin(TAU * u))
    if (endedAt !== null) finish()
    hud()
  }
}
