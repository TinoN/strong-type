import { rate, render } from './score'
import { scenes, type SceneCue } from './cues'
import { Gate } from './gate'
import './control.css'

// One engine per page. Journey scenes run in same-origin frames, so a frame borrows the stage's
// engine: one audio context, one master mute, and the stage can cancel a disposed scene's sounds.

type Settings = { muted: boolean; volume: number }
type Voice = { source: AudioBufferSourceNode; gain: GainNode; tag: string; start: number }

const storage = 'strong-type-sound'
// The volume slider starts here; existing game music plays at its own level at this setting.
export const defaultVolume = .7
// New cues sit under the music games' existing voices.
const cueLevel = .45
const maxVoices = 12

function read(): Settings {
  try {
    const value = JSON.parse(localStorage.getItem(storage) ?? '{}')
    const volume = typeof value.volume === 'number' && value.volume >= 0 && value.volume <= 1 ? value.volume : defaultVolume
    return { muted: value.muted === true, volume }
  } catch {
    return { muted: false, volume: defaultVolume }
  }
}

function create() {
  const settings = read()
  let ctx: AudioContext | undefined, master: GainNode | undefined, bus: GainNode | undefined
  // Game music schedules its own notes; a scene's music runs through one bus the stage can drop.
  let music: GainNode | undefined
  let failed = false, woke = -Infinity
  let voices: Voice[] = []
  const buffers = new Map<string, AudioBuffer>()
  const listeners = new Set<() => void>()
  const level = () => settings.muted ? 0 : settings.volume / defaultVolume

  // Browsers only start audio after a deliberate interaction; callers wake it from one.
  function context() {
    if (failed) return
    try {
      if (!ctx) {
        ctx = new AudioContext()
        master = ctx.createGain()
        master.gain.value = level()
        master.connect(ctx.destination)
        bus = ctx.createGain()
        bus.gain.value = cueLevel
        bus.connect(master)
      }
      if (ctx.state === 'suspended') {
        woke = performance.now()
        ctx.resume().catch(() => {})
      }
      return ctx
    } catch {
      failed = true
    }
  }

  function retire(voice: Voice) {
    voices = voices.filter(item => item !== voice)
    voice.source.onended = null
    try { voice.source.stop() } catch {}
    voice.gain.disconnect()
  }
  function fade(voice: Voice, now: number) {
    voices = voices.filter(item => item !== voice)
    voice.gain.gain.setTargetAtTime(0, now, .008)
    try { voice.source.stop(now + .06) } catch {}
  }

  function play(score: string, { tag = 'ui', delay = 0 } = {}) {
    // The first gesture's own cue may arrive while the context is still resuming; anything
    // later on a suspended context would pile up and burst out when it finally starts.
    const resuming = ctx?.state === 'suspended' && performance.now() - woke < 500
    if (settings.muted || !ctx || !bus || (ctx.state !== 'running' && !resuming)) return
    let buffer = buffers.get(score)
    if (!buffer) {
      const samples = render(score)
      buffer = ctx.createBuffer(1, samples.length, rate)
      buffer.copyToChannel(samples, 0)
      buffers.set(score, buffer)
    }
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = buffer
    source.connect(gain)
    gain.connect(bus)
    const start = ctx.currentTime + delay / 1000
    const voice = { source, gain, tag, start }
    source.onended = () => retire(voice)
    source.start(start)
    voices.push(voice)
    while (voices.length > maxVoices) fade(voices[0]!, ctx.currentTime)
  }

  // Pending sounds are dropped without playing. Hard also fades sounds already ringing.
  function cancel(tag?: string, hard = false) {
    if (!ctx) return
    const now = ctx.currentTime
    for (const voice of [...voices]) {
      if (tag && voice.tag !== tag) continue
      if (voice.start > now) retire(voice)
      else if (hard) fade(voice, now)
    }
  }

  function apply() {
    if (ctx && master) master.gain.setTargetAtTime(level(), ctx.currentTime, .015)
    try { localStorage.setItem(storage, JSON.stringify(settings)) } catch {}
    listeners.forEach(listener => listener())
  }

  return {
    context,
    // Existing game music connects here so the master mute and volume reach it too.
    output() {
      if (!context() || !ctx || !master) return
      if (!music) {
        music = ctx.createGain()
        music.connect(master)
      }
      return music
    },
    // A disposed scene frame stops sounding at once, including notes its music already scheduled.
    endScene() {
      cancel('scene', true)
      if (!ctx || !music) return
      const old = music
      music = undefined
      old.gain.setTargetAtTime(0, ctx.currentTime, .008)
      setTimeout(() => old.disconnect(), 80)
    },
    play,
    cancel,
    get muted() { return settings.muted },
    get volume() { return settings.volume },
    setMuted(muted: boolean) {
      settings.muted = muted
      if (muted) cancel(undefined, true)
      apply()
    },
    setVolume(volume: number) {
      settings.volume = Math.min(1, Math.max(0, volume))
      if (settings.volume > 0 && settings.muted) settings.muted = false
      apply()
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
export type Engine = ReturnType<typeof create>

const shared = '__strongTypeSound'
function engine(): Engine {
  try {
    const parent = window.parent as unknown as Record<string, Engine | undefined>
    if (window.parent !== window && parent[shared]) return parent[shared]
  } catch {}
  const own = window as unknown as Record<string, Engine | undefined>
  if (own[shared]) return own[shared]
  const made = create()
  own[shared] = made
  // A pause or hidden tab drops what has not started yet. Focus moving into a scene frame
  // also blurs this window, so only a real loss of focus counts.
  addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) made.cancel() }))
  document.addEventListener('visibilitychange', () => { if (document.hidden) made.cancel(undefined, true) })
  return made
}
export const sound = engine()

