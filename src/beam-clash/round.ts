const bursts = ['go', 'your power', 'Go, team!', 'We win, 2 to 1!']
export const positions = bursts.join('').length

export class Round {
  banked = 0
  cursor = 0
  hits = 0
  attempts = 0
  firstTries = 0
  misses = 0
  streak = 0
  bonus = 0
  private lastHit?: number

  get prompt() { return bursts[this.banked] ?? '' }
  get target() { return this.prompt[this.cursor] }
  get won() { return this.banked === bursts.length }

  pause() {
    this.lastHit = undefined
  }

  press(key: string, now: number) {
    if (this.won) return
    this.attempts++
    if (key !== this.target) {
      this.misses++
      this.streak = 0
      this.lastHit = undefined
      return false
    }
    if (!this.misses) this.firstTries++
    this.misses = 0
    this.hits++
    this.streak++
    if (this.lastHit !== undefined && now - this.lastHit <= 1000) this.bonus++
    this.lastHit = now
    if (++this.cursor === this.prompt.length) {
      this.banked++
      this.cursor = 0
      this.lastHit = undefined
    }
    return true
  }
}
