import { needsShift, baseKey } from '../keyboard'
export const canvas = document.createElement('canvas')
canvas.width = 375
canvas.height = 130
canvas.setAttribute('aria-hidden', 'true')
const ctx = canvas.getContext('2d', { alpha: false })!
const ink = '#100f23',
  night = '#1b1930',
  white = '#fffbd7',
  gold = '#ffd460',
  litGold = '#fff4a2',
  burn = '#a65231',
  bronze = '#653040',
  cx = 187
export const halls = [
  {
    name: 'Bell Hall',
    short: 'Ring, Bell!',
    long: 'Ring twice, Bell!',
    stone: '1b2238 24354c 324960 49637a 71939e a6c2b4',
    tile: '2a4255 466776 557b83 668c8e 83aaa0',
    water: '102641 124977 167da2 2eafbd 72eee3',
    cloth: '4a1835 872541 b63944 e05c47',
    gem: '13b4ab 6dffe1',
    tint: '#1e3047',
  },
  {
    name: 'Ice Well',
    short: 'Is it Dawn?',
    long: 'Is the Well awake?',
    stone: '192143 222758 363e77 4f67a0 74a1cf b7e5f9',
    tile: '2f4277 435994 546fa8 6484b7 8dbcd9',
    water: '0b1f47 123c92 236ed3 39bbeb a0fbff',
    cloth: '191842 33296d 453fa0 686ad1',
    gem: '388de9 85f2ff',
    tint: '#202952',
  },
  {
    name: 'Kiln',
    short: 'Ash & Oak.',
    long: 'Ash & Oak, rise.',
    stone: '2a1629 3e2136 5c3241 854748 b67252 d9ac76',
    tile: '3e2637 65404b 835355 965f59 c68666',
    water: '54132c 96252b ca4126 ff7c2b ffd863',
    cloth: '25182f 443149 5c4251 985c53',
    gem: 'ed5228 fff392',
    tint: '#421f36',
  },
  {
    name: 'Lily Court',
    short: 'Wake, Lily!',
    long: "Lily, it's time!",
    stone: '182436 1d373c 2b5351 437467 79a471 bfcd86',
    tile: '284b4a 436957 58855c 74a468 9abb79',
    water: '122d44 155757 188071 33b983 8cfac3',
    cloth: '291840 652d57 9e426a da6c88',
    gem: '89c637 ddff85',
    tint: '#153638',
  },
  {
    name: 'Moon Vault',
    short: 'Moon, shine!',
    long: 'Moon, light the way!',
    stone: '241a42 352554 49366a 6d5087 9779ab cca4bf',
    tile: '422958 624370 7c5984 966c95 c19fbe',
    water: '311b5e 422889 7643bc b873e0 efbfff',
    cloth: '151e43 1a3b67 215989 388dae',
    gem: 'cc85ff fff295',
    tint: '#312345',
  },
]
type Palette = string[]
const colours = (codes: string) => codes.split(' ').map((code) => '#' + code)
let s: Palette, t: Palette, w: Palette, c: Palette, g: Palette, kind: number
const ground = document.createElement('canvas')
ground.width = 375
ground.height = 130
let pen = ctx
function rect(x: number, y: number, width: number, height: number, col: string | CanvasGradient) {
  pen.fillStyle = col
  pen.fillRect(x, y, width, height)
}
function pixel(x: number, y: number, col: string) {
  rect(x, y, 1, 1, col)
}
function line(x: number, y: number, X: number, Y: number, col: string) {
  let n = Math.max(1, Math.abs(x - X), Math.abs(y - Y))
  for (let i = 0; i <= n; i++) pixel(Math.round(x + ((X - x) * i) / n), Math.round(y + ((Y - y) * i) / n), col)
}
function oval(x: number, y: number, a: number, b: number, col: string) {
  for (let v = -b; v <= b; v++) {
    const d = Math.round(a * Math.sqrt(1 - (v * v) / (b * b)))
    rect(x - d, y + v, d * 2 + 1, 1, col)
  }
}
function lozenge(x: number, y: number, d: number, col: string) {
  for (let i = -d; i <= d; i++) {
    const a = d - Math.abs(i)
    rect(x - a, y + i, 2 * a + 1, 1, col)
  }
}
function light(x: number, y: number, d: number, a: string, b: string) {
  const glow = pen.createRadialGradient(x, y, 0, x, y, d)
  glow.addColorStop(0, a)
  glow.addColorStop(0.52, b)
  glow.addColorStop(1, '#ff8b3300')
  rect(x - d, y - d, d * 2, d * 2, glow)
}
function rand(x: number, y: number, n = 0) {
  let u = (Math.imul(374761393, x + 3) + Math.imul(668265263, y + 7) + n * 1013) | 0
  u = Math.imul(u ^ (u >>> 13), 1274126177)
  return (u ^ (u >>> 16)) >>> 0
}
function star(x: number, y: number, col: string, d = 2) {
  rect(x - d, y, d * 2 + 1, 1, col)
  rect(x, y - d, 1, d * 2 + 1, col)
  pixel(x, y, white)
}
function block(x: number, y: number, W: number, H: number, a: Palette, shade = 3) {
  rect(x, y, W, H, a[0]!)
  rect(x + 1, y, W - 2, H - 1, a[1]!)
  rect(x + 1, y, W - 2, H - 3, a[shade]!)
  rect(x + 1, y, 1, H - 3, a[shade + 1]!)
  rect(x + 1, y, W - 2, 1, a[shade + 1]!)
  rect(x + 2, y + 1, W - 4, 1, a[shade]!)
  rect(x + W - 2, y + 1, 1, H - 3, a[2]!)
  rect(x + 2, y + H - 3, W - 4, 1, a[2]!)
  pixel(x + 1, y, a[2]!)
  pixel(x + 2, y + 1, a[shade + 1]!)
  pixel(x + W - 2, y, a[2]!)
  pixel(x + 1, y + H - 3, a[2]!)
}
function tile(x: number, y: number) {
  const v = rand(x, y, kind)
  rect(x, y, 18, 16, t[0]!)
  rect(x + 1, y, 17, 15, t[1]!)
  rect(x + 1, y, 16, 14, t[2]!)
  rect(x + 1, y + 1, 15, 1, t[3]!)
  rect(x + 2, y, 14, 1, t[3]!)
  rect(x + 1, y + 2, 1, 11, t[3]!)
  rect(x + 3, y + 2, 7 + (v % 5), 1, t[3]!)
  rect(x + 2, y + 14, 14, 1, t[1]!)
  pixel(x + 16, y, t[1]!)
  pixel(x + 1, y, t[1]!)
  rect(x + 14, y + 12, 2, 2, t[1]!)
  pixel(x + 13, y + 13, t[1]!)
  rect(x + 2, y + 1, (v % 5) + 2, 1, t[4]!)
  if (v % 6 === 0) {
    line(x + 13, y, x + 10, y + 3, t[1]!)
    line(x + 10, y + 3, x + 11, y + 5, t[1]!)
    pixel(x + 10, y + 6, t[1]!)
    pixel(x + 11, y + 6, t[3]!)
  }
  if (v % 4 === 1) {
    rect(x + 4 + (v % 7), y + 6, 3, 1, t[1]!)
    pixel(x + 5 + (v % 7), y + 7, t[3]!)
    pixel(x + 8 + (v % 7), y + 4, t[1]!)
  }
  if (v % 9 === 0) {
    lozenge(x + 9, y + 8, 5, t[3]!)
    lozenge(x + 9, y + 7, 5, t[1]!)
    lozenge(x + 9, y + 7, 4, t[2]!)
    lozenge(x + 9, y + 7, 2, t[1]!)
    pixel(x + 9, y + 7, t[3]!)
  }
}
function sprite(mx: number, top: number, rows: string[], pal: Record<string, string>, flip = false) {
  const width = Math.max(...rows.map((a) => a.length))
  rows.forEach((row, y) => {
    for (let i = 0; i < row.length; i++) {
      const colour = pal[row[i]!]
      if (colour) pixel(mx - Math.floor(width / 2) + (flip ? width - 1 - i : i), top + y, colour)
    }
  })
}
function ivy(x: number, y: number, len: number, side = 1) {
  const a =
    kind === 4
      ? ['#30234a', '#65518e', '#af86bd', '#f7b8d9']
      : kind === 2
        ? ['#441f2c', '#984132', '#d17d32', '#ffb83e']
        : ['#163342', '#225143', '#478454', '#96bf57']
  for (let j = 0; j < len; j++) {
    const xx = x + side * Math.round(Math.sin(j * 0.66) * 1.5)
    rect(xx, y + j, 2, 2, a[0]!)
    pixel(xx, y + j, a[1]!)
    if (j % 3 !== 0) continue
    const m = j % 2 === 0 ? 1 : -1
    rect(xx - 1 + 2 * m, y + j, 4, 3, a[0]!)
    rect(xx + 3 * m, y + j + 3, 2, 1, a[0]!)
    rect(xx + 2 * m, y + j, 2, 3, a[1]!)
    rect(xx + 2 * m, y + j, 2, 1, a[3]!)
    rect(xx + 3 * m, y + j + 1, 2, 1, a[2]!)
    pixel(xx + 3 * m, y + j + 2, a[2]!)
  }
}
function pillar(x: number, y: number, h: number) {
  oval(x, y + h, 12, 4, '#0d102b88')
  block(x - 10, y + h - 5, 21, 8, s)
  block(x - 8, y + h - 8, 17, 7, s)
  rect(x - 7, y, 15, h - 5, ink)
  rect(x - 6, y, 13, h - 8, s[1]!)
  rect(x - 5, y, 10, h - 9, s[2]!)
  rect(x - 4, y, 6, h - 10, s[3]!)
  rect(x - 4, y, 2, h - 9, s[4]!)
  rect(x, y, 1, h - 9, s[2]!)
  rect(x + 3, y, 1, h - 9, s[4]!)
  rect(x - 6, y + 7, 13, 3, s[1]!)
  block(x - 9, y + 2, 19, 7, s)
  block(x - 10, y - 3, 21, 9, s, 4)
  rect(x - 6, y - 1, 13, 2, s[3]!)
  rect(x - 5, y, 9, 1, s[2]!)
  rect(x - 6, y + h - 11, 13, 1, bronze)
  rect(x - 6, y + h - 10, 13, 1, '#d19247')
  rect(x - 4, y + h - 10, 5, 1, gold)
}
function banner(x: number) {
  rect(x - 10, 5, 21, 23, night)
  rect(x - 9, 5, 19, 22, c[1]!)
  for (let i = -9; i <= 9; i++) {
    const a = Math.abs(i)
    rect(x + i, 8, 1, 27 - Math.floor(a * 0.65), ink)
    rect(
      x + i,
      8,
      1,
      26 - Math.floor(a * 0.65),
      a === 9 ? burn : a === 8 ? gold : a === 6 ? c[1]! : a === 4 ? c[3]! : c[2]!,
    )
    pixel(x + i, 32 - Math.floor(a * 0.65), gold)
  }
  rect(x - 12, 4, 25, 3, ink)
  rect(x - 11, 5, 23, 1, gold)
  for (let i of [-1, 1]) {
    lozenge(x + 12 * i, 5, 2, burn)
    lozenge(x + 12 * i, 5, 1, gold)
    rect(x + i * 6 - 1, 4, 3, 5, c[3]!)
    rect(x + i * 6 - 1, 7, 3, 3, c[1]!)
  }
  lozenge(x, 19, 6, '#843934')
  lozenge(x, 18, 6, gold)
  lozenge(x, 18, 4, c[1]!)
  lozenge(x, 18, 2, litGold)
  pixel(x, 10, litGold)
  pixel(x, 27, litGold)
}
function wall() {
  for (let y = -3; y < 36; y += 8)
    for (let x = (y + 3) % 16 === 0 ? -8 : -19; x < 375; x += 22) {
      block(x, y, 22, 9, s, 2 + (rand(x, y) % 8 === 1 ? 1 : 0))
      if (rand(x, y) % 3 === 0) {
        line(x + 15, y, x + 12, y + 3, s[1]!)
        pixel(x + 13, y + 4, s[1]!)
      }
    }
  for (let x = -5; x < 375; x += 18) {
    block(x, 32, 18, 8, s)
    block(x, -3, 18, 9, s, 4)
  }
  rect(0, 39, 375, 2, s[0]!)
  rect(0, 41, 375, 4, '#10173177')
  rect(0, 45, 375, 2, '#141b302e')
  for (let side = 0; side < 2; side++) {
    pen.save()
    if (side) {
      pen.translate(375, 0)
      pen.scale(-1, 1)
    }
    rect(0, 0, 17, 130, s[0]!)
    rect(17, 0, 4, 130, '#10173166')
    for (let y = 0; y < 130; y += 15) {
      block(6, y, 11, 15, s, 2)
      block(-5, y, 15, 15, s, 4)
    }
    for (let i = 0; i < 17; i++) rect(16 + i, 26 + i, 1, (15 - i / 2) | 0, s[i < 4 ? 1 : 2]!)
    line(3, 8, 21, 33, s[0]!)
    line(5, 8, 23, 33, s[4]!)
    for (let x of [35, 113, 153]) pillar(x, 2, 40)
    banner(83)
    if (kind === 0 || kind === 3 || kind === 4) {
      for (let k of [22, 27, 48, 101, 107, 129])
        ivy(k, 1, 6 + (rand(k, kind, side) % 16) + (kind === 3 ? 7 : 0))
      for (let k of [30, 96, 143]) ivy(k, 31, 9 + (rand(k, kind) % 5))
    }
    pen.restore()
  }
}
function pond(x: number, y: number, width: number, height: number, side: number) {
  const shape = (j: number) => (j < 8 || j >= height - 8 ? 10 : 0)
  for (let j = 0; j < height; j++) {
    const inset = shape(j),
      W = width - 2 * inset,
      X = x + inset,
      Y = y + j
    rect(X - 3, Y, W + 6, 1, t[0]!)
    rect(X - 2, Y, W + 4, 1, t[4]!)
    rect(X - 1, Y, W + 2, 1, s[1]!)
    rect(X, Y, W, 1, w[2]!)
    rect(X, Y, 2, 1, w[0]!)
    rect(X + 2, Y, 1, 1, w[1]!)
    rect(X + W - 2, Y, 2, 1, w[0]!)
    if (j < 8) rect(X, Y, W, 1, j < 3 ? s[0]! : j < 5 ? s[1]! : j < 6 ? w[0]! : w[1]!)
    else if (j < 15) for (let m of [0, W - 10]) rect(X + m, Y, 10, 1, j < 11 ? s[0]! : j < 13 ? s[1]! : w[1]!)
    if (j === height - 1 || j === height - 2) rect(X, Y, W, 1, j === height - 1 ? w[0]! : w[3]!)
    if (j === height - 9) {
      rect(X, Y, 10, 1, w[3]!)
      rect(X + W - 10, Y, 10, 1, w[3]!)
    }
    if (j % 6 === 2) {
      rect(X + 1, Y, 2, 1, w[3]!)
      rect(X + W - 4, Y + 1, 3, 1, w[3]!)
    }
  }
  for (let k = 0; k < 140; k++) {
    const a = rand(k, side, kind),
      j = 7 + (a % (height - 11)),
      i = shape(j) + 5 + (rand(k, side) % (width - shape(j) * 2 - 18)),
      X = x + i,
      Y = y + j
    const tone = rand(k, 2, kind) % 5 === 0 ? 4 : k % 2 === 0 ? 1 : 3
    rect(X, Y, 2 + (k % 6), 1, w[tone]!)
    if (k % 4 === 0) {
      rect(X + 3, Y + 1, 5, 1, w[tone]!)
      rect(X + 8, Y, 2, 1, w[tone]!)
    }
  }
  for (let j of [0, 1]) {
    rect(x + 10, y - 2 + j, width - 20, 1, j ? t[0]! : t[4]!)
    rect(x + 10, y + height + j, width - 20, 1, j ? t[4]! : s[1]!)
    for (let k of [x, x + width - 10]) {
      rect(k, y + 6 + j, 10, 1, j ? t[0]! : t[4]!)
      rect(k, y + height - 8 + j, 10, 1, j ? t[4]! : t[0]!)
    }
  }
  for (let z = 0; z < 3; z++) {
    const X = x + [14, width - 21, width - 13][z]!,
      Y = y + [height - 15, 13, height - 22][z]!
    if (kind === 0 || kind === 3) {
      oval(X, Y, 5, 3, '#16444c')
      oval(X, Y - 1, 5, 3, '#377d48')
      oval(X, Y - 2, 4, 2, '#79ba56')
      rect(X + 1, Y - 3, 4, 1, '#b3db67')
      rect(X + 2, Y - 1, 4, 1, w[2]!)
      if (z === 0 || kind === 3) {
        rect(X - 2, Y - 4, 5, 2, '#de5782')
        rect(X - 1, Y - 5, 3, 2, '#fff3f6')
        pixel(X, Y - 3, gold)
      }
    } else star(X, Y, w[4]!, 1 + (z % 2))
  }
}
function island(x: number, y: number) {
  oval(x, y + 4, 22, 6, w[1]!)
  rect(x - 18, y + 4, 37, 1, w[0]!)
  rect(x - 15, y + 6, 30, 1, w[4]!)
  for (let i = -1; i <= 1; i++) block(x + i * 12 - 6, y - 13, 13, 18, s)
  block(x - 15, y - 14, 31, 15, s, 4)
  rect(x - 13, y - 13, 27, 8, s[3]!)
  rect(x - 12, y - 4, 25, 1, s[5]!)
  block(x - 12, y - 11, 25, 9, s)
  rect(x - 8, y - 8, 17, 2, s[2]!)
  lozenge(x, y - 5, 3, s[0]!)
  lozenge(x, y - 5, 2, g[0]!)
  pixel(x, y - 6, g[1]!)
}
function sentinel(x: number, y: number) {
  const pal = {
    '#': ink,
    a: s[1]!,
    b: s[2]!,
    c: s[3]!,
    d: s[4]!,
    e: s[5]!,
    u: bronze,
    h: gold,
    j: litGold,
    n: burn,
    t: g[0]!,
    q: g[1]!,
    k: white,
  }
  sprite(
    x,
    y,
    [
      '#.......................#',
      '##......#########......##',
      '#d##..##dddeeeddd##..##d#',
      '#edd##dcccddeddcccd##ddc#',
      '#cdeddbbbcccedceccbbddedc',
      '.#cdeedddccdedccdddeedc#.',
      '.#bcdeeeddccdccddeeedcb#.',
      '..#bbcdeeeccbcceeeedcbb#..',
      '..#b###bbdcbabcdbb###b#..',
      '.#dc#qt##bdbabdbb##tq#cd#.',
      '.#db#qqt##cnhnc##tqq#bd#.',
      '.#dbc#tt##njhhn##tt#cbd#.',
      '..#dbb###b#hhhh#b###bbd#..',
      '..#cddbbacc#nhn#ccabbddc#..',
      '.##bcddccdb#n#bdccddcb##.',
      '#dc#bcccdddba#abddcccb#cd#',
      '#edb#abbcdddddddcbbaa#bde#',
      '#dcba##aabbdddbbaa##abcd#',
      '#ecbbca##nn###nn##acbbcd#',
      '#dccbba#hjhnnnhjh#abbccd#',
      '#bcdba#b#nnjhjnn#b#abdcb#',
      '#cdcba#ebc#nhn#cbe#abcdc#',
      '#bcdba#cddd#n#dddc#abdcb#',
      '.#bca#cbcedd#ddecbb#acb#.',
      '.#aba#dcbceddddeccd#aba#.',
      '..#a#ccdbbcdddcbbdcc#a#..',
      '..##bbccdaabcbaadccbb##..',
      '...##abbbbbaaaabbbbba##...',
      '....###aaaa###aaaa###....',
      '....#dddb##...##bdddd#....',
      '...#dededb#...#bdeded#...',
      '...########...########...',
    ],
    pal,
  )
}
function crystal(x: number, y: number, n: number) {
  const a = [ink, w[1]!, w[2]!, w[3]!, w[4]!, white]
  for (let j = 0; j < n; j++) {
    const m = Math.min(7, Math.floor(j * 0.7), Math.floor((n - j) * 0.65)),
      Y = y - n + j
    rect(x - m, Y, m * 2 + 1, 1, a[0]!)
    if (m < 1) continue
    rect(x - m + 1, Y, m * 2 - 1, 1, a[2]!)
    rect(x - m + 1, Y, Math.max(1, m - 1), 1, j < n * 0.37 ? white : a[4]!)
    rect(x, Y, 1, 1, a[3]!)
    if (j > n * 0.35 && m > 3) rect(x + 2, Y, m - 2, 1, a[1]!)
    if (j > n * 0.75) rect(x - m + 1, Y, m, 1, a[3]!)
  }
  star(x - 2, y - n + 6, white, 3)
}
function jar(x: number, y: number) {
  oval(x + 1, y, 8, 3, '#14132a87')
  sprite(
    x,
    y - 14,
    [
      '..#########..',
      '.#ggggggggg#.',
      '.#nnyyyyynn#.',
      '..#nnnnnnn#..',
      '.#yggggggyn#.',
      '#ygggwwgggyn#',
      '#ygwggggyyyn#',
      '#ggggggyyyyn#',
      '#yyyyyyyynnn#',
      '#nynnnnnnnnn#',
      '#gygggggggyn#',
      '.#yyynnnnnn#.',
      '..#nnnnnnn#..',
      '...#######...',
    ],
    { '#': ink, g: '#f3ad65', n: '#873848', y: '#c56743', w: '#ffeda0' },
  )
}
function carpet() {
  rect(159, 44, 57, 86, '#0b152666')
  rect(161, 43, 53, 87, ink)
  rect(162, 44, 51, 86, c[0]!)
  rect(164, 44, 47, 86, c[1]!)
  rect(169, 44, 37, 86, c[2]!)
  for (let m of [-1, 1]) {
    rect(cx + m * 23, 44, 1, 86, gold)
    rect(cx + m * 18, 44, 1, 86, '#ed994f')
    rect(cx + m * 16, 44, 1, 86, c[3]!)
    for (let i = 0; i < 86; i++) {
      const a = Math.abs((i % 8) - 4)
      pixel(cx + m * (19 + a), 44 + i, '#eb9850')
      if (a === 2) pixel(cx + m * 22, 44 + i, litGold)
      if (a === 0) pixel(cx + m * 21, 44 + i, gold)
    }
  }
  for (let j = 55; j < 130; j += 12) {
    for (let m of [-1, 1]) {
      line(cx, j, cx + 13 * m, j + 6, c[1]!)
      line(cx + 13 * m, j + 6, cx, j + 12, c[1]!)
      line(cx, j + 1, cx + 13 * m, j + 7, c[3]!)
      line(cx + 13 * m, j + 7, cx, j + 13, c[3]!)
      lozenge(cx + m * 13, j, 1, c[1]!)
    }
    lozenge(cx, j + 6, 3, c[1]!)
    lozenge(cx, j + 6, 1, c[3]!)
  }
}
function gateway() {
  rect(153, 32, 69, 12, '#15152a66')
  rect(163, 43, 49, 10, '#14122e88')
  for (let j = 0; j < 4; j++) {
    let x = 169 - j * 2,
      y = 38 + 4 * j
    rect(x, y, 2 * (cx - x) + 1, 4, s[0]!)
    rect(x + 1, y, 2 * (cx - x) - 1, 1, s[5]!)
    rect(x + 2, y + 1, 2 * (cx - x) - 3, 1, s[3]!)
    rect(x + 1, y + 2, 2 * (cx - x) - 1, 1, s[2]!)
  }
  for (let j = 0; j <= 41; j++) {
    let d = j < 4 ? 12 + j * 2 : j < 11 ? 19 + (j - 4) : 26
    rect(cx - d, j, d * 2 + 1, 1, ink)
    if (j > 0) rect(cx - d + 2, j, d * 2 - 3, 1, s[3]!)
    if (j > 1) rect(cx - d + 4, j, d * 2 - 7, 1, s[1]!)
  }
  for (let m of [-1, 1]) {
    let X = cx + 22 * m
    pillar(X, 14, 28)
    block(X - 6, 10, 13, 9, s, 4)
    rect(X - 5, 18, 11, 1, bronze)
    rect(X - 4, 19, 9, 1, gold)
    lozenge(X, 26, 4, ink)
    lozenge(X, 26, 3, burn)
    lozenge(X, 26, 2, gold)
    lozenge(X, 26, 1, g[0]!)
    pixel(X, 25, g[1]!)
    for (let i = 0; i < 3; i++) {
      const x = cx + (15 - i * 5) * m
      block(x - 4, [6, 3, 2][i]!, 9, [10, 9, 9][i]!, s, 4)
    }
    for (let i = 0; i < 4; i++) {
      let x = cx + (8 + i * 3) * m,
        y = [7, 9, 12, 15][i]!
      rect(x - 2, y, 5, 3, ink)
      rect(x - 2, y, 4, 1, gold)
      rect(x - 1, y + 1, 3, 1, burn)
    }
  }
  for (let i = 0; i < 34; i++) {
    let d = Math.min(15, 6 + Math.floor(i * 1.4))
    rect(cx - d, i + 7, 2 * d + 1, 1, ink)
  }
  for (let i = 0; i < 3; i++) {
    rect(cx - 6 + i, 1 + i, 13 - 2 * i, 7, burn)
    rect(cx - 5 + i, 1 + i, 11 - 2 * i, 6, gold)
  }
  lozenge(cx, 5, 5, bronze)
  lozenge(cx, 5, 4, litGold)
  lozenge(cx, 5, 3, burn)
  lozenge(cx, 5, 2, g[0]!)
  pixel(cx, 4, g[1]!)
}
function gate(f: number) {
  pen.save()
  pen.beginPath()
  pen.moveTo(173, 40)
  pen.lineTo(173, 17)
  pen.lineTo(181, 10)
  pen.lineTo(194, 10)
  pen.lineTo(202, 17)
  pen.lineTo(202, 40)
  pen.clip()
  rect(172, 9, 32, 32, '#21162c')
  if (f > 0) {
    for (let j = 0; j < 6; j++)
      rect(173, 10 + 5 * j, 30, 6, ['#fffefd', '#fff3ae', '#ffe388', '#ffbf57', '#cb6c42', '#884641'][5 - j]!)
    for (let j = 0; j < 5; j++) rect(173, 23 + 4 * j, 29, 1, litGold)
  }
  const y = 10 - Math.round(f * 34)
  rect(173, y, 29, 30, '#291a27')
  for (let i = 0; i < 6; i++) {
    let x = 173 + i * 5
    rect(x, y, 4, 30, '#793533')
    rect(x, y, 1, 29, '#be6943')
    rect(x + 3, y, 1, 30, '#4c2429')
    for (let a = 0; a < 4; a++) rect(x + 1, y + (rand(i, a) % 27), 1, 2, '#984535')
  }
  for (let j of [y + 6, y + 22]) {
    rect(173, j, 29, 5, ink)
    rect(173, j + 1, 29, 2, s[3]!)
    rect(173, j + 1, 29, 1, s[4]!)
    for (let x = 175; x < 202; x += 6) {
      pixel(x, j + 1, white)
      pixel(x, j + 2, burn)
    }
  }
  rect(187, y, 1, 30, ink)
  pen.restore()
  if (f < 0.55) {
    const dy = 16 - Math.round(f * 12)
    sprite(
      cx,
      dy,
      [
        '......#####......',
        '.....#yhhhyn.....',
        '....#ywwwwhyn....',
        '....#yh###nhn....',
        '....#yn...nhn....',
        '..#############..',
        '.#wwwwwwwwwwwhy#.',
        '#ywhhhhhhhhhhhyyn',
        '#yhhhhwwwhhhhhynn',
        '#yhhhhn##nhhhhynn',
        '#yhhhhn##nhhhhyyn',
        '#yhhhhh##hhhhhyyn',
        '.#yhhhnyynhhhynn.',
        '..#yhn####nhynn..',
        '...#yyhhhhhyyn...',
        '....#yyyhyynn....',
        '.....##nnn##.....',
        '.......###.......',
      ],
      { '#': ink, n: '#7a3728', y: '#ed952d', w: white, h: '#ffdf51' },
    )
  }
  if (f > 0) light(cx, 36, 27, '#fff3a477', '#ffc24027')
}
function bowl(x: number, y: number) {
  oval(x + 1, y + 1, 10, 3, '#100c2480')
  sprite(
    x,
    y - 16,
    [
      '##...........##',
      '#h###########h#',
      '#wgggyyyyygggy#',
      '.nhhhhhyhhhhyn.',
      '.nggggggggggyn.',
      '..nygygygygyn..',
      '...nnnnyynnn...',
      '....#hgggy#....',
      '.....#ygy#.....',
      '.....#nhn#.....',
      '.....#yyn#.....',
      '....#ggggy#....',
      '...#yyhgyyn#...',
      '..#yyggggynn#..',
      '..#ggghhgggy#..',
      '..###########..',
    ],
    { '#': ink, n: '#743334', y: '#d37932', h: litGold, g: '#f6b343', w: white },
  )
}
function flame(x: number, y: number, phase: number, power = 1) {
  const ice = kind === 1 || kind === 4
  light(x, y - 20, 25 * power, ice ? '#87faff75' : '#ffd16298', ice ? '#47ceff30' : '#ff8e2242')
  const rows = [
    '......aa.....',
    '.....aba.....',
    '.....aba..a..',
    '..a.abba.aa..',
    '..aababbaaba.',
    '.ababccbaaaba',
    '.abbccccabbaa',
    'aabbcdccbbaba',
    'abbccddccbbba',
    'abccdddccbbba',
    'abccdddcdccba',
    'abccddddddcba',
    '.abcdddddccb.',
    '..abcccccbb..',
    '...abbbbbb...',
  ]
  sprite(
    x,
    y - 29,
    rows,
    { a: ice ? w[2]! : '#dc381c', b: ice ? w[3]! : '#ff8a1d', c: ice ? w[4]! : '#ffdf42', d: white },
    phase % 2 === 1,
  )
  pixel(x - 3 + (phase % 3), y - 31, gold)
  rect(x + 4, y - 32 + (phase % 4), 1, 2, white)
}
function treasure(x: number, y: number, open = false) {
  oval(x + 1, y, 12, 3, '#0a0c2388')
  const j = y - (open ? 18 : 15)
  rect(x - 9, j, 19, 7, ink)
  rect(x - 10, j + 2, 21, 8, ink)
  rect(x - 9, j + 2, 19, 6, open ? burn : '#963746')
  rect(x - 8, j + 1, 17, 2, open ? '#723442' : '#e8693d')
  rect(x - 8, j + 1, 17, 1, litGold)
  if (open) {
    rect(x - 7, j + 3, 15, 6, bronze)
    rect(x - 5, j + 4, 11, 5, ink)
  }
  rect(x - 10, y - 8, 21, 9, ink)
  rect(x - 9, y - 7, 19, 6, '#a23a31')
  rect(x - 9, y - 6, 19, 1, '#db6435')
  rect(x - 9, y - 2, 19, 1, burn)
  for (let m of [-1, 1]) {
    rect(x + 7 * m - 1, j + 1, 3, open ? 9 : 14, burn)
    rect(x + 7 * m - 1, j + 1, 2, open ? 8 : 12, gold)
    rect(x + 7 * m - 1, j + 1, 2, 2, litGold)
    rect(x + 7 * m - 1, y - 7, 3, 6, burn)
    rect(x + 7 * m - 1, y - 7, 2, 5, gold)
  }
  rect(x - 9, y - 9, 19, 1, gold)
  rect(x - 9, y - 7, 19, 1, gold)
  rect(x - 9, y - 2, 19, 1, '#d57933')
  rect(x - 2, y - 8, 5, 5, bronze)
  rect(x - 1, y - 8, 3, 4, gold)
  pixel(x, y - 6, ink)
  if (open) light(x, y - 10, 14, '#fff299bb', '#ffb02a44')
}
// Cache masonry and scenery once per room; only the foreground changes on a step.
export function drawRoom(index: number) {
  kind = index
  const hall = halls[index]!
  s = colours(hall.stone)
  t = colours(hall.tile)
  w = colours(hall.water)
  c = colours(hall.cloth)
  g = colours(hall.gem)
  pen = ground.getContext('2d')!
  rect(0, 0, 375, 130, ink)
  for (let i = -10; i <= 10; i++) for (let j = 0; j < 6; j++) tile(178 + i * 18, 36 + 16 * j)
  wall()
  carpet()
  gateway()
  for (let m of [-1, 1]) {
    const x = cx + 110 * m,
      Y = kind === 1 ? 89 : kind === 2 ? 80 : kind === 3 ? 91 : 84
    const width = [88, 72, 94, 80, 92][kind]!,
      h = [53, 62, 45, 64, 54][kind]!
    pond(x - width / 2, [51, 46, 55, 46, 50][kind]!, width, h, m)
    island(x, Y)
    if (kind === 0 || kind === 4) sentinel(x, Y - 42)
    else if (kind === 1) {
      crystal(x - 8, Y - 9, 22)
      crystal(x + 8, Y - 9, 18)
      crystal(x, Y - 9, 33)
    } else if (kind === 2) {
      bowl(x, Y - 10)
      flame(x, Y - 10, 1, 1.15)
    } else {
      for (let i = 0; i < 8; i++) ivy(x - 10 + 3 * i, Y - 18, 5 + (i % 5), m)
      crystal(x, Y - 10, 25)
    }
    if (kind === 4) {
      crystal(x - 19 * m, Y + 9, 17)
      crystal(x + 19 * m, Y + 9, 17)
    }
    if (kind === 2 || kind === 1) {
      jar(x - 47 * m, 96)
      jar(x - 48 * m, 80)
    } else {
      jar(x - 53 * m, 91)
      jar(x - 44 * m, 101)
    }
    if (kind === 3) {
      for (let i = 0; i < 6; i++) ivy(x + 17 * m - 4 * i, 40, 12 + (rand(i, kind) % 12), m)
    }
    for (let k of [22, 43, 109, 129, 151]) {
      block(cx + m * k + (m < 0 ? -16 : 0), 123, 17, 11, s)
    }
    for (let i = 0; i < 9; i++) {
      let X = m === 1 ? 215 + i * 18 : -2 + i * 18
      block(X, 120, 18, 13, s, 4)
      rect(X + 1, 122, 16, 1, s[3]!)
      rect(X + 2, 127, 14, 1, s[2]!)
    }
    for (let Y0 of [56, 111]) {
      const X = cx + m * (Y0 === 56 ? 45 : 163)
      bowl(X, Y0)
    }
  }
  pen = ctx
}

