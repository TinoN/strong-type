import { mountDeck } from '../deck'
import { g, use, path, oval, text, bunch, rn, center, px, wx, paint, wordSign } from './art'
import './style.css'

const banks = {
  3: ['bud', 'bee', 'sun', 'sky', 'dew', 'elm', 'fly', 'bug', 'pot', 'dig'],
  4: ['mint', 'pear', 'root', 'leaf', 'rain', 'snug', 'worm', 'seed', 'plum', 'grow'],
  5: ['sprig', 'snail', 'bloom', 'honey', 'grass', 'fruit', 'berry', 'petal', 'green', 'spray'],
}
const order = [2, 0, 3, 1, 4]

function mountLawn(main: HTMLElement) {
  const stage = document.createElement('div')
  stage.className = 'lg-stage'
  stage.innerHTML = `<svg class="lg-art" viewBox="0 0 750 260" xmlns="http://www.w3.org/2000/svg" width="100%" role="img" aria-label="Five garden rows. Type the gold word to send a shell walker back." stroke-linecap="round" stroke-linejoin="round">${paint()}</svg><div class="lg-finish" hidden><strong></strong><span></span><div><button type="button" class="lg-again">Play again</button><button type="button" class="lg-practice">Practice misses</button></div></div>`

  let letters: keyof typeof banks = 4,
    count = 5
  let list: string[],
    wave: number,
    remaining: string[],
    lane: number,
    locked: boolean,
    cursor: number,
    correct: number,
    first: number,
    streak: number,
    tries: number,
    points: number,
    bonus: number,
    last: number,
    wobbles: boolean,
    missed: Set<string>,
    ended: boolean,
    drill: boolean,
    cleared: number
  const board = mountDeck(main, {
    name: 'Lawn Guard',
    reference: 'Stage 3',
    howTo:
      'Type the gold word or pick another walker before the first key. Correct a miss right where it happened.',
    content: stage,
    onKey: play,
    sound: 'lawn-guard',
    onFocus: () => {
      last = 0
    },
  })
  const screen = find('.screen'),
    finish = find('.lg-finish'),
    caption = find('.how-to'),
    art = find('.lg-art')

  finish.addEventListener('keydown', (event) => event.stopPropagation())
  caption.setAttribute('role', 'status')
  window.addEventListener('blur', () => {
    last = 0
  })
  function find(q: string) {
    return document.querySelector<HTMLElement>(q)!
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const piece = (sel: string) => art.querySelector<SVGGElement>('#lg-' + sel)!
  function xpos(r: number) {
    return wx[r]! - (5 - remaining.filter(Boolean).length) * 13 + (lane === r ? cursor * 9 : 0)
  }
  function render() {
    const current = remaining[lane] || ''
    piece('score').innerHTML = text(14, 6, points, points > 999 ? 17 : 20, '#fff9ae', '#3d1d11', 1)
    piece('count').innerHTML = text(14, 6, cleared + '/' + list.length, 18, '#fff7de', '#3d1d11', 1)
    const from = px[lane]!,
      y = center(lane),
      to = xpos(lane)
    piece('stripe').innerHTML = ended
      ? ''
      : g(
          0,
          y,
          path(`M${from - 21} -21H${to + 10}l14 21 -14 21H${from - 21}Z`, '#ffec4c', '#fff870', 1.5, 0.36) +
            oval(from, 8, 39, 15, '#fff973', '#ffffaf', 2, 0.93) +
            bunch(5, (i) =>
              use('glint', from + 38 + Math.round(((to - from - 175) * i) / 4), i % 2 ? -1 : 2, 0.48),
            ),
        )
    piece('units').innerHTML = bunch(5, (r) => {
      const live = !!remaining[r],
        x = px[r]!,
        u = xpos(r),
        active = live && r === lane
      const ground =
        oval(x + 5, 18, 35, 8, '#263b14', 'none', 0, 0.39) +
        oval(x + 4, 18, 26, 5, '#263211', 'none', 0, 0.54)
      const plant =
        ground + `<g id="lg-plant${r}">${use('rootman' + r, x, 2, active ? 1 : 0.89, active ? 3 : -3)}</g>`
      if (!live)
        return g(
          0,
          center(r),
          plant +
            use('grass', wx[r]! - 74, 9, 1.1) +
            use('daisy', wx[r]! - 67, 3, 1.65) +
            use('daisy', wx[r]! - 82, 6, 0.92) +
            use('daisy', wx[r]! - 55, 10, 0.66),
        )
      const sign = g(
        u - 39 - (remaining[r]!.length * 6 + 12),
        0,
        wordSign(remaining[r]!, active, cursor, wobbles),
      )
      const aim =
        oval(u + 6, 19, 29, 7, '#273817', 'none', 0, 0.38) +
        `<g id="lg-actor${r}">${use('bug' + r, u, 2, active ? 1 : 0.94, active ? 2 : -2)}</g>` +
        sign
      return g(
        0,
        center(r),
        plant +
          `<g data-row="${r}" cursor="${locked ? 'default' : 'pointer'}">` +
          aim +
          `<rect x="${u - 129}" y="-22" width="165" height="44" fill="transparent"/></g>`,
      )
    })
    board.show(current, cursor, streak, correct, tries)
    const prompt = find('.prompt')
    if (ended) {
      prompt.querySelector('span')!.textContent = 'All clear'
    }
  }
  function animate(node: Element, frames: Keyframe[], duration: number) {
    if (!motion.matches) node.animate(frames, { duration, easing: 'ease-out' })
  }
  function shot(r: number, x: number, done: boolean) {
    if (motion.matches) return
    const fx = piece('effects'),
      y = center(r),
      start = px[r]! + 23
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    p.innerHTML = use('shot')
    fx.append(p)
    p.animate(
      [{ transform: `translate(${start}px,${y}px)` }, { transform: `translate(${x - 18}px,${y - 3}px)` }],
      { duration: 180, easing: 'ease-in' },
    ).onfinish = () => p.remove()
    if (done) {
      const tumble = document.createElementNS(p.namespaceURI, 'g')
      tumble.innerHTML = use('bug' + r)
      fx.append(tumble)
      tumble.animate(
        [
          { transform: `translate(${x}px,${y}px)` },
          { offset: 0.38, transform: `translate(${x + 4}px,${y}px) rotate(8deg)` },
          { opacity: 1, offset: 0.68, transform: `translate(${x + 25}px,${y - 10}px) rotate(46deg)` },
          { opacity: 0, transform: `translate(${x + 55}px,${y}px) scale(.32) rotate(110deg)` },
        ],
        { duration: 435, easing: 'ease-in' },
      ).onfinish = () => tumble.remove()
      if (!ended && cleared % 5 !== 0)
        art
          .querySelectorAll('[data-row]')
          .forEach((node) =>
            animate(
              node,
              [
                { transform: 'translateX(13px)' },
                { transform: 'translateX(6px) translateY(-3px)' },
                { transform: 'none' },
              ],
              245,
            ),
          )
    }
    const burst = document.createElementNS(p.namespaceURI, 'g')
    burst.innerHTML =
      bunch(done ? 7 : 3, (i) =>
        g(0, 0, use('glint', 15, 0, 0.78 + rn(0.49)), `rotate(${i * (done ? 51 : 120)})`),
      ) + (done ? use('daisy', 0, 0, 2.4) : '')
    fx.append(burst)
    burst.animate(
      [
        { opacity: 0, transform: `translate(${x}px,${y}px) scale(.15)` },
        { opacity: 1, offset: 0.36, transform: `translate(${x}px,${y}px) scale(1.35)` },
        { opacity: 0, transform: `translate(${x}px,${y - 14}px) scale(1.65)` },
      ],
      { duration: 370, delay: 135, fill: 'both' },
    ).onfinish = () => burst.remove()
    animate(
      piece('plant' + r),
      [{ transform: 'translateX(-6px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }],
      205,
    )
    if (!done)
      animate(
        piece('actor' + r),
        [
          { transform: 'translateX(-9px)' },
          { transform: 'translateX(4px) translateY(-4px)' },
          { transform: 'none' },
        ],
        310,
      )
  }
  function nextSet() {
    remaining = Array.from({ length: 5 }, (_, r) => list[wave * 5 + r] || '')
    lane = order.find((r) => remaining[r]) ?? 2
  }
  function restart(words: string[], practice = false) {
    list = [...words]
    wave = 0
    drill = practice
    locked = ended = false
    cursor = correct = first = streak = tries = points = bonus = last = cleared = 0
    wobbles = false
    missed = new Set()
    finish.hidden = true
    stage.classList.remove('over')
    piece('effects').replaceChildren()
    nextSet()
    caption.textContent = list.length === 1
      ? `Type “${remaining[lane]}” to practice. A miss holds your place.`
      : `Type “${remaining[lane]}” or click another walker before the first key. A miss holds your place.`
    render()
  }
  function end() {
    ended = true
    lane = 2
    stage.classList.add('over')
    finish.hidden = false
    finish.querySelector('strong')!.textContent = drill ? 'Practice clear' : 'Lawn saved'
    finish.querySelector('span')!.textContent =
      `${points} points · ${first}/${correct} first try · +${bonus} for speed`
    find('.lg-practice').hidden = !missed.size
    caption.textContent = `${cleared} ${cleared === 1 ? 'word' : 'words'} cleared. ${tries - correct} ${tries - correct === 1 ? 'correction' : 'corrections'}. ${missed.size ? 'Practice the words you missed or play the whole round again.' : 'Every letter right on the first try.'}`
  }
  function play(ch: string) {
    if (ended) return
    const now = performance.now(),
      r = lane,
      w = remaining[r]!,
      good = ch === w[cursor],
      target = xpos(r)
    locked = true
    tries++
    board.feedback(ch, good)
    if (!good) {
      wobbles = true
      streak = last = 0
      render()
      animate(
        piece('actor' + r),
        [{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }],
        235,
      )
      missed.add(w)
      caption.textContent = `Try “${w[cursor]}” again. You’re still on letter ${cursor + 1} of ${w.length}.`
      return
    }
    correct++
    if (!wobbles) first++
    wobbles = false
    streak++
    points += 10
    if (last && now - last <= 650) {
      points += 5
      bonus += 5
    }
    last = now
    const clearedWord = ++cursor === w.length
    caption.textContent = 'Keep typing. The other walkers wait for you.'
    if (clearedWord) {
      board.payoff()
      remaining[r] = ''
      cleared++
      cursor = last = 0
      locked = false
      caption.textContent = 'Walker stopped. Type the gold word or pick another walker.'
      if (remaining.some(Boolean)) lane = order.find((i) => remaining[i])!
      else if (cleared < list.length) {
        wave++
        nextSet()
        caption.textContent = 'Five stopped. Clear the second lawn at your own pace.'
      } else end()
    }
    render()
    shot(r, target, clearedWord)
  }
  art.addEventListener('click', (e) => {
    const row = e.target instanceof Element && e.target.closest<SVGGElement>('[data-row]')
    if (!row || locked || ended) return
    lane = Number(row.dataset.row)
    caption.textContent = `Type “${remaining[lane]}” to stop this walker. A miss holds your place.`
    render()
    screen.focus({ preventScroll: true })
  })
  find('.lg-again').onclick = () => {
    screen.focus({ preventScroll: true })
    start()
  }
  find('.lg-practice').onclick = () => {
    screen.focus({ preventScroll: true })
    restart([...missed], true)
  }
  find('.lg-reset').onclick = () => {
    screen.focus({ preventScroll: true })
    start()
  }

  function start() {
    for (const el of document.querySelectorAll<HTMLElement>('[data-field]')) {
      const value = el.dataset.field === 'lettersPerWord' ? letters : count
      el.setAttribute('aria-pressed', String(value === Number(el.dataset.value)))
    }
    restart(banks[letters].slice(0, count))
  }
  find('.lg-tools').addEventListener('click', (e) => {
    const button = e.target instanceof Element && e.target.closest<HTMLElement>('[data-field]')
    if (!button) return
    const value = Number(button.dataset.value)
    if (button.getAttribute('aria-pressed') !== 'true') {
      if (button.dataset.field === 'lettersPerWord' && (value === 3 || value === 4 || value === 5))
        letters = value
      else count = value
      start()
    }
    screen.focus({ preventScroll: true })
  })
  start()
}

mountLawn(document.querySelector('main')!)
