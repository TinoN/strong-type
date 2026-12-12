type Paint = string | CanvasGradient | null
const W = 750,
  H = 260,
  Y = 77,
  X = 375,
  S = 2
export const canvas = document.createElement('canvas')
const mural = document.createElement('canvas')
for (const cv of [canvas, mural]) {
  cv.width = W * S
  cv.height = H * S
  cv.getContext('2d')!.scale(S, S)
}
canvas.setAttribute('aria-hidden', 'true')
let g = canvas.getContext('2d')!,
  dusk = false
const ink = '#322047',
  snow = '#fffceb',
  pi = Math.PI
function group(x: number, y: number, z = 1, r = 0, zy = z) {
  g.save()
  g.translate(x, y)
  g.rotate(r)
  g.scale(z, zy)
  g.lineJoin = 'round'
  g.lineCap = 'round'
}
function end() {
  g.restore()
}
function fade(a: number) {
  g.globalAlpha *= Math.min(1, Math.max(0, a))
}
function stops(grad: CanvasGradient, colors: string[]) {
  colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c))
  return grad
}
function lin(x: number, y: number, xx: number, yy: number, ...colors: string[]) {
  return stops(g.createLinearGradient(x, y, xx, yy), colors)
}
const v = (y: number, b: number, ...a: string[]) => lin(0, y, 0, b, ...a),
  h = (x: number, b: number, ...a: string[]) => lin(x, 0, b, 0, ...a),
  rad = (x: number, y: number, r: number, ...a: string[]) => stops(g.createRadialGradient(x, y, 0, x, y, r), a)
