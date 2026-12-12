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
    assert.equal(complete(state, level, { positions: level.guide[0].length, firstTries: 0 }), null)
    if (i % 4 === 3 && route[i+1]) {
      const locked = route[i+1]
      assert.equal(complete(state, locked, { positions: locked.positions, firstTries: 0 }), null)
    }
    state = restore(JSON.parse(JSON.stringify(complete(state, level, result).progress)))
    assert.deepEqual(complete(state, level, result).progress, state)
    assert.equal(Object.keys(state.best).length, i + 1)
  }
  assert.equal(state.next, null)
  assert.deepEqual(state.records, { stars: [], badges: [] })
})

// STT-5: Skill Keys replace new stars and badges; past awards stay in Records and old credit needs certainty.
test('a version 1 save keeps its finishes and awards under Records and gains only certain credit', () => {
  const v1 = {
    version: 1, next: 'lane-runner', badges: [1, 2, 3],
    best: Object.fromEntries(route.slice(0, 12).map(level => [level.id, level.positions - 1])),
  }
  // One miss in each game: 7/8 stays under the 90 percent star; every longer game earned one.
  v1.stars = route.slice(1, 12).map(level => level.id)
  const state = restore(structuredClone(v1))
  assert.deepEqual(state.best, v1.best)
  assert.equal(state.next, 'lane-runner')
  assert.deepEqual(state.records, { stars: v1.stars, badges: [1, 2, 3] })
  assert.deepEqual(state.skills.fj, ['balloon-bop', 'obby-climb'])
  // Garden Grow at 20/21 could have missed the space in pea pod or the s in sun, so Spaces stays open.
  assert.ok(!state.skills.spaces?.includes('garden-grow'))
  assert.ok(state.skills.words.includes('garden-grow'))
  assert.deepEqual(restore(structuredClone(state)), state)
  const next = complete(state, route[12], { positions: route[12].positions, firstTries: route[12].positions })
  assert.deepEqual(next.progress.records, state.records)
  for (const bad of [{ ...v1, stars: ['balloon-bop'] }, { ...v1, badges: [1, 3] }, { ...v1, next: 'ink-turf' },
    { ...v1, best: { ...v1.best, 'lane-runner': 26 } }, { ...v1, version: 3 }, { ...state, records: { stars: ['ink-turf'], badges: [] } },
    { ...state, skills: { fj: ['balloon-bop', 'balloon-bop'] } }, { ...state, skills: { capitals: ['balloon-bop'] } },
    { ...state, skills: { fj: ['balloon-bop', 'obby-climb', 'stage-beat'] } }]) {
    assert.throws(() => restore(structuredClone(bad)))
  }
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
