const art = document.createElement('canvas')
art.width = 750
art.height = 260
const still = document.createElement('canvas')
still.width = 750
still.height = 260
// Paint the fixed skyline and rails once; animation frames restore them before drawing tiles.
let c = still.getContext('2d')!
c.imageSmoothingEnabled = false
const px = (x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
const frame = (x: number, y: number, w: number, h: number, r: number, color: string) => {
  px(x, y, w, r, color)
  px(x, y + h - r, w, r, color)
  px(x, y + r, r, h - r * 2, color)
  px(x + w - r, y + r, r, h - r * 2, color)
}
const navy = '#090928',
  ink = '#04071c',
  white = '#fffef4'
const glyphs: Record<string, string> = {
  A: '0e11111f111111',
  B: '1e11111e11111e',
  C: '0f10101010100f',
  D: '1e11111111111e',
  E: '1f10101e10101f',
  F: '1f10101e101010',
  G: '0f10101711110f',
  H: '1111111f111111',
  I: '1f04040404041f',
  J: '1f02020202120c',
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
  W: '11111115151b11',
  X: '11110a040a1111',
  Y: '11110a04040404',
  Z: '1f01020408101f',
  '0': '0e11131519110e',
  '1': '040c040404040e',
  '2': '0e11010204081f',
  '3': '1e01010e01011e',
  '4': '02060a121f0202',
  '5': '1f101e0101011e',
  '6': '0e10101e11110e',
  '7': '1f010204080808',
  '8': '0e11110e11110e',
  '9': '0e11110f01010e',
  '/': '01010204081010',
  '+': '0004041f040400',
  '-': '0000001f000000',
  ' ': '00000000000000',
}
function stamp(
  text: string,
  mx: number,
  y: number,
  s: number,
  color: string | string[],
  fat = 0,
  outline = 0,
  dy = 0,
) {
  const step = 6 * s + fat,
    x = Math.round(mx - (step * text.length - s) / 2)
  for (let i = 0; i < text.length; i++) {
    const letters = glyphs[text.charAt(i)] ?? glyphs[' ']!
    for (let row = 0; row < 7; row++) {
      const bits = parseInt(letters.slice(row * 2, row * 2 + 2), 16)
      for (let k = 0; k < 5; k++)
        if (bits & (16 >> k))
          px(
            x + i * step + s * k - outline,
            y + row * s - outline + dy,
            s + fat + outline * 2,
            s + outline * 2,
            typeof color === 'string' ? color : color[row]!,
          )
    }
  }
}
function title(text: string, y: number, palette: string[]) {
  for (let d = 6; d >= 0; d--) {
    stamp(text, 100, y, 5, navy, 3, 3, d)
  }
  for (let d = 5; d > 0; d--) {
    stamp(text, 100, y, 5, d > 2 ? '#33359a' : '#7276ed', 3, 0, d)
  }
  stamp(text, 100, y, 5, white, 3, 0, -1)
  stamp(text, 100, y, 5, palette, 3)
}
function star(x: number, y: number, r: number, col: string) {
  px(x - r, y, 2 * r + 1, 1, col)
  px(x, y - r, 1, 2 * r + 1, col)
  if (r > 2) {
    px(x - 1, y - 1, 3, 3, col)
    px(x, y, 1, 1, white)
  }
}
let seed = 2098
function rand(n: number) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return Math.floor((n * seed) / 4294967296)
}
function disc(x: number, y: number, r: number, color: string) {
  for (let j = -r; j <= r; j++) {
    let w = Math.floor(Math.sqrt(r * r - j * j))
    px(x - w, y + j, w * 2 + 1, 1, color)
  }
}
function sky() {
  const colors = [
    '#11114b',
    '#151858',
    '#191f72',
    '#282083',
    '#362698',
    '#4a2aa1',
    '#6030ac',
    '#7937b0',
    '#9f46ba',
    '#c959bc',
    '#ff7da7',
    '#ffac83',
    '#ffcc8e',
  ]
  colors.forEach((cl, i) => {
    px(0, i * 16, 750, 16, cl)
    if (i) {
      for (let n = 0; n < 105; n++) {
        let x = rand(750)
        px(x, i * 16 - rand(4), rand(7) + 1, 1, cl)
      }
    }
  })
  for (let n = 0; n < 190; n++) {
    let x = rand(750),
      y = rand(158)
    let col = ['#8e75e0', '#858fee', '#b39afb', '#f9dbff'][rand(4)]!
    star(x, y, rand(5) > 3 ? 1 : 0, col)
  }
  for (let [x, y, r] of [
    [16, 40, 3],
    [177, 23, 3],
    [193, 84, 2],
    [77, 109, 3],
    [587, 43, 3],
    [714, 33, 2],
    [735, 67, 4],
    [682, 113, 2],
    [550, 12, 2],
  ] as const)
    star(x, y, r, '#ffe599')
  disc(724, 76, 14, '#ffcf92')
  disc(723, 75, 13, '#fff9d8')
  disc(729, 70, 12, '#362698')
  for (let i = 0; i < 43; i++) {
    let x = rand(750),
      y = 115 + rand(72),
      w = rand(50) + 10
    px(x, y, w, 2, '#f98ec0')
    px(x + 4 + rand(w), y - 2, w * 0.5, 2, '#ffafc6')
    px(x - 11, y + 3, w, 1, '#d669b8')
  }
  // Two strips of irregular gabled roofs and windows, then the canal.
  for (let level = 0; level < 2; level++) {
    const color = ['#904798', '#492d88'][level]!
    for (let x = 0; x < 750;) {
      let h = 5 + rand(34),
        w = 5 + rand(13),
        y = 189 + level * 8 - h
      px(x, y, w, 205 - y, color)
      if (rand(2)) {
        for (let j = 0; j < 6; j++) px(x + (j * w) / 12, y - j * 2, w - (j * w) / 6, 2, color)
        px(x + w / 2, y - 15, 1, 15, color)
      }
      for (let z = y + 4; z < 193; z += 5)
        for (let v = x + 2; v < x + w - 2; v += 4) if (rand(4) === 0) px(v, z, 2, 2, '#ffb793')
      x += w
    }
  }
  px(0, 198, 750, 62, '#28217a')
  px(0, 198, 750, 2, '#d996ed')
  for (let n = 0; n < 440; n++)
    px(
      rand(750),
      200 + rand(60),
      rand(15) + 2,
      rand(2) + 1,
      ['#3e3fa1', '#6343b5', '#8c51c7', '#e566b7'][rand(4)]!,
    )
}
function tower(x: number, baseline: number, r: number, kind: number, style: number) {
  const jewels = [
    ['#ffe488', '#ff5548', '#b32453', '#641c66'],
    ['#bcffdb', '#14ddbe', '#087a9d', '#303886'],
    ['#fff3a5', '#ffb73b', '#e9602a', '#842560'],
    ['#ffb6fc', '#eb54ba', '#9938ad', '#512674'],
    ['#c7efff', '#64afff', '#4855cb', '#252a80'],
  ][kind]!
  const w = Math.round(r * 0.71),
    top = baseline - Math.round(r * 1.65),
    base = 194
  // Brick shafts, cornices, gold-lit paired windows.
  px(x - w - 2, baseline, 2 * w + 4, base - baseline, navy)
  px(x - w, baseline, w * 2, base - baseline, '#a83262')
  px(x - w, baseline, w * 0.6, base - baseline, '#ff7653')
  px(x + 1, baseline, w - 1, base - baseline, '#531f64')
  for (let y = baseline + 4; y < base; y += 5) {
    px(x - w + 1, y, w * 2 - 2, 1, '#72204f')
    for (let z = -w + (y % 2 ? 2 : 6); z < w; z += 8) px(x + z, y, 1, 5, '#6b2059')
  }
  for (let y = baseline + 8; y < base - 11; y += 18) {
    for (let z = -1; z <= 1; z++) {
      let u = Math.round(x + z * w * 0.62)
      px(u - 2, y, 5, 10, navy)
      px(u - 1, y - 2, 3, 2, navy)
      px(u - 1, y + 1, 2, 7, '#ffae58')
      px(u - 1, y + 1, 1, 5, '#fff1ab')
    }
    px(x - w - 1, y + 11, 2 * w + 2, 2, '#ec634c')
    px(x - w - 1, y + 13, 2 * w + 2, 2, '#391944')
  }
  px(x - w - 3, baseline, 2 * w + 6, 6, navy)
  px(x - w - 2, baseline + 1, 2 * w + 4, 2, '#ffc664')
  px(x - 1, top - 13, 3, 17, navy)
  px(x, top - 13, 1, 16, '#ffb83b')
  star(x, top - 12, 3, '#ffe68c')
  // Bespoke spiral, lozenge and ribbed enamel roofs, shaded in discrete bands.
  for (let j = 0; j <= baseline - top; j++) {
    let t = j / (baseline - top),
      width = Math.max(
        1,
        Math.round(r * (style === 3 ? t : Math.pow(Math.sin(t * 2.42), 1.6) * (1.1 - 0.13 * t))),
      )
    px(x - width - 2, top + j, width * 2 + 5, 1, navy)
    for (let i = -width; i <= width; i++) {
      let a = (i + width) / (2 * width),
        q =
          style === 0
            ? (a * 3 - t * 2 + 3) % 1 < 0.42
            : style === 1
              ? Math.abs(((a * 5) % 1) - 0.5) + Math.abs(((t * 3) % 1) - 0.5) < 0.46
              : style === 2
                ? (a * 6) % 1 < 0.37
                : j % 7 < 2
      let shade = a < 0.08 ? 2 : a < 0.27 ? 0 : a < 0.65 ? 1 : a < 0.87 ? 2 : 3
      let col = q ? (shade < 2 ? '#fff4ba' : shade === 2 ? '#ffb24b' : '#a34844') : jewels[shade]!
      px(x + i, top + j, 1, 1, col)
    }
  }
  px(x - 2, top - 3, 5, 4, '#f79529')
  px(x - 1, top - 3, 2, 3, '#fff4a5')
}
function scene() {
  sky()
  tower(55, 158, 13, 1, 2)
  tower(163, 157, 15, 3, 1)
  tower(116, 138, 13, 2, 3)
  tower(21, 137, 18, 0, 0)
  tower(87, 174, 17, 4, 1)
  tower(138, 164, 12, 1, 0)
  tower(190, 184, 15, 2, 2)
  tower(594, 154, 12, 2, 3)
  tower(681, 162, 15, 4, 2)
  tower(723, 145, 16, 1, 1)
  tower(565, 172, 18, 0, 1)
  tower(641, 140, 20, 0, 0)
  tower(611, 174, 16, 1, 2)
  tower(708, 185, 17, 3, 0)
  for (let x = 0; x < 750; x += 12) {
    px(x, 184, 12, 15, navy)
    px(x, 183, 7, 4, '#ea6958')
    px(x, 182, 7, 1, '#ffdb98')
    px(x, 187, 12, 2, '#bd385f')
    px(x, 189, 12, 6, '#681e55')
    px(x + 1, 189, 4, 2, '#aa3552')
    px(x + 6, 192, 5, 2, '#96305c')
    px(x, 195, 12, 2, '#f58252')
  }
  title('TILE', 15, ['#cbffff', '#7cffff', '#54e8ff', '#2acdfa', '#1eabec', '#1d91ec', '#2871ef'])
  title('DROP', 59, ['#fff8be', '#fff568', '#ffdc2b', '#ffb916', '#ff9722', '#ff7530', '#ff5430'])
  bezel(24, 204, 152, 48)
  bezel(574, 204, 152, 48)
  bezel(595, 10, 110, 87)
  // The short puzzle bay has its own steel rails and a midnight checked inset.
  bezel(196, 2, 358, 256)
  px(205, 11, 340, 238, '#03051a')
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 10; i++) {
      const x = 205 + i * 34,
        y = 11 + j * 34
      px(x + 1, y + 1, 33, 33, (i + j) % 2 ? '#0c1130' : '#0a0e29')
      px(x + 1, y + 1, 2, 2, '#2a305a')
    }
  for (let j = 0; j < 6; j++)
    for (let x of [197, 546]) {
      let y = 44 + j * 34
      px(x, y, 7, 1, '#373266')
      px(x, y + 1, 7, 1, '#a1bbf4')
    }
}
function bezel(x: number, y: number, w: number, h: number) {
  px(x + 1, y + 3, w - 2, h, navy)
  px(x, y + 2, w, h - 4, navy)
  px(x + 2, y, w - 4, h, navy)
  frame(x + 2, y + 2, w - 4, h - 4, 4, '#858ec5')
  px(x + 3, y + 2, w - 6, 2, '#e5edff')
  px(x + 2, y + 3, 2, h - 6, '#c4d2f8')
  px(x + 4, y + h - 4, w - 6, 2, '#46497f')
  px(x + w - 4, y + 5, 2, h - 9, '#5a6090')
  px(x + 6, y + 6, w - 12, h - 12, '#070820')
  frame(x + 6, y + 6, w - 12, h - 12, 1, '#383663')
  for (let a of [x + 3, x + w - 6])
    for (let b of [y + 3, y + h - 6]) {
      px(a, b, 3, 3, '#36325e')
      px(a, b, 2, 1, '#d6dffc')
    }
}
// Face, lit top, glint, left, base, deep edge, inner shadow.
export const jewels = {
  C: ['#18dcef', '#91faff', '#eeffff', '#44f8ff', '#0695c5', '#07457d', '#00bddc'],
  B: ['#426eff', '#8cc5ff', '#d9f5ff', '#679cff', '#2336ce', '#17167e', '#354dec'],
  Y: ['#ffdb17', '#fffa7a', '#ffffe5', '#ffe851', '#f09309', '#a74100', '#ffbd02'],
  O: ['#ff9224', '#ffc967', '#fff7c5', '#ffb138', '#e34712', '#92243d', '#ff7217'],
  G: ['#41e755', '#a6ff83', '#efffc2', '#70f962', '#08a946', '#016244', '#2dd34a'],
  R: ['#ff475d', '#ff9c93', '#fff6bc', '#ff787c', '#c91845', '#74144b', '#f7304c'],
  P: ['#cd5aff', '#f49cff', '#ffecff', '#e37fff', '#8d2fde', '#471782', '#b53ded'],
} as const
export type Color = keyof typeof jewels
function gem(x: number, y: number, n: number, col: Color, letter = '') {
  const [face, light, glint, left, base, dark, mid] = jewels[col]
  px(x, y, n, n, ink)
  px(x + 1, y + 1, n - 2, n - 2, dark)
  const b = Math.round(n * 0.15)
  for (let k = 1; k <= b; k++) {
    px(x + k, y + k, n - 2 * k, 1, light)
    px(x + k, y + k + 1, 1, n - 2 * k - 1, left)
    px(x + k + 1, y + n - 1 - k, n - 2 * k - 2, 1, base)
  }
  px(x + b + 1, y + b + 1, n - b * 2 - 2, n - b * 2 - 2, mid)
  px(x + b + 2, y + b + 2, n - b * 2 - 4, n - b * 2 - 5, face)
  px(x + 2, y + 1, n - 5, 1, glint)
  px(x + 2, y + 2, b + 2, 2, glint)
  px(x + 2, y + 4, 2, b, glint)
  px(x + n - b - 4, y + n - b - 3, 3, 1, light)
  px(x + n - b - 2, y + n - b - 5, 1, 2, light)
  if (letter) {
    const s = n >= 30 ? 3 : 2,
      yy = y + Math.floor((n - s * 7) / 2)
    stamp(letter, x + n / 2, yy, s, ink, 1, n >= 30 ? 2 : 1)
    stamp(letter, x + n / 2, yy, s, white, 1)
  }
}
scene()
c = art.getContext('2d')!
c.imageSmoothingEnabled = false

export { art, still, c, px, frame, ink, white, stamp, star, gem }
