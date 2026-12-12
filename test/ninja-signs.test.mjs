import test from 'node:test'
import assert from 'node:assert/strict'
import { Signs } from '../src/ninja-signs/run.ts'

test('Ninja Signs: the approved six pairs keep a correct first letter and release once', () => {
  const run = new Signs()
  for (const key of 'h h') run.press(key)
  assert.equal(run.position, 1)
  assert.equal(run.completed, 0)
  assert.equal(run.misses, 2)
  for (const [index, key] of [...'ehitherouin'].entries()) {
    assert.equal(run.press(key), index === 10 ? 'release' : 'hit')
    assert.equal(run.completed, 1 + Math.floor(index / 2))
  }
  assert.equal(run.press('n'), undefined)
  assert.equal(run.firstTries, 11)
  assert.equal(run.attempts, 14)
})
