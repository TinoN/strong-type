import assert from 'node:assert/strict'
import test from 'node:test'
import { Round } from '../src/beam-clash/round.ts'

// Level 24's beginner route: no separator keys, speed gate or lost progress on correction.
const bursts = ['go', 'your power', 'Go, team!', 'We win, 2 to 1!']

test('Beam Clash banks each burst even after slow corrections at every position', () => {
  const round = new Round()
  let time = 0
  for (const [index, phrase] of bursts.entries()) {
    for (const key of phrase) {
      const wrong = key === '!' ? '1' : key === 'G' ? 'g' : 'x'
      round.press(wrong, time += 15000)
      round.press(wrong, time += 15000)
      assert.equal(round.banked, index)
      assert.equal(round.target, key)
      assert.equal(round.won, false)
      round.press(key, time += 15000)
    }
    assert.equal(round.banked, index + 1)
  }
  assert.equal(round.won, true)
  assert.equal(round.firstTries, 0)
  assert.equal(round.hits, 36)
  assert.equal(round.bonus, 0)
})

test('Beam Clash gives fast typing only a bonus and ignores input after the last !', () => {
  const round = new Round()
  for (const [i, key] of [...bursts.join('')].entries()) {
    assert.equal(round.won, false)
    round.press(key, i * 120)
  }
  assert.equal(round.won, true)
  assert.ok(round.bonus > 0)
  round.press('!', 4500)
  assert.equal(round.attempts, 36)
  assert.equal(round.firstTries, 36)
})
