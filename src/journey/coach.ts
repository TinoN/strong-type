import { mountDeck } from '../deck'
import { baseKey, needsShift, fingerFor, homeRow } from '../keyboard'
import type { Keys } from '../keyboard'
import { positionScore } from './progress.ts'
import { sound } from '../sound'
import { controls } from '../sound/cues'

const fingers = ['Left little', 'Left ring', 'Left middle', 'Left index', 'Left thumb',
  'Right thumb', 'Right index', 'Right middle', 'Right ring', 'Right little']
export const label = (key: string) => key === ' ' ? 'Space' : key

export function movement(key: string) {
  const base = baseKey(key)
  const finger = fingerFor(base)
  // A key outside the drawn zones (or an unknown character) has no finger to guide from.
  const start = finger < 0 ? null : homeRow()[finger]
  const shift = needsShift(key) ? `Hold ${finger < 5 ? 'right' : 'left'} Shift. ` : ''
  const move = base === ' ' ? 'Thumb → Space'
    : !start ? `Reach for ${base.toUpperCase()}.`
    : `${fingers[finger]} finger · ${start.toUpperCase() === base.toUpperCase() ? 'tap' : start.toUpperCase() + ' →'} ${base.toUpperCase()}`
  return `${shift}${move}. ${shift ? 'Release Shift.' : 'Lift after each tap.'}`
}

export function demonstrate(node: HTMLElement, key: string) {
  const finger = fingerFor(baseKey(key))
  const home = finger < 0 ? null : homeRow()[finger]
  const steps = [key === ' ' ? 'Rest your thumb' : home ? `Start on ${home.toUpperCase()}` : 'Rest your hands', movement(key), `Lift and try ${label(key)} again`]
  node.replaceChildren(...steps.map(text => {
    const step = document.createElement('span')
    step.textContent = text
    return step
  }))
}

type Lesson = { backdrop?: HTMLElement; onDone?: () => void; keys?: Keys }

export function practice(host: HTMLElement, groups: string[], exact: boolean, difficult = false, lesson: Lesson = {}) {
  const panel = document.createElement('div')
  panel.className = 'trail-lesson'
  const words = document.createElement('div')
  words.className = 'trail-words'
  if (lesson.backdrop) panel.append(lesson.backdrop)
  panel.append(words)
  let group = 0, cursor = 0, hits = 0, attempts = 0, streak = 0
  const score = positionScore()
  function show() {
    const text = groups[group]!
    const key = text[cursor]!
    const title = document.createElement('strong')
    title.textContent = difficult ? `Two first tries · ${score.result().firstTries} of 2` : `Warm-up ${group + 1} of ${groups.length}`
    const example = document.createElement('b')
    example.textContent = label(key)
    const cue = document.createElement('span')
    cue.textContent = movement(key)
    words.replaceChildren(title, example, cue)
    deck.show(text, cursor, streak, hits, attempts)
  }
  const deck = mountDeck(host, {
    name: 'Practice', content: panel, howTo: 'Try the lit key or skip practice. No points or time limit.', keys: lesson.keys,
    exact: exact ? { onShift(active) {
      if (group < groups.length) {
        show()
        if (active) {
          const target = groups[group]![cursor]!
          words.lastElementChild!.textContent = needsShift(target) ? `Shift is on for one tap. Tap ${target}.` : 'Tap Shift again to turn it off.'
        }
      }
    } } : undefined,
    onKey(character) {
      if (group === groups.length) return
      const text = groups[group]!
      const key = text[cursor]!
      const correct = character === key
      attempts++
      const help = score.attempt(correct)
      deck.feedback(character, correct)
      if (!correct) {
        streak = 0
        deck.show(text, cursor, streak, hits, attempts)
        if (help) demonstrate(words, key)
        else if (exact && key !== character && key === character.toLowerCase()) {
          words.lastElementChild!.textContent = 'For lowercase, release Shift and check Caps Lock.'
        }
        return
      }
      hits++
      streak++
      if (++cursor === text.length) {
        cursor = 0
        if (!difficult || score.result().firstTries >= 2) group++
      }
      if (group < groups.length) show()
      else {
        const done = document.createElement('strong')
        done.className = 'trail-done'
        done.textContent = difficult ? 'Two first tries. Nicely done!' : 'Warm-up complete. Ready to play?'
        words.replaceChildren(done)
        deck.show(text, text.length, streak, hits, attempts)
        // One soft completion for the whole exercise, never a note per letter.
        sound.play(controls.warmed)
        lesson.onDone?.()
      }
    },
  })
  show()
  host.querySelector<HTMLElement>('.screen')!.focus({ preventScroll: true })
  return deck
}
