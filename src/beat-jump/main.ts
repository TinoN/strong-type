import { CourseRun } from './run'
import { mountDeck, inRound } from '../deck'
import { courseRenderer } from './course'
import { music } from './music'
import './controls.css'

export function mount(main: HTMLElement) {
  main.innerHTML = `<div id="pulsePlay">
  <div id="jumpMount"><canvas width="1500" height="520" aria-hidden="true"></canvas></div>
  <div class="panel" role="group" aria-label="Beat Jump controls">
    <div class="cluster" role="group" aria-label="Tempo in beats per minute">
      <button type="button" aria-label="Slower by six beats per minute" data-shift="-6"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10H17"/></svg></button>
      <span id="pace" aria-live="polite">90 BPM</span>
      <button type="button" aria-label="Faster by six beats per minute" data-shift="6"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10H17M10 3V17"/></svg></button>
    </div>
    <div class="cluster" role="group" aria-label="Finger practice. A new set restarts the course.">
      <button type="button" data-count="4" aria-pressed="false" title="F J D K · restart with four fingers">4 fingers</button>
      <button type="button" data-count="8" aria-pressed="true" title="A S D F J K L ; · restart with eight fingers">8 fingers</button>
    </div>
    <button type="button" id="music" aria-pressed="true"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 15V5L17 3V13M8 8L17 6"/><ellipse cx="5" cy="15.5" rx="3" ry="2.2"/><ellipse cx="14" cy="13.5" rx="3" ry="2.2"/></svg><span>Sound on</span></button>
    <button type="button" id="again"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8A7 7 0 1 1 5 15M3 3V8H8"/></svg><span>Restart</span></button>
  </div>
  <p id="info" role="status">Click the course and type F, or tap F below. Match the next key as its yellow ring closes.</p>
</div>
`
  const root = main.querySelector<HTMLElement>('#pulsePlay')!
  const q = (s: string) => root.querySelector<HTMLElement>(s)!
  const host = q('#jumpMount')
  const canvas = root.querySelector('canvas')!
  const draw = courseRenderer(canvas)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const settings: { tempoBpm: number; fingers: 4 | 8; sound: boolean } = { tempoBpm: 90, fingers: 8, sound: true }
  const { unlock, kick, playNote, tone } = music(settings)
  let run: CourseRun, travel: number, lastTick: number, focused: boolean
  let deck: ReturnType<typeof mountDeck>,
    screen: HTMLElement,
    feedback: string,
    feedbackAt: number,
    frame = 0,
    was: number,
    endedAt: number | null
  const period = () => 60000 / settings.tempoBpm
  function tick(time: number) {
    frame = 0
    const dt = Math.min(65, Math.max(0, time - was))
    was = time
    const { step, route, attempts, pts, onBeats, miss } = run
    const reduce = reduced.matches
    if (reduce || !focused) travel = step
    else if (travel < step) {
      const speed = Math.max(1, Math.ceil(step - travel) - 0.3)
      travel = Math.min(step, travel + (dt * speed) / (period() * 0.66))
    }
    const beat = run.beat(time, period())
    const phase = beat === null ? null : beat % 1
    if (beat !== null && Math.floor(beat) !== lastTick) {
      lastTick = Math.floor(beat)
      kick(lastTick)
    }
    const pop = reduce || phase === null ? 0 : Math.max(0, 1 - phase * 5)
    if (travel === 16 && endedAt === null) {
      endedAt = time
      host.classList.add('cleared')
      q('#again span').textContent = 'Replay'
      screen.setAttribute('aria-description', inRound() ? 'Course clear.' : 'Course clear. Click the course or press Enter to replay.')
    }
    draw({
      route,
      step,
      attempts,
      pts,
      onBeats,
      miss,
      travel,
      phase,
      pop,
      lastTick,
      focused,
      feedback,
      feedbackAt,
      endedAt,
      time,
      reduce,
      tempoBpm: settings.tempoBpm,
    })
    if (travel < step || beat !== null || (endedAt !== null && time - endedAt < 550 && !reduce)) animate()
  }
  function animate() {
    if (!frame) frame = requestAnimationFrame(tick)
  }
  function updateDeck() {
    deck.show(run.route, run.step, run.chain, run.step, run.attempts)
  }
  function key(c: string) {
    const t = performance.now()
    const result = run.press(c, t, period())
    if (!result) return
    const { step, route, pts, onBeats, firstTry } = run
    if (!frame) was = t
    unlock()
    deck.feedback(c, result.correct)
    if (!result.correct) {
      tone(153, 68, 0.07, 0.15, 'triangle')
      q('#info').textContent =
        `Stay on jump ${step + 1}. Press ${route[step] === ';' ? 'semicolon' : route[step]!.toUpperCase()} when you’re ready.`
    } else {
      if (result.start) {
        lastTick = 0
        kick(0)
      }
      feedback = result.bonus ? 'ON BEAT +125' : '+100'
      feedbackAt = t
      playNote(step)
      q('#info').textContent =
        step === 16
          ? `Course clear · ${pts} points · ${onBeats} rhythm bonuses · ${firstTry}/16 right on the first try.`
          : 'Hit two beats in a row for 25 extra points. A late key still clears the jump.'
    }
    updateDeck()
    animate()
  }
  function again(focus: boolean) {
    cancelAnimationFrame(frame)
    frame = 0
    run = new CourseRun(settings.fingers)
    lastTick = -1
    was = performance.now()
    endedAt = null
    travel = feedbackAt = 0
    feedback = ''
    focused = false
    host.classList.remove('cleared')
    q('#again span').textContent = 'Restart'
    q('#info').textContent =
      'Click the course and type F, or tap F below. Match the next key as its yellow ring closes.'
    deck = mountDeck(host, {
      name: 'Stage 2 · Finger rhythm',
      tint: '#111b50',
      content: canvas,
      howTo: 'One jump per lit key. Aim for the pulse or take your time.',
      onKey: key,
      onFocus(active) {
        focused = active
        if (!active) run.quiet()
        animate()
      },
    })
    screen = q('.screen')
    screen.addEventListener('click', () => {
      if (endedAt !== null) again(true)
      else screen.focus({ preventScroll: true })
    })
    screen.addEventListener('keydown', (e) => {
      if (endedAt !== null && e.key === 'Enter' && !e.repeat) {
        e.preventDefault()
        again(true)
      }
    })
    updateDeck()
    if (focus) screen.focus({ preventScroll: true })
    cancelAnimationFrame(frame)
    tick(was)
  }
  function sync() {
    q('#pace').textContent = settings.tempoBpm + ' BPM'
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-count]'))
      b.setAttribute('aria-pressed', String(Number(b.dataset.count) === settings.fingers))
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-shift]'))
      b.disabled =
        settings.tempoBpm + Number(b.dataset.shift) > 132 || settings.tempoBpm + Number(b.dataset.shift) < 60
    q('#music span').textContent = settings.sound ? 'Sound on' : 'Sound off'
    q('#music').setAttribute('aria-pressed', String(settings.sound))
  }
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-count]'))
    b.onclick = () => {
      const fingers = b.dataset.count === '4' ? 4 : 8
      if (settings.fingers !== fingers) {
        settings.fingers = fingers
        again(true)
        sync()
      } else screen.focus({ preventScroll: true })
    }
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-shift]'))
    b.onclick = () => {
      settings.tempoBpm = settings.tempoBpm + Number(b.dataset.shift)
      run.quiet()
      sync()
      animate()
      screen.focus({ preventScroll: true })
    }
  q('#music').onclick = () => {
    settings.sound = !settings.sound
    if (settings.sound) {
      unlock()
      tone(523, 523, 0.065, 0.16, 'triangle')
    }
    sync()
    screen.focus({ preventScroll: true })
  }
  q('#again').onclick = () => again(true)
  window.addEventListener('blur', () => {
    if (focused) screen.blur()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && focused) screen.blur()
  })
  again(false)
  sync()
}
