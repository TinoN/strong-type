import { layoutText } from '../keyboard.ts'

export const codes = ['13', '56', '80', '4729', '47-2', layoutText('9/3')]
export const positions = codes.join('').length

export class CrewRun {
  index = 0
  cursor = 0
  hits = 0
  attempts = 0
  streak = 0
  misses = 0
  firstTries = 0

  get code() { return codes[this.index]! }
  get key() { return this.code[this.cursor] }
  get finished() { return this.hits === positions }

  press(key: string) {
    if (this.finished) return
    this.attempts++
    if (key !== this.key) {
      this.streak = 0
      this.misses++
      return false
    }
    if (!this.misses) this.firstTries++
    this.misses = 0
    this.streak++
    this.hits++
    this.cursor++
    if (this.cursor === this.code.length && !this.finished) {
      this.index++
      this.cursor = 0
    }
    return true
  }
}
