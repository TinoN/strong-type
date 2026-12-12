import type { RunSummaryV1 } from './run'

type Counters = { runs: number; entered: number; matching: number }
type Threshold = { metric: keyof Counters; target: number }
export interface ProgressRules {
  rulesVersion: string
  previousVersions: readonly string[]
  goal: Threshold
  achievements: readonly (Threshold & { id: string })[]
  retiredIds: readonly string[]
}
export interface Progress extends Counters {
  version: 2
  rulesVersion: string
  unlocked: string[]
}

export class InvalidProgress extends Error {}

function requireValid(condition: unknown): asserts condition {
  if (!condition) throw new InvalidProgress()
}

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function empty(rules: ProgressRules): Progress {
  return { version: 2, rulesVersion: rules.rulesVersion, runs: 0, entered: 0, matching: 0, unlocked: [] }
}

// Rule revisions listed here by the caller share counter semantics. Never
// reinterpret totals from an unknown revision or drop retired awards.
export function migrate(value: unknown, rules: ProgressRules): Progress {
  requireValid(value && typeof value === 'object' && !Array.isArray(value))
  const record = value as Record<string, unknown>
  const { version, rulesVersion, runs, entered, matching } = record
  requireValid(version === 1 || version === 2)
  const awardKey = version === 1 ? 'achievements' : 'unlocked'
  const unlocked = record[awardKey]
  const fields = ['version', 'rulesVersion', 'runs', 'entered', 'matching', awardKey]
  requireValid(Object.keys(record).length === fields.length && fields.every(key => Object.hasOwn(record, key)))
  requireValid(typeof rulesVersion === 'string' && [rules.rulesVersion, ...rules.previousVersions].includes(rulesVersion))
  requireValid(count(runs) && count(entered) && count(matching) && matching <= entered && runs <= entered)
  const allowed = new Set([...rules.retiredIds, ...rules.achievements.map(rule => rule.id)])
  requireValid(Array.isArray(unlocked) && unlocked.length <= allowed.size &&
    unlocked.every(id => allowed.has(id)) && new Set(unlocked).size === unlocked.length)
  requireValid(runs > 0 || (entered === 0 && unlocked.length === 0))
  return { version: 2, rulesVersion: rules.rulesVersion, runs, entered, matching, unlocked: [...unlocked] }
}

export function advance(progress: Progress, run: RunSummaryV1, rules: ProgressRules) {
  requireValid(run.version === 1 && run.rulesVersion === rules.rulesVersion &&
    count(run.entered) && run.entered > 0 && count(run.matching) && run.matching <= run.entered && count(run.elapsedMs))
  const next = migrate({ ...progress, runs: progress.runs + 1,
    entered: progress.entered + run.entered, matching: progress.matching + run.matching }, rules)
  const earned: string[] = []
  for (const { id, metric, target } of rules.achievements) {
    if (next[metric] >= target && !next.unlocked.includes(id)) {
      next.unlocked.push(id)
      earned.push(id)
    }
  }
  return { progress: next, earned }
}

export function goalStatus(progress: Progress, rules: ProgressRules) {
  const { metric, target } = rules.goal
  const value = progress[metric]
  return { metric, value, target, reached: value >= target }
}
