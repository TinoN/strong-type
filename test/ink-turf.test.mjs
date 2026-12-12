import assert from 'node:assert/strict'
import test from 'node:test'
import { InkRun, phrases, sentence } from '../src/ink-turf/run.ts'

// Level 16 keeps both joining spaces playable and banks corrected letters without a speed gate.
test('Ink Turf paints the alphabet over three phrases, even with no first tries', () => {
  const run = new InkRun()
  const target = 'pack my box with five dozen square glass jars'
  assert.deepEqual(phrases.map(part => part.length), [11, 15, 17])
  assert.equal(sentence, target)
  for (const [index, key] of [...target].entries()) {
    run.press('1')
    run.press('2')
    assert.equal(run.cursor, index)
    assert.equal(run.next, key)
    assert.equal(run.press(key), true)
  }
  assert.equal(run.cursor, 45)
  assert.equal(run.attempts, 135)
  assert.equal(run.firstTries, 0)
  assert.equal([...run.painted].sort().join(''), 'abcdefghijklmnopqrstuvwxyz')
  assert.equal(run.press('.'), undefined)
})
