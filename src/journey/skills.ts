import { route } from './route.ts'
import type { Level, LevelId } from './route.ts'
import { isGerman } from '../keyboard.ts'

// One accepted position of a full round, in the order it was typed.
export type Mark = { target: string; first: boolean }

export const skills = [
  { id: 'fj', name: 'F & J', rule: 'Type fj or jf.', goal: 'Type f then j without a correction.' },
  { id: 'home', name: 'Home row', rule: 'Type six different home-row keys in a row. Semicolon counts.', goal: 'Type six different home-row keys in a row without a correction.' },
  { id: 'rows', name: 'Row changes', rule: 'Type two adjacent letters, one on the home row and one above or below it.', goal: 'Reach from the home row to the next letter without a correction.' },
  { id: 'double', name: 'Double letters', rule: 'Type the same letter twice in a row, lifting between taps.', goal: 'Lift and tap a double letter without a correction.' },
  { id: 'words', name: 'Whole words', rule: 'Type a whole word of four or more letters. Only real word prompts count.', goal: 'Type one whole word of four or more letters without a correction.' },
  { id: 'three', name: 'Three rows', rule: 'Type five consecutive letters that use all three letter rows.', goal: 'Type five letters across all three rows without a correction.' },
  { id: 'numbers', name: 'Numbers', rule: 'Get two digit positions right on the first try anywhere in the round.', goal: 'Get two digits right on the first try.' },
  { id: 'spaces', name: 'Spaces', rule: 'Type a letter, Space and the next letter together.', goal: 'Join two words with Space without a correction.' },
  { id: 'punctuation', name: 'Punctuation', rule: 'Type two marks from . , ! ? anywhere in the round.', goal: 'Get two punctuation marks right on the first try.' },
  { id: 'capitals', name: 'Capitals', rule: 'Get two capital-letter targets right on the first try anywhere in the round.', goal: 'Get two capital letters right on the first try.' },
  { id: 'long', name: 'Long lines', rule: 'Type a full prompt of at least 15 characters, including spaces and a final period, question mark or exclamation point.', goal: 'Type one whole long line without a correction.' },
  { id: 'mixed', name: 'Mixed typing', rule: 'In one prompt, get at least one capital, one digit and the final sentence mark right.', goal: 'In one line, get a capital, a digit and the final mark right on the first try.' },
] as const
export type SkillId = typeof skills[number]['id']
export const skillIds: readonly SkillId[] = skills.map(skill => skill.id)

// Row membership per layout. QWERTZ moves z to the top row and y to the bottom row and adds
// the umlauts ö ä to the home row, so the row lookup has to follow the active layout.
const german = isGerman()
const top = german ? 'qwertzuiopü' : 'qwertyuiop'
const home = german ? 'asdfghjklöä' : 'asdfghjkl'
const bottom = german ? 'yxcvbnm' : 'zxcvbnm'
const homeKeys = home
const row = (c: string) => [top, home, bottom].findIndex(letters => letters.includes(c.toLowerCase()))
const letter = (c: string | undefined) => !!c && /^[a-zäöüß]$/i.test(c)
const capital = (c: string) => /^[A-Z]$/.test(c)
const digit = (c: string) => /^[0-9]$/.test(c)
const mark = (c: string | undefined) => !!c && '.?!'.includes(c)

// Invented spells and critter names are prompts, not words; letter drills such as vbnm never count.
const words = new Set(`seed mint moss root leaf pear rain tuna puffer snapper bass pour dash pack with five dozen
  square glass jars streak soar ring bell dawn moon shine milk pies kelp fries salt slurp chomp pluck pump hatch
  kart fast past gate catch wind train rooftops glow your power team`.split(/\s+/))

type Span = [start: number, end: number]
// Spans are inclusive position ranges inside one prompt; a pattern never joins separate prompts.
function windows(prompt: string): Partial<Record<SkillId, Span[]>> {
  const found: Partial<Record<SkillId, Span[]>> = {}
  const add = (id: SkillId, start: number, end: number) => (found[id] ??= []).push([start, end])
  for (let i = 0; i < prompt.length; i++) {
    const [a, b, c] = [prompt[i]!, prompt[i + 1], prompt[i + 2]]
    if (b && (a + b === 'fj' || a + b === 'jf')) add('fj', i, i + 1)
    const six = prompt.slice(i, i + 6)
    if (six.length === 6 && [...six].every(key => homeKeys.includes(key)) && new Set(six).size === 6) add('home', i, i + 5)
    if (letter(a) && letter(b)) {
      const rows = [row(a), row(b!)]
      if (rows.includes(1) && rows.some(r => r === 0 || r === 2)) add('rows', i, i + 1)
      if (a === b) add('double', i, i + 1)
    }
    const five = prompt.slice(i, i + 5)
    if (five.length === 5 && [...five].every(letter) && new Set([...five].map(row)).size === 3) add('three', i, i + 4)
    if (letter(a) && b === ' ' && letter(c)) add('spaces', i, i + 2)
  }
  for (const word of prompt.matchAll(/[a-z]+/gi)) {
    if (word[0].length >= 4 && words.has(word[0].toLowerCase())) add('words', word.index, word.index + word[0].length - 1)
  }
  if (prompt.length >= 15 && mark(prompt.at(-1))) add('long', 0, prompt.length - 1)
  return found
}

