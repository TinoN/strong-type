import { mountDeck, inRound } from '../deck'
import { art, still, c, px, frame, ink, white, stamp, star, gem, jewels, type Color } from './art'
import './style.css'

const root = document.getElementById('tile-drop')!,
  mount = root.querySelector<HTMLElement>('.td-mount')!

let active = false
const game = mountDeck(mount, {
  name: 'Tile Drop',
  reference: 'Stage 1',
  content: art,
  tint: '#211f50',
  howTo: 'Type the letter on the tile or tap its lit key. Take as long as you like.',
  onKey: input,
  onFocus: focusChanged,
  sound: 'tile-drop',
})
const screen = mount.querySelector<HTMLElement>('.screen')!
const action = root.querySelector('.td-replay')!,
  guide = root.querySelector('.td-guide')!
const packButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pack]'))
const phrases = {
  'home-row': ['fjdkslaghjdf', 'jfkdlsahgdjk', 'dkslfjhagkjf'],
  'index-pair': ['fjjfjffjfjfj', 'jffjfjjfjfjf'],
  'all-rows': ['frkdujsvwoan', 'jimqzbepgxlt', 'dcyhvsbofkar'],
}
// Hand-authored tile strip. Every shape carries ONE key, not one per square.
// Coordinates from the bottom up; the first cell carries the letter.
type Piece = [column: number, color: Color, cells: [[number, number], ...[number, number][]]]
type Tile = ReturnType<typeof target>
type Stack = (Color | '.')[][]
type Animation =
  { type: 'miss'; t: number } | { type: 'fall'; previous: Stack; tile: Tile; cleared: boolean; t: number }
type Settings = { keySet: keyof typeof phrases; landingGuide: boolean }
const pieces: Piece[] = [
  [3, 'C', [[1, 0], [0, 0], [1, 1]]],
  [5, 'O', [[0, 0], [0, 1]]],
  [2, 'B', [[1, 0], [0, 0], [1, 1]]],
  [6, 'P', [[0, 0]]],
  [4, 'Y', [[1, 0], [0, 0], [1, 1]]],
  [1, 'G', [[0, 0], [1, 0]]],
  [6, 'R', [[0, 0], [0, 1], [1, 0]]],
  [0, 'P', [[0, 0]]],
  [7, 'C', [[0, 0]]],
  [1, 'O', [[0, 0], [1, 0]]],
  [9, 'G', [[0, 0]]],
  [3, 'C', [[1, 0], [0, 0]]],
]
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let settings: Settings = { keySet: 'home-row', landingGuide: true }
let sequence: string,
  turn = 0,
  stack: Stack,
  hits = 0,
  attempts = 0,
  streak = 0,
  rows = 0,
  score = 0,
  first = 0,
  missed = false
let start: number | null = null,
  elapsed = 0,
  anim: Animation | null = null,
  raf = 0
const coord = (x: number, y: number): [number, number] => [205 + 34 * x, 215 - 34 * y]

function target(i: number) {
  const [col, color, cells] = pieces[i]!
  let depth = 0
  for (const [dx, dy] of cells)
    for (let r = 0; r < stack.length; r++)
      if (stack[r]![col + dx] !== '.') depth = Math.max(depth, r + 1 - dy)
  return { col, color, cells, depth, letter: sequence.charAt(i).toUpperCase() }
}

function focusChanged(on: boolean) {
  if (!on && !active) return
  if (!on && start !== null) {
    elapsed += performance.now() - start
    start = null
  } else if (on && hits > 0 && hits < pieces.length && start === null) start = performance.now()
  active = on
  render()
}

function begin(advance = false) {
  cancelAnimationFrame(raf)
  anim = null
  raf = 0
  if (advance) turn++
  const pack = phrases[settings.keySet]
  sequence = pack[turn % pack.length]!
  stack = ['PPP...YGGO', 'RR.....GGO', 'R.......BB', '........B.'].map(
    (row) => row.split('') as Stack[number],
  )
  hits = attempts = streak = first = rows = score = elapsed = 0
  start = null
  missed = false
  action.textContent = 'Restart'
  game.show(sequence, 0, 0, 0, 0)
  screen.setAttribute('aria-label', 'Tile Drop. Find the lit key to place each tile.')
  render()
}

