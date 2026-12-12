import { chapters, chapterOf, route } from './route.ts'
import type { Level, LevelId } from './route.ts'
import { privateRecord } from '../private-record.ts'

export type Finish = { positions: number; firstTries: number }
export type Progress = {
  version: 1
  best: Partial<Record<LevelId, number>>
  next: LevelId | null
  stars: LevelId[]
  badges: number[]
}

export function validFinish(level: Level, result: Finish) {
  return result?.positions === level.positions && Number.isInteger(result.firstTries) &&
    result.firstTries >= 0 && result.firstTries <= result.positions
}

// The contiguous prefix is the route. Derive awards and resume together, never from a run count.
function summarize(best: Progress['best']): Progress {
  const next = route.find(level => best[level.id] === undefined)?.id ?? null
  const starred = route.filter(level => (best[level.id] ?? 0) * 10 >= level.positions * 9)
  const badges = chapters.flatMap((_, i) => starred.filter(level => chapterOf(level) === i).length >= 2 ? [i + 1] : [])
  return { version: 1, best, next, stars: starred.map(level => level.id), badges }
}

export function restore(raw: unknown): Progress {
  if (raw === undefined) return summarize({})
  const saved = raw as Progress
  if (saved?.version !== 1 || !saved.best || typeof saved.best !== 'object' || Array.isArray(saved.best)) throw Error('Unknown journey')
  const count = Object.keys(saved.best).length
  if (count > route.length || !route.slice(0, count).every(level =>
    validFinish(level, { positions: level.positions, firstTries: saved.best[level.id]! }))) throw Error('Invalid finishes')
  const progress = summarize(saved.best)
  if (saved.next !== progress.next || JSON.stringify(saved.stars) !== JSON.stringify(progress.stars) ||
      JSON.stringify(saved.badges) !== JSON.stringify(progress.badges)) throw Error('Inconsistent awards')
  return progress
}

export function complete(progress: Progress, level: Level, result: Finish) {
  const best = progress.best[level.id]
  if (!validFinish(level, result) || (best === undefined && progress.next !== level.id)) return progress
  return summarize({ ...progress.best, [level.id]: Math.max(best ?? 0, result.firstTries) })
}

export function session() {
  let progress = restore(undefined)
  let local = true
  async function update(level?: Level, finish?: Finish) {
    if (local) {
      try {
        progress = await privateRecord<Progress, Progress>('journey', raw => {
          const latest = restore(raw)
          if (!level || !finish) return { result: latest }
          const state = complete(latest, level, finish)
          if (state === latest) throw Error('Journey changed')
          return { state, result: state }
        })
        return progress
      } catch {
        // Retain the last known progress in this tab; never overwrite an unreadable save.
        local = false
      }
    }
    if (level && finish) progress = complete(progress, level, finish)
    return progress
  }
  return { update, get saved() { return local } }
}

export function positionScore() {
  let positions = 0, firstTries = 0, misses = 0
  return {
    attempt(correct: boolean) {
      if (!correct) return ++misses === 2
      if (!misses) firstTries++
      positions++
      misses = 0
      return false
    },
    result: () => ({ positions, firstTries }),
  }
}
