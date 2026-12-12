import assert from 'node:assert/strict'
import test from 'node:test'
import { route } from '../src/journey/route.ts'
import { complete, restore, skillCount } from '../src/journey/progress.ts'
import { eligible, evaluate, guaranteed, opportunities, skillIds } from '../src/journey/skills.ts'

const level = id => route.find(item => item.id === id)
// A full round typed in authored order, with a miss before each listed position.
const marks = (game, missed = []) => [...game.prompts.join('')].map((target, i) => ({ target, first: !missed.includes(i) }))
const finish = (game, missed = []) => ({ positions: game.positions, firstTries: game.positions - missed.length, marks: marks(game, missed) })

// STT-5's table: the first two games that can show each key, and how many games can.
test('the twelve Skill Keys open in the games and counts the accepted table names', () => {
  const table = {
    fj: ['balloon-bop', 'obby-climb', 7], home: ['tile-drop', 'stage-beat', 3], rows: ['block-miner', 'ninja-signs', 16],
    double: ['balloon-bop', 'rhythm-duel', 10], words: ['garden-grow', 'critter-catch', 14],
    three: ['fishing-pier', 'lane-runner', 7], numbers: ['four-elements', 'crew-tasks', 4],
    spaces: ['garden-grow', 'ink-turf', 9], punctuation: ['ring-rush', 'spell-duel', 7],
    capitals: ['dungeon-rooms', 'order-up', 3], long: ['order-up', 'kart-dash', 4], mixed: ['order-up', 'beam-clash', 2],
  }
  assert.deepEqual([...skillIds], Object.keys(table))
  for (const [id, [a, b, count]] of Object.entries(table)) {
    const games = opportunities(id).map(game => game.id)
    assert.deepEqual([games[0], games[1], games.length], [a, b, count], id)
  }
  for (const game of route) assert.ok(eligible(game).length > 0, game.id)
})

// STT-5's Garden Grow example: both rounds score 20/21, but only joining pea pod cleanly shows Spaces.
test('Garden Grow credits Spaces for a clean pea pod, not for a corrected space', () => {
  const garden = level('garden-grow')
  const space = garden.prompts.join('').indexOf(' ')
  const corrected = evaluate(garden, marks(garden, [space]))
  const clean = evaluate(garden, marks(garden, [0]))
  assert.ok(!corrected.includes('spaces'))
  assert.ok(clean.includes('spaces'))
  assert.ok(corrected.includes('words') && clean.includes('words'))
})

// Fishing Pier serves its fish in mixed order; letter drills such as vbnm are not words.
test('reordered prompts still count and drills or mismatched traces earn nothing', () => {
  const pier = level('fishing-pier')
  const shuffled = ['snapper', 'ray', 'bass', 'tuna', 'puffer'].flatMap(word => [...word].map(target => ({ target, first: true })))
  assert.deepEqual(evaluate(pier, shuffled), eligible(pier))
  assert.ok(evaluate(pier, shuffled).includes('three'))
  assert.ok(!eligible(level('four-elements')).includes('three'))
  assert.deepEqual(evaluate(pier, shuffled.slice(1)), [])
  assert.deepEqual(evaluate(level('balloon-bop'), [...'fj'].map(target => ({ target, first: true }))), [])
})