const counted: [SkillId, (c: string) => boolean][] = [
  ['numbers', digit], ['punctuation', c => '.,!?'.includes(c)], ['capitals', capital],
]
const mixes = (prompt: string) => [...prompt].some(capital) && [...prompt].some(digit) && mark(prompt.at(-1))

// Which skills one full, first-try-annotated round shows, by authored prompt.
export function qualifying(level: Level, flags: boolean[][]): SkillId[] {
  const shown = new Set<SkillId>()
  const counts: Partial<Record<SkillId, number>> = {}
  level.prompts.forEach((prompt, p) => {
    const first = flags[p]!
    for (const [id, spans] of Object.entries(windows(prompt)) as [SkillId, Span[]][]) {
      if (spans.some(([start, end]) => first.slice(start, end + 1).every(Boolean))) shown.add(id)
    }
    for (const [id, test] of counted) {
      counts[id] = (counts[id] ?? 0) + [...prompt].filter((c, i) => test(c) && first[i]).length
    }
    if (mixes(prompt) && first.at(-1) && [...prompt].some((c, i) => capital(c) && first[i]) &&
        [...prompt].some((c, i) => digit(c) && first[i])) shown.add('mixed')
  })
  for (const [id] of counted) if (counts[id]! >= 2) shown.add(id)
  return skillIds.filter(id => shown.has(id))
}

export const eligible = (level: Level) => qualifying(level, level.prompts.map(prompt => [...prompt].map(() => true)))
export const opportunities = (id: SkillId) => route.filter(level => eligible(level).includes(id))

// Games can present prompts in another order. Every way the typed targets split into authored
// prompts must show a skill before it counts; an unmatched trace earns nothing.
export function evaluate(level: Level, marks: readonly Mark[]): SkillId[] {
  const placements: boolean[][][] = []
  const flags: boolean[][] = level.prompts.map(() => [])
  const used = level.prompts.map(() => false)
  function place(at: number) {
    if (placements.length > 64) return
    if (at === marks.length) {
      if (used.every(Boolean)) placements.push(flags.map(list => [...list]))
      return
    }
    level.prompts.forEach((prompt, p) => {
      if (used[p] || [...prompt].some((c, i) => marks[at + i]?.target !== c)) return
      used[p] = true
      flags[p] = marks.slice(at, at + prompt.length).map(item => item.first)
      place(at + prompt.length)
      used[p] = false
    })
  }
  place(0)
  if (!placements.length || placements.length > 64) return []
  const sets = placements.map(placement => qualifying(level, placement))
  return skillIds.filter(id => sets.every(set => set.includes(id)))
}

// Fewest missed positions that can leave no qualifying pattern. Interval stabbing by earliest end is exact.
export function minimumBreak(level: Level, id: SkillId) {
  const counter = counted.find(([skill]) => skill === id)
  if (counter) {
    const total = level.prompts.join('').split('').filter(counter[1]).length
    return total >= 2 ? total - 1 : 0
  }
  if (id === 'mixed') return level.prompts.filter(mixes).length
  let offset = 0
  const spans: Span[] = []
  for (const prompt of level.prompts) {
    for (const [start, end] of windows(prompt)[id] ?? []) spans.push([start + offset, end + offset])
    offset += prompt.length
  }
  spans.sort((a, b) => a[1] - b[1])
  let stabs = 0, last = -1
  for (const [start, end] of spans) if (start > last) { stabs++; last = end }
  return stabs
}

// A saved best only counts missed positions, so credit a skill only when no placement of them could break it.
export const guaranteed = (level: Level, firstTries: number) =>
  skillIds.filter(id => minimumBreak(level, id) > level.positions - firstTries)

export type Skills = Partial<Record<SkillId, LevelId[]>>

export function goalFor(saved: Skills, level: Level) {
  const open = eligible(level).filter(id => !saved[id]?.includes(level.id) && (saved[id]?.length ?? 0) < 2)
  const id = open.find(skill => saved[skill]?.length === 1) ?? open[0]
  return id && skills.find(skill => skill.id === id)!
}

// The next eligible game that can still add this skill, without skipping past a locked one.
export function nextOpportunity(saved: Skills, id: SkillId, open: (level: Level) => boolean, after?: Level) {
  const candidates = opportunities(id).filter(level => !saved[id]?.includes(level.id))
  const later = after ? candidates.filter(level => route.indexOf(level) > route.indexOf(after)) : candidates
  const pool = later.length ? later : candidates
  return { level: pool.find(open) ?? pool[0], open: !!pool.find(open) }
}

export function example(id: SkillId) {
  const level = opportunities(id)[0]!
  const prompt = level.prompts.find(text => windows(text)[id]?.length) ?? level.prompts.find(text =>
    qualifying({ ...level, prompts: [text] } as Level, [[...text].map(() => true)]).includes(id)) ?? level.prompts.join(' ')
  const span = windows(prompt)[id]?.[0]
  if (!span || id === 'long') return { level, text: prompt }
  // Show whole words around a letter pattern so the example reads as authored text.
  const [start, end] = ['three', 'spaces'].includes(id)
    ? [prompt.lastIndexOf(' ', span[0] - 1) + 1, (prompt.indexOf(' ', span[1] + 1) + 1 || prompt.length + 1) - 1]
    : [span[0], span[1] + 1]
  return { level, text: prompt.slice(start, end) }
}
