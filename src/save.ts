import { privateRecord } from './private-record'
import type { RunSummaryV1 } from './run'
import { advance, empty, InvalidProgress, migrate } from './progress'
import type { Progress, ProgressRules } from './progress'

type State = { progress: Progress; pending: string[] }
const capacity = 32

export function saves(rules: ProgressRules) {
  function change<T>(apply: (state: State) => { result: T; changed?: boolean }, backup = false) {
    return privateRecord<State, T>('current', raw => {
      let migrated = false
      let state: State = { progress: empty(rules), pending: [] }
      if (raw !== undefined) {
        if (!raw || typeof raw !== 'object' || !('progress' in raw) || !('pending' in raw) ||
            !Array.isArray(raw.pending) || raw.pending.length > capacity ||
            !raw.pending.every(id => typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id)) ||
            new Set(raw.pending).size !== raw.pending.length) throw new InvalidProgress()
        const progress = migrate(raw.progress, rules)
        // A stale tab cannot apply a run under another rule revision.
        const sameRules = (raw.progress as Progress).rulesVersion === rules.rulesVersion
        migrated = !sameRules || (raw.progress as Progress).version !== 2
        state = { progress, pending: sameRules ? raw.pending : [] }
      }
      const { result, changed } = apply(state)
      return { state: !backup && (changed || migrated) ? state : undefined, result }
    }, backup ? 'readonly' : 'readwrite')
  }

  function replace(progress: Progress) {
    return privateRecord<State, Progress>('current', () => ({ state: { progress, pending: [] }, result: progress }))
  }

  return {
    load: () => change(state => ({ result: state.progress })),
    backup: () => change(state => ({ result: state.progress }), true),
    begin: () => change(state => {
      const id = crypto.randomUUID()
      state.pending = [...state.pending, id].slice(-capacity)
      return { result: id, changed: true }
    }),
    complete: (run: RunSummaryV1) => change(state => {
      const index = state.pending.indexOf(run.localRunId)
      if (index < 0) return { result: { progress: state.progress, earned: [], applied: false } }
      const result = advance(state.progress, run, rules)
      state.pending.splice(index, 1)
      state.progress = result.progress
      return { result: { ...result, applied: true }, changed: true }
    }),
    reset: () => replace(empty(rules)),
    async restore(file: File) {
      if (file.size > 64 * 1024) throw new InvalidProgress()
      let data: unknown
      try {
        data = JSON.parse(await file.text())
      } catch {
        throw new InvalidProgress()
      }
      return replace(migrate(data, rules))
    },
  }
}
