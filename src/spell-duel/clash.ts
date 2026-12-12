type Point = [number, number]
export type Effect = 'start' | 'miss' | 'hit' | 'cast'
type Frame = { won: boolean; event: Effect; index: number; pct: number }
export function theClash(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!,
    reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const A: Point = [283.2, 107.5],
    B: Point = [463.8, 112.3]
  const amber = '255,114,19',
    honey = '255,198,79',
    white = '255,248,215',
    ice = '63,188,255',
    sky = '166,239,255'
  const tau = 2 * Math.PI,
    sin = Math.sin,
    cos = Math.cos
  const mix = (a: number, b: number, t: number) => a + (b - a) * t,
    rgba = (v: string, a: number) => `rgba(${v},${Math.max(0, Math.min(1, a))})`
  let seed = 11
  function r() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  ctx.scale(2, 2)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  function halo(x: number, y: number, w: number, h: number, v: string, a: number) {
    if (a <= 0 || w <= 0 || h <= 0) return
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w, h)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, rgba(v, a))
    g.addColorStop(0.22, rgba(v, a * 0.59))
    g.addColorStop(0.56, rgba(v, a * 0.15))
    g.addColorStop(1, rgba(v, 0))
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  function stroke(points: Point[], v: string, a: number, w: number) {
    if (a <= 0 || w <= 0) return
    ctx.beginPath()
    ctx.moveTo(...points[0]!)
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]!)
    ctx.lineWidth = w
    ctx.strokeStyle = rgba(v, a)
    ctx.stroke()
  }
  function ring(x: number, y: number, rad: number, v: string, a: number, w: number, angle = 0, span = tau) {
    ctx.beginPath()
    ctx.arc(x, y, rad, angle, angle + span)
    ctx.lineWidth = w
    ctx.strokeStyle = rgba(v, a)
    ctx.stroke()
  }
  function spark(x: number, y: number, v: string, a: number, s: number) {
    halo(x, y, s * 3, s * 2.6, v, a * 0.6)
    ctx.beginPath()
    ctx.arc(x, y, s * 0.65, 0, tau)
    ctx.fillStyle = rgba(v, a)
    ctx.fill()
  }
  function beam(origin: Point, x: number, y: number, left: boolean, t: number, strength: number) {
    const [sx, sy] = origin
    if (strength <= 0.001) return
    const color = left ? amber : ice,
      center = left ? honey : sky,
      sign = left ? 1 : -1
    const len = Math.abs(x - sx),
      cx = (sx + x) * 0.5,
      cy = (sy + y) * 0.5
    halo(cx, cy, len * 0.87, 50, color, 0.27 * strength)
    halo(cx, cy, len * 0.8, 20, color, 0.4 * strength)
    halo(sx, sy, 52, 36, color, 0.46 * strength)
    for (let k = 0; k < 12; k++) {
      const pts: Point[] = []
      const off = r() * tau,
        radius = k < 2 ? 1.4 : k < 7 ? 3 + r() * 4 : 8 + r() * 9,
        amt = r() * 3 + 1.6
      let drift = 0
      for (let j = 0; j <= 55; j++) {
        let f = j / 55,
          m = sin(f * Math.PI),
          wave = sin(f * amt * Math.PI + off - 5 * t)
        drift = drift * 0.63 + (r() - 0.5) * (k < 2 ? 1.6 : 3.6)
        pts.push([mix(sx, x, f), mix(sy, y, f) + m * (wave * radius + drift + sin(f * 22 + off) * radius * 0.18)])
      }
      if (k === 0) {
        for (const [w, a] of [
          [19, 0.08],
          [11, 0.16],
          [7, 0.25],
          [3.2, 0.72],
          [1.35, 1],
        ] as const)
          stroke(pts, w < 3 ? white : color, a * strength, w)
      } else stroke(pts, k % 3 ? center : color, Math.max(0.13, 0.66 - k * 0.047) * strength, k < 5 ? 1.1 : 0.55)
    }
    for (let i = 0; i < 80; i++) {
      let f = (r() + t * 0.35) % 1,
        yy = mix(sy, y, f) + sin(f * Math.PI) * (r() - 0.5) * 43 * r() ** 0.66
      let xx = mix(sx, x, f),
        l = (3 + r() * 5) * sign
      stroke(
        [
          [xx, yy],
          [xx - l, yy + r() * 2 - 1],
        ],
        center,
        r() * 0.68 * strength,
        0.21 + r() * 0.65,
      )
    }
    halo(sx, sy, 35, 2, center, strength * 0.6)
    halo(sx, sy, 13, 14, center, strength * 0.88)
    halo(sx, sy, 5, 5, white, strength)
    spark(sx, sy, white, strength, 1.42)
    for (let i = 0; i < 14; i++) {
      const theta = r() * tau,
        dist = r() * 20
      stroke(
        [
          [sx + cos(theta) * dist, sy + sin(theta) * dist],
          [sx + cos(theta) * (dist * 0.69), sy + sin(theta) * (dist * 0.69)],
        ],
        center,
        r() * 0.97 * strength,
        0.6,
      )
    }
  }
  function sigil(x: number, y: number, t: number, kind: number, a: number, won: boolean) {
    if (a <= 0) return
    ctx.save()
    ctx.translate(x, y)
    const scale = won ? 1.02 : 0.66 + 0.39 * t
    ctx.scale(scale, scale)
    const rad = 35
    halo(0, 0, 96, 75, amber, a * 0.43)
    for (let j = 0; j < 3; j++) ring(0, 0, rad + j * 2, honey, a * [0.67, 0.18, 0.56][j]!, j === 1 ? 2 : 0.75)
    for (let i = 0; i < 32; i++) {
      let q = (i * Math.PI) / 16
      let h = i % 4 === 0 ? 7 : 2
      stroke(
        [
          [cos(q) * 39, sin(q) * 39],
          [cos(q) * (39 + h), sin(q) * (39 + h)],
        ],
        honey,
        a * 0.88,
        0.65,
      )
    }
    for (let i = 0; i < 4; i++) {
      let q = (i * Math.PI) / 2
      spark(cos(q) * 39, sin(q) * 39, white, a, 1.8)
    }
    if (won || kind === 2) {
      for (const dir of [-1, 1]) {
        ctx.save()
        ctx.scale(dir, 1)
        for (let i = 0; i < 12; i++) {
          const z = i / 11,
            end = 63 - 40 * z,
            yy = -32 + 45 * Math.pow(z, 0.84)
          ctx.beginPath()
          ctx.moveTo(0, 3)
          ctx.bezierCurveTo(20, -26 + z * 21, 40 - 25 * z, -6 + z * 18, end, yy)
          ctx.quadraticCurveTo(end - 8, yy + 14, 11, 3 + z * 12)
          ctx.lineTo(0, 8)
          ctx.closePath()
          ctx.fillStyle = rgba(honey, a * 0.085)
          ctx.fill()
          ctx.strokeStyle = rgba(i % 3 ? honey : white, a * (0.95 - 0.4 * z))
          ctx.lineWidth = i < 3 ? 1.35 : 0.76
          ctx.stroke()
        }
        ctx.restore()
      }
      stroke(
        [
          [0, -17],
          [6, 0],
          [0, 25],
          [-6, 0],
          [0, -17],
        ],
        white,
        a,
        1.5,
      )
      halo(0, 0, 18, 32, honey, a * 0.68)
      halo(0, 0, 6, 11, white, a)
    } else {
      const n = [8, 6, 9, 5, 7][kind]!
      for (let i = 0; i < n; i++) {
        const q = (i * tau) / n + t * 0.43
        ctx.save()
        ctx.rotate(q)
        stroke(
          [
            [0, 0],
            [9, -10],
            [0, -32],
            [-9, -10],
            [0, 0],
          ],
          honey,
          a * 0.83,
          0.92,
        )
        stroke(
          [
            [0, 0],
            [0, -23],
          ],
          white,
          a * 0.86,
          0.73,
        )
        spark(0, -22, honey, a, 2)
        ctx.restore()
      }
    }
    ctx.restore()
  }
  function paint(state: Frame, amount: number, t: number) {
    seed = 617 + state.index * 37
    const { won, event, index } = state
    const miss = event === 'miss',
      cast = event === 'cast' || won,
      pulse = event === 'start' ? 0 : Math.pow(1 - t, 3)
    const flash = cast ? Math.sin(t * Math.PI) : 0
    ctx.clearRect(0, 0, 750, 260)
    ctx.globalCompositeOperation = 'source-over'
    let x = 338 + 98 * amount,
      y = 110 - sin(amount * Math.PI) * 8
    if (cast && !won) {
      x = mix(x, 461, Math.max(0, 1 - t * t * 1.6))
    }
    if (miss) x -= 7 * sin(t * 4 * Math.PI) * pulse
    if (won) {
      x = 375
      y = 96
    }
    halo(375, 106, 188, 120, '10,20,29', won ? 0.88 : 0.57)
    halo(375, 6, 158, 44, '3,10,17', 0.9)
    if (won || miss || cast) halo(375, 195, 202, 65, '3,11,20', 0.78)
    ctx.globalCompositeOperation = 'lighter'
    if (!won) {
      beam(A, x, y, true, pulse, miss ? 1 - pulse * 0.46 : 1)
      beam(B, x, y, false, pulse, cast ? 1 - pulse : 1)
      halo(x - 7, y, 61, 52, amber, 0.85)
      halo(x + 7, y, 49, 54, ice, 0.8)
      halo(x, y, 40, 42, honey, 0.85)
      halo(x, y, 19, 22, white, 0.95)
      halo(x, y, 111, 1.6, honey, 0.6)
      halo(x, y, 1.9, 51, white, 0.68)
      halo(x, y, 24, 25, white, 0.39 + pulse * 0.22)
    } else {
      halo(...A, 45, 37, honey, 0.6)
      halo(...A, 9, 9, white, 0.95)
      halo(...B, 19, 21, sky, 0.45)
    }
    const burst = cast ? 1.6 : 1
    for (let i = 0; i < (cast ? 212 : 141); i++) {
      let a = r() * tau,
        dist = (r() ** 2 * 94 + 3) * (1 - pulse * 0.19 + flash * 0.77) * burst,
        dx = cos(a),
        dy = sin(a) * 0.75
      if (won) dist += 37
      const px = x + dx * dist,
        py = y + dy * dist + 0.0018 * dist * dist
      const tint = won || dx < 0 || r() < 0.4 ? (r() < 0.43 ? honey : amber) : sky
      const alpha = (r() * 0.68 + 0.31) * (1 - dist / 295),
        len = r() ** 3 * 12 + 1
      stroke(
        [
          [px, py],
          [px + dx * len, py + dy * len + 0.002 * len * dist],
        ],
        tint,
        alpha,
        0.2 + r() * 0.74,
      )
      if (i % 3 === 1) spark(px, py, tint, alpha, 0.42 + r() * 1.2)
    }
    for (let i = 0; i < 58; i++) {
      const px = r() * 750,
        py = r() * 260,
        rad = 1 + r() ** 4 * 7
      halo(px, py, rad, rad, r() < 0.7 ? honey : ice, r() * 0.41)
    }
    if (cast) sigil(375, won ? 96 : 101, t, index, won ? 1 : Math.min(1, (1 - t) * 2.9), won)
    if (cast && t < 1) {
      ring(375, 107, 10 + 110 * t, honey, (1 - t) * 0.64, 0.9)
      halo(375, 106, 133, 85, honey, pulse * 0.65)
    }
  }
  let frame = 0,
    current = 0
  return (state: Frame) => {
    cancelAnimationFrame(frame)
    const start = performance.now(),
      from = current
    const ms =
      state.event === 'start' || reduce.matches
        ? 0
        : state.won
          ? 825
          : state.event === 'cast'
            ? 930
            : state.event === 'miss'
              ? 340
              : 300
    function drawFrame(now: number) {
      const t = ms ? Math.min(1, Math.max(0, (now - start) / ms)) : 1
      current = mix(from, state.pct, 1 - Math.pow(1 - t, 3))
      paint(state, current, t)
      if (t < 1) frame = requestAnimationFrame(drawFrame)
    }
    drawFrame(start)
  }
}
