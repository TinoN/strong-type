import { mountDeck } from '../deck'
import { canvas, city, render } from './art'
import './style.css'

const root = document.getElementById('lrRoot')!
const find = (selector: string) => root.querySelector<HTMLElement>(selector)!
const settings = { lettersPerRun: 26, light: 'day' }
const choices = root.querySelectorAll<HTMLButtonElement>('[data-choice]')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const opening = 'kxavhurmjfqobtedwzigyncspl'
let frame = 0
let last: number | null = null
let run: ReturnType<typeof newRun>

const deck = mountDeck(find('.lrGame'), {
  name: 'Lane Runner',
  reference: 'Stage 4',
  tint: '#19305a',
  content: canvas,
  howTo: 'Type or tap the lit key. Correct misses in place. There’s no timer, and speed only adds points.',
  onKey: type,
  sound: 'lane-runner',
  onFocus(active) {
    if (!active) last = null
  },
})
const screen = find('.screen')
const hint = find('.focus-hint')
const stats = find('.stats')
const notice = document.createElement('span')
notice.className = 'lrNotice'
const result = document.createElement('div')
result.className = 'lrResult'
result.onkeydown = (event) => event.stopPropagation()
screen.append(notice, result)

function shuffle() {
  const letters = opening.split('')
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[letters[i], letters[j]] = [letters[j]!, letters[i]!]
  }
  return letters.join('')
}

function newRun(first: boolean) {
  let seq = first ? opening : shuffle()
  while (seq.length < settings.lettersPerRun) seq += shuffle()
  seq = seq.slice(0, settings.lettersPerRun)
  // The first lane holds the courier. Each remaining lane holds one pickup.
  const route = [0, -1, 1, 0, 1, -1, 0]
  while (route.length <= seq.length) {
    const lanes = [-1, 0, 1].filter(
      (lane) => lane !== route.at(-1) && (route.at(-1) !== route.at(-3) || lane !== route.at(-2)),
    )
    route.push(lanes[Math.floor(Math.random() * lanes.length)]!)
  }
  return { seq, route, pos: 0, points: 0, streak: 0, clean: 0, dirty: false, fast: 0, gained: 0 }
}

function restart(first = false) {
  cancelAnimationFrame(frame)
  run = newRun(first)
  last = null
  result.hidden = true
  if (!first) screen.focus({ preventScroll: true })
  hint.hidden = document.activeElement === screen
  hint.textContent = 'Click here, then type'
  update()
  render(run)
}

function type(ch: string) {
  if (run.pos === run.seq.length) return
  cancelAnimationFrame(frame)
  const start = performance.now()
  const hit = ch === run.seq[run.pos]
  deck.feedback(ch, hit)
  if (hit) {
    const bonus = last !== null && !run.dirty ? Math.max(0, 50 - Math.floor((start - last) / 40)) : 0
    run.gained = (run.dirty ? 50 : 100) + bonus
    run.points += run.gained
    run.fast += bonus
    if (!run.dirty) run.clean++
    run.pos++
    if (run.pos === run.seq.length) deck.payoff()
    run.streak++
    run.dirty = false
    last = start
  } else {
    run.dirty = true
    run.streak = 0
    last = null
  }
  update()
  function animate(time: number) {
    const a = reduced.matches ? 1 : Math.max(0, Math.min(1, (time - start) / (hit ? 365 : 250)))
    render(run, hit ? a : 1, hit ? 0 : Math.sin(a * Math.PI * 5) * (1 - a) * 9)
    if (a < 1) frame = requestAnimationFrame(animate)
    else finishRun()
  }
  animate(start)
}

function update() {
  const { seq, pos, route, streak, clean, dirty } = run
  const start = Math.max(0, pos - 3)
  deck.show(seq.slice(start, pos + 4), pos - start, streak, clean, pos + Number(dirty))
  stats.textContent = stats.textContent!.replace('% right', '% first try')
  notice.hidden = !dirty
  notice.textContent = dirty ? `Try ${seq[pos]!.toUpperCase()} again` : ''
  hint.style.left = route[pos] === -1 ? 'auto' : '2%'
  hint.style.right = route[pos] === -1 ? '2%' : 'auto'
  find('.lrReset').hidden = pos === seq.length
  find('.lrGame').classList.toggle('lrFinished', pos === seq.length)
  if (pos === seq.length) {
    find('.prompt i').textContent = 'Finish'
    find('.prompt').scrollLeft = 0
  }
}

function finishRun() {
  const { pos, seq, points, clean, fast } = run
  if (pos !== seq.length || !result.hidden) return
  result.hidden = false
  result.innerHTML = `<strong>Route complete</strong><b>${points.toLocaleString('en-US')} points</b>
    <span>${clean} / ${pos} first try · ${fast} speed points</span><button type="button">Run again</button>`
  find('.guidance').textContent = result.textContent
  result.querySelector('button')!.onclick = () => restart()
}

function lightStation() {
  const sunset = settings.light === 'sunset'
  find('.deck').style.backgroundColor = sunset ? '#432252' : '#19305a'
  city(sunset)
}

function showChoices() {
  for (const button of choices) {
    const value = button.dataset.choice === 'light' ? settings.light : settings.lettersPerRun
    button.setAttribute('aria-pressed', String(button.value === String(value)))
  }
}
for (const button of choices) {
  button.onclick = () => {
    if (button.dataset.choice === 'light') {
      settings.light = button.value
      lightStation()
      cancelAnimationFrame(frame)
      render(run)
      finishRun()
    } else if (settings.lettersPerRun !== Number(button.value)) {
      settings.lettersPerRun = Number(button.value)
      restart()
    }
    showChoices()
    screen.focus({ preventScroll: true })
  }
}
find('.lrReset').onclick = () => restart()
showChoices()
lightStation()
restart(true)
