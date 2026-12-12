import { mountDeck } from '../deck'
import { sound as engine } from '../sound'
import stage from './stage.html?raw'
import './style.css'

export function mount(
  main: HTMLElement,
  onComplete: (result: { points: number; firsts: number; onBeat: number }) => void,
) {
  main.innerHTML = stage
  const $ = (id: string) => main.querySelector<HTMLElement>(`#${id}`)!
  const art = main.querySelector<HTMLElement>('.rd-art')!
  const glyph: Record<string, string> = {
    A: 'M-1 39L6 2L24 0L30 39L19 40L18 31L11 32L10 39ZM12 23L17 22L14 10Z',
    B: 'M0 2Q30-5 27 11L23 19Q32 22 27 34Q21 42 2 40ZM11 8L11 16Q23 10 11 8ZM12 24L12 32Q23 29 12 24Z',
    C: 'M28 3L26 15L15 10Q6 15 13 29L26 25L28 36Q-1 51 0 18Q1-4 28 3Z',
    D: 'M0 1Q28-4 29 15Q33 41 2 40ZM12 10L12 30Q25 19 12 10Z',
    E: 'M1 2L27-1L28 10L11 11L12 16L25 15L24 24L12 25L13 30L28 29L27 39L0 40Z',
    F: 'M0 2L28-1L27 11L11 12L12 18L25 16L24 27L12 27L12 40L2 39Z',
    G: 'M27 3L25 13Q11 6 11 22L12 31L19 29L19 24L14 24L15 17L29 16L28 38Q-2 48 0 18Q3-5 27 3Z',
    H: 'M-1 1L11 3L10 17L17 15L18 0L29 1L27 39L16 40L17 25L10 26L11 38L0 40Z',
    I: 'M4 1L25 0L25 8L20 9L19 30L25 30L24 39L3 40L3 32L9 31L9 10L4 11Z',
    J: 'M5 1L28 0L27 26Q27 46-1 38L1 26L10 31L15 28L16 10L4 11Z',
    K: 'M0 0L11 2L11 16L18-1L30 2L20 20L30 37L18 41L11 26L11 40L1 38Z',
    L: 'M0 1L13-1L11 29L28 26L27 40L1 39Z',
    M: 'M-1 39L0 0L11 2L16 16L22 0L32 1L34 40L23 39L24 21L16 34L10 23L10 38Z',
    N: 'M-1 39L0 2L10 0L18 18L18 1L29 2L27 40L18 39L10 22L11 38Z',
    O: 'M0 16Q0-4 19 0Q32 3 28 27Q27 42 11 40Q-2 39 0 16ZM11 14L12 29Q19 34 18 20L17 11Q12 6 11 14Z',
    P: 'M1 41L0 3Q27-7 29 10Q32 26 12 28L13 38ZM11 9L11 19Q22 12 15 9Z',
    Q: 'M1 13Q3-4 21 1Q34 8 26 29L32 35L25 42L21 38Q-4 47 1 13ZM11 13L12 30L17 27L13 23L19 19L17 9Z',
    R: 'M2 41L-1 3Q25-6 28 9Q31 17 21 23L31 36L19 41L11 26L12 38ZM10 9L11 19Q22 13 16 9Z',
    S: 'M25 1L27 11L12 10L11 14L25 19L28 29L23 38L1 41L1 29L14 31L18 27L3 22L0 10L6 2Z',
    T: 'M0 2L31-1L29 12L20 11L19 39L7 41L9 12L-1 14Z',
    U: 'M-1 1L11 0L10 27Q14 33 18 27L17 2L29-1L28 29Q26 44 7 39L0 32Z',
    V: 'M-1 1L11 0L15 26L19 1L31-1L23 39L8 41Z',
    W: 'M0 1L11 0L10 21L16 11L22 22L22 2L33 1L31 38L23 41L16 30L11 38L1 40Z',
    X: 'M-1 0L12 1L16 12L20 0L32 1L22 20L31 39L18 40L15 27L9 39L-2 38L9 19Z',
    Y: 'M-2 1L11-1L16 13L21 0L32 1L21 25L20 39L7 40L10 24Z',
    Z: 'M0 2L27 0L28 10L12 30L28 28L27 39L0 40L1 29L16 10L1 13Z',
    '▶': 'M2 0L32 19L2 41Z',
  }
  function word(
    text: string,
    x: number,
    y: number,
    w: number,
    h: number,
    ink = '#fffbd4',
    outline = '#0f0918',
    tilt = -3,
    border = 5,
    extrude: string | null = null,
    jump = 1,
  ) {
    let pos = 0,
      letters = ''
    Array.from(text).forEach((ch, i) => {
      if (ch === ' ') {
        pos += 13
        return
      }
      const dx = [-4, 2, -3, 3, -1, 4, -2][i % 7]! * jump,
        dy = [1, 3, -1, 3, -2, 1][i % 6]! * jump
      letters += `<path transform="translate(${pos} ${dy}) rotate(${dx} 14 20)" d="${glyph[ch]}"/>`
      pos += ch === 'M' || ch === 'W' ? 36 : 32
    })
    const pass = (color: string, stroke: string, size: number, offset = 0) =>
      `<g fill="${color}" stroke="${stroke}" stroke-width="${size}" transform="translate(0 ${offset})">${letters}</g>`
    return (
      `<g fill-rule="evenodd" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${tilt}) scale(${w / (pos - 3)} ${h / 40}) skewX(-6) translate(${-(pos - 3) / 2} -20)">` +
      (extrude ? pass(outline, outline, border * 2 + 2, 5) + pass(extrude, extrude, border, 5) : '') +
      pass(outline, outline, 2 * border) +
      pass(ink, 'none', 0) +
      '</g>'
    )
  }
  const logo = $('rd-logo')
  logo.innerHTML =
    `<g stroke="#100916" stroke-linejoin="round" stroke-width="5"><path d="M260 17l61 13 4-25 39 20 30-18 16 19 61-19-11 19 43-3-35 42 21 17-41 3 15 24-33-1-27 17-30-17-34 19 1-16-61 15 19-29-42 9 22-25-34-15 34-8Z" fill="#27e8d3"/><path fill="#fe418f" d="M276 36L354 11L389 35L455 14L451 37L483 30L452 80L459 104L382 112L302 115L286 72Z"/><path d="M246 56l5 11 14-4-9 11 6 9-10-2-10 11 1-13-10-4 12-6ZM479 79l5 8 13-1-10 8 3 12-10-6-12 8 5-14-8-4 13-3Z" fill="#fff448" stroke-width="3"/></g>` +
    word('RHYTHM', 373, 38, 208, 41, '#ff438a', '#100817', -6, 4.5, '#9b2071', 1.55) +
    word('DUEL', 376, 84, 158, 47, '#fffcde', '#0d0815', -4, 4, '#49e7ee', 1.85) +
    `<path fill="none" stroke="#fff4d1" stroke-width="3" stroke-linecap="round" d="M273 33l8-2M321 30l2 3M388 20l8-2M466 11l5-1"/><use href="#rstar" transform="translate(298 77) rotate(15) scale(.8)"/><use href="#rstar" transform="translate(450 96) scale(.9)"/>`
  function actionWord(text: string) {
    $('rd-action-word').innerHTML = word(
      text,
      376,
      158,
      text === 'PLAY' ? 96 : 115,
      26,
      '#130d1a',
      '#130d1a',
      -2,
      0.28,
      null,
      0.8,
    )
  }
  actionWord('▶ PLAY')
  const palette = ['#fa62d2', '#39e3ff', '#5af581', '#ff4a63']
  const dark = ['#ac3aa7', '#2e8cbe', '#21ad65', '#d21c59']
  const dirs = [-90, 180, 0, 90]
  const loc = (side: number, i: number) => (side ? 533 : 36) + 60 * i
  const arrowPath = 'M-8 18L-8 3L-21 3L0-19L21 3L8 3L8 18Z'
  function arrow(i: number, lit = false) {
    return `<g transform="rotate(${dirs[i]})" stroke-linejoin="round"><path d="${arrowPath}" stroke="#100d20" stroke-width="8" fill="#11081a"/><path class="rd-fill" d="${arrowPath}" stroke="${dark[i]}" stroke-width="2.6" fill="${lit ? palette[i]! : '#433656'}"/><path d="M-14 0L0-14L14 0" stroke="${lit ? '#fff' : palette[i]!}" fill="none" stroke-width="3"/></g>`
  }
  function drawArrows(keys: string) {
    let html = ''
    for (let s = 0; s < 2; s++)
      for (let i = 0; i < 4; i++)
        html += `<g transform="translate(${loc(s, i)} 28)"><g id="ra${s}${i}">${arrow(i)}<text x="0" y="6.5" class="capText" stroke="#150a1d" stroke-width="4" fill="white">${keys.charAt(i).toUpperCase()}</text></g></g>`
    $('rd-arrows').innerHTML = html
  }

  const settings = { tempoBpm: 100, homeKeys: 'dfjk', soundOn: true }
  const songs = [
    [1, 2, 1, 2],
    [0, 1, 2, 3],
    [2, 2, 1, 0],
    [1, 3, 0, 2],
  ]
  const nNotes = songs.flat().length
  const start = $('rd-start') as HTMLButtonElement,
    again = $('rd-again') as HTMLButtonElement,
    sound = $('rd-sound') as HTMLButtonElement,
    notice = $('rd-notice')
  let phase = 'ready',
    round = 0,
    cursor = 0,
    streak = 0,
    hits = 0,
    tries = 0,
    onBeat = 0,
    firsts = 0,
    miss = false,
    points = 0
  let fumbles = [0, 0, 0, 0],
    practice = false,
    result: {
      hits: number
      tries: number
      points: number
      firsts: number
      onBeat: number
      streak: number
      fumbles: number[]
    } | null = null
  let grid = 0,
    beatIndex = 0,
    scoredBeat = -1,
    generation = 0,
    timeoutIds = new Set<number>()
  const beat = () => 60000 / settings.tempoBpm
  const phrase = () => songs[round]!.map((i) => settings.homeKeys[i]).join('')
  const total = () => (practice ? 4 : nNotes)
  const ready = () => ['ready', 'paused', 'done'].includes(phase)
  const silentMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const deck = mountDeck($('rd-mount'), {
    name: 'Rhythm Duel',
    tint: '#29193d',
    content: art,
    howTo:
      'Use Play, Enter or Space to start. Listen to four notes. Answer with the lit keys. Mistakes wait for a correction.',
    onKey: (key) => answer(key),
  })
  const screen = main.querySelector<HTMLElement>('.screen')!
  const focusScreen = () => screen.focus({ preventScroll: true })
  function schedule(ms: number, fn: () => void) {
    const stamp = generation,
      id = setTimeout(
        () => {
          timeoutIds.delete(id)
          if (stamp === generation) fn()
        },
        Math.max(0, ms),
      )
    timeoutIds.add(id)
  }
  function at(t: number, fn: () => void) {
    schedule(t - performance.now(), fn)
  }
  function move(
    el: Element | null,
    frames: Keyframe[],
    duration: number,
    easing = 'cubic-bezier(.12,.65,.3,1)',
  ) {
    if (!el || silentMotion()) return
    el.getAnimations().forEach((x) => x.cancel())
    return el.animate(frames, { duration, easing })
  }
  function clearTimers() {
    ++generation
    timeoutIds.forEach((id) => clearTimeout(id))
    timeoutIds.clear()
    art.getAnimations({ subtree: true }).forEach((x) => x.cancel())
    for (const id of ['rd-zhead', 'rd-khead']) $(id).classList.remove('singing')
    for (const id of ['rd-travel', 'rd-grade']) $(id).replaceChildren()
    drawArrows(settings.homeKeys)
    quiet()
  }
  let ctx: AudioContext | undefined,
    mix: GainNode | null = null,
    noise: AudioBuffer,
    audioFailed = false
  function awaken() {
    if (!settings.soundOn || audioFailed) return
    try {
      if (!ctx) {
        ctx = engine.context()
        if (!ctx) throw Error('No audio')
        noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.2), ctx.sampleRate)
        const n = noise.getChannelData(0)
        for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1
      }
      if (ctx.state === 'suspended')
        ctx.resume().catch(() => {
          audioFailed = true
          reflect()
        })
      if (!mix) {
        mix = ctx.createGain()
        mix.gain.value = 0.48
        // The shared master mute and volume reach the duel's own voices too.
        mix.connect(engine.output()!)
      }
    } catch {
      audioFailed = true
      reflect()
    }
  }
  function quiet() {
    if (!ctx || !mix) return
    const old = mix
    mix = null
    old.gain.cancelScheduledValues(ctx.currentTime)
    old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.006)
    setTimeout(() => old.disconnect(), 45)
  }
  function note(
    freq: number,
    end: number,
    span: number,
    volume: number,
    wave: OscillatorType | 'noise' = 'sine',
    delay = 0,
    formant = 0,
  ) {
    if (!settings.soundOn || !ctx || !mix || audioFailed) return
    const t = ctx.currentTime + 0.004 + delay,
      env = ctx.createGain()
    let src
    if (wave === 'noise') {
      src = ctx.createBufferSource()
      src.buffer = noise
    } else {
      src = ctx.createOscillator()
      src.type = wave
      src.frequency.setValueAtTime(freq, t)
      src.frequency.exponentialRampToValueAtTime(end, t + span * 0.56)
    }
    if (formant) {
      const filter = ctx.createBiquadFilter()
      filter.type = wave === 'noise' ? 'highpass' : 'bandpass'
      filter.frequency.value = formant
      filter.Q.value = wave === 'noise' ? 0.6 : 3.5
      src.connect(filter)
      filter.connect(env)
    } else src.connect(env)
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(volume, t + 0.009)
    env.gain.exponentialRampToValueAtTime(volume * 0.62, t + span * 0.45)
    env.gain.exponentialRampToValueAtTime(0.0001, t + span)
    env.connect(mix)
    src.start(t)
    src.stop(t + span + 0.02)
  }
  function vocal(i: number, rival: boolean) {
    const f = [261.63, 311.13, 392, 466.16][i]! * (rival ? 0.5 : 1),
      v = [730, 1320, 970, 1750][i]!
    const len = beat() * 0.00063
    note(f * 0.91, f, len, 0.21, 'triangle')
    note(f * 0.96, f, len, 0.32, rival ? 'sawtooth' : 'square', 0, v)
    note(f * 2, f * 2.018, len * 0.7, 0.056, 'sine', 0.025)
  }
  function drum(b: number) {
    const len = beat() / 1000
    if (b % 2 === 0) note(151, 43, 0.199, 0.55)
    else {
      note(182, 110, 0.112, 0.21, 'triangle')
      note(0, 0, 0.146, 0.23, 'noise', 0, 1350)
    }
    note(0, 0, 0.056, 0.09, 'noise', 0, 6100)
    note(0, 0, 0.056, 0.07, 'noise', len / 2, 5900)
    const bass = [65.4, 65.4, 77.78, 58.27, 65.4, 98, 77.78, 58.27][b % 8]!
    note(bass, bass, len * 0.65, 0.23, 'triangle', 0.035)
  }
  function edge(which: number) {
    return which === 0 ? 'z' : 'k'
  }
  function swing(who: number, index: number) {
    const p = edge(who),
      head = $('rd-' + p + 'head'),
      hand = $('rd-' + p + 'hand')
    const angles = [-7, 3, -5, 7],
      ys = [2, 6, -5, 0],
      x = [-4, 0, 2, 6][index]!
    const a = angles[index]!,
      dy = ys[index]!,
      time = beat() * 0.72
    head.style.transformOrigin = '126px 89px'
    hand.style.transformOrigin = '161px 117px'
    move(
      head,
      [
        { transform: `translate(${x}px,${dy}px) rotate(${a}deg)` },
        { transform: `translate(${x * 0.5}px,${dy * 0.55}px) rotate(${a * 0.6}deg)`, offset: 0.64 },
        { transform: 'none' },
      ],
      time,
    )
    move(hand, [{ transform: 'translate(-8px,-5px) rotate(-7deg)' }, { transform: 'none' }], time)
    const tag = String((Number(head.dataset.pose) || 0) + 1)
    head.dataset.pose = tag
    head.classList.add('singing')
    schedule(time * 0.8, () => {
      if (head.dataset.pose === tag) head.classList.remove('singing')
    })
  }
  function thump(b: number) {
    for (const id of ['rd-ztop', 'rd-ktop', 'rd-speakers']) {
      const o = $(id)
      o.style.transformOrigin = id === 'rd-speakers' ? '375px 210px' : '130px 148px'
      const shift =
        id === 'rd-speakers' ? 'scale(1.025,1.05)' : `translateY(${b % 2 ? 4 : 6}px) scale(1.02,.98)`
      move(o, [{ transform: shift }, { transform: 'none' }], beat() * 0.73)
    }
    const pips = $('rd-pips')
    pips.innerHTML = Array.from(
      { length: 4 },
      (_, i) =>
        `<path d="M${338 + 20 * i} 101h15l-2 9h-15Z" fill="${i === b % 4 ? '#fffada' : i < b % 4 ? '#30d5de' : '#654e78'}"/>`,
    ).join('')
  }
  function flash(who: number, i: number, error = false) {
    const el = $(`ra${who}${i}`)
    if (!el) return
    const fill = el.querySelector('.rd-fill')!
    fill.setAttribute('fill', error ? '#f74e54' : palette[i]!)
    const tag = String((Number(el.dataset.pop) || 0) + 1)
    el.dataset.pop = tag
    move(el, [{ transform: 'scale(1.23)' }, { transform: 'scale(1)' }], 230)
    schedule(beat() * 0.57, () => {
      if (el.dataset.pop === tag) fill.setAttribute('fill', '#433656')
    })
  }
  function rise(who: number, i: number, duration: number) {
    if (silentMotion()) return
    const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    wrap.setAttribute('transform', `translate(${loc(who, i)} 28)`)
    wrap.innerHTML = `<g>${arrow(i, true)}<text class="capText" y="7" fill="#fff" stroke="#160a1d" stroke-width="4">${settings.homeKeys.charAt(i).toUpperCase()}</text></g>`
    $('rd-travel').append(wrap)
    const anim = move(
      wrap.firstElementChild,
      [
        { transform: 'translateY(133px) scale(.72)', opacity: 0 },
        { transform: 'translateY(98px) scale(.8)', opacity: 0.72, offset: 0.28 },
        { transform: 'translateY(0) scale(1)', opacity: 1 },
      ],
      duration,
      'linear',
    )
    if (anim) anim.onfinish = () => wrap.remove()
    else wrap.remove()
  }
  function show(id: string, yes = true) {
    $(id).setAttribute('display', yes ? 'inline' : 'none')
  }
  function banner(label: string, color: string, width = 174) {
    $('rd-flag').setAttribute('fill', color)
    $('rd-stamp').innerHTML = word(label, 376, 65, width, 28, '#fffee0', '#130918', -3, 3.6, '#423158', 0.85)
  }
  function center(i: number, error = false) {
    $('rd-grade').setAttribute('opacity', '1')
    $('rd-grade').innerHTML =
      `<g transform="translate(375 160) scale(1.6)">${arrow(i, true)}<text class="capText" stroke="#160a1d" stroke-width="4.5" fill="white" y="6.7">${settings.homeKeys.charAt(i).toUpperCase()}</text></g>`
    if (error)
      move(
        $('rd-grade'),
        [
          { transform: 'translateX(-6px)' },
          { transform: 'translateX(7px)' },
          { transform: 'translateX(-4px)' },
          { transform: 'none' },
        ],
        240,
        'linear',
      )
  }
  function score() {
    $('rd-meter').setAttribute('aria-label', `${hits} of ${total()} notes complete`)
    $('rd-count').textContent =
      (practice ? 'Practice' : `Riff ${round + 1} / ${songs.length}`) + '   ·   ' + points + ' pts'
    const x = phase === 'ready' ? 377 : Math.max(267, 488 - (221 * hits) / total())
    $('rd-earned').setAttribute('d', `M${x} 227L488 226L488 238L${x} 240Z`)
    deck.show(phrase(), cursor, streak, hits, tries, phase !== 'reply')
  }
  function reflect() {
    main
      .querySelectorAll<HTMLButtonElement>('#rhythm [data-bpm]')
      .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.bpm) === settings.tempoBpm)))
    main
      .querySelectorAll<HTMLButtonElement>('#rhythm [data-keys]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.keys === settings.homeKeys)))
    sound.textContent = audioFailed ? 'Visual only' : settings.soundOn ? 'Sound on' : 'Sound off'
    sound.setAttribute('aria-pressed', String(settings.soundOn && !audioFailed))
    sound.disabled = audioFailed
    start.textContent =
      phase === 'ready' ? 'Play' : phase === 'done' ? 'Replay' : phase === 'paused' ? 'Resume' : 'Pause'
    again.textContent = phase === 'done' ? (practice ? 'Result' : 'Practice') : 'Hear again'
    again.disabled = phase === 'ready' || phase === 'break'
    show('rd-logo', phase === 'ready')
    show('rd-hud', phase !== 'ready')
    show('rd-action', phase === 'ready' || phase === 'paused')
    show('rd-pips', phase !== 'done')
    show('rd-readout', phase === 'done')
    if (phase === 'paused') actionWord('RESUME')
    if (phase === 'ready') actionWord('▶ PLAY')
  }

  function apply(value: typeof settings) {
    if (!value || typeof value !== 'object') return
    const before = { ...settings }
    if ([80, 100, 120].includes(+value.tempoBpm)) settings.tempoBpm = +value.tempoBpm
    if (['dfjk', 'sdkl'].includes(value.homeKeys)) settings.homeKeys = value.homeKeys
    if (typeof value.soundOn === 'boolean') settings.soundOn = value.soundOn
    if (!settings.soundOn) quiet()
    if (before.tempoBpm !== settings.tempoBpm || before.homeKeys !== settings.homeKeys) {
      if (phase === 'call' || phase === 'reply') listen()
      else {
        drawArrows(settings.homeKeys)
        score()
      }
    }
    reflect()
  }
  function adjust(update: Partial<typeof settings>) {
    apply({ ...settings, ...update })
    if (!ready()) {
      awaken()
      focusScreen()
    }
  }
  function listen() {
    clearTimers()
    phase = 'call'
    awaken()
    score()
    reflect()
    const gap = beat(),
      lead = performance.now() + gap,
      tones = songs[round]!
    banner('LISTEN', '#ff458c', 138)
    $('rd-pips').replaceChildren()
    notice.textContent = `Zip plays ${phrase().toUpperCase().split('').join(' · ')}. Listen for four beats.`
    rise(0, tones[0]!, gap)
    note(0, 0, 0.09, 0.13, 'noise', 0, 6400)
    for (let j = 0; j < 4; j++)
      at(lead + gap * j, () => {
        drum(j)
        thump(j)
        flash(0, tones[j]!)
        swing(0, tones[j]!)
        vocal(tones[j]!, true)
        center(tones[j]!)
        deck.show(phrase(), j, streak, hits, tries, true)
        if (j < 3) rise(0, tones[j + 1]!, gap)
        else {
          rise(1, tones[cursor]!, gap)
          notice.textContent = 'Your turn starts on the next beat.'
        }
      })
    grid = lead + gap * 4
    scoredBeat = -1
    at(grid, () => {
      phase = 'reply'
      beatIndex = 0
      score()
      ask()
      pulse()
    })
  }
  function ask() {
    const i = songs[round]![cursor]!,
      k = phrase().charAt(cursor).toUpperCase()
    banner(miss ? 'RETRY ' + k : 'YOUR TURN', miss ? '#ff6957' : '#1ee7c0', miss ? 141 : 177)
    center(i, miss)
    notice.textContent = miss
      ? `Try ${k} again. You’re still on note ${cursor + 1} of 4.`
      : `Your turn · ${cursor + 1} of 4. Type or tap ${k}. Take as long as you like.`
  }
  function pulse() {
    if (phase !== 'reply') return
    drum(beatIndex + 4)
    thump(beatIndex)
    flash(1, songs[round]![cursor]!)
    const grade = $('rd-grade')
    grade.style.transformOrigin = '375px 160px'
    move(grade, [{ transform: 'scale(1.13)' }, { transform: 'none' }], beat() * 0.54)
    beatIndex++
    if (beatIndex < 12) at(grid + beatIndex * beat(), pulse)
    else
      schedule(beat(), () => {
        if (phase === 'reply' && beatIndex === 12)
          notice.textContent = `Still your turn. Type ${phrase().charAt(cursor).toUpperCase()} to continue or choose Hear again.`
      })
  }
  function answer(key: string) {
    if (phase === 'ready') {
      begin()
      return
    }
    if (phase === 'paused') {
      focusScreen()
      listen()
      return
    }
    if (phase !== 'reply') return
    const now = performance.now(),
      correct = key === phrase()[cursor],
      i = songs[round]![cursor]!
    const nearest = Math.round((now - grid) / beat())
    // Compare in milliseconds: converting a 130 ms offset through fractional beats can round it up.
    const target = grid + nearest * beat()
    const timely = nearest !== scoredBeat && nearest < 12 && now >= target - 130 && now <= target + 130

    tries++
    deck.feedback(key, correct)
    if (!correct) {
      if (!miss) fumbles[round]!++
      streak = 0
      miss = true
      note(139, 82, 0.16, 0.19, 'triangle')
      const wrong = settings.homeKeys.indexOf(key)
      if (wrong >= 0) flash(1, wrong, true)
      score()
      ask()
      return
    }
    hits++
    streak++
    if (!miss) firsts++
    if (timely) {
      onBeat++
      scoredBeat = nearest
    }
    points += (miss ? 60 : 100) + (timely ? 50 : 0)
    miss = false
    cursor++
    vocal(i, false)
    swing(1, i)
    flash(1, i)
    score()
    if (hits === total() && !practice) onComplete({ points, firsts, onBeat })
    if (cursor < 4) {
      ask()
      const fx = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      fx.innerHTML = word(
        timely ? 'SYNC' : 'HIT',
        468,
        179,
        timely ? 82 : 54,
        23,
        timely ? '#fff648' : '#fffbe4',
        '#150d1a',
        -14,
        4.5,
      )
      $('rd-travel').replaceChildren(fx)
      move(
        fx,
        [
          { transform: 'translateY(6px)', opacity: 1 },
          { transform: 'translateY(-15px)', opacity: 0 },
        ],
        360,
      )
      schedule(365, () => fx.remove())
    } else {
      phase = 'break'
      reflect()
      banner(timely ? 'IN SYNC' : 'NICE', '#ffdd32', 135)
      $('rd-grade').innerHTML = '<use href="#rflash" transform="translate(375 160) scale(1.66)"/>'
      notice.textContent =
        hits === total() ? 'You finished every note.' : 'Riff complete. Zip plays the next four notes.'
      schedule(beat() * 0.95, () => {
        if (hits === total()) {
          finish()
        } else {
          round++
          cursor = 0
          listen()
        }
      })
    }
  }
  function finish() {
    clearTimers()
    phase = 'done'
    awaken()
    score()
    reflect()
    banner('ALL CLEAR', '#5ee3ae', 173)
    $('rd-hitcount').textContent = `${firsts}/${total()} first try`
    $('rd-ontime').textContent = `${onBeat}/${total()} on beat`
    notice.textContent = practice
      ? 'Practice complete. Result returns to the full duel.'
      : `You finished all ${total()} notes. Practice replays riff ${fumbles.indexOf(Math.max(...fumbles)) + 1} without changing your score.`
    note(392, 392, 0.26, 0.19, 'triangle')
    note(523.25, 523.25, 0.38, 0.17, 'triangle', 0.108)
    note(783.99, 783.99, 0.55, 0.12, 'triangle', 0.21)
  }
  function begin(isPractice = false) {
    if (isPractice) {
      result = { hits, tries, points, firsts, onBeat, streak, fumbles }
      round = fumbles.indexOf(Math.max(...fumbles))
    } else {
      round = 0
      result = null
    }
    practice = isPractice
    streak = hits = tries = points = firsts = onBeat = cursor = 0
    miss = false
    fumbles = [0, 0, 0, 0]
    focusScreen()
    listen()
  }
  function pause() {
    if (!['call', 'reply', 'break'].includes(phase)) return
    if (phase === 'break') {
      if (hits === total()) {
        finish()
        return
      }
      round++
      cursor = 0
    }
    clearTimers()
    phase = 'paused'
    reflect()
    score()
    banner('PAUSED', '#c89af4', 129)
    notice.textContent = 'Resume repeats the call and keeps your place.'
  }
  function primary() {
    if (phase === 'ready' || phase === 'done') begin()
    else if (phase === 'paused') {
      focusScreen()
      listen()
    } else pause()
  }
  start.onclick = primary
  again.onclick = () => {
    if (phase === 'done') {
      if (practice && result) {
        ;({ hits, tries, points, firsts, onBeat, streak, fumbles } = result)
        practice = false
        round = songs.length - 1
        cursor = 4
        finish()
      } else begin(true)
    } else {
      focusScreen()
      listen()
    }
  }
  screen.addEventListener('click', () => {
    if (ready()) primary()
    else focusScreen()
  })
  screen.addEventListener(
    'keydown',
    (e) => {
      if (!['Enter', ' '].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (!e.repeat) primary()
    },
    true,
  )
  screen.addEventListener('blur', (e) => {
    if (!(e.relatedTarget as Element | null)?.closest('#rhythm .mix')) pause()
  })
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  main
    .querySelectorAll<HTMLButtonElement>('#rhythm [data-bpm]')
    .forEach((b) => (b.onclick = () => adjust({ tempoBpm: +b.dataset.bpm! })))
  main
    .querySelectorAll<HTMLButtonElement>('#rhythm [data-keys]')
    .forEach((b) => (b.onclick = () => adjust({ homeKeys: b.dataset.keys! })))
  sound.onclick = () => adjust({ soundOn: !settings.soundOn })
  drawArrows(settings.homeKeys)
  reflect()
  score()
}