function finish(col: Paint, stroke?: Paint, width = 1, path?: Path2D) {
  if (col) {
    g.fillStyle = col
    path ? g.fill(path) : g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    path ? g.stroke(path) : g.stroke()
  }
}
function path(p: string, col: Paint, stroke?: Paint, width?: number) {
  finish(col, stroke, width, new Path2D(p))
}
function rect(x: number, y: number, w: number, h: number, c: Paint, r = 0, s?: Paint, t?: number) {
  g.beginPath()
  if (r) g.roundRect(x, y, w, h, r)
  else g.rect(x, y, w, h)
  finish(c, s, t)
}
function oval(x: number, y: number, w: number, h: number, c: Paint, s?: Paint, t?: number) {
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, 2 * pi)
  finish(c, s, t)
}
function poly(a: number[], c: Paint, s?: Paint, t?: number, open?: boolean) {
  g.beginPath()
  g.moveTo(a[0]!, a[1]!)
  for (let i = 2; i < a.length; i += 2) g.lineTo(a[i]!, a[i + 1]!)
  if (!open) g.closePath()
  finish(c, s, t)
}
const line = (c: Paint, t: number, ...points: number[]) => poly(points, null, c, t, true)
function write(
  str: string,
  x: number,
  y: number,
  size: number,
  c = snow,
  st = ink,
  t = 3,
  italic = false,
  weight = 1000,
) {
  g.font = `${italic ? 'italic ' : ''}${weight} ${size}px "Arial Black", "Arial", sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  if (st) {
    g.lineWidth = t
    g.strokeStyle = st
    g.strokeText(str, x, y)
  }
  g.fillStyle = c
  g.fillText(str, x, y)
}
function gleam(x: number, y: number, size: number, c = '#fffee8') {
  group(x, y, size)
  path('M0 -1 Q.11 -.13 .74 0 Q.11 .13 0 1 Q-.11 .13 -.74 0 Q-.11 -.13 0 -1', c)
  end()
}
function cloud(x: number, y: number, k: number) {
  group(x, y, k)
  path(
    'M-85 0Q-82 -8 -66 -6Q-58 -21 -44 -14C-42 -44 -11 -50 1 -26Q19 -33 25 -17Q40 -23 46 -7Q71 -9 77 0Z',
    v(-35, 1, dusk ? '#fff4ae' : '#fff', dusk ? '#ff9a8e' : '#fff9de', dusk ? '#ed698a' : '#a5eafb'),
  )
  end()
}
function palm(x: number, y: number, z: number, lean: number) {
  group(x, y, z, lean)
  path('M-7 0Q-12 -59 2 -117L7 -115Q-4 -52 5 0Z', h(-9, 5, '#702c46', '#c76443', '#ffb85c'))
  for (let i = 0; i < 9; i++) line('#763443a6', 2, -7 + i * i * 0.08, -8 - i * 12, 3 + i * i * 0.025, -11 - i * 12)
  g.translate(4, -111)
  for (const [r, k] of [
    [-2.7, 0.84],
    [-2.15, 0.76],
    [-1.35, 0.8],
    [-0.68, 0.93],
    [-0.12, 1],
    [0.45, 0.78],
    [1.15, 0.69],
    [2, 0.82],
    [2.42, 0.89],
    [2.86, 1],
  ] as const) {
    group(0, 0, k, r)
    path(
      'M0 1Q24 -35 67 -3Q51 -7 43 -4L39 -11L39 -3L30 -2L26 -8L26 -2L16 0L12 -4L12 0Z',
      v(-20, 2, dusk ? '#aec44e' : '#e4fc50', dusk ? '#219478' : '#62c138', dusk ? '#075270' : '#007a65'),
    )
    path('M1 0Q18 -16 45 -10Q21 -10 1 0', '#cafa68aa')
    end()
  }
  oval(-2, 0, 5, 6, '#704535')
  oval(5, -1, 5, 5, '#cc772e')
  end()
}
function greenery(x: number, y: number, z: number) {
  group(x, y, z)
  for (let i = 0; i < 14; i++) {
    let dx = i * 6,
      dy = 5 * Math.sin(i * 9)
    oval(dx, dy, 11, 12, rad(dx - 4, dy - 8, 19, dusk ? '#ffce52' : '#def44b', '#6db72e', '#117058'))
    if (i % 4 == 1) {
      for (let j = 0; j < 6; j++)
        oval(dx + Math.sin(j * 9) * 9, dy + Math.cos(2 * j) * 6, 4, 4, j % 2 ? '#ff4977' : '#ff80be')
      oval(dx - 2, dy, 2, 2, '#ffe273')
    } else {
      oval(dx - 3, dy - 7, 2.8, 1.5, '#ffffab92')
    }
  }
  end()
}
function wall(a: number, b: number, l: number, u: number, c: Paint) {
  poly([a, Y + l * a, b, Y + l * b, b, Y + u * b, a, Y + u * a], c)
}
function town(side: number) {
  group(X, 0, side, 0, 1)
  const house =
    side < 0
      ? ['#ff9852', '#fa6990', '#45d6df', '#ffba56', '#ff7459']
      : ['#ffd16c', '#fb8237', '#fc6994', '#5fd7cf', '#ffc956']
  for (let i = 0; i < 5; i++) {
    let a = [37, 58, 92, 155, 249][i]!,
      b = [60, 98, 160, 260, 431][i]!,
      roof = [-0.89, -0.85, -0.52, -0.52, -0.4][i]! + (side < 0 ? 0 : 0.1),
      base = 0.29,
      c = house[i]!
    let k = a / 200
    group(a, Y + roof * a, k)
    rect(6, -18, 7, 20, '#865270')
    rect(3, -21, 13, 5, '#ebb777')
    rect(26, -42, 3, 46, '#633d6f')
    line('#633d6f', 2, 12, -38, 42, -38)
    line('#633d6f', 2, 12, -32, 42, -32)
    end()
    rect(a - 12 * k, Y + roof * a, 13 * k, (base - roof) * a, lin(0, 30, 0, 109, c, '#ad475d'))
    wall(a, b, roof, base, c)
    wall(a, b, roof, roof + 0.075, '#76255840')
    wall(a - 2 * k, b, roof - 0.02, roof + 0.028, '#ae4d49')
    wall(a - 2 * k, b, roof - 0.055, roof - 0.018, '#fff1b5')
    for (let row = 0; row < 4; row++) {
      let top = roof + 0.108 + row * 0.33
      if (top > 0.15) break
      for (let n = 0; n < 3; n++) {
        let p = a * (1.065 + 0.2 * n),
          q = p * 1.098
        if (q > b) continue
        wall(p - 2 * k, q + 2 * k, top - 0.021, top + 0.216, '#ffe8ad')
        wall(p, q, top, top + 0.2, lin(p, Y + p * top, q, Y + p * (top + 0.2), '#392664', '#246ca1', '#73e4e5'))
        wall(p, p * 1.039, top + 0.067, top + 0.135, '#fff4d855')
        wall(p, q, top + 0.1, top + 0.11, '#224174')
        if ((n + i + row) % 2) {
          for (let u of [p - 0.039 * p, q + 0.01 * p]) {
            wall(u, u + 0.029 * p, top, top + 0.2, '#137f9b')
            for (let j = 1; j <= 5; j++) wall(u, u + 0.029 * p, top + 0.03 * j, top + 0.03 * j + 0.007, '#19c0d2')
          }
        }
        wall(p - 5 * k, q + 4 * k, top + 0.204, top + 0.224, '#884263')
        wall(p - 6 * k, q + 5 * k, top + 0.188, top + 0.204, '#ffedc8')
        if (n === 1 && i > 1) greenery(p, Y + p * (top + 0.164), k * 0.29)
      }
      if (i > 1 && row === 1) {
        wall(a, b, top - 0.03, top + 0.12, '#7a163b52')
        for (let r = 0; r < 12; r++) {
          let u = a + ((b - a) * r) / 12,
            w = (b - a) / 12 + 0.3
          wall(u, u + w, top - 0.066, top + 0.017, r % 2 ? '#fff6d9' : '#ff4c48')
          wall(u, u + w, top + 0.017, top + 0.05, r % 2 ? '#ead2bd' : '#ce2642')
        }
      }
    }
  }
  for (let x of [62, 130, 241, 345]) palm(x + (side + 1) * 14, Y + x * 0.23, x * 0.0055, x === 241 ? -0.2 : 0.17)
  for (let x = 40; x < 399; x *= 1.33) greenery(x, Y + 0.092 * x, x * 0.0044)
  wall(
    29,
    397,
    0.085,
    0.43,
    v(86, 212, side < 0 ? '#8b4467' : '#354595', side < 0 ? '#fb7749' : '#148fcb', side < 0 ? '#ffb347' : '#1f477e'),
  )
  for (let i = 0; i < 6; i++) {
    let b = 0.117 + i * 0.051
    wall(38, 384, b, b + 0.004, '#55236345')
    for (let j = 0; j < 12; j++) {
      let a = 44 * 1.245 ** (j + (i % 2) * 0.5)
      wall(a, a * 1.005, b - 0.049, b, '#57276440')
    }
  }
  wall(30, 392, 0.09, 0.141, '#37165055')
  wall(30, 392, 0.079, 0.102, '#fee3a0')
  wall(30, 392, 0.1, 0.118, '#bb6857')
  wall(30, 392, 0.397, 0.434, '#462a58')
  wall(30, 392, 0.382, 0.397, '#ffcb83')
  for (let j of [78, 120, 191]) {
    wall(j * 0.965, j, 0.119, 0.38, '#36246255')
    wall(j, j * 1.03, 0.119, 0.38, '#ffefac66')
  }
  end()
}
function paint(x: number, y: number, z: number, a: number, flip: boolean) {
  group(x, y, z, a, z)
  g.transform(1, 0, -0.22, 1, 0, 0)
  const dark = '#331752',
    bright = flip ? '#7afa57' : '#ffea53'
  for (let i = 0; i < 21; i++) {
    const x = Math.sin(i * 31) * 87,
      y = Math.cos(i * 21) * 23
    oval(x, y, (i % 7) + 3, (i % 7) + 3, i % 3 ? dark : bright)
    if (i % 5 === 1) rect(x, y, 2, 13 + i / 2, bright, 1)
  }
  path(
    'M-95 19L-83 -12L-113 -29L-60 -26L-69 -44L-32 -25L-6 -35L16 -25L76 -35L69 -20L104 -25L92 3L110 6L67 23L-21 23L-84 38L-76 20Z',
    flip ? '#ff4279' : '#00e1fd',
    dark,
    5,
  )
  const tags = flip
    ? [
        'M-15 2L-12 -5L-26 -4L-24 -13L6 -17L2 9Q-23 25 -52 17C-86 10 -67 -38 -9 -32L0 -19Q-49 -24 -43 1Q-38 10 -15 2Z',
        'M8 7Q2 -14 23 -27C56 -45 95 -17 59 12Q23 29 8 7Z M31 -5Q30 3 38 1Q52 -5 47 -16Q36 -19 31 -5Z',
      ]
    : [
        'M-76 -24L-15 -31L-17 -17L-43 4L-10 -2L-14 14L-78 22L-76 4L-48 -12L-73 -9Z',
        'M-9 16L-8 -14L14 -16L9 13Z M-8 -20L-5 -32L17 -34L13 -22Z',
        'M20 18L22 -20Q31 -32 57 -31C86 -27 73 1 44 4L42 15Z M44 -11Q56 -14 53 -19Q42 -20 44 -11',
      ]
  for (let k of [0, 1, 2])
    for (let p of tags) {
      group(0, [5, 0, 0][k]!)
      path(
        p,
        [dark, dark, v(-27, 16, '#ffffd5', bright, flip ? '#06d0ce' : '#ff6a19')][k]!,
        [snow, dark, '#fff7ce'][k]!,
        [11, 10, 2.4][k]!,
      )
      end()
    }
  path('M-64 30Q-20 12 60 16L56 25L88 10L60 6L66 11Q-10 6 -64 30', snow, dark, 2)
  gleam(-33, -23, 12)
  gleam(53, 12, 8)
  end()
}
export function city(sunset: boolean) {
  dusk = sunset
  let ctx = g
  g = mural.getContext('2d')!
  group(0, 0)
  const sky = dusk ? ['#7740d5', '#ed61ab', '#ffb05c', '#ffe0a2'] : ['#0baff6', '#37cdff', '#81ecff', '#fffcdb']
  rect(0, 0, W, 120, v(-3, 97, ...sky))
  oval(399, 41, 95, 95, rad(399, 41, 95, dusk ? '#ffe081aa' : '#ffffb15c', '#fffeb000'))
  if (dusk) oval(410, 40, 22, 22, '#fffcaa')
  cloud(267, 32, 0.79)
  cloud(372, 58, 0.57)
  cloud(483, 25, 0.78)
  cloud(536, 45, 0.5)
  for (let i = 0; i < 23; i++) {
    let x = 181 + i * 17,
      y = 39 + Math.sin(i * 12) * 11 + Math.sin(i * 9) * 7
    rect(x, y, 18, 100, dusk ? '#bd639e' : '#61bcdc')
    rect(x + 12, y, 6, 89, dusk ? '#9f4c92' : '#459acb')
    if (i % 4 === 2) rect(x + 4, y - 11, 4, 12, dusk ? '#bd639e' : '#61bcdc')
    for (let j = 4; j < 49; j += 6) rect(x + 2, y + j, 6, 2, '#fffbe797')
  }
  rect(0, 59, 750, 42, v(58, 94, '#ffeea200', dusk ? '#ffb378' : '#ffe6aa'))
  town(-1)
  town(1)
  for (let s of [-1, 1]) {
    group(X, 0, s, 0, 1)
    for (let i of [72, 170, 356]) {
      let t = i / 200
      group(i, Y + 0.36 * i, t)
      rect(-4, -157, 9, 161, h(-4, 5, '#ffe389', '#a04640', '#62345a'), 3)
      rect(-7, -29, 14, 31, '#674564', 3)
      rect(-42, -151, 67, 7, '#714461', 2)
      for (let u of [-36, -15, 14]) rect(u, -160, 6, 10, '#253e66', 2)
      end()
    }
    path('M25 63 Q47 42 72 47 Q117 31 170 11Q240 14 332 -56', null, '#4e3054', 1.8)
    path('M26 62Q95 52 154 10L211 -14', null, '#5c3457', 0.9)
    end()
  }
  paint(81, 151, 0.72, -0.18, false)
  paint(670, 151, 0.72, 0.18, true)
  group(375, 77)
  rect(-56, -31, 112, 51, v(-31, 21, '#fcc25f', '#d36643'))
  rect(-54, -24, 108, 45, '#ae4151')
  rect(-57, -30, 114, 5, '#fff1a9')
  for (let i of [-32, 0, 32]) {
    rect(i - 14, -18, 28, 48, '#ffcf75', 14)
    rect(i - 12, -15, 24, 42, v(-16, 15, '#5e3160', '#9d6395', '#fdc795'), 12)
  }
  rect(-16, -46, 32, 28, '#ffbd54', 3)
  rect(-18, -44, 36, 4, '#fff4b5')
  path('M-19 -46Q-2 -65 19 -46Z', '#e04844', '#ff8c29', 2)
  rect(-2, -59, 4, 6, '#ffab35')
  oval(0, -30, 10, 10, '#fff5ba', '#a45343', 3)
  line('#663550', 2, 0, -36, 0, -30, 4, -28)
  end()
  for (let i = 0; i < 2; i++) {
    let side = i ? 1 : -1
    group(375, 0, side, 0, 1)
    path('M41 13Q101 54 177 -2', null, '#693a64', 1.3)
    for (let k = 0; k < 10; k++) {
      let t = (k + 0.45) / 10,
        a = 41 + 120 * t + 16 * t * t,
        b = 13 + 82 * t - 97 * t * t
      group(a, b, 0.72 + t * 0.53, Math.atan((82 - 194 * t) / (120 + 32 * t)))
      poly([-4, 0, 5, 0, 0, 11], ['#f93058', '#ffe67b', '#147ce4', '#ff7734'][k % 4]!)
      end()
    }
    end()
  }
  rect(0, 0, 750, 260, rad(X, Y, 165, dusk ? '#ffbd8199' : '#fffac269', '#fffbdf00'))
  if (dusk) rect(0, 0, 750, 260, v(0, 160, '#ac1a8f00', '#74069330', '#1f23765c'))
  end()
  g = ctx
}
function railbed(t: number) {
  group(X, Y)
  let color = dusk ? ['#e5976b', '#813d54', '#542e55'] : ['#fbc681', '#be7354', '#7e4240']
  poly([-36, 11, 36, 11, 497, 209, -497, 209], v(9, 185, ...color))
  for (let i of [-1, 1]) {
    group(0, 0, i, 0, 1)
    wallbed(2.08, 2.4, '#43345399')
    wallbed(2.24, 2.31, '#593546')
    wallbed(2.18, 2.23, dusk ? '#db7a6f' : '#e79c6a')
    wallbed(0.713, 0.767, '#52285252')
    end()
  }
  function wallbed(a: number, b: number, c: Paint) {
    poly([a * 12, 12, b * 12, 12, b * 200, 200, a * 200, 200], c)
  }
  for (let n = 0; n < 520; n++) {
    let d = (n * 0.61803 + t * 0.19) % 1,
      k = 18 / (1.09 - d)
    let x = Math.sin(n * 331) * 2.22 * k
    oval(x, k, 0.026 * k, 0.009 * k, n % 2 ? '#431b3738' : '#ffcf864a')
  }
  for (let i of [-1, 0, 1]) {
    const x = i * 147
    for (let j = 0; j < 37; j++) {
      let k = 1 / (0.428 + 0.153 * (j - t * 4))
      if (k > 2.28 || k <= 0) continue
      group(0, 0, k)
      const w = 64
      poly(
        [
          (x - w) * 0.962,
          96.2,
          (x + w) * 0.962,
          96.2,
          (x + w) * 1.038,
          103.8,
          (x + w) * 1.038,
          107.5,
          (x - w) * 1.038,
          107.5,
        ],
        dusk ? '#402039' : '#45233a',
      )
      poly(
        [(x - w) * 0.962, 96.2, (x + w) * 0.962, 96.2, (x + w) * 1.038, 103.8, (x - w) * 1.038, 103.8],
        v(96, 104, dusk ? '#f38a64' : '#ffce7a', dusk ? '#b95955' : '#dc8952', dusk ? '#884556' : '#ae593f'),
      )
      line('#f8ae5f88', 0.8, x * 0.97 - 62, 97, x * 0.97 + 62, 97)
      for (let l of [-45, 45]) {
        let a = x + l
        poly(
          [(a - 10) * 0.976, 97.6, (a + 10) * 0.976, 97.6, (a + 10) * 1.025, 102.5, (a - 10) * 1.025, 102.5],
          '#5c3848',
        )
        for (let m of [-8, 8]) oval(a + m, 100, 1.55, 1.1, '#9da2a1')
      }
      end()
    }
    for (let j of [-45, 45]) {
      let a = (x + j) / 100
      wallbed(a - 0.07, a + 0.085, '#301c35a6')
      wallbed(a - 0.043, a + 0.046, '#494058')
      wallbed(a - 0.036, a + 0.035, h(-180, 190, '#d2dfe7', '#7e8baa', '#b9c1da', '#868bab'))
      wallbed(a - 0.036, a - 0.015, dusk ? '#ffc092' : '#fff5c8')
      wallbed(a + 0.019, a + 0.033, '#6f6680')
    }
  }
  poly([-40, 10, 40, 10, 218, 95, -218, 95], v(10, 88, dusk ? '#ffb378' : '#ffe4a4', '#ffcd8500'))
  for (let i of [-1, 1]) {
    group(0, 0, i, 0, 1)
    wallbed(2, 2.35, '#29134a47')
    end()
  }
  end()
}
function train(i: number, z: number) {
  group(X, Y, z)
  const x = 147 * i
  let s = i < 0 ? -1 : 1
  let c = i > 0 ? '#1edacc' : '#ff644d',
    cc = i > 0 ? '#006498' : '#b02154'
  oval(x, 99, 81, 12, '#28183c70')
  oval(x, 98, 68, 7, '#1d163879')
  if (i) {
    let band = function (a: number, b: number, l: number, u: number, f: Paint) {
      poly([r * a, l * a, r * b, l * b, r * b, u * b, r * a, u * a], f)
    }
    group(0, 0, s, 0, 1)
    let r = 91
    band(0.37, 1, -14, 95, '#172446')
    band(0.37, 1, -17, 81, lin(20, 0, 90, 0, '#b4bada', '#faf9cc'))
    band(0.37, 1, 55, 78, cc)
    band(0.37, 1, 49, 55, c)
    band(0.37, 1, -22, -12, cc)
    for (let k = 1; k > 0.415; k *= 0.78) {
      band(k * 0.818, k * 0.99, -3, 38, '#302354')
      band(k * 0.847, k * 0.974, 1, 35, v(-5, 37, '#303478', '#2271b4', '#8ce2fb'))
      band(k * 0.85, k * 0.86, 2, 33, '#c3ecff99')
      band(k * 0.78, k * 0.795, -15, 78, '#425779')
      band(k * 0.79, k * 0.811, 52, 77, c)
    }
    end()
  }
  group(x, 0)
  for (let k of [-36, 36]) {
    rect(k - 15, 82, 30, 17, '#241d35', 4)
    rect(k - 12, 91, 24, 4, '#4b435b', 1)
  }
  rect(-49, -30, 98, 22, v(-30, -14, '#e2ebfe', '#756788'), 8)
  rect(-36, -34, 72, 7, '#a692a9', 4)
  rect(-31, -32, 62, 2, '#4e4975', 1)
  rect(-58, -25, 116, 116, h(-59, 59, '#134877', c, '#fff9ce', c, cc), 17, '#3b3562', 2)
  rect(-59, -16, 118, 101, h(-59, 59, '#8180a2', '#ffe9c7', '#fffdea', '#fff6c5', '#92829d'), 18)
  rect(-54, -21, 108, 69, v(-18, 44, '#557094', '#242444', '#141831'), 15)
  rect(-23, -17, 46, 8, '#0d1639', 4)
  for (let k = 0; k < 8; k++) rect(-18 + 5 * k, -15, 3, 4, k % 3 ? '#ffc238' : '#ffe171', 1)
  rect(-48, -6, 96, 44, lin(-33, -6, 28, 44, '#227ec1', '#3c5598', '#233266', '#4475b0'), 10, '#76698d', 1)
  path('M-48 5Q-48 -5 -40 -5H22L-30 38H-38Q-48 38 -48 28Z', '#78ecff4f')
  path('M33 -5H41L-11 38H-19Z', '#abffff4f')
  path('M-46 19L-23 15L-23 8L-15 7L-12 22L6 22L6 17L29 18L33 5L43 11L46 33L39 37H-40Z', '#1c22534f')
  line('#252845', 3, 0, -6, 0, 38)
  line('#aad8f6', 1, -2, -4, -2, 37)
  for (let k of [-26, 26]) {
    line('#171e43', 2, k - 9, 37, k + 6, 20)
    line('#171e43', 2, k - 1, 28, k + 15, 10)
  }
  path('M-59 34Q0 60 59 34V69Q59 89 44 91H-44Q-59 89 -59 69Z', h(-59, 59, cc, c, c, c, cc))
  path('M-58 42Q0 65 58 42L58 48Q0 72 -58 48Z', v(46, 60, '#fffcbd', '#ffaa22'))
  rect(-53, 71, 106, 21, v(71, 92, '#453951', '#1d1832'), 7)
  rect(-28, 76, 56, 13, '#12152d', 4)
  for (let a = 0; a < 3; a++) rect(-21, 78 + 4 * a, 42, 2, '#453f59', 1)
  for (let s of [-1, 1]) {
    group(s * 40, 61)
    rect(-14, -8, 28, 18, '#2d2842', 9, '#536288', 1)
    oval(4 * s, 0, 6, 6, '#ffaf36')
    oval(4 * s, 0, 5, 5, '#fffdd6')
    oval(-7 * s, 0, 3, 3, '#ff5b36')
    oval(4 * s, 0, 18, 18, rad(4 * s, 0, 18, '#ffffc79c', '#fff86c00'))
    rect(-9, 19, 18, 5, '#716c83', 2)
    end()
  }
  path('M-12 63L0 66L12 63L0 73Z', snow)
  path('M-48 -17Q-37 -23 -20 -21H29Q-7 -21 -48 -17', '#fffcda')
  gleam(-46, -18, 5)
  gleam(42, 61, 5)
  end()
  end()
}
function gate(i: number, q: number, dir: number) {
  group(X + 147 * q * i, Y + 100 * q, q)
  oval(0, 0, 71, 8, '#3119378a')
  for (let s of [-1, 1]) {
    rect(s * 47 - 7, -62, 14, 61, '#383452', 4)
    rect(s * 47 - 6, -64, 5, 62, '#ffab16', 2)
    rect(s * 47 - 13, -9, 26, 10, '#373354', 3)
    oval(s * 47, -62, 10, 10, '#8d2441')
    oval(s * 47, -64, 9, 9, rad(s * 47 - 2, -66, 10, '#fffbe4', '#ffc300', '#ff5e00'))
  }
  rect(-65, -54, 130, 37, '#572041', 6)
  rect(-65, -57, 130, 35, v(-57, -22, '#fffbee', '#fff3d4', '#b6aec0'), 5, '#8f2341', 2)
  group(0, 0, dir, 0, 1)
  for (let k = -2; k <= 2; k++) {
    let x = k * 24
    poly([x - 13, -56, x, -56, x + 13, -40, x, -23, x - 13, -23, x, -40], v(-57, -22, '#ff764c', '#fb1e39', '#ae1030'))
  }
  end()
  line('#fff5babb', 3, -61, -55, 61, -55)
  end()
}
function coin(x: number, y: number, r: number, text: string, wrong = false) {
  group(x, y, r / 35)
  const shine = text ? '#fff34f' : '#ffe122'
  if (text) {
    oval(0, 0, 56, 56, rad(0, 0, 56, '#ffd935b5', '#ffea467a', '#ffe56000'))
    for (let i = 0; i < 9; i++) {
      group(0, 0, 1, i * 0.698)
      poly([-3, -30, 0, -(i % 2 ? 48 : 41), 3, -30], '#fff9afba')
      end()
    }
  }
  oval(0, 3, 34, 34, wrong ? '#e52b44' : '#c05706', wrong ? '#a32254' : '#963c13', 1.5)
  oval(0, 0, 34, 34, lin(-12, -32, 10, 32, '#fffdd3', shine, '#ffaf05', '#ffec46'), wrong ? '#ff4166' : '#fff794', 2)
  oval(0, 0, 27, 27, v(-27, 25, '#be600b', '#f4a100', '#fff6a0'), '#ffc009', 1)
  oval(0, 1, 24, 24, rad(-8, -9, 37, '#fff980', '#ffdc14', '#ff9e00'))
  path('M-32 -5Q-26 -31 -1 -32Q-20 -29 -32 -5', '#fff')
  path('M6 21Q18 13 22 -1Q20 15 6 21', '#fff27c')
  if (text) {
    write(text.toUpperCase(), 0, 4, 41, '#f98808', '#be5707', 3)
    write(text.toUpperCase(), 0, 2, 41, ink, '#fff5a7', 3)
    gleam(-23, -24, 12)
    gleam(26, 20, 7)
  } else path('M-5 -18H9L3 -5L15 -7L-7 19L-3 5L-15 6Z', '#fff775', '#ec8700', 2.2)
  end()
}
function pickup(i: number, q: number, letter: string, wrong: boolean, offset: number) {
  let x = X + 147 * i * q,
    y = Y + 100 * q
  oval(x, y, 36 * q, 6 * q, '#62313882')
  for (let k of i === 0 ? [0.185, 0.319, 0.48] : [0.41, 0.53, 0.69]) {
    let z = k * q
    coin(X + 147 * i * z, Y + z * 67, z * 17, '')
  }
  coin(x + offset, y - 39 * q, q * 32, letter, wrong)
  gleam(x - 39 * q, y - 34 * q, 6 * q)
  gleam(x + 32 * q, y - 67 * q, 8 * q)
}
function paw(s: number, p: number) {
  group(17 * s, -54 + 6 * p, s, -s * (0.24 + 0.51 * p), 1)
  path('M-7 -4Q-1 -20 11 -4L18 13Q22 24 10 29Q0 31 -2 16Z', v(-10, 25, '#7dffff', '#01b9d7', '#1a5cb0'), ink, 1.8)
  rect(2, 18, 18, 11, v(19, 27, '#ffe564', '#ff8424'), 4, '#81354c', 1.5)
  oval(11, 30, 9, 9, rad(6, 27, 13, '#99504a', '#422540', '#2d1631'))
  oval(6, 29, 4, 5, '#6e3640')
  path('M5 -5Q11 -3 12 9Q8 2 5 -5', '#9efffd')
  end()
}
function kick(s: number, p: number) {
  group(s * 8, -34, s, -s * (0.18 + p * 0.32), 1)
  let y = 23 - p * 9
  path(`M-10 -5L9 -6Q13 1 8 ${y + 4}L-5 ${y + 3}Q-10 12 -10 -5`, h(-10, 10, '#182047', '#425294', '#2e2c68'), ink, 1.6)
  line('#31bdf4', 2, 6, 3, 5, y - 2)
  group(1, y, 1, -0.19 - p * 0.17)
  rect(-7, -5, 15, 11, '#fff5cf', 3, '#792745', 1)
  rect(-7, -2, 14, 2, '#ec3658')
  path(
    'M-10 0Q-4 -6 7 -2Q10 1 16 4Q24 8 17 14Q4 19 -9 14Q-14 9 -10 0Z',
    v(-6, 14, '#ffc56e', '#ff432e', '#d51f54'),
    ink,
    1.6,
  )
  line('#fff9c9', 2, 10, 4, 15, 3)
  line('#fff9c9', 2, 12, 7, 17, 6)
  rect(-8, 2, 11, 5, '#ffcc2e', 2)
  if (p > 0) {
    group(-1, 9, 1, 0.08, 0.7 + 0.33 * p)
    rect(-10, -6, 22, 25, '#fffce0', 8, ink, 1.8)
    rect(-7, -4, 16, 20, v(-4, 17, '#ffc43c', '#ff6238', '#a22d46'), 7)
    for (let j of [1, 6, 11]) line('#ffe666', 1.7, -4, j, 1, j + 2, 6, j)
    end()
  } else {
    path('M-11 9Q4 13 20 9L19 15Q6 19 -10 15Z', '#fff5ca', ink, 1.6)
    line('#38f5df', 2, -9, 14, 8, 15)
  }
  end()
  end()
}
function courier(x: number, y: number, bob: number, lean: number, step: number, flip: boolean) {
  let p = Math.cos(step),
    s = flip ? 1 : -1
  group(x, 240)
  oval(0, 0, 64, 11, rad(0, 0, 62, '#240f3fb0', '#230f305e', '#240f3200'))
  oval(-1, -1, 37, 5, '#2d193d76')
  end()
  group(x, y + bob, s * 0.98, lean, 0.98)
  kick(-1, p)
  kick(1, -p)
  path('M-21 -46Q-23 -26 -10 -23Q6 -18 18 -27L20 -45Z', v(-51, -22, '#3d4983', '#151c4b'), ink, 2)
  paw(-1, -p)
  paw(1, p)
  rect(-21, -67, 42, 36, v(-62, -32, '#00ecd9', '#007dc8', '#29368e'), 13, ink, 2)
  rect(-20, -40, 39, 8, '#00cdd7', 4, '#125096', 1.8)
  group(-8, -34, 1, 0.08 * Math.sin(step))
  const fur = 'M0 -1Q-9 12 -23 12Q-43 14 -52 -1Q-59 -13 -47 -17Q-37 -21 -32 -12Q-26 -1 -20 -2Q-12 -2 -5 -8Z'
  path(fur, lin(-24, -15, -29, 14, '#ffb041', '#ef4a18', '#a12330'), ink, 2)
  g.save()
  g.clip(new Path2D(fur))
  path('M-61 -18L-39 -20Q-32 -5 -51 1L-62 -1Z', '#fff0bf')
  path('M-32 -13Q-28 1 -46 6L-38 13Q-17 5 -23 -7Z', '#752343')
  path('M-14 -8Q-10 5 -26 17L-16 19Q-4 11 -6 -6Z', '#792241')
  path('M-51 -12Q-46 -18 -40 -13Q-48 -14 -51 -9Z', '#fff')
  g.restore()
  end()
  path(
    'M-21 -66Q-17 -78 0 -76Q22 -78 25 -64Q22 -50 2 -49Q-17 -49 -21 -66Z',
    v(-72, -47, '#006daa', '#37ffde', '#009bcf'),
    ink,
    1.9,
  )
  for (let s of [-1, 1]) {
    group(15 * s, -50, s, 0.26 * s, 1)
    rect(-4, -11, 8, 25, '#263262', 3)
    rect(-3, -9, 3, 18, '#ef4b3b', 1)
    end()
  }
  rect(-15, -60, 31, 33, v(-60, -26, '#ffea4c', '#ff9314', '#d84a1e'), 10, '#6a2841', 2)
  rect(-13, -58, 27, 26, v(-57, -30, '#fff576', '#ffbc19', '#ff7f13'), 8)
  rect(-13, -44, 27, 15, '#e06116', 5)
  rect(-12, -42, 25, 11, '#ffb016', 4)
  line('#fff485', 1.6, -8, -41, 8, -41)
  path('M1 -54L-7 -43L-1 -43L-4 -34L8 -47H2L6 -54Z', snow, '#ad3f18', 1.8)
  group(0, -85, 1, -lean * 0.65 + 0.065)
  for (let s of [-1, 1]) {
    group(s * 19, -17, s, 0.23 * s, 1)
    path('M-13 1C-10 -8 1 -21 10 -17Q18 -12 12 14Z', v(-17, 7, '#fff7cf', '#ffa455', '#df4019'), '#603044', 2)
    path('M-3 -1Q1 -10 8 -11Q13 -8 9 5Z', '#5f2a43')
    path('M-2 0L1 -6L3 -2L6 -6L9 3Z', '#ffe8bd')
    end()
  }
  path(
    'M-31 9Q-33 -21 -11 -24L-17 -28L-4 -27L-6 -32Q0 -31 7 -25Q30 -24 32 1L36 11L31 10L34 16Q17 28 0 25Q-21 27 -34 15L-31 11L-36 11Z',
    rad(-8, -16, 48, '#ffcb46', '#ff6e21', '#e93816', '#892036'),
    '#702239',
    1.8,
  )
  for (let s of [-1, 1]) {
    group(0, 0, s, 0, 1)
    path('M16 18Q27 12 29 -2L33 7L30 8L33 14Q23 21 11 21L17 15L10 16Z', v(0, 22, '#fff6ce', '#ffbc67'))
    end()
  }
  path('M-32 0C-29 -29 24 -36 32 -2', null, '#29224d', 9)
  path('M-32 -1C-29 -30 24 -37 32 -3', null, v(-25, -9, '#80fffc', '#1daace', '#1d6db8'), 6)
  path('M-22 -17Q0 -32 23 -17Q0 -28 -22 -17', '#dcffff')
  for (let s of [-1, 1]) {
    group(31 * s, 1, s, -s * 0.12, 1)
    rect(-5, -13, 11, 29, '#1b2248', 6, ink, 2)
    rect(-1, -11, 10, 24, h(0, 9, '#80fff4', '#06dedd', '#126eb1'), 5, '#1c366b', 1)
    rect(5, -6, 5, 14, '#ffcc21', 3)
    end()
  }
  path('M-17 -3Q-11 0 -6 -6L-2 -3L7 -10Q-1 2 -17 -3', '#ffb64f')
  path('M-11 12L-4 14L-1 10L5 13L13 10L7 16L10 16Q-3 22 -11 12', '#d43318')
  end()
  end()
}
function hud(n: number, total: number, score: number) {
  group(12, 11)
  rect(3, 4, 102, 29, '#28174866', 15)
  rect(3, 1, 102, 29, '#182654dc', 15, '#fcffeb', 2.4)
  group(19, 15, 1, 0.12)
  line(ink, 6, -9, -9, -9, 15)
  line('#ffd74b', 3, -9, -10, -9, 15)
  rect(-8, -10, 22, 16, snow, 1, ink, 1.6)
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 3; b++) if ((a + b) % 2 === 0) rect(-8 + a * 5.5, -10 + b * 5.33, 5.5, 5.33, ink)
  end()
  write(`${n} / ${total}`, 68, 17, 17, snow, ink, 2, true)
  end()
  group(616, 11)
  rect(9, 4, 113, 29, '#28174866', 15)
  rect(9, 1, 113, 29, '#182654df', 15, '#fcffeb', 2.4)
  coin(15, 15, 16, '')
  write(String(score).padStart(6, '0'), 75, 17, 19, '#fffbd4', ink, 2, true)
  end()
}
export function render(
  state: { route: number[]; seq: string; pos: number; points: number; dirty: boolean; gained: number },
  a = 1,
  wobble = 0,
) {
  const { route, seq, pos, points, dirty, gained } = state
  g.drawImage(mural, 0, 0, W, H)
  let hop = Math.sin(a * pi),
    t = 1 - (1 - a) ** 2,
    now = route[pos]!,
    prev = route[pos - 1]! || 0,
    dx = now - prev
  group(0, 0)
  railbed(t)
  function stretch(from: number, to: number, z: number, show: number) {
    let third = 0 - from - to
    group(0, 0)
    fade(show)
    gate(from, (from === 0 ? 0.5 : 0.68) * z, to > from ? 1 : -1)
    train(third, (third === 0 ? 0.84 : 1.04) * z)
    end()
  }
  if (pos < seq.length && a > 0.22) stretch(now, route[pos + 1]!, 0.38 + 0.62 * t, (a - 0.22) * 3.6)
  if (a < 0.39 && pos) stretch(prev, now, 1 / (1 - t * 0.84), 1 - Math.max(0, (a - 0.085) / 0.305))
  if (pos < seq.length) {
    group(0, 0)
    fade(a * 4)
    pickup(route[pos + 1]!, 1.085 * (0.75 + 0.25 * t), seq[pos]!, dirty, wobble)
    end()
  }
  let x = X + 225 * (prev + (now - prev) * t),
    y = 238 - hop * (Math.abs(dx) === 2 ? 49 : 20)
  if (a < 1) {
    for (let i = 0; i < 12; i++) {
      let u = (i + 1) * 0.072
      line(
        '#fffaad91',
        1 + hop * 2,
        x - (dx * 31 + 12) * hop,
        y - 4 - i * 3,
        x - (dx * 135 + 12) * hop * u,
        y + 2 - i * 3,
      )
    }
    for (let i = 0; i < 14; i++) {
      let theta = i * 2.39
      gleam(
        X + 161 * now + Math.cos(theta) * 108 * t,
        144 + Math.sin(theta) * 69 * t - 25 * t,
        hop * (4 + (i % 7)),
        i % 2 ? '#ffeb37' : '#fff',
      )
    }
  }
  courier(x, y, hop * 3, dx * 0.16 * hop, (pos - 1 + a * 3 - 2) * pi, now > 0)
  if (dusk) rect(0, 0, W, H, v(0, 260, '#de3b920c', '#ec28631c', '#65149634'))
  if (a < 1) {
    group(X + 159 * now, 114 - t * 50, 0.84 + 0.16 * hop)
    fade(Math.min(1, hop * 2))
    write('+' + gained, 0, 0, 24, '#fff45e', '#431949', 5, true)
    end()
  }
  end()
  hud(pos, seq.length, points)
}
