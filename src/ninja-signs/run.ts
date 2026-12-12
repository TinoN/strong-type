export const pairs = ['he', 'hi', 'th', 'er', 'ou', 'in']
export const route = pairs.join('')

export class Signs {
  position = 0
  attempts = 0
  streak = 0
  misses = 0
  firstTries = 0

  get completed() { return Math.floor(this.position / 2) }

  press(key: string) {
    if (this.position === route.length) return
    this.attempts++
    if (key !== route[this.position]) {
      this.streak = 0
      this.misses++
      return 'miss'
    }
    if (!this.misses) this.firstTries++
    this.misses = 0
    this.streak++
    this.position++
    return this.position === route.length ? 'release' : 'hit'
  }
}
