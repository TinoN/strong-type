import assert from 'node:assert/strict'
import test from 'node:test'
import { CrewRun } from '../src/crew-tasks/run.ts'

test('Crew Tasks beginner route keeps each code and first-try count through repeated misses', () => {
  const run = new CrewRun()
  for (const code of ['13', '56', '80', '4729', '47-2', '9/3']) {
    for (const [cursor, key] of [...code].entries()) {
      assert.equal(run.finished, false)
      if (key === '-' || key === '/') {
        const shifted = key === '-' ? '_' : '?'
        run.press(shifted)
        run.press(shifted)
      }
      assert.equal(run.code, code)
      assert.equal(run.cursor, cursor)
      assert.equal(run.key, key)
      run.press(key)
    }
  }
  assert.equal(run.finished, true)
  run.press('3')
  assert.equal(run.firstTries, 15)
  assert.equal(run.hits, 17)
  assert.equal(run.attempts, 21)
  assert.equal(run.streak, 2)
})
