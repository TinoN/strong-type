import type { ExerciseV1, RulesV1 } from './run'

// Fixed integration fixture, not the game's content or balancing policy.
export const referenceText = 'blue river'
export const exercise: ExerciseV1 = {
  version: 1, exerciseId: 'river-1', unitCount: Array.from(referenceText).length,
}
export const lifetime = 120_000
export const rankingRules: RulesV1 = {
  version: 1, rulesVersion: 'position-1',
  accepts({ unitCount }, { entered, matching, elapsedMs }) {
    return entered === unitCount && Number.isSafeInteger(matching) && matching >= 0 &&
      matching <= entered && Number.isSafeInteger(elapsedMs) && elapsedMs >= 0 && elapsedMs < lifetime
  },
  scoring: {
    version: 1,
    score: ({ unitCount }, { matching }) => Math.floor(100 * matching / unitCount),
  },
}

export const boardId = `${exercise.exerciseId}:${rankingRules.rulesVersion}`
export function validReceipt(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
}