function input(ch: string) {
  if (hits >= pieces.length || document.hidden) return
  const ok = ch === sequence[hits],
    t = performance.now()
  attempts++
  game.feedback(ch, ok)
  if (ok) {
    const tile = target(hits),
      previous = stack.map((r) => r.slice())
    const ms = elapsed + (start === null ? 0 : t - start)
    const bonus = hits && !missed ? Math.round(Math.max(0, 1 - ms / 2500) * 50) : 0
    score += 100 + bonus
    if (!missed) first++
    hits++
    streak++
    missed = false
    elapsed = 0
    start = t
    for (const [x, y] of tile.cells) stack[tile.depth + y]![tile.col + x] = tile.color
    const cleared = stack[0]!.every((cell) => cell !== '.')
    if (cleared) {
      stack.shift()
      score += 200
      rows++
    }
    anim = { type: 'fall', previous, tile, cleared, t }
    // A cleared row and the last piece lock flush; every other piece only slides in.
    if (cleared || hits === pieces.length) game.payoff()
    if (hits === pieces.length) {
      action.textContent = 'Play again'
      start = null
      screen.setAttribute(
        'aria-label',
        `All ${rows} rows clear. Score ${score}. ${first} of ${hits} on the first try.${inRound() ? '' : ' Press Enter to play again.'}`,
      )
    }
  } else {
    streak = 0
    missed = true
    anim = { type: 'miss', t }
  }
  game.show(sequence, hits, streak, hits, attempts)
  if (reduced()) anim = null
  render()
}

function pile(matrix: Stack, dy = 0) {
  matrix.forEach((line, y) =>
    line.forEach((col, x) => {
      if (col !== '.') {
        const [u, v] = coord(x, y)
        gem(u, v + dy, 34, col)
      }
    }),
  )
}

function piece(tile: Tile, baseY: number, offset = 0) {
  tile.cells.forEach(([x, y], i) =>
    gem(205 + 34 * (x + tile.col) + offset, baseY - 34 * y, 34, tile.color, i === 0 ? tile.letter : ''),
  )
}

function halo(tile: Tile, shake: number) {
  const bottom = coord(0, tile.depth)[1],
    top = tile.cells.some((p) => p[1]) ? 58 : 39
  const ax = 205 + 34 * (tile.col + tile.cells[0][0]) + 17
  if (settings.landingGuide) {
    for (const [x, y] of tile.cells) {
      const [u, v] = coord(x + tile.col, y + tile.depth)
      px(u + 2, v + 2, 30, 30, jewels[tile.color][0] + '31')
      frame(u + 2, v + 2, 30, 30, 2, jewels[tile.color][0])
      for (const i of [0, 1]) for (const j of [0, 1]) px(u + 2 + 27 * i, v + 2 + 27 * j, 3, 3, '#ffffff')
    }
    for (let i = 0; i < 2; i++)
      for (let z = 0; z < 5; z++)
        px(ax - 8 + z * 2, top + 43 + i * 10 + z, 16 - 4 * z, 2, i ? '#52678d' : jewels[tile.color][1])
    for (let y = top + 72; y < bottom - 3; y += 8) px(ax - 1, y, 2, 3, '#475374')
  }
  if (missed) {
    const cx = ax < 375 ? 457 : 289
    px(cx - 42, 35, 84, 32, '#711e47')
    frame(cx - 42, 35, 84, 32, 2, '#ff8296')
    stamp('TRY ' + tile.letter, cx, 44, 2, white, 1)
  }
  piece(tile, top, shake)
}

function next() {
  stamp('NEXT', 650, 24, 2, '#fff0ad', 1)
  if (hits + 1 < pieces.length) {
    const [, color, cells] = pieces[hits + 1]!
    const w = 1 + Math.max(...cells.map((p) => p[0])),
      h = 1 + Math.max(...cells.map((p) => p[1]))
    cells.forEach(([dx, dy], i) =>
      gem(
        650 - w * 11 + 22 * dx,
        64 + h * 11 - 22 * (dy + 1),
        22,
        color,
        i ? '' : sequence.charAt(hits + 1).toUpperCase(),
      ),
    )
  } else stamp(hits < pieces.length ? 'LAST' : 'DONE', 650, 56, 2, white, 1)
}

function hud() {
  stamp('PTS', 57, 221, 2, '#95eaff', 1)
  stamp(String(score).padStart(4, '0'), 128, 217, 3, white)
  stamp('ROWS', 614, 221, 2, '#95eaff', 1)
  stamp(rows + '/4', 683, 217, 3, white)
  next()
}

function finish() {
  const gold = first >= 11
  for (let [x, y, r] of [
    [230, 43, 3],
    [253, 176, 3],
    [261, 74, 1],
    [299, 57, 4],
    [311, 26, 1],
    [491, 76, 3],
    [428, 40, 2],
    [459, 60, 4],
    [518, 148, 2],
    [482, 205, 3],
    [227, 113, 2],
    [244, 222, 2],
    [512, 32, 2],
    [294, 233, 1],
    [521, 214, 1],
  ] as const)
    star(x, y, r, ['#9f83fb', '#ffd948', '#6ac9ff'][r % 3]!)
  const starArt = [
    '....X....',
    '...XXX...',
    '...XXX...',
    'XXXXXXXXX',
    '.XXXXXXX.',
    '..XXXXX..',
    '..XX.XX..',
    '.XX...XX.',
  ]
  starArt.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === 'X') gem(339 + x * 8, 25 + y * 8, 8, gold ? 'Y' : 'C')
  })
  stamp('ALL CLEAR', 375, 103, 4, '#412278', 1, 1, 4)
  stamp(
    'ALL CLEAR',
    375,
    103,
    4,
    ['#fff9d4', '#fff786', '#ffec56', '#ffdc29', '#ffcd19', '#ffaf19', '#ff9823'],
    1,
  )
  stamp(first + '/12 FIRST TRY', 375, 152, 2, white, 1)
  px(277, 186, 196, 38, '#2d428f')
  frame(277, 186, 196, 38, 2, '#94deff')
  stamp('PLAY AGAIN', 375, 198, 2, white, 1)
}

