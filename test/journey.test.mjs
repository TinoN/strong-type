import assert from 'node:assert/strict'
import test from 'node:test'
import { chapters, chapterOf, route } from '../src/journey/route.ts'
import { complete, positionScore, restore } from '../src/journey/progress.ts'
import { baseKey, fingerFor, needsShift } from '../src/keyboard.ts'

// Beginner route: teach the physical key before a required prompt, including the quiet bridges.
test('six chapters introduce keys in pairs before use, then build exact typing', () => {
  const known = new Set()
  const shifts = new Set()
  const totals = chapters.map(() => 0)
  const introduce = group => {
    const before = known.size
    for (const key of group) {
      const finger = fingerFor(baseKey(key))
      assert.ok(finger >= 0, group)
      if (needsShift(key)) shifts.add(finger < 5 ? 'right' : 'left')
      known.add(baseKey(key))
    }
    assert.ok(known.size - before <= 2, group)
  }
  for (const level of route) {
    level.guide.forEach(introduce)
    if (level.id === 'lane-runner') for (const key of 'abcdefghijklmnopqrstuvwxyz') assert.ok(known.has(key), key)
    if (level.id === 'crew-tasks') for (const key of '1234567890') assert.ok(known.has(key), key)
    if (level.id === 'dungeon-rooms') {
      assert.deepEqual(shifts, new Set(['left', 'right']))
      for (const [symbol, base] of [['!', '1'], ['?', '/']]) {
        assert.ok(level.guide.includes(symbol), `Separate Shift + ${base} example`)
        assert.equal(baseKey(symbol), base)
      }
    }
    for (const target of level.prompts.join('')) {
      assert.ok(known.has(baseKey(target)), `${level.id}: ${target}`)
      if (needsShift(target)) assert.ok(shifts.has(fingerFor(baseKey(target)) < 5 ? 'right' : 'left'))
      totals[chapterOf(level)]++
    }
    level.after.forEach(introduce)
  }
  assert.deepEqual(totals, [50, 60, 80, 104, 124, 152])
})

// Approved progression: corrections open the next game; a short drill and replay never replace a finish.
test('resume follows distinct full finishes across all five chapter boundaries', () => {
  const ids = `balloon-bop obby-climb block-miner tile-drop stage-beat beat-jump rhythm-duel ninja-signs
    garden-grow critter-catch lawn-guard fishing-pier lane-runner four-elements crew-tasks ink-turf
    ring-rush spell-duel dungeon-rooms order-up microgame-rush kart-dash web-swing beam-clash`.split(/\s+/)
  let state = restore()
  for (const [i, id] of ids.entries()) {
    const level = route[i]
    assert.equal(state.next, id)
    const result = { positions: level.prompts.join('').length, firstTries: 0 }
    assert.deepEqual(complete(state, level, { positions: level.guide[0].length, firstTries: 0 }), state)
    if (i % 4 === 3 && route[i+1]) {
      const locked = route[i+1]
      assert.deepEqual(complete(state, locked, { positions: locked.positions, firstTries: 0 }), state)
    }
    state = restore(JSON.parse(JSON.stringify(complete(state, level, result))))
    assert.deepEqual(complete(state, level, result), state)
    assert.equal(Object.keys(state.best).length, i + 1)
  }
  assert.equal(state.next, null)
  assert.deepEqual(state.stars, [])
})

// Optional awards: only the best first-try count at each game matters.
test('90 percent earns a star and two distinct stars earn one persistent badge', () => {
  let state = restore()
  for (const level of route.slice(0, 12)) state = complete(state, level, { positions: level.positions, firstTries: 0 })
  const play = (level, firstTries) => { state = complete(state, level, { positions: level.positions, firstTries }) }
  play(route[10], 17)
  assert.deepEqual(state.stars, [])
  play(route[10], 18)
  assert.deepEqual(state.stars, ['lawn-guard'])
  play(route[10], 19)
  assert.deepEqual(state.stars, ['lawn-guard'])
  assert.deepEqual(state.badges, [])
  play(route[11], 22)
  play(route[10], 0)
  assert.equal(state.best['lawn-guard'], 19)
  assert.deepEqual(restore(structuredClone(state)).badges, [3])
  assert.equal(state.next, 'lane-runner')
  assert.throws(() => restore({ ...state, version: 2 }))
  assert.throws(() => restore({ ...state, best: { 'lane-runner': 26 } }))
})

// Fishing Pier correction example: two early E taps at the second F cost just one position.
test('help arrives on the second miss and puffer keeps five first tries', () => {
  const score = positionScore()
  let cursor = 0
  const help = []
  for (const [i, key] of [...'pufeefer'].entries()) {
    const correct = key === 'puffer'[cursor]
    if (score.attempt(correct)) help.push(i)
    if (correct) cursor++
  }
  assert.deepEqual(help, [4])
  assert.deepEqual(score.result(), { positions: 6, firstTries: 5 })
})