// Every document wakes the engine from its own deliberate input.
const wake = () => { if (!sound.muted) sound.context() }
addEventListener('pointerdown', wake, true)
addEventListener('keydown', wake, true)

// A scene's action and payoff cues. `cue` names the scene, or reads the current variant
// (Four Elements' element, Microgame Rush's verb) at the moment of the key.
export function sceneSound(cue: SceneCue | (() => SceneCue)) {
  const gate = new Gate()
  let queued = false
  const resolve = () => typeof cue === 'function' ? cue() : cue
  function flush() {
    queued = false
    const pick = gate.take(performance.now())
    if (pick) sound.play(scenes[pick.id as SceneCue][pick.kind], { tag: 'scene' })
  }
  const queue = () => {
    if (queued) return
    queued = true
    queueMicrotask(flush)
  }
  return {
    hit(correct: boolean) {
      if (!correct) return
      gate.hit(resolve())
      queue()
    },
    payoff(variant?: SceneCue) {
      gate.payoff(variant ?? resolve())
      queue()
    },
  }
}

const speaker = (on: boolean) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/>${on ? '<path d="M16 9q2 3 0 6M19 6q4.5 6 0 12"/>' : '<path d="M16 9l6 6M22 9l-6 6"/>'}</svg>`

// A keyboard-accessible Sound switch and volume slider, kept in sync with every other copy.
export function soundControl(className = '') {
  const group = document.createElement('div')
  group.className = `sound-control ${className}`.trim()
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', 'Sound')
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.className = 'sound-toggle'
  toggle.setAttribute('aria-label', 'Sound')
  const slider = document.createElement('input')
  slider.type = 'range'
  slider.min = '0'
  slider.max = '100'
  slider.step = '5'
  slider.className = 'sound-volume'
  slider.setAttribute('aria-label', 'Sound volume')
  group.append(toggle, slider)
  const reflect = () => {
    const on = !sound.muted
    toggle.innerHTML = speaker(on)
    toggle.setAttribute('aria-pressed', String(on))
    toggle.title = on ? 'Sound on' : 'Sound off'
    slider.value = String(Math.round(sound.volume * 100))
    group.classList.toggle('sound-off', !on)
  }
  toggle.onclick = () => {
    sound.setMuted(!sound.muted)
    if (!sound.muted) sound.context()
  }
  slider.oninput = () => {
    sound.setVolume(Number(slider.value) / 100)
    sound.context()
  }
  reflect()
  // A copy removed from the page stops listening; one not yet placed still follows changes.
  let placed = false
  const stop = sound.subscribe(() => {
    if (group.isConnected) placed = true
    else if (placed) return stop()
    reflect()
  })
  return group
}
