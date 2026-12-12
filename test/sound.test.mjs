import assert from 'node:assert/strict'
import test from 'node:test'
import { route } from '../src/journey/route.ts'
import { acts } from '../src/microgame-rush/art.ts'
import { controls, finish, scenes } from '../src/sound/cues.ts'
import { Gate } from '../src/sound/gate.ts'
import { rate, render } from '../src/sound/score.ts'

const owners = Object.keys(scenes).map(id => id.split(':')[0])

// Approved soundbook: each game gets its own sound; Beat Jump and Rhythm Duel keep their existing voices.
test('every game but the two music games has its own action and payoff cues', () => {
  for (const level of route) {
    const own = Object.keys(scenes).filter(id => id.split(':')[0] === level.id)
    if (level.id === 'beat-jump' || level.id === 'rhythm-duel') assert.deepEqual(own, [], level.id)
    else assert.ok(own.length, level.id)
  }
  assert.ok(owners.every(id => route.some(level => level.id === id)))
  const actions = Object.values(scenes).map(pair => pair.action)
  assert.equal(new Set(actions).size, actions.length)
})

// Approved soundbook: Four Elements varies by material, and each Microgame Rush punchline matches its verb.
test('Four Elements has one material per element and Microgame Rush one punchline per verb', () => {
  const variants = game => Object.keys(scenes).filter(id => id.startsWith(`${game}:`)).map(id => id.split(':')[1]).sort()
  assert.deepEqual(variants('four-elements'), ['air', 'earth', 'fire', 'water'])
  assert.deepEqual(variants('microgame-rush'), acts.map(([verb]) => verb).sort())
})

// Approved soundbook: cues are synthesized locally at the score's own lengths and levels.
test('cues render at their scored length within the soundbook level bounds', () => {
  // Balloon Bop's payoff: a 150 ms rubber stretch, then a 90 ms pop starting at 95 ms.
  assert.equal(render(scenes['balloon-bop'].payoff).length, Math.ceil(185 * rate / 1000) + 1)
  // The map selection tap is one 80 ms wooden knock.
  assert.equal(render(controls.select).length, Math.ceil(80 * rate / 1000) + 1)
  const scores = [...Object.values(scenes).flatMap(pair => [pair.action, pair.payoff]), ...Object.values(controls),
    ...finish(true, true).map(cue => cue.score), ...finish(false, false).map(cue => cue.score)]
  for (const score of scores) {
    const peak = render(score).reduce((top, sample) => Math.max(top, Math.abs(sample)), 0)
    assert.ok(peak > .02 && peak < .92, `${score}: ${peak}`)
  }
  assert.throws(() => render('0 kazoo 440 440 100 20'))
})

// Approved playback contract: lift 300, emblem 481, confetti 580, ribbon 1,050; a key adds 1,500; reduced motion one note.
// Reduced motion shows the result at once, so its note waits for the lift moment instead of covering the scene's payoff.
test('the medal sequence follows the finish animation and pings only for an earned key', () => {
  assert.deepEqual(finish(true, true).map(cue => cue.at), [300, 481, 580, 1050, 1500])
  assert.deepEqual(finish(false, true).map(cue => cue.at), [300, 481, 580, 1050])
  assert.equal(finish(true, false).length, 1)
  assert.equal(finish(true, false)[0].at, 300)
  assert.deepEqual(finish(true, false), finish(false, false))
})

// Approved playback contract: never two sounds for one key, thin fast transients, keep the payoff.
test('a payoff replaces its key action, fast actions thin out and payoffs always play', () => {
  const gate = new Gate()
  gate.hit('tap')
  assert.deepEqual(gate.take(0), { kind: 'action', id: 'tap' })
  gate.hit('tap')
  assert.equal(gate.take(40), undefined)
  gate.payoff('done')
  gate.hit('tap')
  assert.deepEqual(gate.take(50), { kind: 'payoff', id: 'done' })
  gate.hit('tap')
  assert.equal(gate.take(90), undefined)
  gate.hit('tap')
  assert.deepEqual(gate.take(120), { kind: 'action', id: 'tap' })
  gate.payoff('done')
  assert.deepEqual(gate.take(125), { kind: 'payoff', id: 'done' })
  assert.equal(gate.take(400), undefined)
})