function render() {
  cancelAnimationFrame(raf)
  c.drawImage(still, 0, 0)
  const t = anim ? performance.now() - anim.t : 0
  if (anim && (t >= (anim.type === 'miss' ? 185 : anim.cleared ? 450 : 275) || reduced())) anim = null
  c.save()
  c.beginPath()
  c.rect(205, 11, 340, 238)
  c.clip()
  if (anim && anim.type === 'fall') {
    const { previous, tile, cleared } = anim
    const dest = coord(0, tile.depth)[1],
      top = tile.cells.some((p) => p[1]) ? 58 : 39
    if (t < 155) {
      pile(previous)
      const y = Math.round(top + (dest - top) * Math.pow(t / 155, 1.7))
      for (const [dx, dy] of tile.cells) {
        const x = 205 + 34 * (dx + tile.col)
        for (let i = 0; i < 3; i++)
          px(x + 3 + 10 * i, y - 34 * dy - 10 - i * 6, 2, 9 + i * 6, jewels[tile.color][0] + '99')
      }
      piece(tile, y)
    } else if (cleared && t < 340) {
      pile(previous)
      piece(tile, dest)
      const a = (t - 155) / 185
      px(205, 215, 340, 34, '#fff8ce')
      for (let i = 0; i < 5; i++) {
        const w = Math.min(1, Math.max(0, 5 * a - i))
        for (const s of [1, -1]) px(375 + s * 34 * i, 215, s * 34 * w, 34, ink)
      }
      stamp('ROW +200', 375, 224, 2, ink, 1, 2)
      stamp('ROW +200', 375, 224, 2, '#ffe972', 1)
    } else {
      const k = cleared ? (t - 340) / 110 : (t - 155) / 120
      pile(stack, cleared ? Math.round(-34 * (1 - k * k)) : 0)
      if (!cleared) {
        for (let i = -3; i <= 3; i++)
          star(
            222 + 34 * (tile.col + tile.cells[0][0]) + Math.round(16 * k * i),
            dest + 6 - Math.round(k * (16 + i * i * 2)),
            Math.round(3 - 2 * k),
            i % 2 ? white : '#fff296',
          )
      }
      if (hits < pieces.length) halo(target(hits), 0)
    }
  } else if (hits === pieces.length) {
    finish()
  } else {
    pile(stack)
    halo(target(hits), anim ? Math.round(Math.sin(t * 0.082) * 5 * (1 - t / 185)) : 0)
  }
  if (!active && attempts && hits < pieces.length && !anim) {
    px(205, 11, 340, 238, '#080819bb')
    stamp('PAUSED', 375, 96, 3, white, 1)
    stamp('CLICK TO RESUME', 375, 143, 2, '#87ecff')
  }
  c.restore()
  hud()
  if (anim) raf = requestAnimationFrame(render)
}

function replay() {
  begin(true)
  screen.focus({ preventScroll: true })
}
action.addEventListener('click', replay)
screen.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.repeat && hits === pieces.length) {
    e.preventDefault()
    e.stopPropagation()
    replay()
  }
})
screen.addEventListener('click', () => {
  if (hits === pieces.length && !anim) replay()
  else screen.focus({ preventScroll: true })
})

function syncControls() {
  guide.setAttribute('aria-pressed', String(settings.landingGuide))
  guide.querySelector('span')!.textContent = settings.landingGuide ? 'On' : 'Off'
  for (const b of packButtons) b.setAttribute('aria-pressed', String(b.dataset.pack === settings.keySet))
}

function apply(next: Settings) {
  const reset = settings.keySet !== next.keySet
  settings = { keySet: next.keySet, landingGuide: next.landingGuide }
  syncControls()
  if (reset) {
    turn = 0
    begin()
  } else render()
}
for (const b of packButtons)
  b.addEventListener('click', () => {
    apply({ ...settings, keySet: b.dataset.pack as Settings['keySet'] })
    screen.focus({ preventScroll: true })
  })
guide.addEventListener('click', () => {
  apply({ ...settings, landingGuide: !settings.landingGuide })
  screen.focus({ preventScroll: true })
})
syncControls()
begin()