// STT-5: a replay can fill missing credit below the best, never both halves, and same-game repeats add nothing.
test('a key needs two different games and repeats never duplicate or remove credit', () => {
  let state = restore()
  const play = (id, missed) => complete(state, level(id), finish(level(id), missed))
  let outcome = play('balloon-bop', [0, 1, 2, 3, 4, 5, 6, 7])
  assert.deepEqual([outcome.earned, outcome.advanced], [[], []])
  state = outcome.progress
  outcome = play('balloon-bop', [])
  assert.deepEqual([outcome.earned, outcome.advanced], [[], ['fj', 'double']])
  assert.equal(outcome.progress.best['balloon-bop'], 8)
  state = outcome.progress
  outcome = play('balloon-bop', [])
  assert.deepEqual([outcome.earned, outcome.advanced, outcome.progress.skills], [[], [], state.skills])
  state = outcome.progress
  outcome = play('obby-climb', [])
  assert.deepEqual(outcome.earned, ['fj'])
  assert.deepEqual(outcome.progress.skills.fj, ['balloon-bop', 'obby-climb'])
  assert.equal(skillCount(outcome.progress), 1)
  assert.equal(complete(state, level('obby-climb'), { positions: 12, firstTries: 12 }).earned.length, 0)
  assert.equal(complete(state, level('obby-climb'), { positions: 12, firstTries: 11, marks: marks(level('obby-climb')) }).earned.length, 0)
  assert.equal(complete(state, level('obby-climb'), { positions: 4, firstTries: 4, marks: marks(level('obby-climb')).slice(0, 4) }), null)
})

// STT-5: all-correct play reaches every key by the last game; all-corrected play still finishes with none.
test('perfect play earns twelve keys and corrected play finishes all 24 games with none', () => {
  let clean = restore(), corrected = restore()
  const keysAt = {}
  for (const [i, game] of route.entries()) {
    clean = complete(clean, game, finish(game)).progress
    corrected = complete(corrected, game, finish(game, [...Array(game.positions).keys()])).progress
    keysAt[i + 1] = skillCount(clean)
  }
  assert.equal(keysAt[2], 1)
  assert.equal(keysAt[16], 8)
  assert.equal(keysAt[24], 12)
  assert.equal(corrected.next, null)
  assert.deepEqual(corrected.skills, {})
})

// Formal verification, bounded check: migrated credit holds for every placement of the missed positions.
// Bound: every game, every placement of up to 2 misses, and up to 3 misses in games of at most 21 positions.
test('migration credits a skill only when every placement of the missed positions still shows it', () => {
  let cases = 0, expected = 0
  const choose = (n, k) => k === 0 ? 1 : choose(n - 1, k - 1) * n / k
  for (const game of route) {
    const n = game.positions
    const limit = n <= 21 ? 3 : 2
    for (let k = 0; k <= limit; k++) expected += choose(n, k)
    assert.deepEqual(guaranteed(game, n), eligible(game), game.id)
    const visit = (from, missed) => {
      const kept = guaranteed(game, n - missed.length)
      const shown = evaluate(game, marks(game, missed))
      for (const id of kept) assert.ok(shown.includes(id), `${game.id} ${id} misses ${missed}`)
      cases++
      if (missed.length < limit) for (let i = from; i < n; i++) visit(i + 1, [...missed, i])
    }
    visit(0, [])
  }
  assert.equal(cases, expected)
})

// Formal verification, bounded check: no sequence of finishes gives a skill more than two games,
// repeats a game, credits a game that cannot show it, or removes credit already saved.
test('every sequence of three finishes keeps at most two distinct valid games per skill and never shrinks', () => {
  const games = route.slice(0, 12)
  const outcomes = games.flatMap(game => [finish(game), finish(game, [...Array(game.positions).keys()]), finish(game, [1])])
  let start = restore()
  for (const game of games) start = complete(start, game, { positions: game.positions, firstTries: 0 }).progress
  const choices = games.flatMap((game, g) => outcomes.slice(g * 3, g * 3 + 3).map(result => [game, result]))
  let cases = 0
  const walk = (state, depth) => {
    if (depth === 3) return
    for (const [game, result] of choices) {
      const next = complete(state, game, result).progress
      for (const id of skillIds) {
        const before = state.skills[id] ?? [], after = next.skills[id] ?? []
        assert.ok(after.length <= 2 && new Set(after).size === after.length, id)
        assert.deepEqual(after.slice(0, before.length), before, id)
        for (const added of after) assert.ok(eligible(level(added)).includes(id), id)
      }
      assert.deepEqual(restore(structuredClone(next)), next)
      cases++
      walk(next, depth + 1)
    }
  }
  walk(start, 0)
  assert.equal(cases, choices.length + choices.length ** 2 + choices.length ** 3)
})
