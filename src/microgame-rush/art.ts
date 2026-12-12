const ink = '#170f24',
  milk = '#fffef0',
  pink = '#ff2570',
  sun = '#ffef2b'
const g = (t: string, s: string, extra = '') => `<g transform="${t}" ${extra}>${s}</g>`,
  m = (x: number, y: number, s: string) => g(`translate(${x} ${y})`, s),
  attrs = (c: string, w: number, k: string) => `fill="${c}" stroke="${w ? k : 'none'}" stroke-width="${w}"`,
  p = (d: string, c = ink, w = 0, k = ink) => `<path d="${d}" ${attrs(c, w, k)}/>`,
  l = (d: string, w = 4, k = ink) => p(d, 'none', w, k),
  o = (x: number, y: number, rx: number, ry: number, c: string, w = 0, k = ink) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${attrs(c, w, k)}/>`,
  r = (x: number, y: number, a: number, b: number, c: string, rad = 0, w = 0, k = ink) =>
    `<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${rad}" ${attrs(c, w, k)}/>`,
  repeat = (n: number, fn: (index: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join(''),
  txt = (x: number, y: number, str: string, size: number, c = milk, anchor = 'start', weight = 700) =>
    `<text x="${x}" y="${y}" fill="${c}" font-weight="${weight}" font-size="${size}" font-family="Fredoka,sans-serif" text-anchor="${anchor}" letter-spacing=".025em">${str}</text>`,
  spark = (x: number, y: number, s: number, c = milk) =>
    g(`translate(${x} ${y}) scale(${s})`, p('M0 -16 Q1 -2 12 0 Q2 1 0 16 Q-1 2 -12 0 Q-2 -1 0 -16', c, 2)),
  star = (x: number, y: number, s: number, c = sun) =>
    g(
      `translate(${x} ${y}) scale(${s})`,
      p('M0 -22 L6 -7 23 -6 10 4 13 20 0 12 -14 20 -10 4 -22 -6 -6 -7Z', c, 3.6),
    )
function fan(x: number, y: number, n: number, base: string, alt: string, angle = 0) {
  return (
    r(0, 0, 750, 260, base) +
    m(
      x,
      y,
      repeat(n, (i) =>
        g(
          `rotate(${(i * 360) / n + angle})`,
          p(`M0 0L900 0 900 ${Math.round(900 * Math.tan(Math.PI / n))}Z`, alt),
        ),
      ),
    )
  )
}
function dots(id: string, c: string, size: number, d: number) {
  return `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">${o(size / 2, size / 2, d, d, c)}</pattern>`
}
const glyph: Record<string, string> = {
  E: 'M0 1 37 0 37 14 15 15 15 23 32 22 32 36 15 36 15 46 38 45 38 60 1 61Z',
  F: 'M0 1 39 0 38 15 16 15 16 24 34 23 34 38 16 38 16 60 1 61Z',
  A: 'M0 59 10 2 32 0 42 59 27 61 26 50 15 50 14 60Z M16 38 24 38 20 15Z',
  C: 'M40 20 25 24 Q26 12 21 13 Q14 13 15 31 Q15 49 22 47 Q26 47 26 37 L40 39 Q41 60 21 61 Q0 62 0 31 Q0 0 21 0 Q39 -1 40 20Z',
  H: 'M1 1 16 0 16 22 25 22 25 2 40 1 39 60 24 60 25 37 15 37 16 59 0 61Z',
  K: 'M0 1 15 0 15 23 26 0 42 2 27 27 42 58 25 61 15 36 15 59 0 60Z',
  L: 'M0 2 17 0 15 45 36 43 37 60 1 60Z',
  M: 'M0 60 1 1 18 0 24 24 31 1 47 0 49 59 35 61 34 29 27 52 20 52 14 29 15 60Z',
  O: 'M21 0 Q43 -1 42 31 Q42 62 21 61 Q-1 61 0 31 Q-1 0 21 0Z M21 14 Q15 14 15 31 Q15 47 21 47 Q27 47 27 31 Q27 14 21 14Z',
  P: 'M0 2 Q41 -8 40 20 Q40 42 15 40 L16 60 1 61Z M15 13 15 28 Q25 29 25 20 Q25 12 15 13Z',
  R: 'M0 2 Q40 -7 39 19 Q39 32 29 35 L42 58 25 61 15 39 15 59 1 60Z M15 12 15 26 Q25 27 25 19 Q25 11 15 12Z',
  S: 'M38 16 24 21 Q23 10 17 14 Q11 19 23 24 Q42 31 39 46 Q36 63 17 61 Q1 60 0 44 L15 40 Q17 52 23 47 Q27 42 15 37 Q-2 30 1 15 Q4 -1 21 0 Q36 0 38 16Z',
  T: 'M0 1 43 0 44 15 30 15 30 59 14 61 14 16 1 17Z',
  U: 'M0 2 15 0 15 39 Q15 48 21 47 Q26 47 26 38 L25 1 41 1 41 42 Q41 62 20 61 Q0 61 0 41Z',
  Y: 'M0 1 16 0 22 22 29 0 45 2 30 36 31 60 14 61 15 36Z',
  '!': 'M0 0 18 1 14 41 2 41Z M15 54 A8 8 0 1 0 -1 54 A8 8 0 1 0 15 54Z',
}
function shout(word: string, col: string, edge: string) {
  let x = 0
  const shapes = Array.from(word + '!', (ch, i) => {
    let at = x
    x += (({ M: 50, L: 38, '!': 19, T: 45, Y: 45 } as Record<string, number>)[ch] || 42) + 3
    return `<path fill="inherit" d="${glyph[ch]}" transform="translate(${at} ${[1, -3, 0, 2, -2, 0][i]}) rotate(${[-6, 1, 4, -4, 3, 6][i]} 20 28)"/>`
  }).join('')
  const layer = (off: string, color: string, w: number) =>
    `<g transform="translate(${off})" stroke="${color}" stroke-width="${w}" fill="${color}" fill-rule="evenodd">${shapes}</g>`
  return g(
    `translate(28 88) rotate(-7 110 34) skewX(-6) scale(${244 / x} 1.1)`,
    layer('3 5', milk, 17) +
      layer('5 8', ink, 10) +
      layer('3 5', edge, 8) +
      layer('0 0', ink, 7.8) +
      layer('0 0', col, 0),
  )
}
function confetti() {
  return [
    [292, 58, 20],
    [695, 91, 71],
    [390, 37, -18],
    [644, 216, 117],
    [323, 188, 213],
    [732, 142, 125],
    [469, 238, 95],
    [302, 108, 169],
    [625, 31, 171],
    [407, 95, 159],
    [554, 19, -15],
    [681, 154, -100],
  ]
    .map(([x, y, a], i) =>
      g(
        `translate(${x} ${y}) rotate(${a})`,
        i % 3 ? p('M0 0L2 17L11 14L8 -1Z', [pink, '#51ebd1', sun][i % 3]!, 2.5) : star(0, 0, 0.67),
      ),
    )
    .join('')
}

function slurp(n: number, win: boolean, miss: boolean) {
  const green = '#bcf32c',
    jade = '#33ba69',
    red = '#ff3a36',
    gold = '#ffba23',
    cream = '#fff59d',
    blue = '#34dff7'
  const ray =
    fan(465, 132, 18, '#ffec17', '#ffb511', 5) +
    p(
      'M0 0H345L269 41L311 55L205 83L228 138L120 175L258 212L215 236L298 260H0ZM750 0H690L724 65L668 121L750 205Z',
      'url(#rushDots)',
    ) +
    p(
      'M0 30L215 88L0 50M0 191L144 153L0 203M266 0L372 70L287 0M372 0L408 58L386 0M567 0L525 49L587 0M750 201L684 182L750 220M750 67L664 88L750 47',
      milk,
    )
  function eye(x: number, y: number, a: number, s: number) {
    return g(
      `translate(${x} ${y}) rotate(${a}) scale(${s})`,
      p('M-51 17Q-59 -50 -9 -56Q34 -66 49 -17Q60 45 5 50Q-40 57 -51 17Z', green, 6) +
        o(0, 0, 44, 46, milk, 5) +
        p('M-40 12Q-26 35 1 35Q29 35 42 8Q36 40 6 43Q-26 49 -40 12', '#c9edec') +
        (win
          ? l('M-24 10Q-8 -26 20 5', 9)
          : miss
            ? l('M-19 -12L16 3L-20 19', 8)
            : m(
                -12 + n,
                11 + (n % 2) * 6,
                o(0, 0, 20, 24, ink) +
                  o(2, 0, 13, 15, '#12a6b6') +
                  o(1, 2, 9, 11, ink) +
                  o(7, -9, 6.8, 7, milk) +
                  o(-6, 8, 3.5, 4, milk),
              )) +
        l('M-36 -17Q-32 -31 -18 -36', 4, 'white'),
    )
  }
  const tuft =
    p(
      'M536 54Q520 20 543 -14Q548 15 568 16Q590 20 591 -20Q613 1 605 17Q632 -4 644 14Q627 14 616 45L564 81Z',
      red,
      6,
    ) + p('M557 37Q549 29 547 12Q576 43 599 10L592 42Z', '#ff921c')
  const mask =
    p('M622 143Q708 146 735 108Q735 137 708 145Q739 139 764 159L763 190Q709 168 657 175Z', red, 6) +
    p('M512 201L662 161Q748 232 770 289H485Q481 239 512 201', red, 6) +
    p('M521 201L654 194L576 270H545Z', milk, 6) +
    p('M620 255L665 205L693 231L683 264Z', '#ff8531', 5) +
    l('M610 261L657 216', 5, ink)
  const face =
    p(
      'M479 130Q449 95 480 62Q538 2 618 44Q661 57 673 104Q713 114 698 169Q683 219 596 229Q477 245 466 182Z',
      green,
      7,
    ) +
    p('M473 173Q529 225 616 192Q679 167 677 110Q709 126 694 173Q675 216 595 225Q480 239 473 173', jade) +
    p('M474 169Q505 199 572 184Q627 169 648 200Q610 232 530 222Q475 218 474 169Z', '#fff589', 4) +
    o(658, 125, 12, 16, jade) +
    o(642, 145, 5, 7, jade) +
    o(672, 147, 5, 6, jade) +
    l('M661 106Q684 110 690 124', 4) +
    l('M683 135Q687 140 683 147', 4, milk)
  const eyes =
    eye(504, 75, -17, 0.94) +
    eye(602, 73, 15, 1.12) +
    p('M512 137L506 130Q498 125 500 134L507 139ZM529 134L532 125Q536 120 537 130L535 134Z')
  const cheeks =
    g(
      'translate(611 155) rotate(-14)',
      o(0, 0, 36 + n * 1.2, 19, '#ff7970') + l('M-21 6L-13 -7M-5 6L3 -7M11 6L19 -7', 3.5),
    ) + l('M570 145Q551 163 570 175M560 142L555 147', 4)
  const lips = m(
    (n % 2) * 6,
    0,
    p('M519 158Q506 129 480 131Q454 132 459 158Q444 172 460 188Q478 208 511 178Q521 174 519 158Z', '#ff4780', 6) +
      p('M501 157Q482 144 474 154Q462 172 489 177Q498 176 501 157Z', ink, 3) +
      l('M468 145Q476 136 485 141M464 178L469 182', 4, milk),
  )
  const grin =
    p('M487 155Q520 162 554 146Q561 195 520 199Q489 198 487 155Z', ink, 5) +
    p('M490 157Q519 161 551 150L550 161Q528 171 492 168Z', milk) +
    p('M501 188Q511 172 538 189Q518 204 501 188', '#ff4674')
  const sweat =
    g(
      `translate(${700 + 3 * n} ${50 - 2 * n}) rotate(31)`,
      p('M0 20Q-24 -15 1 -17Q25 -16 0 20Z', blue, 4) + o(-4, -8, 4, 5, milk),
    ) + g('translate(726 88) rotate(62)', p('M0 15Q-16 -12 0 -12Q17 -11 0 15Z', blue, 4))
  const character = g(
    `translate(542 158) scale(${1 + 0.017 * n} ${1 + 0.027 * (n % 2)}) translate(-542 -158)`,
    mask + tuft + face + eyes + cheeks + (win ? grin : lips) + (win ? spark(711, 75, 1.8) : sweat),
  )
  const seaweed = g(
    'translate(357 178) rotate(13)',
    r(-10, -52, 32, 52, '#183854', 2, 4) + p('M-6 -48L-6 -6L0 -40L13 -48Z', '#32785e'),
  )
  const sticks =
    l('M365 169L300 23M374 172L329 18', 10) +
    l('M365 169L300 23M374 172L329 18', 4, '#f74a28') +
    l('M300 23L308 41M329 18L335 37', 4, milk)
  const egg = g(
    'translate(326 166) rotate(-27)',
    o(0, 0, 23, 31, milk, 3.5) + o(-1, 0, 15, 19, gold, 2.5) + o(5, -5, 4, 6, cream),
  )
  const broth =
    p('M290 185Q293 157 368 157Q441 159 452 186Q455 234 371 221Q292 212 290 185Z', milk, 5) +
    o(371, 187, 74, 24, '#ed6e18', 3) +
    p('M307 186Q319 174 332 187Q344 163 354 174Q370 159 385 178Q409 165 434 194L397 207L324 207Z', gold, 3)
  const scallion = (x: number, y: number, s: number, a: number) =>
    g(`translate(${x} ${y}) rotate(${a}) scale(${s})`, o(0, 0, 9, 6, green, 2.6) + o(0, 0, 4, 2.5, jade, 1.5))
  const cake = g(
    'translate(415 180) rotate(-18)',
    p(
      'M-20 4Q-26 -6 -15 -9Q-17 -19 -6 -16Q-2 -25 5 -17Q17 -21 17 -10Q28 -7 20 3Q25 15 13 15Q12 24 2 19Q-11 26 -13 14Q-23 15 -20 4Z',
      milk,
      3,
    ) + l('M12 9Q-6 20 -12 6Q-16 -8 -3 -11Q10 -13 12 -3Q14 7 4 7Q-5 8 -4 1Q-3 -4 3 -1', 4, pink),
  )
  const bowl =
    p('M287 184Q370 215 454 184Q443 246 370 253Q308 249 287 184Z', red, 5) +
    p('M310 214Q367 235 438 209Q420 244 370 250Q331 247 310 214', '#c91842') +
    l('M290 188Q362 218 452 188', 6, milk) +
    l(
      'M305 207L310 216L325 220L320 210L312 209M331 213L335 224L351 226L350 217L343 216M365 217L365 227L378 227L378 218L372 218M391 216L389 226L404 224L407 214L399 215M419 211L416 220L430 215L435 206L427 208',
      3.3,
      cream,
    ) +
    l('M327 231Q345 244 371 244', 3.5, '#ff8660')
  const strands = repeat(3, (i) => {
    const y = 156 + i * 6,
      amp = 31 - n * 5,
      x = 350 + i * 10 + 3 * (n % 2),
      path = `M${x} 185 C${x - 8} ${115 - amp},${422 - amp} ${103 + amp},${430 + amp / 2} ${y - 8}Q463 ${y + 11 - n * 2} ${488 + 5 * (n % 2)} ${y}`
    return l(path, 9) + l(path, 5.5, i === 1 ? gold : cream)
  })
  const swing = win
    ? l('M369 148Q380 141 371 127Q363 114 377 103M399 151Q391 140 402 129', 5, milk)
    : strands +
      scallion(433 + n * 10, 109 + n * 7, 0.88, n * 36 - 30) +
      scallion(405 + n * 13, 86 + n * 9, 0.68, n * 70 - 55) +
      o(446 + n * 7, 131, 5, 5, red, 2) +
      l('M415 117L428 126M411 125L421 131M452 202L468 190', 3)
  return (
    ray +
    spark(241, 42, 1.3) +
    spark(394, 42, 0.92) +
    star(730, 190, 0.66) +
    character +
    sticks +
    seaweed +
    broth +
    egg +
    cake +
    scallion(334, 189, 1, 30) +
    scallion(392, 188, 0.75, 12) +
    swing +
    bowl
  )
}

function chomp(n: number, win: boolean, miss: boolean) {
  const pur = '#281439',
    gum = '#f03760',
    hi = '#ff93a6',
    shade = '#9d2056',
    sky = '#45d5ed',
    sky2 = '#299ddd',
    ivory = '#fffeef',
    b = (x: number, y: number, w: number, h: number, c: string) => r(x, y, w, h, c),
    bg =
      b(0, 0, 150, 52, sky) +
      b(0, 0, 150, 9, '#39bfec') +
      b(0, 0, 150, 4, '#37b1e5') +
      b(0, 37, 150, 6, '#8aedee') +
      b(0, 43, 150, 9, '#ffe4b1') +
      repeat(15, (i) => b(i * 10, 43, 5, 4, '#ff867d') + b(i * 10 + 5, 47, 5, 5, '#ff867d'))
  const cloud = (x: number, y: number) =>
    m(
      x,
      y,
      p('M0 0V-3H4V-6H8V-10H16V-8H19V-5H24V-3H26V0Z', ivory) +
        b(0, 0, 26, 1, '#a4f9ff') +
        b(4, 1, 19, 1, '#a4f9ff'),
    )
  const hills =
    repeat(6, (i) =>
      m(
        i * 29 - 5,
        42,
        p('M0 0V-6H2V-10H4V-13H7V-15H17V-13H20V-9H23V-6H25V0Z', sky2) +
          p('M2 0V-6H4V-9H6V-12H8V-13H15V-12H17V-10H19V0Z', '#69ecc4') +
          b(7, -10, 3, 2, '#fff99e'),
      ),
    ) + b(0, 42, 150, 1, pur)
  const tooth = (i: number, low: boolean) =>
    m(
      i * 7,
      0,
      p('M0 0H8V6H7V8H6V9H2V8H1V6H0Z', pur) +
        p('M1 0H7V6H6V7H5V8H3V7H2V6H1Z', ivory) +
        b(1, 0, 1, 5, '#a1c2df') +
        b(2, 5, 1, 2, '#a1c2df') +
        b(3, 7, 2, 1, '#a1c2df') +
        b(2, 0, 5, 1, low ? '#fff7ce' : '#ccede9'),
    )
  const jaw = (low: boolean) =>
    p('M-4 -1V-7H-2V-9H1V-10H40V-9H44V-7H46V2H43V1H0V2H-3V-1Z', pur) +
    p('M-2 -1V-6H0V-7H2V-8H40V-7H43V-6H44V-1Z', gum) +
    b(0, -6, 35, 2, hi) +
    b(2, -6, 8, 1, ivory) +
    b(39, -7, 3, 6, shade) +
    b(-1, -2, 45, 1, shade) +
    repeat(6, (i) => tooth(i, low))
  const wind = m(
    121,
    18,
    p('M0 0H5V4H12V-2H14V-4H19V-2H21V4H19V7H21V13H19V15H14V13H12V8H0Z', pur) +
      b(1, 5, 14, 2, '#cda874') +
      b(13, -1, 6, 5, '#ffd355') +
      b(15, -3, 3, 9, '#ffd355') +
      b(15, 0, 3, 3, sky) +
      b(13, 8, 6, 4, '#ffd355') +
      b(15, 6, 3, 8, '#ffd355') +
      b(15, 9, 3, 3, sky) +
      b(14, 0, 1, 3, milk) +
      b(14, 8, 1, 3, milk),
  )
  const hinge =
    p('M103 13H122V16H126V22H129V27H126V35H123V39H108V27H117V22H103Z', pur) +
    b(119, 19, 6, 12, shade) +
    b(118, 21, 9, 6, gum) +
    b(121, 22, 4, 4, pur) +
    b(121, 22, 3, 3, '#fff69d')
  const top = g(
    `translate(119 ${win ? 20 : 16 + n}) rotate(${win ? 0 : 7 - n * 1.5}) translate(-41 0)`,
    jaw(false),
  )
  const bread =
    p('M-8 4V-1H-10V-6H-9V-8H-7V-9H7V-8H9V-6H10V-1H8V4Z', pur) +
    p('M-7 3V-2H-9V-5H-8V-7H-6V-8H6V-7H8V-5H9V-2H7V3Z', '#d6712c') +
    p('M-6 2V-3H-7V-5H-5V-6H5V-5H7V-3H6V2Z', '#ffe891') +
    b(-5, -2, 2, 1, '#ff9362') +
    b(4, -2, 2, 1, '#ff9362') +
    b(-3, -4, 1, 2, pur) +
    b(3, -4, 1, 2, pur) +
    b(-1, -1, 3, 2, pur) +
    b(0, 0, 1, 1, '#f5283f') +
    b(-11, 0, 3, 1, pur) +
    b(-12, -2, 1, 3, pur) +
    b(8, 0, 3, 1, pur) +
    b(11, -2, 1, 3, pur) +
    b(-5, 4, 2, 1, pur) +
    b(3, 4, 2, 1, pur)
  const snack = g(`translate(${70 + n * 6} ${25 + n * 0.5}) rotate(${miss ? -18 : (n % 2) * 5})`, bread)
  const heart = (x: number, y: number) =>
    m(
      x,
      y,
      p('M0 0V-4H2V-5H4V-4H5V-3H6V-4H7V-5H9V-4H11V0H10V1H9V2H8V3H7V4H6V5H5V4H4V3H3V2H2V1H1V0Z', pur) +
        p('M1 -1V-3H2V-4H4V-3H5V-2H6V-3H7V-4H9V-3H10V-1H9V0H8V1H7V2H6V3H5V2H4V1H3V0H2V-1Z', '#ff2a64') +
        b(2, -3, 2, 1, milk),
    )
  const aside = win
    ? heart(61, 18) +
      heart(131, 10) +
      repeat(9, (i) => b(63 + (i % 3) * 4, 22 + i * 2, 2, 2, i % 2 ? '#ffa323' : sun))
    : p('M59 11H61V16H59ZM54 14H56V16H58V18H56V16H54ZM61 10H62V12H61Z', pur) +
      b(56, 23, 2, 1, milk) +
      b(53, 26, 5, 1, milk)
  return g(
    'scale(5)',
    bg +
      cloud(29, 12) +
      cloud(135, 16) +
      cloud(47, 25) +
      cloud(2, 27) +
      hills +
      b(80, 49, 39, 2, shade) +
      b(84, 51, 30, 1, shade) +
      wind +
      hinge +
      g('translate(78 38) scale(1 -1)', jaw(true)) +
      top +
      (win ? '' : snack) +
      aside,
    'shape-rendering="crispEdges"',
  )
}

function pluck(n: number, win: boolean, miss: boolean) {
  const paper = '#fffef5',
    gray = 'url(#rushInk)',
    delta = n * 7
  const speed = repeat(27, (i) =>
    g(
      `translate(498 118) rotate(${i * 11.1 - 157})`,
      p(`M${128 + (i % 7) * 16} 0L400 -${1 + (i % 5)}L400 ${2 + (i % 6)}Z`, '#332f36'),
    ),
  )
  const bg =
    r(0, 0, 750, 260, paper) + speed + p('M0 251L221 168L314 260H0ZM0 0H226L0 100ZM684 260L750 223V260Z', gray)
  const y = win ? 108 : 104 - delta,
    x = 501 + (n % 2) * 5
  const skull = `M306 266Q283 242 308 222Q297 132 406 116Q451 110 ${x - 21} ${y + 6}Q${x - 4} ${y - 1} ${x} ${y}Q${x + 8} ${y - 2} ${x + 20} ${y + 8}Q561 117 585 119Q723 131 689 243L693 270Z`
  const head =
    p('M321 266Q279 277 272 217Q271 174 320 190M671 193Q730 159 720 229Q713 264 675 267', paper, 6) +
    l('M300 236Q286 230 287 207L304 218M697 226L707 200', 4) +
    p(skull, paper, 7) +
    p(
      'M309 239Q297 148 392 121Q319 155 340 253L325 263Z M640 134Q692 170 658 261L684 264Q713 172 640 134Z',
      gray,
    ) +
    l('M318 178Q331 145 373 132M635 144Q672 162 679 182', 2.2) +
    l(
      `M${x - 29} ${y + 21}Q${x - 3} ${y + 4} ${x + 23} ${y + 17} M${x - 17} ${y + 25}Q${x} ${y + 14} ${x + 10} ${y + 22}`,
      3,
    )
  const eye = (x: number, d: number) =>
    g(
      `translate(${x} 202) rotate(${d * (8 + n)})`,
      o(0, 0, 59, 53, paper, 5) +
        l('M-52 -33Q-31 -64 16 -58M25 -58L45 -50M-29 52Q-23 57 -9 58', 2.5) +
        (win
          ? l('M-36 -8Q-10 36 34 -9', 7)
          : miss
            ? l('M-25 -16L20 4L-25 18', 10)
            : o(d * 13, -28, 12 - n / 1.3, 17 - n, ink) + o(d * 13 + 1, -32, 3.5, 4, paper)) +
        p('M-62 -45Q-28 -91 49 -64Q-37 -76 -62 -45'),
    )
  const face =
    eye(412, 1) +
    eye(585, -1) +
    o(338, 240, 25, 14, '#ffa5a2') +
    o(651, 241, 25, 14, '#ffa5a2') +
    l('M320 247L337 231M337 247L352 232M644 247L658 230M631 247L645 232M655 247L667 231', 2.5) +
    p('M490 213Q452 240 496 246Q528 247 512 222', paper, 5) +
    o(485, 235, 6, 3, ink) +
    o(508, 235, 4, 3, ink) +
    l('M342 159Q339 138 360 102M373 128L374 114M648 148L662 113', 3)
  const sprout = g(
    `translate(${x} ${win ? 39 : y - 26}) rotate(${win ? -23 : 0})`,
    p('M0 19Q-41 -1 -43 -22Q-2 -23 0 11Q11 -24 40 -16Q34 6 0 19Z', '#9fdc49', 5) +
      l('M-29 -11L0 14L28 -8M0 15V27', 4) +
      (win
        ? p('M-17 20Q-11 13 0 15Q20 12 19 29Q16 45 0 53Q-24 40 -17 20Z', '#ff5c59', 4) +
          o(-5, 29, 3, 5, ink) +
          o(5, 29, 3, 5, ink) +
          l('M-18 28L-28 31L-33 24M18 28L27 23M0 53L3 61M-4 37L3 37', 3)
        : ''),
  )
  const tweeze = g(
    `translate(${x} ${win ? 39 : y - 26})`,
    p('M-93 -121L-83 -125L3 8L-6 15ZM75 -124L84 -123L9 16L1 10Z', '#9bb9cf', 4) +
      l('M-37 -49L-9 0M24 -28L40 -58', 3, paper),
  )
  return (
    bg +
    head +
    face +
    sprout +
    tweeze +
    (win
      ? spark(571, 73, 1.7, sun) + spark(428, 68, 1.2, sun)
      : l(
          `M421 ${y - 8}L438 ${y - 12}L430 ${y - 19}L449 ${y - 24}M564 ${y - 9}L582 ${y - 17}L566 ${y - 26}L586 ${y - 30}`,
          4,
        ))
  )
}

function pump(n: number, win: boolean, miss: boolean) {
  const aqua = '#35ece0',
    navy = '#14295d',
    orange = '#ff8141',
    cream = '#fff0ae',
    sky = '#148dcb',
    rim = '#ffe1b4'
  const water =
    r(0, 0, 750, 260, '#16d6d2') +
    p('M0 0H750V40L601 66L529 43L344 72L264 50L122 58L0 49Z', aqua) +
    p(
      'M128 0H207L104 178L25 188ZM239 0H274L132 222ZM424 0H507L319 222H271ZM695 0H753L646 170L595 180Z',
      '#ffffff35',
    ) +
    p('M0 191L154 151L310 186L517 125L662 170L750 150V260H0Z', '#18b3cb') +
    p('M0 202L153 178L296 212L426 200L596 167L750 198V260H0Z', sky)
  const weed = (x: number, y: number, s: number, c: string) =>
    g(
      `translate(${x} ${y}) scale(${s})`,
      p(
        'M-13 65L-25 14L-52 -7L-54 -36L-36 -34L-28 -12L-16 -8L-20 -52L-3 -58L5 9L16 1L23 -26L42 -21L33 11L8 28L8 62Z',
        c,
      ) + p('M-7 53L-17 -45L-4 -9L-2 30L24 9L2 36L3 56Z', '#0e397d66'),
    )
  const bubble = (x: number, y: number, s: number) =>
    m(x, y, o(0, 0, s, s, '#b1fff588', 3, milk) + o(-s * 0.3, -s * 0.38, s * 0.21, s * 0.16, milk))
  const behind =
    weed(255, 244, 1.1, '#2465b0') +
    weed(230, 244, 0.7, '#ef6c94') +
    weed(402, 266, 1.24, '#2465b0') +
    weed(684, 232, 1.66, '#255aa7') +
    weed(723, 219, 1.4, '#ef5a87') +
    weed(651, 253, 0.77, '#ffd637') +
    bubble(720, 35, 10) +
    bubble(683, 70, 18) +
    bubble(251, 38, 11) +
    bubble(393, 37, 15) +
    bubble(282, 150, 6)
  const lever = [86, 139, 74, 125, 67][n]!,
    fishX = 541 + 3 * (n % 2),
    sc = 0.66 + n * 0.122,
    sy = win ? 1.17 : sc
  const connection = win
    ? l('M360 200Q351 259 390 206L405 188', 16, navy) +
      l('M360 200Q351 259 390 206L405 188', 6, '#ffb9df') +
      bubble(414, 157, 8) +
      bubble(407, 126, 13)
    : l(`M360 200Q347 254 395 201Q434 168 ${fishX - sc * 100} 142`, 16, navy) +
      l(`M360 200Q347 254 395 201Q434 168 ${fishX - sc * 100} 142`, 6, '#ffb9df')
  const piston =
    r(304, lever, 14, 143 - lever + 16, cream, 2, 5, navy) +
    g(
      `translate(310 ${lever}) rotate(-8)`,
      p('M-40 -12L43 -8L44 11L-40 9Z', pink, 4, navy) + p('M-38 -9H38L-30 -3Z', '#fff6d9'),
    ) +
    p('M284 221L289 145L335 143L342 221Z', '#ffcd44', 5, navy) +
    p('M290 195L335 161L336 175L290 209Z M291 171L319 146L330 146L290 185Z', '#ed5662') +
    p('M269 218L353 214L353 234L271 238Z', '#4d367d', 5, navy) +
    l(
      `M250 ${lever - 8}L238 ${lever - 22}M245 ${lever + 1}L227 ${lever}M367 ${lever - 9}L384 ${lever - 22}`,
      5,
      milk,
    )
  const fins =
    p('M72 -8L134 -53L131 -4L144 34L81 21Z', '#fa4170', 4, navy) +
    p('M81 4L124 -23L110 2L128 21Z', '#ffb92e') +
    p('M-27 -60L-10 -108L6 -88L43 -101L36 -54Z', '#f13c72', 4, navy)
  const needles = repeat(15, (i) =>
    g(
      `rotate(${i * 24 - 3})`,
      p(`M-9 -78 L${i % 2 === 0 ? 6 : -7} -${89 + n * 3} L11 -77Z`, i % 3 ? cream : '#ff966b', 3, navy),
    ),
  )
  const body =
    needles +
    o(0, 0, 91, 81, orange, 5, navy) +
    p('M-86 7L-68 18L-43 12L-10 20L23 34L57 34L81 26Q55 81 -4 78Q-76 73 -86 7', cream) +
    p('M12 -76L56 -48L63 -13L37 -48Z M-66 -43L-44 -61L-39 -53Z', '#ffb557') +
    o(48, -29, 9, 11, '#dd3b5b') +
    o(31, -47, 7, 6, '#dd3b5b') +
    o(62, -5, 5, 6, '#dd3b5b') +
    p('M3 12L36 -4L60 14L36 31L14 24Z', '#ed3c75', 3, navy) +
    l('M16 13L38 14M17 19L33 24', 3, cream)
  function eye(x: number, y: number, z: number) {
    return g(
      `translate(${x} ${y}) rotate(7) scale(${z})`,
      o(0, 0, 23, 28, milk, 3.6, navy) +
        (miss ? l('M-11 -9L8 2L-12 11', 6, navy) : o(-7, -1, 10, 14, navy) + o(-10, -6, 4, 5, milk)) +
        l('M-23 -30L-30 -40M-13 -35L-15 -47', 4, navy),
    )
  }
  const face =
    eye(-76, -22, 0.76) +
    eye(-29, -22, 1.14) +
    o(-23, 21, 11, 7, '#fa4b75') +
    (win
      ? p('M-76 18Q-55 27 -39 15Q-43 45 -57 45Q-68 44 -76 18Z', navy) +
        p('M-66 35Q-51 26 -46 37Q-56 48 -66 35', pink)
      : p('M-77 13Q-118 -9 -109 11Q-129 27 -92 29L-77 26Z', '#f34578', 4, navy) + l('M-104 14L-94 16', 4, navy))
  return (
    water +
    behind +
    connection +
    m(25, 0, piston) +
    g(`translate(${fishX} 132) scale(${sc} ${sy}) rotate(${win ? 10 : -3 + (n % 2) * 5})`, fins + body + face) +
    r(0, 0, 750, 260, 'url(#rushPaper)')
  )
}

function hatch(n: number, win: boolean, miss: boolean) {
  const violet = '#3a087d',
    ice = '#6cfeff',
    lilac = '#c986ff',
    white = '#fffef8',
    gold = '#ffb619',
    cx = 515
  const disco =
    fan(516, 124, 19, violet, '#6114ad', 10) +
    p('M55 -10H171L463 248H250ZM669 -5L400 250H619L726 0Z', '#df65fe62') +
    p('M374 0L531 250H639L469 0Z', '#54efff50') +
    p('M300 0H348L408 260H276Z', '#d463fd50') +
    p('M0 215Q508 150 750 211V260H0Z', '#261156') +
    repeat(14, (i) =>
      g(
        `translate(${40 + 52 * i} ${201 - 19 * Math.sin(i * 0.224)}) skewX(${30 - i * 4})`,
        r(0, 0, 43, 13, [pink, ice, lilac, '#4223ff'][i % 4]!, 2) +
          r(-18, 21, 49, 16, [lilac, '#4223ff', ice][i % 3]!, 2) +
          r(-6, 47, 48, 22, [ice, lilac, pink][i % 3]!, 2),
      ),
    ) +
    o(cx, 235, 118, 18, '#16072c')
  const splashes = repeat(9, (i) =>
    spark(
      [315, 672, 391, 699, 647, 334, 288, 734, 579][i]!,
      [33, 131, 72, 42, 192, 172, 124, 157, 19][i]!,
      i % 2 === 0 ? 1.12 : 0.7,
      i % 2 ? ice : sun,
    ),
  )
  const speaker = (x: number, y: number, s: number, a: number) =>
    g(
      `translate(${x} ${y}) rotate(${a}) scale(${s})`,
      r(-42, -65, 84, 140, '#fd27bc', 6, 5) +
        r(-34, -59, 68, 128, '#302949', 4, 4) +
        o(0, 24, 31, 32, '#9277f3', 4) +
        o(0, 24, 24, 25, '#5d52bd', 4) +
        o(0, 24, 11, 12, ice, 4) +
        o(0, -32, 16, 16, lilac, 4) +
        o(0, -32, 8, 8, ink) +
        l('M-35 -68L35 -68', 4, white),
    )
  const base =
    disco + speaker(686, 155, 0.83, 12 + (n % 2) * 7) + speaker(340, 157, 0.77, -13 - (n % 2) * 7) + splashes
  const chick = g(
    `translate(505 ${win ? 121 : 171}) rotate(-10)`,
    p(
      'M-37 77Q-100 100 -119 54Q-124 33 -96 49Q-115 31 -98 25Q-89 24 -78 34Q-83 10 -61 30L-25 51M45 70Q112 48 121 3Q123 -19 104 -10Q114 -32 96 -27L82 -13Q87 -33 66 -21L46 15Z',
      sun,
      6,
    ) +
      o(0, 55, 63, 57, sun, 6) +
      o(0, 1, 76, 68, sun, 6) +
      p('M-64 29Q-17 69 43 37Q74 18 71 -15Q83 57 12 64Q-44 71 -64 29', gold) +
      p(
        'M-66 -38Q-90 -40 -91 -63Q-91 -101 -42 -95Q-24 -99 14 -109Q71 -119 74 -53L64 -21Q35 -63 -26 -46Q-51 -32 -63 -51Q-71 -68 -48 -68Q-64 -75 -71 -62Q-77 -50 -66 -38Z',
        '#313073',
        6,
      ) +
      p('M-56 -82Q-36 -79 14 -100Q55 -113 62 -68Q44 -93 14 -86L-39 -71Z', '#6953d1') +
      l('M-29 -81L12 -94M26 -96L32 -95', 4, ice) +
      p('M-75 -24L-8 -21L0 -14L9 -21L69 -26L64 8Q61 26 30 23Q5 22 6 -5L-8 -5Q-9 25 -38 23Q-66 25 -70 4Z', ink, 6) +
      p(
        'M-63 -16L-42 -15L-59 6ZM-51 15L-33 -15L-25 -15L-42 16ZM17 -12L40 -16L23 12ZM29 15L48 -17L57 -17L39 15Z',
        ice,
      ) +
      p('M-27 34Q-3 10 23 32Q1 70 -27 34Z', '#ff5936', 4) +
      l('M-24 34Q0 40 20 32', 3) +
      spark(59, -18, 1.25),
  )
  const egg =
    p('M-87 35C-85 -27 -44 -103 0 -103C50 -103 91 -18 88 36Q86 109 0 112Q-87 110 -87 35Z', white, 7) +
    p('M43 -76Q107 40 37 71Q-16 98 -80 49Q-59 112 11 108Q140 92 43 -76', '#c9acff') +
    g('translate(-37 -40) rotate(27)', o(0, 0, 15, 22, pink)) +
    o(42, -28, 21, 24, pink) +
    o(14, -85, 16, 10, lilac) +
    o(-70, 16, 11, 18, lilac) +
    o(-34, 58, 22, 21, pink) +
    o(34, 63, 14, 15, lilac) +
    l('M-62 -40Q-53 -64 -36 -70', 4, '#edd4ff')
  const cracks = ['M-86 18L-60 4L-48 17', 'L-36 -2L-15 16L-5 -2', 'L13 19L23 -3L46 13', 'L60 -4L84 5']
  const shell =
    p('M-87 22L-60 5L-42 29L-22 9L0 41L23 18L44 37L69 5L87 14Q89 109 4 112Q-73 115 -87 22Z', white, 7) +
    p('M78 17Q52 111 -75 55Q-52 113 14 108Q86 102 83 18Z', '#c9acff') +
    o(-39, 64, 22, 19, pink) +
    o(36, 65, 15, 16, lilac)
  const fx = win
    ? star(365, 71, 1.22) + star(632, 67, 1.02)
    : l('M391 98L366 72L373 93L348 83M622 102L637 73L643 91L660 72', 6, ice)
  return (
    base +
    fx +
    (win
      ? chick + m(517, 136, shell)
      : g(
          `translate(515 132) rotate(${miss ? -14 : [-5, 7, -9, 9, -10][n]})`,
          egg +
            (n ? l(cracks.slice(0, n).join(''), 6) : '') +
            (n > 2 ? l('M-36 0L-4 -27L-20 -38L3 -61M12 19L0 47L19 62L3 94', 4) : ''),
        ))
  )
}

export const acts = [
  ['slurp', slurp, pink, '#11c8d7', 'YUM', 'A punk frog reels ramen into its mouth.'],
  ['chomp', chomp, sun, '#ff3887', 'YUM', 'Wind-up teeth snap shut on a running piece of toast.'],
  ['pluck', pluck, '#fa465f', '#8adb58', 'POP', 'A sprout lifts off a bald head, revealing a tiny radish.'],
  ['pump', pump, '#ffea38', '#fa4697', 'PUFF', 'Each stroke of the pump inflates a pufferfish.'],
  ['hatch', hatch, '#6dfbfd', '#fc2e9a', 'HEY', 'A disco chick breaks out of a spotted egg.'],
] as const
export type Act = (typeof acts)[number]
export type Phase = 'play' | 'cut' | 'result'
type Scene = {
  act: Act
  phase: Phase
  pos: number
  miss: boolean
  step: number
  total: number
  score: number
  firsts: number
  hit: number
  latest: number
  elapsed: number
}
function hud({ act, pos, miss, step, total, score }: Scene) {
  const check = repeat(8, (i) =>
    r(5 + Math.floor(i / 2) * 6, 5 + (i % 2) * 6, 6, 6, (i + Math.floor(i / 2)) % 2 ? milk : ink),
  )
  return g(
    'translate(18 16) skewX(-7)',
    r(1, 3, 199, 36, ink, 7) +
      r(0, 0, 199, 36, ink, 7, 3, milk) +
      m(4, 7, check) +
      txt(42, 25, `${step + 1} / ${total}`, 21) +
      r(100, 6, 2, 24, '#91899e') +
      (miss
        ? txt(150, 25, 'TRY ' + act[0][pos]!.toUpperCase(), 20, '#ff93ab', 'middle')
        : txt(150, 25, score + ' PTS', 19, sun, 'middle')),
  )
}
export function meter(ms: number) {
  const left = Math.max(0, Math.ceil((5000 - ms) / 1000))
  const label = left ? left + 's BONUS' : 'KEEP GOING'
  return (
    r(1, 3, 222, 39, ink, 8) +
    r(0, 0, 222, 39, ink, 8, 3, milk) +
    p('M14 5L29 5L21 16L29 16L11 35L15 22L8 22Z', left ? sun : '#57f7de') +
    txt(35, 26, label, left ? 18 : 15, left ? milk : '#57f7de') +
    repeat(5, (i) => r(133 + 16 * i, 9, 12, 21, i < left ? sun : '#54485b', 2))
  )
}
function bounce(el: Element | null, frames: string[], ms: number) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && el?.animate)
    el.animate(
      frames.map((t) => ({ transform: t })),
      { duration: ms, easing: 'cubic-bezier(.17,.78,.36,1)' },
    )
}
const sceneDefs = `<defs>${dots('rushDots', '#f48124', 8, 1.9) + dots('rushInk', '#281e32', 5, 1.05) + dots('rushPaper', '#11286f29', 4, 0.81)}</defs>`
export function renderScene(play: HTMLElement, scene: Scene, why: 'initial' | 'cut' | 'hit' | 'miss' | 'win') {
  const { act, phase, pos, miss, firsts, hit, latest, elapsed } = scene
  const $ = (selector: string) => play.querySelector(selector)
  const [name, art, fill, edge, winWord, desc] = act,
    won = phase !== 'play',
    done = phase === 'result'
  play.dataset.word = name
  const banner = done
    ? shout('CLEAR', sun, pink)
    : shout(won ? winWord : name.toUpperCase(), won ? '#f7ff29' : fill, edge)
  const badge = done
    ? r(0, 0, 240, 43, ink, 8, 3, milk) + txt(120, 28, firsts + ' / ' + hit + ' FIRST TRY', 22, milk, 'middle')
    : won
      ? r(0, 0, 207, 42, ink, 8, 3, milk) +
        txt(103, 28, latest === 150 ? '+150  QUICK' : '+100  NICE', 23, sun, 'middle')
      : meter(elapsed)
  play.innerHTML = `<svg viewBox="0 0 750 260" width="100%" role="img" aria-label="${name}. ${desc}" stroke-linejoin="round" stroke-linecap="round">${sceneDefs}<g class="rushAction">${art(pos, won, miss)}</g>${won ? `<g class="rushConfetti">${confetti()}</g>` : ''}<g class="rushWord">${banner}</g>${hud(scene)}<g class="rushMeter" transform="translate(18 199) skewX(-6)">${badge}</g></svg>`
  if (why === 'miss')
    bounce($('.rushAction'), ['translateX(0)', 'translateX(-6px)', 'translateX(6px)', 'translateX(0)'], 150)
  if (why === 'hit') bounce($('.rushAction'), ['scale(.98,1.04)', 'scale(1.01,.985)', 'scale(1)'], 175)
  if (why === 'cut' || why === 'win') {
    bounce($('.rushWord'), ['scale(.76) rotate(-6deg)', 'scale(1.08) rotate(2deg)', 'none'], 225)
    bounce($('.rushAction'), ['scale(1.11)', 'scale(.98)', 'none'], 215)
  }
  if (why === 'win') bounce($('.rushConfetti'), ['scale(.3)', 'scale(1)'], 340)
}
