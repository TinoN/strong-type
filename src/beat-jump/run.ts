import { layoutText } from '../keyboard.ts'

const songs = { 8: layoutText('fjdksla;jfkdls;a'), 4: 'fjdkjfkdffjjddkk' }

// Advance the prompt on input, never on landing: a second key can arrive mid-jump.
export class CourseRun {
  readonly route: string
  step = 0
  attempts = 0
  firstTry = 0
  chain = 0
  onBeats = 0
  miss = false
  private anchor: number | null = null
  private lastBeat = 0
  private hitBeat: number | null = null

  constructor(fingers: 4 | 8) {
    this.route = songs[fingers]
  }

  get pts() {
    return this.step * 100 + this.onBeats * 25
  }
  get cleared() {
    return this.step === this.route.length
  }

  quiet() {
    this.anchor = this.hitBeat = null
  }

  beat(time: number, period: number) {
    if (this.anchor === null) return null
    const position = Math.max(0, (time - this.anchor) / period)
    if (position < this.lastBeat + 4) return position
    this.quiet()
    return null
  }

  press(key: string, time: number, period: number) {
    if (this.cleared) return
    this.attempts++
    if (key !== this.route[this.step]) {
      this.chain = 0
      this.hitBeat = null
      this.miss = true
      return { correct: false, start: false, bonus: false }
    }
    const position = this.beat(time, period)
    if (position === null) this.anchor = time
    const beat = position ?? 0
    const nearest = Math.round(beat)
    // Include both endpoints despite rounding when the beat length is fractional.
    const locked = Math.abs(beat - nearest) <= 0.2 + 1e-9
    const bonus = locked && this.hitBeat !== null && nearest === this.hitBeat + 1
    this.lastBeat = Math.floor(beat)
    this.hitBeat = locked ? nearest : null
    if (bonus) this.onBeats++
    if (!this.miss) this.firstTry++
    this.miss = false
    this.step++
    this.chain++
    if (this.cleared) this.quiet()
    return { correct: true, start: position === null, bonus }
  }
}
