export interface ExerciseV1 {
  readonly version: 1
  readonly exerciseId: string
  readonly unitCount: number
}

export interface TotalsV1 {
  readonly entered: number
  readonly matching: number
  readonly elapsedMs: number
}

export interface RunSummaryV1 extends TotalsV1 {
  readonly version: 1
  readonly localRunId: string
  readonly exerciseId: string
  readonly rulesVersion: string
}

export interface ScoringV1 {
  readonly version: 1
  score(exercise: ExerciseV1, totals: TotalsV1): number
}

export interface RulesV1 {
  readonly version: 1
  readonly rulesVersion: string
  readonly scoring: ScoringV1
  accepts(exercise: ExerciseV1, totals: TotalsV1): boolean
}
