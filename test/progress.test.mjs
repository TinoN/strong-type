import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, empty, goalStatus, InvalidProgress, migrate } from '../src/progress.ts'

// Local input check: “rain” versus “rail”, three positional matches.
const run = {
  version: 1, localRunId: '7a74df40-aa94-4219-b812-cc33032be893', exerciseId: 'local-input',
  rulesVersion: 'diagnostic-1', entered: 4, matching: 3, elapsedMs: 848,
}
const rules = {
  rulesVersion: run.rulesVersion, previousVersions: [], retiredIds: ['check-0'],
  goal: { metric: 'matching', target: 3 },
  achievements: [{ id: 'check-1', metric: 'entered', target: 4 }],
}

test('private progress: evaluate configured counters at the threshold and preserve earned IDs', () => {
  const { progress, earned } = advance(empty(rules), run, rules)
  const expected = { version: 2, rulesVersion: 'diagnostic-1', runs: 1, entered: 4, matching: 3, unlocked: ['check-1'] }
  assert.deepEqual(progress, expected)
  assert.deepEqual(earned, ['check-1'])
  assert.deepEqual(goalStatus(progress, rules), { metric: 'matching', value: 3, target: 3, reached: true })
  const newer = { ...rules, rulesVersion: 'diagnostic-2', previousVersions: [rules.rulesVersion],
    achievements: [], retiredIds: ['check-1'] }
  assert.deepEqual(migrate(progress, newer), { ...expected, rulesVersion: 'diagnostic-2' })
  assert.throws(() => advance(progress, run, newer), InvalidProgress)
})

test('progress-only transfer rejects extra run data, duplicate awards and impossible totals', () => {
  const { progress } = advance(empty(rules), run, rules)
  for (const extra of [{ localRunId: run.localRunId }, { unlocked: ['check-1', 'check-1'] },
    { matching: 5 }, { entered: -1 }, { runs: 0 }, { version: 3 }, { rulesVersion: 'unknown' }]) {
    assert.throws(() => migrate({ ...progress, ...extra }, rules), InvalidProgress)
  }
})
