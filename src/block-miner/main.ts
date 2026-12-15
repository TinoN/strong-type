import { mountDeck } from '../deck'
import { isGerman, layoutText } from '../keyboard.ts'
import './mine.css'

const layers = ['slsl', layoutText('a;a;'), 'ghgh', 'ded', 'kik']
const sheet = layoutText('sla;ghdeki')
const instructions: Record<string, string> = {
  s: 'Left ring finger on S', l: 'Right ring finger on L',
  a: 'Left little finger on A', ';': 'Right little finger on ; (semicolon)',
  ö: 'Right little finger on Ö (the German home-row key)',
  g: 'Left index finger in from F to G', h: 'Right index finger in from J to H',
  d: 'Left middle finger on D', e: 'Reach up from D to E',
  k: 'Right middle finger on K', i: 'Reach up from K to I',
}

type Cue = { key: string; position: number; instruction: string }
type Hooks = {
  onCue?: (cue: Cue) => void
  onRepeatedMiss?: (cue: Cue) => void
  onFinish?: (result: { positions: number; firstTries: number }) => void
}

export function mount(root: HTMLElement, hooks: Hooks = {}) {
  const field = document.createElement('div')
  field.className = isGerman() ? 'block-mine de' : 'block-mine'
  field.innerHTML = '<strong role="status"></strong><div aria-hidden="true"></div>'
  const label = field.querySelector('strong')!
  const row = field.querySelector('div')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const introduced = new Set<string>()
  let layer = 0, cursor = 0, positions = 0, firstTries = 0, misses = 0, attempts = 0, streak = 0
  let active = true
  const deck = mountDeck(root, {
    name: 'Block Miner', tint: '#242729', content: field, sound: 'block-miner',
    howTo: 'Type the gold block or tap its key below. Take your time. A miss leaves the block in place.',
    onKey(key) {
      if (!active) return
      const correct = key === layers[layer]![cursor]
      attempts++
      deck.feedback(key, correct)
      if (reduced.matches) {
        for (const effect of root.getAnimations({ subtree: true })) effect.cancel()
      }
      if (correct) {
        if (!misses) firstTries++
        misses = 0
        positions++
        streak++
        const block = row.children[cursor] as HTMLElement
        if (!reduced.matches) scatter(block)
        block.className = 'mined'
        cursor++
        if (cursor === layers[layer]!.length) {
          deck.payoff()
          layer++
          cursor = 0
          reveal()
        }
      } else {
        misses++
        streak = 0
      }
      show()
    },
  })

  function scatter(block: HTMLElement) {
    const dust = document.createElement('span')
    dust.style.left = `${block.offsetLeft}px`
    dust.className = 'mine-dust'
    field.append(dust)
    const burst = dust.animate([{ transform: 'scale(.35)' }, { transform: 'scale(1.5)', opacity: 0 }], 290)
    burst.onfinish = burst.oncancel = () => dust.remove()
  }

  function reveal() {
    row.replaceChildren()
    for (const key of layers[layer] ?? '') {
      const block = document.createElement('span')
      block.style.backgroundPositionX = `${100 * sheet.indexOf(key) / (sheet.length - 1)}%`
      row.append(block)
    }
  }

  function show() {
    const group = layers[layer] ?? ''
    const prompt = group || layers.at(-1)!
    deck.show(prompt, group ? cursor : prompt.length, streak, positions, attempts)
    if (!group) {
      active = false
      label.textContent = `Mine cleared · ${positions} blocks!`
      root.querySelector('.focus-hint')!.remove()
      hooks.onFinish?.({ positions, firstTries })
      return
    }
    row.children[cursor]!.className = 'gold'
    const key = group[cursor]!
    const instruction = cursor === 2 && group.length === 3
      ? `Back home to ${key.toUpperCase()}` : instructions[key]!
    label.textContent = `${misses ? 'Try again' : `${layer + 1}/${layers.length}`} · ${instruction}`
    const cue = { key, position: positions, instruction }
    if (!introduced.has(key)) {
      introduced.add(key)
      hooks.onCue?.(cue)
    }
    if (misses === 2) hooks.onRepeatedMiss?.(cue)
  }

  reveal()
  root.querySelector<HTMLElement>('.screen')!.focus({ preventScroll: true })
  show()
  return () => {
    active = false
    root.replaceChildren()
  }
}
