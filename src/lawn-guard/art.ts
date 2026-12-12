const ink = '#342516',
  deep = '#202417'
const g = (x: number, y: number, body: string, extra = '') =>
  `<g transform="translate(${x} ${y}) ${extra}">${body}</g>`
const use = (id: string, x = 0, y = 0, z = 1, r = 0) =>
  `<use href="#lg-${id}" transform="translate(${x} ${y}) rotate(${r}) scale(${z})"/>`
const path = (d: string, fill = 'none', s = 'none', w = 1, a = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${s}" stroke-width="${w}" opacity="${a}"/>`
const oval = (x: number, y: number, rx: number, ry: number, f: string, s = 'none', w = 1, a = 1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${s}" stroke-width="${w}" opacity="${a}"/>`
const dot = (x: number, y: number, r: number, f: string, s = 'none', w = 1, a = 1) =>
  oval(x, y, r, r, f, s, w, a)
const url = (id: string) => `url(#lg-${id})`
const sym = (id: string, body: string) => `<g id="lg-${id}">${body}</g>`
const grad = (id: string, colors: string, radial = false) => {
  const tag = radial ? 'radialGradient' : 'linearGradient'
  return (
    `<${tag} id="lg-${id}" ${radial ? 'cx="34%" cy="20%" r="85%"' : 'x1="0" y1="0" x2=".12" y2="1"'}>` +
    colors
      .split(' ')
      .map((c, i, a) => `<stop offset="${i / (a.length - 1)}" stop-color="${c}"/>`)
      .join('') +
    `</${tag}>`
  )
}
const text = (
  x: number,
  y: number,
  str: string | number,
  size: number,
  fill = '#fff9d9',
  stroke = ink,
  sw = 0,
) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-weight="650" font-size="${size}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" paint-order="stroke fill">${str}</text>`
const bunch = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
let seed = 420
const rn = (n: number) => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n
const rand = (n: number) => Math.floor(rn(n))
const center = (r: number) => 33 + 48.5 * r
const px = [154, 216, 154, 216, 154]
const wx = [557, 656, 487, 579, 672]
const outline = '#273120'
const greens =
  grad('sod', '#a7d839 #73c42b #62b42e #489429') +
  grad('sod2', '#c5e546 #a4da2c #88c424 #61a927') +
  grad('blade', '#ceef4a #6ca51e #44872a') +
  grad('shade', '#4d8d35 #335525') +
  grad('leafy', '#c2dc33 #7bb622 #2a7628 #184526', true) +
  grad('leaf', '#d6f737 #93e724 #5db323 #337b1d #1a521c', true) +
  grad('fence', '#fff4c2 #eccc8b #cf995e #98643c') +
  grad('pave', '#f4e1b1 #e0c896 #c2a77d') +
  grad('tile', '#d9be92 #b5a581 #94866e') +
  grad('roof', '#f37c40 #c4462b #8a3224') +
  grad('beam', '#ffd979 #cd813a #a35127 #773820') +
  grad('shadow', '#212b18 #324e19') +
  grad('light', '#fff38b #ffbf24 #ee6914 #aa3519', true) +
  grad('paper', '#ffffce #ffea92 #ffc54c') +
  grad('chip', '#876437 #684726 #4d2b17') +
  grad('gold', '#ffffbc #ffed44 #ffb117 #cc6111') +
  grad('blue', '#e5faf2 #8fc6c5 #458684 #2d5b66')
function daisy(color: string) {
  return (
    oval(0, 1, 4.6, 2.5, '#335618', 'none', 0, 0.56) +
    bunch(
      6,
      (i) =>
        `<ellipse cy="-2.45" rx="1.7" ry="2.6" transform="rotate(${i * 60})" fill="${color}" stroke="#795526" stroke-width=".35"/>`,
    ) +
    dot(0, 0, 1.8, '#ffc719', '#a6590e', 0.7) +
    dot(-0.5, -0.6, 0.65, '#fff792')
  )
}
const setDress =
  sym(
    'grass',
    path(
      'M-10 2Q-9 -1 -13 -4Q-7 -4 -4 0Q-5 -6 -2 -8L1 -1Q3 -5 9 -5L5 1L11 -1L8 3Q0 5 -10 2',
      '#386c1d',
      'none',
      0,
      0.67,
    ) +
      path('M-10 1L-17 -3Q-10 -4 -6 -1L-7 -7L-2 -3V-9L2 -2L8 -4L5 1Q-2 3 -10 1', url('blade')) +
      path('M-5 -2L-6 -5L-2 -2L0 -5L1 -2M3 -2L6 -3', 'none', '#dcf550', 0.85),
  ) +
  sym(
    'sprig',
    path('M-4 0Q-4 -3 -8 -4L-3 -4L0 -1L3 -8L4 -4L8 -5L4 0Z', '#367321') +
      path('M-5 -2L-7 -5L-2 -3L-3 -8L1 -4L6 -6L3 -2Z', '#9fcb29'),
  ) +
  sym('daisy', daisy('#ffffd5')) +
  sym('rose', daisy('#ff9673')) +
  sym(
    'stone',
    path('M-15 2L-11 -6L4 -8L14 -4L16 1L13 6L0 9L-11 7Z', '#81664a', ink, 1.1) +
      path('M-15 0L-11 -7L4 -9L14 -5L16 0L8 4L-5 6Z', url('pave'), '#654a38', 0.85) +
      path('M-12 -3L-9 -6L3 -8M10 -4L12 -3', 'none', '#fff2c4', 1.4) +
      path('M-5 0L2 -3L6 -2L-3 1', '#b89866'),
  ) +
  sym(
    'ivy',
    path(
      'M0 0C-12 3 -16 -9 -16 -15Q-10 -18 -5 -14Q-2 -23 4 -25Q14 -16 12 -10L17 -12Q18 0 0 0Z',
      url('leafy'),
      '#1c461c',
      1.8,
    ) +
      path('M0 -2L1 -12L4 -21L3 -10L10 -13L3 -7L1 -1M-1 -2L-11 -12L-3 -8Z', '#4d8920') +
      path('M-13 -13L-9 -13M-4 -13Q-3 -18 3 -22', 'none', '#d5ee47', 1.8),
  )
function paving() {
  let s = path('M655 -3H755V270H665Z', '#837061')
  for (let row = 0; row < 6; row++) {
    const y = -23 + row * 51,
      x = 668
    s += g(
      x,
      y,
      path(
        'M0 4L10 -1L72 0L79 5L80 44L73 48L39 50L31 47L17 50L0 46Z',
        url(row % 2 ? 'pave' : 'tile'),
        '#715c48',
        1.4,
      ) +
        path('M5 7L12 2L70 2L76 5M78 10L78 30', 'none', '#fff5ce', 2, 0.8) +
        path('M14 45L32 41L39 47L44 44L78 41L73 47L38 49L30 46L18 49L4 44Z', '#86634e', 'none', 0, 0.42) +
        bunch(11, () =>
          oval(5 + rand(65), 6 + rand(34), 1 + rn(2), 0.6, rand(2) ? '#877461' : '#fff5c9', 'none', 1, 0.5),
        ) +
        path(
          row % 2
            ? 'M79 22L65 24L58 18L56 20L64 25L53 32L66 26L79 25Z'
            : 'M28 0L37 10L31 17L37 13L45 20L39 11L33 0Z',
          '#8a7958',
          'none',
          0,
          0.8,
        ),
    )
  }
  s += path('M746 -5H756V265H744L742 200L745 163L742 40Z', '#70564b', '#513c32', 1.7)
  for (let i = 0; i < 7; i++)
    s += g(
      746,
      42 * i - 5,
      path('M-1 3L4 0L15 1V42H-1L-3 30Z', url('tile'), '#695349', 1.2) +
        path('M1 6L2 21', 'none', '#f9d7ab', 1.6),
    )
  return s
}
function plot() {
  let s = path('M82 -5H674L681 13L678 36L681 73L677 118L683 158L680 216L685 263H80Z', '#396628', '#3c5026', 2)
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 9; col++) {
      const x = 95 + col * 64.8,
        y = 8 + 48.5 * row,
        light = (row + col) % 2
      s += g(
        x,
        y,
        path('M0 0H65V49H0Z', url(light ? 'sod2' : 'sod')) +
          path(
            'M0 0H65V4L53 3L52 6L43 4L46 6L25 4L19 3L20 5L0 6Z',
            light ? '#dae648' : '#c9e944',
            'none',
            0,
            0.42,
          ) +
          path(
            'M0 42L8 43L7 40L19 44L22 42L37 44L52 40L49 43L61 42L65 45V49H0Z',
            '#447720',
            'none',
            0,
            0.19,
          ) +
          bunch(16, () =>
            g(
              rand(62),
              4 + rand(39),
              path(
                `M0 0l${2 + rand(5)} -1l${3 + rand(5)} 1l-4 1Z`,
                rand(2) ? '#eef953' : '#3b7e18',
                'none',
                0,
                0.2,
              ),
            ),
          ) +
          bunch(4, () =>
            g(
              4 + rand(54),
              7 + rand(37),
              path('M-4 0l-3 -3l5 1l1 -2l2 3l5 -2l-2 3Z', rand(3) ? '#55841e' : '#f0f774', 'none', 0, 0.35),
            ),
          ) +
          use('grass', 8 + rand(47), 12 + rand(34), 0.3 + rn(0.36), rand(30) - 15),
      )
    }
  s += `<rect x="96" y="4" width="581" height="254" fill="url(#lg-rim)"/>`
  for (let i = 0; i < 22; i++) s += use('grass', 674 + rand(7), i * 12, 0.7 + rn(0.43), -40 + rand(80))
  for (let i = 0; i < 64; i++)
    s +=
      use('grass', 95 + i * 9.25, rand(5) + 6, 0.65 + rn(0.54), 25 - rand(50)) +
      use('sprig', 95 + i * 9.25, 255 + rand(9), 0.9 + rn(0.6), 20 - rand(40))
  for (const [x, y] of [
    [106, 42],
    [277, 56],
    [370, 103],
    [226, 156],
    [283, 204],
    [362, 246],
    [470, 9],
    [603, 200],
    [580, 98],
    [664, 143],
    [449, 202],
    [647, 52],
    [324, 8],
    [657, 247],
  ] as const)
    s +=
      use('grass', x, y, 0.79) + use('daisy', x - 6, y - 4, 0.74, 14) + use('daisy', x + 3, y - 1, 0.52, -25)
  return s
}
function porch() {
  let s =
    path('M-4 -4H103V264H-4Z', '#4c642b') +
    path('M-3 98L65 87L108 103L130 116L120 150L73 166L-4 154Z', '#86664a', '#3e4725', 3)
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 3; i++)
      s += use('stone', 48 + i * 29 + (r % 2 ? 2 : 10), 106 + r * 15, 1.06, rand(8) - 4)
  for (let i = 0; i < 15; i++) s += use('stone', 93 + rand(6), i * 18, 0.82, rand(32) - 16)
  s +=
    path('M-5 -5H66V265H-5Z', '#f8d086', '#512a19', 3) +
    bunch(17, (i) => path(`M25 ${i * 16}H66`, 'none', '#b68646', 2))
  s +=
    path('M17 175V108Q19 78 41 78Q67 79 68 107V175Z', '#78341f', '#3d2416', 3) +
    path('M27 168V107Q26 89 42 88Q60 88 60 106V168Z', url('beam'), ink, 2) +
    path('M37 91V166M49 91V166', 'none', '#6e341d', 1.8) +
    path('M30 118V104Q30 95 43 94Q57 95 56 105V118Z', url('blue'), ink, 2) +
    path('M43 94V118M30 106H56', 'none', ink, 2) +
    dot(54, 140, 5, url('gold'), ink, 1.7) +
    dot(53, 138, 1.3, '#fff9bb')
  s += path('M-6 -8H28L35 77L25 98L29 178L36 198L30 269H-6Z', '#652d23', ink, 3)
  for (let r = 0; r < 13; r++)
    s += g(
      0,
      r * 22 - 6,
      path('M-7 0L21 2L27 13L24 22L-4 22Z', url('roof'), '#482018', 2) +
        path('M-3 4L19 5L22 12', 'none', '#ffb953', 2),
    )
  for (const y of [54, 190])
    s += g(
      60,
      y,
      path(
        'M-41 0Q-47 -9 -38 -19Q-15 -18 1 -14Q20 -27 45 -12L51 7L35 23L22 16Q-7 35 -31 20Z',
        '#21491f',
        outline,
        2,
      ) + bunch(12, (i) => use('ivy', rand(76) - 31, rand(31) - 6, 0.62 + rn(0.64), rand(220) - 100)),
    )
  for (let i = 0; i < 28; i++)
    s += use('ivy', rand(97), rand(2) ? rand(27) : 245 + rand(26), 0.47 + rn(0.78), rand(150) - 70)
  for (let i = 0; i < 20; i++)
    s += use(
      i % 2 ? 'daisy' : 'rose',
      19 + rand(85),
      rand(2) ? rand(36) + 50 : rand(32) + 167,
      0.68 + rn(0.47),
      rand(80),
    )
  for (let i = 0; i < 7; i++)
    s += use('grass', 95 + rand(23), i * 37 + rand(13), 0.9 + rn(0.5), rand(46) - 23)
  return s
}
function sundries() {
  let s = ''
  for (let i = 0; i < 10; i++)
    s += use('ivy', 709 + rand(50), rand(2) ? rand(12) : 258 + rand(18), 1.3, rand(80) - 40)
  for (const [x, y] of [
    [696, 8],
    [722, 252],
    [747, 223],
    [98, 95],
    [93, 144],
    [735, 70],
    [744, 165],
  ] as const)
    s += use('sprig', x, y) + use('rose', x + 3, y - 5, 0.7)
  return s
}

const costumes = [
  ['#ff9b4c #ff4a21 #ed252c #b90f28 #781426', '#f58e54 #e7512d #b7342a #742731'],
  ['#fff67a #ffcc17 #ff9312 #dc4c12 #982015', '#ffdb53 #ff9116 #d45718 #632a17'],
  ['#ffa5f6 #e154d7 #b932b8 #7b279b #431948', '#c496ea #9951bc #704596 #472759'],
  ['#fff786 #c5ef44 #83cc1c #4f9c19 #306616', '#94dccf #56b5a9 #307a8c #244763'],
  ['#ffabc4 #ff496d #f63556 #bd163f #811834', '#f6ac61 #ce6035 #8d4223 #6b2925'],
] as const
const fillDefs =
  costumes.map(([root, shell], i) => grad('root' + i, root, true) + grad('shell' + i, shell, true)).join('') +
  grad('bug', '#ecf7b7 #badf8f #7bc08e #4b947a #366360', true) +
  grad('leather', '#e2aa5c #884826 #4b2a24') +
  grad('eye', '#fffef1 #fffde5 #eddca5', true) +
  grad('tongue', '#ffb998 #f06753 #b03742') +
  grad('bud', '#fff696 #ffe02b #fd7a23 #bc320e', true)
const actorDefs =
  sym(
    'frond',
    path(
      'M1 1Q-5 -1 -11 -9Q-13 -13 -12 -18L-8 -15Q-7 -19 -4 -23Q8 -20 11 -13Q12 -8 7 -5L6 -8Q3 -3 1 1Z',
      url('leaf'),
      outline,
      2.3,
    ) +
      path('M1 -1Q1 -10 -5 -18Q1 -14 3 -9L7 -11L4 -7Z', '#376618') +
      path('M-8 -13L-5 -10M-5 -18Q-2 -20 3 -16', 'none', '#eeff72', 2.1),
  ) +
  sym(
    'footleaf',
    path(
      'M0 2Q-9 8 -20 5Q-27 3 -31 -4Q-23 -2 -22 -6Q-14 -10 -10 -6L-12 -11Q-4 -11 3 -2Z',
      url('leaf'),
      outline,
      2.1,
    ) +
      path('M0 0Q-8 -5 -21 0Q-13 -1 -9 1L-14 3L-5 2Z', '#36772a') +
      path('M-24 -2L-20 -4L-15 -5M-9 -8L-5 -6', 'none', '#def85c', 2),
  ) +
  sym(
    'boot',
    path('M-1 -4L8 -4L8 3Q9 6 6 7L-9 7Q-14 4 -11 1Q-8 -2 -2 0Z', url('leather'), ink, 2) +
      path('M-11 4H8', 'none', '#432821', 1.3) +
      path('M-9 1L-6 1M1 -2L5 -2', 'none', '#f5b16f', 1.5),
  ) +
  sym(
    'hand',
    path('M-1 -3Q-6 -7 -6 -4L-5 -2Q-12 -4 -11 0L-7 1Q-10 3 -8 4L-5 4Q-4 7 -1 4L2 1Z', url('bug'), deep, 1.7),
  ) +
  sym('glint', path('M0 -8L2 -2L7 0L2 2L0 8L-2 2L-7 0L-2 -2Z', '#fffbd5', '#ffbb0d', 1)) +
  sym(
    'star',
    path('M0 -13L4 -5L13 -4L7 3L8 11L0 7L-9 11L-7 3L-14 -4L-5 -6Z', url('gold'), '#522e14', 2.2) +
      path('M-9 -3L-3 -4L0 -9', 'none', '#fffdd1', 2) +
      dot(-3, 0, 1.2, ink) +
      dot(3, 0, 1.2, ink) +
      path('M-1 3Q0 5 2 3', 'none', ink, 1.2),
  ) +
  sym(
    'shot',
    path('M-21 -3L-8 -3L-14 -9L-2 -7L0 6L-17 6L-11 2Z', '#ffff8c') +
      oval(0, 0, 8, 7, url('bud'), '#6e3417', 1.6) +
      oval(-2, -3, 3, 1.5, '#fffec0'),
  )
function root(i: number) {
  const hair = [
    [-40, 2, 52],
    [-69, -21, 37],
    [-55, 16, 64],
    [-35, -6, 48],
    [-58, 9, 58],
  ][i]!
  let s =
    use('footleaf', -1, 17, 1, 4) +
    `<g transform="scale(-1 1)">${use('footleaf', -1, 17, 0.95, 3)}</g>` +
    use('frond', -18, 14, 0.82, -61) +
    use('frond', 15, 15, 0.78, 62)
  s += g(-5, -13, hair.map((r, k) => use('frond', k * 2 - 4, 1, k === 1 ? 0.86 : 0.72, r)).join(''))
  s +=
    path(
      'M-23 1Q-23 -13 -10 -16Q-2 -19 12 -16Q23 -13 22 0Q21 13 7 17L0 21L-4 17Q-22 17 -23 1Z',
      url('root' + i),
      '#301f18',
      2.6,
    ) +
    path(
      'M-21 3Q-15 16 -3 13L1 15Q16 13 20 4Q19 12 7 16L0 19L-5 16Q-19 14 -21 3',
      '#391824',
      'none',
      0,
      0.24,
    ) +
    path('M-18 -7Q-16 -12 -10 -12', 'none', '#fff69d', 3, 0.89) +
    oval(-19, -3, 1.4, 1.1, '#fffbd4') +
    path('M-21 5L-16 6M-20 8L-17 9', 'none', '#6c231c', 1.35, 0.7)
  s +=
    path('M-11 -7Q-14 4 -4 6Q5 7 6 -2L-5 -8Z', url('eye'), ink, 1.9) +
    path('M8 -3Q7 4 14 4Q21 3 18 -10Z', url('eye'), ink, 1.8) +
    oval(1, 0, 2.9, 4, deep) +
    oval(15, -1, 2.4, 3.4, deep) +
    dot(1.7, -1.6, 1, 'white') +
    dot(15.5, -2.1, 0.95, 'white') +
    path('M-13 -10Q-4 -10 7 -3Q15 -11 20 -12L18 -8L8 -1L4 -1L-11 -6Z', '#3c2518', ink, 1.1) +
    path('M3 10Q12 5 19 6Q19 11 14 12Q7 13 3 10Z', '#44182a', ink, 1.6) +
    path('M7 9L12 7L13 10L9 11Z', '#fffde2') +
    path('M14 11L17 9L16 11Z', '#ff8d74') +
    path('M0 10Q1 8 3 8', 'none', ink, 1.6) +
    dot(-11, 7, 1, '#8a3120') +
    dot(-8, 9, 0.82, '#8a3120')
  if (i === 0)
    s +=
      path('M-12 -15Q-23 -27 -27 -15Q-22 -12 -12 -15Z', url('leaf'), outline, 1.8) +
      use('daisy', -12, -16, 0.89, -13)
  if (i === 1)
    s +=
      path(
        'M-19 -7Q-27 -14 -18 -18L-17 -14Q-14 -26 -5 -23L-3 -19Q7 -26 13 -16L10 -14Q21 -21 22 -12L14 -10Q1 -17 -13 -10Z',
        url('gold'),
        ink,
        2,
      ) + path('M-12 -16L-9 -19L-6 -17M2 -18L6 -19', 'none', '#fffdb0', 2)
  if (i === 2)
    s +=
      path('M-16 -12Q-14 -16 -9 -16Q-2 -18 9 -15L11 -12Q-4 -14 -16 -10Z', '#ec462d', ink, 1.3) +
      path('M-14 -14Q-20 -23 -28 -20L-23 -17L-30 -15Q-22 -11 -14 -14Z', '#f84c27', ink, 1.7) +
      dot(-14, -13, 3, '#ec3518', ink, 1.3)
  if (i === 3)
    s +=
      path(
        'M-23 -2Q-28 -19 -14 -22Q-5 -27 12 -20L21 -17L29 -14L17 -10Q4 -16 -7 -12Q-18 -10 -23 -2Z',
        url('leaf'),
        outline,
        2.3,
      ) +
      path('M-18 -10Q-13 -21 6 -20L-9 -15L-13 -11L-10 -17Z', '#d4e82b') +
      path('M-17 -10Q-5 -17 15 -14', 'none', '#35741d', 1.3)
  if (i === 4) s += use('daisy', -12, -14, 1.52, -19) + use('daisy', -21, -8, 0.94, 4)
  return s
}
function bug(i: number) {
  let s =
    path('M8 1Q20 7 16 16L20 20M-3 3Q-1 10 -9 12L-12 19', 'none', deep, 7) +
    path('M8 1Q20 7 16 16L20 20M-3 3Q-1 10 -9 12L-12 19', 'none', '#83ba83', 3.9) +
    use('boot', 15, 19, 0.89, -12) +
    use('boot', -15, 18, 0.95, 9)
  s +=
    path('M-5 -1Q-14 8 -21 4', 'none', ink, 7) +
    path('M-5 -1Q-14 8 -21 4', 'none', '#70ae86', 4) +
    use('hand', -20, 4, 0.91, 13)
  s +=
    path(
      'M0 -12Q5 -27 22 -21Q35 -16 33 -2Q32 9 23 12L27 15Q12 18 4 12Q-5 4 0 -12Z',
      url('shell' + i),
      ink,
      2.4,
    ) +
    path(
      'M14 9C33 10 34 -14 19 -15C10 -17 6 -9 10 -3C13 2 21 2 22 -4Q22 -9 17 -8L16 -4',
      'none',
      '#45251e',
      2.3,
      0.87,
    ) +
    path('M24 3Q30 -3 26 -9M11 -19Q17 -23 23 -18', 'none', '#fff8af', 2.4, 0.82) +
    path('M29 -14L27 -11M33 -3L30 -2M29 6L25 4M21 12V8', 'none', '#512c27', 1.4, 0.84)
  s +=
    path('M-7 -7Q9 -10 16 4L13 13Q0 17 -6 10L-12 0Z', url('bug'), deep, 2.1) +
    path('M-9 -2Q3 -2 9 -8L13 -6L18 -10L17 -4L22 -1L12 -1Q2 5 -7 4Z', '#dd3b22', ink, 1.7) +
    path('M-5 1L1 0M6 -3L9 -4M13 -4L16 -6', 'none', '#ffc642', 2)
  s +=
    path('M-16 -18Q-18 -28 -26 -25M-7 -18Q-5 -28 2 -28', 'none', deep, 2.4) +
    dot(-27, -25, 3, '#72af7e', deep, 1.8) +
    dot(2, -28, 3.4, '#9ed06c', deep, 1.8)
  s +=
    path(
      'M-28 -9Q-31 -21 -17 -22Q-2 -26 4 -15Q9 -5 -1 0Q-3 6 -15 8Q-28 8 -27 4L-23 0Q-32 -1 -28 -9Z',
      url('bug'),
      deep,
      2.4,
    ) +
    path('M-26 -1L-8 -5Q-9 3 -17 5L-25 4Z', '#421d25', deep, 1.8) +
    path('M-24 4Q-18 0 -14 3L-18 5Z', '#ff9983') +
    path('M-23 -1L-18 -2L-17 2L-21 3Z', '#fffbdc', ink, 1.2) +
    path('M-13 -5Q-8 -6 -6 -3', 'none', deep, 1.6) +
    oval(-24, -14, 7.8, 8.6, url('eye'), deep, 1.9) +
    oval(-12, -14, 8.6, 9.7, url('eye'), deep, 2) +
    oval(-27, -12, 2.65, 3.2, deep) +
    oval(-15, -12, 2.5, 3, deep) +
    dot(-27.4, -13, 0.78, 'white') +
    dot(-15.7, -13, 0.84, 'white')
  if (i % 2)
    s +=
      path('M-20 -18Q-18 -25 -10 -24Q-4 -23 -4 -16Z', '#70aa74', deep, 1.8) +
      path('M-31 -16Q-30 -24 -24 -23L-20 -18Z', '#89ba79', deep, 1.6)
  s +=
    path('M-29 -6Q-30 -10 -24 -9L-20 -7Q-24 -3 -29 -6Z', '#98c978', deep, 1.6) +
    dot(-26, -7, 0.84, deep) +
    dot(-3, -6, 1.05, '#35614b') +
    dot(0, -10, 1.35, '#396f54') +
    dot(1, -6, 0.7, '#396f54') +
    path('M11 3Q15 11 6 14L0 13', 'none', deep, 6.8) +
    path('M11 3Q15 11 6 14L0 13', 'none', '#8fc081', 3.4) +
    use('hand', 1, 13, 0.83, -10)
  if (i === 1)
    s +=
      path(
        'M-31 -20Q-31 -25 -23 -26L-10 -29Q-2 -29 0 -23L3 -19L-7 -20L-26 -18L-36 -16Z',
        url('light'),
        ink,
        1.9,
      ) + path('M-26 -22L-21 -24L-11 -25', 'none', '#fff19a', 2.2)
  if (i === 3)
    s +=
      path('M-34 -17L-18 -18L-3 -19L-5 -12Q-11 -5 -18 -13L-20 -12Q-24 -6 -31 -11Z', '#35273b', ink, 1.6) +
      path('M-28 -15L-30 -13M-9 -17L-14 -12M-25 -15L-27 -12', 'none', '#b6e5f6', 1.7)
  if (i === 4) s += use('frond', 15, -18, 0.73, -55) + use('rose', 14, -19, 1.2, 4)
  return s
}
function plaque(icon: string, id: string) {
  return (
    path(
      'M-49 -17L-15 -16L-10 -13L-7 -16L47 -18L50 -8L47 0L51 11L45 18L-44 19L-49 14L-47 4L-52 0Z',
      '#65321e',
      ink,
      2.7,
    ) +
    path(
      'M-49 -17L-14 -16L-11 -12L-8 -16L47 -18L46 -9L43 1L48 10L45 14L-43 15L-47 10L-45 2L-50 -2Z',
      url('beam'),
      ink,
      1.8,
    ) +
    path('M-46 -11L-23 -12M-5 -12L40 -14M37 -11L41 -11M-43 9L-30 9', 'none', '#ffe076', 1.7) +
    path('M-42 4Q-25 2 -15 6L-4 4L23 10L36 7M-33 -5L-14 -5M-43 12L-1 10', 'none', '#703718', 1.2) +
    path('M-12 -11L39 -12L41 8L37 10L-12 11Z', '#3e2016', '#803d1b', 1.5) +
    use(icon, -28, -1, icon === 'star' ? 1.16 : 0.5, -8) +
    `<g id="lg-${id}"></g>`
  )
}
function banner() {
  return g(56, 29, plaque('star', 'score'), 'rotate(-3)') + g(56, 227, plaque('bug1', 'count'), 'rotate(3)')
}
export function paint() {
  seed = 420
  return (
    `<defs>${greens}${fillDefs}${setDress}${actorDefs}<radialGradient id="lg-rim" cx="50%" cy="45%" r="68%"><stop offset=".34" stop-color="#ffff53" stop-opacity=".09"/><stop offset=".75" stop-color="#51821c" stop-opacity=".04"/><stop offset="1" stop-color="#1c4b28" stop-opacity=".43"/></radialGradient>` +
    bunch(5, (i) => sym('rootman' + i, root(i)) + sym('bug' + i, bug(i))) +
    `</defs>` +
    paving() +
    plot() +
    porch() +
    sundries() +
    banner() +
    `<g id="lg-stripe"></g><g id="lg-effects" pointer-events="none"></g><g id="lg-units"></g>`
  )
}

export function wordSign(word: string, active: boolean, cursor: number, wobbles: boolean) {
  const width = word.length * 12 + 24,
    w = width / 2,
    tag = `M${-w} -10l4 -5 20 1 4 -1 ${width - 32} 1 4 6 -2 5 1 12 -5 5 -17 -1 -5 2 ${-width + 32} -2 -6 -5 2 -6Z`
  let out = path(tag, '#111f0d', 'none', 1, 0.45)
  out =
    g(0, 3, out) +
    path(tag, active ? url('paper') : url('chip'), active ? '#6f3416' : '#3d2816', active ? 2.5 : 1.9) +
    path(`M${-w + 6} -11h${width - 13}`, 'none', active ? '#fffde1' : '#c79554', 1.4)
  if (!active) out += text(0, 6, word, 20, '#fffadb', '#341f14', 1.8)
  else {
    out += path(`M${-w - 19} -7l11 7 -11 8 2 -8Z`, url('gold'), '#694120', 2)
    const letters = Array.from(
      word,
      (c, j) =>
        `<tspan fill="${j < cursor ? '#4e7718' : j === cursor && wobbles ? '#bb1d18' : '#452116'}" text-decoration="${j === cursor ? 'underline' : 'none'}">${c}</tspan>`,
    ).join('')
    out += `<text x="1" y="6" text-anchor="middle" font-size="20" font-weight="650" letter-spacing="1.3">${letters}</text>`
  }
  return out
}
export { g, use, path, oval, text, bunch, rn, center, px, wx }
