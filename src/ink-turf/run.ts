export const phrases = ['pack my box', 'with five dozen', 'square glass jars']
export const sentence = phrases.join(' ')

export class InkRun {
  cursor = 0
  attempts = 0
  firstTries = 0
  misses = 0
  streak = 0
  painted = new Set<string>()

  get next() { return sentence[this.cursor] }

  press(key: string) {
    if (!this.next) return
    this.attempts++
    if (key !== this.next) {
      this.streak = 0
      this.misses++
      return false
    }
    if (!this.misses) this.firstTries++
    this.misses = 0
    this.streak++
    if (key !== ' ') this.painted.add(key)
    this.cursor++
    return true
  }
}