const hood = [
  '...###.......###...',
  '..#wwh#.....#hww#..',
  '..#whph#...#hpwh#..',
  '..#whpph#.#hppwh#..',
  '..#whpph#.#hppwh#..',
  '...#whph###hphw#...',
  '...#whhwwwwwhhw#...',
  '....#wwwwwwwww#....',
  '...#wwwwwwwwwww#...',
  '..#wwwwwwwwwwwww#..',
]
const front = [
  ...hood,
  '..#wwhwwwwwwwhww#..',
  '.#wwh##wwwww##hww#.',
  '.#www#w#www#w#www#.',
  '.#wwh###whw###hww#.',
  '..#wp###w#w###pw#..',
  '.#whppwwnhnwwpphw#.',
  '..#hhwwwwwwwwwhh#..',
  '...##hhhhhhhhhh##..',
  '...#mtttmmmmttmm#..',
  '..#bbtttqqtttbbbb#.',
  '..##bggtttmbbo##b#.',
  '..#wh#mgmmmgoo#hw#.',
  '..#hh#mbgmggoo#hh#.',
  '...##mbbbggbbb###..',
  '....#ttmmbooom#....',
  '....#mmmbbbbmm#....',
]
const back = [
  ...hood,
  '..#wwwwwwwwwwwww#..',
  '.#wwwwwwwwwwwwwww#.',
  '.#wwwwwwwwwwwwwww#.',
  '.#wwwwwwwwwwwwwww#.',
  '..#hwwwwwwwwwwwh#..',
  '.#whhwwwwwwwwwhhw#.',
  '..#hhwwwwwwwwwhh#..',
  '...##hhhhhhhhhh##..',
  '...#mttttqqqttmm#..',
  '..#bbtmmmtttmmbbb#.',
  '..##bbooooooob##b#.',
  '..#wh#ogggggo#hw#..',
  '..#hh#gooyoog#hh#..',
  '...##boogoogob##...',
  '....#ttbwhwbtt#....',
  '....#mmbhwhbmm#....',
]
function courier(x: number, y: number, face: boolean, foot: number) {
  oval(x, y, 11, 3, '#180d2499')
  for (let m of [-1, 1]) {
    let X = x - 3 + 4 * m,
      Y = y - 4 + (foot === m ? -2 : 0)
    rect(X, Y, 7, 5, ink)
    rect(X + 1, Y + 1, 5, 2, '#9e4c37')
    rect(X + 1, Y + 1, 2, 1, '#ed924c')
  }
  const top = y - 29 + (foot !== 0 ? 1 : 0)
  sprite(
    x - 10,
    top + 17,
    [
      '......###..',
      '..####ttm#.',
      '.#tqqttmm#.',
      '#tqtmmbb#..',
      '#tmmb###...',
      '###mm#.....',
      '...###.....',
    ],
    { '#': ink, t: '#20bdb5', q: '#81ffda', b: '#1b2c49', m: '#186995' },
  )
  sprite(x, top, face ? front : back, {
    '#': ink,
    w: '#fff8dc',
    h: '#efb886',
    p: '#e8736a',
    t: '#19b6af',
    q: '#9bfbd7',
    m: '#29689a',
    g: '#f29d3c',
    y: litGold,
    b: '#293453',
    o: '#ac4f2e',
    n: '#894539',
  })
  const lx = x + 11,
    ly = y - 10
  light(lx, ly, 10, '#ffcf5177', '#ffbc2022')
  rect(lx - 2, ly - 4, 4, 5, ink)
  rect(lx - 1, ly - 3, 2, 4, burn)
  rect(lx - 3, ly - 2, 7, 8, ink)
  rect(lx - 2, ly - 1, 5, 6, '#ee9223')
  rect(lx - 1, ly, 3, 4, litGold)
  rect(lx, ly, 1, 3, white)
  rect(lx - 2, ly - 2, 5, 1, gold)
  pixel(lx, ly + 5, gold)
}
// Each pair of hex digits is one row of a five-pixel-wide glyph.
const alphabet: Record<string, string> = {
  A: '0e11111f111111',
  B: '1e11111e11111e',
  C: '0f10101010100f',
  D: '1e11111111111e',
  E: '1f10101e10101f',
  F: '1f10101e101010',
  G: '0f10101711110f',
  H: '1111111f111111',
  I: '0e04040404040e',
  J: '0702020212120c',
  K: '11121418141211',
  L: '1010101010101f',
  M: '111b1515111111',
  N: '11191915131311',
  O: '0e11111111110e',
  P: '1e11111e101010',
  Q: '0e11111115120d',
  R: '1e11111e141211',
  S: '0f10100e01011e',
  T: '1f040404040404',
  U: '1111111111110e',
  V: '11111111110a04',
  W: '1111111515150a',
  X: '11110a040a1111',
  Y: '11110a04040404',
  Z: '1f01020408101f',
  0: '0e11131519110e',
  1: '040c040404040e',
  2: '0e11010204081f',
  3: '1e01010e01011e',
  4: '02060a121f0202',
  5: '1f10101e01011e',
  6: '0e10101e11110e',
  7: '1f010204080808',
  8: '0e11110e11110e',
  9: '0e11110f01010e',
  '/': '01010204081010',
  '+': '0004041f040400',
  '&': '0c12140815120d',
  '!': '04040404040004',
  '?': '0e110102040004',
  ',': '00000000040608',
  '.': '00000000000606',
  "'": '04040800000000',
  ':': '00040400040400',
  '-': '0000000e000000',
}
const lower: Record<string, string> = {
  a: '00000e010f110f',
  b: '1010161911111e',
  c: '00000f1010100f',
  d: '01010d1311110f',
  e: '00000e111f100e',
  f: '0608081c080808',
  g: '000f11110f010e',
  h: '10101619111111',
  i: '04000c0404040e',
  j: '0200060202120c',
  k: '10101214181412',
  l: '0c04040404040e',
  m: '00001a15151515',
  n: '00001619111111',
  o: '00000e1111110e',
  p: '001e11111e1010',
  q: '000f11110f0101',
  r: '00001619101010',
  s: '00000f100e011e',
  t: '08081c08080906',
  u: '0000111111130d',
  v: '00001111110a04',
  w: '0000111115150a',
  x: '0000110a040a11',
  y: '001111110f010e',
  z: '00001f0204081f',
}
function text(str: string, x: number, y: number, hue = white, size = 1) {
  str.split('').forEach((l, i) => {
    const bits = lower[l] || alphabet[l]
    if (!bits) return
    for (let j = 0; j < 7; j++)
      for (let k = 0; k < 5; k++)
        if (parseInt(bits.slice(j * 2, j * 2 + 2), 16) & (16 >> k))
          rect(x + (i * 6 + k) * size, y + j * size, size, size, hue)
  })
}
function box(x: number, y: number, b: number, h: number) {
  rect(x + 2, y, b - 4, h, ink)
  rect(x, y + 2, b, h - 4, ink)
  rect(x + 2, y + 1, b - 4, h - 2, '#799397')
  rect(x + 1, y + 2, b - 2, h - 4, '#799397')
  rect(x + 2, y + 2, b - 4, h - 4, '#111528')
  for (let i of [x + 2, x + b - 3]) for (let j of [y + 2, y + h - 3]) pixel(i, j, gold)
}
type View = {
  count: number
  name: string
  room: number
  compact: boolean
  points: number
  won: boolean
  opening: boolean
  bonus: number
  mistake: boolean
  armed: boolean
  next: string
  cursor: number
  length: number
  clean: number
  hits: number
}
function hud({ count, name, room, compact, points, won, opening, bonus, mistake, armed, next: k }: View) {
  name = name.toUpperCase()
  const unit = compact ? 2 : 1
  if (compact) {
    box(5, 5, name.length * 12 + 10, 24)
    text(name, 11, 10, white, 2)
  } else {
    const width = Math.max(67, name.length * 6 + 11)
    box(5, 5, width, 26)
    text(name, 11, 10)
    text(`${won ? count : room + 1}/${count}`, 11, 20, gold)
    rect(34, 23, 7 * (count - 1) + 3, 1, '#8294aa')
    for (let i = 0; i < count; i++) {
      rect(33 + i * 7, 21, 5, 5, i === room && !won ? litGold : i < room || won ? '#63e4a1' : '#5f637e')
      rect(34 + i * 7, 22, 3, 3, i === room && !won ? '#ff8a34' : i < room || won ? '#1a8469' : '#242840')
    }
  }
  const sx = compact ? 294 : 311
  box(sx, 5, 370 - sx, compact ? 24 : 17)
  sprite(
    sx + 10,
    compact ? 12 : 9,
    ['..nnn..', '.nhhhn.', 'ngwhhgn', 'nhghghn', 'nhghghn', 'nhghghn', 'nghhggn', '.ngggn.', '..nnn..'],
    { n: '#d27420', g: '#ffb52d', h: litGold, w: white },
  )
  text(String(points).padStart(compact ? 4 : 5, '0'), sx + 21, 10, litGold, unit)
  if (won) return
  const lift = needsShift(k)
  let note = opening
    ? 'OPEN +' + bonus
    : k === ' '
      ? 'SPACE'
      : lift && !armed
        ? 'SHIFT + ' + baseKey(k).toUpperCase()
        : 'KEY  ' + k
  if (armed && !lift) note = 'SHIFT OFF'
  if (mistake && !compact) note = 'RETRY  ' + note.replace('KEY  ', '')
  const wid = note.length * 6 * unit + 11,
    Y = compact ? 102 : 110
  box(339 - wid, Y, wid, compact ? 24 : 16)
  text(note, 345 - wid, Y + 5, mistake ? '#ff977e' : litGold, unit)
}
export function paint(view: View, phase = 0, f = 0) {
  const { cursor, length, won, compact, count, points, clean, hits, mistake, opening } = view
  pen = ctx
  ctx.drawImage(ground, 0, 0)
  const k = cursor / length
  for (let m of [-1, 1]) {
    flame(cx + m * 45, 56, phase + (m === 1 ? 1 : 0))
    flame(cx + m * 163, 111, phase + (m === 1 ? 0 : 1))
    if (kind === 1 || kind === 2 || kind === 4) light(cx + m * 110, 64, 23, w[3]! + '55', w[2]! + '22')
  }
  gate(won ? 1 : Math.min(1, f * 2.3))
  for (let i = 0; i < length; i++) {
    const Y = 111 - Math.floor((53 * i) / (length - 1))
    for (let m of [-1, 1]) {
      const X = cx + 19 * m
      lozenge(X, Y, 2, c[0]!)
      lozenge(X, Y, 1, i < cursor ? gold : c[2]!)
      if (i < cursor) pixel(X, Y, white)
    }
  }
  if (won) {
    treasure(cx, 64, true)
    courier(cx, 105, true, 0)
    for (let i = 0; i < 8; i++)
      star(cx + (i % 2 ? 1 : -1) * (17 + i * 3), 49 + ((i * 17) % 54), litGold, 1 + (i % 3))
    light(cx, 34, 18, '#fff4bb80', '#ffd20022')
    lozenge(cx, 36, 9, bronze)
    lozenge(cx, 36, 8, gold)
    lozenge(cx, 36, 6, litGold)
    lozenge(cx, 36, 5, g[0]!)
    lozenge(cx, 36, 3, g[1]!)
    star(cx - 3, 32, white, 3)
    if (compact) {
      box(17, 55, 135, 29)
      text('VAULT OPEN', 25, 62, gold, 2)
      box(222, 55, 135, 29)
      text(`${points} PTS`, 290 - (String(points).length + 4) * 6, 62, gold, 2)
    } else {
      box(47, 56, 95, 27)
      text('VAULT OPEN', 65, 61, gold)
      text(`${count}/${count} ROOMS`, 68, 71, white)
      box(235, 56, 95, 27)
      text(`${points} PTS`, 283 - Math.floor((String(points).length + 4) * 3), 61, gold)
      text(
        `${clean}/${hits} CLEAN`,
        283 - Math.floor((String(clean).length + String(hits).length + 7) * 3),
        71,
        white,
      )
    }
  } else {
    let x = cx,
      y = 113 - Math.round(42 * k)
    if (mistake && phase) x += phase % 2 === 0 ? 1 : -1
    if (f > 0) {
      y -= Math.round(Math.max(0, (f - 0.27) / 0.73) * 43)
      for (let i = 0; i < 8; i++)
        star(
          cx + (i % 2 ? 1 : -1) * (10 + Math.floor(11 * f) + i),
          26 + Math.round(16 * f) + i * 2,
          i % 2 ? white : gold,
          1 + (i % 2),
        )
    }
    if (f < 0.98) {
      if (f > 0.42) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 16, 375, 114)
        ctx.clip()
      }
      courier(x, y, cursor === 0, phase > 0 && !mistake ? (phase % 2 ? -1 : 1) : 0)
      if (f > 0.42) ctx.restore()
    }
    if (phase > 0 && !mistake && !opening) {
      star(x - 12, y - 23 - phase, litGold, 2)
      star(x + 14, y - 15 - phase, g[1]!, 1)
    }
    if (mistake) {
      box(cx + 11, y - 36, 13, 13)
      text('!', cx + 15, y - 33, '#ff876f')
    }
  }
  hud(view)
}
