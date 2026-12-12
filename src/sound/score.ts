// Synthesis for the game's sound cues, ported line for line from the approved soundbook score.
// A score is `onset instrument startHz endHz decayMs gainPercent` events joined by `;`, and
// every cue is rendered locally from that text: no recorded files and no network requests.

export const rate = 24000

const swelling = new Set(['wind', 'motor', 'voice', 'rub', 'leaf', 'flute'])
const noisy = new Set(['grit', 'dust', 'wind', 'leaf'])
const struck: Record<string, number> = { wood: 2.72, glass: 2.41, bell: 3.78, rock: 1.47 }
export const instruments = ['pop', 'rub', 'dust', 'wood', 'rock', 'grit', 'glass', 'bell', 'pluck',
  'voice', 'wind', 'leaf', 'flute', 'drop', 'relay', 'motor'] as const

export type Event = { at: number; kind: string; from: number; to: number; decay: number; gain: number }

export function parse(score: string): Event[] {
  return score.split(';').map(spec => {
    const [at, kind, from, to, decay, gain] = spec.trim().split(/\s+/)
    if (!(instruments as readonly string[]).includes(kind!)) throw Error(`Unknown instrument in ${spec}`)
    return { at: +at!, kind: kind!, from: +from!, to: +to!, decay: +decay!, gain: +gain! }
  })
}

export const length = (score: string) => Math.max(...parse(score).map(event => event.at + event.decay))

// The soundbook draws its noise from a seeded generator so a cue sounds the same every time.
function seeded(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1
  }
}

// Mono samples at `rate`, mixed from every event of the score.
export function render(score: string) {
  const events = parse(score)
  const out = new Float32Array(Math.ceil(length(score) * rate / 1000) + 1)
  for (const { at, kind, from, to, decay, gain } of events) {
    const n = Math.floor(rate * decay / 1000), start = Math.round(at * rate / 1000)
    const random = seeded(Math.round(from + at))
    const fall = swelling.has(kind) ? 2 : 4
    let phase = 0, a = 0, b = 0
    for (let i = 0; i < n; i++) {
      const x = i / n, hz = from * (to / from) ** x
      phase += 2 * Math.PI * hz / rate
      const s = Math.sin(phase)
      const env = Math.min(1, i / (rate * .005)) * Math.min(1, (n - i) / (rate * .012)) * Math.exp(-x * fall)
      // Two one-pole filters band-limit the noise around the event's pitch.
      a += (random() - a) * Math.min(.87, hz * 6 / rate)
      b += (a - b) * .055
      let y: number
      if (noisy.has(kind)) y = (a - b) * 2.3 * (1 + .28 * Math.sin(i * (kind === 'leaf' ? .013 : .001))) * (kind === 'wind' ? Math.sin(Math.PI * x) ** .55 : 1)
      else if (kind in struck) y = .65 * s + .32 * Math.sin(phase * struck[kind]!) * Math.exp(-2 * x) + .14 * Math.sin(phase * 5.19) * Math.exp(-5 * x)
      else if (kind === 'voice') y = .48 * s + .30 * Math.sin(phase * 3) + .20 * Math.sin(phase * 5) * (1 - x) + .14 * Math.sin(phase * 7) * x
      else if (kind === 'motor' || kind === 'rub' || kind === 'relay') y = Math.tanh((kind === 'motor' ? 1.8 : 1.25) * (s + .32 * Math.sin(phase * 2))) * (.75 + .25 * Math.sin(phase * (kind === 'motor' ? .13 : .07)))
      else y = .82 * s + .17 * Math.sin(phase * (kind === 'drop' ? 1.58 : 2)) * Math.exp(-1.8 * x)
      out[start + i]! += gain * .01 * env * y
    }
  }
  return out
}
