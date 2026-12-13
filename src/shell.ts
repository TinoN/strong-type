import { mountDeck } from './deck'
import { sound } from './sound'
import { controls } from './sound/cues'
import type { Keys } from './keyboard'

export function mount(main: HTMLElement, keys?: Keys) {
  const title = document.createElement('h1')
  title.className = 'wordmark'
  title.textContent = 'Strong Type'
  const text = 'strong type'
  let cursor = 0, streak = 0, hits = 0, attempts = 0
  const deck = mountDeck(main, {
    name: 'Keyboard check',
    howTo: 'Follow the coloured fingertip. Type on your keyboard or click the keys above.',
    content: title,
    keys,
    onKey(character) {
      const correct = character === text[cursor]
      deck.feedback(character, correct)
      attempts++
      if (correct) {
        cursor = (cursor + 1) % text.length
        // A quiet tap each time the title repeats; letters stay silent.
        if (!cursor) sound.play(controls.repeat)
        streak++
        hits++
      } else {
        streak = 0
      }
      deck.show(text, cursor, streak, hits, attempts)
    },
  })
  deck.show(text, cursor, streak, hits, attempts)
}
