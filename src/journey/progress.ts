import { chapters, chapterOf, route } from './route.ts'
import type { Level, LevelId } from './route.ts'
import { privateRecord } from '../private-record.ts'
import { eligible, evaluate, guaranteed, skillIds } from './skills.ts'
import type { Mark, SkillId, Skills } from './skills.ts'

export type Finish = { positions: number; firstTries: number; marks?: readonly Mark[] }
type Best = Partial<Record<LevelId, number>>
type ProgressV1 = { version: 1; best: Best; next: LevelId | null; stars: LevelId[]; badges: number[] }
export type Progress = {
  version: 2
  best: Best
  next: LevelId | null
  // Up to two distinct finished games per skill, in the order they first showed it.
  skills: Skills
  // Stars and chapter badges earned before Skill Keys, kept as they were and never extended.
  records: { stars: LevelId[]; badges: number[] }
}
export type Outcome = { progress: Progress; earned: SkillId[]; advanced: SkillId[] }

export function validFinish(level: Level, result: Finish) {
  return result?.positions === level.positions && Number.isInteger(result.firstTries) &&
    result.firstTries >= 0 && result.firstTries <= result.positions
}

const nextOf = (best: Best) => route.find(level => best[level.id] === undefined)?.id ?? null
const levelOf = (id: string) => route.find(level => level.id === id)
export const skillCount = (progress: Progress) => skillIds.filter(id => progress.skills[id]?.length === 2).length

function validBest(best: unknown): Best {
  if (!best || typeof best !== 'object' || Array.isArray(best)) throw Error('Unknown journey')
  const saved = best as Best
  const count = Object.keys(saved).length
  // The contiguous prefix is the route. Derive resume from it, never from a run count.
  if (count > route.length || !route.slice(0, count).every(level =>
    validFinish(level, { positions: level.positions, firstTries: saved[level.id]! }))) throw Error('Invalid finishes')
  return { ...saved }
}

function restoreV1(saved: ProgressV1) {
  const best = validBest(saved.best)
  const starred = route.filter(level => (best[level.id] ?? -1) * 10 >= level.positions * 9)
  const badges = chapters.flatMap((_, i) => starred.filter(level => chapterOf(level) === i).length >= 2 ? [i + 1] : [])
  if (saved.next !== nextOf(best) || JSON.stringify(saved.stars) !== JSON.stringify(starred.map(level => level.id)) ||
      JSON.stringify(saved.badges) !== JSON.stringify(badges)) throw Error('Inconsistent awards')
  return { best, stars: starred.map(level => level.id), badges }
}

// Version 1 kept only best first-try counts. Credit a skill only where that count rules out every miss
// placement that could have broken it, and only up to two games in route order.
function migrate(saved: ProgressV1): Progress {
  const { best, stars, badges } = restoreV1(saved)
  const skills: Skills = {}
  for (const level of route) {
    if (best[level.id] === undefined) continue
    for (const id of guaranteed(level, best[level.id]!)) {
      const list = skills[id] ??= []
      if (list.length < 2) list.push(level.id)
    }
  }
  return { version: 2, best, next: nextOf(best), skills, records: { stars, badges } }
}

function validSkills(raw: unknown, best: Best): Skills {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid skills')
  const skills: Skills = {}
  for (const [id, games] of Object.entries(raw)) {
    if (!skillIds.includes(id as SkillId) || !Array.isArray(games) || games.length > 2 ||
        new Set(games).size !== games.length) throw Error('Invalid skills')
    for (const game of games) {
      const level = levelOf(game)
      if (!level || best[level.id] === undefined || !eligible(level).includes(id as SkillId)) throw Error('Invalid skills')
    }
    skills[id as SkillId] = [...games]
  }
  return skills
}

function validRecords(raw: unknown, best: Best) {
  const records = raw as Progress['records']
  if (!records || !Array.isArray(records.stars) || !Array.isArray(records.badges)) throw Error('Invalid records')
  const stars = records.stars.filter(id => levelOf(id) && best[id] !== undefined)
  const badges = records.badges.filter(n => Number.isInteger(n) && n >= 1 && n <= chapters.length)
  if (stars.length !== records.stars.length || new Set(stars).size !== stars.length ||
      badges.length !== records.badges.length || new Set(badges).size !== badges.length) throw Error('Invalid records')
  return { stars: [...stars], badges: [...badges] }
}

export function restore(raw: unknown): Progress {
  if (raw === undefined) return { version: 2, best: {}, next: route[0]!.id, skills: {}, records: { stars: [], badges: [] } }
  const saved = raw as { version?: unknown }
  if (saved?.version === 1) return migrate(saved as ProgressV1)
  if (saved?.version !== 2) throw Error('Unknown journey')
  const v2 = saved as Progress
  const best = validBest(v2.best)
  if (v2.next !== nextOf(best)) throw Error('Inconsistent journey')
  return { version: 2, best, next: v2.next, skills: validSkills(v2.skills, best), records: validRecords(v2.records, best) }
}

// Credit needs a full default round whose per-position trace matches the reported finish.
function credit(level: Level, result: Finish) {
  const marks = result.marks
  if (!marks || marks.length !== result.positions ||
      marks.filter(item => item.first).length !== result.firstTries) return []
  return evaluate(level, marks)
}

export function complete(progress: Progress, level: Level, result: Finish): Outcome | null {
  const best = progress.best[level.id]
  if (!validFinish(level, result) || (best === undefined && progress.next !== level.id)) return null
  const scores = { ...progress.best, [level.id]: Math.max(best ?? 0, result.firstTries) }
  const skills: Skills = Object.fromEntries(Object.entries(progress.skills).map(([id, games]) => [id, [...games]]))
  const earned: SkillId[] = [], advanced: SkillId[] = []
  for (const id of credit(level, result)) {
    const games = skills[id] ??= []
    if (games.includes(level.id) || games.length >= 2) continue
    games.push(level.id)
    ;(games.length === 2 ? earned : advanced).push(id)
  }
  return {
    progress: { version: 2, best: scores, next: nextOf(scores), skills, records: progress.records },
    earned, advanced,
  }
}

export function session() {
  let progress = restore(undefined)
  let local = true
  async function update(level?: Level, finish?: Finish): Promise<Outcome> {
    if (local) {
      try {
        // Rereading inside the transaction merges another tab's credit before adding this round's.
        const outcome = await privateRecord<Progress, Outcome>('journey', raw => {
          const latest = restore(raw)
          const change = level && finish ? complete(latest, level, finish) : null
          // Persist a version 1 migration once; otherwise a read changes nothing.
          if (!change) return { state: (raw as { version?: number } | undefined)?.version === 1 ? latest : undefined,
            result: { progress: latest, earned: [], advanced: [] } }
          return { state: change.progress, result: change }
        })
        progress = outcome.progress
        return outcome
      } catch {
        // Retain the last known progress in this tab; never overwrite an unreadable save.
        local = false
      }
    }
    const change = level && finish ? complete(progress, level, finish) : null
    if (change) progress = change.progress
    return change ?? { progress, earned: [], advanced: [] }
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
