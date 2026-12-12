type View = {
  words: string[]
  index: number
  pos: number
  miss: boolean
  score: number
  clean: number
  attempted: number
}
type Win = { kind: 'win'; name: string; points: number }
export type Action = Win | { kind: 'pull' | 'miss' }
export type Effect = Action & { start: number; ms: number }
// Portraits run left to right across three rows in the transparent sheet.
const names = ['cod', 'tang', 'tuna', 'snapper', 'puffer', 'marlin', 'ray', 'bass', 'grouper']
const ink = '#634826',
  mint = '#168574',
  coral = '#c45132',
  paper = '#fff9dc'
const pi = Math.PI,
  tau = 2 * pi,
  min = Math.min,
  max = Math.max,
  cap = (t: number) => min(1, max(0, t))
export function renderer(g: CanvasRenderingContext2D, lake: HTMLImageElement, sheet: HTMLImageElement) {
  function text(
    str: string,
    x: number,
    y: number,
    size: number,
    fill = ink,
    weight = 600,
    align: CanvasTextAlign = 'center',
  ) {
    g.font = `${weight} ${size}px Fredoka, sans-serif`
    g.textAlign = align
    g.textBaseline = 'middle'
    g.fillStyle = fill
    g.fillText(str, x, y)
  }
  function dot(x: number, y: number, rx: number, ry: number, c: string | CanvasGradient, rot = 0) {
    g.beginPath()
    g.ellipse(x, y, rx, ry, rot, 0, tau)
    g.fillStyle = c
    g.fill()
  }
  function line(path: string, c: string | CanvasGradient, w: number) {
    g.lineWidth = w
    g.strokeStyle = c
    g.stroke(new Path2D(path))
  }
  function blob(path: string, c: string | CanvasGradient) {
    g.fillStyle = c
    g.fill(new Path2D(path))
  }
  function lift(fn: () => void, dy = 3, blur = 3) {
    g.save()
    g.shadowBlur = blur * 2
    g.shadowColor = 'rgba(38,79,75,.24)'
    g.shadowOffsetY = 2 * dy
    fn()
    g.restore()
  }
  function pill(x: number, y: number, w: number, h: number, c: string | CanvasGradient) {
    g.beginPath()
    g.roundRect(x, y, w, h, h * 0.49)
    g.fillStyle = c
    g.fill()
  }
  function star(x: number, y: number, r: number, c: string | CanvasGradient, angle = 0) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.beginPath()
    for (let j = 0; j < 10; j++) {
      const a = (j * pi) / 5 - pi / 2,
        s = j % 2 ? 0.57 * r : r
      g.lineTo(Math.cos(a) * s, Math.sin(a) * s)
    }
    g.closePath()
    g.fillStyle = c
    g.fill()
    g.strokeStyle = c
    g.lineWidth = r * 0.19
    g.stroke()
    g.restore()
  }
  function glint(x: number, y: number, r: number, c = '#fffde4') {
    g.save()
    g.translate(x, y)
    g.scale(r * 0.72, r)
    blob('M0 -1Q.12 -.16 1 0Q.14 .15 0 1Q-.15 .15 -1 0Q-.16 -.16 0 -1', c)
    g.restore()
  }
  function fish(name: string, x: number, y: number, w: number, angle = 0) {
    const id = names.indexOf(name)
    if (id < 0 || !sheet.naturalWidth) return
    const h = (w * 2) / 3
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.drawImage(sheet, (id % 3) * 512, Math.floor(id / 3) * 341, 512, 341, -w / 2, -h / 2, w, h)
    g.restore()
  }
  function dashboard({ index, words, score }: View) {
    g.save()
    g.translate(14, 12)
    lift(() => pill(0, 0, 176, 36, paper), 2)
    dot(19, 18, 14, 14, '#30b697')
    blob('M9 18Q13 9 22 16L28 13L27 18L28 23L22 20Q13 27 9 18', '#fffbe5')
    dot(14, 17, 1.05, 1.05, '#15836e')
    text(index + ' / ' + words.length, 53, 18, 17, ink)
    for (let j = 0; j < 4; j++) dot(78, 10 + j * 5, 1.03, 1.03, '#d6c5a3')
    star(95, 19, 9, '#e59131', -0.2)
    star(95, 17.4, 9, '#ffc53c', -0.2)
    dot(92, 15, 1.5, 1.25, '#fff6bd')
    text(score + ' pts', 135, 18, score > 999 ? 14 : 16)
    g.restore()
  }
  function target(n: string, at: number, bad: boolean, shake: number) {
    g.save()
    g.translate(605 + shake, 90)
    const cloud =
      'M-111 2C-111 -23 -88 -34 -61 -33Q-32 -37 7 -34C60 -36 111 -34 111 -1C112 24 89 34 56 33Q17 37 -28 34Q-37 40 -54 49Q-58 49 -56 44L-53 32C-90 33 -110 24 -111 2Z'
    lift(() => blob(cloud, paper), 3, 4)
    dot(-67, 5, 32, 21, '#f6ebc6')
    fish(n, -68, 0, 72, -0.07)
    const size = n.length > 6 ? 26 : 29
    g.font = `600 ${size}px Fredoka, sans-serif`
    const widths = Array.from(n, (ch) => g.measureText(ch).width),
      gap = 3
    const width = widths.reduce((a, b) => a + b, 0) + (n.length - 1) * gap
    let x = 31 - width / 2
    widths.forEach((w, i) => {
      if (i === at) {
        const c = bad ? coral : mint
        pill(x - 1.5, 15, w + 3, 3.6, c)
      }
      text(n[i]!, x + w / 2, -1, size, i < at ? '#62bda4' : i === at ? (bad ? coral : mint) : ink)
      x += w + gap
    })
    if (bad) {
      lift(() => pill(-15, -49, 91, 25, '#bd4e30'), 1, 1)
      text('Try “' + n[at] + '”', 30, -36, 16, '#fffdeb')
    }
    g.restore()
  }
  function ripple(x: number, y: number, r: number, alpha: number) {
    g.save()
    g.globalAlpha = alpha
    g.strokeStyle = '#f7fff3'
    g.lineWidth = 1.7
    for (const [a, b] of [
      [-0.5, 1.68],
      [1.84, 3.83],
      [4.13, 5.42],
    ] as const) {
      g.beginPath()
      g.ellipse(x, y, r, r * 0.32, -0.04, a, b)
      g.stroke()
    }
    g.restore()
  }
  function splash(x: number, y: number, t: number) {
    g.save()
    g.globalAlpha = 1 - t
    for (let j = 0; j < 9; j++) {
      let dx = (j % 2 ? -1 : 1) * (15 + j * 7),
        dy = ((j % 3) + 1) * 14 + 10
      dot(
        x + dx * t,
        y - dy * Math.sin(t * pi),
        3.6 - (j % 3) * 0.65,
        5 - (j % 3) * 0.75,
        '#f0ffff',
        dx * 0.014,
      )
    }
    g.restore()
  }
  function water(fraction: number, pulse: number, impact = 0) {
    const t = cap(fraction),
      burst = impact * (1 - impact) * 4
    const x = 548 - 191 * t,
      y = 174 - 17 * t - 5 * burst
    const tail = Math.sin(impact * tau) * 12
    g.save()
    g.translate(x + 8, y + 19)
    g.rotate(0.15 + 0.12 * Math.sin(impact * pi))
    const murk = g.createLinearGradient(0, -16, 0, 22)
    murk.addColorStop(0, '#03526880')
    murk.addColorStop(0.55, '#033c57bf')
    murk.addColorStop(1, '#0c66797d')
    blob(
      `M4 0C7 -16 36 -21 55 -13 Q70 -7 81 -4 Q88 -5 103 ${-12 + tail}Q98 ${tail} 104 ${11 + tail}Q87 5 81 4Q73 4 56 13C28 23 3 12 4 0`,
      murk,
    )
    blob('M26 -10Q37 -25 46 -18L40 -11M29 11Q38 22 45 19L40 12', '#07556c99')
    line('M20 -3Q29 -5 42 -4 M55 4L83 3', '#8ce4d458', 1.8)
    g.restore()
    const path = `M379 54Q${379 + (x - 379) * 0.42} ${151 - 37 * t} ${x} ${y - 26}`
    line(path, '#28635570', 2.8)
    line(path, '#fff8da', 1.35)
    dot(x, y + 4, 18, 5, '#03596455')
    ripple(x, y + 3, 22, 0.94)
    ripple(x, y + 3, 37, 0.58)
    if (pulse > 0 && pulse < 1) {
      ripple(x, y + 3, 35 + pulse * 44, 0.9 * (1 - pulse))
      splash(x, y, pulse)
    }
    const glaze = g.createRadialGradient(x - 5, y - 13, 1, x, y - 6, 14)
    glaze.addColorStop(0, '#ff9765')
    glaze.addColorStop(0.42, '#f65131')
    glaze.addColorStop(1, '#c4322b')
    line(`M${x} ${y - 27}L${x} ${y - 12}`, '#65381e', 3.8)
    dot(x, y - 26, 3.6, 3.6, '#fa693e')
    dot(x - 1, y - 27, 1.2, 1.2, '#ffecb7')
    dot(x, y - 5, 11.2, 11, '#fffbe5')
    blob(`M${x - 11.2} ${y - 5}a11.2 11 0 0 1 22.4 0q-11.2 5.7 -22.4 0`, glaze)
    dot(x - 4, y - 11, 3, 1.7, '#fff5ca', -0.5)
    dot(x, y + 5, 13.7, 1.25, '#ebffffde')
    glint(x - 40, y + 23, 6)
    glint(x + 32, y - 17, 4)
    glint(x - 24, y - 18, 3)
  }
  function prize(t: number, win: Win) {
    const r = cap(t),
      p = 1 - (1 - r) ** 3
    const x = 391 + 77 * p,
      y = 174 - 45 * p - 56 * Math.sin(p * pi)
    line(`M379 54Q382 78 ${x - 43} ${y - 7}`, '#3e796a8c', 2.7)
    line(`M379 54Q382 78 ${x - 43} ${y - 7}`, '#fff9d4', 1.3)
    if (r < 1) {
      splash(366, 160, r)
      ripple(367, 159, 30 + r * 81, 1 - r)
    }
    g.save()
    g.translate(x, y)
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12 + 0.17
      line(
        `M${62 * Math.cos(a)} ${51 * Math.sin(a)}l${(11 + (j % 3) * 3) * Math.cos(a)} ${(8 + (j % 3) * 4) * Math.sin(a)}`,
        '#fff6a1',
        3.2,
      )
    }
    lift(() => fish(win.name, 0, 0, 124 + 20 * p, 0.35 + 0.38 * Math.sin(r * pi)), 6, 6)
    g.restore()
    if (p > 0.32) {
      g.save()
      g.globalAlpha = cap((p - 0.32) * 2)
      g.translate(634, 132)
      g.rotate(-0.04)
      lift(() =>
        blob(
          'M-88 0C-88 -37 -63 -44 -8 -42C60 -48 90 -35 90 0C90 40 57 46 8 43C-49 46 -89 39 -88 0',
          paper,
        ),
      )
      text('Caught a ' + win.name, 0, -12, win.name.length >= 6 ? 20 : 22)
      text('+' + win.points + ' pts', 0, 15, 19, mint)
      g.restore()
    }
    glint(x + 53, y - 50, 10)
    glint(x - 51, y + 49, 7)
    glint(x + 76, y + 20, 5)
  }
  function journal({ index, words, score, clean, attempted }: View) {
    const pct = Math.round((clean / Math.max(1, attempted)) * 100)
    lift(
      () =>
        blob(
          'M335 127C334 23 365 8 458 11Q555 6 670 13C729 16 738 50 736 134C740 218 721 247 658 246Q534 252 416 246C346 248 329 213 335 127',
          paper,
        ),
      4,
      5,
    )
    const cx = 525
    text('Catch journal', cx, 39, 26, ink)
    text(index + ' fish  ·  ' + score + ' points  ·  ' + pct + '% first try', cx, 66, 16, mint)
    const cols = index === 9 ? 5 : index,
      w = cols === 3 ? 105 : 71
    for (let j = 0; j < index; j++) {
      const lower = j >= cols,
        per = lower ? index - cols : cols,
        x = cx + ((j % cols) - (per - 1) / 2) * w,
        y = index === 9 ? (lower ? 157 : 98) : 126
      const size = cols === 3 ? 99 : index === 9 ? 60 : 73
      dot(x, y, size * 0.48, size * 0.28, '#f6ebc6')
      fish(words[j]!, x, y - 1, size, -0.06)
      text(words[j]!, x, y + size * 0.32 + 6, index === 9 ? 13 : 15, ink, 550)
    }
    star(395, 39, 10, '#ffc53c', -0.22)
    star(657, 39, 10, '#ffc53c', 0.21)
  }
  return function paint(view: View, effect: Effect | null, now = performance.now()) {
    const { words, index, pos, miss } = view
    const word = words[index]
    g.setTransform(2, 0, 0, 2, 0, 0)
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.clearRect(0, 0, 750, 260)
    if (lake.naturalWidth) g.drawImage(lake, 0, 0, 750, 260)
    dashboard(view)
    const fx = effect,
      t = fx ? cap((now - fx.start) / fx.ms) : 1
    if (fx && fx.kind === 'win') {
      prize(t, fx)
      return
    }
    if (!word) {
      journal(view)
      return
    }
    const pulling = fx && fx.kind === 'pull',
      shaking = fx && fx.kind === 'miss'
    const fraction = (pos - (pulling ? (1 - t) ** 3 : 0)) / word.length
    water(fraction, pulling ? t : 0, pulling ? t : 0)
    target(word, pos, miss, shaking ? Math.sin(t * tau * 2) * (1 - t) * 5 : 0)
  }
}
