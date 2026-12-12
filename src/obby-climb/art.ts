type Point = [number, number]
type Position = [number, number, number]
type Transform = (x: number, y: number, z: number) => Position
type Paint = string | CanvasGradient
export interface Climb {
  text: string
  hits: number
  points: number
  first: number
  miss: boolean
  travel: number
  burst: number
  finish: number
  daylight: boolean
}
export function courseRenderer(pad: HTMLCanvasElement, state: Climb) {
  const c = pad.getContext('2d')!,
    TAU = 2 * Math.PI,
    { sin, cos, PI, abs, max, min, floor, round } = Math
  c.scale(2.4, 2.4)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const mix = (a: number, b: number, t: number) => a + (b - a) * t,
    clamp = (x: number, l = 0, h = 1) => min(h, max(l, x)),
    smooth = (t: number) => t * t * (3 - 2 * t)
  const lerp = (a: Position, b: Position, t: number): Position => [
    mix(a[0], b[0], t),
    mix(a[1], b[1], t),
    mix(a[2], b[2], t),
  ]
  function linear(x: number, y: number, X: number, Y: number, ...colors: string[]) {
    const g = c.createLinearGradient(x, y, X, Y)
    colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k))
    return g
  }
  function haze(x: number, y: number, r: number, inner: string, outer: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, inner)
    g.addColorStop(1, outer)
    return g
  }
  function poly(pts: Point[], fill: Paint | null, edge?: Paint | null, w = 1) {
    c.beginPath()
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.closePath()
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = w
      c.stroke()
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, fill: Paint, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, angle, 0, TAU)
    c.fillStyle = fill
    c.fill()
  }
  function mark(
    x: number,
    y: number,
    r: number,
    n: number,
    k: number,
    fill: Paint,
    stroke?: Paint | null,
    w?: number,
  ) {
    poly(
      Array.from({ length: n * 2 }, (_, i) => [
        x + sin((i * PI) / n) * r * (i % 2 ? k : 1),
        y - cos((i * PI) / n) * r * (i % 2 ? k : 1),
      ]),
      fill,
      stroke,
      w,
    )
  }
  function rect(x: number, y: number, w: number, h: number, fill: Paint) {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  const shades = new Map<string, string>()
  function shade(base: string, l: number) {
    const ix = round(l * 100),
      key = base + ix
    const cached = shades.get(key)
    if (cached) return cached
    const n = parseInt(base.slice(1), 16),
      rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    const s =
      '#' +
      rgb
        .map((v, i) =>
          round(
            clamp(
              ix >= 0
                ? mix(v, 255, ix / 100)
                : v * (1 + (ix / 100) * (1.12 - i * 0.18)) + (i === 2 ? -ix * 0.18 : 0),
              0,
              255,
            ),
          )
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    shades.set(key, s)
    return s
  }
  const stops = [
    '#79e514',
    '#ff252d',
    '#ff8c12',
    '#ffdc00',
    '#80ed16',
    '#00d89c',
    '#0ed6ff',
    '#2866fc',
    '#aa55fa',
    '#ff40a8',
    '#ff4031',
    '#ffa40a',
    '#ffe307',
    '#54ef45',
    '#00cccf',
    '#3474ff',
    '#9c48fd',
  ]
  const yaw = [
    0.84, 1.12, 0.83, 0.33, -0.04, -0.21, -0.11, 0.26, 0.8, 1.11, 0.7, 0.14, -0.16, -0.31, 0.22, 0.85, 0.66,
  ]
  let course: Position[] = []
  function layOut() {
    course = [[0, 0, 0]]
    for (let i = 0; i < state.text.length; i++) {
      const [x, y, z] = course[i]!,
        a = yaw[i]!
      course.push([x + 9.65 * sin(a), y + (0.5 + (i % 4 === 3 ? 0.26 : 0)), z + 9.65 * cos(a)])
    }
  }
  let camX: number, camY: number, camZ: number, camA: number, cs: number, sn: number
  function camera([x, y, z]: Position, a: number) {
    camX = x
    camY = y
    camZ = z
    camA = a
    cs = cos(a)
    sn = sin(a)
  }
  function view([x, y, z]: Position): Position {
    const X = x - camX,
      Z = z - camZ
    return [X * cs - Z * sn - 5.02, 5.55 + camY - y, 14 + X * sn + Z * cs]
  }
  function project(point: Position): Point {
    const [x, h, z] = view(point),
      q = 427 / max(0.15, z + 0.17 * h)
    return [375 + x * q, 130 + q * (h - 0.17 * z)]
  }
  function local([X, Y, Z]: Position, a = 0): Transform {
    const ca = cos(a),
      sa = sin(a)
    return (x, y, z) => [X + x * ca + z * sa, Y + y, Z - x * sa + z * ca]
  }
  function quad(T: Transform, pts: Position[], k: Paint | null, stroke?: Paint | null, w?: number) {
    poly(
      pts.map((p) => project(T(...p))),
      k,
      stroke,
      w,
    )
  }
  function ring(T: Transform, x: number, y: number, z: number, rx: number, rz: number, n = 24) {
    return Array.from({ length: n }, (_, i) =>
      project(T(x + rx * sin((TAU * i) / n), y, z + rz * cos((TAU * i) / n))),
    )
  }
  function solid(
    T: Transform,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    base: string,
    detail = 1,
  ) {
    const a = w / 2,
      b = d / 2,
      bot = y - h / 2,
      top = y + h / 2
    const pts: Point[] = [
        [-a, -b],
        [a, -b],
        [a, b],
        [-a, b],
      ],
      upper = pts.map(([u, v]) => project(T(x + u, top, z + v))),
      lower = pts.map(([u, v]) => project(T(x + u, bot, z + v)))
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        p = upper[i]!,
        q = upper[j]!,
        r = lower[i]!,
        s = lower[j]!
      if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) <= 0) continue
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        tilt = dx / Math.hypot(dx, dy),
        side = (p[1] - q[1]) / (abs(dx) * 0.35 + abs(dy) + 0.1)
      const f = clamp(-0.135 - 0.456 * side - 0.115 * (1 - tilt), -0.48, 0.12),
        edge = shade(base, f)
      const grad = detail
        ? linear(p[0], p[1], r[0], r[1], shade(base, f + 0.12), edge, shade(base, f - 0.13))
        : edge
      poly([p, q, s, r], grad, edge, 0.34)
      if (detail > 1) poly([p, q], null, '#ffffff5e', 0.92)
    }
    const side = (a: Point, b: Point, d: Point) =>
      (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])
    if (side(upper[0]!, upper[1]!, upper[2]!) < 0) {
      const l = shade(base, 0.16)
      poly(
        upper,
        detail ? linear(...upper[3]!, ...upper[1]!, shade(base, 0.32), shade(base, 0.07)) : l,
        detail > 1 ? '#ffffff97' : l,
        detail > 1 ? 0.98 : 0.34,
      )
    }
    if (side(lower[0]!, lower[1]!, lower[2]!) > 0) poly(lower, shade(base, -0.46))
  }
  function tube(
    T: Transform,
    x: number,
    y: number,
    z: number,
    profile: [number, number, number, number?][],
    col: string,
    n = 28,
  ) {
    let prev: Point[] | undefined
    for (const [h, rx, rz, k = 0] of profile) {
      const cur = ring(T, x, y + h, z, rx, rz, n)
      if (prev) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n,
            p = cur[i]!,
            q = cur[j]!,
            r = prev[i]!
          if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0) continue
          const a = ((i + 0.5) * TAU) / n
          const light = (q[1] - p[1]) / (abs(p[0] - q[0]) * 0.36 + abs(p[1] - q[1]) + 0.01)
          const lit = k - 0.075 - 0.45 * light + 0.08 * cos(a * 3)
          const paint = shade(col, lit)
          poly([p, q, prev[j]!, r], paint, paint, 0.56)
        }
      }
      prev = cur
    }
    if (prev) poly(prev, shade(col, 0.21), shade(col, 0.1), 0.4)
  }
  function inlay(
    T: Transform,
    w: number,
    d: number,
    y: number,
    fill: Paint | null,
    edge?: Paint | null,
    line = 1,
  ) {
    quad(
      T,
      [
        [-w, y, -d],
        [w, y, -d],
        [w, y, d],
        [-w, y, d],
      ],
      fill,
      edge,
      line,
    )
  }
  function studs(T: Transform, w: number, d: number, col: string, detail: boolean) {
    for (let j = 0; j < d; j++) {
      for (let i = 0; i < w; i++) {
        const x = i - (w - 1) * 0.5,
          z = (d - 1) * 0.5 - j,
          [cx, cy] = project(T(x, 0, z))
        if (cx < -25 || cx > 775 || cy > 288) continue
        const r = ring(T, x, 0.09, z, 0.28, 0.28, 10),
          b = ring(T, x, -0.015, z, 0.298, 0.298, 10)
        poly(b, shade(col, -0.3))
        poly(r, shade(col, 0.18), detail ? '#ffffff62' : null, 0.65)
      }
    }
  }
  function flag(T: Transform, x: number, z: number, h: number, s: number) {
    solid(T, x, h * 0.5, z, 0.105, h, 0.105, '#eff6ff')
    solid(T, x, h, z, 0.245, 0.245, 0.245, '#ffb409')
    const sign = project(T(x, h, z)),
      down = project(T(x, h - 1, z)),
      q = abs(down[1] - sign[1]) * 0.43 * s
    const left = sign[0] > 375 && sign[0] < 442 && view(T(x, h, z))[2] > 25 ? 5 : 0
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++)
        rect(
          sign[0] + (i - left) * q,
          sign[1] + q * (j + 0.38),
          q + 0.28,
          q + 0.28,
          (i + j) % 2 ? '#fff' : '#19243a',
        )
  }
  function drawPad(i: number, depth: number) {
    const a = i ? yaw[i - 1]! - 0.62 : 0.25,
      T = local(i ? course[i]! : [-0.44, 0, -0.98], a),
      near = depth < 32,
      goal = i === state.text.length
    const col = goal ? '#64ee28' : stops[i]!,
      w = i === 0 ? 8 : goal ? 9 : 6,
      d = i === 0 ? 6 : goal ? 8 : 5
    if (depth < 6) return
    const [cx, cy] = project(course[i]!)
    if (cx < -240 || cx > 960 || cy < -80) return
    const disk = !goal && i % 6 === 3
    if (disk) {
      tube(
        T,
        0,
        0,
        0,
        [
          [-1.4, 2.82, 2.82],
          [-1.27, 3, 3],
          [-0.18, 3, 3],
          [0, 2.91, 2.91, 0.36],
        ],
        col,
        near ? 40 : 20,
      )
      poly(ring(T, 0, 0.01, 0, 2.54, 2.54), null, '#fff8', near ? 2 : 0.8)
      poly(ring(T, 0, 0.03, 0, 2.21, 2.21), shade(col, 0.04))
    } else {
      const thick = goal || !i ? 1.9 : 1.32
      solid(T, 0, -thick / 2, 0, w, thick, d, col, 2)
      if (depth < 37) studs(T, w, d, col, near)
      if (i === 0) {
        const A = local([-0.08, 0, -0.61], -0.181)
        for (let u = 0; u < 2; u++)
          quad(
            A,
            [
              [1.33 + u * 0.91, 0.116, -0.96],
              [1.94 + u * 0.91, 0.116, 0],
              [1.33 + u * 0.91, 0.116, 0.96],
              [1.82 + u * 0.91, 0.116, 0.96],
              [2.44 + u * 0.91, 0.116, 0],
              [1.82 + u * 0.91, 0.116, -0.96],
            ],
            '#fff',
          )
      }
      if (goal) {
        for (let x = 0; x < 8; x++)
          for (let z = 0; z < 6; z++)
            quad(
              T,
              [
                [x - 4, 0.107, z - 3],
                [x - 3, 0.107, z - 3],
                [x - 3, 0.107, z - 2],
                [x - 4, 0.107, z - 2],
              ],
              (x + z) % 2 ? '#fff' : '#1d263b',
              null,
            )
        flag(T, 2.78, 2.8, 4.9, 1.06)
      } else if (i && i % 4 === 0) {
        inlay(T, 2.48, 1.99, 0.117, '#f8fff6')
        inlay(T, 2.19, 1.74, 0.121, '#65ec1a')
        quad(
          T,
          [
            [-1.41, 0.127, -0.04],
            [-0.45, 0.127, -1.12],
            [1.57, 0.127, 1.09],
            [1.18, 0.127, 1.48],
            [-0.48, 0.127, -0.29],
            [-1.02, 0.127, 0.34],
          ],
          '#fff',
        )
      }
    }
    if (i === floor(state.travel) + 1) {
      const light = state.miss ? '#ffeff4' : '#ffffff'
      if (disk) poly(ring(T, 0, 0.065, 0, 2.79, 2.79), null, light, 2.65)
      else inlay(T, w / 2 - 0.14, d / 2 - 0.14, 0.14, null, light, 2.55)
    }
  }

  function clouds(x: number, y: number, r: number, day: boolean, scale = 1) {
    c.save()
    c.translate(x, y)
    c.scale(r, r * scale)
    const white = day ? '#ffffff' : '#fff7ce',
      base = day ? '#91d4ff' : '#fe968c'
    oval(0, 0.12, 1.035, 0.326, linear(0, -0.05, 0, 0.45, white, base))
    for (const [u, v, a] of [
      [-0.84, 0.07, 0.31],
      [0.9, 0.08, 0.27],
      [0.53, -0.09, 0.53],
      [-0.52, -0.03, 0.55],
      [-0.13, -0.16, 0.74],
      [0.46, 0.135, 0.32],
      [-0.34, 0.125, 0.48],
      [0.01, 0.225, 0.37],
      [-0.718, 0.2, 0.26],
    ] as const) {
      const g = c.createRadialGradient(
        u - a * 0.18,
        v - a * 0.4,
        a * 0.22,
        u - a * 0.01,
        v - a * 0.29,
        a * 1.165,
      )
      g.addColorStop(0, white)
      g.addColorStop(0.55, shade(white, -0.012))
      g.addColorStop(1, base)
      oval(u, v, a * 0.97, a * 0.785, g)
    }
    c.restore()
  }
  function sky(t: number) {
    const day = state.daylight
    rect(
      0,
      0,
      750,
      260,
      day
        ? linear(0, 0, 0, 260, '#158cff', '#5dc6ff', '#c1efff', '#5ac6ff', '#2992fa')
        : linear(0, 0, 0, 260, '#775ade', '#ff9590', '#ffdd97', '#ffa28c', '#977fe6'),
    )
    const shift = camA * 49 - t * 1.8
    oval(
      600 - shift * 0.35,
      15,
      142,
      142,
      haze(600 - shift * 0.35, 15, 142, day ? '#fffee67d' : '#fffcb6cc', '#ffffff00'),
    )
    for (let i = -2; i < 12; i++) {
      let a = sin(i * 94.11)
      clouds(i * 103 - shift * 0.37, 111 + 18 * a, 65 + a * 19, day, 0.53)
    }
    rect(0, 51, 750, 105, linear(0, 51, 0, 156, '#ffffff00', day ? '#d6f9ffbf' : '#ffe2bdd0', '#ffffff00'))
    for (const [x, y, r] of [
      [-28, 203, 114],
      [127, 239, 93],
      [345, 287, 118],
      [499, 256, 69],
      [695, 256, 121],
      [840, 176, 83],
    ] as const)
      clouds(x - shift * 0.62, y, r, day, 0.77)
    for (const [x, y, r] of [
      [-14, 42, 51],
      [195, 38, 48],
      [490, 18, 27],
      [751, 47, 71],
    ] as const)
      clouds(x - shift * 0.36, y, r, day, 0.38)
  }
  function distantBox(x: number, y: number, w: number, h: number, d: number, base: string) {
    const top: [Point, Point, Point, Point] = [
      [x - w * 0.5, y],
      [x + w * 0.34, y + d * 0.34],
      [x + w * 0.5, y - d * 0.68],
      [x - w * 0.33, y - d],
    ]
    const [a, b, e] = top,
      lo = ([x, y]: Point): Point => [x, y + h]
    poly([a, b, lo(b), lo(a)], linear(x, y, x, y + h, shade(base, -0.05), shade(base, -0.26)))
    poly([b, e, lo(e), lo(b)], shade(base, -0.43))
    poly(top, shade(base, 0.2))
  }
  function park(x: number, y: number, s: number) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    distantBox(0, 23, 61, 18, 10, '#926446')
    distantBox(0, 12, 94, 19, 18, '#bb7645')
    distantBox(0, 3, 107, 18, 21, '#b77b4a')
    distantBox(0, -3, 114, 12, 24, '#73d32e')
    for (const [u, v, z] of [
      [-25, -9, 0.85],
      [6, -13, 1.2],
      [29, -1, 0.58],
    ] as const) {
      c.save()
      c.translate(u, v)
      c.scale(z, z)
      oval(1, 0, 14, 3, '#1a72434a')
      distantBox(0, -29, 7, 29, 3, '#9d673f')
      distantBox(0, -38, 28, 22, 10, '#20ab4b')
      distantBox(-2, -52, 21, 17, 8, '#62d822')
      distantBox(-4, -55, 14, 5, 5, '#96ed33')
      c.restore()
    }
    c.restore()
  }
  function balloon(x: number, y: number, s: number, red: string) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    for (let j of [-1, 1])
      poly(
        [
          [j * 5, 16],
          [j * 2.8, 26],
        ],
        null,
        '#504154',
        0.85,
      )
    distantBox(0, 24, 8, 6, 1, '#d07a36')
    for (let i = 0; i < 8; i++) {
      const p = -cos((i * PI) / 8),
        q = -cos(((i + 1) * PI) / 8),
        base = i % 2 ? '#fff5ce' : red
      const k = linear(0, -17, 0, 19, shade(base, 0.36), base, shade(base, -0.28))
      c.beginPath()
      c.moveTo(0, -17)
      c.bezierCurveTo(p * 21, -17, p * 19, 2, p * 5, 17)
      c.lineTo(q * 5, 17)
      c.bezierCurveTo(q * 19, 2, q * 21, -17, 0, -17)
      c.fillStyle = k
      c.fill()
      c.lineWidth = 0.3
      c.strokeStyle = k
      c.stroke()
    }
    c.restore()
  }
  function distance(t: number) {
    const scroll = camA * 46 - t * 1.8
    c.save()
    c.globalAlpha = 0.86
    const sl = scroll * 0.35
    for (let j = 0; j < 7; j++) {
      c.beginPath()
      c.arc(16 - sl, 150, 81 - j * 4.7, PI, TAU)
      c.lineWidth = 5.25
      c.strokeStyle = ['#ff5777', '#ff9330', '#ffe741', '#76e444', '#36dfed', '#4879ff', '#a764ff'][j]!
      c.stroke()
    }
    for (let i = 0; i < 10; i++) distantBox(-6 + 13 * i - sl, 165 - 6.7 * i, 18, 5, 4, stops[(i + 4) % 10]!)
    park(128 - sl, 101, 0.54)
    park(736 - sl, 144, 0.67)
    for (let i = 0; i < 6; i++)
      distantBox(675 + i * 21 - sl, 158 - i * 3, 17, 5, 6, i % 2 ? '#fefaff' : '#fa3348')
    balloon(323 - scroll * 0.22, 30, 0.76, '#ff3f4d')
    balloon(675 - scroll * 0.21, 69, 0.65, '#ec2564')
    c.restore()
  }
  function hero(position: Position, heading: number, fly: number, celebrate: boolean, lean: number) {
    const a = heading,
      S = local(position, a)
    const bent =
      (px: number, py: number, pz: number, ang: number, roll = 0): Transform =>
      (x, y, z) => {
        let v = y * cos(ang) - z * sin(ang)
        return S(
          px + x * cos(roll) - v * sin(roll),
          py + v * cos(roll) + x * sin(roll),
          pz + y * sin(ang) + z * cos(ang),
        )
      }
    const T = bent(0, 0, 0, lean)
    const yellow = '#ffb912',
      blue = '#1884ff',
      navy = '#213050',
      skin = '#ffcc54',
      white = '#f7fcff',
      hair = '#532721',
      red = '#ff5015'
    function leg(s: number) {
      const L = bent(0.455 * s, 1.615, 0, -s * (0.085 + fly * 0.99))
      solid(L, 0, -0.51, 0, 0.876, 1.16, 0.91, '#344d88')
      solid(L, 0, -0.21, 0, 0.89, 0.47, 0.955, '#324681')
      solid(L, 0, -1.27, 0.084, 0.92, 0.52, 1.12, navy, 2)
      solid(L, 0, -1.49, 0.084, 0.94, 0.2, 1.156, white, 2)
      solid(L, 0, -1.2, 0.08, 0.932, 0.16, 1.13, red)
      solid(L, 0, -0.984, 0, 0.915, 0.11, 1.045, '#8da7df')
    }
    function arm(s: number) {
      const A = bent(
        1.34 * s,
        3.04,
        0.04,
        s * (0.07 + 0.38 * fly),
        s * (0.032 + fly * 2.05 + (celebrate ? 2.26 : 0)),
      )
      solid(A, 0, -0.91, 0, 0.804, 1.41, 0.91, skin, 2)
      solid(A, 0, -1.03, 0, 0.83, 0.23, 0.94, navy)
      solid(A, 0, -0.965, 0, 0.846, 0.11, 0.95, yellow)
      solid(A, 0, -0.187, 0, 0.871, 1.02, 1, blue, 2)
      solid(A, 0, -0.606, 0, 0.885, 0.146, 1.012, white)
      if (fly > 0.74 || celebrate) {
        solid(A, 0, -1.355, 0, 0.804, 0.517, 0.91, skin, 2)
        solid(A, 0, -1.036, 0, 0.84, 0.195, 0.939, navy)
      }
    }
    function pack() {
      for (const s of [-1, 1]) {
        solid(T, 0.61 * s, 2.74, -0.025, 0.236, 1.38, 1.07, navy)
        solid(T, 0.61 * s, 3.357, -0.035, 0.15, 0.12, 1.02, '#474e7a')
      }
      solid(T, 0, 2.51, -0.642, 1.45, 1.62, 0.54, '#712f25', 2)
      solid(T, 0, 2.51, -0.77, 1.4, 1.58, 0.506, red, 2)
      solid(T, 0, 2.992, -0.809, 1.345, 0.548, 0.494, '#ff8025', 2)
      solid(T, 0, 2.23, -1.049, 1.236, 0.743, 0.224, '#f34914', 2)
      solid(T, 0, 2.52, -1.157, 1.18, 0.085, 0.07, navy)
      solid(T, 0.421, 2.432, -1.207, 0.082, 0.194, 0.057, yellow)
      quad(
        T,
        [
          [-0.04, 3.19, -1.066],
          [0.264, 3.19, -1.066],
          [0.05, 2.973, -1.066],
          [0.222, 2.973, -1.066],
          [-0.249, 2.68, -1.066],
          [-0.075, 2.91, -1.066],
          [-0.27, 2.91, -1.066],
        ],
        '#fffbea',
      )
      for (const s of [-1, 1]) solid(T, 0.32 * s, 1.99, -1.188, 0.304, 0.09, 0.06, yellow)
    }
    function head() {
      const H = local(T(0, 3.405, 0), a + (celebrate ? -0.12 : 0.126))
      tube(
        H,
        0,
        0,
        0,
        [
          [-0.05, 0.54, 0.54],
          [0.073, 0.744, 0.719, 0.01],
          [0.16, 0.775, 0.759],
          [1.06, 0.78, 0.76],
          [1.15, 0.64, 0.64, 0.14],
        ],
        skin,
      )
      if (celebrate) {
        for (const s of [-1, 1]) {
          let [u, v] = project(H(0.29 * s, 0.705, 0.709))
          oval(u, v, 3.4, 5.5, '#251525')
          oval(u - 1.1, v - 1.91, 1.18, 1.56, white)
          ;[u, v] = project(H(0.468 * s, 0.445, 0.594))
          oval(u, v, 3.7, 1.93, '#ff8457')
        }
        quad(
          H,
          [
            [-0.268, 0.49, 0.762],
            [-0.11, 0.445, 0.78],
            [0.109, 0.45, 0.78],
            [0.259, 0.495, 0.762],
            [0.165, 0.29, 0.752],
            [0, 0.215, 0.76],
            [-0.15, 0.284, 0.752],
          ],
          '#42242d',
        )
        quad(
          H,
          [
            [-0.188, 0.447, 0.774],
            [0.182, 0.446, 0.774],
            [0.141, 0.368, 0.778],
            [-0.145, 0.368, 0.778],
          ],
          white,
        )
      }
      if (!celebrate) {
        solid(H, 0, 0.89, -0.376, 1.54, 0.51, 0.95, hair, 1)
        for (const [x, y, z] of [
          [-0.56, 0.609, -0.51],
          [-0.27, 0.54, -0.713],
          [0.084, 0.587, -0.72],
          [0.395, 0.488, -0.692],
          [0.644, 0.61, -0.471],
        ] as const)
          solid(H, x, y, z, 0.341, 0.55, 0.29, shade(hair, x / 12), 1)
      }
      for (const s of [-1, 1]) {
        solid(H, 0.741 * s, 0.77, 0.061, 0.182, 0.62, 0.583, hair)
        solid(H, 0.81 * s, 0.951, 0.0, 0.122, 0.82, 0.254, '#35355c')
        solid(H, 0.828 * s, 0.63, 0.03, 0.285, 0.726, 0.636, '#1e2041', 2)
        solid(H, 0.987 * s, 0.64, 0.032, 0.11, 0.52, 0.475, '#515e88', 1)
        solid(H, 1.057 * s, 0.646, 0.034, 0.059, 0.35, 0.327, '#ffbc14', 2)
      }
      tube(
        H,
        0,
        1.174,
        0.516,
        [
          [-0.15, 0.85, 0.79],
          [-0.037, 0.94, 0.844, 0.04],
        ],
        '#f78912',
      )
      tube(
        H,
        0,
        1.16,
        0,
        [
          [-0.038, 0.932, 0.921],
          [0.09, 0.943, 0.934, 0.12],
          [0.33, 0.85, 0.855, 0.06],
          [0.515, 0.649, 0.628, 0.11],
          [0.648, 0.4, 0.399, 0.17],
          [0.714, 0.132, 0.14, 0.22],
        ],
        yellow,
        32,
      )
      tube(
        H,
        0,
        1.917,
        0,
        [
          [-0.077, 0.145, 0.145],
          [0.01, 0.125, 0.125],
        ],
        red,
        12,
      )
      if (!celebrate) {
        solid(H, 0, 1.237, -0.904, 0.755, 0.17, 0.119, '#ed7e0e', 1)
        for (let i = -1; i <= 1; i++) solid(H, 0.19 * i, 1.235, -0.973, 0.07, 0.073, 0.023, '#863716', 0)
      } else {
        const p = project(H(0, 1.521, 0.842))
        mark(...p, 6.1, 5, 0.51, white, '#ef6d0a', 1.4)
      }
    }
    leg(-1)
    leg(1)
    arm(-1)
    solid(T, 0, 2.443, 0, 1.814, 1.815, 0.981, blue, 2)
    solid(T, 0, 1.689, 0, 1.826, 0.198, 1.012, '#174886')
    if (!celebrate) pack()
    else {
      for (const s of [-1, 1]) solid(T, 0.633 * s, 2.732, 0.51, 0.256, 1.25, 0.1, navy)
      quad(
        T,
        [
          [-0.24, 3.1, 0.55],
          [0.17, 3.1, 0.55],
          [-0.04, 2.743, 0.55],
          [0.287, 2.743, 0.55],
          [-0.247, 2.08, 0.55],
          [-0.093, 2.529, 0.55],
          [-0.412, 2.529, 0.55],
        ],
        white,
      )
    }
    arm(1)
    head()
  }
  function letter(
    s: string,
    x: number,
    y: number,
    size: number,
    k: Paint = '#fff',
    align: CanvasTextAlign = 'center',
    stroke = 3,
  ) {
    c.save()
    c.translate(x, y)
    c.font = '1000 ' + size + 'px "Arial Black", "Arial Rounded MT Bold", Arial, sans-serif'
    c.textAlign = align
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    c.strokeStyle = '#14243f'
    c.lineWidth = stroke * 2
    c.strokeText(s, 0, size * 0.124)
    c.strokeText(s, 0, 0)
    c.fillStyle = k
    c.fillText(s, 0, 0)
    c.restore()
  }
  function target(i: number) {
    const [x, y] = project(course[i]!)
    const H = y - 84,
      bad = state.miss
    if (bad) letter('Try again', x, H - 43, 17, '#fff3c6', 'center', 2.4)
    if (!bad) {
      mark(x - 33, H + 2, 6.8, 4, 0.24, '#fffad0', '#ffa917', 1.15)
      mark(x + 30, H - 14, 4, 4, 0.27, '#ffffd4', '#ffa917', 0.86)
    }
    const g = linear(
      0,
      -20,
      0,
      18,
      bad ? '#ffffd8' : '#fff',
      bad ? '#ff977d' : '#fff',
      bad ? '#ff675b' : '#c7f7ff',
    )
    letter(state.text[i - 1]!.toUpperCase(), x, H, 53, g, 'center', 4.6)
    c.save()
    c.translate(x, y - 34)
    const arrow: Point[] = [
      [-14, -9],
      [-7, -9],
      [-7, -14],
      [7, -14],
      [7, -9],
      [14, -9],
      [0, 5],
    ]
    poly(
      arrow.map(([x, y]) => [x, y + 2.3]),
      '#462530',
      '#23314c',
      4.5,
    )
    poly(arrow, linear(0, -13, 0, 4, '#fff875', bad ? '#ff633a' : '#ffbd00'), '#152439', 3)
    c.restore()
  }
  function hud() {
    const n = state.text.length
    c.save()
    c.translate(18, 13)
    poly(
      [
        [1, 1],
        [1, 20],
      ],
      null,
      '#1d2844',
      4,
    )
    poly(
      [
        [1, 1],
        [1, 20],
      ],
      null,
      '#fff',
      1.5,
    )
    poly(
      [
        [2, 1],
        [20, 1],
        [20, 13],
        [2, 13],
      ],
      '#fff',
      '#15243f',
      3.35,
    )
    for (let u = 0; u < 4; u++)
      for (let v = 0; v < 3; v++) if ((u + v) % 2 === 0) rect(2 + 4.5 * u, 1 + 4 * v, 4.5, 4, '#18243d')
    letter(state.hits + ' / ' + n, 29, 11, 20, '#fff', 'left', 2.5)
    const w = 102 / n
    for (let j = 0; j < n; j++) {
      rect(-2 + j * w, 30, w, 8, '#1b3355')
      rect(-2 + j * w + 1, 31.4, w - 1.75, 4.8, j < state.hits ? '#a4ff39' : '#d5eeff')
    }
    c.restore()
    const x = 731
    letter(String(state.points), x, 24, 22, '#fff', 'right', 2.7)
    const k = x - String(state.points).length * 13.2 - 20
    mark(k, 25, 14.8, 5, 0.57, '#d78100', '#16213a', 3.3)
    mark(k, 23, 14.2, 5, 0.56, linear(k, 9, k, 35, '#ffffad', '#ffe01b', '#ffa400'), '#1a2945', 2.36)
    mark(k - 2, 19, 4.6, 4, 0.27, '#fff')
  }
  function sparks(x: number, y: number, b: number, won: boolean) {
    if (b >= 1 || b < 0) return
    c.save()
    c.globalAlpha = min(1, (1 - b) * 3)
    for (let j = 0; j < (won ? 46 : 10); j++) {
      const u = sin(j * 25.9),
        v = cos(j * 13.19),
        px = x + u * (won ? 345 : 82) * (0.45 + b * 0.65),
        py = y - (won ? 160 : 48) * (b * 2 - b * b * 1.7) * (0.42 + 0.58 * abs(v)) + (won ? 120 * v : 10 * v)
      if (won) {
        c.save()
        c.translate(px, py)
        c.rotate(j + b * 4)
        rect(-2, -4, 5, 9, stops[1 + (j % 10)]!)
        c.restore()
      } else mark(px, py, 5.3 * (1 - b * 0.7), 4, 0.33, '#fffec7', '#ffea79', 1.4)
    }
    c.restore()
  }
  function render(now: number) {
    const i = floor(state.travel),
      j = min(i + 1, state.text.length),
      t = state.travel - i,
      hop = sin(PI * t),
      a = yaw[i]!,
      b = yaw[j]!
    const dir =
      mix(i === state.text.length ? yaw[i - 1]! : a, j === state.text.length ? yaw[j - 1]! : b, smooth(t)) -
      0.84
    const p = lerp(course[i]!, course[j]!, smooth(t)),
      won = i === state.text.length
    const follow = lerp(course[i]!, course[j]!, smooth(t) * (0.44 + 0.56 * t))
    follow[1] += 0.45 * hop
    camera(follow, dir)
    sky(state.travel)
    distance(state.travel)
    if (won && state.finish > 0) sparks(369, 165, (now - state.finish) / 970, true)
    const visible = course
      .map((pt, k): Point => [k, view(pt)[2]])
      .filter(([, z]) => z > 6)
      .sort((a, b) => b[1] - a[1])
    for (const [k, depth] of visible) {
      c.save()
      c.globalAlpha = clamp(1 - (depth - 45) / 205, 0.57, 1)
      drawPad(k, depth)
      c.restore()
    }
    const T = local(p, dir)
    if (hop < 0.7) {
      for (let k = 3; k >= 0; k--)
        poly(
          ring(T, 0.15, 0.162, -0.112, 1.245 + 0.166 * k, 0.77 + 0.104 * k),
          `rgba(25,21,56,${0.17 * (1 - hop * 1.3)})`,
        )
    }
    const apex = hop * 1.58
    const duck = state.burst < 0 ? 0 : sin(clamp((now - state.burst) / 170) * PI) * 0.21
    hero(
      [p[0], p[1] + 0.15 + apex - duck, p[2]],
      won ? dir + PI - 0.25 : dir + 0.405 + 0.048 * sin(1.7 * state.travel) + 0.21 * hop,
      hop,
      won,
      0.031 + 0.061 * hop,
    )
    if (!won && state.hits < state.text.length && (state.hits === i || (state.hits === j && t > 0.7))) {
      c.save()
      c.globalAlpha = state.hits === i ? 1 : clamp((t - 0.7) * 3.333)
      target(state.hits + 1)
      c.restore()
    }
    hud()
    if (state.burst >= 0) sparks(232, 216, (now - state.burst) / 415, false)
    if (won) {
      letter('Summit', 528, 91, 42, '#ffe524', 'center', 3.8)
      letter(state.points + ' points', 528, 138, 24, '#fff', 'center', 2.65)
      letter(state.first + ' of ' + state.hits + ' first try', 528, 173, 18, '#fff', 'center', 2.2)
    }
  }
  return { layOut, render }
}
