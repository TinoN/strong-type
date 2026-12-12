import assert from 'node:assert/strict'
import test from 'node:test'
import { CourseRun } from '../src/beat-jump/run.ts'

test('Beat Jump: all sixteen eight-finger jumps on consecutive beats earn fifteen bonuses', () => {
  const run = new CourseRun(8)
  const period = 60000 / 90
  for (const [i, key] of [...'fjdksla;jfkdls;a'].entries()) run.press(key, i * period, period)
  assert.equal(run.pts, 1975)
  assert.equal(run.onBeats, 15)
  assert.equal(run.beat(11000, period), null)
  run.press('f', 11000, period)
  assert.equal(run.attempts, 16)
})

test('Beat Jump: rapid four-finger corrections cost one first try per missed position', () => {
  const run = new CourseRun(4)
  for (const [i, key] of [...'  fjdkxjfkdffjjddkk'].entries()) run.press(key, 80 * i, 1000)
  assert.equal(run.step, 16)
  assert.equal(run.attempts, 19)
  assert.equal(run.firstTry, 14)
  assert.equal(run.chain, 12)
  assert.equal(run.pts, 1600)
})

test('Beat Jump: include both fifth-beat boundaries, break timing on a miss, blur or four idle beats', () => {
  const run = new CourseRun(8)
  const hit = (key, time) => run.press(key, time, 1000)
  hit(' ', 0)
  assert.equal(run.beat(50, 1000), null)
  hit('f', 100)
  assert.equal(hit('j', 900).bonus, true)
  assert.equal(hit('d', 2300).bonus, true)
  assert.equal(hit('k', 3301).bonus, false)
  assert.equal(hit('s', 4100).bonus, false)
  hit('x', 4900)
  assert.equal(hit('l', 5100).bonus, false)
  run.quiet()
  assert.equal(hit('a', 6100).start, true)
  assert.equal(run.beat(10100, 1000), null)
  assert.equal(hit(';', 15000).start, true)
})
